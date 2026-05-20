import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  runIntelligenceEngine,
  type RequirementInput,
  type ExposureType,
  type ConnectivityType,
  type TrafficPattern,
  type LandingZoneStatus,
} from "@/lib/intelligence-engine";
import { saveProject } from "@/lib/project-store";
import { parseWorkloadFile, type ParsedWorkload } from "@/lib/workload-parser";
import { toast } from "sonner";
import { Sparkles, Lightbulb, Upload, FileSpreadsheet, X, Layers } from "lucide-react";

export const Route = createFileRoute("/assessment")({
  head: () => ({
    meta: [
      { title: "Client Assessment — SCCC Presales" },
      { name: "description", content: "Capture client requirements and let the intelligence engine design the cloud architecture." },
      { property: "og:title", content: "Client Assessment — SCCC Presales" },
      { property: "og:description", content: "Smart requirement capture for Alibaba Cloud solution design." },
    ],
  }),
  component: AssessmentPage,
});

const SAMPLES = [
  "I need 4 VMs for my retail e-commerce application with high availability.",
  "We want to move our database-heavy ERP system to cloud with disaster recovery.",
  "Database heavy system with millions of users and DR requirement across regions.",
  "Streaming video platform with global CDN and high traffic peaks.",
];

function AssessmentPage() {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [name, setName] = useState("");
  const [client, setClient] = useState("");
  const [industry, setIndustry] = useState("");
  const [budget, setBudget] = useState<"low" | "medium" | "high" | "unknown">("unknown");
  const [users, setUsers] = useState("");
  const [needsHA, setNeedsHA] = useState(false);
  const [needsDR, setNeedsDR] = useState(false);
  const [compliance, setCompliance] = useState<string[]>([]);
  const [rawText, setRawText] = useState("");
  const [exposure, setExposure] = useState<ExposureType>("unknown");
  const [connectivity, setConnectivity] = useState<ConnectivityType>("unknown");
  const [trafficPattern, setTrafficPattern] = useState<TrafficPattern>("unknown");
  const [outboundAccess, setOutboundAccess] = useState(false);
  const [landingZone, setLandingZone] = useState<LandingZoneStatus>("unknown");
  const [imported, setImported] = useState<{ fileName: string; data: ParsedWorkload } | null>(null);
  const [importing, setImporting] = useState(false);

  // Smart inference: scan the description for "existing VPC / cloud / landing zone" cues.
  const lzInferenceText = (rawText + " " + (imported?.data.summary ?? "")).toLowerCase();
  const lzInferredExisting =
    landingZone === "unknown" &&
    /(existing\s+(cloud|vpc|landing\s*zone|environment|connectivity|governance|security|iam)|already\s+(have|has|deployed|using)|current\s+(vpc|cloud|environment|landing\s*zone)|brown.?field|established\s+(vpc|landing\s*zone))/.test(
      lzInferenceText,
    );

  const toggleCompliance = (c: string) =>
    setCompliance((p) => (p.includes(c) ? p.filter((x) => x !== c) : [...p, c]));

  const runGenerate = (importedOverride?: { fileName: string; data: ParsedWorkload } | null, summaryOverride?: string) => {
    try {
      const importedToUse = importedOverride !== undefined ? importedOverride : imported;
      const text = (summaryOverride ?? rawText).trim();
      const req = importedToUse?.data.requirement;
      const input: RequirementInput = {
        rawText: text || "General cloud infrastructure assessment with smart assumptions.",
        industry: industry || undefined,
        expectedUsers: req?.expectedUsers ?? (users ? parseInt(users) : undefined),
        budgetTier: budget,
        needsHA: needsHA || !!req?.needsHA,
        needsDR: needsDR || !!req?.needsDR,
        compliance: compliance.length ? compliance : (req?.compliance ?? []),
        exposure: exposure !== "unknown" ? exposure : (req?.exposure ?? "unknown"),
        connectivity: connectivity !== "unknown" ? connectivity : (req?.connectivity ?? "unknown"),
        trafficPattern: trafficPattern !== "unknown" ? trafficPattern : (req?.trafficPattern ?? "unknown"),
        outboundAccess: outboundAccess || !!req?.outboundAccess,
        landingZoneStatus: landingZone,
        importedSizing: importedToUse
          ? {
              vmCount: importedToUse.data.totals.vmCount,
              totalCpu: importedToUse.data.totals.totalCpu,
              totalRamGb: importedToUse.data.totals.totalRamGb,
              totalStorageGb: importedToUse.data.totals.totalStorageGb,
            }
          : undefined,
      };
      const output = runIntelligenceEngine(input);
      saveProject({
        id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : String(Date.now()),
        name: name || (importedToUse ? importedToUse.fileName.replace(/\.[^.]+$/, "") : "Untitled Solution"),
        client: client || "Unnamed Client",
        createdAt: new Date().toISOString(),
        input,
        output,
      });
      toast.success("Architecture generated", { description: "Opening the architecture view now." });
      navigate({ to: "/architecture" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Please check the assessment inputs and try again.";
      toast.error("Architecture generation failed", { description: msg });
    }
  };

  const handleFile = async (file: File) => {
    setImporting(true);
    try {
      const data = await parseWorkloadFile(file);
      const importedNow = { fileName: file.name, data };
      setImported(importedNow);

      // Pre-fill form fields from the parsed sheet
      const mergedSummary = data.summary
        ? (rawText ? rawText + "\n\n" + data.summary : data.summary)
        : rawText;
      if (data.summary) setRawText(mergedSummary);
      if (data.requirement.expectedUsers) setUsers(String(data.requirement.expectedUsers));
      if (data.requirement.needsHA) setNeedsHA(true);
      if (data.requirement.needsDR) setNeedsDR(true);
      if (data.requirement.outboundAccess) setOutboundAccess(true);
      if (data.requirement.compliance?.length) setCompliance(data.requirement.compliance);
      if (data.requirement.exposure && data.requirement.exposure !== "unknown") setExposure(data.requirement.exposure);
      if (data.requirement.connectivity && data.requirement.connectivity !== "unknown") setConnectivity(data.requirement.connectivity);
      if (data.requirement.trafficPattern && data.requirement.trafficPattern !== "unknown") setTrafficPattern(data.requirement.trafficPattern);

      const missing = data.validations.filter((v) => v.level === "missing").length;
      const desc = `${data.totals.totalCpu} vCPU · ${data.totals.totalRamGb} GB RAM · ${data.totals.totalStorageGb} GB${missing ? ` · ${missing} assumed field(s)` : ""}`;
      toast.success(`Imported ${data.totals.vmCount} workload(s) — generating architecture…`, { description: desc });

      // Auto-generate the architecture right after import
      runGenerate(importedNow, mergedSummary);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Failed to read Excel file";
      toast.error("Excel import failed", { description: msg });
    } finally {
      setImporting(false);
    }
  };

  const clearImport = () => {
    setImported(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const generate = () => runGenerate();

  return (
    <AppLayout
      title="Client Assessment"
      subtitle="Capture requirements — the engine handles the rest"
    >
      <div className="mb-4 rounded-md border border-primary/20 bg-primary/5 px-3 py-2 text-xs text-foreground/80">
        <span className="font-semibold text-primary">Confidential:</span> All client information entered here is confidential and handled according to SCCC data policy.
      </div>
      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Project Details</CardTitle>
              <CardDescription>Identify the engagement.</CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="name">Project Name</Label>
                <Input id="name" placeholder="e.g. Retail Platform Migration" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="client">Client</Label>
                <Input id="client" placeholder="e.g. ACME Retail Co." value={client} onChange={(e) => setClient(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="industry">Industry</Label>
                <Select value={industry} onValueChange={setIndustry}>
                  <SelectTrigger id="industry"><SelectValue placeholder="Select industry" /></SelectTrigger>
                  <SelectContent>
                    {["Retail / E-commerce", "Banking / Finance", "Healthcare", "Media / Streaming", "Government", "Manufacturing", "Education"].map(i => (
                      <SelectItem key={i} value={i}>{i}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="budget">Budget Tier</Label>
                <Select value={budget} onValueChange={(v) => setBudget(v as typeof budget)}>
                  <SelectTrigger id="budget"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unknown">Unknown / TBD</SelectItem>
                    <SelectItem value="low">Low (&lt; SAR 7.5K/mo)</SelectItem>
                    <SelectItem value="medium">Medium (SAR 7.5K – 30K/mo)</SelectItem>
                    <SelectItem value="high">High (&gt; SAR 30K/mo)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Workload Requirements</CardTitle>
              <CardDescription>Describe the workload — vague is OK, the engine infers the rest.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Excel upload — most clients send their workload spec in a sheet */}
              <div className="space-y-2">
                <Label>Import from Excel (optional)</Label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xlsm,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
                {!imported ? (
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      const f = e.dataTransfer.files?.[0];
                      if (f) handleFile(f);
                    }}
                    className="border border-dashed border-border rounded-md p-4 flex items-center gap-3 cursor-pointer hover:border-primary/50 hover:bg-primary/5 transition-colors"
                  >
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary shrink-0">
                      <Upload className="h-4 w-4" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground">
                        {importing ? "Reading sheet…" : "Upload workload requirements (.xlsx, .xlsm, .csv)"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        We auto-detect VMs, vCPU, RAM, storage, OS — and pre-fill the form.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="border border-primary/30 bg-primary/5 rounded-md p-3 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/15 text-primary shrink-0">
                        <FileSpreadsheet className="h-4 w-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{imported.fileName}</div>
                        <div className="text-xs text-muted-foreground">
                          {imported.data.totals.vmCount} VM · {imported.data.totals.totalCpu} vCPU · {imported.data.totals.totalRamGb} GB RAM · {imported.data.totals.totalStorageGb} GB storage
                        </div>
                        <div className="text-[10px] text-muted-foreground mt-0.5">
                          Sheets read: {imported.data.sheetsRead.join(", ") || "—"}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={clearImport}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                        aria-label="Remove imported file"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    {/* Status badge */}
                    {(() => {
                      const s = imported.data.status;
                      const cls =
                        s === "Complete"
                          ? "bg-success/15 text-success border-success/30"
                          : s === "Auto-Assumed"
                            ? "bg-primary/15 text-primary border-primary/30"
                            : s === "Requires Review"
                              ? "bg-warning/15 text-warning border-warning/30"
                              : "bg-destructive/15 text-destructive border-destructive/30";
                      return (
                        <div className={`inline-flex items-center gap-1.5 text-[10px] font-medium px-2 py-0.5 rounded-full border ${cls}`}>
                          {s}
                        </div>
                      );
                    })()}

                    {imported.data.lines.length > 0 && (
                      <div className="text-[11px] text-muted-foreground border-t border-primary/15 pt-2 max-h-32 overflow-y-auto space-y-0.5">
                        {imported.data.lines.slice(0, 12).map((l, i) => (
                          <div key={i} className="truncate">
                            · <span className="text-foreground">{l.name}</span>
                            {l.environment && l.environment !== "UNKNOWN" ? ` [${l.environment}]` : ""}
                            {l.cpu ? ` · ${l.cpu}c` : ""}
                            {l.ramGb ? ` / ${l.ramGb}GB` : ""}
                            {l.storageGb ? ` · ${l.storageGb}GB` : ""}
                            {l.os ? ` · ${l.os}` : ""}
                            {l.clustered ? ` · cluster${l.clusterNodes ? `×${l.clusterNodes}` : ""}` : ""}
                            {l.issues && l.issues.length > 0 ? (
                              <span className="ml-1 text-warning">⚠ {l.issues.length}</span>
                            ) : null}
                          </div>
                        ))}
                        {imported.data.lines.length > 12 && (
                          <div className="text-[10px] italic">+ {imported.data.lines.length - 12} more</div>
                        )}
                      </div>
                    )}

                    {/* Network + Storage extracted from dedicated sheets */}
                    {(imported.data.network || imported.data.storage) && (
                      <div className="text-[11px] text-muted-foreground border-t border-primary/15 pt-2 space-y-0.5">
                        {imported.data.network?.slb.map((s, i) => (
                          <div key={`slb-${i}`}>· SLB <span className="text-foreground">{s.tier}</span> × {s.qty}</div>
                        ))}
                        {imported.data.network?.eip?.qty ? (
                          <div>· EIP × {imported.data.network.eip.qty} {imported.data.network.eip.bandwidthMbps ? `· ${imported.data.network.eip.bandwidthMbps} Mbps` : ""}</div>
                        ) : null}
                        {imported.data.storage?.nasGb ? <div>· NAS {Math.round(imported.data.storage.nasGb)} GB</div> : null}
                        {imported.data.storage?.ossGb ? <div>· OSS {Math.round(imported.data.storage.ossGb)} GB</div> : null}
                      </div>
                    )}

                    {/* Validation report */}
                    {imported.data.validations.length > 0 && (
                      <div className="text-[11px] border-t border-primary/15 pt-2 space-y-1 max-h-40 overflow-y-auto">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
                          Validation report
                        </div>
                        {imported.data.validations.slice(0, 12).map((v, i) => {
                          const dot =
                            v.level === "missing"
                              ? "bg-destructive"
                              : v.level === "review"
                                ? "bg-warning"
                                : v.level === "assumed"
                                  ? "bg-primary"
                                  : "bg-success";
                          return (
                            <div key={i} className="flex items-start gap-1.5">
                              <span className={`mt-1 inline-block h-1.5 w-1.5 rounded-full shrink-0 ${dot}`} />
                              <span className="text-foreground">
                                <span className="font-medium">{v.field}</span>
                                {v.appliesTo ? <span className="text-muted-foreground"> · {v.appliesTo}</span> : null}
                                : <span className="text-muted-foreground">{v.message}</span>
                                {v.suggestion ? <span className="text-muted-foreground italic"> — {v.suggestion}</span> : null}
                              </span>
                            </div>
                          );
                        })}
                        {imported.data.validations.length > 12 && (
                          <div className="text-[10px] italic text-muted-foreground">+ {imported.data.validations.length - 12} more</div>
                        )}
                      </div>
                    )}

                    {imported.data.assumptions.length > 0 && (
                      <div className="text-[10px] text-muted-foreground border-t border-primary/15 pt-2">
                        <span className="font-semibold uppercase tracking-wider">Auto-assumed:</span>{" "}
                        {imported.data.assumptions.slice(0, 3).join(" · ")}
                        {imported.data.assumptions.length > 3 ? ` … +${imported.data.assumptions.length - 3} more` : ""}
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="raw">Requirement Description</Label>
                <Textarea
                  id="raw"
                  rows={5}
                  placeholder="e.g. We need to migrate our retail ERP with high availability and DR..."
                  value={rawText}
                  onChange={(e) => setRawText(e.target.value)}
                />
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {SAMPLES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setRawText(s)}
                      className="text-[10px] px-2 py-1 rounded-full border border-border hover:border-primary/50 hover:bg-primary/5 text-muted-foreground hover:text-primary transition-colors"
                    >
                      {s.length > 50 ? s.slice(0, 50) + "…" : s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label htmlFor="users">Expected Users (optional)</Label>
                  <Input id="users" type="number" placeholder="e.g. 50000" value={users} onChange={(e) => setUsers(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label>Non-functional</Label>
                  <div className="flex flex-col gap-2 pt-1">
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox checked={needsHA} onCheckedChange={(v) => setNeedsHA(!!v)} />
                      High Availability required
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <Checkbox checked={needsDR} onCheckedChange={(v) => setNeedsDR(!!v)} />
                      Disaster Recovery required
                    </label>
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label>Compliance</Label>
                <div className="flex flex-wrap gap-2">
                  {["SAMA", "NCA", "PCI-DSS", "GDPR", "HIPAA"].map((c) => (
                    <label key={c} className="flex items-center gap-1.5 text-sm px-3 py-1.5 rounded-md border border-border cursor-pointer hover:bg-muted/50">
                      <Checkbox checked={compliance.includes(c)} onCheckedChange={() => toggleCompliance(c)} />
                      {c}
                    </label>
                  ))}
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Network &amp; Security Profile</CardTitle>
              <CardDescription>
                Drives the recommendation engine — components are added only when justified.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="exposure">Application Exposure</Label>
                <Select value={exposure} onValueChange={(v) => setExposure(v as ExposureType)}>
                  <SelectTrigger id="exposure"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unknown">Auto-detect from description</SelectItem>
                    <SelectItem value="public">Public-facing (Internet)</SelectItem>
                    <SelectItem value="internal">Internal-only (Intranet)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="connectivity">Connectivity Model</Label>
                <Select value={connectivity} onValueChange={(v) => setConnectivity(v as ConnectivityType)}>
                  <SelectTrigger id="connectivity"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unknown">Auto-detect</SelectItem>
                    <SelectItem value="cloud-only">Cloud-only</SelectItem>
                    <SelectItem value="hybrid">Hybrid (on-prem + cloud)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="traffic">Traffic Pattern</Label>
                <Select value={trafficPattern} onValueChange={(v) => setTrafficPattern(v as TrafficPattern)}>
                  <SelectTrigger id="traffic"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unknown">Auto-detect</SelectItem>
                    <SelectItem value="low">Low / Static</SelectItem>
                    <SelectItem value="variable">Variable</SelectItem>
                    <SelectItem value="high">High / Spiky</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Outbound Internet Access</Label>
                <label className="flex items-center gap-2 text-sm pt-1">
                  <Checkbox checked={outboundAccess} onCheckedChange={(v) => setOutboundAccess(!!v)} />
                  Private subnets need outbound (APIs, updates)
                </label>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <Layers className="h-4 w-4" />
                </div>
                <div>
                  <CardTitle className="text-base">Landing Zone Status</CardTitle>
                  <CardDescription>
                    Tell the engine whether the customer is starting fresh or already has cloud foundations.
                  </CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid sm:grid-cols-3 gap-2">
                {([
                  { value: "new", title: "New Environment", desc: "Greenfield — design VPC, IAM, security baseline, governance, connectivity." },
                  { value: "existing", title: "Existing Landing Zone", desc: "Reuse existing VPC, IAM, security, connectivity, governance. Workload services only." },
                  { value: "unknown", title: "Unknown / Needs Assessment", desc: "Not confirmed yet — the engine will flag a follow-up question." },
                ] as { value: LandingZoneStatus; title: string; desc: string }[]).map((opt) => {
                  const selected = landingZone === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setLandingZone(opt.value)}
                      className={`text-left rounded-md border p-3 transition-colors ${
                        selected
                          ? "border-primary bg-primary/5 ring-1 ring-primary/40"
                          : "border-border hover:border-primary/40 hover:bg-primary/5"
                      }`}
                    >
                      <div className="text-sm font-semibold text-foreground">{opt.title}</div>
                      <div className="text-[11px] text-muted-foreground mt-1 leading-snug">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>
              {lzInferredExisting && (
                <div className="rounded-md border border-warning/30 bg-warning/10 px-3 py-2 text-xs text-foreground flex items-start gap-2">
                  <Lightbulb className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-warning">Existing Landing Zone Detected</span> — the description mentions existing cloud foundations. The engine will skip duplicate VPC, IAM, connectivity, and baseline security services.{" "}
                    <button
                      type="button"
                      onClick={() => setLandingZone("existing")}
                      className="underline text-primary hover:opacity-80"
                    >
                      Confirm
                    </button>
                  </div>
                </div>
              )}
              {landingZone === "existing" && (
                <div className="text-[11px] text-muted-foreground bg-muted/40 border border-border rounded-md px-3 py-2">
                  Foundational services (VPN/connectivity, NAT, Cloud Firewall, Security Center baseline, RAM/IAM) will be marked <em>Not Required</em> and excluded from CPQ to avoid duplication.
                </div>
              )}
            </CardContent>
          </Card>


          <div className="flex justify-end">
            <Button size="lg" onClick={generate} className="bg-gradient-primary text-primary-foreground shadow-elegant">
              <Sparkles className="h-4 w-4" />
              Generate Architecture
            </Button>
          </div>
        </div>

        <Card className="shadow-card h-fit lg:sticky lg:top-20">
          <CardHeader>
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-md bg-accent/15 text-accent">
                <Lightbulb className="h-4 w-4" />
              </div>
              <CardTitle className="text-base">How the Engine Thinks</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-3 text-sm text-muted-foreground">
            <p>The intelligence engine parses your input and infers:</p>
            <ul className="space-y-1.5 text-xs">
              <li>· <span className="text-foreground font-medium">Complexity tier</span> — Simple, Standard, or Enterprise</li>
              <li>· <span className="text-foreground font-medium">Deployment model</span> — IaaS / PaaS / Hybrid (auto)</li>
              <li>· <span className="text-foreground font-medium">Layered architecture</span> — Security → Network → Compute → Data → DR</li>
              <li>· <span className="text-foreground font-medium">Service mapping</span> — ECS, SLB, RDS, OSS, WAF, CDN, MaxCompute…</li>
              <li>· <span className="text-foreground font-medium">Assumptions</span> — flags missing data with smart defaults</li>
              <li>· <span className="text-foreground font-medium">Validation</span> — checks HA, DR, security, cost</li>
            </ul>
            <div className="rounded-md bg-primary/5 border border-primary/20 p-3 text-xs text-foreground">
              <strong>Tip:</strong> Even a one-sentence input like <em>"I need 4 VMs for my app"</em> will produce a full multi-tier design with assumptions.
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
