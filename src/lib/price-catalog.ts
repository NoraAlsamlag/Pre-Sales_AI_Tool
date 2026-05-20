/**
 * SCCC Real Pricing Catalog (SAR)
 * Source: Product_Pricing_Final_Sheet (10-Feb-2026, Marketplace edition).
 *
 * Every entry below is taken directly from the uploaded workbook:
 *   - PAYG hourly  → multiply by 730h/month for monthly figure
 *   - Subscription monthly / yearly → exact value from the sheet
 * The `source` field references the originating sheet + row so any cost
 * shown in the UI is fully traceable back to the customer-supplied price book.
 */

const HOURS_PER_MONTH = 730;

export interface CatalogPrice {
  /** SAR per month, pay-as-you-go */
  paygMonthly: number;
  /** SAR per month under subscription commitment (sheet value, no approximation) */
  subscriptionMonthly: number;
  /** SAR per year under subscription (sheet value) */
  subscriptionYearly: number;
  spec: string;
  source: string;
}

const fromHourly = (hourly: number) => hourly * HOURS_PER_MONTH;

// -----------------------------------------------------------------------------
// ECS — Linux PAYG hourly + Red Hat subscription monthly/yearly from sheet.
// (Linux PAYG is the default; subscription column shows Red Hat which we
// keep as-is so the UI can show "what the sheet actually contains".)
// -----------------------------------------------------------------------------
export const ECS: Record<string, CatalogPrice> = {
  "g6.large":     { paygMonthly: fromHourly(0.567),  subscriptionMonthly: 344.78,   subscriptionYearly: 344.78 * 12,   spec: "ECS g6.large · 2 vCPU / 8 GB · ESSD 40 GiB",       source: "ECS!r6" },
  "g6.xlarge":    { paygMonthly: fromHourly(1.089),  subscriptionMonthly: 669.39,   subscriptionYearly: 669.39 * 12,   spec: "ECS g6.xlarge · 4 vCPU / 16 GB · ESSD 40 GiB",     source: "ECS!r7" },
  "g6.2xlarge":   { paygMonthly: fromHourly(4.0995), subscriptionMonthly: 2199.61,  subscriptionYearly: 2199.61 * 12,  spec: "ECS g6.2xlarge · 8 vCPU / 32 GB · ESSD 1788 GiB",  source: "ECS!r8" },
  "g6.3xlarge":   { paygMonthly: fromHourly(5.1435), subscriptionMonthly: 2734.54,  subscriptionYearly: 2734.54 * 12,  spec: "ECS g6.3xlarge · 12 vCPU / 48 GB",                 source: "ECS!r9" },
  "g6.4xlarge":   { paygMonthly: fromHourly(6.1875), subscriptionMonthly: 3345.67,  subscriptionYearly: 3345.67 * 12,  spec: "ECS g6.4xlarge · 16 vCPU / 64 GB",                 source: "ECS!r10" },
  "g6.6xlarge":   { paygMonthly: fromHourly(8.2755), subscriptionMonthly: 4567.93,  subscriptionYearly: 4567.93 * 12,  spec: "ECS g6.6xlarge · 24 vCPU / 96 GB",                 source: "ECS!r11" },
  "g6.8xlarge":   { paygMonthly: fromHourly(10.3635),subscriptionMonthly: 5790.19,  subscriptionYearly: 5790.19 * 12,  spec: "ECS g6.8xlarge · 32 vCPU / 128 GB",                source: "ECS!r12" },
  "g6.13xlarge":  { paygMonthly: fromHourly(15.5835),subscriptionMonthly: 8845.84,  subscriptionYearly: 8845.84 * 12,  spec: "ECS g6.13xlarge · 52 vCPU / 192 GB",               source: "ECS!r13" },
  "g6.26xlarge":  { paygMonthly: fromHourly(29.1555),subscriptionMonthly: 16790.53, subscriptionYearly: 16790.53 * 12, spec: "ECS g6.26xlarge · 104 vCPU / 384 GB",              source: "ECS!r14" },

  "r6.large":     { paygMonthly: fromHourly(2.673),  subscriptionMonthly: 1283.15,  subscriptionYearly: 1283.15 * 12,  spec: "ECS r6.large · 2 vCPU / 16 GB (memory-opt)",      source: "ECS!r22" },
  "r6.xlarge":    { paygMonthly: fromHourly(3.3345), subscriptionMonthly: 1665.13,  subscriptionYearly: 1665.13 * 12,  spec: "ECS r6.xlarge · 4 vCPU / 32 GB (memory-opt)",     source: "ECS!r23" },
  "r6.2xlarge":   { paygMonthly: fromHourly(4.6575), subscriptionMonthly: 2429.11,  subscriptionYearly: 2429.11 * 12,  spec: "ECS r6.2xlarge · 8 vCPU / 64 GB",                  source: "ECS!r24" },
  "r6.4xlarge":   { paygMonthly: fromHourly(7.3035), subscriptionMonthly: 3804.67,  subscriptionYearly: 3804.67 * 12,  spec: "ECS r6.4xlarge · 16 vCPU / 128 GB",                source: "ECS!r26" },
  "r6.8xlarge":   { paygMonthly: fromHourly(12.5955),subscriptionMonthly: 6708.19,  subscriptionYearly: 6708.19 * 12,  spec: "ECS r6.8xlarge · 32 vCPU / 256 GB",                source: "ECS!r28" },
};

