/**
 * Intelligent Workload Excel Parser
 * ------------------------------------------------------------
 * Reads customer-supplied requirement collection sheets (.xlsx/.xlsm/.csv)
 * and extracts a normalized infrastructure model the engine can act on.
 *
 * The parser is designed to be permissive:
 *  - Recognises many naming variants ("CPU"/"vCPU"/"Cores", "RAM"/"Memory",
 *    "Disk"/"Storage"/"System Disk", "OS"/"Operating System" …).
 *  - Detects multi-row template headers like the SCCC/Alibaba template
 *    where row 1 says "Required to Be Filled" and row 2 holds the labels.
 *  - Reads dedicated Network and Storage sheets for SLB / EIP / NAS / OSS.
 *  - Returns a per-field validation report (Complete / Missing /
 *    Requires Review / Auto-Assumed) so the UI can surface gaps.
 *
 * It does NOT throw on bad input — every issue becomes a validation entry.
 */

import * as XLSX from "xlsx";
import type {
  RequirementInput,
  ExposureType,
  ConnectivityType,
  TrafficPattern,
} from "./intelligence-engine";

/* ───────────────────── Types ───────────────────── */

export type Environment = "PRD" | "DR" | "TST" | "DEV" | "UNKNOWN";
export type WorkloadRole = "App" | "DB" | "Middleware" | "Storage" | "Web" | "Other";
export type ValidationLevel = "ok" | "missing" | "review" | "assumed";
export type OverallStatus =
  | "Complete"
  | "Missing Information"
  | "Requires Review"
  | "Auto-Assumed";

export interface ParsedWorkloadLine {
  name: string;
  cpu?: number;
  ramGb?: number;
  storageGb?: number;       // total = system + data per VM
  systemDiskGb?: number;
  dataDiskGb?: number;
  os?: string;
  count?: number;
  environment?: Environment;
  role?: WorkloadRole;
  clustered?: boolean;
  clusterNodes?: number;
  publicBandwidthMbps?: number;
  notes?: string;
  /** Per-row issues so the UI can show "needs CPU" next to a specific server. */
  issues?: ValidationIssue[];
}

export interface ValidationIssue {
  field: string;          // e.g. "vCPU", "OS", "DR replication"
  level: ValidationLevel; // ok | missing | review | assumed
  message: string;
  suggestion?: string;
  appliesTo?: string;     // server name / sheet
}

export interface NetworkSpec {
  slb: { tier: string; qty: number; bandwidthMbps?: number }[];
  eip: { qty: number; bandwidthMbps?: number };
}

export interface StorageSpec {
  blockDisks?: { count: number; capacityGb: number }[];
  nasGb?: number;
  ossGb?: number;
}

export interface ParsedWorkload {
  /** Pre-filled requirement input ready to feed the engine. */
  requirement: Partial<RequirementInput>;
  /** Per-VM rows extracted from the sheet. */
  lines: ParsedWorkloadLine[];
  /** Aggregated totals (count × size where applicable). */
  totals: { vmCount: number; totalCpu: number; totalRamGb: number; totalStorageGb: number };
  /** Optional Network sheet contents (SLB + EIP). */
  network?: NetworkSpec;
  /** Optional Storage sheet contents (Block / NAS / OSS). */
  storage?: StorageSpec;
  /** Sheets we successfully read. */
  sheetsRead: string[];
  /** Combined sheet text used for keyword inference. */
  summary: string;
  /** Field-level validation report. */
  validations: ValidationIssue[];
  /** Auto-generated assumptions to fill missing fields. */
  assumptions: string[];
  /** Overall confidence label. */
  status: OverallStatus;
}

/* ───────────────────── Helpers ───────────────────── */

const numFromCell = (v: unknown): number | undefined => {
  if (v == null) return undefined;
  if (typeof v === "number" && isFinite(v)) return v;
  const s = String(v).replace(/[^0-9.]/g, "");
  if (!s) return undefined;
  const n = parseFloat(s);
  return isFinite(n) ? n : undefined;
};

const strFromCell = (v: unknown): string | undefined => {
  if (v == null) return undefined;
  const s = String(v).trim();
  return s ? s : undefined;
};

