import { createFileRoute, Link } from "@tanstack/react-router";
import { AppLayout } from "@/components/AppLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useCurrentProject } from "@/lib/project-store";
import { FileText, Download, ArrowRight } from "lucide-react";
import { formatSAR } from "@/lib/currency";
import { PricingDisclaimer, PRICING_DISCLAIMER_LABEL, PRICING_DISCLAIMER_TEXT } from "@/components/PricingDisclaimer";
import jsPDF from "jspdf";

export const Route = createFileRoute("/proposal")({
  head: () => ({
    meta: [
      { title: "Proposal Generator | SCCC Presales" },
      { name: "description", content: "Auto-generated executive proposal with technical overview, business value, and scope of work." },
      { property: "og:title", content: "Proposal Generator | SCCC Presales" },
      { property: "og:description", content: "Generate professional cloud proposals in one click." },
    ],
  }),
  component: ProposalPage,
});

// Strip em/en dashes and other artifacts the user flagged as unprofessional
const clean = (s: string): string =>
  (s ?? "")
    .replace(/\s*[—–]\s*/g, ", ")
    .replace(/\s*\|\s*/g, " · ")
    .replace(/\s{2,}/g, " ")
    .trim();

function ProposalPage() {
  const project = useCurrentProject();

  if (!project) {
    return (
      <AppLayout title="Proposal Generator">
        <Card className="max-w-xl mx-auto mt-10 shadow-card">
          <CardContent className="p-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
              <FileText className="h-7 w-7 text-primary" />
            </div>
            <h2 className="text-lg font-semibold mb-2">No project selected</h2>
            <p className="text-sm text-muted-foreground mb-5">Run an assessment first to generate a proposal.</p>
            <Button asChild className="bg-gradient-primary"><Link to="/assessment">Start Assessment <ArrowRight className="h-4 w-4" /></Link></Button>
          </CardContent>
        </Card>
      </AppLayout>
    );
  }

  const { output, name, client } = project;

  const downloadProposal = () => {
    const doc = new jsPDF({ unit: "pt", format: "a4" });
    const pageW = doc.internal.pageSize.getWidth();
    const pageH = doc.internal.pageSize.getHeight();
    const margin = 56;
    const maxW = pageW - margin * 2;

    // SCCC brand colors (RGB approximations of the oklch theme tokens)
    const BRAND_PURPLE_DEEP: [number, number, number] = [44, 18, 110];
    const BRAND_PURPLE: [number, number, number] = [75, 14, 143];
    const BRAND_MAGENTA: [number, number, number] = [230, 0, 126];
    const TEXT_DARK: [number, number, number] = [33, 28, 54];
    const TEXT_MUTED: [number, number, number] = [105, 100, 125];
    const RULE_SOFT: [number, number, number] = [225, 220, 235];
    const ACCENT_SOFT: [number, number, number] = [248, 244, 252];

    let y = 0;
    let pageNum = 1;

    const drawFooter = () => {
      doc.setDrawColor(...RULE_SOFT);
      doc.setLineWidth(0.5);
      doc.line(margin, pageH - 38, pageW - margin, pageH - 38);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...TEXT_MUTED);
      doc.text("SCCC by stc, Cloud Presales", margin, pageH - 22);
      doc.text(`Page ${pageNum}`, pageW - margin, pageH - 22, { align: "right" });
      doc.text("Confidential", pageW / 2, pageH - 22, { align: "center" });
    };

    const newPage = () => {
      drawFooter();
      doc.addPage();
      pageNum += 1;
      y = margin;
    };

    const ensureSpace = (h: number) => {
      if (y + h > pageH - 56) newPage();
    };

    const writeHeading = (text: string) => {
      ensureSpace(40);
      y += 6;
      // brand accent bar
      doc.setFillColor(...BRAND_MAGENTA);
      doc.rect(margin, y - 9, 3, 14, "F");
      doc.setFont("helvetica", "bold");
      doc.setFontSize(13);
      doc.setTextColor(...BRAND_PURPLE_DEEP);
      doc.text(clean(text), margin + 10, y + 2);
      y += 18;
      doc.setDrawColor(...RULE_SOFT);
      doc.setLineWidth(0.5);
      doc.line(margin, y, pageW - margin, y);
      y += 12;
      doc.setTextColor(...TEXT_DARK);
    };

    const writeParagraph = (text: string, opts?: { size?: number; bold?: boolean; color?: [number, number, number]; indent?: number }) => {
      doc.setFont("helvetica", opts?.bold ? "bold" : "normal");
      doc.setFontSize(opts?.size ?? 10.5);
      doc.setTextColor(...(opts?.color ?? TEXT_DARK));
      const indent = opts?.indent ?? 0;
      const lines = doc.splitTextToSize(clean(text), maxW - indent);
      const lh = (opts?.size ?? 10.5) * 1.35;
      for (const line of lines) {
        ensureSpace(lh);
        doc.text(line, margin + indent, y);
        y += lh;
      }
      y += 4;
    };

    const writeBullet = (text: string) => {
      const size = 10.5;
      const lh = size * 1.35;
      doc.setFont("helvetica", "normal");
      doc.setFontSize(size);
      doc.setTextColor(...TEXT_DARK);
      const lines = doc.splitTextToSize(clean(text), maxW - 16);
      ensureSpace(lh * lines.length + 2);
      // bullet dot in brand color
      doc.setFillColor(...BRAND_MAGENTA);
      doc.circle(margin + 4, y - 3, 1.6, "F");
      for (let i = 0; i < lines.length; i++) {
        ensureSpace(lh);
        doc.text(lines[i], margin + 16, y);
        y += lh;
      }
      y += 2;
    };

    // ============ Cover header ============
    doc.setFillColor(...BRAND_PURPLE_DEEP);
    doc.rect(0, 0, pageW, 130, "F");
    doc.setFillColor(...BRAND_MAGENTA);
    doc.rect(0, 130, pageW, 4, "F");

    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text("SCCC BY STC, CLOUD PRESALES", margin, 42);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(20);
    const titleLines = doc.splitTextToSize(clean(name), maxW);
    let ty = 70;
    for (const line of titleLines.slice(0, 2)) {
      doc.text(line, margin, ty);
      ty += 24;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    doc.text(`Prepared for ${clean(client)}`, margin, ty + 2);
    doc.setFontSize(9);
    doc.setTextColor(220, 210, 240);
    doc.text(new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }), margin, ty + 18);

    y = 160;
    doc.setTextColor(...TEXT_DARK);

    // Summary chips row
    const chip = (label: string, value: string, x: number) => {
      const w = 150;
      doc.setFillColor(...ACCENT_SOFT);
      doc.roundedRect(x, y, w, 44, 4, 4, "F");
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(...TEXT_MUTED);
      doc.text(label.toUpperCase(), x + 10, y + 14);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(12);
      doc.setTextColor(...BRAND_PURPLE);
      doc.text(value, x + 10, y + 32);
    };
    chip("Tier", clean(output.complexity), margin);
    chip("Deployment", clean(output.deploymentModel), margin + 160);
    chip("Monthly Estimate", formatSAR(output.totalMonthlyCost), margin + 320);
    y += 60;

    writeHeading("1. Executive Summary");
    writeParagraph(output.proposal.executiveSummary);

    writeHeading("2. Technical Solution Overview");
    writeParagraph(output.proposal.technicalOverview);

    writeHeading("3. Architecture Layers");
    output.layers.forEach((l) => writeBullet(`${l.name}: ${l.services.length} service(s)`));

    writeHeading("4. Business Value");
    writeParagraph(output.proposal.businessValue);

    if (output.assumptions.length) {
      writeHeading("5. Assumptions");
      output.assumptions.forEach((a) => writeBullet(a));
    }

    writeHeading(`${output.assumptions.length ? 6 : 5}. Scope of Work`);
    output.proposal.scopeOfWork.forEach((s, i) => writeBullet(`${i + 1}. ${s}`));

    writeHeading(`${output.assumptions.length ? 7 : 6}. Services and Estimated Investment`);
    output.services.forEach((s) =>
      writeBullet(`${s.service} (${s.category}), quantity ${s.quantity}, ${formatSAR(s.monthlyCost)} per month`),
    );
    y += 4;
    ensureSpace(60);
    doc.setFillColor(...ACCENT_SOFT);
    doc.roundedRect(margin, y, maxW, 56, 4, 4, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...TEXT_MUTED);
    doc.text("MONTHLY TOTAL", margin + 14, y + 18);
    doc.text("ANNUAL TOTAL", margin + maxW / 2 + 14, y + 18);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.setTextColor(...BRAND_PURPLE_DEEP);
    doc.text(formatSAR(output.totalMonthlyCost), margin + 14, y + 40);
    doc.text(formatSAR(output.totalMonthlyCost * 12), margin + maxW / 2 + 14, y + 40);
    y += 70;

    writeHeading(PRICING_DISCLAIMER_LABEL.replace(/[—–]/g, ","));
    writeParagraph(PRICING_DISCLAIMER_TEXT, { size: 9.5, color: TEXT_MUTED });

    drawFooter();
    doc.save(`${clean(name).replace(/\s+/g, "_")}_Proposal.pdf`);
  };

  const Section = ({ num, title, children }: { num: number; title: string; children: React.ReactNode }) => (
    <section className="break-inside-avoid">
      <div className="flex items-baseline gap-3 mb-3">
        <span className="text-[11px] font-bold tracking-widest text-accent">{String(num).padStart(2, "0")}</span>
        <h3 className="text-base font-bold text-primary leading-tight">{title}</h3>
      </div>
      <div className="text-[13.5px] text-foreground/90 leading-[1.7] pl-7">{children}</div>
    </section>
  );

  return (
    <AppLayout
      title="Proposal Generator"
      subtitle={`${name} · ${client}`}
      actions={
        <Button size="sm" onClick={downloadProposal} className="bg-gradient-primary">
          <Download className="h-4 w-4" /> Download PDF
        </Button>
      }
    >
      <Card className="shadow-elegant max-w-4xl mx-auto overflow-hidden border-border/60">
        {/* Cover */}
        <div className="bg-gradient-hero text-primary-foreground px-8 sm:px-12 py-10 relative">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-primary-foreground/80 mb-4">
            SCCC by stc · Cloud Presales
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold leading-tight break-words pr-4">
            {clean(name)}
          </h1>
          <p className="text-sm text-primary-foreground/85 mt-2">Prepared for {clean(client)}</p>
          <p className="text-xs text-primary-foreground/70 mt-1">
            {new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}
          </p>
          <div className="grid grid-cols-3 gap-3 mt-6 max-w-2xl">
            <div className="rounded-md bg-white/10 backdrop-blur-sm px-3 py-2.5">
              <div className="text-[9px] uppercase tracking-wider text-primary-foreground/70">Tier</div>
              <div className="text-sm font-bold mt-0.5">{output.complexity}</div>
            </div>
            <div className="rounded-md bg-white/10 backdrop-blur-sm px-3 py-2.5">
              <div className="text-[9px] uppercase tracking-wider text-primary-foreground/70">Deployment</div>
              <div className="text-sm font-bold mt-0.5">{output.deploymentModel}</div>
            </div>
            <div className="rounded-md bg-accent text-accent-foreground px-3 py-2.5">
              <div className="text-[9px] uppercase tracking-wider opacity-80">Monthly</div>
              <div className="text-sm font-bold mt-0.5">{formatSAR(output.totalMonthlyCost)}</div>
            </div>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-accent" />
        </div>

        <CardContent className="px-8 sm:px-12 py-10 space-y-9 bg-card">
          <Section num={1} title="Executive Summary">
            <p>{clean(output.proposal.executiveSummary)}</p>
          </Section>

          <Section num={2} title="Technical Solution Overview">
            <p>{clean(output.proposal.technicalOverview)}</p>
          </Section>

          <Section num={3} title="Architecture Layers">
            <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2">
              {output.layers.map((l) => (
                <li key={l.name} className="flex items-baseline gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent shrink-0 translate-y-[-2px]" />
                  <span className="font-medium text-foreground">{l.name}</span>
                  <span className="text-muted-foreground text-xs">({l.services.length} services)</span>
                </li>
              ))}
            </ul>
          </Section>

          <Section num={4} title="Business Value">
            <p>{clean(output.proposal.businessValue)}</p>
          </Section>

          {output.assumptions.length > 0 && (
            <Section num={5} title="Assumptions">
              <ul className="space-y-2">
                {output.assumptions.map((a, i) => (
                  <li key={i} className="flex gap-2.5">
                    <span className="text-accent font-bold leading-[1.7]">›</span>
                    <span>{clean(a)}</span>
                  </li>
                ))}
              </ul>
            </Section>
          )}

          <Section num={output.assumptions.length ? 6 : 5} title="Scope of Work">
            <ol className="space-y-2 list-none counter-reset-[item]">
              {output.proposal.scopeOfWork.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="text-xs font-bold text-accent mt-1 w-5 shrink-0">{String(i + 1).padStart(2, "0")}</span>
                  <span>{clean(s)}</span>
                </li>
              ))}
            </ol>
          </Section>

          <Section num={output.assumptions.length ? 7 : 6} title="Investment Summary">
            <div className="grid sm:grid-cols-3 gap-3 mt-1">
              <div className="rounded-lg border border-border bg-secondary/40 p-4">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Monthly</div>
                <div className="text-xl font-bold text-primary mt-1">{formatSAR(output.totalMonthlyCost)}</div>
              </div>
              <div className="rounded-lg border border-border bg-secondary/40 p-4">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Annual</div>
                <div className="text-xl font-bold text-primary mt-1">{formatSAR(output.totalMonthlyCost * 12)}</div>
              </div>
              <div className="rounded-lg border border-accent/30 bg-accent/5 p-4">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Services</div>
                <div className="text-xl font-bold text-accent mt-1">{output.services.length}</div>
              </div>
            </div>
            <div className="mt-4">
              <PricingDisclaimer />
            </div>
          </Section>
        </CardContent>

        <div className="px-8 sm:px-12 py-4 bg-secondary/30 border-t border-border text-[11px] text-muted-foreground flex items-center justify-between">
          <span>SCCC by stc · Cloud Presales</span>
          <span>Confidential</span>
        </div>
      </Card>
    </AppLayout>
  );
}
