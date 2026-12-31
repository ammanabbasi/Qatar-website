/**
 * Sales, cost, profit and money for any period. Every figure is added up from
 * the records themselves; nothing is stored twice, so the totals by day,
 * month, product and channel always agree with each other.
 *
 *   Sales          goods and services after discount, plus delivery, less returns (tax apart)
 *   Cost of goods  what the sold items cost, less what came back
 *   Gross profit   sales - cost of goods
 *   Stock lost     damaged, used in the shop, and differences found when counting
 *   Net profit     gross profit - stock lost - expenses + cash over (or short) at day close
 */

import { need, shopDay, type Ctx } from "../context";
import { db } from "../db";
import { AppError, date } from "../input";
import { OWES } from "./customers";

export type Figures = {
  sales_dh: number; delivery_dh: number; discount_dh: number; returns_dh: number; tax_dh: number; cost_dh: number; gross_dh: number; lost_dh: number; expenses_dh: number; cash_diff_dh: number; net_dh: number;
  sale_count: number; return_count: number;
  /** Sale lines whose cost nobody has entered: profit reads too high by that much. */
  cost_missing: number;
};

/**
 * One row per money fact, each on its own day. A line with no cost stops
 * counting as "cost missing" once all of it came back ("upto" = units back so far).
 */
const FACTS = `
  SELECT s.day, s.channel, l.variant_id, l.name_en || CASE WHEN l.size_en <> '' THEN ' (' || l.size_en || ')' ELSE '' END AS item, l.qty AS qty,
    l.net_dh AS sales_dh, 0::bigint AS delivery_dh, l.discount_dh, 0::bigint AS returns_dh, l.tax_dh, coalesce(l.cost_dh,0) AS cost_dh, 0::bigint AS lost_dh, 0::bigint AS expenses_dh, 0::bigint AS cash_diff_dh,
    (l.cost_dh IS NULL)::int AS cost_missing
  FROM sale_lines l JOIN sales s ON s.id = l.sale_id
  UNION ALL
  SELECT r.day, s.channel, l.variant_id, l.name_en || CASE WHEN l.size_en <> '' THEN ' (' || l.size_en || ')' ELSE '' END, -rl.qty,
    -rl.net_dh, 0, 0, rl.net_dh, -rl.tax_dh,
    CASE WHEN l.kind = 'product' THEN -coalesce(rl.cost_dh, 0) ELSE 0 END, 0, 0, 0,
    CASE WHEN l.kind = 'product' AND l.cost_dh IS NULL AND rl.upto = l.qty THEN -1 ELSE 0 END
  FROM (SELECT x.*, sum(x.qty) OVER (PARTITION BY x.sale_line_id ORDER BY x.id) AS upto FROM return_lines x) rl JOIN returns r ON r.id = rl.return_id JOIN sale_lines l ON l.id = rl.sale_line_id JOIN sales s ON s.id = l.sale_id
  UNION ALL
  SELECT day, channel, NULL, 'Delivery', 0, 0, delivery_dh, 0, 0, delivery_tax_dh, 0, 0, 0, 0, 0 FROM sales WHERE delivery_dh > 0
  UNION ALL
  SELECT r.day, s.channel, NULL, 'Delivery', 0, 0, -r.delivery_dh, 0, r.delivery_dh, -(r.tax_dh - (SELECT coalesce(sum(tax_dh),0)::bigint FROM return_lines x WHERE x.return_id = r.id)), 0, 0, 0, 0, 0
  FROM returns r JOIN sales s ON s.id = r.sale_id WHERE r.delivery_dh > 0
  UNION ALL
  SELECT m.day, NULL, m.variant_id, NULL, 0, 0, 0, 0, 0, 0, 0, -m.value_dh, 0, 0, 0 FROM stock_moves m WHERE m.reason IN ('damaged','own_use','count')
  UNION ALL
  SELECT day, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, amount_dh, 0, 0 FROM expenses WHERE void_at IS NULL
  UNION ALL
  SELECT day, NULL, NULL, NULL, 0, 0, 0, 0, 0, 0, 0, 0, 0, difference_dh, 0 FROM cash_counts`;