/** Field aliases — order matters; first match wins per column. */
const HEADER_ALIASES: Record<keyof ParsedWorkloadLine, RegExp> = {
  name: /^(server\s*name|host\s*name|vm\s*name|workload|application(\s*name)?|app\s*name|service\s*name|name)$/i,
  cpu: /^(v?\s*cpu|cores?|processors?|cpu\s*\(?\s*cores?\s*\)?|cpu\s*count)\b/i,
  ramGb: /^(ram|memory|mem|ram\s*\(?gb\)?|memory\s*\(?gb\)?)/i,
  storageGb: /^(storage|disk|capacity|total\s*disk)/i,
  systemDiskGb: /^(system\s*disk|os\s*disk|boot\s*disk|root\s*disk)/i,
  dataDiskGb: /^(data\s*disk|app\s*disk|extra\s*disk)/i,
  os: /^(os|operating\s*system|platform|guest\s*os)/i,
  count: /^(qty|quantity|count|number|nodes|#)$/i,
  environment: /^(env(ironment)?|tier|stage)/i,
  role: /^(application|function|app\s*\/?\s*function|workload\s*type|role)/i,
  clustered: /^(clustered|cluster|ha|high\s*availability)/i,
  clusterNodes: /^cluster\s*nodes/i, // rarely seen alone, usually inside clustered cell
  publicBandwidthMbps: /^(public\s*ip\s*band\s*width|public\s*bandwidth|bandwidth\s*\(?mbps\)?)/i,
  notes: /^(notes?|comments?|remarks?|description|purpose)/i,
  issues: /^__never_match__$/, // not a column
};

function detectColumns(header: unknown[]): Partial<Record<keyof ParsedWorkloadLine, number>> {
  const map: Partial<Record<keyof ParsedWorkloadLine, number>> = {};
  header.forEach((h, idx) => {
    const cell = strFromCell(h);
    if (!cell) return;
    (Object.keys(HEADER_ALIASES) as (keyof ParsedWorkloadLine)[]).forEach((key) => {
      if (map[key] === undefined && HEADER_ALIASES[key].test(cell)) {
        map[key] = idx;
      }
    });
  });
  return map;
}

function rowsFromSheet(ws: XLSX.WorkSheet): unknown[][] {
  return XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, blankrows: false });
}

function flattenText(rows: unknown[][]): string {
  return rows
    .flat()
    .filter((c) => c != null && c !== "")
    .map((c) => String(c))
    .join(" \n ");
}

function parseEnvironment(v: unknown): Environment {
  const s = String(v ?? "").toLowerCase();
  if (!s) return "UNKNOWN";
  if (/\bdr\b|disaster/.test(s)) return "DR";
  if (/\bprd\b|prod/.test(s)) return "PRD";
  if (/\btst\b|test|uat|qa/.test(s)) return "TST";
  if (/\bdev\b/.test(s)) return "DEV";
  return "UNKNOWN";
}

function parseRole(v: unknown): WorkloadRole | undefined {
  const s = String(v ?? "").toLowerCase();
  if (!s) return undefined;
  if (/\bdb\b|database|sql|mysql|oracle|postgres/.test(s)) return "DB";
  if (/middleware|integration|api|esb/.test(s)) return "Middleware";
  if (/storage|san|nas|file\s*server/.test(s)) return "Storage";
  if (/web|frontend|portal/.test(s)) return "Web";
  if (/app|backend|service|function/.test(s)) return "App";
  return "Other";
}

function parseCluster(v: unknown): { clustered: boolean; nodes?: number } {
  const s = String(v ?? "").toLowerCase().trim();
  if (!s) return { clustered: false };
  if (/^no$|^n$|^false$/.test(s)) return { clustered: false };
  const m = s.match(/(\d+)\s*node/);
  if (m) return { clustered: true, nodes: parseInt(m[1], 10) };
  if (/yes|y|true|active|cluster|ha/.test(s)) return { clustered: true };
  return { clustered: false };
}

/** Find the header row (some templates put a "Required to Be Filled" banner above the real header). */
function findHeader(rows: unknown[][]): {
  headerIdx: number;
  cols: Partial<Record<keyof ParsedWorkloadLine, number>>;
} {
  for (let i = 0; i < Math.min(rows.length, 10); i++) {
    const cols = detectColumns(rows[i]);
    const score = Object.keys(cols).length;
    // Need at least name + (cpu or ram) to consider it a workload header
    if (score >= 2 && (cols.cpu !== undefined || cols.ramGb !== undefined || cols.name !== undefined)) {
      return { headerIdx: i, cols };
    }
  }
  return { headerIdx: -1, cols: {} };
}

