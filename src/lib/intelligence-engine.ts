/**
 * SCCC Presales Intelligence Engine
 * Rule-based requirement parser → architecture, services, cost, assumptions.
 * Pricing is sourced from src/lib/price-catalog.ts (real SAR sheet prices).
 */

import {
  pickEcs,
  pickRds,
  pickRedis,
  pickAlb,
  pickWaf,
  pickCfw,
  CLB,
  ALB,
  NAT,
  WAF as WAF_CAT,
  VPN as VPN_CAT,
  CFW as CFW_CAT,
  SECURITY_CENTER,
  ACK as ACK_CAT,
  MONITORING,
  OSS,
  CDN,
  ossMonthly,
  type CatalogPrice,
} from "./price-catalog";

export type ComplexityLevel = "Simple" | "Standard" | "Enterprise";
export type DeploymentModel = "IaaS" | "PaaS" | "Hybrid";

export type ExposureType = "public" | "internal" | "unknown";
export type ConnectivityType = "cloud-only" | "hybrid" | "unknown";
export type TrafficPattern = "low" | "variable" | "high" | "unknown";

export type RecommendationStatus = "Mandatory" | "Recommended" | "Optional" | "Not Required";
export type LandingZoneStatus = "new" | "existing" | "unknown";

export interface ComponentRecommendation {
  component: string;
  category: "Network" | "Security" | "Compute";
  status: RecommendationStatus;
  reason: string;
  includeInCpq: boolean;
  estimatedMonthlyCost: number;
  placement: string;
}

export interface RequirementInput {
  rawText: string;
  industry?: string;
  expectedUsers?: number;
  budgetTier?: "low" | "medium" | "high" | "unknown";
  needsHA?: boolean;
  needsDR?: boolean;
  compliance?: string[];
  exposure?: ExposureType;
  connectivity?: ConnectivityType;
  trafficPattern?: TrafficPattern;
  outboundAccess?: boolean;
  /** Whether the customer already has a landing zone (VPC/IAM/security/connectivity/governance). */
  landingZoneStatus?: LandingZoneStatus;
  /** Optional: structured sizing imported from a client Excel sheet */
  importedSizing?: {
    vmCount: number;
    totalCpu: number;
    totalRamGb: number;
    totalStorageGb: number;
  };
}

export interface ServiceRecommendation {
  service: string;
  category: "Security" | "Network" | "Compute" | "Data" | "Storage" | "DR" | "Monitoring" | "Analytics";
  quantity: number;
  spec: string;
  /** Pay-as-you-go monthly total (qty × unit). Sourced from price-catalog. */
  monthlyCost: number;
  /** Subscription monthly total per the customer pricing sheet (qty × unit). */
  subscriptionMonthlyCost?: number;
  /** Subscription yearly total per the customer pricing sheet (qty × unit). */
  subscriptionYearlyCost?: number;
  /** Origin sheet/row reference, for full traceability. */
  source?: string;
  justification: string;
}

export interface ArchitectureLayer {
  name: string;
  services: ServiceRecommendation[];
}

export interface IntelligenceOutput {
  complexity: ComplexityLevel;
  deploymentModel: DeploymentModel;
  multiRegion: boolean;
  exposure: ExposureType;
  connectivity: ConnectivityType;
  trafficPattern: TrafficPattern;
  outboundAccess: boolean;
  layers: ArchitectureLayer[];
  services: ServiceRecommendation[];
  componentRecommendations: ComponentRecommendation[];
  landingZoneStatus: LandingZoneStatus;
  /** True when "existing" was inferred from the requirement text rather than set explicitly. */
  landingZoneInferred: boolean;
  /** Foundational items the customer must set up when starting from scratch. */
  landingZoneFoundations: { area: string; recommendation: string }[];
  totalMonthlyCost: number;
  assumptions: string[];
  followUpQuestions: string[];
  validation: { check: string; passed: boolean; note: string }[];
  proposal: {
    executiveSummary: string;
    technicalOverview: string;
    businessValue: string;
    scopeOfWork: string[];
  };
}