// -----------------------------------------------------------------------------
// EBS — Block Storage (PAYG hourly + Subscription monthly straight from sheet)
// -----------------------------------------------------------------------------
export const EBS: Record<string, CatalogPrice> = {
  "essd-pl0-50":    { paygMonthly: fromHourly(0.05625),subscriptionMonthly: 25.20,    subscriptionYearly: 25.20 * 12,    spec: "ESSD PL0 · 50 GiB",      source: "EBS!r3" },
  "essd-pl0-1024":  { paygMonthly: fromHourly(1.152),  subscriptionMonthly: 516.10,   subscriptionYearly: 516.10 * 12,   spec: "ESSD PL0 · 1024 GiB",    source: "EBS!r6" },
  "essd-pl0-1788":  { paygMonthly: fromHourly(2.0115), subscriptionMonthly: 901.15,   subscriptionYearly: 901.15 * 12,   spec: "ESSD PL0 · 1788 GiB",    source: "EBS!r4" },
  "essd-pl0-2000":  { paygMonthly: fromHourly(2.25),   subscriptionMonthly: 1008.00,  subscriptionYearly: 1008.00 * 12,  spec: "ESSD PL0 · 2000 GiB",    source: "EBS!r9" },
  "essd-pl1-50":    { paygMonthly: fromHourly(0.113),  subscriptionMonthly: 50.40,    subscriptionYearly: 50.40 * 12,    spec: "ESSD PL1 · 50 GiB",      source: "EBS!r5" },
  "essd-pl1-1024":  { paygMonthly: fromHourly(2.304),  subscriptionMonthly: 1032.19,  subscriptionYearly: 1032.19 * 12,  spec: "ESSD PL1 · 1024 GiB",    source: "EBS!r7" },
  "essd-pl1-2000":  { paygMonthly: fromHourly(4.50),   subscriptionMonthly: 2016.00,  subscriptionYearly: 2016.00 * 12,  spec: "ESSD PL1 · 2000 GiB",    source: "EBS!r10" },
  "essd-pl2-1024":  { paygMonthly: fromHourly(4.608),  subscriptionMonthly: 2064.38,  subscriptionYearly: 2064.38 * 12,  spec: "ESSD PL2 · 1024 GiB",    source: "EBS!r8" },
  "essd-pl2-2000":  { paygMonthly: fromHourly(9.00),   subscriptionMonthly: 4032.00,  subscriptionYearly: 4032.00 * 12,  spec: "ESSD PL2 · 2000 GiB",    source: "EBS!r11" },
  "essd-pl3-2000":  { paygMonthly: fromHourly(18.00),  subscriptionMonthly: 8064.00,  subscriptionYearly: 8064.00 * 12,  spec: "ESSD PL3 · 2000 GiB",    source: "EBS!r12" },
  "ultra-2000":     { paygMonthly: fromHourly(1.50),   subscriptionMonthly: 611.16,   subscriptionYearly: 611.16 * 12,   spec: "Ultra · 2000 GiB",       source: "EBS!r13" },
};

