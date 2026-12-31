/**
 * Returns, cancellations and exchanges. The sale itself never changes: a
 * return is its own record that points at it, gives back exactly what was
 * paid for those units (discount included), and puts the goods back on the
 * shelf at the cost they left with, or writes them off when damaged.
 */

import { logActivity, need, nextNo, saveKey, shopDay, type Ctx } from "../context";
import { tx, type Db } from "../db";
import { AppError, asObject, bool, int, list, oneOf, optText, text, type Input } from "../input";
import { formatDh, mulDiv } from "../money";
import { savedBefore } from "../once";
import { lockBalance, unpaidOf } from "./customers";
import { cameBack, costPart, lockVariants, moveStock, setLineCost, shippedBase, valueIn, type LockedVariant } from "./ledger";
import { makeSaleIn, type Method } from "./sales";
import { fillShortages } from "./shortages";

type Line = {
  id: number; kind: string; variant_id: number | null; name_en: string; qty: number; base_qty: number; net_dh: number; tax_dh: number; cost_dh: number | null;
  back_qty: number; back_base: number; back_net: number; back_tax: number; short_open: number;
};

/** What the first `k` of `n` units are worth: earlier returns are subtracted, so the last unit takes the remainder. */
function share(total: number, k: number, n: number, already: number): number {
  return (k === n ? total : mulDiv(total, k, n)) - already;
}

/** What the units of a line coming back now cost, from the units that really left the shelf. Null: nobody has entered the cost yet. */
async function costBack(client: Db, line: Line, backBase: number, v: LockedVariant): Promise<number | null> {
  const shipped = await shippedBase(client, line.id);
  if (line.cost_dh === null) {
    const open = await client.query("SELECT 1 FROM shortages WHERE sale_line_id = $1 AND status = 'open' LIMIT 1", [line.id]);
    if (open.rows[0]) return backBase === 0 ? 0 : null;
    // The missing units were refunded, not handed over: the line cost is that of the units that left.
    const left = await client.query<{ cost: number }>("SELECT coalesce(-sum(value_dh),0)::bigint AS cost FROM stock_moves WHERE sale_line_id = $1 AND reason = 'sale'", [line.id]);
    const cost = left.rows[0].cost;
    if (line.short_open === 0 || !(shipped === 0 || cost > 0 || (v.cost_known && v.last_cost_dh === 0))) return backBase === 0 ? 0 : null;
    await setLineCost(client, line.id, cost);
    line.cost_dh = cost;
  }
  const before = await cameBack(client, line.id);
  return costPart(line.cost_dh - before.reduce((a, r) => a + (r.cost_dh ?? 0), 0), backBase, shipped - before.reduce((a, r) => a + r.base, 0));
}

export async function takeBack(ctx: Ctx, raw: unknown) {
  need(ctx, "returns");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const kind = oneOf(input.kind, ["return", "cancel", "exchange"] as const, "return or cancel");
  const reason = text(input.reason, "the reason", 300);
  return tx((client) => takeBackIn(client, ctx, input, key, kind, reason));
}