/* ───────────────────── Specialized sheet parsers ───────────────────── */

function looksLikeNetworkSheet(name: string, text: string): boolean {
  const t = (name + " " + text).toLowerCase();
  return /load\s*balancer|\bslb\b|\balb\b|elastic\s*ip|\beip\b/.test(t);
}

function looksLikeStorageSheet(name: string, text: string): boolean {
  const t = (name + " " + text).toLowerCase();
  return /\bstorage\b|\bnas\b|\boss\b|block\s*storage|file\s*storage/.test(t);
}

function parseNetworkSheet(rows: unknown[][]): NetworkSpec | undefined {
  const slb: NetworkSpec["slb"] = [];
  let eip: NetworkSpec["eip"] | undefined;
  let inSlbBlock = false;
  let inEipBlock = false;
  let slbHeaderCols: { tier?: number; qty?: number; bw?: number } = {};
  let eipHeaderCols: { qty?: number; bw?: number } = {};

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i] ?? [];
    const joined = row.map((c) => String(c ?? "")).join(" | ").toLowerCase();

    if (/load\s*balancer|\bslb\b/.test(joined) && !/elastic/.test(joined)) {
      inSlbBlock = true;
      inEipBlock = false;
      slbHeaderCols = {};
      continue;
    }
    if (/elastic\s*ip|\beip\b/.test(joined)) {
      inEipBlock = true;
      inSlbBlock = false;
      eipHeaderCols = {};
      continue;
    }

    if (inSlbBlock) {
      // Header detection inside SLB block
      const hasHeader = row.some((c) => /slb\s*type|tier|maximum.*connection/i.test(String(c ?? "")));
      if (hasHeader) {
        row.forEach((c, idx) => {
          const s = String(c ?? "").toLowerCase();
          if (!s) return;
          if (/slb\s*type|tier/.test(s)) slbHeaderCols.tier = idx;
          else if (/^qty$|quantity/.test(s)) slbHeaderCols.qty = idx;
          else if (/bandwidth/.test(s)) slbHeaderCols.bw = idx;
        });
        continue;
      }
      const tier = slbHeaderCols.tier !== undefined ? strFromCell(row[slbHeaderCols.tier]) : strFromCell(row[0]);
      const qty = slbHeaderCols.qty !== undefined ? numFromCell(row[slbHeaderCols.qty]) : undefined;
      const bw = slbHeaderCols.bw !== undefined ? numFromCell(row[slbHeaderCols.bw]) : undefined;
      if (tier && qty && qty > 0 && /slb|small|medium|large|super/i.test(tier)) {
        slb.push({ tier, qty, bandwidthMbps: bw });
      }
    }

    if (inEipBlock) {
      const hasHeader = row.some((c) => /^qty$|max\s*bandwidth|bandwidth/i.test(String(c ?? "")));
      if (hasHeader) {
        row.forEach((c, idx) => {
          const s = String(c ?? "").toLowerCase();
          if (/^qty$|quantity/.test(s)) eipHeaderCols.qty = idx;
          else if (/bandwidth/.test(s)) eipHeaderCols.bw = idx;
        });
        continue;
      }
      const qty = eipHeaderCols.qty !== undefined ? numFromCell(row[eipHeaderCols.qty]) : numFromCell(row[0]);
      const bw = eipHeaderCols.bw !== undefined ? numFromCell(row[eipHeaderCols.bw]) : numFromCell(row[1]);
      if (qty && qty > 0 && !eip) eip = { qty, bandwidthMbps: bw };
    }
  }

  if (!slb.length && !eip) return undefined;
  return { slb, eip: eip ?? { qty: 0 } };
}

