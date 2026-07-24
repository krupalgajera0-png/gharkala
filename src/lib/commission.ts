/**
 * FR-PAY-06 — commission resolution order:
 * per-seller override > per-category override > global default.
 */
export function resolveCommissionPct(opts: {
  sellerOverride: number | null | undefined;
  categoryOverride: number | null | undefined;
  globalDefault: number;
}): number {
  if (opts.sellerOverride != null) return Number(opts.sellerOverride);
  if (opts.categoryOverride != null) return Number(opts.categoryOverride);
  return Number(opts.globalDefault);
}

export function computeCommission(unitPrice: number, qty: number, pct: number) {
  const gross = round2(unitPrice * qty);
  const commission_amt = round2((gross * pct) / 100);
  const seller_margin = round2(gross - commission_amt);
  return { gross, commission_amt, seller_margin };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

export function formatINR(n: number): string {
  return "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}
