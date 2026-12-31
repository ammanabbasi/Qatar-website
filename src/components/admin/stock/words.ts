/** Stock in words and metres typed by hand. */

import type { ItemRow } from "@/lib/admin/services/products";
import { formatAmount, parseAmount } from "../format";

/** The same words the server uses: pieces as a number, film as "2 rolls + 4.5 m". */
export function stockWords(unit: ItemRow["unit"], packBase: number, base: number): string {
  if (unit === "piece") return String(base);
  const abs = Math.abs(base);
  const rolls = Math.floor(abs / packBase);
  const cm = abs % packBase;
  const parts: string[] = [];
  if (rolls) parts.push(`${rolls} roll${rolls === 1 ? "" : "s"}`);
  if (cm) parts.push(`${metresTyped(cm)} m`);
  return (base < 0 ? "-" : "") + (parts.join(" + ") || "0");
}

// Metres with two decimals are whole centimetres, exactly as QAR are whole dirhams, so the same reader serves.
export const cmOf = (metres: string): number | null => parseAmount(metres);
export const metresTyped = (cm: number): string => formatAmount(cm).replace(/,/g, "").replace(/(\.\d)0$/, "$1");
