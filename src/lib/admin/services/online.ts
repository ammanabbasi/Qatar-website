/**
 * Website orders and PPF bookings, brought into the shop's own records.
 *
 * The website keeps writing its order table exactly as before; nothing here
 * changes an order or the payment flow. This reads that table and saves, once
 * per order: a paid cart order as a sale, a PPF booking as a job, and money
 * paid for a booking on the customer's account.
 *
 * It runs right after a payment, again with the 15-minute order sweep, and
 * when the owner opens Today or Orders. Each run only picks up what is
 * missing, so a failure is made good by the next one.
 */

import type { Order } from "@/lib/payments/orders";
import { logActivity, nextNo, shopDay, websiteCtx, type Ctx } from "../context";
import { db, ordersTable, tx, type Db } from "../db";
import { mobile } from "../input";
import { formatDh, qarToDh } from "../money";
import { lockBalance, upsertCar, upsertCustomer } from "./customers";
import { recordOldJob } from "./jobs";
import { lockVariants } from "./ledger";
import { recordSale, type SaleLineSpec } from "./sales";
import { websiteNeedsRefresh } from "../publish";
import { getPrivate, setPrivate } from "./settings";

const PPF_REPEAT_DAYS = 7;
/** A booking from before the admin whose day is this long ago is over: it comes in as history, not as work to do. */
const PPF_OVER_DAYS = 30;

async function tableExists(client: Db): Promise<boolean> {
  const { rows } = await client.query<{ t: string | null }>("SELECT to_regclass($1)::text AS t", [ordersTable()]);
  return rows[0].t !== null;
}

/** Ids of orders not yet in the shop's records, oldest first. */
async function missing(client: Db): Promise<string[]> {
  if (!(await tableExists(client))) return [];
  const { rows } = await client.query<{ id: string }>(
    `SELECT o.id FROM ${ordersTable()} o
     WHERE (o.data->>'status' = 'paid' AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.online_order_id = o.id))
        OR (o.data->>'kind' = 'ppf' AND NOT EXISTS (SELECT 1 FROM jobs j WHERE j.online_order_id = o.id)
            AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.online_order_id = o.id)
            AND NOT EXISTS (SELECT 1 FROM order_notes n WHERE n.order_id = o.id AND n.status = 'closed'))
     ORDER BY o.created_at LIMIT 500`,
  );
  return rows.map((r) => r.id);
}

/** Brings in whatever is missing. One bad order never stops the rest. */
export async function syncWebsiteOrders(): Promise<{ saved: number; failed: string[]; websiteChanged: boolean }> {
  // Orders placed before the admin existed are history: no stock is taken for them.
  const startedAt = await tx(async (client) => {
    const known = await getPrivate<string>(client, "ordersFrom");
    if (known) return known;
    const now = new Date().toISOString();
    await setPrivate(client, "ordersFrom", now);
    return now;
  });
  const failed: string[] = [];
  let saved = 0;
  let websiteChanged = false;
  for (const id of await missing(db)) {
    try {
      const done = await saveWebsiteOrder(id, startedAt);
      if (done.saved) saved++;
      websiteChanged ||= done.websiteChanged;
    } catch (err) {
      failed.push(id);
      console.error(`[admin] website order ${id} not saved yet: ${err instanceof Error ? err.message : err}`);
    }
  }
  // The last unit sold online: the website says so, whoever ran this.
  if (websiteChanged) websiteNeedsRefresh();
  return { saved, failed, websiteChanged };
}