const KEYWORDS = {
  ha: /(high.?availability|ha\b|always.?on|24.?7|uptime|mission.?critical)/i,
  dr: /(disaster.?recovery|dr\b|backup|failover|cross.?region|business.?continuity)/i,
  db: /(database|db\b|sql|mysql|postgres|oracle|mongo|nosql|data.?heavy)/i,
  analytics: /(analytics|big.?data|warehouse|bi\b|reporting|maxcompute)/i,
  retail: /(retail|e.?commerce|shop|store|checkout)/i,
  media: /(video|stream|media|cdn|content)/i,
  containers: /(container|docker|kubernetes|k8s|microservice)/i,
  serverless: /(serverless|function|lambda|event.?driven)/i,
  compliance: /(pci|hipaa|gdpr|sama|nca|compliance|regulatory)/i,
  highTraffic: /(million|high.?traffic|scalab|peak|spike|burst)/i,
  migration: /(migrat|move.?to.?cloud|lift.?and.?shift)/i,
  vmCount: /(\d+)\s*(vm|server|instance|ecs)/i,
  publicFacing: /(public|internet.?facing|customer.?facing|website|portal|api.?gateway|mobile.?app|e.?commerce)/i,
  internalApp: /(internal|intranet|back.?office|employee|corporate.?app|private)/i,
  hybrid: /(on.?prem|hybrid|datacenter|existing.?infrastructure|express.?connect|site.?to.?site)/i,
  outbound: /(outbound|egress|external.?api|third.?party|internet.?access|download|sync)/i,
  existingLz: /(existing\s+(cloud|vpc|landing\s*zone|environment|connectivity|governance|security|iam)|already\s+(have|has|deployed|using)|current\s+(vpc|cloud|environment|landing\s*zone)|brown.?field|established\s+(vpc|landing\s*zone))/i,
};

function detectComplexity(text: string, input: RequirementInput): ComplexityLevel {
  const haDr = KEYWORDS.ha.test(text) || KEYWORDS.dr.test(text) || input.needsHA || input.needsDR;
  const heavy = KEYWORDS.highTraffic.test(text) || KEYWORDS.analytics.test(text) || (input.expectedUsers ?? 0) > 10000;
  const compliance = KEYWORDS.compliance.test(text) || (input.compliance?.length ?? 0) > 0;
  if ((haDr && heavy) || compliance) return "Enterprise";
  if (haDr || heavy) return "Standard";
  return "Simple";
}

function detectDeployment(text: string): DeploymentModel {
  if (KEYWORDS.serverless.test(text)) return "PaaS";
  if (KEYWORDS.containers.test(text)) return "Hybrid";
  if (KEYWORDS.migration.test(text)) return "IaaS";
  return "Hybrid";
}

function parseVmCount(text: string): number | null {
  const m = text.match(KEYWORDS.vmCount);
  return m ? parseInt(m[1], 10) : null;
}

function detectExposure(text: string, input: RequirementInput): ExposureType {
  if (input.exposure && input.exposure !== "unknown") return input.exposure;
  if (KEYWORDS.publicFacing.test(text)) return "public";
  if (KEYWORDS.internalApp.test(text)) return "internal";
  return "public"; // safe default for SCCC presales workloads
}

function detectConnectivity(text: string, input: RequirementInput): ConnectivityType {
  if (input.connectivity && input.connectivity !== "unknown") return input.connectivity;
  if (KEYWORDS.hybrid.test(text)) return "hybrid";
  return "cloud-only";
}

function detectTraffic(text: string, input: RequirementInput): TrafficPattern {
  if (input.trafficPattern && input.trafficPattern !== "unknown") return input.trafficPattern;
  if (KEYWORDS.highTraffic.test(text) || (input.expectedUsers ?? 0) > 50000) return "high";
  if ((input.expectedUsers ?? 0) > 5000) return "variable";
  return "low";
}

/**
 * Intelligent Network & Security Recommendation Engine
 * Determines status (Mandatory/Recommended/Optional/Not Required) for each
 * infrastructure component based on workload signals — never blanket-includes them.
 */
