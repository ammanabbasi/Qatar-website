/** How orders, stock and days are put into words. No "use client": pages and screens both use it. */

import { dayLabel } from "@/components/admin/format";
import type { Tone } from "@/components/admin/ui";
import type { ItemRow } from "@/lib/admin/services/products";
import type { OrderTone } from "@/lib/admin/services/orders";

export const ORDER_TONE: Record<OrderTone, Tone> = { new: "gold", warn: "bad", busy: "info", done: "good", off: "plain" };

/** "Booked 2027-01-05" → "Booked 5 Jan 2027". */
export function statusWords(status: string): string {
  return status.replace(/\d{4}-\d{2}-\d{2}/, (day) => {
    const label = dayLabel(day);
    return label === "Today" || label === "Yesterday" ? label.toLowerCase() : label;
  });
}

/** Whether `qty` of an item can be handed over now. */
export function stockWords(item: ItemRow | undefined, qty: number): { tone: Tone; text: string } {
  if (!item) return { tone: "plain", text: "No longer sold" };
  if (item.coming_soon) return { tone: "info", text: "Coming soon" };
  if (!item.counted) return { tone: "plain", text: "Not counted yet" };
  if (item.packs >= qty) return { tone: "good", text: `In stock, ${item.stock} left` };
  if (item.packs > 0) return { tone: "gold", text: `Only ${item.stock} left` };
  return { tone: "bad", text: "Out of stock" };
}
