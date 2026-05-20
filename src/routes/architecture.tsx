import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useCurrentProject } from "@/lib/project-store";
import { ArchitectureDiagram } from "@/components/ArchitectureDiagram";
import { RecommendationsTable } from "@/components/RecommendationsTable";
import { AlertCircle, CheckCircle2, HelpCircle, Lightbulb, ArrowRight, Network } from "lucide-react";
import { formatSAR } from "@/lib/currency";
import { PricingDisclaimer } from "@/components/PricingDisclaimer";

export const Route = createFileRoute("/architecture")({
  head: () => ({
    meta: [
      { title: "Architecture Generator — SCCC Presales" },
      { name: "description", content: "Auto-generated multi-layer Alibaba Cloud architecture with assumptions and validation." },
      { property: "og:title", content: "Architecture Generator — SCCC Presales" },
      { property: "og:description", content: "Multi-tier cloud architecture design in seconds." },
    ],
  }),
  component: ArchitecturePage,
});

function ArchitecturePage() {
  const project = useCurrentProject();

  if (!project) {
    return (
      <AppLayout title="Architecture Generator">
        <Card className="max-w-xl mx-auto mt-10 shadow-card">
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Network className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-lg font-semibold mb-2">No project selected</h2>
            <p className="text-sm text-muted-foreground mb-5">
              Run a Client Assessment first to generate an architecture.
            </p>
            <Button asChild className="bg-gradient-primary">
              <Link to="/assessment">Start Assessment <ArrowRight className="h-4 w-4" /></Link>
            </Button>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const { output } = project;

  return (
    <AppLayout
      title="Architecture Generator"
      subtitle={`${project.name} · ${project.client}`}
      actions={
        <div className="flex gap-2">
          <Button asChild size="sm" variant="outline">
            <Link to="/cost">View Cost</Link>
          </Button>
          <Button asChild size="sm" className="bg-gradient-primary">
            <Link to="/proposal">Generate Proposal <ArrowRight className="h-4 w-4" /></Link>
          </Button>
        </div>
      }
    >
      {/* Summary banner */}
      <div className="grid sm:grid-cols-4 gap-3 mb-4">
        {[
          { label: "Complexity", value: output.complexity },
          { label: "Deployment", value: output.deploymentModel },
          { label: "Services", value: output.services.length.toString() },
          { label: "Monthly Cost", value: formatSAR(output.totalMonthlyCost) },
        ].map((s) => (
          <Card key={s.label} className="shadow-card">
            <CardContent className="p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{s.label}</div>
              <div className="text-base font-bold text-foreground mt-0.5">{s.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <PricingDisclaimer variant="compact" className="mb-4" />


      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 space-y-4">
          <ArchitectureDiagram output={output} />

          {output.componentRecommendations && output.componentRecommendations.length > 0 && (
            <RecommendationsTable recommendations={output.componentRecommendations} />
          )}


          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">Service Recommendations</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {output.services.map((s) => (
                <div key={s.service} className="rounded-md border border-border p-3 hover:border-primary/40 transition-colors">
                  <div className="flex items-start justify-between gap-3 flex-wrap">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-semibold text-foreground">{s.service}</span>
                        <Badge variant="outline" className="text-[10px]">{s.category}</Badge>
                        {s.quantity > 1 && <Badge className="text-[10px] bg-primary/10 text-primary border-0">×{s.quantity}</Badge>}
                      </div>
                      <p className="text-xs text-muted-foreground mt-1">{s.justification}</p>
                      <p className="text-[10px] text-muted-foreground mt-0.5 font-mono">{s.spec}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="text-sm font-bold text-primary">{formatSAR(s.monthlyCost)}</div>
                      <div className="text-[10px] text-muted-foreground">/ month</div>
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-4">
          {output.assumptions.length > 0 && (
            <Card className="shadow-card border-warning/30">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-warning" />
                  <CardTitle className="text-sm">Assumptions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {output.assumptions.map((a, i) => (
                  <div key={i} className="text-xs text-muted-foreground bg-warning/5 border border-warning/20 rounded-md p-2.5">{a}</div>
                ))}
              </CardContent>
            </Card>
          )}

          {output.followUpQuestions.length > 0 && (
            <Card className="shadow-card border-primary/20">
              <CardHeader className="pb-3">
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-primary" />
                  <CardTitle className="text-sm">Smart Follow-up Questions</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {output.followUpQuestions.map((q, i) => (
                  <div key={i} className="text-xs text-foreground bg-primary/5 border border-primary/20 rounded-md p-2.5">{q}</div>
                ))}
              </CardContent>
            </Card>
          )}

          <Card className="shadow-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Validation</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {output.validation.map((v, i) => (
                <div key={i} className="flex items-start gap-2 text-xs">
                  {v.passed ? (
                    <CheckCircle2 className="h-4 w-4 text-success shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-destructive shrink-0 mt-0.5" />
                  )}
                  <div>
                    <div className="font-medium text-foreground">{v.check}</div>
                    <div className="text-muted-foreground">{v.note}</div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
