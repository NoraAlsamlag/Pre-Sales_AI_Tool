import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

export const PRICING_DISCLAIMER_LABEL = "Estimated Pricing — Non-Final";
export const PRICING_DISCLAIMER_TEXT =
  "This pricing is an estimated presales calculation and does not represent official or final pricing. Generated costs are indicative only and subject to official validation, architecture review, and CPQ approval.";

type Props = {
  variant?: "banner" | "inline" | "compact";
  className?: string;
};

/**
 * Visible-but-non-intrusive disclaimer shown alongside any generated pricing
 * (cost estimator, proposal, exports, CPQ-ready output).
 */
export function PricingDisclaimer({ variant = "banner", className }: Props) {
  if (variant === "compact") {
    return (
      <p className={cn("text-[10px] text-muted-foreground italic", className)}>
        <span className="font-semibold text-warning not-italic">{PRICING_DISCLAIMER_LABEL}:</span>{" "}
        {PRICING_DISCLAIMER_TEXT}
      </p>
    );
  }

  return (
    <div
      role="note"
      aria-label="Pricing disclaimer"
      className={cn(
        "flex items-start gap-2.5 rounded-md border border-warning/30 bg-warning/5 p-3",
        variant === "inline" && "text-xs",
        className,
      )}
    >
      <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
      <div className="min-w-0">
        <div className="text-[10px] font-bold uppercase tracking-wider text-warning">
          {PRICING_DISCLAIMER_LABEL}
        </div>
        <p className="text-xs text-foreground/80 mt-0.5 leading-relaxed">{PRICING_DISCLAIMER_TEXT}</p>
      </div>
    </div>
  );
}
