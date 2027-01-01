/** One list for everything that is waiting for the shop: website orders, PPF jobs, reservations and WhatsApp orders. */

import type { Order } from "@/lib/payments/orders";
import { logActivity, need, type Ctx } from "../context";
import { db, ordersTable, tx } from "../db";
import { AppError, asObject, oneOf, optText, text } from "../input";
import { qarToDh } from "../money";
import type { CartLeadDetail } from "./leads";
import { syncWebsiteOrders } from "./online";

export type OrderKind = "online" | "ppf" | "reserve" | "whatsapp";
export type OrderTone = "new" | "warn" | "busy" | "done" | "off";
export type OrderRow = {
  key: string;
  kind: OrderKind;
  href: string;
  ref: string;
  name: string;
  mobile: string;
  title: string;
  amountDh: number | null;
  at: string;
  /** One or two plain words. */
  status: string;
  tone: OrderTone;
  open: boolean;
  /** The agreed day of a PPF job. */
  day?: string | null;
};

/**
 * Open work: what needs the owner comes first and people only waiting for stock come last;
 * the PPF tab goes by the agreed day. Otherwise, and with finished ones shown, newest first.
 */
export function sortOrders(rows: OrderRow[], show: "open" | "all", kind: OrderKind | "all"): OrderRow[] {
  const rank = (r: OrderRow) => (r.tone === "warn" ? 0 : r.kind === "reserve" && r.status === "Waiting" ? 2 : 1);
  const ahead = (a: OrderRow, b: OrderRow) => (show === "all" ? 0 : kind === "ppf" ? (a.day ?? "9999").localeCompare(b.day ?? "9999") : rank(a) - rank(b));
  return [...rows].sort((a, b) => ahead(a, b) || b.at.localeCompare(a.at));
}

type OnlineSql = { id: string; data: Order; note_status: "new" | "ready" | "done" | "closed" | null; checked_at: Date | null; note: string | null; sale_id: number | null; sale_no: string | null; short: number; refunded: boolean };

const ONLINE = () => `
  SELECT o.id, o.data, n.status AS note_status, n.checked_at, n.note, s.id AS sale_id, s.no AS sale_no,
    (SELECT count(*) FROM shortages h JOIN sale_lines l ON l.id = h.sale_line_id WHERE l.sale_id = s.id AND h.status = 'open')::int AS short,
    (s.id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM sale_lines l WHERE l.sale_id = s.id AND l.qty > coalesce((SELECT sum(r.qty) FROM return_lines r WHERE r.sale_line_id = l.id),0))) AS refunded
  FROM ${ordersTable()} o LEFT JOIN order_notes n ON n.order_id = o.id LEFT JOIN sales s ON s.online_order_id = o.id`;

/** SADAD took the money for one order twice, and nobody has looked at it yet. */
const chargedTwice = (o: OnlineSql) => o.data.flags.includes("paid_twice") && !o.checked_at;
/** The same in SQL, shared with Today. */
export const TO_CHECK = "((o.data->>'status' = 'review' OR o.data->'flags' ? 'paid_twice') AND n.checked_at IS NULL)";
/** Orders this list shows: cart orders, and any booking whose payment needs the owner. */
const LISTED = `(o.data->>'kind' = 'shop' OR ${TO_CHECK} OR (n.status = 'new' AND n.note LIKE 'Paid twice%'))`;

function onlineState(o: OnlineSql): { status: string; tone: OrderTone; open: boolean } {
  const s = o.data.status;
  if (chargedTwice(o)) return { status: "Paid twice", tone: "warn", open: true };
  if (s === "review" && !o.checked_at) return { status: "Check payment", tone: "warn", open: true };
  if (o.refunded) return { status: "Refunded", tone: "off", open: false };
  if (o.note_status === "closed") return { status: "Closed", tone: "off", open: false };
  if (s === "paid" && o.sale_id === null && o.note?.startsWith("Paid twice")) return { status: "Paid twice", tone: "warn", open: true };
  if (s === "paid") {
    if (o.note_status === "done") return { status: "Handed over", tone: "done", open: false };
    if (o.short > 0) return { status: "Paid, item missing", tone: "warn", open: true };
    if (o.note_status === "ready") return { status: "Ready", tone: "busy", open: true };
    return { status: "Paid, to prepare", tone: "new", open: true };
  }
  if (s === "review") return { status: "Payment checked", tone: "off", open: false };
  return { status: "Not paid", tone: "off", open: false };
}

const JOB_STATE = { booked: ["Booked", "new"], in_progress: ["Being fitted", "busy"], done: ["Done", "done"], cancelled: ["Cancelled", "off"] } as const;