async function saveWebsiteOrder(id: string, startedAt: string): Promise<{ saved: boolean; websiteChanged: boolean }> {
  return tx(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`online:${id}`]);
    const { rows } = await client.query<{ data: Order }>(`SELECT data FROM ${ordersTable()} WHERE id = $1`, [id]);
    const order = rows[0]?.data;
    if (!order) return { saved: false, websiteChanged: false };
    const at = new Date(order.status === "paid" && order.payment ? order.payment.paidAt : order.createdAt);
    const ctx = await websiteCtx(client, at);
    const customerId = await orderCustomer(client, ctx, order);
    const past = at.toISOString() < startedAt;
    const saved = order.kind === "ppf" ? await saveBooking(client, ctx, order, customerId, past ? startedAt : null) : await saveCartOrder(client, ctx, order, customerId, past);
    return { saved, websiteChanged: ctx.websiteChanged };
  });
}

async function orderCustomer(client: Db, ctx: Ctx, order: Order): Promise<number | null> {
  let number: string;
  try {
    number = mobile(order.customer.mobile);
  } catch {
    return null; // the order keeps the number as typed
  }
  return upsertCustomer(client, ctx, {
    mobile: number, name: order.customer.name, email: order.customer.email, language: order.locale, source: "website", at: new Date(order.createdAt),
  });
}

async function alreadyPaid(client: Db, id: string): Promise<boolean> {
  const { rows } = await client.query("SELECT 1 FROM payments WHERE online_order_id = $1 LIMIT 1", [id]);
  return Boolean(rows[0]);
}

async function saveCartOrder(client: Db, ctx: Ctx, order: Order, customerId: number | null, past: boolean): Promise<boolean> {
  if (order.status !== "paid" || !order.shop || (await alreadyPaid(client, order.id))) return false;
  const shop = order.shop;

  // The same basket paid twice by the same person: the goods leave once, the extra money is theirs.
  if (customerId !== null) {
    const twin = await client.query<{ no: string }>(
      "SELECT no FROM sales WHERE customer_id = $1 AND online_order_id LIKE $2 AND online_order_id <> $3 LIMIT 1",
      [customerId, `${order.ref}-%`, order.id],
    );
    if (twin.rows[0]) {
      await advance(client, ctx, order, customerId, null, `Paid twice: same order as ${twin.rows[0].no}`);
      await note(client, order.id, `Paid twice, see ${twin.rows[0].no}. The extra payment is on the customer's account until you refund it.`, "new", customerId);
      return true;
    }
  }

  // The owner already sold this basket from its WhatsApp message: the goods left then, so only the money is new.
  const lead = customerId === null ? null : (await client.query<{ no: string }>(
    "SELECT s.no FROM leads l JOIN sales s ON s.id = l.sale_id WHERE l.kind = 'cart' AND l.ref = $1 AND l.customer_id = $2 AND NOT EXISTS (SELECT 1 FROM returns r WHERE r.sale_id = s.id) LIMIT 1", [order.ref, customerId])).rows[0];
  if (customerId !== null && lead) {
    await advance(client, ctx, order, customerId, null, `Paid online for ${lead.no}`);
    const extra = (await lockBalance(client, customerId)).owes_dh < 0;
    await note(client, order.id, extra ? `Paid twice, see ${lead.no}. The extra payment is on the customer's account until you refund it.` : `Paid online for ${lead.no}. It came off what they owe.`, extra ? "new" : "closed", customerId);
    return true;
  }

  const slugs = shop.lines.map((l) => l.slug);
  const { rows: found } = await client.query<{ id: number; slug: string }>("SELECT id, slug FROM variants WHERE slug = ANY($1)", [slugs]);
  const items = await lockVariants(client, found.map((f) => f.id));
  const bySlug = new Map(found.map((f) => [f.slug, items.get(f.id)!]));
  const lines = shop.lines.map((l): SaleLineSpec => {
    const variant = bySlug.get(l.slug);
    return {
      kind: variant ? "product" : "service", variant, nameEn: l.name.en, nameAr: l.name.ar, sizeEn: l.size?.en, sizeAr: l.size?.ar, qty: l.qty, unitDh: qarToDh(l.unitQar),
    };
  });
  const sale = await recordSale(client, ctx, {
    key: `online:${order.id}`, channel: "online", customerId, lines,
    discountDh: shop.discount ? qarToDh(shop.discount.amountQar) : 0,
    discountLabel: shop.discount ? `Website offer ${shop.discount.percent}%` : null,
    deliveryDh: qarToDh(shop.deliveryFeeQar),
    taxRateBp: 0, // the website's prices are what the customer paid
    payments: [{ method: "sadad", amountDh: qarToDh(order.totalQar), reference: order.payment?.transactionNumber ?? null }],
    note: [customerId === null ? order.customer.mobile : "", order.notes].filter(Boolean).join(" · ") || null,
    onlineOrderId: order.id, allowShort: true, imported: past,
  });
  await client.query("INSERT INTO order_notes (order_id, status, customer_id) VALUES ($1,$2,$3) ON CONFLICT (order_id) DO UPDATE SET customer_id = excluded.customer_id, status = excluded.status", [
    order.id, past ? "done" : "new", customerId,
  ]);
  // The same basket sent on WhatsApp as well is no longer waiting to be sold.
  if (customerId !== null) {
    await client.query("UPDATE leads SET status = 'sold', sale_id = $3, updated_at = $4 WHERE kind = 'cart' AND ref = $1 AND customer_id = $2 AND status IN ('new','messaged')", [order.ref, customerId, sale.id, ctx.now]);
  }
  if (sale.short.length) await logActivity(client, ctx, "Paid order is short of stock", sale.no, { items: sale.short });
  return true;
}

