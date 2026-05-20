import { ComponentRecommendation, RecommendationStatus } from "@/lib/intelligence-engine";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { ShieldCheck, AlertTriangle, MinusCircle, XCircle, CheckCircle2 } from "lucide-react";
import { formatSAR } from "@/lib/currency";

const STATUS_STYLES: Record<RecommendationStatus, { badge: string; row: string; icon: typeof ShieldCheck; label: string }> = {
  Mandatory: {
    badge: "bg-destructive text-destructive-foreground border-destructive",
    row: "border-l-4 border-l-destructive bg-destructive/5",
    icon: AlertTriangle,
    label: "Mandatory",
  },
  Recommended: {
    badge: "bg-warning text-warning-foreground border-warning",
    row: "border-l-4 border-l-warning bg-warning/5",
    icon: ShieldCheck,
    label: "Recommended",
  },
  Optional: {
    badge: "bg-muted text-muted-foreground border-border",
    row: "border-l-4 border-l-muted-foreground/30 bg-muted/30",
    icon: MinusCircle,
    label: "Optional",
  },
  "Not Required": {
    badge: "bg-muted/50 text-muted-foreground/70 border-border",
    row: "border-l-4 border-l-border bg-background opacity-60",
    icon: XCircle,
    label: "Not Required",
  },
};

interface Props {
  recommendations: ComponentRecommendation[];
  hideNotRequired?: boolean;
}

export function RecommendationsTable({ recommendations, hideNotRequired = false }: Props) {
  const visible = hideNotRequired
    ? recommendations.filter((r) => r.status !== "Not Required")
    : recommendations;

  const order: RecommendationStatus[] = ["Mandatory", "Recommended", "Optional", "Not Required"];
  const sorted = [...visible].sort(
    (a, b) => order.indexOf(a.status) - order.indexOf(b.status),
  );

  const counts = recommendations.reduce(
    (acc, r) => {
      acc[r.status] = (acc[r.status] || 0) + 1;
      return acc;
    },
    {} as Record<RecommendationStatus, number>,
  );

  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" />
              Network &amp; Security Recommendations
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              Components classified by necessity — prevents overdesign and aligns CPQ with real requirements.
            </CardDescription>
          </div>
          <div className="flex gap-1.5 text-[10px] flex-wrap">
            {order.map((s) =>
              counts[s] ? (
                <span
                  key={s}
                  className={`px-2 py-0.5 rounded-full border font-medium ${STATUS_STYLES[s].badge}`}
                >
                  {counts[s]} {s}
                </span>
              ) : null,
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-2">
        {sorted.map((r) => {
          const style = STATUS_STYLES[r.status];
          const Icon = style.icon;
          return (
            <div
              key={r.component}
              className={`rounded-md p-3 transition-colors ${style.row}`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="text-sm font-semibold text-foreground">{r.component}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded-full border font-bold uppercase tracking-wider ${style.badge}`}
                    >
                      {style.label}
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-card border border-border text-muted-foreground">
                      {r.category}
                    </span>
                    {r.includeInCpq && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-primary/10 text-primary border border-primary/20 font-medium flex items-center gap-1">
                        <CheckCircle2 className="h-2.5 w-2.5" /> CPQ
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">{r.reason}</p>
                  {r.placement !== "n/a" && (
                    <p className="text-[10px] text-muted-foreground/80 mt-1 font-mono">
                      Placement: {r.placement}
                    </p>
                  )}
                </div>
                {r.estimatedMonthlyCost > 0 && (
                  <div className="text-right shrink-0">
                    <div className="text-sm font-bold text-foreground">
                      {formatSAR(r.estimatedMonthlyCost)}
                    </div>
                    <div className="text-[10px] text-muted-foreground">/ month</div>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
