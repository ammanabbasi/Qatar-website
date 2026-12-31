/** The questions of a customer list, as typed, and what they become for the server. */

import type { CampaignFilter } from "@/lib/admin/services/campaigns";
import { parseAmount } from "../format";
import { parseCount } from "../ui";

export type Item = { id: number; label: string };
export type Asked = {
  category: string; items: Item[]; older: string; within: string; spent: string; wholesale: boolean; make: string; language: "any" | "en" | "ar"; ending: string;
};

export const nothingAsked: Asked = { category: "", items: [], older: "", within: "", spent: "", wholesale: false, make: "", language: "any", ending: "" };

export const monthsError = (typed: string) => {
  const n = parseCount(typed);
  return typed === "" || (n !== null && n >= 1 && n <= 240) ? null : "Type 1 to 240 months.";
};

/** Null while something typed cannot be used. */
export function filterOf(a: Asked): CampaignFilter | null {
  if (monthsError(a.older) || monthsError(a.within) || monthsError(a.ending)) return null;
  if (a.spent.trim() !== "" && parseAmount(a.spent) === null) return null;
  return {
    category: a.category || null,
    variantIds: a.items.map((i) => i.id),
    olderThanMonths: parseCount(a.older),
    withinMonths: parseCount(a.within),
    minSpentDh: parseAmount(a.spent),
    wholesale: a.wholesale,
    carMake: a.make.trim() || null,
    language: a.language === "any" ? null : a.language,
    warrantyEndsMonths: parseCount(a.ending),
  };
}