async function hasOrdersTable(): Promise<boolean> {
  const { rows } = await db.query<{ t: string | null }>("SELECT to_regclass($1)::text AS t", [ordersTable()]);
  return rows[0].t !== null;
}

export async function listOrders(ctx: Ctx, filter: { show: "open" | "all"; kind: OrderKind | "all" }): Promise<OrderRow[]> {
  need(ctx, "orders");
  // Whatever arrived since the last sweep is picked up now; a failure here never hides the list.
  await syncWebsiteOrders().catch((err: unknown) => console.error(`[admin] order sync: ${err instanceof Error ? err.message : err}`));
  // Only what is open is read for the open list, so an old one never drops out behind newer closed ones.
  const open = filter.show === "open";
  const want = (k: OrderKind) => filter.kind === "all" || filter.kind === k;
  const [online, jobs, leads] = await Promise.all([
    want("online") && (await hasOrdersTable()) ? db.query<OnlineSql>(`${ONLINE()} WHERE ${LISTED} ${open ? `AND (${TO_CHECK} OR (o.data->>'status' = 'paid' AND coalesce(n.status,'new') IN ('new','ready')))` : ""} ORDER BY o.created_at DESC LIMIT 500`) : { rows: [] },
    want("ppf")
      ? db.query<{ id: number; no: string; status: keyof typeof JOB_STATE; title: string; price_dh: number | null; at: Date; name: string; mobile: string; booked_for: string | null; preferred: string | null }>(
          `SELECT j.id, j.no, j.status, j.title, j.price_dh, j.at, j.booked_for, j.preferred, c.name, c.mobile FROM jobs j JOIN customers c ON c.id = j.customer_id
           ${open ? "WHERE j.status IN ('booked','in_progress')" : ""} ORDER BY j.at DESC LIMIT 500`)
      : { rows: [] },
    want("reserve") || want("whatsapp")
      ? db.query<{ id: number; kind: "reserve" | "cart"; ref: string; name: string; mobile: string; status: "new" | "messaged" | "sold" | "closed"; at: Date; total_dh: number | null; detail: Partial<CartLeadDetail>; item: string | null; size: string | null; qty: number | null; back: boolean }>(
          `SELECT l.id, l.kind, l.ref, l.name, l.mobile, l.status, l.at, l.total_dh, l.detail, p.name_en AS item, v.size_en AS size, l.qty, (v.counted_at IS NOT NULL AND v.on_hand >= v.pack_base) AS back
           FROM leads l LEFT JOIN variants v ON v.id = l.variant_id LEFT JOIN products p ON p.id = v.product_id
           WHERE ($1 = 'all' OR l.kind = CASE WHEN $1 = 'whatsapp' THEN 'cart' ELSE $1 END) ${open ? "AND l.status IN ('new','messaged')" : ""} ORDER BY l.at DESC LIMIT 500`, [filter.kind])
      : { rows: [] },
  ]);
  const out: OrderRow[] = [
    ...online.rows.map((o): OrderRow => ({
      key: `o:${o.id}`, kind: "online", href: `/admin/orders/online/${o.id}`, ref: o.data.ref, name: o.data.customer.name, mobile: o.data.customer.mobile,
      title: o.data.shop?.lines.map((l) => `${l.qty} × ${l.name.en}`).join(", ") ?? (o.data.ppf ? `PPF: ${o.data.ppf.coverageLabel.en}, ${o.data.ppf.filmLabel.en}` : ""), amountDh: qarToDh(o.data.totalQar), at: o.data.createdAt, ...onlineState(o),
    })),
    ...jobs.rows.map((j): OrderRow => ({
      key: `j:${j.id}`, kind: "ppf", href: `/admin/orders/job/${j.id}`, ref: j.no, name: j.name, mobile: j.mobile, title: j.title, amountDh: j.price_dh, at: j.at.toISOString(), day: j.booked_for,
      status: j.status === "booked" && j.booked_for ? `Booked ${j.booked_for}` : JOB_STATE[j.status][0], tone: JOB_STATE[j.status][1], open: j.status === "booked" || j.status === "in_progress",
    })),
    ...leads.rows.map((l): OrderRow => {
      const open = l.status === "new" || l.status === "messaged";
      const state: [string, OrderTone] =
        l.status === "sold" ? ["Sold", "done"] : l.status === "closed" ? ["Closed", "off"] : l.kind === "cart" ? (l.status === "new" ? ["New order", "new"] : ["Messaged", "busy"])
        : l.status === "messaged" ? ["Messaged", "busy"] : l.back ? ["Back in stock", "new"] : ["Waiting", "busy"];
      return {
        key: `l:${l.id}`, kind: l.kind === "cart" ? "whatsapp" : "reserve", href: `/admin/orders/request/${l.id}`, ref: l.ref, name: l.name, mobile: l.mobile,
        title: l.kind === "cart" ? (l.detail.lines ?? []).map((x) => `${x.qty} × ${x.name}`).join(", ") : `${l.qty} × ${l.item}${l.size ? ` (${l.size})` : ""}`,
        amountDh: l.total_dh, at: l.at.toISOString(), status: state[0], tone: state[1], open,
      };
    }),
  ];
  return sortOrders(out.filter((r) => filter.show === "all" || r.open), filter.show, filter.kind);
}

