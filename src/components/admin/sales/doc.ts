/** Turns a saved sale or quote into what gets printed and sent, and says how money went back. */

import { METHOD, formatDh } from "@/components/admin/format";
import type { Settings } from "@/lib/admin/services/settings";
import type { SaleView } from "@/lib/admin/services/sales";
import type { QuoteContent } from "@/lib/admin/services/sales";
import type { Lang, Paper } from "./paper";

type Shop = Pick<Settings, "taxName" | "receiptNote" | "receiptNoteAr">;

export const isCancelled = (s: SaleView) => s.returns.some((r) => r.kind === "cancel");
export const allReturned = (s: SaleView) => s.lines.every((l) => l.returned_qty >= l.qty);

export function salePaper(s: SaleView, shop: Shop): Paper {
  const cash = s.payments.filter((p) => p.method === "cash").reduce((a, p) => a + p.amount_dh, 0);
  return {
    kind: "receipt", no: s.no, at: s.at, customer: s.customer_name ?? "", language: s.customer_language ?? "en",
    lines: s.lines.map((l) => ({ nameEn: l.name_en, nameAr: l.name_ar, sizeEn: l.size_en, sizeAr: l.size_ar, qty: l.qty, unitDh: l.unit_dh, lineDh: l.line_dh, returnedQty: l.returned_qty })),
    subtotalDh: s.subtotal_dh, discountDh: s.discount_dh, deliveryDh: s.delivery_dh, taxDh: s.tax_dh, taxName: shop.taxName, totalDh: s.total_dh,
    paid: s.payments.map((p) => ({ method: p.method, amountDh: p.amount_dh })),
    cashGivenDh: s.cash_given_dh,
    changeDh: s.cash_given_dh === null ? 0 : Math.max(s.cash_given_dh - cash, 0),
    returnedDh: s.returns.reduce((a, r) => a + r.total_dh, 0),
    state: isCancelled(s) ? "cancelled" : allReturned(s) ? "returned" : null,
    validUntil: null, noteEn: shop.receiptNote, noteAr: shop.receiptNoteAr,
  };
}

export function quotePaper(q: { no: string; at: string; content: QuoteContent; valid_until: string | null; customer_name: string | null; customer_language: Lang | null }, shop: Shop): Paper {
  const t = q.content.totals;
  return {
    kind: "quote", no: q.no, at: q.at, customer: q.customer_name ?? "", language: q.customer_language ?? "en",
    lines: q.content.lines.map((l) => ({ nameEn: l.nameEn, nameAr: l.nameAr, sizeEn: l.sizeEn, sizeAr: l.sizeAr, qty: l.qty, unitDh: l.unitDh, lineDh: l.unitDh * l.qty, returnedQty: 0 })),
    subtotalDh: t.subtotalDh, discountDh: t.discountDh, deliveryDh: t.deliveryDh, taxDh: t.taxDh, taxName: shop.taxName, totalDh: t.totalDh,
    paid: [], cashGivenDh: null, changeDh: 0, returnedDh: 0, state: null, validUntil: q.valid_until, noteEn: "", noteAr: "",
  };
}

/** What to do with the money after a return, one sentence per way. Goods taken in exchange are not money. */
export function giveBack(refunds: { method: string; amount_dh: number }[]): string[] {
  return refunds.filter((r) => r.method !== "exchange").map((r) => {
    const amount = formatDh(r.amount_dh);
    if (r.method === "cash") return `Give back ${amount} in cash`;
    if (r.method === "card") return `Refund ${amount} to their card`;
    if (r.method === "bank") return `Send ${amount} back by bank transfer`;
    if (r.method === "account") return `${amount} went to their account`;
    return `Refund ${amount} by ${METHOD[r.method] ?? r.method}`;
  });
}