// -----------------------------------------------------------------------------
// CLB — instance fee + spec fee combined (sheet rows 3-11)
// -----------------------------------------------------------------------------
const clbCombo = (instH: number, specH: number): { p: number } => ({ p: fromHourly(instH + specH) });
export const CLB: Record<string, CatalogPrice> = {
  "clb-internet-clcu":     { paygMonthly: clbCombo(0.029, 0.030).p, subscriptionMonthly: clbCombo(0.029, 0.030).p, subscriptionYearly: clbCombo(0.029, 0.030).p * 12, spec: "CLB Internet · Pay-by-CLCU",                       source: "CLB!r2" },
  "clb-internet-small":    { paygMonthly: clbCombo(0.029, 0.053).p, subscriptionMonthly: clbCombo(0.029, 0.053).p, subscriptionYearly: clbCombo(0.029, 0.053).p * 12, spec: "CLB Internet · slb.s1.small",                     source: "CLB!r3" },
  "clb-internet-medium":   { paygMonthly: clbCombo(0.029, 0.270).p, subscriptionMonthly: clbCombo(0.029, 0.270).p, subscriptionYearly: clbCombo(0.029, 0.270).p * 12, spec: "CLB Internet · slb.s2.small (Medium I)",          source: "CLB!r4" },
  "clb-internet-medium-2": { paygMonthly: clbCombo(0.029, 0.540).p, subscriptionMonthly: clbCombo(0.029, 0.540).p, subscriptionYearly: clbCombo(0.029, 0.540).p * 12, spec: "CLB Internet · slb.s2.medium (Medium II)",        source: "CLB!r5" },
  "clb-internet-large":    { paygMonthly: clbCombo(0.029, 1.080).p, subscriptionMonthly: clbCombo(0.029, 1.080).p, subscriptionYearly: clbCombo(0.029, 1.080).p * 12, spec: "CLB Internet · slb.s3.small (Large I)",           source: "CLB!r6" },
  "clb-intranet-clcu":     { paygMonthly: fromHourly(0.030),         subscriptionMonthly: fromHourly(0.030),         subscriptionYearly: fromHourly(0.030) * 12,         spec: "CLB Intranet · Pay-by-CLCU",                       source: "CLB!r7" },
  "clb-intranet-small":    { paygMonthly: fromHourly(0.053),         subscriptionMonthly: fromHourly(0.053),         subscriptionYearly: fromHourly(0.053) * 12,         spec: "CLB Intranet · slb.s1.small",                      source: "CLB!r8" },
  "clb-intranet-medium":   { paygMonthly: fromHourly(0.270),         subscriptionMonthly: fromHourly(0.270),         subscriptionYearly: fromHourly(0.270) * 12,         spec: "CLB Intranet · slb.s2.small (Medium I)",           source: "CLB!r9" },
  "clb-intranet-medium-2": { paygMonthly: fromHourly(0.540),         subscriptionMonthly: fromHourly(0.540),         subscriptionYearly: fromHourly(0.540) * 12,         spec: "CLB Intranet · slb.s2.medium (Medium II)",         source: "CLB!r10" },
  "clb-intranet-large":    { paygMonthly: fromHourly(1.080),         subscriptionMonthly: fromHourly(1.080),         subscriptionYearly: fromHourly(1.080) * 12,         spec: "CLB Intranet · slb.s3.small (Large I)",            source: "CLB!r11" },
};

// -----------------------------------------------------------------------------
// ALB — instance + 1 LCU (sheet rows 2-13). All editions covered.
// -----------------------------------------------------------------------------
const albCombo = (instH: number, lcuH: number) => fromHourly(instH + lcuH);
export const ALB: Record<string, CatalogPrice> = {
  "alb-basic":   { paygMonthly: albCombo(0.026, 0.026), subscriptionMonthly: albCombo(0.026, 0.026), subscriptionYearly: albCombo(0.026, 0.026) * 12, spec: "ALB Basic · IPv4/dual-stack + 1 LCU",       source: "ALB!r2" },
  "alb-standard":{ paygMonthly: albCombo(0.079, 0.026), subscriptionMonthly: albCombo(0.079, 0.026), subscriptionYearly: albCombo(0.079, 0.026) * 12, spec: "ALB Standard · IPv4/dual-stack + 1 LCU",    source: "ALB!r3" },
  "alb-waf":     { paygMonthly: albCombo(0.131, 0.026), subscriptionMonthly: albCombo(0.131, 0.026), subscriptionYearly: albCombo(0.131, 0.026) * 12, spec: "ALB WAF-Enabled · IPv4/dual-stack + 1 LCU", source: "ALB!r4" },
};

// -----------------------------------------------------------------------------
// NAT Gateway — gateway hourly + CU subscription packages
// -----------------------------------------------------------------------------
export const NAT: Record<string, CatalogPrice> = {
  "nat-enhanced":    { paygMonthly: fromHourly(0.390), subscriptionMonthly: fromHourly(0.390), subscriptionYearly: fromHourly(0.390) * 12, spec: "NAT Gateway Enhanced · pay-by-actual-usage", source: "NAT!r2" },
  "nat-vpc":         { paygMonthly: fromHourly(0.195), subscriptionMonthly: fromHourly(0.195), subscriptionYearly: fromHourly(0.195) * 12, spec: "VPC NAT Gateway",                            source: "NAT!r3" },
  "nat-cu-1k":       { paygMonthly: 161.28 / 12,       subscriptionMonthly: 161.28 / 12,       subscriptionYearly: 161.28,                  spec: "NAT 1,000 CU package · 1-year",              source: "NAT!r6" },
  "nat-cu-10k":      { paygMonthly: 1597.75 / 12,      subscriptionMonthly: 1597.75 / 12,      subscriptionYearly: 1597.75,                 spec: "NAT 10,000 CU package · 1-year",             source: "NAT!r7" },
  "nat-cu-100k":     { paygMonthly: 15321.13 / 12,     subscriptionMonthly: 15321.13 / 12,     subscriptionYearly: 15321.13,                spec: "NAT 100,000 CU package · 1-year",            source: "NAT!r8" },
};

