import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useProjects, deleteProject } from "@/lib/project-store";
import {
  ClipboardList,
  Network,
  Banknote,
  FileText,
  TrendingUp,
  Zap,
  ArrowRight,
  Plus,
  Trash2,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { formatSAR, formatSARCompact } from "@/lib/currency";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Dashboard — SCCC Presales Intelligence Platform" },
      { name: "description", content: "SCCC by STC presales intelligence dashboard for Alibaba Cloud solution architects." },
      { property: "og:title", content: "SCCC Presales Intelligence — Dashboard" },
      { property: "og:description", content: "Design enterprise cloud solutions on Alibaba Cloud in minutes." },
    ],
  }),
  component: Dashboard,
});

function Dashboard() {
  const projects = useProjects();
  const totalValue = projects.reduce((s, p) => s + p.output.totalMonthlyCost * 12, 0);
  const enterpriseCount = projects.filter((p) => p.output.complexity === "Enterprise").length;

  const kpis = [
    {
      label: "Active Projects",
      value: projects.length.toString(),
      icon: ClipboardList,
      hint: "Saved assessments",
      color: "text-primary bg-primary/10",
    },
    {
      label: "Pipeline Value",
      value: formatSARCompact(totalValue),
      icon: Banknote,
      hint: "Estimated annual",
      color: "text-accent bg-accent/15",
    },
    {
      label: "Enterprise Designs",
      value: enterpriseCount.toString(),
      icon: TrendingUp,
      hint: "Multi-tier HA/DR",
      color: "text-warning bg-warning/15",
    },
    {
      label: "Avg. Time-to-Design",
      value: "< 2 min",
      icon: Zap,
      hint: "From input to proposal",
      color: "text-success bg-success/15",
    },
  ];

  return (
    <AppLayout
      title="Presales Dashboard"
      subtitle="SCCC by STC · Alibaba Cloud Solution Intelligence"
      actions={
        <Button asChild size="sm" className="bg-gradient-primary text-primary-foreground shadow-elegant">
          <Link to="/assessment">
            <Plus className="h-4 w-4" />
            New Assessment
          </Link>
        </Button>
      }
    >
      {/* Hero */}
      <div className="rounded-xl bg-gradient-hero text-primary-foreground p-6 sm:p-8 mb-6 shadow-elegant relative overflow-hidden">
        <div className="absolute inset-0 opacity-20" style={{
          backgroundImage: "radial-gradient(circle at 20% 50%, oklch(0.72 0.17 155) 0%, transparent 40%), radial-gradient(circle at 80% 50%, oklch(0.55 0.18 260) 0%, transparent 40%)",
        }} />
        <div className="relative">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-xs font-medium mb-4">
            <span className="h-1.5 w-1.5 rounded-full bg-accent animate-pulse" />
            Cloud Architect Intelligence Engine
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold mb-2 max-w-2xl">
            Transform vague client requirements into enterprise-grade Alibaba Cloud architectures.
          </h2>
          <p className="text-sm sm:text-base text-primary-foreground/80 max-w-2xl mb-5">
            Multi-layer design, service recommendations, cost estimation, and proposal generation — fully automated and standardized to SCCC delivery practices.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="secondary" className="bg-white text-primary hover:bg-white/90">
              <Link to="/assessment">
                Start New Assessment <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <Button asChild size="sm" variant="outline" className="border-white/30 text-white bg-white/10 hover:bg-white/20 hover:text-white">
              <Link to="/knowledge">Browse Knowledge Library</Link>
            </Button>
          </div>
        </div>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        {kpis.map((k) => (
          <Card key={k.label} className="shadow-card hover:shadow-elegant transition-shadow">
            <CardContent className="p-4">
              <div className="flex items-start justify-between mb-2">
                <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
                <div className={`flex h-8 w-8 items-center justify-center rounded-md ${k.color}`}>
                  <k.icon className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-bold text-foreground">{k.value}</div>
              <div className="text-[10px] text-muted-foreground mt-0.5">{k.hint}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick actions + recent */}
      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Recent Projects</CardTitle>
          </CardHeader>
          <CardContent>
            {projects.length === 0 ? (
              <div className="text-center py-10">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
                  <ClipboardList className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground mb-4">No projects yet. Start your first assessment to generate an architecture.</p>
                <Button asChild size="sm" className="bg-gradient-primary">
                  <Link to="/assessment">Create First Assessment</Link>
                </Button>
              </div>
            ) : (
              <div className="space-y-2">
                {projects.slice(0, 5).map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-3 p-3 rounded-md border border-border hover:border-primary/40 hover:bg-muted/50 transition-colors"
                  >
                    <Link to="/architecture" className="flex-1 min-w-0">
                      <div className="text-sm font-medium text-foreground truncate">{p.name}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {p.client} · {p.output.complexity} · {p.output.services.length} services
                      </div>
                    </Link>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-semibold text-primary">
                        {formatSAR(p.output.totalMonthlyCost)}/mo
                      </div>
                      <div className="text-[10px] text-muted-foreground">{new Date(p.createdAt).toLocaleDateString()}</div>
                    </div>
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 shrink-0"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Delete this project?</AlertDialogTitle>
                          <AlertDialogDescription>
                            This will permanently remove <strong>{p.name}</strong> ({p.client}) and its generated architecture, costs, and proposal. This action cannot be undone.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancel</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={() => deleteProject(p.id)}
                            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          >
                            Delete
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {[
              { to: "/assessment", icon: ClipboardList, label: "New Assessment" },
              { to: "/architecture", icon: Network, label: "Architecture Generator" },
              { to: "/cost", icon: Banknote, label: "Cost Estimator" },
              { to: "/proposal", icon: FileText, label: "Proposal Generator" },
            ].map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex items-center gap-3 p-2.5 rounded-md border border-border hover:border-accent/50 hover:bg-accent/5 transition-colors"
              >
                <div className="flex h-8 w-8 items-center justify-center rounded-md bg-primary/10 text-primary">
                  <a.icon className="h-4 w-4" />
                </div>
                <span className="text-sm font-medium text-foreground flex-1">{a.label}</span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
              </Link>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
