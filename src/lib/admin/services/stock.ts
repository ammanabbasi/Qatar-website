/** Counting, receiving, writing off, and the full history of an item. */

import { can, logActivity, need, nextNo, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, bool, date, int, list, oneOf, optInt, optText, text, type Input } from "../input";
import { formatDh, mulDiv } from "../money";
import { savedBefore } from "../once";
import { costOut, formatStock, itemName, lockVariants, moveStock, setLastCost, setLineCost, shippedBase, valueIn, type LockedVariant } from "./ledger";
import { fillJobCosts } from "./jobs";
import { resolveSupplier } from "./suppliers";
import { fillShortages } from "./shortages";

/** The count of one item: rolls and loose metres for film, pieces for the rest. */
function countedBase(v: LockedVariant, input: Input): number {
  const packs = int(input.qty, "the count", 0, 1_000_000);
  const loose = v.unit === "film" ? (optInt(input.looseCm, "the loose metres", 0, 1_000_000) ?? 0) : 0;
  return packs * v.pack_base + loose;
}

/**
 * Saves what was counted. The first count switches the website from "as it is
 * today" to live stock for that item. A difference is a stock record of its
 * own, never an overwrite.
 */
export async function countItem(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const id = int(input.variantId, "the item", 1);
  const packCost = optInt(input.packCostDh, "the cost");
  return tx(async (client) => {
    const v = (await lockVariants(client, [id])).get(id)!;
    return countLocked(client, ctx, v, countedBase(v, input), packCost, optText(input.note, 300), optInt(input.expected, "the stock level", -1_000_000_000));
  });
}

export async function countLocked(
  client: Db,
  ctx: Ctx,
  v: LockedVariant,
  counted: number,
  packCost: number | null,
  note: string | null,
  expected: number | null = null,
) {
  // The level the screen showed: a sale made meanwhile must not be counted away.
  if (expected !== null && expected !== v.on_hand) {
    throw new AppError(`${itemName(v)} was sold or changed while you counted. It now shows ${formatStock(v, v.on_hand)}. Please check and save again.`, "changed", {
      onHand: v.on_hand,
    });
  }
  const first = v.counted_at === null;
  if (packCost !== null) {
    if (!v.cost_known) {
      // Nothing on the shelf is valued yet: the count below brings the value in.
      await client.query("UPDATE variants SET last_cost_dh = $2 WHERE id = $1", [v.id, packCost]);
      v.last_cost_dh = packCost;
    } else throw new AppError("This item already has a cost. It changes when you receive a delivery.", "has_cost");
  }
  const delta = counted - v.on_hand;
  if (delta > 0) {
    await moveStock(client, ctx, v, delta, valueIn(v, delta, null), first ? "first_count" : "count", { note });
  } else if (delta < 0) {
    await moveStock(client, ctx, v, delta, costOut(v, -delta).valueDh, first ? "first_count" : "count", { note });
  } else {
    await moveStock(client, ctx, v, 0, 0, first ? "first_count" : "count", { note });
  }
  await client.query("UPDATE variants SET counted_at = $2 WHERE id = $1", [v.id, ctx.now]);
  if (first) ctx.websiteChanged = true;
  v.counted_at = ctx.now;
  if (v.last_cost_dh !== null && !v.cost_known) await setLastCost(client, ctx, v, v.last_cost_dh);
  await logActivity(client, ctx, first ? "First count" : "Stock count", itemName(v), { counted: formatStock(v, counted), difference: formatStock(v, delta) });
  await fillShortages(client, ctx, v);
  return { onHand: v.on_hand, difference: delta, label: formatStock(v, v.on_hand) };
}

