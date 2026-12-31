/**
 * Selling. Every sale, whichever channel it came from, is written by
 * recordSale: one transaction that locks the items, prices the sale, takes
 * the stock at its cost and saves how it was paid. If any part fails nothing
 * is saved; if the same screen sends it twice it is saved once.
 */

import { DELIVERY, DISCOUNT_TIERS } from "@/lib/pricing";
import { can, logActivity, need, nextNo, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { foldArabic, foldSql } from "../fold";
import { AppError, asObject, int, list, oneOf, optDate, optInt, optText, text, type Input } from "../input";
import { allocate, formatDh, latinDigits, mulDiv, saleTotals, siteDiscount, type Totals } from "../money";
import { savedBefore, saveState } from "../once";
import { lockBalance, OWES, resolveCustomer, unpaidOf } from "./customers";
import { costOut, formatStock, itemName, lockVariants, moveStock, setLineCost, type LockedVariant } from "./ledger";
import { countLocked } from "./stock";
import { getSetting } from "./settings";

export const CHANNELS = ["walkin", "whatsapp", "wholesale"] as const;
export type Channel = (typeof CHANNELS)[number] | "online" | "ppf";
export const METHODS = ["cash", "card", "bank", "sadad", "account"] as const;
export type Method = (typeof METHODS)[number] | "exchange";

export type SaleLineSpec = {
  kind: "product" | "service" | "ppf";
  variant?: LockedVariant;
  nameEn: string;
  nameAr: string;
  sizeEn?: string;
  sizeAr?: string;
  qty: number;
  unitDh: number;
  /** For services and PPF jobs, whose cost is not stock. Products take theirs from the shelf. */
  costDh?: number | null;
};

export type SaleSpec = {
  key: string;
  channel: Channel;
  customerId: number | null;
  lines: SaleLineSpec[];
  discountDh: number;
  discountLabel: string | null;
  /** Discount lands on these lines only (the website's offer is for goods); all lines when absent. */
  discountGoodsOnly?: boolean;
  deliveryDh: number;
  taxRateBp: number;
  payments: { method: Method; amountDh: number; reference?: string | null }[];
  cashGivenDh?: number | null;
  note?: string | null;
  onlineOrderId?: string;
  leadId?: number | null;
  jobId?: number;
  quoteId?: number | null;
  exchangeReturnId?: number;
  /** An order from before the admin existed: its goods left long ago, so no stock is taken. */
  imported?: boolean;
  /** A paid website order: keep it even when the stock is gone, and record what is short. */
  allowShort?: boolean;
};

export async function recordSale(client: Db, ctx: Ctx, spec: SaleSpec): Promise<{ id: number; no: string; short: string[] }> {
  if (spec.lines.length === 0) throw new AppError("Add at least one item.");
  const lineDh = spec.lines.map((l) => l.unitDh * l.qty);
  const t = saleTotals(lineDh, spec.discountDh, spec.deliveryDh, spec.taxRateBp);
  if (spec.discountDh > t.subtotalDh) throw new AppError("The discount is more than the sale.");
  const weights = spec.lines.map((l, i) => (spec.discountGoodsOnly && l.kind !== "product" ? 0 : lineDh[i]));
  if (spec.discountDh > weights.reduce((a, b) => a + b, 0)) throw new AppError("The discount is more than the goods.");
  const discounts = spec.discountDh > 0 ? allocate(spec.discountDh, weights) : lineDh.map(() => 0);
  const taxes = allocate(t.taxDh - t.deliveryTaxDh, lineDh.map((d, i) => d - discounts[i]));

  const paid = spec.payments.reduce((a, p) => a + p.amountDh, 0);
  if (paid !== t.totalDh) {
    throw new AppError(`The payment is ${formatDh(paid)} but the sale is ${formatDh(t.totalDh)}.`, "not_settled", { totalDh: t.totalDh });
  }

  // Money on account: only up to what this customer was allowed to owe, or already paid in advance.
  const onAccount = spec.payments.filter((p) => p.method === "account").reduce((a, p) => a + p.amountDh, 0);
  if (onAccount > 0) {
    if (spec.customerId === null) throw new AppError("Add the customer first to put this on their account.", "needs_customer");
    const c = await lockBalance(client, spec.customerId);
    const limit = c.credit_on ? c.credit_limit_dh : 0;
    if (c.owes_dh + onAccount > limit) {
      const room = Math.max(limit - c.owes_dh, 0);
      throw new AppError(
        !c.credit_on && c.owes_dh >= 0
          ? `${c.name || c.mobile} cannot pay later yet. Open their customer page, tap Change under Details, and switch on “Can buy now and pay later”.`
          : `${c.name || c.mobile} can put at most ${formatDh(room)} more on account.`,
        "over_limit",
        { roomDh: room },
      );
    }
  }

  const day = shopDay(ctx.now);
  const no = await nextNo(client, "sale");
  const sale = await client.query<{ id: number }>(
    `INSERT INTO sales (no, key, channel, customer_id, subtotal_dh, discount_dh, discount_label, delivery_dh, tax_rate_bp, tax_dh, delivery_tax_dh, total_dh,
       cash_given_dh, note, online_order_id, lead_id, job_id, quote_id, exchange_return_id, imported, day, at, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23) RETURNING id`,
    [
      no, spec.key, spec.channel, spec.customerId, t.subtotalDh, t.discountDh, spec.discountDh > 0 ? spec.discountLabel : null, t.deliveryDh, spec.taxRateBp, t.taxDh, t.deliveryTaxDh, t.totalDh,
      spec.cashGivenDh ?? null, spec.note ?? null, spec.onlineOrderId ?? null, spec.leadId ?? null, spec.jobId ?? null, spec.quoteId ?? null, spec.exchangeReturnId ?? null, spec.imported ?? false, day, ctx.now, ctx.accountId,
    ],
  );
  const saleId = sale.rows[0].id;

  const short: string[] = [];
  for (const [i, l] of spec.lines.entries()) {
    const base = l.variant ? l.qty * l.variant.pack_base : 0;
    let costDh: number | null = l.kind === "product" ? null : (l.costDh ?? null);
    let take = base;
    let valueDh = 0;
    let missing = 0;
    if (l.variant && spec.imported) take = 0;
    else if (l.variant) {
      const v = l.variant;
      if (v.counted_at !== null && v.on_hand < base) {
        if (!spec.allowShort) throw notEnough(v);
        take = Math.floor(Math.max(v.on_hand, 0) / v.pack_base) * v.pack_base; // whole packs only
        missing = base - take;
        short.push(itemName(v));
      }
      if (take > 0) {
        const out = costOut(v, take);
        valueDh = out.valueDh;
        costDh = missing > 0 ? null : out.costDh;
      }
    }
    const line = await client.query<{ id: number }>(
      `INSERT INTO sale_lines (sale_id, position, kind, variant_id, name_en, name_ar, size_en, size_ar, qty, base_qty, unit_dh, line_dh, discount_dh, net_dh, tax_dh, cost_dh)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
      [saleId, i, l.kind, l.variant?.id ?? null, l.nameEn, l.nameAr, l.sizeEn ?? "", l.sizeAr ?? "", l.qty, base, l.unitDh, lineDh[i], discounts[i], lineDh[i] - discounts[i], taxes[i], costDh],
    );
    if (l.variant && take > 0) await moveStock(client, ctx, l.variant, -take, valueDh, "sale", { saleLineId: line.rows[0].id, note: no });
    if (l.variant && missing > 0) {
      await client.query("INSERT INTO shortages (sale_line_id, variant_id, base_qty, at) VALUES ($1,$2,$3,$4)", [line.rows[0].id, l.variant.id, missing, ctx.now]);
    }
  }
  for (const p of spec.payments) {
    if (p.amountDh === 0) continue;
    await client.query(
      `INSERT INTO payments (kind, method, amount_dh, sale_id, customer_id, online_order_id, reference, day, at, created_by) VALUES ('sale',$1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [p.method, p.amountDh, saleId, spec.customerId, spec.onlineOrderId ?? null, p.reference ?? null, day, ctx.now, ctx.accountId],
    );
  }
  await logActivity(client, ctx, "Sale", no, { total: formatDh(t.totalDh), channel: spec.channel, ...(short.length ? { short } : {}) });
  return { id: saleId, no, short };
}

function notEnough(v: LockedVariant): AppError {
  return new AppError(
    v.on_hand <= 0 ? `${itemName(v)} is out of stock.` : `Only ${formatStock(v, v.on_hand)} of ${itemName(v)} left.`,
    "not_enough",
    { variantId: v.id, onHand: v.on_hand, packBase: v.pack_base, name: itemName(v) },
  );
}

// ── the Sell screen ──────────────────────────────────────────────────────

type ReadSale = Pick<SaleSpec, "channel" | "lines" | "discountDh" | "discountLabel" | "discountGoodsOnly" | "deliveryDh" | "taxRateBp" | "note"> & { totals: Totals };

/** Reads what the Sell screen sent and prices it on the server. `items` must already be locked (or read, for a quote). */
async function readSale(client: Db, ctx: Ctx, input: Input, items: Map<number, LockedVariant>): Promise<ReadSale> {
  const channel = oneOf(input.channel, CHANNELS, "walk-in, WhatsApp or wholesale");
  const mayPrice = can(ctx, "prices");
  const lines = list(input.lines, "items", 200).map(asObject).map((l): SaleLineSpec => {
    if (l.variantId !== undefined && l.variantId !== null) {
      const v = items.get(int(l.variantId, "the item", 1))!;
      const qty = int(l.qty, `the quantity of ${itemName(v)}`, 1, 10_000);
      const unitDh = optInt(l.unitDh, `the price of ${itemName(v)}`) ?? v.price_dh;
      if (unitDh === null) throw new AppError(`Enter a price for ${itemName(v)}.`, "needs_price", { variantId: v.id });
      if (!mayPrice && unitDh !== v.price_dh) throw new AppError("This account cannot change prices.", "not_allowed");
      if (v.archived) throw new AppError(`${itemName(v)} is no longer sold.`);
      return { kind: "product", variant: v, nameEn: v.name_en, nameAr: v.name_ar, sizeEn: v.size_en, sizeAr: v.size_ar, qty, unitDh };
    }
    const name = text(l.name, "what you are selling", 160);
    if (!mayPrice) throw new AppError("This account cannot sell items that are not in the list.", "not_allowed");
    return {
      kind: "service", nameEn: name, nameAr: name, qty: int(l.qty, `the quantity of ${name}`, 1, 10_000), unitDh: int(l.unitDh, `the price of ${name}`),
      costDh: optInt(l.costDh, `the cost of ${name}`),
    };
  });
  const lineDh = lines.map((l) => l.unitDh * l.qty);
  const goodsDh = lines.reduce((a, l, i) => a + (l.kind === "product" ? lineDh[i] : 0), 0);
  const subtotal = lineDh.reduce((a, b) => a + b, 0);

  const d = input.discount === undefined || input.discount === null ? { type: "none" } : asObject(input.discount);
  const type = oneOf(d.type, ["none", "website", "percent", "amount"] as const, "the discount");
  let discountDh = 0;
  let discountLabel: string | null = null;
  if (type === "website") {
    const offer = siteDiscount(goodsDh, DISCOUNT_TIERS);
    if (offer) {
      discountDh = offer.amountDh;
      discountLabel = `Website offer ${offer.percent}%`;
    }
  } else if (type === "percent") {
    // Hundredths of a percent, so 12.5% is 1250.
    const bp = int(d.value, "the discount", 0, 10_000);
    discountDh = mulDiv(subtotal, bp, 10_000);
    discountLabel = `${bp / 100}% off`;
  } else if (type === "amount") {
    discountDh = int(d.value, "the discount");
    discountLabel = "Discount";
  }
  if (discountDh > 0 && type !== "website" && !mayPrice) throw new AppError("This account cannot give a discount.", "not_allowed");

  const taxRateBp = await getSetting(client, "taxRateBp");
  const deliveryDh = optInt(input.deliveryDh, "the delivery fee") ?? 0;
  return {
    channel, lines, discountDh, discountLabel, discountGoodsOnly: type === "website", deliveryDh, taxRateBp, note: optText(input.note, 500),
    totals: saleTotals(lineDh, discountDh, deliveryDh, taxRateBp),
  };
}

/** The website's delivery fee for goods worth `goodsDh`: free from QAR 200, else QAR 25. */
export function websiteDeliveryFee(goodsDh: number): number {
  return goodsDh >= DELIVERY.freeThresholdQar * 100 ? 0 : DELIVERY.feeQar * 100;
}

function variantIds(input: Input): number[] {
  return list(input.lines, "items", 200).map(asObject).filter((l) => l.variantId !== undefined && l.variantId !== null).map((l) => int(l.variantId, "the item", 1));
}

export type SaleResult = { id: number; no: string; totalDh: number; changeDh: number; again?: boolean };

export async function makeSale(ctx: Ctx, raw: unknown): Promise<SaleResult & { changed: boolean }> {
  need(ctx, "sell");
  const input = asObject(raw);
  const key = saveKey(input.key);
  return tx(async (client) => {
    // Cash handed over and stock corrected on the way are not what was sold: they may differ on a second tap.
    const state = await saveState(client, key, { ...input, cashGivenDh: null, foundItems: null });
    return { ...(await makeSaleIn(client, ctx, input, key)), changed: state === "changed" };
  });
}

/** In an open transaction, so an exchange can take goods back and sell the new ones together. */
export async function makeSaleIn(client: Db, ctx: Ctx, input: Input, key: string, exchange?: { returnId: number; creditDh: number }): Promise<SaleResult> {
  await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`sale:${key}`]);
  const seen = await client.query<{ id: number; no: string; total_dh: number; cash_given_dh: number | null }>("SELECT id, no, total_dh, cash_given_dh FROM sales WHERE key = $1", [key]);
  if (seen.rows[0]) {
    const s = seen.rows[0];
    return { id: s.id, no: s.no, totalDh: s.total_dh, changeDh: 0, again: true };
  }
  const items = await lockVariants(client, variantIds(input));

  // "I have it in my hand": the screen said out of stock, so the count is corrected first, on record.
  for (const id of list(input.foundItems ?? [], "items", 200).map((x) => int(x, "the item", 1))) {
    need(ctx, "stock.change");
    const v = items.get(id);
    if (!v || v.counted_at === null) continue;
    const wanted = list(input.lines, "items", 200).map(asObject).filter((l) => l.variantId === id).reduce((a, l) => a + int(l.qty, "the quantity", 1), 0) * v.pack_base;
    if (v.on_hand >= wanted) continue;
    // Counting hands stock to the oldest paid order first. We never count more than is in the owner's hand, so say who is waiting.
    const waiting = await client.query<{ no: string; base_qty: number }>(
      "SELECT s.no, h.base_qty FROM shortages h JOIN sale_lines l ON l.id = h.sale_line_id JOIN sales s ON s.id = l.sale_id WHERE h.variant_id = $1 AND h.status = 'open' ORDER BY h.id LIMIT 1",
      [v.id],
    );
    const first = waiting.rows[0];
    if (first && first.base_qty <= wanted) throw new AppError(`This one is kept for paid order ${first.no}. Count your stock first if you have more.`, "kept_for_order");
    await countLocked(client, ctx, v, wanted, null, "Found while selling");
  }

  const sale = await readSale(client, ctx, input, items);
  const expected = optInt(input.expectedTotalDh, "the total");
  if (expected !== null && expected !== sale.totals.totalDh) {
    throw new AppError(`The total is now ${formatDh(sale.totals.totalDh)}. Please check it and press Take payment again.`, "total_changed", { totalDh: sale.totals.totalDh });
  }
  const customerId = await resolveCustomer(client, ctx, input.customer);
  const payments = list(input.payments, "payments", 10).map(asObject).map((p) => ({
    method: oneOf(p.method, METHODS, "how they paid") as Method,
    amountDh: int(p.amountDh, "the payment", 1),
    reference: optText(p.reference, 80),
  }));
  if (exchange && exchange.creditDh > 0) payments.push({ method: "exchange", amountDh: exchange.creditDh, reference: null });
  const cash = payments.filter((p) => p.method === "cash").reduce((a, p) => a + p.amountDh, 0);
  const given = optInt(input.cashGivenDh, "the cash given");
  if (given !== null && given < cash) throw new AppError(`They gave ${formatDh(given)} but ${formatDh(cash)} is due in cash.`);

  const leadId = optInt(input.leadId, "the enquiry", 1);
  const quoteId = optInt(input.quoteId, "the quote", 1);
  if (leadId !== null) {
    const { rows } = await client.query<{ sale_id: number | null }>("SELECT sale_id FROM leads WHERE id = $1 FOR UPDATE", [leadId]);
    if (rows[0]?.sale_id) throw new AppError("This order was already turned into a sale.", "already_sold", { saleId: rows[0].sale_id });
  }
  if (quoteId !== null) {
    const { rows } = await client.query<{ sale_id: number | null }>("SELECT sale_id FROM quotes WHERE id = $1 FOR UPDATE", [quoteId]);
    if (rows[0]?.sale_id) throw new AppError("This quote was already turned into a sale.", "already_sold", { saleId: rows[0].sale_id });
  }
  const { totals, ...rest } = sale;
  const saved = await recordSale(client, ctx, {
    ...rest, key, customerId, payments, cashGivenDh: given, leadId, quoteId, exchangeReturnId: exchange?.returnId,
  });
  if (leadId !== null) await client.query("UPDATE leads SET status = 'sold', sale_id = $2, updated_at = $3 WHERE id = $1", [leadId, saved.id, ctx.now]);
  if (quoteId !== null) await client.query("UPDATE quotes SET status = 'sold', sale_id = $2 WHERE id = $1", [quoteId, saved.id]);
  return { id: saved.id, no: saved.no, totalDh: totals.totalDh, changeDh: given === null ? 0 : given - cash };
}

