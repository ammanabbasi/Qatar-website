import type { Metadata } from "next";
import { SellScreen } from "@/components/admin/sell/SellScreen";
import { emptyBasket, type Basket } from "@/components/admin/sell/basket";
import { can } from "@/lib/admin/context";
import { requireAdmin } from "@/lib/admin/session";
import { searchCustomers } from "@/lib/admin/services/customers";
import { getLead } from "@/lib/admin/services/leads";
import { listItems } from "@/lib/admin/services/products";
import { getQuote, oftenSold } from "@/lib/admin/services/sales";
import { getSettings } from "@/lib/admin/services/settings";
import type { Ctx } from "@/lib/admin/context";
import { db } from "@/lib/admin/db";

export const metadata: Metadata = { title: "Sell" };

type Query = { customer?: string; lead?: string; quote?: string; item?: string };
const id = (v: string | undefined) => (v && /^\d{1,9}$/.test(v) ? Number(v) : null);

export default async function SellPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { ctx } = await requireAdmin("sell");
  const query = await searchParams;
  const [items, often, settings, start] = await Promise.all([listItems(ctx), oftenSold(ctx), getSettings(), startWith(ctx, query)]);
  return (
    <SellScreen items={items} often={often} taxRateBp={settings.taxRateBp} taxName={settings.taxName} start={start.basket} notice={start.notice}
      may={{ prices: can(ctx, "prices"), costs: can(ctx, "costs"), stock: can(ctx, "stock.change") }} />
  );
}

/** Opened from a reservation, a WhatsApp order, a quote or a customer: the basket is filled already. */
async function startWith(ctx: Ctx, query: Query): Promise<{ basket: Basket | null; notice: string | null }> {
  const lead = id(query.lead);
  if (lead !== null && can(ctx, "orders")) {
    const l = await getLead(ctx, lead);
    if (!l) return { basket: null, notice: "That order was not found." };
    if (l.sale_id) return { basket: null, notice: `${l.ref} was already sold: ${l.sale_no}.` };
    const lines = l.kind === "reserve" && l.variant_id ? [{ variantId: l.variant_id, qty: l.qty ?? 1 }] : (l.detail.lines ?? []).filter((x) => !x.out).map((x) => ({ variantId: x.variantId, qty: x.qty }));
    return {
      basket: { ...emptyBasket(), from: `lead:${lead}`, channel: "whatsapp", lines, customer: await customerRow(ctx, l.customer_id), leadId: lead, title: l.ref, discount: { type: "website" }, deliveryDh: l.kind === "cart" && l.detail.fulfilment === "delivery" ? "website" : 0 },
      notice: null,
    };
  }
  const quote = id(query.quote);
  if (quote !== null) {
    const q = await getQuote(ctx, quote);
    if (!q) return { basket: null, notice: "That quote was not found." };
    if (q.sale_id) return { basket: null, notice: `${q.no} was already sold.` };
    const d = q.content.discount;
    return {
      basket: {
        ...emptyBasket(), from: `quote:${quote}`, quoteId: quote, title: q.no, channel: q.channel === "whatsapp" || q.channel === "wholesale" ? q.channel : "walkin",
        lines: q.content.lines.map((l) => (l.variantId !== null ? { variantId: l.variantId, qty: l.qty, unitDh: l.unitDh } : { variantId: null, name: l.nameEn, qty: l.qty, unitDh: l.unitDh })),
        discount: d.type === "percent" || d.type === "amount" ? { type: d.type, value: d.value ?? 0 } : { type: d.type === "website" ? "website" : "none" },
        deliveryDh: q.content.totals.deliveryDh, note: q.content.note ?? "", customer: q.customer_id === null ? null : await customerRow(ctx, q.customer_id),
      },
      notice: null,
    };
  }
  const customer = id(query.customer);
  const item = id(query.item);
  if (customer === null && item === null) return { basket: null, notice: null };
  const who = customer === null ? null : await customerRow(ctx, customer);
  return {
    basket: { ...emptyBasket(), from: `open:${customer ?? ""}:${item ?? ""}`, channel: who?.row?.wholesale ? "wholesale" : "walkin", customer: who, lines: item === null ? [] : [{ variantId: item, qty: 1 }] },
    notice: null,
  };
}

async function customerRow(ctx: Ctx, customerId: number): Promise<Basket["customer"]> {
  const { rows } = await db.query<{ mobile: string }>("SELECT mobile FROM customers WHERE id = $1", [customerId]);
  const row = rows[0] && (await searchCustomers(ctx, rows[0].mobile, "all", 5)).find((c) => c.id === customerId);
  return row ? { id: row.id, mobile: row.mobile, name: row.name, row } : null;
}
