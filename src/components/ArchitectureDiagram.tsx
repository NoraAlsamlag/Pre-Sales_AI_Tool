import { IntelligenceOutput } from "@/lib/intelligence-engine";
import {
  Shield,
  Network,
  Server,
  Database,
  HardDrive,
  BarChart3,
  Activity,
  Repeat,
  ArrowDown,
} from "lucide-react";

const ICONS: Record<string, typeof Shield> = {
  Security: Shield,
  Network: Network,
  Compute: Server,
  Data: Database,
  Storage: HardDrive,
  Analytics: BarChart3,
  Monitoring: Activity,
  DR: Repeat,
};

const LAYER_COLORS: Record<string, string> = {
  Security: "from-destructive/10 to-destructive/5 border-destructive/30",
  Network: "from-primary/10 to-primary/5 border-primary/30",
  Compute: "from-accent/15 to-accent/5 border-accent/40",
  Data: "from-chart-3/15 to-chart-3/5 border-chart-3/30",
  Storage: "from-muted to-muted/50 border-border",
  Analytics: "from-warning/15 to-warning/5 border-warning/30",
  Monitoring: "from-success/15 to-success/5 border-success/30",
  DR: "from-chart-5/15 to-chart-5/5 border-chart-5/30",
};

interface Props {
  output: IntelligenceOutput;
}

export function ArchitectureDiagram({ output }: Props) {
  return (
    <div className="rounded-lg border border-border bg-gradient-to-b from-muted/30 to-background p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div>
          <h3 className="text-sm font-semibold text-foreground">Architecture Blueprint</h3>
          <p className="text-xs text-muted-foreground">
            {output.complexity} tier · {output.deploymentModel} ·{" "}
            {output.multiRegion ? "Multi-Region" : "Multi-AZ, Single Region"}
          </p>
        </div>
        <div className="flex gap-1.5 text-[10px]">
          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary font-medium">Alibaba Cloud</span>
        </div>
      </div>

      <div className="space-y-2">
        {output.layers.map((layer, idx) => {
          const Icon = ICONS[layer.name] || Server;
          return (
            <div key={layer.name}>
              <div
                className={`rounded-lg border bg-gradient-to-r ${LAYER_COLORS[layer.name] || "from-muted to-muted/50 border-border"} p-3`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex h-7 w-7 items-center justify-center rounded-md bg-card border border-border shadow-sm">
                    <Icon className="h-3.5 w-3.5 text-foreground" />
                  </div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                    {layer.name} Layer
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  {layer.services.map((s) => (
                    <div
                      key={s.service}
                      className="rounded-md bg-card border border-border px-2.5 py-2 shadow-sm hover:shadow-elegant transition-shadow"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-xs font-medium text-foreground leading-tight">
                          {s.service}
                        </span>
                        {s.quantity > 1 && (
                          <span className="text-[10px] font-bold text-primary bg-primary/10 px-1.5 rounded shrink-0">
                            ×{s.quantity}
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-muted-foreground mt-0.5 truncate">{s.spec}</div>
                    </div>
                  ))}
                </div>
              </div>
              {idx < output.layers.length - 1 && (
                <div className="flex justify-center py-1">
                  <ArrowDown className="h-3 w-3 text-muted-foreground/50" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
