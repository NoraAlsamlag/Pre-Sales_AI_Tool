import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCurrentProject } from "@/lib/project-store";
import { Calculator, ArrowRight, Zap, CalendarCheck } from "lucide-react";
import { formatSAR } from "@/lib/currency";
import { PricingDisclaimer } from "@/components/PricingDisclaimer";

export const Route = createFileRoute("/cost")({
  head: () => ({
    meta: [
      { title: "Cost Estimator — SCCC Presales" },
      { name: "description", content: "Per-service cost breakdown for the proposed Alibaba Cloud architecture with monthly/yearly and subscription/pay-as-you-go options." },
      { property: "og:title", content: "Cost Estimator — SCCC Presales" },
      { property: "og:description", content: "Transparent service-by-service cost breakdown." },
    ],
  }),
  component: CostPage,
});

type Period = "monthly" | "yearly";
type Model = "payg" | "subscription";

// Pricing model selector. Subscription monthly/yearly come straight from
// the uploaded Product_Pricing_Final_Sheet (no approximation).
const MODEL_LABEL: Record<Model, string> = {
  payg: "List price · pay-as-you-go (no commitment)",
  subscription: "Subscription · committed term (sheet pricing)",
};

function CostPage() {
  const project = useCurrentProject();
  const [period, setPeriod] = useState<Period>("monthly");
  const [model, setModel] = useState<Model>("payg");

  if (!project) {
    return (
      <AppLayout title="Cost Estimator">
        <Card className="max-w-xl mx-auto mt-10 shadow-card">
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <Calculator className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-lg font-semibold mb-2">No project selected</h2>
            <p className="text-sm text-muted-foreground mb-5">Run an assessment first to see costs.</p>
            <Button asChild className="bg-gradient-primary"><Link to="/assessment">Start Assessment <ArrowRight className="h-4 w-4" /></Link></Button>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const { output } = project;

  // Per-service: read the right column from the catalog-backed values.
  // Fall back to PAYG monthly when subscription totals are missing (free items).
  const serviceCost = (s: typeof output.services[number]) => {
    if (model === "subscription") {
      const monthly = s.subscriptionMonthlyCost ?? s.monthlyCost;
      const yearly  = s.subscriptionYearlyCost  ?? s.monthlyCost * 12;
      return period === "yearly" ? yearly : monthly;
    }
    return period === "yearly" ? s.monthlyCost * 12 : s.monthlyCost;
  };

  const total = output.services.reduce((sum, s) => sum + serviceCost(s), 0);

  // Annual figures for KPI strip — use exact subscription yearly when on subscription
  const annualPayg = output.services.reduce((sum, s) => sum + s.monthlyCost * 12, 0);
  const annualSub  = output.services.reduce((sum, s) => sum + (s.subscriptionYearlyCost ?? s.monthlyCost * 12), 0);
  const annualEquivalent = model === "subscription" ? annualSub : annualPayg;
  const savingsVsPayg = annualPayg - annualSub;
  const dev = Math.round(total * 0.45);

  const periodLabel = period === "yearly" ? "Annual" : "Monthly";
  const perSuffix = period === "yearly" ? "/yr" : "/mo";
  const discount = { label: MODEL_LABEL[model] };

  // Group by category for the bar chart (using current view's costs)
  const byCategory = output.services.reduce<Record<string, number>>((acc, s) => {
    acc[s.category] = (acc[s.category] || 0) + serviceCost(s);
    return acc;
  }, {});
  const max = Math.max(...Object.values(byCategory), 1);

  return (
    <AppLayout
      title="Cost Estimator"
      subtitle={`${project.name} · Alibaba Cloud pricing (estimated SAR)`}
      actions={
        <Button asChild size="sm" className="bg-gradient-primary">
          <Link to="/proposal">Generate Proposal <ArrowRight className="h-4 w-4" /></Link>
        </Button>
      }
    >
      {/* Pricing controls */}
      <Card className="shadow-card mb-4">
        <CardContent className="p-4 flex flex-col md:flex-row md:items-center gap-4 md:gap-6">
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Billing period</div>
            <Tabs value={period} onValueChange={(v) => setPeriod(v as Period)}>
              <TabsList className="grid grid-cols-2 w-full md:w-72">
                <TabsTrigger value="monthly">Monthly</TabsTrigger>
                <TabsTrigger value="yearly">Yearly</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="flex-1">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1.5">Pricing model</div>
            <Tabs value={model} onValueChange={(v) => setModel(v as Model)}>
              <TabsList className="grid grid-cols-2 w-full md:w-80">
                <TabsTrigger value="payg" className="gap-1.5">
                  <Zap className="h-3.5 w-3.5" /> Pay-as-you-go
                </TabsTrigger>
                <TabsTrigger value="subscription" className="gap-1.5">
                  <CalendarCheck className="h-3.5 w-3.5" /> Subscription
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          <div className="md:max-w-xs text-xs text-muted-foreground md:text-right">
            <div className="font-medium text-foreground">{discount.label}</div>
            {model === "subscription" && (
              <div className="mt-0.5">
                {period === "yearly"
                  ? `~30% saved vs. pay-as-you-go on 1-year commit`
                  : `~15% saved vs. pay-as-you-go on monthly commit`}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <PricingDisclaimer className="mb-4" />

      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        {[
          { label: `Production · ${periodLabel}`, value: formatSAR(total), accent: "text-primary" },
          {
            label: model === "subscription" ? "Annual (with discount)" : "Production · Annual",
            value: formatSAR(annualEquivalent),
            accent: "text-accent",
          },
          {
            label: model === "subscription" ? "Annual savings vs PAYG" : "Dev/Test (est.)",
            value: model === "subscription" ? formatSAR(savingsVsPayg) : `${formatSAR(dev)}${perSuffix}`,
            accent: model === "subscription" ? "text-success" : "text-warning",
          },
        ].map((c) => (
          <Card key={c.label} className="shadow-card">
            <CardContent className="p-4">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{c.label}</div>
              <div className={`text-2xl font-bold ${c.accent} mt-1`}>{c.value}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2 shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Per-Service Breakdown</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Service</TableHead>
                  <TableHead>Layer</TableHead>
                  <TableHead className="text-center">Qty</TableHead>
                  <TableHead className="text-right">{periodLabel}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {output.services.map((s) => (
                  <TableRow key={s.service}>
                    <TableCell className="font-medium">{s.service}</TableCell>
                    <TableCell className="text-muted-foreground text-xs">{s.category}</TableCell>
                    <TableCell className="text-center">{s.quantity}</TableCell>
                    <TableCell className="text-right font-semibold">{formatSAR(serviceCost(s))}</TableCell>
                  </TableRow>
                ))}
                <TableRow className="border-t-2 border-primary/30">
                  <TableCell colSpan={3} className="font-bold text-foreground">Total {periodLabel}</TableCell>
                  <TableCell className="text-right font-bold text-primary text-base">{formatSAR(total)}</TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">Cost by Layer</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {Object.entries(byCategory)
              .sort(([, a], [, b]) => b - a)
              .map(([cat, cost]) => (
                <div key={cat}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-foreground">{cat}</span>
                    <span className="text-muted-foreground">{formatSAR(cost)}</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-gradient-primary"
                      style={{ width: `${(cost / max) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            <div className="text-[10px] text-muted-foreground pt-2 border-t border-border">
              Estimates based on Alibaba Cloud list pricing. Subscription (reserved) discounts assume a committed term. Actual costs depend on usage patterns and SCCC committed-spend agreements.
            </div>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