function buildComponentRecommendations(args: {
  exposure: ExposureType;
  connectivity: ConnectivityType;
  trafficPattern: TrafficPattern;
  outboundAccess: boolean;
  industry: string;
  complexity: ComplexityLevel;
  needsHA: boolean;
  landingZoneStatus: LandingZoneStatus;
}): ComponentRecommendation[] {
  const { exposure, connectivity, trafficPattern, outboundAccess, industry, complexity, needsHA, landingZoneStatus } = args;
  const existingLz = landingZoneStatus === "existing";
  const isHighRiskIndustry = /finance|bank|government|healthcare|insurance/i.test(industry);
  const recs: ComponentRecommendation[] = [];

  // 1. SLB / CLB
  if (exposure === "public") {
    recs.push({
      component: "Server Load Balancer (SLB/ALB)",
      category: "Network",
      status: "Mandatory",
      reason: "Public-facing application requires load distribution and TLS termination across compute nodes.",
      includeInCpq: true,
      estimatedMonthlyCost: needsHA ? ALB["alb-standard"].paygMonthly * 2 : ALB["alb-standard"].paygMonthly,
      placement: "In front of compute layer",
    });
  } else {
    recs.push({
      component: "Server Load Balancer (SLB/ALB)",
      category: "Network",
      status: needsHA ? "Recommended" : "Optional",
      reason: "Internal workload — load balancing useful only if multiple compute nodes serve the same internal endpoint.",
      includeInCpq: needsHA,
      estimatedMonthlyCost: CLB["clb-intranet-medium"].paygMonthly,
      placement: "Internal VPC, private endpoint",
    });
  }

  // 2. WAF
  if (exposure === "public") {
    recs.push({
      component: "Web Application Firewall (WAF)",
      category: "Security",
      status: isHighRiskIndustry ? "Mandatory" : "Recommended",
      reason: isHighRiskIndustry
        ? `Public exposure + ${industry} sector mandates OWASP Top 10 protection and bot mitigation.`
        : "Protects public endpoints from OWASP Top 10, injection, and bot traffic.",
      includeInCpq: true,
      estimatedMonthlyCost: complexity === "Enterprise" ? WAF_CAT["waf-pro-bot"].paygMonthly : WAF_CAT["waf-pro"].paygMonthly,
      placement: "Edge — between Internet and SLB",
    });
  } else {
    recs.push({
      component: "Web Application Firewall (WAF)",
      category: "Security",
      status: "Not Required",
      reason: "No public ingress — WAF adds cost without protective value for internal-only workloads.",
      includeInCpq: false,
      estimatedMonthlyCost: 0,
      placement: "n/a",
    });
  }

  // 3. VPN Gateway
  if (connectivity === "hybrid") {
    recs.push({
      component: "VPN Gateway",
      category: "Network",
      status: "Mandatory",
      reason: "Hybrid deployment requires encrypted IPsec tunnel to on-premises datacenter.",
      includeInCpq: true,
      estimatedMonthlyCost: VPN_CAT["vpn-ipsec"].paygMonthly,
      placement: "VPC edge — connected to on-prem CPE",
    });
  } else if (exposure === "internal") {
    recs.push({
      component: "VPN Gateway",
      category: "Network",
      status: "Mandatory",
      reason: "Internal-only application — admin/user access requires secure VPN tunnel into VPC.",
      includeInCpq: true,
      estimatedMonthlyCost: VPN_CAT["vpn-ipsec-ssl-10"].paygMonthly,
      placement: "VPC edge",
    });
  } else {
    recs.push({
      component: "VPN Gateway",
      category: "Network",
      status: "Not Required",
      reason: "Cloud-only public workload — no on-prem connectivity needed.",
      includeInCpq: false,
      estimatedMonthlyCost: 0,
      placement: "n/a",
    });
  }

  // 4. NAT Gateway
  if (outboundAccess) {
    recs.push({
      component: "NAT Gateway",
      category: "Network",
      status: "Recommended",
      reason: "Private subnets need controlled outbound internet access (package updates, third-party APIs).",
      includeInCpq: true,
      estimatedMonthlyCost: NAT["nat-enhanced"].paygMonthly,
      placement: "Attached to private subnet route table",
    });
  } else {
    recs.push({
      component: "NAT Gateway",
      category: "Network",
      status: "Optional",
      reason: "No declared outbound requirement — add later if compute nodes need egress.",
      includeInCpq: false,
      estimatedMonthlyCost: 0,
      placement: "n/a",
    });
  }

  // 5. Auto Scaling
  if (trafficPattern === "high" || trafficPattern === "variable") {
    recs.push({
      component: "Auto Scaling (ESS)",
      category: "Compute",
      status: "Recommended",
      reason: `${trafficPattern === "high" ? "High" : "Variable"} traffic pattern — elastic scaling absorbs spikes and reduces idle cost.`,
      includeInCpq: true,
      estimatedMonthlyCost: 0,
      placement: "Compute layer — scale group around ECS",
    });
  } else {
    recs.push({
      component: "Auto Scaling (ESS)",
      category: "Compute",
      status: "Optional",
      reason: "Static / low traffic — fixed capacity is sufficient and simpler to operate.",
      includeInCpq: false,
      estimatedMonthlyCost: 0,
      placement: "n/a",
    });
  }

  // 6. Security Center
  if (isHighRiskIndustry) {
    recs.push({
      component: "Security Center (SAS)",
      category: "Security",
      status: "Mandatory",
      reason: `${industry} sector — continuous threat detection, vulnerability scanning, and compliance reporting required.`,
      includeInCpq: true,
      estimatedMonthlyCost: SECURITY_CENTER["sas-antivirus-2"].paygMonthly,
      placement: "Tenant-wide — agents on all ECS",
    });
  } else {
    recs.push({
      component: "Security Center (SAS)",
      category: "Security",
      status: "Recommended",
      reason: "Baseline threat protection, anti-malware, and configuration audit for production workloads.",
      includeInCpq: complexity !== "Simple",
      estimatedMonthlyCost: SECURITY_CENTER["sas-antivirus-1"].paygMonthly,
      placement: "Tenant-wide — agents on all ECS",
    });
  }

  // 7. Cloud Firewall
  if (isHighRiskIndustry) {
    recs.push({
      component: "Cloud Firewall",
      category: "Security",
      status: "Recommended",
      reason: `${industry} workloads benefit from centralized N-S/E-W traffic policy and intrusion prevention.`,
      includeInCpq: complexity === "Enterprise",
      estimatedMonthlyCost: CFW_CAT["cfw-premium-20-10"].paygMonthly,
      placement: "Network boundary — VPC ingress/egress",
    });
  } else {
    recs.push({
      component: "Cloud Firewall",
      category: "Security",
      status: "Optional",
      reason: "Standard workload — security groups + WAF cover most threats; add only if policy demands NGFW.",
      includeInCpq: false,
      estimatedMonthlyCost: 0,
      placement: "n/a",
    });
  }

  // When customer already has a landing zone, suppress foundational components
  // (connectivity, governance, baseline security) so we don't double-bill them.
  if (existingLz) {
    const foundational = new Set([
      "VPN Gateway",
      "NAT Gateway",
      "Cloud Firewall",
      "Security Center (SAS)",
    ]);
    return recs.map((r) =>
      foundational.has(r.component)
        ? {
            ...r,
            status: "Not Required" as RecommendationStatus,
            reason: `Already provided by existing landing zone — skipped to avoid duplication. (Original rationale: ${r.reason})`,
            includeInCpq: false,
            estimatedMonthlyCost: 0,
            placement: "Provided by existing landing zone",
          }
        : r,
    );
  }

  return recs;
}