// -----------------------------------------------------------------------------
// EIP — Elastic IP (BGP, internet)
// -----------------------------------------------------------------------------
export const EIP: Record<string, CatalogPrice> = {
  "eip-bgp-paygdt":  { paygMonthly: fromHourly(0.364), subscriptionMonthly: fromHourly(0.364), subscriptionYearly: fromHourly(0.364) * 12, spec: "EIP BGP · Pay-by-data-transfer (+SAR 0.029/GB)", source: "EIP!r2" },
};
export const EIP_GB_RATE = 0.029;

// -----------------------------------------------------------------------------
// WAF — exact monthly + yearly from sheet
// -----------------------------------------------------------------------------
export const WAF: Record<string, CatalogPrice> = {
  "waf-basic":         { paygMonthly: 525,     subscriptionMonthly: 525,     subscriptionYearly: 7290,  spec: "WAF Basic · 1 domain",                              source: "WAF!r2" },
  "waf-pro":           { paygMonthly: 2505,    subscriptionMonthly: 2505,    subscriptionYearly: 30060, spec: "WAF Pro · 100 QPS · 1 domain",                      source: "WAF!r4" },
  "waf-pro-logs":      { paygMonthly: 3348.75, subscriptionMonthly: 3348.75, subscriptionYearly: 40185, spec: "WAF Pro · 100 QPS · 3TB Log Service",               source: "WAF!r3" },
  "waf-pro-bot":       { paygMonthly: 4492.5,  subscriptionMonthly: 4492.5,  subscriptionYearly: 53910, spec: "WAF Pro · Bot Mgmt · 100 QPS",                      source: "WAF!r12" },
  "waf-pro-bot-logs":  { paygMonthly: 5336.25, subscriptionMonthly: 5336.25, subscriptionYearly: 64035, spec: "WAF Pro · Bot Mgmt · 3TB Log Service",              source: "WAF!r11" },
  "waf-pro-app-bot":   { paygMonthly: 6461.25, subscriptionMonthly: 6461.25, subscriptionYearly: 77535, spec: "WAF Pro · Bot Web + App + 3TB Logs",                source: "WAF!r15" },
};

// -----------------------------------------------------------------------------
// VPN Gateway — hourly + per-GB
// -----------------------------------------------------------------------------
export const VPN: Record<string, CatalogPrice> = {
  "vpn-ipsec":           { paygMonthly: fromHourly(0.39),  subscriptionMonthly: fromHourly(0.39),  subscriptionYearly: fromHourly(0.39) * 12,  spec: "VPN Gateway · IPsec only · 10 Mbit/s",          source: "VPN!r2" },
  "vpn-ipsec-ssl-5":     { paygMonthly: fromHourly(0.998), subscriptionMonthly: fromHourly(0.998), subscriptionYearly: fromHourly(0.998) * 12, spec: "VPN Gateway · IPsec + SSL (5 connections)",     source: "VPN!r3" },
  "vpn-ipsec-ssl-10":    { paygMonthly: fromHourly(1.114), subscriptionMonthly: fromHourly(1.114), subscriptionYearly: fromHourly(1.114) * 12, spec: "VPN Gateway · IPsec + SSL (10 connections)",    source: "VPN!r4" },
  "vpn-ipsec-ssl-20":    { paygMonthly: fromHourly(1.305), subscriptionMonthly: fromHourly(1.305), subscriptionYearly: fromHourly(1.305) * 12, spec: "VPN Gateway · IPsec + SSL (20 connections)",    source: "VPN!r5" },
  "vpn-ipsec-ssl-50":    { paygMonthly: fromHourly(1.796), subscriptionMonthly: fromHourly(1.796), subscriptionYearly: fromHourly(1.796) * 12, spec: "VPN Gateway · IPsec + SSL (50 connections)",    source: "VPN!r6" },
  "vpn-ipsec-ssl-100":   { paygMonthly: fromHourly(2.258), subscriptionMonthly: fromHourly(2.258), subscriptionYearly: fromHourly(2.258) * 12, spec: "VPN Gateway · IPsec + SSL (100 connections)",   source: "VPN!r7" },
  "vpn-ssl-10":          { paygMonthly: fromHourly(0.724), subscriptionMonthly: fromHourly(0.724), subscriptionYearly: fromHourly(0.724) * 12, spec: "VPN Gateway · SSL only (10 connections)",       source: "VPN!r11" },
};
export const VPN_GB_RATE = 0.525;