/** Goods arriving from a supplier: quantity, cost and who it came from. Not paid at once = owed to the supplier. */
export async function receiveDelivery(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const lines = list(input.lines, "items", 100).map(asObject);
  if (lines.length === 0) throw new AppError("Add at least one item.");
  const day = input.day ? date(input.day, "the date") : shopDay(ctx.now);
  if (day > shopDay(ctx.now)) throw new AppError("The delivery date is in the future.");
  return tx(async (client) => {
    const seen = await client.query<{ id: number; no: string }>("SELECT id, no FROM deliveries WHERE key = $1", [key]);
    if (seen.rows[0]) return { id: seen.rows[0].id, no: seen.rows[0].no, again: true, waiting: [] as number[] };

    const supplierId = await resolveSupplier(client, ctx, input);
    const items = await lockVariants(client, lines.map((l) => int(l.variantId, "the item", 1)));
    const parsed = lines.map((l) => {
      const v = items.get(l.variantId as number)!;
      return {
        v,
        qty: int(l.qty, `the quantity of ${itemName(v)}`, 1, 100_000),
        costDh: int(l.costDh, `the cost of ${itemName(v)}`, 0),
        shelfBefore: optInt(l.shelfBefore, `what was already on the shelf`, 0, 1_000_000),
        looseBefore: v.unit === "film" ? optInt(l.shelfLooseCm, "the loose metres", 0, 1_000_000) : null,
        batch: optText(l.batchNo, 80),
      };
    });
    const total = parsed.reduce((a, l) => a + l.costDh, 0);
    const paid = optInt(input.paidDh, "the amount paid") ?? 0;
    if (paid > total) throw new AppError("You cannot pay more than the delivery cost.");
    if (paid < total && supplierId === null) throw new AppError("Choose the supplier, or enter the delivery as fully paid.");

    const no = await nextNo(client, "delivery");
    const delivery = await client.query<{ id: number }>(
      `INSERT INTO deliveries (no, key, supplier_id, invoice_no, total_dh, note, day, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [no, key, supplierId, optText(input.invoiceNo, 80), total, optText(input.note, 500), day, ctx.now, ctx.accountId],
    );
    const id = delivery.rows[0].id;
    const waiting = new Set<number>();
    for (const l of parsed) {
      const packCost = mulDiv(l.costDh, 1, l.qty);
      if (l.v.counted_at === null && (l.shelfBefore !== null || l.looseBefore !== null)) {
        await countLocked(client, ctx, l.v, (l.shelfBefore ?? 0) * l.v.pack_base + (l.looseBefore ?? 0), l.v.last_cost_dh === null ? packCost : null, `Counted when ${no} arrived`);
      }
      // Old units with no cost take this delivery's cost, so the average is never a guess of zero.
      await setLastCost(client, ctx, l.v, packCost);
      const base = l.qty * l.v.pack_base;
      const line = await client.query<{ id: number }>(
        `INSERT INTO delivery_lines (delivery_id, variant_id, qty, base_qty, cost_dh, batch_no) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [id, l.v.id, l.qty, base, l.costDh, l.batch],
      );
      await moveStock(client, ctx, l.v, base, valueIn(l.v, base, l.costDh), "delivery", { deliveryLineId: line.rows[0].id, note: no });
      await fillShortages(client, ctx, l.v);
      waiting.add(l.v.id);
    }
    if (paid > 0) {
      const method = oneOf(input.method, ["cash", "card", "bank"] as const, "how you paid");
      await client.query(
        `INSERT INTO payments (kind, method, amount_dh, supplier_id, reference, day, at, created_by) VALUES ('supplier_payment',$1,$2,$3,$4,$5,$6,$7)`,
        [method, -paid, supplierId, no, shopDay(ctx.now), ctx.now, ctx.accountId],
      );
    }
    await logActivity(client, ctx, "Stock received", no, { total: formatDh(total), items: parsed.length });
    const people = await client.query<{ variant_id: number }>(
      "SELECT DISTINCT variant_id FROM leads WHERE kind = 'reserve' AND status = 'new' AND variant_id = ANY($1::int[])",
      [[...waiting]],
    );
    return { id, no, again: false, waiting: people.rows.map((r) => r.variant_id) };
  });
}

/** Damaged goods, or goods the shop used itself: they leave the shelf at their cost. */
export async function writeOff(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const id = int(input.variantId, "the item", 1);
  const reason = oneOf(input.reason, ["damaged", "own_use"] as const, "a reason");
  const note = text(input.note, "what happened", 300);
  return tx(async (client) => {
    const v = (await lockVariants(client, [id])).get(id)!;
    if (await savedBefore(client, key, input)) return { onHand: v.on_hand, label: formatStock(v, v.on_hand), costDh: null };
    const base = countedBase(v, input);
    if (base <= 0) throw new AppError("Enter how many.");
    if (v.counted_at === null) throw new AppError(`Count ${itemName(v)} first, then record the damage.`, "not_counted");
    if (base > v.on_hand) throw new AppError(`Only ${formatStock(v, v.on_hand)} on the shelf.`, "not_enough");
    const { costDh, valueDh } = costOut(v, base);
    await moveStock(client, ctx, v, -base, valueDh, reason, { note });
    await logActivity(client, ctx, reason === "damaged" ? "Damaged stock" : "Used in the shop", itemName(v), { quantity: formatStock(v, base), note });
    return { onHand: v.on_hand, label: formatStock(v, v.on_hand), costDh: can(ctx, "costs") ? costDh : null };
  });
}

/**
 * Enters the cost of an item that never had one, and of what was sold before
 * it was known. Goods on the shelf that already have a cost keep it.
 */
