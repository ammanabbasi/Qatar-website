/** The answer to "is it still covered?", in the same words and colours everywhere. */

import type { WarrantyState } from "@/lib/admin/warranty-state";
import { fullDay } from "../format";

export function stateWords(w: { state: WarrantyState; starts_on: string; ends_on: string }): string {
  // The date never breaks in the middle on a narrow screen.
  const day = (d: string) => fullDay(d).replace(/ /g, "\u00a0");
  if (w.state === "valid") return `Valid until ${day(w.ends_on)}`;
  if (w.state === "ended") return `Ended ${day(w.ends_on)}`;
  if (w.state === "not_started") return `Starts ${day(w.starts_on)}`;
  return "Cancelled";
}

export const STATE_TEXT: Record<WarrantyState, string> = { valid: "text-good", ended: "text-bad", cancelled: "text-soft", not_started: "text-info" };
export const STATE_BLOCK: Record<WarrantyState, string> = { valid: "bg-good-pale text-good", ended: "bg-bad-pale text-bad", cancelled: "bg-sunk text-soft", not_started: "bg-info-pale text-info" };
