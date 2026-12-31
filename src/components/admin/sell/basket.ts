/** What is being sold right now. Kept on the device, so a phone call or a refresh never loses it. */

import type { ItemRow } from "@/lib/admin/services/products";
import { mulDiv, saleTotals, siteDiscount, type Totals } from "@/lib/admin/money";
import { DELIVERY, DISCOUNT_TIERS } from "@/lib/pricing";
import type { PickedCustomer } from "../CustomerPicker";

export type Line =
  /** unitDh only when the owner typed another price; otherwise the item's own price counts. */
  | { variantId: number; qty: number; unitDh?: number }
  /** Something that is not in the list. */
  | { variantId: null; name: string; qty: number; unitDh: number; costDh?: number | null };
export type Discount = { type: "none" } | { type: "website" } | { type: "percent"; value: number } | { type: "amount"; value: number };
export type Channel = "walkin" | "whatsapp" | "wholesale";

export type Basket = {
  /** Sent with the sale: the same basket can only ever be saved once. */
  key: string;
  /** What filled it ("lead:12"), so opening that page again does not fill it twice. */
  from: string | null;
  title: string | null;
  channel: Channel;
  lines: Line[];
  customer: PickedCustomer | null;
  /** null: nothing chosen, so the usual rule applies (WhatsApp orders get the website's offer by themselves). */
  discount: Discount | null;
  /** "website": the website's own delivery rule. */
  deliveryDh: number | "website";
  note: string;
  leadId: number | null;
  quoteId: number | null;
  /** Items the owner has in hand although the count says none are left. */
  found: number[];
};

export function emptyBasket(): Basket {
  return { key: `k-${crypto.randomUUID()}`, from: null, title: null, channel: "walkin", lines: [], customer: null, discount: null, deliveryDh: 0, note: "", leadId: null, quoteId: null, found: [] };
}

export const unitOf = (l: Line, items: Map<number, ItemRow>): number | null => (l.unitDh !== undefined ? l.unitDh : l.variantId === null ? 0 : (items.get(l.variantId)?.price_dh ?? null));

export type Priced = Totals & {
  discount: Discount;
  discountLabel: string | null;
  /** The website's offer this basket could have, when it is not already given. */
  offer: { percent: number; amountDh: number } | null;
  /** Items with no price yet. */
  unpriced: number[];
};

/** The same sums the server makes (readSale), so the total is instant. The server checks it again. */
export function priceBasket(b: Basket, items: Map<number, ItemRow>, taxRateBp: number): Priced {
  const lineDh = b.lines.map((l) => (unitOf(l, items) ?? 0) * l.qty);
  const goods = b.lines.reduce((a, l, i) => a + (l.variantId === null ? 0 : lineDh[i]), 0);
  const subtotal = lineDh.reduce((a, x) => a + x, 0);
  const site = siteDiscount(goods, DISCOUNT_TIERS);
  const discount = b.discount ?? (b.channel === "whatsapp" ? { type: "website" as const } : { type: "none" as const });
  const discountDh = discount.type === "website" ? (site?.amountDh ?? 0) : discount.type === "percent" ? mulDiv(subtotal, discount.value, 10_000) : discount.type === "amount" ? Math.min(discount.value, subtotal) : 0;
  const label = discount.type === "website" ? (site ? `Website offer, ${site.percent}%` : null) : discount.type === "percent" ? `Discount, ${discount.value / 100}%` : discount.type === "amount" ? "Discount" : null;
  const delivery = b.deliveryDh === "website" ? (goods >= DELIVERY.freeThresholdQar * 100 || goods === 0 ? 0 : DELIVERY.feeQar * 100) : b.deliveryDh;
  return {
    ...saleTotals(lineDh, discountDh, delivery, taxRateBp), discount, discountLabel: label,
    offer: discount.type === "none" && site ? site : null,
    unpriced: b.lines.flatMap((l) => (l.variantId !== null && unitOf(l, items) === null ? [l.variantId] : [])),
  };
}

/** How many of an item the basket wants, over all its lines. */
export const wanted = (b: Basket, variantId: number) => b.lines.reduce((a, l) => a + (l.variantId === variantId ? l.qty : 0), 0);

/** Counted items the shelf cannot cover, unless the owner said "I have it". */
export function missing(b: Basket, items: Map<number, ItemRow>): ItemRow[] {
  return [...new Set(b.lines.flatMap((l) => (l.variantId === null ? [] : [l.variantId])))]
    .map((v) => items.get(v))
    .filter((i): i is ItemRow => i !== undefined && i.counted && wanted(b, i.id) > i.packs && !b.found.includes(i.id));
}

/** What sell.save, sell.price and quote.save are sent. */
export function basketInput(b: Basket, p: Priced) {
  return {
    channel: b.channel,
    lines: b.lines.map((l) => (l.variantId === null ? { name: l.name, qty: l.qty, unitDh: l.unitDh, ...(l.costDh != null ? { costDh: l.costDh } : {}) } : { variantId: l.variantId, qty: l.qty, ...(l.unitDh !== undefined ? { unitDh: l.unitDh } : {}) })),
    discount: p.discount.type === "amount" ? { type: "amount", value: p.discountDh } : p.discount,
    deliveryDh: p.deliveryDh,
    note: b.note.trim() || null,
  };
}

// ── kept on the device ──────────────────────────────────────────────────────

const NAME = "abk-sell-1";
type Kept = { now: Basket; held: Basket[] };

export function readKept(): Kept {
  try {
    const k = JSON.parse(localStorage.getItem(NAME) ?? "null") as Kept | null;
    if (k && Array.isArray(k.now?.lines) && typeof k.now.key === "string" && Array.isArray(k.held)) return { now: { ...emptyBasket(), ...k.now }, held: k.held };
  } catch {
    // Unreadable: start with an empty basket.
  }
  return { now: emptyBasket(), held: [] };
}
export function keep(k: Kept): void {
  try {
    localStorage.setItem(NAME, JSON.stringify(k));
  } catch {
    // Private browsing: the basket still works until the page is closed.
  }
}
