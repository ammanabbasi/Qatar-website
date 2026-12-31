/**
 * The stock ledger. Everything that changes stock goes through moveStock, in
 * the caller's transaction, with the item's row locked: two sales of the last
 * unit queue up and the second one finds it gone.
 *
 * Value moves with quantity. A unit leaves at the average cost of what is on
 * the shelf, and the last unit takes whatever value is left, so average cost
 * never drifts by a dirham.
 */

import { shopDay, type Ctx } from "../context";
import type { Db } from "../db";
import { AppError } from "../input";
import { mulDiv } from "../money";

export type StockReason =
  | "first_count"
  | "count"
  | "delivery"
  | "sale"
  | "return"
  | "damaged"
  | "own_use"
  | "film_used"
  | "film_back"
  | "cost_set";

export type LockedVariant = {
  id: number;
  product_id: number;
  slug: string;
  name_en: string;
  name_ar: string;
  size_en: string;
  size_ar: string;
  unit: "piece" | "film";
  pack_base: number;
  price_dh: number | null;
  on_hand: number;
  stock_value_dh: number;
  cost_known: boolean;
  last_cost_dh: number | null;
  counted_at: Date | null;
  archived: boolean;
  category: string;
  coming_soon: boolean;
};

/** Locks the items for this transaction, always in the same order so two sales never wait on each other. */
export async function lockVariants(client: Db, ids: number[]): Promise<Map<number, LockedVariant>> {
  const unique = [...new Set(ids)].sort((a, b) => a - b);
  const { rows } = await client.query<LockedVariant>(
    `SELECT v.id, v.product_id, v.slug, p.name_en, p.name_ar, v.size_en, v.size_ar, v.unit, v.pack_base, v.price_dh,
            v.on_hand, v.stock_value_dh, v.cost_known, v.last_cost_dh, v.counted_at, v.archived, p.category, p.coming_soon
     FROM variants v JOIN products p ON p.id = v.product_id
     WHERE v.id = ANY($1::int[]) ORDER BY v.id FOR UPDATE OF v`,
    [unique],
  );
  if (rows.length !== unique.length) throw new AppError("An item was not found. Please search for it again.", "unknown_item");
  return new Map(rows.map((r) => [r.id, r]));
}

export function itemName(v: { name_en: string; size_en: string }): string {
  return v.size_en ? `${v.name_en} (${v.size_en})` : v.name_en;
}

/** 2 → "2"; 3250 cm of a 1500 cm roll → "2 rolls + 2.5 m". */
export function formatStock(v: { unit: "piece" | "film"; pack_base: number }, base: number): string {
  if (v.unit === "piece") return String(base);
  const sign = base < 0 ? "-" : "";
  const abs = Math.abs(base);
  const rolls = Math.floor(abs / v.pack_base);
  const metres = (abs % v.pack_base) / 100;
  const parts = [];
  if (rolls) parts.push(`${rolls} roll${rolls === 1 ? "" : "s"}`);
  if (metres) parts.push(`${metres} m`);
  return sign + (parts.join(" + ") || "0");
}

type MoveLinks = { saleLineId?: number; returnLineId?: number; deliveryLineId?: number; jobId?: number; note?: string | null };

/** Writes one stock record. `v` is updated in place so later lines in the same action see the new level. */
export async function moveStock(
  client: Db,
  ctx: Ctx,
  v: LockedVariant,
  qty: number,
  valueDh: number,
  reason: StockReason,
  links: MoveLinks = {},
): Promise<number> {
  const before = v.on_hand;
  const { rows } = await client.query<{ id: number; after_qty: number }>(
    `INSERT INTO stock_moves (variant_id, qty, value_dh, reason, note, sale_line_id, return_line_id, delivery_line_id, job_id, day, at, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id, after_qty`,
    [
      v.id,
      qty,
      valueDh,
      reason,
      links.note ?? null,
      links.saleLineId ?? null,
      links.returnLineId ?? null,
      links.deliveryLineId ?? null,
      links.jobId ?? null,
      shopDay(ctx.now),
      ctx.now,
      ctx.accountId,
    ],
  );
  v.on_hand = rows[0].after_qty;
  v.stock_value_dh += valueDh;
  // In stock on the website means at least one whole pack; tell the site when that flips.
  if (v.counted_at && before >= v.pack_base !== v.on_hand >= v.pack_base) ctx.websiteChanged = true;
  return rows[0].id;
}

/** Cost of `base` units at the last price paid, or null when none was ever entered. */
export function costAtLastPrice(v: LockedVariant, base: number): number | null {
  return v.last_cost_dh === null ? null : mulDiv(v.last_cost_dh, base, v.pack_base);
}

/**
 * What `base` units cost when they leave the shelf, and how much value goes
 * with them. Cost is null when nobody has entered one: profit then says
 * "cost missing" instead of guessing.
 */