const SUMS = `
  coalesce(sum(sales_dh + delivery_dh),0)::bigint AS sales_dh, coalesce(sum(delivery_dh),0)::bigint AS delivery_dh, coalesce(sum(discount_dh),0)::bigint AS discount_dh, coalesce(sum(returns_dh),0)::bigint AS returns_dh,
  coalesce(sum(tax_dh),0)::bigint AS tax_dh, coalesce(sum(cost_dh),0)::bigint AS cost_dh, coalesce(sum(sales_dh + delivery_dh - cost_dh),0)::bigint AS gross_dh,
  coalesce(sum(lost_dh),0)::bigint AS lost_dh, coalesce(sum(expenses_dh),0)::bigint AS expenses_dh, coalesce(sum(cash_diff_dh),0)::bigint AS cash_diff_dh,
  coalesce(sum(sales_dh + delivery_dh - cost_dh - lost_dh - expenses_dh + cash_diff_dh),0)::bigint AS net_dh, coalesce(sum(cost_missing),0)::int AS cost_missing`;

function range(from: string, to: string): [string, string] {
  const a = date(from, "the start");
  const b = date(to, "the end");
  if (a > b) throw new AppError("The start is after the end.");
  return [a, b];
}

export async function figures(ctx: Ctx, from: string, to: string): Promise<Figures> {
  need(ctx, "money");
  const [a, b] = range(from, to);
  const { rows } = await db.query<Figures>(
    `SELECT ${SUMS}, (SELECT count(*) FROM sales WHERE day BETWEEN $1 AND $2)::int AS sale_count, (SELECT count(*) FROM returns WHERE day BETWEEN $1 AND $2)::int AS return_count
     FROM (${FACTS}) f WHERE day BETWEEN $1 AND $2`,
    [a, b],
  );
  return rows[0];
}

export type PeriodRow = Omit<Figures, "sale_count" | "return_count"> & { period: string };

export async function byPeriod(ctx: Ctx, from: string, to: string, by: "day" | "month"): Promise<PeriodRow[]> {
  need(ctx, "money");
  const [a, b] = range(from, to);
  const { rows } = await db.query<PeriodRow>(
    `SELECT to_char(day, '${by === "day" ? "YYYY-MM-DD" : "YYYY-MM"}') AS period, ${SUMS} FROM (${FACTS}) f WHERE day BETWEEN $1 AND $2 GROUP BY 1 ORDER BY 1 DESC`,
    [a, b],
  );
  return rows;
}

/** Things typed in by hand and sold without a cost: that is filled in on the sale itself, not in Stock. */
export async function typedWithoutCost(ctx: Ctx, from: string, to: string): Promise<{ n: number; sale_id: number | null }> {
  need(ctx, "money");
  const { rows } = await db.query<{ n: number; sale_id: number | null }>(
    `SELECT count(*)::int AS n, max(l.sale_id) AS sale_id FROM sale_lines l JOIN sales s ON s.id = l.sale_id
     WHERE l.kind = 'service' AND l.cost_dh IS NULL AND NOT s.imported AND s.day BETWEEN $1 AND $2`, [from, to]);
  return rows[0];
}

export type ChannelRow = { channel: string; sales_dh: number; cost_dh: number; gross_dh: number; cost_missing: number; sale_count: number };

export async function byChannel(ctx: Ctx, from: string, to: string): Promise<ChannelRow[]> {
  need(ctx, "money");
  const [a, b] = range(from, to);
  const { rows } = await db.query<ChannelRow>(
    `SELECT channel, coalesce(sum(sales_dh + delivery_dh),0)::bigint AS sales_dh, coalesce(sum(cost_dh),0)::bigint AS cost_dh, coalesce(sum(sales_dh + delivery_dh - cost_dh),0)::bigint AS gross_dh, sum(cost_missing)::int AS cost_missing,
       (SELECT count(*) FROM sales s WHERE s.channel = f.channel AND s.day BETWEEN $1 AND $2)::int AS sale_count
     FROM (${FACTS}) f WHERE channel IS NOT NULL AND day BETWEEN $1 AND $2 GROUP BY channel ORDER BY 2 DESC`,
    [a, b],
  );
  return rows;
}