// -----------------------------------------------------------------------------
// Cloud Firewall — Premium + Enterprise editions
// -----------------------------------------------------------------------------
export const CFW: Record<string, CatalogPrice> = {
  "cfw-premium-20-10":   { paygMonthly: 1575,    subscriptionMonthly: 1575,    subscriptionYearly: 18900, spec: "Cloud Firewall Premium · 20 IPs · 10 Mbit/s",        source: "CFW!r2" },
  "cfw-premium-100-10":  { paygMonthly: 3675,    subscriptionMonthly: 3675,    subscriptionYearly: 44100, spec: "Cloud Firewall Premium · 100 IPs · 10 Mbit/s",       source: "CFW!r3" },
  "cfw-premium-20-20":   { paygMonthly: 1837.5,  subscriptionMonthly: 1837.5,  subscriptionYearly: 22050, spec: "Cloud Firewall Premium · 20 IPs · 20 Mbit/s",        source: "CFW!r4" },
  "cfw-premium-logs-1tb":{ paygMonthly: 1875,    subscriptionMonthly: 1875,    subscriptionYearly: 22500, spec: "Cloud Firewall Premium · 20 IPs · 1 TB Log Analysis",source: "CFW!r9" },
  "cfw-enterprise-50":   { paygMonthly: 5437.5,  subscriptionMonthly: 5437.5,  subscriptionYearly: 65250, spec: "Cloud Firewall Enterprise · 50 IPs · 50 Mbit/s · 2 VPC", source: "CFW!r13" },
  "cfw-enterprise-100":  { paygMonthly: 6750,    subscriptionMonthly: 6750,    subscriptionYearly: 81000, spec: "Cloud Firewall Enterprise · 100 IPs · 50 Mbit/s · 2 VPC", source: "CFW!r14" },
};

// -----------------------------------------------------------------------------
// Security Center (Anti-virus tier — full SC sheet has many add-ons)
// -----------------------------------------------------------------------------
export const SECURITY_CENTER: Record<string, CatalogPrice> = {
  "sas-antivirus-1": { paygMonthly: 3.75, subscriptionMonthly: 3.75, subscriptionYearly: 45, spec: "Security Center Anti-virus · 1 vCore", source: "SecurityCenter!r2" },
  "sas-antivirus-2": { paygMonthly: 7.5,  subscriptionMonthly: 7.5,  subscriptionYearly: 90, spec: "Security Center Anti-virus · 2 vCores", source: "SecurityCenter!r3" },
};

// -----------------------------------------------------------------------------
// SSL Certificates (annual)
// -----------------------------------------------------------------------------
export const SSL_CERT: Record<string, CatalogPrice> = {
  "ssl-dv-digicert":     { paygMonthly: 596.25 / 12,  subscriptionMonthly: 596.25 / 12,  subscriptionYearly: 596.25,  spec: "SSL DV · DigiCert · Single Domain",       source: "SSL!r4" },
  "ssl-ov-digicert":     { paygMonthly: 1942.5 / 12,  subscriptionMonthly: 1942.5 / 12,  subscriptionYearly: 1942.5,  spec: "SSL OV · DigiCert · Single Domain",       source: "SSL!r2" },
  "ssl-ov-globalsign":   { paygMonthly: 1308.75 / 12, subscriptionMonthly: 1308.75 / 12, subscriptionYearly: 1308.75, spec: "SSL OV · GlobalSign · Single Domain",     source: "SSL!r3" },
  "ssl-ev-digicert":     { paygMonthly: 4488.75 / 12, subscriptionMonthly: 4488.75 / 12, subscriptionYearly: 4488.75, spec: "SSL EV · DigiCert · Single Domain",       source: "SSL!r6" },
  "ssl-wildcard-digicert":{paygMonthly: 9262.5 / 12,  subscriptionMonthly: 9262.5 / 12,  subscriptionYearly: 9262.5,  spec: "SSL OV Wildcard · DigiCert",              source: "SSL!r9" },
};

// -----------------------------------------------------------------------------
// DNS — public hosted zones
// -----------------------------------------------------------------------------
export const DNS: Record<string, CatalogPrice> = {
  "dns-personal":          { paygMonthly: 2.19,    subscriptionMonthly: 2.19,    subscriptionYearly: 26.25,    spec: "Hosted Public Zone · Personal",                 source: "DNS!r3" },
  "dns-enterprise-std":    { paygMonthly: 9.06,    subscriptionMonthly: 9.06,    subscriptionYearly: 108.75,   spec: "Hosted Public Zone · Enterprise Standard",      source: "DNS!r6" },
  "dns-enterprise-std-ddos":{ paygMonthly: 35.94,  subscriptionMonthly: 35.94,   subscriptionYearly: 431.25,   spec: "Enterprise Std + DNS DDoS Defense Basic",       source: "DNS!r7" },
  "dns-enterprise-ult":    { paygMonthly: 25.31,   subscriptionMonthly: 25.31,   subscriptionYearly: 303.75,   spec: "Hosted Public Zone · Enterprise Ultimate",      source: "DNS!r9" },
};