export function costOut(v: LockedVariant, base: number): { costDh: number | null; valueDh: number } {
  if (v.on_hand >= base && v.on_hand > 0) {
    if (!v.cost_known) return { costDh: costAtLastPrice(v, base), valueDh: -(base === v.on_hand ? v.stock_value_dh : mulDiv(v.stock_value_dh, base, v.on_hand)) };
    const cost = base === v.on_hand ? v.stock_value_dh : mulDiv(v.stock_value_dh, base, v.on_hand);
    return { costDh: cost, valueDh: -cost };
  }
  // Only an item that was never counted can go below zero.
  const onShelf = Math.max(v.on_hand, 0);
  const shelfValue = onShelf > 0 ? v.stock_value_dh : 0;
  const rest = costAtLastPrice(v, base - onShelf);
  return { costDh: rest === null || (onShelf > 0 && !v.cost_known) ? null : shelfValue + rest, valueDh: shelfValue === 0 ? 0 : -shelfValue };
}

/** Value that comes back onto the shelf with `base` units that cost `costDh`. */
export function valueIn(v: LockedVariant, base: number, costDh: number | null): number {
  const after = v.on_hand + base;
  if (after <= 0) return 0;
  const cost =
    costDh ??
    (v.cost_known && v.on_hand > 0 ? mulDiv(v.stock_value_dh, base, v.on_hand) : (costAtLastPrice(v, base) ?? 0));
  // Units that only fill a below-zero gap were already costed when they were sold.
  return v.on_hand >= 0 ? cost : mulDiv(cost, after, base);
}

/** Units of a sale line that really left the shelf, in base units. Sales from before the admin have no stock records: all of theirs left. */
export async function shippedBase(client: Db, saleLineId: number): Promise<number> {
  const { rows } = await client.query<{ n: number }>(
    `SELECT CASE WHEN s.imported THEN l.base_qty ELSE (SELECT coalesce(-sum(m.qty),0)::bigint FROM stock_moves m WHERE m.sale_line_id = l.id AND m.reason = 'sale') END AS n
     FROM sale_lines l JOIN sales s ON s.id = l.sale_id WHERE l.id = $1`, [saleLineId]);
  return rows[0].n;
}

/** What came back of a sale line so far: units that had left the shelf, and their cost (null: not known yet). */
export async function cameBack(client: Db, saleLineId: number): Promise<{ id: number; cost_dh: number | null; base: number }[]> {
  const { rows } = await client.query<{ id: number; cost_dh: number | null; base: number }>(
    `SELECT r.id, r.cost_dh, coalesce((SELECT sum(m.qty) FROM stock_moves m WHERE m.return_line_id = r.id AND m.reason = 'return'),0)::bigint AS base
     FROM return_lines r WHERE r.sale_line_id = $1 ORDER BY r.id`, [saleLineId]);
  return rows;
}

/** `units` out of `of` units take their part of the cost; the last ones take what is left. */
export const costPart = (costDh: number, units: number, of: number): number => (units <= 0 ? 0 : units >= of ? costDh : mulDiv(costDh, units, of));

/**
 * The cost of a sale line that was sold before its cost was known: filled in
 * once, together with the units of it that already came back, so cost of goods
 * and stock value keep agreeing.
 */
export async function setLineCost(client: Db, saleLineId: number, costDh: number): Promise<void> {
  const { rowCount } = await client.query("UPDATE sale_lines SET cost_dh = $2 WHERE id = $1 AND cost_dh IS NULL", [saleLineId, costDh]);
  if (!rowCount) return;
  const back = await cameBack(client, saleLineId);
  const known = back.filter((r) => r.cost_dh !== null);
  let cost = costDh - known.reduce((a, r) => a + r.cost_dh!, 0);
  let units = (await shippedBase(client, saleLineId)) - known.reduce((a, r) => a + r.base, 0);
  for (const r of back.filter((x) => x.cost_dh === null)) {
    const part = costPart(cost, r.base, units);
    await client.query("UPDATE return_lines SET cost_dh = $2 WHERE id = $1", [r.id, part]);
    cost -= part;
    units -= r.base;
  }
}

/** Records the cost paid for one pack, and values units whose cost was not known at the same price. */
export async function setLastCost(client: Db, ctx: Ctx, v: LockedVariant, packCostDh: number): Promise<void> {
  await client.query("UPDATE variants SET last_cost_dh = $2 WHERE id = $1", [v.id, packCostDh]);
  v.last_cost_dh = packCostDh;
  if (!v.cost_known) {
    if (v.on_hand > 0) {
      const gap = mulDiv(packCostDh, v.on_hand, v.pack_base) - v.stock_value_dh;
      if (gap !== 0) await moveStock(client, ctx, v, 0, gap, "cost_set", { note: "Cost entered for stock already on the shelf" });
    }
    await client.query("UPDATE variants SET cost_known = true WHERE id = $1", [v.id]);
    v.cost_known = true;
  }
}