async function takeBackIn(client: Db, ctx: Ctx, input: Input, key: string, kind: "return" | "cancel" | "exchange", reason: string) {
  const saleId = int(input.saleId, "the sale", 1);
  // One return at a time per sale, so the same unit is never refunded twice.
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`return:${saleId}`]);
  // As in makeSale: the cash they hand over may differ on a second tap, it is not what was exchanged.
  const content = kind === "exchange" ? { ...input, newSale: { ...asObject(input.newSale), cashGivenDh: null, foundItems: null } } : input;
  const seen = { rows: (await savedBefore(client, key, content)) ? (await client.query<{ id: number; no: string; total_dh: number }>("SELECT id, no, total_dh FROM returns WHERE key = $1", [key])).rows : [] };
  if (seen.rows[0]) {
    const next = await client.query<{ id: number; no: string }>("SELECT id, no FROM sales WHERE exchange_return_id = $1", [seen.rows[0].id]);
    return { id: seen.rows[0].id, no: seen.rows[0].no, totalDh: seen.rows[0].total_dh, sale: next.rows[0] ?? null, again: true };
  }
  const { rows: sales } = await client.query<{ id: number; no: string; customer_id: number | null; delivery_dh: number; delivery_tax_dh: number; job_id: number | null; online_order_id: string | null }>(
    "SELECT id, no, customer_id, delivery_dh, delivery_tax_dh, job_id, online_order_id FROM sales WHERE id = $1",
    [saleId],
  );
  const sale = sales[0];
  if (!sale) throw new AppError("That sale was not found.");
  // The items are locked before the sale is read: a delivery saved at this moment may be handing over a missing unit of it.
  const sold = await client.query<{ id: number }>("SELECT DISTINCT variant_id AS id FROM sale_lines WHERE sale_id = $1 AND variant_id IS NOT NULL", [saleId]);
  const items = await lockVariants(client, [
    ...sold.rows.map((r) => r.id),
    ...(kind === "exchange" ? list(asObject(input.newSale).lines, "items", 200).map(asObject).flatMap((l) => (typeof l.variantId === "number" ? [l.variantId] : [])) : []),
  ]);
  const { rows: lines } = await client.query<Line>(
    `SELECT l.id, l.kind, l.variant_id, l.name_en, l.qty, l.base_qty, l.net_dh, l.tax_dh, l.cost_dh,
       coalesce((SELECT sum(qty) FROM return_lines r WHERE r.sale_line_id = l.id),0)::int AS back_qty,
       coalesce((SELECT sum(base_qty) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS back_base,
       coalesce((SELECT sum(net_dh) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS back_net,
       coalesce((SELECT sum(tax_dh) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS back_tax,
       coalesce((SELECT sum(base_qty) FROM shortages h WHERE h.sale_line_id = l.id AND h.status = 'open'),0)::bigint AS short_open
     FROM sale_lines l WHERE l.sale_id = $1 ORDER BY l.position`,
    [saleId],
  );
  const byId = new Map(lines.map((l) => [l.id, l]));
  const wanted =
    kind === "cancel"
      ? lines.filter((l) => l.back_qty < l.qty).map((l) => ({ line: l, qty: l.qty - l.back_qty, condition: l.variant_id === null ? ("none" as const) : ("good" as const) }))
      : list(input.lines, "items", 200).map(asObject).map((r) => {
          const line = byId.get(int(r.saleLineId, "the item", 1));
          if (!line) throw new AppError("That item is not on this sale.");
          const qty = int(r.qty, `the quantity of ${line.name_en}`, 1);
          if (qty > line.qty - line.back_qty) throw new AppError(`Only ${line.qty - line.back_qty} of ${line.name_en} can still be returned.`, "too_many");
          return { line, qty, condition: line.variant_id === null ? ("none" as const) : oneOf(r.condition, ["good", "damaged"] as const, `the condition of ${line.name_en}`) };
        });
  if (new Set(wanted.map((w) => w.line.id)).size !== wanted.length) throw new AppError("The same item is listed twice.");

  const deliveryBack = await client.query<{ n: number }>("SELECT coalesce(sum(delivery_dh),0)::bigint AS n FROM returns WHERE sale_id = $1", [saleId]);
  const refundDelivery = (kind === "cancel" || bool(input.refundDelivery)) && deliveryBack.rows[0].n === 0 && sale.delivery_dh > 0;
  const deliveryDh = refundDelivery ? sale.delivery_dh : 0;
  const deliveryTax = refundDelivery ? sale.delivery_tax_dh : 0;
  // The delivery fee alone can still be given back after the goods.
  if (wanted.length === 0 && !refundDelivery) throw new AppError(kind === "cancel" ? "Everything on this sale was already returned." : "Choose what is coming back.");

  const parts = wanted.map(({ line, qty, condition }) => {
    const k = line.back_qty + qty;
    return {
      line, qty, condition,
      base: line.kind === "product" ? (line.base_qty / line.qty) * qty : 0,
      net: share(line.net_dh, k, line.qty, line.back_net),
      tax: share(line.tax_dh, k, line.qty, line.back_tax),
    };
  });
  const netDh = parts.reduce((a, p) => a + p.net, 0);
  const taxDh = parts.reduce((a, p) => a + p.tax, 0) + deliveryTax;
  const totalDh = netDh + taxDh + deliveryDh;

  const no = await nextNo(client, "return");
  const { rows: ret } = await client.query<{ id: number }>(
    `INSERT INTO returns (no, key, sale_id, kind, reason, net_dh, tax_dh, delivery_dh, total_dh, day, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [no, key, saleId, kind, reason, netDh, taxDh, deliveryDh, totalDh, shopDay(ctx.now), ctx.now, ctx.accountId],
  );
  const returnId = ret[0].id;
  for (const p of parts) {
    // Units that were never handed over (paid online after the last one was gone) have nothing to put back.
    const neverLeft = Math.min(p.line.short_open, p.base);
    const back = p.base - neverLeft;
    if (neverLeft > 0) {
      const { rows: open } = await client.query<{ id: number; base_qty: number }>("SELECT id, base_qty FROM shortages WHERE sale_line_id = $1 AND status = 'open' ORDER BY id FOR UPDATE", [p.line.id]);
      let left = neverLeft;
      for (const h of open) {
        await client.query("UPDATE shortages SET status = 'returned', closed_at = $2, closed_by = $3 WHERE id = $1", [h.id, ctx.now, ctx.accountId]);
        if (h.base_qty > left) {
          await client.query("INSERT INTO shortages (sale_line_id, variant_id, base_qty, at) VALUES ($1,$2,$3,$4)", [p.line.id, p.line.variant_id, h.base_qty - left, ctx.now]);
          break;
        }
        left -= h.base_qty;
        if (left <= 0) break;
      }
    }
    // A service or PPF job was really done: its cost stays spent.
    const cost = p.line.kind === "product" ? await costBack(client, p.line, back, items.get(p.line.variant_id!)!) : null;
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO return_lines (return_id, sale_line_id, qty, base_qty, net_dh, tax_dh, cost_dh, condition) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
      [returnId, p.line.id, p.qty, p.base, p.net, p.tax, cost, p.condition],
    );
    if (back <= 0) continue;
    const v = items.get(p.line.variant_id!)!;
    const value = valueIn(v, back, cost);
    await moveStock(client, ctx, v, back, value, "return", { returnLineId: rows[0].id, note: no });
    if (p.condition === "damaged") {
      await moveStock(client, ctx, v, -back, -value, "damaged", { returnLineId: rows[0].id, note: `${no}: came back damaged` });
    } else {
      await fillShortages(client, ctx, v);
    }
  }

  let nextSale: { id: number; no: string } | null = null;
  let creditDh = 0;
  if (kind === "exchange") {
    // What came back pays for the new items first; only the difference is money. makeSaleIn checks this total again.
    creditDh = Math.min(int(asObject(input.newSale).expectedTotalDh, "the new total"), totalDh);
  }
  const refundDue = totalDh - creditDh;
  const refunds = refundDue > 0 ? list(input.refunds, "refunds", 6).map(asObject).map((r) => ({ method: oneOf(r.method, ["cash", "card", "bank", "sadad", "account"] as const, "how you refund") as Method, amountDh: int(r.amountDh, "the refund", 1), reference: optText(r.reference, 80) })) : [];
  const given = refunds.reduce((a, r) => a + r.amountDh, 0);
  if (given !== refundDue) throw new AppError(`The refund is ${formatDh(refundDue)}, not ${formatDh(given)}.`, "refund_total", { totalDh: refundDue });
  if (sale.customer_id !== null) {
    // What went on account for these goods and is still owed goes first, only the rest is money. Otherwise the shop pays out what it never received.
    const debtFirst = Math.min(refundDue, await unpaidOf(client, saleId, (await lockBalance(client, sale.customer_id)).owes_dh));
    if (refunds.reduce((a, r) => a + (r.method === "account" ? r.amountDh : 0), 0) < debtFirst) {
      throw new AppError(`They still owe ${formatDh(debtFirst)} on account, so that much of the refund comes off it first.`, "owes_first", { unpaidDh: debtFirst });
    }
  }
  if (creditDh > 0) refunds.push({ method: "exchange", amountDh: creditDh, reference: null });
  for (const r of refunds) {
    if (r.method === "account" && sale.customer_id === null) throw new AppError("This sale has no customer, so there is no account to refund to.", "needs_customer");
    await client.query(
      `INSERT INTO payments (kind, method, amount_dh, return_id, customer_id, reference, note, day, at, created_by) VALUES ('refund',$1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [r.method, -r.amountDh, returnId, sale.customer_id, r.reference, no, shopDay(ctx.now), ctx.now, ctx.accountId],
    );
  }
  if (kind === "exchange") {
    const made = await makeSaleIn(client, ctx, { ...asObject(input.newSale), customer: asObject(input.newSale).customer ?? (sale.customer_id === null ? null : { id: sale.customer_id }) }, `${key}:new`, { returnId, creditDh });
    nextSale = { id: made.id, no: made.no };
  }
  if (kind === "cancel" && sale.job_id !== null) {
    await client.query("UPDATE jobs SET status = 'cancelled', cancel_reason = $2, updated_at = $3 WHERE id = $1", [sale.job_id, reason, ctx.now]);
  }
  // Goods that came back are no longer covered, and a website order given back in full has nothing left to prepare.
  const gone = new Set(lines.filter((l) => l.back_qty + (parts.find((p) => p.line.id === l.id)?.qty ?? 0) >= l.qty).map((l) => l.id));
  const all = gone.size === lines.length;
  const ended = await client.query<{ no: string }>(
    `UPDATE warranties SET void_at = $3, void_by = $4, void_reason = $5 WHERE sale_id = $1 AND void_at IS NULL AND (sale_line_id = ANY($2::int[]) OR (sale_line_id IS NULL AND $6)) RETURNING no`,
    [saleId, [...gone], ctx.now, ctx.accountId, `${no}: ${reason}`, all],
  );
  if (all && sale.online_order_id !== null) {
    await client.query("UPDATE order_notes SET status = 'closed', updated_at = $2, updated_by = $3 WHERE order_id = $1", [sale.online_order_id, ctx.now, ctx.accountId]);
  }
  await logActivity(client, ctx, kind === "cancel" ? "Sale cancelled" : kind === "exchange" ? "Exchange" : "Return", no, { sale: sale.no, refund: formatDh(totalDh), reason, items: parts.map((p) => `${p.qty} × ${p.line.name_en}`), ...(ended.rows.length ? { warrantiesEnded: ended.rows.map((w) => w.no) } : {}) });
  return { id: returnId, no, totalDh, sale: nextSale, again: false };
}