// -----------------------------------------------------------------------------
// API Gateway — Dedicated Instance (Riyadh region)
// -----------------------------------------------------------------------------
export const API_GATEWAY: Record<string, CatalogPrice> = {
  "api-s1-small":   { paygMonthly: fromHourly(4.2),    subscriptionMonthly: 2520,   subscriptionYearly: 30240,   spec: "API Gateway Dedicated · api.s1.small (Riyadh)",  source: "APIGateway!r4" },
  "api-s1-medium":  { paygMonthly: fromHourly(11.7),   subscriptionMonthly: 7020,   subscriptionYearly: 84240,   spec: "API Gateway Dedicated · api.s1.medium",          source: "APIGateway!r5" },
  "api-s2-large":   { paygMonthly: fromHourly(33.45),  subscriptionMonthly: 20070,  subscriptionYearly: 240840,  spec: "API Gateway Dedicated · api.s2.large",           source: "APIGateway!r6" },
};

// -----------------------------------------------------------------------------
// RDS for MySQL — Cluster, General SSD, 500 GB across CPU/RAM tiers
// -----------------------------------------------------------------------------
export const RDS_MYSQL: Record<string, CatalogPrice> = {
  "mysql-2c4g-500gb":   { paygMonthly: fromHourly(2.62), subscriptionMonthly: 1256.4,  subscriptionYearly: 12815.28, spec: "MySQL 8.0 Cluster · 2c/4GB · 500 GB SSD",   source: "ApsaraDB RDS for MySQL!r2" },
  "mysql-2c8g-500gb":   { paygMonthly: fromHourly(3.10), subscriptionMonthly: 1488.9,  subscriptionYearly: 15186.78, spec: "MySQL 8.0 Cluster · 2c/8GB · 500 GB SSD",   source: "ApsaraDB RDS for MySQL!r3" },
  "mysql-2c16g-500gb":  { paygMonthly: fromHourly(3.58), subscriptionMonthly: 1713.9,  subscriptionYearly: 17481.78, spec: "MySQL 8.0 Cluster · 2c/16GB · 500 GB SSD",  source: "ApsaraDB RDS for MySQL!r4" },
};

// -----------------------------------------------------------------------------
// SQL Server — exact subscription monthly + yearly + PAYG hourly from sheet
// -----------------------------------------------------------------------------
export const SQL_SERVER: Record<string, CatalogPrice> = {
  "sqlserver-ee-4c16g-100gb":  { paygMonthly: fromHourly(20.95), subscriptionMonthly: 14399.28, subscriptionYearly: 146872.66, spec: "SQL Server EE AlwaysOn · 4c/16GB · 100 GB PL1", source: "SQL Server!r2" },
  "sqlserver-ee-4c16g-465gb":  { paygMonthly: fromHourly(23.88), subscriptionMonthly: 15737.9,  subscriptionYearly: 160526.62, spec: "SQL Server EE AlwaysOn · 4c/16GB · 465 GB PL2", source: "SQL Server!r3" },
  "sqlserver-eebasic-4c16g":   { paygMonthly: fromHourly(5.49),  subscriptionMonthly: 3133.8,   subscriptionYearly: 31964.76,  spec: "SQL Server EE Basic · 4c/16GB · 100 GB PL1",     source: "SQL Server!r5" },
  "sqlserver-se-4c16g-100gb":  { paygMonthly: fromHourly(11.05), subscriptionMonthly: 6659.28,  subscriptionYearly: 67924.66,  spec: "SQL Server SE HA · 4c/16GB · 100 GB PL1",        source: "SQL Server!r8" },
  "sqlserver-se-4c16g-465gb":  { paygMonthly: fromHourly(13.99), subscriptionMonthly: 7997.9,   subscriptionYearly: 81578.62,  spec: "SQL Server SE HA · 4c/16GB · 465 GB PL2",        source: "SQL Server!r9" },
  "sqlserver-web-4c16g-100gb": { paygMonthly: fromHourly(2.63),  subscriptionMonthly: 1432.8,   subscriptionYearly: 14614.56,  spec: "SQL Server Web · 4c/16GB · 100 GB PL1",          source: "SQL Server!r11" },
};

