/** "12.5" metres → 1250 centimetres, in whole numbers only. Null when it is not a length. */

import { latinDigits } from "@/components/admin/format";

export function parseMetres(typed: string): number | null {
  const m = /^(\d{0,4})(?:[.,](\d{0,2}))?$/.exec(latinDigits(typed).trim());
  if (!m) return null;
  const cm = Number(m[1] || "0") * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return cm > 0 ? cm : null;
}
