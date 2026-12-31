/** One record per mobile number, with everything that ever happened under it. */

import { can, logActivity, need, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { foldArabic, foldSql } from "../fold";
import { AppError, asObject, bool, date, int, mobile, oneOf, optInt, optText, text, type Input } from "../input";
import { formatDh, latinDigits } from "../money";
import { savedBefore } from "../once";
import { warrantyState } from "../warranty-state";

/** What a customer owes: put on account, less what they paid back. Below zero = the shop holds money for them. */
export const OWES = `(coalesce((SELECT sum(CASE WHEN p.method = 'account' THEN p.amount_dh WHEN p.kind = 'account_payment' THEN -p.amount_dh ELSE 0 END)
  FROM payments p WHERE p.customer_id = c.id),0))::bigint`;

/**
 * Whose each sale is. A sale saved without a customer belongs to whoever holds
 * its warranty: sales are never edited, so this is worked out when read.
 */
export const SALE_OWNERS = `(SELECT id AS sale_id, customer_id FROM sales WHERE customer_id IS NOT NULL
  UNION SELECT s.id, w.customer_id FROM warranties w JOIN sales s ON s.id = w.sale_id WHERE s.customer_id IS NULL AND w.void_at IS NULL)`;

/** Finds the customer by mobile or creates one. A name is only filled in when we had none. */
export async function upsertCustomer(
  client: Db,
  ctx: Ctx,
  person: { mobile: string; name?: string | null; email?: string | null; language?: "en" | "ar"; source?: string; at?: Date },
): Promise<number> {
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO customers (mobile, name, email, language, source, created_at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT (mobile) DO UPDATE SET
       name = CASE WHEN customers.name = '' THEN excluded.name ELSE customers.name END,
       email = coalesce(customers.email, excluded.email)
     RETURNING id`,
    [person.mobile, person.name?.trim().slice(0, 120) ?? "", person.email || null, person.language ?? "en", person.source ?? "shop", person.at ?? ctx.now, ctx.accountId],
  );
  return rows[0].id;
}

/** From a sale screen: an existing id, or a mobile (with an optional name). Null = no customer. */
export async function resolveCustomer(client: Db, ctx: Ctx, value: unknown): Promise<number | null> {
  if (value === null || value === undefined) return null;
  const input = asObject(value);
  const id = optInt(input.id, "the customer", 1);
  if (id !== null) {
    const { rows } = await client.query<{ id: number }>("SELECT id FROM customers WHERE id = $1", [id]);
    if (!rows[0]) throw new AppError("That customer was not found.");
    return id;
  }
  return upsertCustomer(client, ctx, { mobile: mobile(input.mobile), name: optText(input.name, 120) });
}

/** Locks the customer and returns what they owe right now. */
export async function lockBalance(client: Db, customerId: number) {
  const { rows } = await client.query<{ id: number; name: string; mobile: string; credit_on: boolean; credit_limit_dh: number }>(
    "SELECT id, name, mobile, credit_on, credit_limit_dh FROM customers WHERE id = $1 FOR UPDATE",
    [customerId],
  );
  if (!rows[0]) throw new AppError("That customer was not found.");
  const owes = await client.query<{ owes_dh: number }>(`SELECT ${OWES} AS owes_dh FROM customers c WHERE c.id = $1`, [customerId]);
  return { ...rows[0], owes_dh: owes.rows[0].owes_dh };
}

/**
 * What of this sale was never paid: put on account and still owed. A refund comes off this first.
 * Goods taken in exchange carry the debt of the sale they were exchanged from.
 */
export async function unpaidOf(client: Db, saleId: number, owesDh: number): Promise<number> {
  const { rows } = await client.query<{ n: number }>(
    `WITH RECURSIVE chain(id) AS (SELECT $1::int UNION SELECT r.sale_id FROM chain c JOIN sales s ON s.id = c.id JOIN returns r ON r.id = s.exchange_return_id)
     SELECT coalesce(sum(p.amount_dh),0)::bigint AS n FROM payments p LEFT JOIN returns r ON r.id = p.return_id
     WHERE p.method = 'account' AND (p.sale_id IN (SELECT id FROM chain) OR r.sale_id IN (SELECT id FROM chain))`,
    [saleId],
  );
  return Math.max(0, Math.min(rows[0].n, owesDh));
}

export type CustomerRow = {
  id: number;
  mobile: string;
  name: string;
  company: string | null;
  wholesale: boolean;
  credit_on: boolean;
  credit_limit_dh: number;
  owes_dh: number;
  language: "en" | "ar";
  plates: string | null;
  last_day: string | null;
};

const ROW = `SELECT c.id, c.mobile, c.name, c.company, c.wholesale, c.credit_on, c.credit_limit_dh, c.language, ${OWES} AS owes_dh,
  (SELECT string_agg(plate, ', ') FROM cars WHERE customer_id = c.id AND plate IS NOT NULL) AS plates,
  (SELECT max(s.day) FROM sales s JOIN ${SALE_OWNERS} o ON o.sale_id = s.id WHERE o.customer_id = c.id) AS last_day
  FROM customers c`;

/** Search by any part of the mobile, name, company or plate; empty shows the latest customers. */
export async function searchCustomers(ctx: Ctx, q: string, filter: "all" | "owes" | "wholesale" = "all", limit = 50): Promise<CustomerRow[]> {
  need(ctx, "customers");
  const words = foldArabic(latinDigits(q).trim().slice(0, 80));
  const plate = words.replace(/[\s-]/g, "");
  const digits = words.replace(/\D/g, "");
  const { rows } = await db.query<CustomerRow>(
    `SELECT * FROM (${ROW}) c
     WHERE ($1 = '' OR ${foldSql("c.name")} ILIKE $2 OR ${foldSql("c.company")} ILIKE $2 OR ($3 <> '' AND c.mobile LIKE $4)
            OR EXISTS (SELECT 1 FROM cars k WHERE k.customer_id = c.id AND $7 <> '' AND replace(replace(k.plate,' ',''),'-','') ILIKE $8))
       AND ($5 <> 'owes' OR c.owes_dh > 0) AND ($5 <> 'wholesale' OR c.wholesale)
     ORDER BY CASE WHEN $5 = 'owes' THEN c.owes_dh END DESC NULLS LAST, c.last_day DESC NULLS LAST, c.id DESC LIMIT $6`,
    [words, `%${words.replace(/[%_\\]/g, "\\$&")}%`, digits.length >= 3 ? digits : "", `%${digits}%`, filter, limit, plate, `%${plate.replace(/[%_\\]/g, "\\$&")}%`],
  );
  return rows;
}

export async function saveCustomer(ctx: Ctx, raw: unknown) {
  need(ctx, "customers");
  const input = asObject(raw);
  const id = optInt(input.id, "the customer", 1);
  const number = mobile(input.mobile);
  const creditOn = bool(input.creditOn);
  const limit = optInt(input.creditLimitDh, "the credit limit") ?? 0;
  if (creditOn && limit <= 0) throw new AppError("Enter how much this customer may owe at most.");
  return tx(async (client) => {
    const clash = await client.query<{ id: number; name: string }>("SELECT id, name FROM customers WHERE mobile = $1 AND id IS DISTINCT FROM $2", [number, id]);
    if (clash.rows[0]) throw new AppError(`That number already belongs to ${clash.rows[0].name || "another customer"}.`, "exists", { id: clash.rows[0].id });
    const values = [
      number, optText(input.name, 120) ?? "", optText(input.email, 120), optText(input.company, 120), bool(input.wholesale),
      input.language === "ar" ? "ar" : "en", optText(input.note, 1000),
    ];
    const { rows } =
      id === null
        ? await client.query<{ id: number }>(
            "INSERT INTO customers (mobile, name, email, company, wholesale, language, note, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id",
            [...values, ctx.accountId],
          )
        : await client.query<{ id: number }>(
            "UPDATE customers SET mobile=$1, name=$2, email=$3, company=$4, wholesale=$5, language=$6, note=$7 WHERE id=$8 RETURNING id",
            [...values, id],
          );
    if (!rows[0]) throw new AppError("That customer was not found.");
    // Credit is money lent: only the owner switches it on.
    if (can(ctx, "money")) {
      await client.query("UPDATE customers SET credit_on = $2, credit_limit_dh = $3 WHERE id = $1", [rows[0].id, creditOn, creditOn ? limit : 0]);
    }
    await logActivity(client, ctx, id === null ? "Customer added" : "Customer changed", number, creditOn ? { credit: formatDh(limit) } : {});
    return { id: rows[0].id };
  });
}

export async function saveCar(ctx: Ctx, raw: unknown) {
  need(ctx, "customers");
  const input = asObject(raw);
  return tx((client) => upsertCar(client, ctx, int(input.customerId, "the customer", 1), input, true));
}

/**
 * A car is the same car when its plate matches, else when make, model and year do.
 * `added`: typed in by hand as a car to add, so without a plate it never takes over one that has a plate.
 */
export async function upsertCar(client: Db, ctx: Ctx, customerId: number, input: Input, added = false): Promise<{ id: number }> {
  const id = optInt(input.id ?? input.carId, "the car", 1);
  const plate = optText(input.plate, 20)?.toUpperCase().replace(/\s+/g, " ") ?? null;
  const make = optText(input.make, 60);
  const model = optText(input.model, 60);
  const year = optInt(input.year, "the year", 1950, 2100);
  const colour = optText(input.colour, 40);
  if (id === null && !plate && !make && !model) throw new AppError("Enter the plate, or the make and model.");
  let found = id;
  if (found === null) {
    const { rows } = await client.query<{ id: number }>(
      `SELECT id FROM cars WHERE customer_id = $1 AND (($2::text IS NOT NULL AND plate = $2)
         OR (plate IS NULL OR $2::text IS NULL AND NOT $6) AND lower(coalesce(make,'')) = lower(coalesce($3,'')) AND lower(coalesce(model,'')) = lower(coalesce($4,'')) AND year IS NOT DISTINCT FROM $5)
       ORDER BY plate = $2 DESC NULLS LAST, id LIMIT 1`,
      [customerId, plate, make, model, year, added],
    );
    found = rows[0]?.id ?? null;
  }
  if (found === null) {
    const { rows } = await client.query<{ id: number }>(
      "INSERT INTO cars (customer_id, plate, make, model, year, colour, note, created_at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
      [customerId, plate, make, model, year, colour, optText(input.note, 300), ctx.now, ctx.accountId],
    );
    return { id: rows[0].id };
  }
  const { rowCount } = await client.query(
    `UPDATE cars SET plate = coalesce($3, plate), make = coalesce($4, make), model = coalesce($5, model), year = coalesce($6, year), colour = coalesce($7, colour), note = coalesce($8, note)
     WHERE id = $1 AND customer_id = $2`,
    [found, customerId, plate, make, model, year, colour, optText(input.note, 300)],
  );
  if (!rowCount) throw new AppError("That car belongs to another customer.");
  return { id: found };
}

/** Marketing permission: what the customer answered, when, and where. Never taken from a purchase. */
export async function saveMarketingAnswer(ctx: Ctx, raw: unknown) {
  need(ctx, "customers");
  const input = asObject(raw);
  const id = int(input.customerId, "the customer", 1);
  if (typeof input.allowed !== "boolean") throw new AppError("Choose yes or no.");
  const on = input.day ? date(input.day, "the date") : shopDay(ctx.now);
  if (on > shopDay(ctx.now)) throw new AppError("The date is in the future.");
  const source = text(input.source, "how they told you", 120);
  return tx(async (client) => {
    await client.query("INSERT INTO marketing_answers (customer_id, allowed, answered_on, source, at, created_by) VALUES ($1,$2,$3,$4,$5,$6)", [
      id, input.allowed, on, source, ctx.now, ctx.accountId,
    ]);
    return { ok: true };
  });
}

/** Gives back money a customer paid in advance (a cancelled job, an order paid twice). */
export async function payBackAdvance(ctx: Ctx, raw: unknown) {
  need(ctx, "returns");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const id = int(input.customerId, "the customer", 1);
  const amount = int(input.amountDh, "the amount", 1);
  const method = oneOf(input.method, ["cash", "card", "bank", "sadad"] as const, "how you pay it back");
  const why = text(input.reason, "the reason", 300);
  return tx(async (client) => {
    const c = await lockBalance(client, id);
    if (await savedBefore(client, key, input)) return { owesDh: c.owes_dh };
    if (amount > -c.owes_dh) throw new AppError(`You hold ${formatDh(Math.max(-c.owes_dh, 0))} for this customer, not more.`, "too_much");
    await client.query(
      `INSERT INTO payments (kind, method, amount_dh, customer_id, job_id, note, key, day, at, created_by) VALUES ('account_payment',$1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [method, -amount, id, optInt(input.jobId, "the job", 1), why, key, shopDay(ctx.now), ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "Advance paid back", c.name || c.mobile, { amount: formatDh(amount), method, reason: why });
    return { owesDh: c.owes_dh + amount };
  });
}

/** Money a customer pays towards what they owe, or in advance. */
export async function receiveAccountPayment(ctx: Ctx, raw: unknown) {
  need(ctx, "sell");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const id = int(input.customerId, "the customer", 1);
  const amount = int(input.amountDh, "the amount", 1);
  const method = oneOf(input.method, ["cash", "card", "bank", "sadad"] as const, "how they paid");
  const advance = bool(input.advance);
  return tx(async (client) => {
    const c = await lockBalance(client, id);
    if (await savedBefore(client, key, input)) return { owesDh: c.owes_dh };
    if (!advance && amount > c.owes_dh) throw new AppError(`They owe ${formatDh(Math.max(c.owes_dh, 0))}. To keep the rest for next time, choose "Paid in advance".`, "too_much");
    await client.query(
      `INSERT INTO payments (kind, method, amount_dh, customer_id, job_id, reference, note, key, day, at, created_by) VALUES ('account_payment',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
      [method, amount, id, optInt(input.jobId, "the job", 1), optText(input.reference, 80), optText(input.note, 300), key, shopDay(ctx.now), ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, advance ? "Paid in advance" : "Account payment", c.name || c.mobile, { amount: formatDh(amount), method });
    return { owesDh: c.owes_dh - amount };
  });
}

const TIMELINE = 300;

/** Everything about one customer. */
export async function customerPage(ctx: Ctx, id: number) {
  need(ctx, "customers");
  const { rows } = await db.query<CustomerRow & { email: string | null; note: string | null; created_at: Date; source: string }>(
    `SELECT r.*, c2.email, c2.note, c2.created_at, c2.source FROM (${ROW} WHERE c.id = $1) r JOIN customers c2 ON c2.id = r.id`,
    [id],
  );
  if (!rows[0]) return null;
  const [cars, answers, timeline, warranties, jobs, leads] = await Promise.all([
    db.query<{ id: number; plate: string | null; make: string | null; model: string | null; year: number | null; colour: string | null; note: string | null }>(
      "SELECT id, plate, make, model, year, colour, note FROM cars WHERE customer_id = $1 ORDER BY id DESC", [id]),
    db.query<{ allowed: boolean; answered_on: string; source: string }>(
      "SELECT allowed, answered_on, source FROM marketing_answers WHERE customer_id = $1 ORDER BY answered_on DESC, id DESC", [id]),
    db.query<{ at: Date; what: "sale" | "return" | "payment"; id: number; no: string | null; label: string; amount_dh: number; method: string | null }>(
      `SELECT * FROM (
         SELECT s.at, 'sale' AS what, s.id, s.no, (SELECT string_agg(l.qty || ' × ' || l.name_en || CASE WHEN l.size_en <> '' THEN ' (' || l.size_en || ')' ELSE '' END, ', ' ORDER BY l.position) FROM sale_lines l WHERE l.sale_id = s.id) AS label, s.total_dh AS amount_dh, NULL::text AS method FROM sales s JOIN ${SALE_OWNERS} o ON o.sale_id = s.id WHERE o.customer_id = $1
         UNION ALL
         SELECT r.at, 'return', r.sale_id, r.no, r.reason, -r.total_dh, NULL FROM returns r JOIN ${SALE_OWNERS} o ON o.sale_id = r.sale_id WHERE o.customer_id = $1
         UNION ALL
         SELECT p.at, 'payment', p.id::int, NULL, coalesce(p.reference, p.note, ''), p.amount_dh, p.method FROM payments p WHERE p.customer_id = $1 AND p.kind = 'account_payment'
       ) x ORDER BY at DESC LIMIT ${TIMELINE + 1}`, [id]),
    db.query<{ id: number; no: string; product: string; starts_on: string; ends_on: string; void_at: Date | null }>(
      "SELECT id, no, product, starts_on, ends_on, void_at FROM warranties WHERE customer_id = $1 ORDER BY id DESC", [id]),
    db.query<{ id: number; no: string; title: string; status: string; at: Date }>("SELECT id, no, title, status, at FROM jobs WHERE customer_id = $1 ORDER BY id DESC", [id]),
    db.query<{ id: number; kind: string; ref: string; status: string; at: Date }>("SELECT id, kind, ref, status, at FROM leads WHERE customer_id = $1 ORDER BY id DESC LIMIT 100", [id]),
  ]);
  return {
    customer: { ...rows[0], created_at: rows[0].created_at.toISOString() },
    cars: cars.rows,
    marketing: { latest: answers.rows[0] ?? null, answers: answers.rows },
    timeline: timeline.rows.slice(0, TIMELINE).map((t) => ({ ...t, at: t.at.toISOString() })),
    timelineCut: timeline.rows.length > TIMELINE,
    warranties: warranties.rows.map((w) => ({ id: w.id, no: w.no, product: w.product, ends_on: w.ends_on, state: warrantyState(w, shopDay(ctx.now)) })),
    jobs: jobs.rows.map((j) => ({ ...j, at: j.at.toISOString() })),
    leads: leads.rows.map((l) => ({ ...l, at: l.at.toISOString() })),
  };
}
