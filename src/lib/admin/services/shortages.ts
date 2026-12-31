/**
 * Units a customer paid for online that were already gone. The order is kept,
 * the owner is alerted, and the moment stock is there it is handed to the
 * oldest order first, at its cost on that day.
 */

import { logActivity, need, type Ctx } from "../context";
import { tx, type Db } from "../db";
import { int, asObject, AppError } from "../input";
import { costOut, itemName, lockVariants, moveStock, setLineCost, type LockedVariant } from "./ledger";

type Open = { id: number; sale_line_id: number; base_qty: number; no: string; cost_dh: number | null; line_base: number };

export async function fillShortages(client: Db, ctx: Ctx, v: LockedVariant): Promise<number> {
  const { rows } = await client.query<Open>(
    `SELECT h.id, h.sale_line_id, h.base_qty, s.no, l.cost_dh, l.base_qty AS line_base
     FROM shortages h JOIN sale_lines l ON l.id = h.sale_line_id JOIN sales s ON s.id = l.sale_id
     WHERE h.variant_id = $1 AND h.status = 'open' ORDER BY h.id FOR UPDATE OF h`,
    [v.id],
  );
  let filled = 0;
  for (const h of rows) {
    if (v.counted_at === null || v.on_hand < h.base_qty) break; // oldest first: never skip ahead
    const { costDh, valueDh } = costOut(v, h.base_qty);
    await moveStock(client, ctx, v, -h.base_qty, valueDh, "sale", { saleLineId: h.sale_line_id, note: `Kept for ${h.no}, paid when it was out of stock` });
    if (costDh !== null && h.cost_dh === null) {
      // The part taken at the time of sale already left at its own cost: the line's cost is both together.
      const part = await client.query<{ cost: number }>(
        "SELECT coalesce(-sum(value_dh),0)::bigint AS cost FROM stock_moves WHERE sale_line_id = $1 AND reason = 'sale'",
        [h.sale_line_id],
      );
      await setLineCost(client, h.sale_line_id, part.rows[0].cost);
    }
    await client.query("UPDATE shortages SET status = 'filled', closed_at = $2, closed_by = $3 WHERE id = $1", [h.id, ctx.now, ctx.accountId]);
    await logActivity(client, ctx, "Stock set aside for a paid order", h.no, { item: itemName(v) });
    filled++;
  }
  return filled;
}

/** For the button on the alert, after the owner found the item. */
export async function fillShortageNow(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const id = int(asObject(raw).variantId, "the item", 1);
  return tx(async (client) => {
    const v = (await lockVariants(client, [id])).get(id)!;
    const filled = await fillShortages(client, ctx, v);
    if (!filled) throw new AppError(`${itemName(v)} is still not in stock.`, "not_enough");
    return { filled };
  });
}
