/**
 * Money in the admin is a whole number of dirhams (1 QAR = 100 dirhams), so
 * QAR 2.50 is 250 and nothing is ever rounded by floating point. Safe on
 * server and client.
 */

/** A catalogue price in QAR (2.5) → dirhams (250). Only for prices already limited to two decimals. */
export function qarToDh(qar: number): number {
  const dh = Math.round(qar * 100);
  if (!Number.isSafeInteger(dh)) throw new Error("amount out of range");
  return dh;
}

/** Dirhams → QAR number, for the website's existing price fields. */
export function dhToQar(dh: number): number {
  return dh / 100;
}

/** Arabic-Indic and Persian digits → 0-9, Arabic decimal and thousands marks → "." and "". */
export function latinDigits(value: string): string {
  return value
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) & 0xf))
    .replace(/٫/g, ".")
    .replace(/٬/g, "");
}

/** What a person typed ("1,250.5", "٤٥") → dirhams, or null when it is not an amount. Never uses floats. */
export function parseAmount(typed: string): number | null {
  const s = latinDigits(typed).replace(/[\s,]/g, "").replace(/^(QAR|ر\.ق)/i, "");
  const m = /^(\d{1,9})(?:\.(\d{0,2}))?$/.exec(s) ?? /^()\.(\d{1,2})$/.exec(s);
  if (!m) return null;
  return Number(m[1] || "0") * 100 + Number((m[2] ?? "").padEnd(2, "0") || "0");
}

/** 125050 → "1,250.50"; whole amounts drop the decimals: 4500 → "45". */
export function formatAmount(dh: number, alwaysDecimals = false): string {
  const sign = dh < 0 ? "-" : "";
  const abs = Math.abs(dh);
  const whole = Math.trunc(abs / 100).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  const rest = abs % 100;
  return sign + whole + (rest || alwaysDecimals ? `.${String(rest).padStart(2, "0")}` : "");
}

export function formatDh(dh: number): string {
  return dh < 0 ? `-QAR ${formatAmount(-dh)}` : `QAR ${formatAmount(dh)}`;
}

/** round(a * b / c) for whole numbers, half away from zero, exact at any size. */
export function mulDiv(a: number, b: number, c: number): number {
  if (c === 0) throw new Error("division by zero");
  const n = BigInt(a) * BigInt(b);
  const d = BigInt(c);
  const negative = n < BigInt(0) !== d < BigInt(0);
  const an = n < BigInt(0) ? -n : n;
  const ad = d < BigInt(0) ? -d : d;
  const q = (an * BigInt(2) + ad) / (ad * BigInt(2));
  return Number(negative ? -q : q);
}

/**
 * Splits `total` over `weights` so the parts always add up to `total` exactly
 * (largest remainder first, earlier lines win ties).
 */
export function allocate(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (weights.length === 0) return [];
  if (sum <= 0) return weights.map((_, i) => (i === 0 ? total : 0));
  const parts = weights.map((w) => {
    const n = BigInt(total) * BigInt(w);
    return { floor: Number(n / BigInt(sum)), rest: Number(n % BigInt(sum)) };
  });
  let left = total - parts.reduce((a, p) => a + p.floor, 0);
  const order = parts.map((p, i) => i).sort((a, b) => parts[b].rest - parts[a].rest || a - b);
  const out = parts.map((p) => p.floor);
  for (const i of order) {
    if (left <= 0) break;
    out[i] += 1;
    left -= 1;
  }
  return out;
}

export type Totals = { subtotalDh: number; discountDh: number; deliveryDh: number; taxDh: number; deliveryTaxDh: number; totalDh: number };

/** Tax is added on top of what the customer pays for goods and delivery. 0% for now (Settings). */
export function saleTotals(lineDh: number[], discountDh: number, deliveryDh: number, taxRateBp: number): Totals {
  const subtotalDh = lineDh.reduce((a, b) => a + b, 0);
  const goodsTax = mulDiv(subtotalDh - discountDh, taxRateBp, 10_000);
  const deliveryTaxDh = mulDiv(deliveryDh, taxRateBp, 10_000);
  const taxDh = goodsTax + deliveryTaxDh;
  return { subtotalDh, discountDh, deliveryDh, taxDh, deliveryTaxDh, totalDh: subtotalDh - discountDh + deliveryDh + taxDh };
}

/** The website's order discount (src/lib/pricing.ts DISCOUNT_TIERS), in dirhams. */
export function siteDiscount(
  subtotalDh: number,
  tiers: ReadonlyArray<{ minSubtotalQar: number; percent: number }>,
): { percent: number; amountDh: number } | null {
  const tier = tiers.find((t) => subtotalDh >= t.minSubtotalQar * 100);
  return tier ? { percent: tier.percent, amountDh: mulDiv(subtotalDh, tier.percent, 100) } : null;
}