async function saveBooking(client: Db, ctx: Ctx, order: Order, customerId: number | null, startedAt: string | null): Promise<boolean> {
  const p = order.ppf;
  if (!p) return false;
  if (customerId === null) {
    // A job needs someone to call. Nothing is lost: the booking stays in the order list as it is.
    await note(client, order.id, "The mobile number on this booking could not be read.", "closed");
    return false;
  }
  const own = await client.query<{ id: number }>("SELECT id FROM jobs WHERE online_order_id = $1", [order.id]);
  let jobId = own.rows[0]?.id ?? null;
  if (jobId === null) {
    // Sending the form again makes a new reference: same person, car and work in the same week is one job. Anything different is its own.
    const twin = await client.query<{ id: number; no: string }>(
      `SELECT id, no FROM jobs WHERE customer_id = $1 AND status IN ('booked','in_progress') AND online_order_id IS NOT NULL
         AND package->>'body' = $2 AND package->>'coverage' = $3 AND package->>'film' = $4 AND package->'parts' = $7::jsonb
         AND lower(regexp_replace(car_text, '\\s+', '', 'g')) = lower(regexp_replace($8, '\\s+', '', 'g')) AND abs(extract(epoch FROM at - $5::timestamptz)) < $6 ORDER BY id LIMIT 1`,
      [customerId, p.body, p.coverage, p.film, order.createdAt, PPF_REPEAT_DAYS * 86_400, JSON.stringify(p.parts.map((x) => x.en)), p.car],
    );
    if (twin.rows[0]) {
      jobId = twin.rows[0].id;
      await note(client, order.id, `Same booking as ${twin.rows[0].no}, sent again.`, "closed");
    }
  }
  if (jobId === null) {
    const car = p.car.trim();
    const carId = car ? (await upsertCar(client, ctx, customerId, splitCar(car))).id : null;
    const no = await nextNo(client, "job");
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO jobs (no, key, online_order_id, customer_id, car_id, car_text, title, package, price_dh, preferred, note, language, at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14) RETURNING id`,
      [
        no, `online:${order.id}`, order.id, customerId, carId, car, `${p.coverageLabel.en} · ${p.filmLabel.en}`,
        JSON.stringify({ body: p.body, bodyLabel: p.bodyLabel.en, coverage: p.coverage, film: p.film, parts: p.parts.map((x) => x.en), estimate: p.isEstimate, existingFilm: p.existingFilm }),
        // Paid online: the price is what was charged, the online discount already off.
        p.priceQar === null ? null : order.pay === "online" && order.status === "paid" ? qarToDh(order.totalQar) : qarToDh(p.priceQar),
        p.preferredDate || null, order.notes || null, order.locale, new Date(order.createdAt), ctx.accountId,
      ],
    );
    jobId = rows[0].id;
    const day = /^\d{4}-\d{2}-\d{2}$/.test(p.preferredDate) ? p.preferredDate : order.createdAt;
    if (startedAt !== null && order.status !== "review" && Date.parse(day) < Date.parse(startedAt) - PPF_OVER_DAYS * 86_400_000) {
      if (order.status === "paid") {
        await recordOldJob(client, ctx, { id: jobId, customer_id: customerId, title: `${p.coverageLabel.en} · ${p.filmLabel.en}` }, {
          method: "sadad", amountDh: qarToDh(order.totalQar), reference: order.payment?.transactionNumber ?? null, onlineOrderId: order.id,
        });
      } else {
        await client.query("UPDATE jobs SET status = 'cancelled', cancel_reason = $2 WHERE id = $1", [jobId, "Booked before this admin existed and not paid online. Make a new job if it is still to be done."]);
      }
      return true;
    }
    await logActivity(client, ctx, "PPF booking from the website", no, { ref: order.ref });
  }
  if (order.status === "paid" && !(await alreadyPaid(client, order.id))) {
    const paid = await client.query<{ no: string }>("SELECT j.no FROM payments p JOIN jobs j ON j.id = p.job_id WHERE p.job_id = $1 AND p.online_order_id IS NOT NULL LIMIT 1", [jobId]);
    if (paid.rows[0]) await note(client, order.id, `Paid twice, see ${paid.rows[0].no}. The extra payment is on the customer's account until you refund it.`, "new", customerId);
    await advance(client, ctx, order, customerId, jobId, `PPF booking ${order.ref} paid online`);
    // The price is what was charged, also when it was the second try of the same booking that went through.
    await client.query("UPDATE jobs SET price_dh = $2 WHERE id = $1 AND status IN ('booked','in_progress')", [jobId, qarToDh(order.totalQar)]);
  }
  return true;
}