function parseStorageSheet(rows: unknown[][]): StorageSpec | undefined {
  const out: StorageSpec = { blockDisks: [] };
  let pendingBlock: { count?: number; capacity?: number } = {};

  const toGb = (n: number, unit: string): number => {
    const u = unit.toLowerCase();
    if (/pi?b/.test(u)) return n * 1024 * 1024;
    if (/ti?b/.test(u)) return n * 1024;
    return n;
  };

  for (const row of rows) {
    const cells = (row ?? []).map((c) => String(c ?? "").trim()).filter(Boolean);
    const joined = cells.join(" | ");
    const lower = joined.toLowerCase();

    // Block storage capture (number of disks + capacity per disk)
    if (/number\s*of\s*disks/i.test(joined)) {
      const n = numFromCell(cells[cells.length - 1]);
      if (n) pendingBlock.count = n;
    }
    if (/capacity\s*per\s*disk/i.test(joined)) {
      const n = numFromCell(cells[cells.length - 1]);
      if (n) pendingBlock.capacity = n;
    }
    if (pendingBlock.count && pendingBlock.capacity) {
      out.blockDisks!.push({ count: pendingBlock.count, capacityGb: pendingBlock.capacity });
      pendingBlock = {};
    }

    // NAS / File Storage
    if (/\bnas\b|file\s*storage/.test(lower)) {
      const m = joined.match(/(\d+(?:\.\d+)?)\s*(gb|gib|tb|tib|pb|pib)/i);
      if (m) out.nasGb = toGb(parseFloat(m[1]), m[2]);
    }
    // OSS / Object Storage
    if (/\boss\b|object\s*storage/.test(lower)) {
      const m = joined.match(/(\d+(?:\.\d+)?)\s*(gb|gib|tb|tib|pb|pib)/i);
      if (m) out.ossGb = toGb(parseFloat(m[1]), m[2]);
    }
  }

  if ((!out.blockDisks || !out.blockDisks.length) && !out.nasGb && !out.ossGb) return undefined;
  return out;
}

/* ───────────────────── Main ───────────────────── */

