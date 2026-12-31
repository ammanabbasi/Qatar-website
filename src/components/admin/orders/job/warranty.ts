/** The warranty given when a job is finished. */

import { parseCount } from "@/components/admin/ui";

export type WarrantyDraft = { on: boolean; product: string; film: string; rollNo: string; covers: string; startsOn: string; years: string };

export function warrantyProblem(w: WarrantyDraft): string | null {
  if (!w.on) return null;
  if (!w.product.trim()) return "Say which product the warranty is for";
  if (!w.startsOn) return "Choose the day the warranty starts";
  const years = parseCount(w.years);
  return years === null || years < 1 || years > 50 ? "Choose how many years the warranty lasts" : null;
}

export function warrantyInput(w: WarrantyDraft) {
  if (!w.on) return null;
  return { product: w.product.trim(), film: w.film.trim(), rollNo: w.rollNo.trim(), covers: w.covers.trim(), startsOn: w.startsOn, months: (parseCount(w.years) ?? 0) * 12 };
}