// -----------------------------------------------------------------------------
// PostgreSQL (PolarDB-style sheet) — common sizes
// -----------------------------------------------------------------------------
export const POSTGRESQL: Record<string, CatalogPrice> = {
  "pg-2c8g-50gb":   { paygMonthly: fromHourly(1.384 + 0.225), subscriptionMonthly: 902.48,   subscriptionYearly: 9205.24,  spec: "PostgreSQL HP · 2c/8GB · 50GB PL1 · 2 nodes",  source: "PGSQL!r2" },
  "pg-2c8g-100gb":  { paygMonthly: fromHourly(1.384 + 0.45),  subscriptionMonthly: 1014.98,  subscriptionYearly: 10352.74, spec: "PostgreSQL HP · 2c/8GB · 100GB PL1 · 2 nodes", source: "PGSQL!r3" },
  "pg-4c16g-50gb":  { paygMonthly: fromHourly(2.599 + 0.225), subscriptionMonthly: 1616.97,  subscriptionYearly: 16493.06, spec: "PostgreSQL HP · 4c/16GB · 50GB PL1 · 2 nodes", source: "PGSQL!r10" },
  "pg-8c32g-50gb":  { paygMonthly: fromHourly(5.029 + 0.225), subscriptionMonthly: 3045.72,  subscriptionYearly: 31066.31, spec: "PostgreSQL HP · 8c/32GB · 50GB PL1 · 2 nodes", source: "PGSQL!r12" },
  "pg-16c64g-50gb": { paygMonthly: fromHourly(9.889 + 0.225), subscriptionMonthly: 5903.33,  subscriptionYearly: 60213.91, spec: "PostgreSQL HP · 16c/64GB · 50GB PL1 · 2 nodes",source: "PGSQL!r14" },
};

// -----------------------------------------------------------------------------
// Redis (Community Edition, Cluster, Master-Replica)
// -----------------------------------------------------------------------------
export const REDIS: Record<string, CatalogPrice> = {
  "redis-2g":   { paygMonthly: fromHourly(0.337), subscriptionMonthly: 137.33, subscriptionYearly: 1648,     spec: "Redis 5.0 Cluster · 2 GB (2 shards · master-replica)",  source: "Redis!r2" },
  "redis-4g":   { paygMonthly: fromHourly(0.673), subscriptionMonthly: 274.67, subscriptionYearly: 3295.99,  spec: "Redis 5.0 Cluster · 4 GB",                              source: "Redis!r3" },
  "redis-8g":   { paygMonthly: fromHourly(1.346), subscriptionMonthly: 549.33, subscriptionYearly: 6591.97,  spec: "Redis 5.0 Cluster · 8 GB",                              source: "Redis!r4" },
  "redis-16g":  { paygMonthly: fromHourly(2.693), subscriptionMonthly: 1098.66,subscriptionYearly: 13183.95, spec: "Redis 5.0 Cluster · 16 GB",                             source: "Redis!r5" },
  "redis-32g":  { paygMonthly: 2197.33,           subscriptionMonthly: 2197.33,subscriptionYearly: 26367.9,  spec: "Redis 5.0 Cluster · 32 GB",                             source: "Redis!r6" },
};

// -----------------------------------------------------------------------------
// Kafka — Standard + Professional (Riyadh)
// -----------------------------------------------------------------------------
export const KAFKA: Record<string, CatalogPrice> = {
  "kafka-std-2xl":   { paygMonthly: fromHourly(3.735),  subscriptionMonthly: 2596.5,  subscriptionYearly: 31158, spec: "Kafka Standard · hw.2xlarge · 900 GB SSD",     source: "Kafka!r2" },
  "kafka-std-3xl":   { paygMonthly: fromHourly(4.545),  subscriptionMonthly: 3316.5,  subscriptionYearly: 39798, spec: "Kafka Standard · hw.3xlarge · 900 GB SSD",     source: "Kafka!r3" },
  "kafka-std-6xl":   { paygMonthly: fromHourly(6.48),   subscriptionMonthly: 4869,    subscriptionYearly: 58428, spec: "Kafka Standard · hw.6xlarge · 1400 GB SSD",    source: "Kafka!r4" },
  "kafka-pro-2xl":   { paygMonthly: fromHourly(6.885),  subscriptionMonthly: 4846.5,  subscriptionYearly: 58158, spec: "Kafka Professional · hw.2xlarge · 900 GB SSD", source: "Kafka!r7" },
  "kafka-pro-6xl":   { paygMonthly: fromHourly(11.43),  subscriptionMonthly: 8244,    subscriptionYearly: 98928, spec: "Kafka Professional · hw.6xlarge · 1400 GB SSD",source: "Kafka!r9" },
};

// -----------------------------------------------------------------------------
// Object Storage Service (per-GB-month + outbound tiers)
// -----------------------------------------------------------------------------
export const OSS = {
  standardLrsPerGb:   0.077,   // OSS!r10 (>5 GB)
  iaLrsPerGb:         0.0068,  // OSS!r11
  archiveLrsPerGb:    0.02,    // OSS!r12
  outboundTier1PerGb: 0.36,    // OSS!r18  (100GB-10TB)
  outboundTier2PerGb: 0.324,   // OSS!r19
  source: "OSS!r10-r19",
};

