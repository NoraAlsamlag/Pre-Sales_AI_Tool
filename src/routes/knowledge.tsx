import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, Server, Database, Shield, Network, HardDrive, BarChart3, Activity, Repeat } from "lucide-react";

export const Route = createFileRoute("/knowledge")({
  head: () => ({
    meta: [
      { title: "Knowledge Library — SCCC Presales" },
      { name: "description", content: "Searchable Alibaba Cloud service catalog with use cases and SCCC best practices." },
      { property: "og:title", content: "Knowledge Library — SCCC Presales" },
      { property: "og:description", content: "Alibaba Cloud service catalog and best practices." },
    ],
  }),
  component: KnowledgePage,
});

const CATALOG = [
  { name: "ECS", category: "Compute", icon: Server, desc: "Elastic Compute Service — scalable virtual machines with custom specs and pay-as-you-go billing.", useCases: ["Web servers", "Application backends", "Lift-and-shift migrations"] },
  { name: "ACK", category: "Compute", icon: Server, desc: "Container Service for Kubernetes — managed K8s with multi-AZ control plane.", useCases: ["Microservices", "CI/CD pipelines", "Stateless apps"] },
  { name: "Function Compute", category: "Compute", icon: Server, desc: "Event-driven serverless platform with sub-second scaling.", useCases: ["Event processing", "API backends", "Scheduled jobs"] },
  { name: "SLB / ALB", category: "Network", icon: Network, desc: "Server Load Balancer — Layer 4 / 7 traffic distribution across multi-AZ.", useCases: ["High availability", "TLS termination", "Path-based routing"] },
  { name: "CDN", category: "Network", icon: Network, desc: "Global content delivery with 2,800+ edge nodes.", useCases: ["Static assets", "Video streaming", "API acceleration"] },
  { name: "VPC", category: "Network", icon: Network, desc: "Isolated virtual private cloud with custom subnets and routing.", useCases: ["Network isolation", "Hybrid connectivity", "Multi-tier apps"] },
  { name: "WAF", category: "Security", icon: Shield, desc: "Web Application Firewall blocking OWASP Top 10 and bot attacks.", useCases: ["Public web apps", "Compliance", "DDoS mitigation"] },
  { name: "RAM", category: "Security", icon: Shield, desc: "Resource Access Management — granular IAM policies and roles.", useCases: ["Least-privilege access", "Federated identity", "Audit"] },
  { name: "RDS", category: "Data", icon: Database, desc: "Managed relational database (MySQL, PostgreSQL, SQL Server, Oracle).", useCases: ["OLTP", "ERP backends", "SaaS multi-tenant"] },
  { name: "PolarDB", category: "Data", icon: Database, desc: "Cloud-native distributed relational database with sub-second failover.", useCases: ["High concurrency", "Mission-critical OLTP", "Read-heavy workloads"] },
  { name: "Redis", category: "Data", icon: Database, desc: "ApsaraDB for Redis — in-memory cache with cluster and persistence.", useCases: ["Session storage", "Hot data caching", "Leaderboards"] },
  { name: "OSS", category: "Storage", icon: HardDrive, desc: "Object Storage Service — durable, encrypted, multi-class storage.", useCases: ["Static assets", "Backups", "Data lake"] },
  { name: "MaxCompute", category: "Analytics", icon: BarChart3, desc: "Petabyte-scale data warehouse for batch analytics.", useCases: ["BI reporting", "ETL pipelines", "Machine learning"] },
  { name: "CloudMonitor", category: "Monitoring", icon: Activity, desc: "Unified metrics, alerts, and dashboards for all services.", useCases: ["SLA monitoring", "Capacity planning", "Incident response"] },
  { name: "SLS", category: "Monitoring", icon: Activity, desc: "Log Service — collect, query, and analyze logs at scale.", useCases: ["Centralized logging", "Audit trails", "Anomaly detection"] },
  { name: "HBR", category: "DR", icon: Repeat, desc: "Hybrid Backup Recovery — cross-region backup and restore.", useCases: ["DR drills", "Compliance retention", "Ransomware recovery"] },
];

const CATEGORY_COLORS: Record<string, string> = {
  Compute: "bg-primary/10 text-primary border-primary/30",
  Network: "bg-chart-3/15 text-chart-3 border-chart-3/30",
  Security: "bg-destructive/10 text-destructive border-destructive/30",
  Data: "bg-accent/15 text-accent-foreground border-accent/40",
  Storage: "bg-muted text-foreground border-border",
  Analytics: "bg-warning/15 text-warning-foreground border-warning/30",
  Monitoring: "bg-success/15 text-success-foreground border-success/30",
  DR: "bg-chart-5/15 text-chart-5 border-chart-5/30",
};

function KnowledgePage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string | null>(null);

  const categories = Array.from(new Set(CATALOG.map((c) => c.category)));
  const filtered = CATALOG.filter(
    (s) =>
      (!cat || s.category === cat) &&
      (!q ||
        s.name.toLowerCase().includes(q.toLowerCase()) ||
        s.desc.toLowerCase().includes(q.toLowerCase()) ||
        s.useCases.some((u) => u.toLowerCase().includes(q.toLowerCase())))
  );

  return (
    <AppLayout
      title="Knowledge Library"
      subtitle="Alibaba Cloud service catalog · SCCC best practices"
    >
      <div className="space-y-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search services, use cases…"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <button
              onClick={() => setCat(null)}
              className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${!cat ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
            >
              All
            </button>
            {categories.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`text-xs px-3 py-1.5 rounded-md border transition-colors ${cat === c ? "bg-primary text-primary-foreground border-primary" : "border-border hover:bg-muted"}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((s) => (
            <Card key={s.name} className="shadow-card hover:shadow-elegant transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-9 w-9 items-center justify-center rounded-md bg-primary/10 text-primary">
                      <s.icon className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="text-sm font-bold text-foreground">{s.name}</div>
                      <Badge variant="outline" className={`text-[9px] mt-0.5 ${CATEGORY_COLORS[s.category]}`}>{s.category}</Badge>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed mb-3">{s.desc}</p>
                <div className="space-y-1">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Use cases</div>
                  <div className="flex flex-wrap gap-1">
                    {s.useCases.map((u) => (
                      <span key={u} className="text-[10px] px-2 py-0.5 rounded-full bg-muted text-foreground">{u}</span>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
          {filtered.length === 0 && (
            <div className="col-span-full text-center py-10 text-sm text-muted-foreground">
              No services match your search.
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
