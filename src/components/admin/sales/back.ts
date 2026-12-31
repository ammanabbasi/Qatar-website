/** What comes back from a sale and what it is worth: the same sums the server does, so the total agrees. */

import { paymentsOf, type Paying, type Payment, type PayMethod } from "@/components/admin/PaySheet";
import type { SaleView } from "@/lib/admin/services/sales";
import { mulDiv } from "@/lib/admin/money";

export type BackLine = {
  id: number; name: string; qty: number; left: number; product: boolean; notHandedOver: boolean;
  netDh: number; taxDh: number; backQty: number; backNetDh: number; backTaxDh: number;
};
export type Condition = "good" | "damaged";
export type Picks = Record<number, { qty: number; condition: Condition }>;

export const backLines = (s: SaleView): BackLine[] =>
  s.lines.map((l) => ({
    id: l.id, name: l.size_en ? `${l.name_en} (${l.size_en})` : l.name_en, qty: l.qty, left: l.qty - l.returned_qty, product: l.variant_id !== null, notHandedOver: l.short_open > 0,
    netDh: l.net_dh, taxDh: l.tax_dh, backQty: l.returned_qty, backNetDh: l.returned_net_dh, backTaxDh: l.returned_tax_dh,
  }));

/** The delivery fee can be given back once. */
export const deliveryLeft = (s: SaleView) => (s.returns.some((r) => r.delivery_dh > 0) ? 0 : s.delivery_dh);

/** With one thing left to return there is nothing to choose. */
export function startPicks(lines: BackLine[]): Picks {
  const open = lines.filter((l) => l.left > 0);
  return open.length === 1 && open[0].left === 1 ? { [open[0].id]: { qty: 1, condition: "good" } } : {};
}

/** The first k units of a line are worth this much; earlier returns come off, so the last unit takes the remainder. */
const share = (total: number, k: number, n: number, already: number) => (k === n ? total : mulDiv(total, k, n)) - already;

export function backTotal(lines: BackLine[], picks: Picks, deliveryDh: number): number {
  return lines.reduce((sum, l) => {
    const qty = picks[l.id]?.qty ?? 0;
    if (!qty) return sum;
    const k = l.backQty + qty;
    return sum + share(l.netDh, k, l.qty, l.backNetDh) + share(l.taxDh, k, l.qty, l.backTaxDh);
  }, deliveryDh);
}

export const picked = (lines: BackLine[], picks: Picks) =>
  lines.filter((l) => (picks[l.id]?.qty ?? 0) > 0).map((l) => ({ saleLineId: l.id, qty: picks[l.id].qty, condition: picks[l.id].condition }));

/** What was never paid comes off their account; only the rest is given back the way `how` says. Null while that does not add up. */
export function refundsOf(how: Paying, totalDh: number, unpaidDh: number): Payment[] | null {
  const debt = Math.min(totalDh, unpaidDh);
  const rest = paymentsOf(how, totalDh - debt);
  return rest && debt > 0 ? [{ method: "account", amountDh: debt }, ...rest] : rest;
}

/** The words and amount beside the main button: only what really leaves the shop is "give back". */
export function givingBack(totalDh: number, unpaidDh: number, words = "Give back"): { label: string; dh: number } {
  const debt = Math.min(totalDh, unpaidDh);
  return debt > 0 && debt === totalDh ? { label: "Off what they owe", dh: debt } : { label: words, dh: totalDh - debt };
}

/** Money goes back the way most of it came. */
export function paidMostlyBy({ payments, unpaidDh }: Pick<SaleView, "payments" | "unpaidDh">, hasCustomer: boolean): PayMethod {
  const most = payments.filter((p) => p.method !== "exchange" && !(p.method === "account" && unpaidDh > 0)).sort((a, b) => b.amount_dh - a.amount_dh)[0]?.method as PayMethod | undefined;
  return !most || (most === "account" && !hasCustomer) ? "cash" : most;
}