/** Prices a basket without saving anything, for the screen's running total and for quotes. */
export async function priceSale(ctx: Ctx, raw: unknown) {
  need(ctx, "sell");
  const input = asObject(raw);
  return tx(async (client) => {
    const items = await lockVariants(client, variantIds(input));
    const { totals, discountLabel } = await readSale(client, ctx, input, items);
    return { ...totals, discountLabel };
  });
}

/** "Something not in the list" sold without a cost: it can be filled in once, later. */
export async function setSaleLineCost(ctx: Ctx, raw: unknown) {
  need(ctx, "costs");
  const input = asObject(raw);
  const lineId = int(input.lineId, "the item", 1);
  const cost = int(input.costDh, "the cost");
  return tx(async (client) => {
    const { rows } = await client.query<{ kind: string; cost_dh: number | null; name_en: string; no: string }>(
      "SELECT l.kind, l.cost_dh, l.name_en, s.no FROM sale_lines l JOIN sales s ON s.id = l.sale_id WHERE l.id = $1 FOR UPDATE OF l",
      [lineId],
    );
    const line = rows[0];
    if (!line) throw new AppError("That item was not found.");
    if (line.kind !== "service") throw new AppError("A cost can only be typed here for something that was not in the list.");
    if (line.cost_dh !== null) throw new AppError("This line already has a cost. It cannot be changed.", "has_cost");
    await setLineCost(client, lineId, cost);
    await logActivity(client, ctx, "Cost entered", line.no, { item: line.name_en, cost: formatDh(cost) });
    return { ok: true };
  });
}