/** Money already received that is not a sale yet: it sits on the customer's account. */
async function advance(client: Db, ctx: Ctx, order: Order, customerId: number, jobId: number | null, why: string): Promise<void> {
  await client.query(
    `INSERT INTO payments (kind, method, amount_dh, customer_id, job_id, online_order_id, reference, note, key, day, at, created_by)
     VALUES ('account_payment','sadad',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [qarToDh(order.totalQar), customerId, jobId, order.id, order.payment?.transactionNumber ?? null, why, `online:${order.id}`, shopDay(ctx.now), ctx.now, ctx.accountId],
  );
  await logActivity(client, ctx, "Paid online", order.ref, { amount: formatDh(qarToDh(order.totalQar)), why });
}

async function note(client: Db, orderId: string, text: string, status: "new" | "closed" = "new", customerId: number | null = null): Promise<void> {
  await client.query(
    "INSERT INTO order_notes (order_id, status, note, customer_id) VALUES ($1,$2,$3,$4) ON CONFLICT (order_id) DO UPDATE SET note = excluded.note, status = excluded.status, customer_id = coalesce(excluded.customer_id, order_notes.customer_id), updated_at = now()",
    [orderId, status, text, customerId],
  );
}

/** "Toyota Land Cruiser 2023" → make, model, year. What cannot be told apart stays in the model. */
export function splitCar(typed: string): { make: string | null; model: string | null; year: number | null } {
  const year = /\b(19[5-9]\d|20\d\d)\b/.exec(typed)?.[1] ?? null;
  const words = typed.replace(year ?? "", " ").replace(/[,/|·]+/g, " ").trim().split(/\s+/).filter(Boolean);
  return { make: words[0]?.slice(0, 60) ?? null, model: words.slice(1).join(" ").slice(0, 60) || null, year: year ? Number(year) : null };
}