export async function setCost(ctx: Ctx, raw: unknown) {
  need(ctx, "costs");
  const input = asObject(raw);
  const id = int(input.variantId, "the item", 1);
  const cost = int(input.packCostDh, "the cost");
  const fillSales = bool(input.fillSales);
  return tx(async (client) => {
    const v = (await lockVariants(client, [id])).get(id)!;
    const valued = v.cost_known && v.on_hand > 0;
    if (!valued) await setLastCost(client, ctx, v, cost);
    let filled = 0;
    if (fillSales) {
      // Sales made before any cost was known: filled in once, then as final as the rest.
      const { rows } = await client.query<{ id: number }>(
        `SELECT l.id FROM sale_lines l WHERE l.variant_id = $1 AND l.kind = 'product' AND l.cost_dh IS NULL
           AND NOT EXISTS (SELECT 1 FROM shortages s WHERE s.sale_line_id = l.id AND s.status = 'open') ORDER BY l.id`,
        [v.id],
      );
      for (const l of rows) await setLineCost(client, l.id, mulDiv(cost, await shippedBase(client, l.id), v.pack_base));
      filled = rows.length + (await fillJobCosts(client, v, cost));
    }
    if (valued && filled === 0) throw new AppError("This item already has a cost. It changes when you receive a delivery.", "has_cost");
    await logActivity(client, ctx, "Cost entered", itemName(v), { cost: formatDh(cost), salesFilled: filled });
    return { filled };
  });
}

/** When the website shows "Out of stock" or low stock starts to be reported, per item. */
export async function setLowLevel(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const id = int(input.variantId, "the item", 1);
  const level = optInt(input.lowLevel, "the low-stock level", 0, 100_000);
  return tx(async (client) => {
    const { rowCount } = await client.query("UPDATE variants SET low_level = $2 WHERE id = $1", [id, level]);
    if (!rowCount) throw new AppError("That item was not found.", "unknown_item");
    return { ok: true };
  });
}

const REASON_WORDS: Record<string, string> = {
  first_count: "First count",
  count: "Stock count",
  delivery: "Received",
  sale: "Sold",
  return: "Returned",
  damaged: "Damaged",
  own_use: "Used in the shop",
  film_used: "Used on a PPF job",
  film_back: "Put back from a PPF job",
  cost_set: "Cost entered",
};

export type StockHistoryRow = {
  id: number;
  at: string;
  what: string;
  change: string;
  after: string;
  who: string;
  note: string | null;
  ref: string | null;
  valueDh: number | null;
};

/** Every record of one item, newest first: who, when, why. */
export async function itemHistory(ctx: Ctx, variantId: number, before: number | null = null): Promise<StockHistoryRow[]> {
  need(ctx, "stock.view");
  const { rows } = await db.query<{
    id: number; at: Date; reason: string; qty: number; value_dh: number; after_qty: number; note: string | null;
    who: string; unit: "piece" | "film"; pack_base: number; sale_no: string | null; return_no: string | null; delivery_no: string | null; job_no: string | null;
  }>(
    `SELECT m.id, m.at, m.reason, m.qty, m.value_dh, m.after_qty, m.note, a.display_name AS who, v.unit, v.pack_base,
            s.no AS sale_no, r.no AS return_no, d.no AS delivery_no, j.no AS job_no
     FROM stock_moves m
     JOIN variants v ON v.id = m.variant_id
     JOIN accounts a ON a.id = m.created_by
     LEFT JOIN sale_lines sl ON sl.id = m.sale_line_id LEFT JOIN sales s ON s.id = sl.sale_id
     LEFT JOIN return_lines rl ON rl.id = m.return_line_id LEFT JOIN returns r ON r.id = rl.return_id
     LEFT JOIN delivery_lines dl ON dl.id = m.delivery_line_id LEFT JOIN deliveries d ON d.id = dl.delivery_id
     LEFT JOIN jobs j ON j.id = m.job_id
     WHERE m.variant_id = $1 AND ($2::bigint IS NULL OR m.id < $2)
     ORDER BY m.id DESC LIMIT 100`,
    [variantId, before],
  );
  const costs = can(ctx, "costs");
  return rows.map((r) => ({
    id: r.id,
    at: r.at.toISOString(),
    what: REASON_WORDS[r.reason] ?? r.reason,
    change: r.qty === 0 ? "0" : (r.qty > 0 ? "+" : "") + formatStock(r, r.qty),
    after: formatStock(r, r.after_qty),
    who: r.who,
    note: r.note,
    ref: r.sale_no ?? r.return_no ?? r.delivery_no ?? r.job_no,
    valueDh: costs ? r.value_dh : null,
  }));
}