export async function getOnlineOrder(ctx: Ctx, id: string) {
  need(ctx, "orders");
  if (!(await hasOrdersTable())) return null;
  const { rows } = await db.query<OnlineSql & { customer_id: number | null }>(`SELECT x.*, (SELECT customer_id FROM order_notes WHERE order_id = x.id) AS customer_id FROM (${ONLINE()} WHERE o.id = $1) x`, [id]);
  const o = rows[0];
  if (!o) return null;
  const { data } = o;
  return {
    id: o.id, ref: data.ref, kind: data.kind, createdAt: data.createdAt, language: data.locale, payStatus: data.status, totalDh: qarToDh(data.totalQar), customer: data.customer, customerId: o.customer_id, notes: data.notes,
    shop: data.shop
      ? {
          fulfilment: data.shop.fulfilment, area: data.shop.area.en, address: data.shop.address, subtotalDh: qarToDh(data.shop.subtotalQar), discountDh: data.shop.discount ? qarToDh(data.shop.discount.amountQar) : 0,
          deliveryDh: qarToDh(data.shop.deliveryFeeQar), lines: data.shop.lines.map((l) => ({ name: l.name.en, size: l.size?.en ?? "", qty: l.qty, unitDh: qarToDh(l.unitQar), lineDh: qarToDh(l.lineQar) })),
        }
      : null,
    launchOffer: data.ppf?.regularPriceQar ? { percent: data.ppf.launchOfferPercent, regularDh: qarToDh(data.ppf.regularPriceQar) } : null,
    transaction: data.payment?.transactionNumber ?? data.events.at(-1)?.transactionNumber ?? null,
    flags: data.flags, events: data.events.map((e) => ({ outcome: e.outcome, amountDh: e.amountQar === null ? null : qarToDh(e.amountQar), transaction: e.transactionNumber, at: e.at })),
    step: o.note_status ?? "new", note: o.note, checked: o.checked_at !== null, saleId: o.sale_id, saleNo: o.sale_no, short: o.short, ...onlineState(o),
  };
}
export type OnlineOrderView = NonNullable<Awaited<ReturnType<typeof getOnlineOrder>>>;

/** To prepare → ready → handed over, or closed when nothing will come of it. The order itself is never touched. */
export async function setOrderStep(ctx: Ctx, raw: unknown) {
  need(ctx, "orders");
  const input = asObject(raw);
  const id = text(input.id, "the order", 40);
  const step = oneOf(input.step, ["new", "ready", "done", "closed"] as const, "the status");
  const note = optText(input.note, 500);
  return tx(async (client) => {
    await client.query(
      `INSERT INTO order_notes (order_id, status, note, updated_at, updated_by) VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (order_id) DO UPDATE SET status = excluded.status, note = coalesce(excluded.note, order_notes.note), updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      [id, step, note, ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "Order status", id, { step });
    return { ok: true };
  });
}

/** A payment SADAD flagged was looked at in the SADAD panel. The order leaves the attention list; the sale, if any, is made by hand. */
export async function markPaymentChecked(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const id = text(input.id, "the order", 40);
  const note = text(input.note, "what you found", 500);
  return tx(async (client) => {
    const { rows } = await client.query(`SELECT 1 FROM ${ordersTable()} WHERE id = $1 AND (data->>'status' = 'review' OR data->'flags' ? 'paid_twice')`, [id]);
    if (!rows[0]) throw new AppError("This order has no payment to check.");
    await client.query(
      `INSERT INTO order_notes (order_id, checked_at, note, updated_at, updated_by) VALUES ($1,$2,$3,$2,$4)
       ON CONFLICT (order_id) DO UPDATE SET checked_at = excluded.checked_at, note = CASE WHEN order_notes.note LIKE 'Paid twice%' THEN order_notes.note || ' ' || excluded.note ELSE excluded.note END, updated_at = excluded.updated_at, updated_by = excluded.updated_by`,
      [id, ctx.now, note, ctx.accountId],
    );
    await logActivity(client, ctx, "Payment checked", id, { note });
    return { ok: true };
  });
}