export type ProductRow = { item: string; qty: number; sales_dh: number; cost_dh: number; gross_dh: number; cost_missing: number };

export async function byProduct(ctx: Ctx, from: string, to: string): Promise<ProductRow[]> {
  need(ctx, "money");
  const [a, b] = range(from, to);
  // One row per item: an item renamed since keeps one row, under its newest name.
  const { rows } = await db.query<ProductRow>(
    `SELECT (array_agg(item ORDER BY day DESC))[1] AS item, sum(qty)::int AS qty, sum(sales_dh + delivery_dh)::bigint AS sales_dh, sum(cost_dh)::bigint AS cost_dh, sum(sales_dh + delivery_dh - cost_dh)::bigint AS gross_dh, sum(cost_missing)::int AS cost_missing
     FROM (${FACTS}) f WHERE item IS NOT NULL AND day BETWEEN $1 AND $2 GROUP BY coalesce(variant_id::text, item) ORDER BY 3 DESC, 1`,
    [a, b],
  );
  return rows;
}

export type ReceivedRow = { method: string; in_dh: number; out_dh: number };

/** Money that really moved, by how it was paid. "On account" is not money yet, so it is left out. */
export async function received(ctx: Ctx, from: string, to: string): Promise<ReceivedRow[]> {
  need(ctx, "money");
  const [a, b] = range(from, to);
  const { rows } = await db.query<ReceivedRow>(
    `SELECT method, coalesce(sum(amount_dh) FILTER (WHERE kind IN ('sale','account_payment') AND amount_dh > 0),0)::bigint AS in_dh,
       coalesce(-sum(amount_dh) FILTER (WHERE kind = 'refund' OR (kind = 'account_payment' AND amount_dh < 0)),0)::bigint AS out_dh
     FROM payments WHERE method IN ('cash','card','bank','sadad') AND kind IN ('sale','refund','account_payment') AND day BETWEEN $1 AND $2 GROUP BY method ORDER BY 2 DESC`,
    [a, b],
  );
  return rows;
}

/** What customers owe the shop, what the shop owes suppliers, money held for customers, and what the stock cost. */
export async function balances(ctx: Ctx) {
  need(ctx, "money");
  const { rows } = await db.query<{ customers_owe_dh: number; held_dh: number; suppliers_owed_dh: number; stock_value_dh: number; stock_cost_missing: number }>(
    `SELECT (SELECT coalesce(sum(o) FILTER (WHERE o > 0),0)::bigint FROM (SELECT ${OWES} AS o FROM customers c) x) AS customers_owe_dh,
       (SELECT coalesce(-sum(o) FILTER (WHERE o < 0),0)::bigint FROM (SELECT ${OWES} AS o FROM customers c) x) AS held_dh,
       (SELECT coalesce(sum(total_dh) FILTER (WHERE supplier_id IS NOT NULL),0)::bigint FROM deliveries) + (SELECT coalesce(sum(amount_dh),0)::bigint FROM supplier_bills)
         + (SELECT coalesce(sum(amount_dh),0)::bigint FROM payments WHERE kind = 'supplier_payment' AND supplier_id IS NOT NULL) AS suppliers_owed_dh,
       (SELECT coalesce(sum(stock_value_dh),0)::bigint FROM variants) AS stock_value_dh,
       (SELECT count(*) FROM variants WHERE on_hand > 0 AND NOT cost_known)::int AS stock_cost_missing`,
  );
  return rows[0];
}

/** Preset periods for the Money screen. */
export function periodFor(name: string, now: Date): { from: string; to: string } {
  const today = shopDay(now);
  const [y, m] = today.split("-").map(Number);
  const first = (yy: number, mm: number) => new Date(Date.UTC(yy, mm - 1, 1)).toISOString().slice(0, 10);
  const last = (yy: number, mm: number) => new Date(Date.UTC(yy, mm, 0)).toISOString().slice(0, 10);
  if (name === "month") return { from: first(y, m), to: today };
  if (name === "last_month") return { from: first(y, m - 1), to: last(y, m - 1) };
  if (name === "year") return { from: `${y}-01-01`, to: today };
  return { from: today, to: today };
}
