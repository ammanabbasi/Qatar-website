/** The first screen: today's figures, and only the things that need the owner. */

import { fullDay } from "@/components/admin/format";
import { can, need, shopDay, type Ctx } from "../context";
import { db, ordersTable } from "../db";
import { dayCloseView } from "./money";
import { syncWebsiteOrders } from "./online";
import { TO_CHECK } from "./orders";
import { figures, received } from "./reports";
import { getSetting } from "./settings";

export type Alert = { key: string; tone: "urgent" | "todo" | "info"; title: string; text: string; href: string; count: number };

export async function todayPage(ctx: Ctx) {
  need(ctx, "sell");
  await syncWebsiteOrders().catch((err: unknown) => console.error(`[admin] order sync: ${err instanceof Error ? err.message : err}`));
  const today = shopDay(ctx.now);
  const money = can(ctx, "money");
  const low = await getSetting(db, "lowStock");
  const table = (await db.query<{ t: string | null }>("SELECT to_regclass($1)::text AS t", [ordersTable()])).rows[0].t;
  const [f, r, counts, review, items, drawer] = await Promise.all([
    money ? figures(ctx, today, today) : null,
    money ? received(ctx, today, today) : null,
    db.query<{
      short: number; paid_twice: number; to_prepare: number; whatsapp: number; jobs_new: number; jobs_today: number; waiting: number; waiting_back: number; cost_missing: number; service_cost: number; service_sale: number | null; uncounted: number; claims: number;
    }>(
      `WITH no_cost AS (SELECT l.id, l.kind, l.sale_id, l.variant_id FROM sale_lines l JOIN sales s ON s.id = l.sale_id WHERE l.cost_dh IS NULL AND NOT s.imported
         AND NOT EXISTS (SELECT 1 FROM shortages h WHERE h.sale_line_id = l.id AND h.status = 'open')
         AND l.qty > coalesce((SELECT sum(r.qty) FROM return_lines r WHERE r.sale_line_id = l.id),0))
       SELECT (SELECT count(DISTINCT l.sale_id) FROM shortages h JOIN sale_lines l ON l.id = h.sale_line_id WHERE h.status = 'open')::int AS short,
         (SELECT count(*) FROM order_notes n WHERE n.status = 'new' AND n.note LIKE 'Paid twice%')::int AS paid_twice,
         (SELECT count(*) FROM order_notes n JOIN sales s ON s.online_order_id = n.order_id WHERE n.status IN ('new','ready'))::int AS to_prepare,
         (SELECT count(*) FROM leads WHERE kind = 'cart' AND status = 'new')::int AS whatsapp,
         (SELECT count(*) FROM jobs WHERE status = 'booked' AND booked_for IS NULL)::int AS jobs_new,
         (SELECT count(*) FROM jobs WHERE status IN ('booked','in_progress') AND booked_for <= $1)::int AS jobs_today,
         (SELECT count(*) FROM leads WHERE kind = 'reserve' AND status IN ('new','messaged'))::int AS waiting,
         (SELECT count(*) FROM leads l JOIN variants v ON v.id = l.variant_id WHERE l.kind = 'reserve' AND l.status = 'new' AND v.counted_at IS NOT NULL AND v.on_hand >= v.pack_base)::int AS waiting_back,
         (SELECT count(DISTINCT coalesce(variant_id, -id)) FROM no_cost WHERE kind <> 'service')::int AS cost_missing,
         (SELECT count(*) FROM no_cost WHERE kind = 'service')::int AS service_cost,
         (SELECT max(sale_id) FROM no_cost WHERE kind = 'service') AS service_sale,
         (SELECT count(*) FROM variants v JOIN products p ON p.id = v.product_id WHERE NOT v.archived AND NOT p.archived AND NOT p.coming_soon AND v.counted_at IS NULL)::int AS uncounted,
         (SELECT count(*) FROM claims WHERE result = 'open')::int AS claims`,
      [today],
    ),
    table
      ? db.query<{ n: number }>(`SELECT count(*)::int AS n FROM ${ordersTable()} o LEFT JOIN order_notes n ON n.order_id = o.id WHERE ${TO_CHECK}`)
      : { rows: [{ n: 0 }] },
    db.query<{ id: number; name: string; size: string; packs: number; image: string | null }>(
      `SELECT v.id, p.name_en AS name, v.size_en AS size, (v.on_hand / v.pack_base)::int AS packs, p.images->>0 AS image FROM variants v JOIN products p ON p.id = v.product_id
       WHERE NOT v.archived AND NOT p.archived AND v.counted_at IS NOT NULL AND v.on_hand / v.pack_base <= coalesce(v.low_level, $1) ORDER BY 4, p.name_en LIMIT 200`, [low]),
    money ? dayCloseView(ctx) : null,
  ]);
  const n = counts.rows[0];
  const alerts: Alert[] = [];
  const add = (count: number, tone: Alert["tone"], key: string, title: string, text: string, href: string) => {
    if (count > 0) alerts.push({ key, tone, title, text, href, count });
  };
  const s = (c: number) => (c === 1 ? "" : "s");
  add(review.rows[0].n, "urgent", "review", `Check ${review.rows[0].n} payment${s(review.rows[0].n)}`, "SADAD took a payment twice, or it does not match the order.", "/admin/orders?kind=online");
  add(n.short, "urgent", "short", `${n.short} paid order${s(n.short)} with no stock`, "The customer paid online but the item is gone. Restock it or refund them.", "/admin/orders?kind=online");
  add(n.paid_twice, "urgent", "twice", `${n.paid_twice} order${s(n.paid_twice)} paid twice`, "The extra payment is on the customer's account until you give it back.", "/admin/orders?kind=online");
  add(n.to_prepare, "todo", "prepare", `${n.to_prepare} website order${s(n.to_prepare)} to prepare`, "Paid on the website.", "/admin/orders?kind=online");
  add(n.whatsapp, "todo", "whatsapp", `${n.whatsapp} WhatsApp order${s(n.whatsapp)}`, "Sent from the website cart. One tap turns it into a sale.", "/admin/orders?kind=whatsapp");
  add(n.jobs_new, "todo", "jobs", `${n.jobs_new} PPF booking${s(n.jobs_new)} to confirm`, "Agree the day with the customer.", "/admin/orders?kind=ppf");
  add(n.jobs_today, "todo", "jobs_today", `${n.jobs_today} PPF job${s(n.jobs_today)} due`, "Booked for today or earlier.", "/admin/orders?kind=ppf");
  add(n.waiting_back, "todo", "back", `Tell ${n.waiting_back} ${n.waiting_back === 1 ? "person" : "people"} it is back`, "They reserved an item that is in stock again.", "/admin/orders/waiting");
  add(n.claims, "todo", "claims", `${n.claims} open warranty claim${s(n.claims)}`, "Waiting for a result.", "/admin/warranties");
  if (drawer?.started && drawer.lastDay && drawer.lastDay < today) {
    // Only when cash moved on an earlier day and nobody counted it.
    const { rows } = await db.query<{ day: string | null }>("SELECT max(day) AS day FROM payments WHERE method = 'cash' AND day < $1 AND at > (SELECT max(at) FROM cash_counts)", [today]);
    if (rows[0].day) add(1, "todo", "close", "Close the day", `Cash from ${fullDay(rows[0].day)} has not been counted.`, "/admin/money/close");
  }
  if (can(ctx, "costs")) add(n.cost_missing, "info", "cost", `${n.cost_missing} sold item${s(n.cost_missing)} without a cost`, "Profit looks higher than it is until you enter what the item cost.", "/admin/stock?show=nocost");
  // Something sold that is not in the list has no stock page: its cost is typed on the sale.
  if (can(ctx, "costs") && n.service_sale !== null) add(n.service_cost, "info", "service_cost", `${n.service_cost} other thing${s(n.service_cost)} sold without a cost`, "Open the sale and type what it cost you, 0 if nothing.", `/admin/sales/${n.service_sale}`);
  add(n.uncounted, "info", "count", `${n.uncounted} item${s(n.uncounted)} not counted yet`, "The website does not show their real stock until you count them.", "/admin/stock/count");
  return {
    day: today,
    figures: f,
    receivedDh: r ? r.reduce((a, x) => a + x.in_dh - x.out_dh, 0) : null,
    received: r,
    alerts,
    waiting: n.waiting,
    low: items.rows,
  };
}
export type TodayView = Awaited<ReturnType<typeof todayPage>>;

/** Who did what, newest first. */
export async function activityLog(ctx: Ctx, before: number | null = null) {
  need(ctx, "settings");
  const { rows } = await db.query<{ id: number; at: Date; who: string; action: string; subject: string | null; detail: Record<string, unknown> }>(
    "SELECT v.id, v.at, a.display_name AS who, v.action, v.subject, v.detail FROM activity v JOIN accounts a ON a.id = v.account_id WHERE ($1::bigint IS NULL OR v.id < $1) ORDER BY v.id DESC LIMIT 100", [before]);
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}