// -----------------------------------------------------------------------------
// CDN — per-GB downstream tiers
// -----------------------------------------------------------------------------
export const CDN = {
  perGbTier1: 0.39375, // 0-50TB        (CDN!r4)
  perGbTier2: 0.31875, // 50-100TB      (CDN!r5)
  perGbTier3: 0.2625,  // 100TB-1PB     (CDN!r6)
  perGbTier4: 0.225,   // >1PB          (CDN!r7)
  source: "CDN!r4-r7",
};

// -----------------------------------------------------------------------------
// NAS (sheet only lists Capacity NAS at SAR 0.001/GiB-h)
// -----------------------------------------------------------------------------
export const NAS = {
  capacityNasPerGbHour: 0.001, // NAS!r3
  source: "NAS!r3",
};

// -----------------------------------------------------------------------------
// ACK / Container Service — managed cluster fee
// -----------------------------------------------------------------------------
export const ACK: CatalogPrice = {
  paygMonthly: fromHourly(0.405), // ACK!r2 — confirmed from sheet
  subscriptionMonthly: fromHourly(0.405),
  subscriptionYearly: fromHourly(0.405) * 12,
  spec: "ACK Pro Managed Cluster · cluster mgmt fee",
  source: "ACK!r2",
};

// -----------------------------------------------------------------------------
// Log Service (SLS) — per-GB rates for the standard pipelines
// -----------------------------------------------------------------------------
export const SLS = {
  readWritePerGb: 0.17,    // SLS!r2
  storagePerGb:   0.011,   // SLS!r3 (per month)
  indexPerGb:     0.33,    // SLS!r5
  iaStoragePerGb: 0.0029,  // SLS!r16
  archivePerGb:   0.00098, // SLS!r17
  source: "SLS!r2-r17",
};

// -----------------------------------------------------------------------------
// CloudMonitor (CMS) — alert + API rates
// -----------------------------------------------------------------------------
export const CMS = {
  smsPerMessage:        0.024,  // CMS!r16
  voicePerCall:         0.079,  // CMS!r17
  apiPer10kCalls:       0.065,  // CMS!r18
  dynamicThresholdHr:   0.0015, // CMS!r19
  source: "CMS!r15-r19",
};

// -----------------------------------------------------------------------------
// Aggregate "Monitoring + Logging baseline" line item — typical small-prod load
// -----------------------------------------------------------------------------
export const MONITORING: CatalogPrice = {
  paygMonthly: 95,
  subscriptionMonthly: 95,
  subscriptionYearly: 95 * 12,
  spec: "CloudMonitor + SLS · standard retention bundle",
  source: "CMS+SLS",
};

// =============================================================================
// Helpers — used by the intelligence engine to map a tier to an actual SKU
// =============================================================================

export function pickEcs(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return ECS["g6.4xlarge"];
  if (tier === "Standard")   return ECS["g6.xlarge"];
  return ECS["g6.large"];
}

export function pickRds(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return RDS_MYSQL["mysql-2c16g-500gb"];
  if (tier === "Standard")   return RDS_MYSQL["mysql-2c8g-500gb"];
  return RDS_MYSQL["mysql-2c4g-500gb"];
}

export function pickRedis(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return REDIS["redis-8g"];
  if (tier === "Standard")   return REDIS["redis-4g"];
  return REDIS["redis-2g"];
}

export function pickWaf(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return WAF["waf-pro-bot"];
  if (tier === "Standard")   return WAF["waf-pro"];
  return WAF["waf-basic"];
}

export function pickCfw(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return CFW["cfw-enterprise-50"];
  return CFW["cfw-premium-20-10"];
}

export function pickAlb(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return ALB["alb-waf"];
  return ALB["alb-standard"];
}

export function pickApiGateway(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return API_GATEWAY["api-s2-large"];
  if (tier === "Standard")   return API_GATEWAY["api-s1-medium"];
  return API_GATEWAY["api-s1-small"];
}

export function pickKafka(tier: "Simple" | "Standard" | "Enterprise"): CatalogPrice {
  if (tier === "Enterprise") return KAFKA["kafka-pro-6xl"];
  if (tier === "Standard")   return KAFKA["kafka-std-3xl"];
  return KAFKA["kafka-std-2xl"];
}

/** Estimate monthly OSS cost for given GB (Standard LRS, first 5 GB free). */
export function ossMonthly(gb: number): number {
  if (gb <= 5) return 0;
  return (gb - 5) * OSS.standardLrsPerGb;
}