// ── quotes ───────────────────────────────────────────────────────────────

export async function saveQuote(ctx: Ctx, raw: unknown) {
  need(ctx, "sell");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const until = optDate(input.validUntil, "the last day");
  return tx(async (client) => {
    if (await savedBefore(client, key, input)) return (await client.query<{ id: number; no: string }>("SELECT id, no FROM quotes WHERE key = $1", [key])).rows[0];
    const items = await lockVariants(client, variantIds(input));
    const sale = await readSale(client, ctx, input, items);
    if (sale.lines.length === 0) throw new AppError("Add at least one item.");
    const customerId = await resolveCustomer(client, ctx, input.customer);
    const no = await nextNo(client, "quote");
    const content = {
      lines: sale.lines.map((l) => ({ variantId: l.variant?.id ?? null, nameEn: l.nameEn, nameAr: l.nameAr, sizeEn: l.sizeEn ?? "", sizeAr: l.sizeAr ?? "", qty: l.qty, unitDh: l.unitDh })),
      discount: input.discount ?? { type: "none" },
      discountLabel: sale.discountLabel,
      totals: sale.totals,
      note: sale.note,
    };
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO quotes (no, key, channel, customer_id, content, total_dh, valid_until, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id`,
      [no, key, sale.channel, customerId, JSON.stringify(content), sale.totals.totalDh, until, ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "Quote", no, { total: formatDh(sale.totals.totalDh) });
    return { id: rows[0].id, no };
  });
}

export async function closeQuote(ctx: Ctx, raw: unknown) {
  need(ctx, "sell");
  const id = int(asObject(raw).id, "the quote", 1);
  await db.query("UPDATE quotes SET status = 'closed' WHERE id = $1 AND status = 'open'", [id]);
  return { ok: true };
}

export type QuoteContent = {
  lines: { variantId: number | null; nameEn: string; nameAr: string; sizeEn: string; sizeAr: string; qty: number; unitDh: number }[];
  discount: { type: string; value?: number };
  discountLabel: string | null;
  totals: Totals;
  note: string | null;
};

export async function getQuote(ctx: Ctx, id: number) {
  need(ctx, "sell");
  const { rows } = await db.query<{
    id: number; no: string; channel: string; status: string; total_dh: number; valid_until: string | null; at: Date; content: QuoteContent; sale_id: number | null;
    customer_id: number | null; customer_name: string | null; customer_mobile: string | null; customer_language: "en" | "ar" | null;
  }>(
    `SELECT q.id, q.no, q.channel, q.status, q.total_dh, q.valid_until, q.at, q.content, q.sale_id, q.customer_id, c.name AS customer_name, c.mobile AS customer_mobile, c.language AS customer_language
     FROM quotes q LEFT JOIN customers c ON c.id = q.customer_id WHERE q.id = $1`,
    [id],
  );
  return rows[0] ? { ...rows[0], at: rows[0].at.toISOString() } : null;
}

export async function listQuotes(ctx: Ctx) {
  need(ctx, "sell");
  const { rows } = await db.query<{ id: number; no: string; status: string; total_dh: number; valid_until: string | null; at: Date; customer: string | null }>(
    `SELECT q.id, q.no, q.status, q.total_dh, q.valid_until, q.at, coalesce(nullif(c.name,''), c.mobile) AS customer
     FROM quotes q LEFT JOIN customers c ON c.id = q.customer_id ORDER BY (q.status = 'open') DESC, q.id DESC LIMIT 200`,
  );
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}

/** What the shop sells most lately, so the Sell screen opens with it on top. */
export async function oftenSold(ctx: Ctx): Promise<number[]> {
  need(ctx, "sell");
  const { rows } = await db.query<{ id: number }>(
    "SELECT l.variant_id AS id FROM sale_lines l JOIN sales s ON s.id = l.sale_id WHERE l.variant_id IS NOT NULL AND NOT s.imported AND s.at > $1 GROUP BY 1 ORDER BY count(*) DESC, 1 LIMIT 12",
    [new Date(ctx.now.getTime() - 90 * 86_400_000)],
  );
  return rows.map((r) => r.id);
}

// ── reading sales ────────────────────────────────────────────────────────

export async function listSales(ctx: Ctx, filter: { q?: string; day?: string | null; before?: number | null } = {}) {
  need(ctx, "sell");
  const q = foldArabic(latinDigits(filter.q ?? "").trim().slice(0, 80));
  const digits = q.replace(/\D/g, "");
  const { rows } = await db.query<{ id: number; no: string; channel: Channel; total_dh: number; at: Date; customer: string | null; items: string; returned_dh: number; cancelled: boolean; methods: string | null }>(
    `SELECT s.id, s.no, s.channel, s.total_dh, s.at, coalesce(nullif(c.name,''), c.mobile) AS customer,
       (SELECT string_agg(l.qty || ' × ' || l.name_en, ', ' ORDER BY l.position) FROM sale_lines l WHERE l.sale_id = s.id) AS items,
       (SELECT coalesce(sum(r.total_dh),0)::bigint FROM returns r WHERE r.sale_id = s.id) AS returned_dh,
       EXISTS (SELECT 1 FROM returns r WHERE r.sale_id = s.id AND r.kind = 'cancel') AS cancelled,
       (SELECT string_agg(DISTINCT p.method, ', ') FROM payments p WHERE p.sale_id = s.id AND p.kind = 'sale') AS methods
     FROM sales s LEFT JOIN customers c ON c.id = s.customer_id
     WHERE ($1 = '' OR s.no ILIKE $2 OR ${foldSql("c.name")} ILIKE $2 OR ($3 <> '' AND (c.mobile LIKE $4 OR s.no LIKE $4)) OR s.online_order_id ILIKE $2
         OR ($3 <> '' AND s.customer_id IS NULL AND EXISTS (SELECT 1 FROM warranties w JOIN customers h ON h.id = w.customer_id WHERE w.sale_id = s.id AND w.void_at IS NULL AND h.mobile LIKE $4)))
       AND ($5::date IS NULL OR s.day = $5) AND ($6::int IS NULL OR s.id < $6)
     ORDER BY s.id DESC LIMIT 60`,
    [q, `%${q.replace(/[%_\\]/g, "\\$&")}%`, digits.length >= 3 ? digits : "", `%${digits}%`, filter.day ?? null, filter.before ?? null],
  );
  return rows.map((r) => ({ ...r, at: r.at.toISOString() }));
}

export type SaleLineView = {
  id: number; kind: "product" | "service" | "ppf"; variant_id: number | null; name_en: string; name_ar: string; size_en: string; size_ar: string;
  qty: number; unit_dh: number; line_dh: number; discount_dh: number; net_dh: number; tax_dh: number; cost_dh: number | null; returned_qty: number; returned_net_dh: number; returned_tax_dh: number; returned_cost_dh: number | null; short_open: number; category: string | null;
};

export async function getSale(ctx: Ctx, id: number) {
  need(ctx, "sell");
  const { rows } = await db.query<{
    id: number; no: string; channel: Channel; customer_id: number | null; subtotal_dh: number; discount_dh: number; discount_label: string | null; delivery_dh: number; delivery_tax_dh: number;
    tax_rate_bp: number; tax_dh: number; total_dh: number; cash_given_dh: number | null; note: string | null; online_order_id: string | null; job_id: number | null; at: Date; day: string; who: string;
    customer_name: string | null; customer_mobile: string | null; customer_language: "en" | "ar" | null; exchange_no: string | null; exchange_sale_id: number | null;
  }>(
    `SELECT s.*, a.display_name AS who, c.name AS customer_name, c.mobile AS customer_mobile, c.language AS customer_language, er.no AS exchange_no, er.sale_id AS exchange_sale_id
     FROM sales s JOIN accounts a ON a.id = s.created_by LEFT JOIN customers c ON c.id = s.customer_id LEFT JOIN returns er ON er.id = s.exchange_return_id WHERE s.id = $1`,
    [id],
  );
  const s = rows[0];
  if (!s) return null;
  const [lines, payments, returns, warranties] = await Promise.all([
    db.query<SaleLineView>(
      `SELECT l.id, l.kind, l.variant_id, l.name_en, l.name_ar, l.size_en, l.size_ar, l.qty, l.unit_dh, l.line_dh, l.discount_dh, l.net_dh, l.tax_dh, l.cost_dh, p.category,
         coalesce((SELECT sum(qty) FROM return_lines r WHERE r.sale_line_id = l.id),0)::int AS returned_qty,
         coalesce((SELECT sum(net_dh) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS returned_net_dh,
         coalesce((SELECT sum(tax_dh) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS returned_tax_dh,
         coalesce((SELECT sum(cost_dh) FROM return_lines r WHERE r.sale_line_id = l.id),0)::bigint AS returned_cost_dh,
         coalesce((SELECT sum(base_qty) FROM shortages h WHERE h.sale_line_id = l.id AND h.status = 'open'),0)::bigint AS short_open
       FROM sale_lines l LEFT JOIN variants v ON v.id = l.variant_id LEFT JOIN products p ON p.id = v.product_id WHERE l.sale_id = $1 ORDER BY l.position`,
      [id],
    ),
    db.query<{ method: Method; amount_dh: number; reference: string | null }>("SELECT method, amount_dh, reference FROM payments WHERE sale_id = $1 AND kind = 'sale' ORDER BY id", [id]),
    db.query<{ id: number; no: string; kind: string; reason: string; total_dh: number; delivery_dh: number; at: Date; new_sale_id: number | null; refunds: { method: Method; amount_dh: number }[] }>(
      `SELECT r.id, r.no, r.kind, r.reason, r.total_dh, r.delivery_dh, r.at, (SELECT n.id FROM sales n WHERE n.exchange_return_id = r.id) AS new_sale_id,
         (SELECT coalesce(jsonb_agg(jsonb_build_object('method', p.method, 'amount_dh', -p.amount_dh) ORDER BY p.id),'[]') FROM payments p WHERE p.return_id = r.id) AS refunds
       FROM returns r WHERE r.sale_id = $1 ORDER BY r.id`,
      [id],
    ),
    db.query<{ id: number; no: string; product: string; ends_on: string }>("SELECT id, no, product, ends_on FROM warranties WHERE sale_id = $1 AND void_at IS NULL ORDER BY id", [id]),
  ]);
  const owes = s.customer_id === null ? 0 : (await db.query<{ n: number }>(`SELECT ${OWES} AS n FROM customers c WHERE c.id = $1`, [s.customer_id])).rows[0].n;
  const costs = can(ctx, "costs");
  const costMissing = lines.rows.some((l) => l.cost_dh === null && l.returned_qty < l.qty);
  return {
    ...s,
    at: s.at.toISOString(),
    lines: lines.rows.map((l) => ({ ...l, cost_dh: costs ? l.cost_dh : null, returned_cost_dh: costs ? l.returned_cost_dh : null })),
    payments: payments.rows,
    returns: returns.rows.map((r) => ({ ...r, at: r.at.toISOString() })),
    warranties: warranties.rows,
    /** Put on account and still owed: a refund comes off this before any money goes back. */
    unpaidDh: await unpaidOf(db, id, owes),
    /** What stays after returns, the delivery fee included, as the Money page counts it. */
    profitDh: costs && !costMissing ? lines.rows.reduce((a, l) => a + l.net_dh - l.returned_net_dh - ((l.cost_dh ?? 0) - l.returned_cost_dh!), 0) + s.delivery_dh - returns.rows.reduce((a, r) => a + r.delivery_dh, 0) : null,
    costMissing: costs && costMissing,
  };
}
export type SaleView = NonNullable<Awaited<ReturnType<typeof getSale>>>;
