// Centralized currency formatting for the SCCC Presales platform.
// All cost figures from the intelligence engine are displayed in Saudi Riyals (SAR).

const formatter = new Intl.NumberFormat("en-SA", {
  style: "decimal",
  maximumFractionDigits: 0,
});

/** Format a number as `SAR 12,345`. */
export function formatSAR(amount: number): string {
  return `SAR ${formatter.format(Math.round(amount))}`;
}

/** Compact form for KPIs, e.g. `SAR 12.3K`. */
export function formatSARCompact(amount: number): string {
  if (amount >= 1_000_000) return `SAR ${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `SAR ${(amount / 1_000).toFixed(1)}K`;
  return formatSAR(amount);
}

export const CURRENCY_CODE = "SAR";
export const CURRENCY_LABEL = "Saudi Riyals";