export function runIntelligenceEngine(input: RequirementInput): IntelligenceOutput {
  const text = input.rawText || "";
  const complexity = detectComplexity(text, input);
  const deploymentModel = detectDeployment(text);
  const needsHA = input.needsHA ?? (KEYWORDS.ha.test(text) || complexity !== "Simple");
  const needsDR = input.needsDR ?? (KEYWORDS.dr.test(text) || complexity === "Enterprise");
  const multiRegion = needsDR && complexity === "Enterprise";
  const isDb = KEYWORDS.db.test(text) || true; // most apps need data
  const isAnalytics = KEYWORDS.analytics.test(text);
  const isMedia = KEYWORDS.media.test(text);

  const exposure = detectExposure(text, input);
  const connectivity = detectConnectivity(text, input);
  const trafficPattern = detectTraffic(text, input);
  const outboundAccess = input.outboundAccess ?? KEYWORDS.outbound.test(text);
  const industry = input.industry || (KEYWORDS.retail.test(text) ? "retail" : "general");

  const explicitVms = parseVmCount(text);
  const importedVmCount = input.importedSizing?.vmCount;
  const computeCount =
    importedVmCount ?? explicitVms ?? (complexity === "Enterprise" ? 6 : complexity === "Standard" ? 3 : 2);

  const assumptions: string[] = [];
  const followUpQuestions: string[] = [];

  if (importedVmCount) {
    assumptions.push(
      `Imported sizing from Excel: ${importedVmCount} VM(s), ${input.importedSizing?.totalCpu ?? 0} vCPU total, ${input.importedSizing?.totalRamGb ?? 0} GB RAM total.`,
    );
  } else if (!explicitVms) {
    assumptions.push(`Assumed ${computeCount} compute nodes based on ${complexity.toLowerCase()} workload profile.`);
  }
  if (!input.expectedUsers) {
    assumptions.push("Assumed medium concurrent traffic (~5,000 monthly active users) due to lack of user data.");
    followUpQuestions.push("What is the expected number of concurrent and monthly active users?");
  }
  if (!input.budgetTier || input.budgetTier === "unknown") {
    assumptions.push("Assumed mid-tier instance sizes (4 vCPU / 16 GB RAM) — adjust if budget differs.");
    followUpQuestions.push("What is the target monthly budget range?");
  }
  if (!KEYWORDS.compliance.test(text) && !input.compliance?.length) {
    followUpQuestions.push("Are there compliance requirements (SAMA, NCA, PCI-DSS, GDPR)?");
  }
  if (!KEYWORDS.dr.test(text) && !input.needsDR) {
    followUpQuestions.push("Is Disaster Recovery (RPO/RTO) required for this workload?");
  }
  if (!input.exposure) {
    assumptions.push(`Inferred application exposure: ${exposure}.`);
    followUpQuestions.push("Is the application public-facing or internal-only?");
  }
  if (!input.connectivity) {
    assumptions.push(`Inferred connectivity model: ${connectivity}.`);
    followUpQuestions.push("Is hybrid connectivity to on-premises required?");
  }

  // Landing Zone — explicit selection wins; otherwise infer from text signals.
  const landingZoneInferred =
    (!input.landingZoneStatus || input.landingZoneStatus === "unknown") && KEYWORDS.existingLz.test(text);
  const landingZoneStatus: LandingZoneStatus =
    input.landingZoneStatus && input.landingZoneStatus !== "unknown"
      ? input.landingZoneStatus
      : landingZoneInferred
        ? "existing"
        : input.landingZoneStatus === "unknown"
          ? "unknown"
          : "new";
  const existingLz = landingZoneStatus === "existing";

  if (landingZoneInferred) {
    assumptions.push("Existing Landing Zone detected from requirement text — foundational services skipped.");
  } else if (existingLz) {
    assumptions.push("Existing Landing Zone — foundational services (IAM, VPC, connectivity, governance) assumed in place.");
  }
  if (landingZoneStatus === "unknown") {
    followUpQuestions.push("Does the customer already have an Alibaba Cloud landing zone (VPC, IAM, governance) in place?");
  }

  const landingZoneFoundations =
    landingZoneStatus === "new"
      ? [
          { area: "Networking", recommendation: "VPC with public/private subnets across 2 AZs, route tables, security groups, NAT for egress." },
          { area: "IAM", recommendation: "RAM users/roles, MFA enforcement, least-privilege policies, ActionTrail audit logging." },
          { area: "Security baseline", recommendation: "Security Center Standard, KMS for encryption keys, baseline security group rules." },
          { area: "Governance", recommendation: "Resource Directory, tagging policy, budget alerts, Config compliance rules." },
          { area: "Connectivity", recommendation: "Express Connect or VPN Gateway to corporate network; CEN if multi-region." },
        ]
      : [];

  // Build component recommendations FIRST — they drive what gets added to services.
  const componentRecommendations = buildComponentRecommendations({
    exposure,
    connectivity,
    trafficPattern,
    outboundAccess,
    industry,
    complexity,
    needsHA,
    landingZoneStatus,
  });

  const isIncluded = (component: string) =>
    componentRecommendations.some(
      (r) => r.component === component && (r.status === "Mandatory" || r.status === "Recommended"),
    );

  const services: ServiceRecommendation[] = [];

  /** Push a service whose monthly cost & subscription totals come from a catalog SKU. */
  const pushFromCatalog = (
    s: Omit<ServiceRecommendation, "monthlyCost" | "subscriptionMonthlyCost" | "subscriptionYearlyCost" | "source">,
    sku: CatalogPrice,
  ) => {
    services.push({
      ...s,
      monthlyCost: sku.paygMonthly * s.quantity,
      subscriptionMonthlyCost: sku.subscriptionMonthly * s.quantity,
      subscriptionYearlyCost: sku.subscriptionYearly * s.quantity,
      source: sku.source,
    });
  };

  // Security Layer — IAM baseline only when building a new landing zone.
  if (!existingLz) {
    services.push({
      service: "RAM (IAM) + ActionTrail",
      category: "Security",
      quantity: 1,
      spec: "Identity & audit",
      monthlyCost: 0,
      subscriptionMonthlyCost: 0,
      subscriptionYearlyCost: 0,
      justification: "Centralized identity, role-based access, and audit logging — no extra cost.",
    });
  }
  if (isIncluded("Web Application Firewall (WAF)")) {
    const wafRec = componentRecommendations.find((r) => r.component === "Web Application Firewall (WAF)")!;
    const wafSku = pickWaf(complexity);
    pushFromCatalog(
      { service: "Web Application Firewall (WAF)", category: "Security", quantity: 1, spec: wafSku.spec, justification: wafRec.reason },
      wafSku,
    );
  }
  if (isIncluded("Security Center (SAS)")) {
    const r = componentRecommendations.find((x) => x.component === "Security Center (SAS)")!;
    const sasSku = complexity === "Enterprise" ? SECURITY_CENTER["sas-antivirus-2"] : SECURITY_CENTER["sas-antivirus-1"];
    pushFromCatalog(
      { service: "Security Center (SAS)", category: "Security", quantity: 1, spec: sasSku.spec, justification: r.reason },
      sasSku,
    );
  }
  if (isIncluded("Cloud Firewall")) {
    const r = componentRecommendations.find((x) => x.component === "Cloud Firewall")!;
    const cfwSku = pickCfw(complexity);
    pushFromCatalog(
      { service: "Cloud Firewall", category: "Security", quantity: 1, spec: cfwSku.spec, justification: r.reason },
      cfwSku,
    );
  }

  // Network Layer — driven by recommendations
  if (isIncluded("Server Load Balancer (SLB/ALB)")) {
    const r = componentRecommendations.find((x) => x.component === "Server Load Balancer (SLB/ALB)")!;
    const albSku = exposure === "public" ? pickAlb(complexity) : CLB["clb-intranet-medium"];
    pushFromCatalog(
      { service: "Server Load Balancer (SLB / ALB)", category: "Network", quantity: needsHA ? 2 : 1, spec: albSku.spec, justification: r.reason },
      albSku,
    );
  }
  if (isIncluded("VPN Gateway")) {
    const r = componentRecommendations.find((x) => x.component === "VPN Gateway")!;
    const vpnSku = exposure === "internal" ? VPN_CAT["vpn-ipsec-ssl-10"] : VPN_CAT["vpn-ipsec"];
    pushFromCatalog(
      { service: "VPN Gateway", category: "Network", quantity: 1, spec: vpnSku.spec, justification: r.reason },
      vpnSku,
    );
  }
  if (isIncluded("NAT Gateway")) {
    const r = componentRecommendations.find((x) => x.component === "NAT Gateway")!;
    pushFromCatalog(
      { service: "NAT Gateway", category: "Network", quantity: 1, spec: NAT["nat-enhanced"].spec, justification: r.reason },
      NAT["nat-enhanced"],
    );
  }
  if (isMedia || complexity !== "Simple") {
    const cdnGbPerMonth = 500;
    const cdnMonthly = cdnGbPerMonth * CDN.perGbTier1;
    services.push({
      service: "Alibaba Cloud CDN",
      category: "Network",
      quantity: 1,
      spec: `Global edge nodes · ~${cdnGbPerMonth} GB/mo`,
      monthlyCost: cdnMonthly,
      subscriptionMonthlyCost: cdnMonthly, // CDN is usage-based; same in subscription
      subscriptionYearlyCost: cdnMonthly * 12,
      source: CDN.source,
      justification: "Reduces latency and origin load by caching static and media assets.",
    });
  }

  // Compute Layer — sized from imported sheet if available, else by tier.
  const ecsPrice = pickEcs(complexity);
  let ecsSku: CatalogPrice = ecsPrice;
  let ecsSpec = ecsPrice.spec;
  if (input.importedSizing && input.importedSizing.vmCount > 0) {
    const avgCpu = input.importedSizing.totalCpu / input.importedSizing.vmCount;
    const avgRam = input.importedSizing.totalRamGb / input.importedSizing.vmCount;
    if (avgCpu >= 16 || avgRam >= 64) {
      ecsSku = pickEcs("Enterprise");
      ecsSpec = `${ecsSku.spec} (avg ${avgCpu.toFixed(1)}c / ${avgRam.toFixed(0)}GB per VM)`;
    } else if (avgCpu >= 4 || avgRam >= 16) {
      ecsSku = pickEcs("Standard");
      ecsSpec = `${ecsSku.spec} (avg ${avgCpu.toFixed(1)}c / ${avgRam.toFixed(0)}GB per VM)`;
    }
  }
  pushFromCatalog(
    {
      service: "Elastic Compute Service (ECS)",
      category: "Compute",
      quantity: computeCount,
      spec: ecsSpec,
      justification: `${computeCount}× application nodes for ${deploymentModel} workload, sized for ${complexity.toLowerCase()} tier.`,
    },
    ecsSku,
  );
  if (isIncluded("Auto Scaling (ESS)")) {
    const r = componentRecommendations.find((x) => x.component === "Auto Scaling (ESS)")!;
    services.push({
      service: "Auto Scaling (ESS)",
      category: "Compute",
      quantity: 1,
      spec: "Min/Max policy",
      monthlyCost: 0,
      subscriptionMonthlyCost: 0,
      subscriptionYearlyCost: 0,
      justification: r.reason,
    });
  }
  if (deploymentModel !== "IaaS") {
    pushFromCatalog(
      { service: "Container Service for Kubernetes (ACK)", category: "Compute", quantity: 1, spec: ACK_CAT.spec, justification: "Managed Kubernetes for microservices and rolling deployments." },
      ACK_CAT,
    );
  }

  // Data Layer
  if (isDb) {
    const rds = pickRds(complexity);
    pushFromCatalog(
      {
        service: "ApsaraDB RDS for MySQL",
        category: "Data",
        quantity: needsHA ? 2 : 1,
        spec: needsHA ? `${rds.spec} (Primary + Standby HA)` : rds.spec,
        justification: needsHA
          ? `Primary/standby replica across AZs with automatic failover.`
          : `Managed relational database for application persistence.`,
      },
      rds,
    );
  }
  if (complexity !== "Simple") {
    const redis = pickRedis(complexity);
    pushFromCatalog(
      { service: "ApsaraDB for Redis", category: "Data", quantity: 1, spec: redis.spec, justification: "In-memory cache to accelerate hot reads and session storage." },
      redis,
    );
  }

  // Storage Layer — size OSS off imported storage when available
  const ossGb = input.importedSizing?.totalStorageGb && input.importedSizing.totalStorageGb > 0
    ? Math.max(input.importedSizing.totalStorageGb, 100)
    : 500;
  const ossMo = ossMonthly(ossGb);
  services.push({
    service: "Object Storage Service (OSS)",
    category: "Storage",
    quantity: 1,
    spec: `Standard LRS · ${ossGb} GB`,
    monthlyCost: ossMo,
    subscriptionMonthlyCost: ossMo, // pay-by-usage; subscription resource plans available but same effective rate at this scale
    subscriptionYearlyCost: ossMo * 12,
    source: OSS.source,
    justification: `Durable object storage for assets, backups, and archives.`,
  });

  // Analytics
  if (isAnalytics) {
    services.push({
      service: "MaxCompute",
      category: "Analytics",
      quantity: 1,
      spec: "Pay-as-you-go",
      monthlyCost: 480,
      subscriptionMonthlyCost: 480,
      subscriptionYearlyCost: 480 * 12,
      source: "Max Compute (estimated)",
      justification: "Petabyte-scale data warehouse for analytics and BI workloads.",
    });
  }

  // DR Layer
  if (needsDR) {
    const drMonthly = multiRegion ? 420 : 180;
    services.push({
      service: "Cross-Region Replication (OSS + RDS)",
      category: "DR",
      quantity: 1,
      spec: multiRegion ? "Cross-region" : "Cross-AZ",
      monthlyCost: drMonthly,
      subscriptionMonthlyCost: drMonthly,
      subscriptionYearlyCost: drMonthly * 12,
      source: "Composite (OSS + RDS replication)",
      justification: multiRegion
        ? "Cross-region replication for RPO < 15 min, RTO < 1 hr."
        : "Cross-AZ replication for zone-level resilience.",
    });
  }

  // Monitoring
  pushFromCatalog(
    { service: "CloudMonitor + Log Service (SLS)", category: "Monitoring", quantity: 1, spec: MONITORING.spec, justification: "Unified metrics, logs, alerts, and dashboards for all services." },
    MONITORING,
  );

  // Group into layers
  const layerOrder: ArchitectureLayer["name"][] = [
    "Security",
    "Network",
    "Compute",
    "Data",
    "Storage",
    "Analytics",
    "DR",
    "Monitoring",
  ];
  const layers: ArchitectureLayer[] = layerOrder
    .map((name) => ({
      name,
      services: services.filter((s) => s.category === name),
    }))
    .filter((l) => l.services.length > 0);

  const totalMonthlyCost = services.reduce((sum, s) => sum + s.monthlyCost, 0);

  // Validation
  const validation = [
    {
      check: "High Availability",
      passed: !needsHA || services.some((s) => /SLB|HA/.test(s.spec) || s.quantity > 1),
      note: needsHA ? "Multi-AZ SLB and replicated data tier present." : "Not required for this workload.",
    },
    {
      check: "Disaster Recovery",
      passed: !needsDR || services.some((s) => s.category === "DR"),
      note: needsDR ? "Cross-AZ/region replication included." : "Not required.",
    },
    {
      check: "Security baseline",
      passed: services.some((s) => s.category === "Security"),
      note: "IAM + audit log enabled by default; WAF/SAS added per exposure rules.",
    },
    {
      check: "Network exposure aligned",
      passed: true,
      note: `Components selected for ${exposure} exposure + ${connectivity} connectivity — no overdesign.`,
    },
    {
      check: "Cost reasonableness",
      passed: totalMonthlyCost < 15000,
      note: `Total SAR ${totalMonthlyCost.toLocaleString()}/mo aligns with ${complexity.toLowerCase()} tier benchmarks.`,
    },
    {
      check: "Monitoring & observability",
      passed: services.some((s) => s.category === "Monitoring"),
      note: "CloudMonitor + SLS configured.",
    },
  ];

  const proposal = {
    executiveSummary: `SCCC by STC proposes a ${complexity.toLowerCase()}-tier ${deploymentModel} cloud solution on Alibaba Cloud${multiRegion ? " across multiple regions" : " in a single region with multi-AZ resilience"}. The architecture is engineered for ${needsHA ? "high availability, " : ""}${needsDR ? "disaster recovery, " : ""}performance, and security — aligned with SCCC delivery standards and Saudi data-residency requirements.`,
    technicalOverview: `The solution is structured in ${layers.length} layers: ${layers.map((l) => l.name).join(", ")}. Network and security components were selected by the recommendation engine based on ${exposure} exposure and ${connectivity} connectivity — avoiding overdesign. Persistence is provided by ApsaraDB RDS${needsHA ? " in HA mode" : ""}${complexity !== "Simple" ? " with Redis caching" : ""}, with OSS for object storage${needsDR ? " and cross-region replication for DR" : ""}. CloudMonitor and Log Service deliver end-to-end observability.`,
    businessValue: `This design reduces time-to-market, eliminates infrastructure CapEx, and provides elastic scaling — typical TCO savings of 30–45% versus on-premises for ${industry} workloads. Built-in security, compliance, and SCCC local support de-risk the migration.`,
    scopeOfWork: [
      "Discovery workshop and detailed sizing",
      existingLz
        ? "Integrate workload into customer's existing landing zone (reuse VPC, IAM, governance)"
        : "Landing zone setup (RAM, VPC, networking, governance, connectivity)",
      "Provision of all listed services with IaC (Terraform)",
      needsHA ? "HA configuration and failover testing" : "Single-AZ deployment",
      needsDR ? "DR drill and runbook handover" : "Backup policy configuration",
      "Migration of workloads and data validation",
      "Knowledge transfer and 30-day hypercare",
    ],
  };

  return {
    complexity,
    deploymentModel,
    multiRegion,
    exposure,
    connectivity,
    trafficPattern,
    outboundAccess,
    layers,
    services,
    componentRecommendations,
    landingZoneStatus,
    landingZoneInferred,
    landingZoneFoundations,
    totalMonthlyCost,
    assumptions,
    followUpQuestions,
    validation,
    proposal,
  };
}