export async function parseWorkloadFile(file: File): Promise<ParsedWorkload> {
  const buf = await file.arrayBuffer();
  const wb = XLSX.read(buf, { type: "array" });

  const lines: ParsedWorkloadLine[] = [];
  const sheetsRead: string[] = [];
  const validations: ValidationIssue[] = [];
  const assumptions: string[] = [];
  let allText = "";
  let network: NetworkSpec | undefined;
  let storage: StorageSpec | undefined;

  for (const sheetName of wb.SheetNames) {
    const ws = wb.Sheets[sheetName];
    if (!ws) continue;
    const rows = rowsFromSheet(ws);
    if (rows.length === 0) continue;
    sheetsRead.push(sheetName);
    const sheetText = flattenText(rows);
    allText += "\n" + sheetText;

    // Specialised sheets first
    if (looksLikeNetworkSheet(sheetName, sheetText)) {
      const n = parseNetworkSheet(rows);
      if (n) network = n;
      continue;
    }
    if (looksLikeStorageSheet(sheetName, sheetText) && !/server|vcpu|cpu/i.test(sheetText)) {
      const s = parseStorageSheet(rows);
      if (s) storage = s;
      continue;
    }

    // Generic compute / workload sheet
    const { headerIdx, cols } = findHeader(rows);
    if (headerIdx === -1) continue;

    for (let r = headerIdx + 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || row.every((c) => c == null || c === "")) continue;
      const get = (k: keyof ParsedWorkloadLine) =>
        cols[k] !== undefined ? row[cols[k]!] : undefined;

      const name = strFromCell(get("name")) ?? "";
      const cpu = numFromCell(get("cpu"));
      const ramGb = numFromCell(get("ramGb"));
      // Skip empty/total/example rows
      if (!name && cpu === undefined && ramGb === undefined) continue;
      if (/^total|^sum|^subtotal|^ex(ample)?$/i.test(name)) continue;

      const sysDisk = numFromCell(get("systemDiskGb"));
      const dataDisk = numFromCell(get("dataDiskGb"));
      const storageGb =
        numFromCell(get("storageGb")) ?? (((sysDisk ?? 0) + (dataDisk ?? 0)) || undefined);
      const cluster = parseCluster(get("clustered"));

      const line: ParsedWorkloadLine = {
        name: name || `Workload ${lines.length + 1}`,
        cpu,
        ramGb,
        storageGb,
        systemDiskGb: sysDisk,
        dataDiskGb: dataDisk,
        os: strFromCell(get("os")),
        count: numFromCell(get("count")) ?? 1,
        environment: parseEnvironment(get("environment")),
        role: parseRole(get("role")),
        clustered: cluster.clustered,
        clusterNodes: cluster.nodes,
        publicBandwidthMbps: numFromCell(get("publicBandwidthMbps")),
        notes: strFromCell(get("notes")),
        issues: [],
      };

      // Per-row validations + auto-assumptions
      if (line.cpu === undefined) {
        // Infer vCPU from RAM if RAM exists (common 1:4 ratio for app servers, 1:8 for DB)
        if (line.ramGb && line.ramGb > 0) {
          const ratio = line.role === "DB" ? 8 : 4;
          line.cpu = Math.max(2, Math.round(line.ramGb / ratio));
          line.issues!.push({
            field: "vCPU",
            level: "assumed",
            message: `vCPU not provided — assumed ${line.cpu} (RAM ÷ ${ratio}).`,
            appliesTo: line.name,
          });
          assumptions.push(`${line.name}: assumed ${line.cpu} vCPU based on ${line.ramGb} GB RAM.`);
        } else {
          line.issues!.push({
            field: "vCPU",
            level: "missing",
            message: "vCPU is required and missing.",
            appliesTo: line.name,
            suggestion: "Add a vCPU column or fill the cell.",
          });
        }
      }
      if (line.ramGb === undefined || line.ramGb === 0) {
        if (line.ramGb === 0) {
          line.issues!.push({
            field: "RAM",
            level: "review",
            message: "RAM is 0 GB — invalid.",
            appliesTo: line.name,
          });
        } else {
          line.issues!.push({
            field: "RAM",
            level: "missing",
            message: "RAM (GB) is required and missing.",
            appliesTo: line.name,
          });
        }
      }
      if (!line.os) {
        line.os = line.role === "DB" ? "Linux (assumed)" : "Linux Ubuntu 22.04 (assumed)";
        line.issues!.push({
          field: "OS",
          level: "assumed",
          message: `OS not specified — defaulted to ${line.os}.`,
          appliesTo: line.name,
        });
        assumptions.push(`${line.name}: OS defaulted to ${line.os}.`);
      }
      if (!storageGb) {
        line.issues!.push({
          field: "Storage",
          level: "missing",
          message: "No system or data disk size provided.",
          appliesTo: line.name,
        });
      } else if (storageGb < 20) {
        line.issues!.push({
          field: "Storage",
          level: "review",
          message: `Total disk is only ${storageGb} GB — below typical 20 GB minimum.`,
          appliesTo: line.name,
        });
      }
      if (line.environment === "UNKNOWN") {
        line.issues!.push({
          field: "Environment",
          level: "review",
          message: "Environment (PRD/DR/TST/DEV) not specified.",
          appliesTo: line.name,
        });
      }

      // Aggregate row issues into the global report
      validations.push(...(line.issues ?? []));
      lines.push(line);
    }
  }

  /* ───────────────────── Aggregations ───────────────────── */

  const totalCpu = lines.reduce((s, l) => s + (l.cpu ?? 0) * (l.count ?? 1), 0);
  const totalRamGb = lines.reduce((s, l) => s + (l.ramGb ?? 0) * (l.count ?? 1), 0);
  let totalStorageGb = lines.reduce((s, l) => s + (l.storageGb ?? 0) * (l.count ?? 1), 0);
  const vmCount = lines.reduce((s, l) => s + (l.count ?? 1), 0);

  // Add storage from dedicated Storage sheet
  if (storage) {
    if (storage.blockDisks?.length) {
      totalStorageGb += storage.blockDisks.reduce((s, d) => s + d.count * d.capacityGb, 0);
    }
    if (storage.nasGb) totalStorageGb += storage.nasGb;
    if (storage.ossGb) totalStorageGb += storage.ossGb;
  }

  /* ───────────────────── Keyword inference ───────────────────── */

  const t = allText.toLowerCase();
  const has = (re: RegExp) => re.test(t);

  const compliance: string[] = [];
  ["SAMA", "NCA", "PCI-DSS", "PCI", "GDPR", "HIPAA", "ISO 27001"].forEach((c) => {
    if (new RegExp(`\\b${c.replace("-", "\\-?")}\\b`, "i").test(allText)) compliance.push(c);
  });

  // Infer DR from environments + DR keyword
  const hasDrEnv = lines.some((l) => l.environment === "DR");
  const hasHaCluster = lines.some((l) => l.clustered);
  const hasPublicLines = lines.some((l) => (l.publicBandwidthMbps ?? 0) > 0);
  const hasPublicSlb = (network?.slb.length ?? 0) > 0 || (network?.eip.qty ?? 0) > 0;

  const exposure: ExposureType =
    hasPublicLines || hasPublicSlb || has(/public|internet|customer-facing|portal|website/)
      ? "public"
      : has(/internal|intranet|private/)
        ? "internal"
        : "unknown";

  const connectivity: ConnectivityType = has(/on-?prem|hybrid|express\s*connect|site-?to-?site|datacenter|vpn/)
    ? "hybrid"
    : "unknown";

  const trafficPattern: TrafficPattern = has(/spike|burst|peak|seasonal|million/)
    ? "high"
    : has(/variable|fluctuat/)
      ? "variable"
      : has(/steady|static|low/)
        ? "low"
        : "unknown";

  const usersMatch = allText.match(/(\d{2,8})\s*(users|active users|mau|monthly active)/i);
  const expectedUsers = usersMatch ? parseInt(usersMatch[1], 10) : undefined;

  /* ───────────────────── Cross-sheet validations ───────────────────── */

  if (lines.length === 0) {
    validations.push({
      field: "Workload",
      level: "missing",
      message: "No VM / workload rows could be detected. Check the sheet headers.",
    });
  }
  if (hasDrEnv && !has(/replication|sync|async|geo-?redundant|cross-?region/)) {
    validations.push({
      field: "DR replication",
      level: "review",
      message: "DR environment listed but no replication strategy mentioned.",
      suggestion: "Confirm RPO/RTO and add replication (DBS / DTS / OSS cross-region).",
    });
  }
  if (exposure === "public" && !has(/waf|firewall|cfw|anti.?ddos/)) {
    validations.push({
      field: "Edge security",
      level: "review",
      message: "Public-facing workload detected but no WAF / Anti-DDoS specified.",
      suggestion: "Engine will auto-add WAF + CFW.",
    });
  }
  if (lines.some((l) => l.role === "DB") && !hasHaCluster && hasDrEnv) {
    validations.push({
      field: "Database HA",
      level: "review",
      message: "Database VM has no clustering flag but DR is required.",
      suggestion: "Recommend RDS HA / AlwaysOn cluster.",
    });
  }
  if (network && network.slb.length === 0 && hasPublicLines) {
    validations.push({
      field: "Load balancer",
      level: "missing",
      message: "Public bandwidth requested but no SLB tier selected.",
      suggestion: "Engine will pick an ALB tier automatically.",
    });
  }

  /* ───────────────────── Status ───────────────────── */

  let status: OverallStatus = "Complete";
  if (validations.some((v) => v.level === "missing")) status = "Missing Information";
  else if (validations.some((v) => v.level === "review")) status = "Requires Review";
  else if (validations.some((v) => v.level === "assumed")) status = "Auto-Assumed";

  /* ───────────────────── Summary ───────────────────── */

  const envBreakdown = lines.reduce<Record<string, number>>((acc, l) => {
    const e = l.environment ?? "UNKNOWN";
    acc[e] = (acc[e] ?? 0) + (l.count ?? 1);
    return acc;
  }, {});
  const envSummary = Object.entries(envBreakdown)
    .map(([k, v]) => `${v}× ${k}`)
    .join(", ");

  const summary =
    `Imported ${vmCount} VM(s) · ${totalCpu} vCPU · ${totalRamGb} GB RAM · ${totalStorageGb} GB storage` +
    (envSummary ? ` (${envSummary}).` : ".") +
    (network?.slb.length ? ` SLB: ${network.slb.map((s) => `${s.qty}×${s.tier}`).join(", ")}.` : "") +
    (network?.eip?.qty ? ` EIP: ${network.eip.qty} × ${network.eip.bandwidthMbps ?? "?"} Mbps.` : "") +
    (storage?.nasGb ? ` NAS: ${Math.round(storage.nasGb)} GB.` : "") +
    (storage?.ossGb ? ` OSS: ${Math.round(storage.ossGb)} GB.` : "");

  const requirement: Partial<RequirementInput> = {
    rawText: summary,
    expectedUsers,
    needsHA: hasHaCluster || has(/\bha\b|high\s*availability|always\s*on|cluster|active-active/),
    needsDR: hasDrEnv || has(/\bdr\b|disaster\s*recovery|failover|business\s*continuity/),
    compliance,
    exposure,
    connectivity,
    trafficPattern,
    outboundAccess: has(/outbound|egress|external\s*api|internet\s*access|update/),
  };

  return {
    requirement,
    lines,
    totals: { vmCount, totalCpu, totalRamGb, totalStorageGb },
    network,
    storage,
    sheetsRead,
    summary,
    validations,
    assumptions,
    status,
  };
}
