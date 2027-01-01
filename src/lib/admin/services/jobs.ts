/**
 * PPF jobs: booked, being fitted, done. Film leaves the shelf when it is
 * recorded on the job; finishing the job makes the sale, with the film used
 * and the fitting partner's fee as its cost, and its warranty.
 */

import { COVERAGES, FILMS, filmName } from "@/data/ppfInstall";
import { can, logActivity, need, nextNo, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, int, list, oneOf, optDate, optInt, optText, text } from "../input";
import { formatDh, mulDiv } from "../money";
import { savedBefore } from "../once";
import { lockBalance, resolveCustomer, upsertCar } from "./customers";
import { costOut, formatStock, itemName, lockVariants, moveStock, valueIn, type LockedVariant } from "./ledger";
import { METHODS, recordSale, type Method } from "./sales";
import { getPrivate, getSetting } from "./settings";
import { resolveSupplier } from "./suppliers";
import { createWarrantyIn } from "./warranties";

type JobSql = {
  id: number; no: string; online_order_id: string | null; customer_id: number; car_id: number | null; car_text: string; title: string; package: Record<string, unknown>; price_dh: number | null;
  status: "booked" | "in_progress" | "done" | "cancelled"; preferred: string | null; booked_for: string | null; fitter_id: number | null; fitter_fee_dh: number | null; sale_id: number | null; note: string | null;
  cancel_reason: string | null; language: "en" | "ar"; at: Date; done_on: string | null;
};

async function lockJob(client: Db, id: number): Promise<JobSql> {
  const { rows } = await client.query<JobSql>("SELECT * FROM jobs WHERE id = $1 FOR UPDATE", [id]);
  if (!rows[0]) throw new AppError("That job was not found.");
  return rows[0];
}

function mustBeOpen(job: JobSql): void {
  if (job.status === "done") throw new AppError(`${job.no} is finished and can no longer change.`, "done");
  if (job.status === "cancelled") throw new AppError(`${job.no} was cancelled.`, "cancelled");
}

/** A fee nobody is owed would lower the profit twice: on the job, and again when it is paid. */
function needsFitter(fitterId: number | null, feeDh: number | null): void {
  if (fitterId === null && feeDh !== null && feeDh > 0) throw new AppError("Write who the fitter is, so the fee shows in what you owe.", "needs_fitter");
}

/** The receipt's Arabic words, when the job is still called what its package calls it. */
function arabicTitle(job: Pick<JobSql, "title" | "package">): string {
  const film = FILMS.find((f) => f.key === job.package.film);
  const coverage = COVERAGES.find((c) => c.key === job.package.coverage)?.name;
  if (!film || !coverage) return job.title;
  // Jobs from before 2027 name the film without its brand.
  const names = [film.name, filmName(film.key)];
  const known = names.find((n) => [`${coverage.en} · ${n.en}`, `${coverage.en}, ${n.en}`].includes(job.title));
  return known ? `${coverage.ar}، ${known.ar}` : job.title;
}

export async function saveJob(ctx: Ctx, raw: unknown) {
  need(ctx, "orders");
  const input = asObject(raw);
  const id = optInt(input.id, "the job", 1);
  const key = id === null ? saveKey(input.key) : null;
  const title = text(input.title, "what the job is", 200);
  const price = optInt(input.priceDh, "the price");
  const day = optDate(input.bookedFor, "the day");
  const mayCost = can(ctx, "costs");
  const fee = mayCost ? optInt(input.fitterFeeDh, "the fitting fee") : null;
  return tx(async (client) => {
    const old = id === null ? null : await lockJob(client, id);
    if (old) mustBeOpen(old);
    if (key) {
      if (await savedBefore(client, key, input)) return (await client.query<{ id: number; no: string }>("SELECT id, no FROM jobs WHERE key = $1", [key])).rows[0];
    }
    const customerId = old?.customer_id ?? (await resolveCustomer(client, ctx, input.customer));
    if (customerId === null) throw new AppError("Add the customer's mobile number.", "needs_customer");
    if (!can(ctx, "prices") && price !== (old?.price_dh ?? null)) throw new AppError("This account cannot set the price of a job.", "not_allowed");
    const car = input.car === null || input.car === undefined ? null : asObject(input.car);
    const carId = car ? (await upsertCar(client, ctx, customerId, car)).id : (old?.car_id ?? null);
    const fitterId = mayCost ? await resolveSupplier(client, ctx, { supplierId: input.fitterId, supplierName: input.fitterName }, "fitter") : null;
    // What was chosen from the price list; left out, the job keeps what it has.
    const pack = Object.fromEntries((["film", "coverage", "body"] as const).flatMap((k) => {
      const v = optText(input[k], 40);
      return v ? [[k, v]] : [];
    }));
    needsFitter(fitterId, fee);
    const status = oneOf(input.status ?? old?.status ?? "booked", ["booked", "in_progress"] as const, "the status");
    if (old) {
      await client.query(
        `UPDATE jobs SET title=$2, price_dh=$3, booked_for=$4, car_id=$5, status=$6, note=$7, package = package || $8::jsonb, updated_at=$9,
           fitter_id = CASE WHEN $10 THEN $11 ELSE fitter_id END, fitter_fee_dh = CASE WHEN $10 THEN $12 ELSE fitter_fee_dh END WHERE id=$1`,
        [old.id, title, price, day, carId, status, optText(input.note, 1000), JSON.stringify(pack), ctx.now, mayCost, fitterId, fee],
      );
      return { id: old.id, no: old.no };
    }
    const no = await nextNo(client, "job");
    const { rows } = await client.query<{ id: number }>(
      `INSERT INTO jobs (no, key, customer_id, car_id, title, package, price_dh, status, booked_for, fitter_id, fitter_fee_dh, note, language, at, created_by)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,(SELECT language FROM customers WHERE id = $3),$13,$14) RETURNING id`,
      [no, key, customerId, carId, title, JSON.stringify(pack), price, status, day, fitterId, fee, optText(input.note, 1000), ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "PPF job", no, { title });
    return { id: rows[0].id, no };
  });
}

/** The agreed day alone, so that a page left open cannot put back an older price or note. */
export async function setJobDay(ctx: Ctx, raw: unknown) {
  need(ctx, "orders");
  const input = asObject(raw);
  const id = int(input.id, "the job", 1);
  const day = optDate(input.day, "the day");
  if (!day) throw new AppError("Choose the day.");
  return tx(async (client) => {
    mustBeOpen(await lockJob(client, id));
    await client.query("UPDATE jobs SET booked_for=$2, updated_at=$3 WHERE id=$1", [id, day, ctx.now]);
    return { ok: true };
  });
}

/** Film cut for this job, in centimetres of roll length. It leaves the shelf now, at its cost. */
export async function useFilm(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const jobId = int(input.jobId, "the job", 1);
  const base = int(input.lengthCm, "how many metres were used", 1, 1_000_000);
  return tx(async (client) => {
    const job = await lockJob(client, jobId);
    if (await savedBefore(client, key, input)) return { ok: true };
    mustBeOpen(job);
    const v = (await lockVariants(client, [int(input.variantId, "the film", 1)])).values().next().value as LockedVariant;
    if (v.unit !== "film") throw new AppError(`${itemName(v)} is not a film.`);
    if (v.counted_at !== null && v.on_hand < base) throw new AppError(`Only ${formatStock(v, v.on_hand)} of ${itemName(v)} left.`, "not_enough");
    const { costDh, valueDh } = costOut(v, base);
    const move = await moveStock(client, ctx, v, -base, valueDh, "film_used", { jobId, note: job.no });
    await client.query("INSERT INTO job_film (job_id, variant_id, base_qty, roll_no, cost_dh, move_id, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)", [
      jobId, v.id, base, optText(input.rollNo, 80), costDh, move, ctx.now, ctx.accountId,
    ]);
    if (job.status === "booked") await client.query("UPDATE jobs SET status = 'in_progress', updated_at = $2 WHERE id = $1", [jobId, ctx.now]);
    await logActivity(client, ctx, "Film used", job.no, { film: itemName(v), length: formatStock(v, base) });
    return { ok: true };
  });
}

type FilmRow = { id: number; variant_id: number; base_qty: number; cost_dh: number | null };

async function filmBack(client: Db, ctx: Ctx, job: JobSql, rows: FilmRow[], wasted: boolean): Promise<void> {
  const items = await lockVariants(client, rows.map((r) => r.variant_id));
  for (const r of rows) {
    const v = items.get(r.variant_id)!;
    const value = valueIn(v, r.base_qty, r.cost_dh);
    const move = await moveStock(client, ctx, v, r.base_qty, value, "film_back", { jobId: job.id, note: job.no });
    await client.query("UPDATE job_film SET back_move_id = $2 WHERE id = $1", [r.id, move]);
    // Cut film from a cancelled job cannot be sold again: it counts as damaged, so the loss is seen.
    if (wasted) await moveStock(client, ctx, v, -r.base_qty, -value, "damaged", { jobId: job.id, note: `${job.no} cancelled, film already cut` });
  }
}

/** Entered by mistake: the film goes back on the shelf. */
export async function undoFilm(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const id = int(input.id, "the film", 1);
  return tx(async (client) => {
    const found = await client.query<{ job_id: number }>("SELECT job_id FROM job_film WHERE id = $1", [id]);
    if (!found.rows[0]) throw new AppError("That film was not found.");
    const job = await lockJob(client, found.rows[0].job_id);
    mustBeOpen(job);
    const { rows } = await client.query<FilmRow>("SELECT id, variant_id, base_qty, cost_dh FROM job_film WHERE id = $1 AND back_move_id IS NULL FOR UPDATE", [id]);
    if (rows[0]) await filmBack(client, ctx, job, rows, false);
    return { ok: true };
  });
}

export async function finishJob(ctx: Ctx, raw: unknown) {
  need(ctx, "sell");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const jobId = int(input.jobId, "the job", 1);
  return tx(async (client) => {
    const job = await lockJob(client, jobId);
    await savedBefore(client, key, input);
    if (job.status === "done" && job.sale_id !== null) {
      const { rows } = await client.query<{ id: number; no: string }>("SELECT id, no FROM sales WHERE id = $1", [job.sale_id]);
      return { saleId: rows[0].id, saleNo: rows[0].no, warrantyId: null as number | null, again: true };
    }
    mustBeOpen(job);
    if (job.price_dh === null) throw new AppError("Enter the price of the job first.", "needs_price");
    if (job.fitter_id !== null && job.fitter_fee_dh === null) throw new AppError("Enter the fitting partner's fee (0 if there is none).", "needs_fee");
    needsFitter(job.fitter_id, job.fitter_fee_dh);
    const film = await client.query<FilmRow>("SELECT id, variant_id, base_qty, cost_dh FROM job_film WHERE job_id = $1 AND back_move_id IS NULL", [jobId]);
    const payments = list(input.payments, "payments", 10).map(asObject).map((p) => ({
      method: oneOf(p.method, METHODS, "how they paid") as Method, amountDh: int(p.amountDh, "the payment", 1), reference: optText(p.reference, 80),
    }));
    const cash = payments.filter((p) => p.method === "cash").reduce((a, p) => a + p.amountDh, 0);
    const given = optInt(input.cashGivenDh, "the cash given");
    if (given !== null && given < cash) throw new AppError(`They gave ${formatDh(given)} but ${formatDh(cash)} is due in cash.`);
    const fee = job.fitter_fee_dh ?? 0;
    const filmCost = film.rows.some((f) => f.cost_dh === null) ? null : film.rows.reduce((a, f) => a + f.cost_dh!, 0);
    const sale = await recordSale(client, ctx, {
      key, channel: "ppf", customerId: job.customer_id, jobId,
      lines: [{ kind: "ppf", nameEn: `PPF: ${job.title}`, nameAr: `PPF: ${arabicTitle(job)}`, qty: 1, unitDh: job.price_dh, costDh: filmCost === null ? null : filmCost + fee }],
      discountDh: 0, discountLabel: null, deliveryDh: 0, taxRateBp: await getSetting(client, "taxRateBp"), payments, cashGivenDh: given, note: null,
    });
    if (fee > 0 && job.fitter_id !== null) {
      await client.query("INSERT INTO supplier_bills (supplier_id, job_id, amount_dh, note, day, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7)", [
        job.fitter_id, jobId, fee, "Fitting", shopDay(ctx.now), ctx.now, ctx.accountId,
      ]);
    }
    await client.query("UPDATE jobs SET status = 'done', sale_id = $2, done_on = $3, updated_at = $4 WHERE id = $1", [jobId, sale.id, shopDay(ctx.now), ctx.now]);
    let warrantyId: number | null = null;
    if (input.warranty !== null && input.warranty !== undefined) {
      const line = await client.query<{ id: number }>("SELECT id FROM sale_lines WHERE sale_id = $1", [sale.id]);
      warrantyId = (await createWarrantyIn(client, ctx, asObject(input.warranty), `${key}:w`, { customerId: job.customer_id, carId: job.car_id, saleId: sale.id, saleLineId: line.rows[0].id, jobId })).id;
    }
    await logActivity(client, ctx, "PPF job finished", job.no, { price: formatDh(job.price_dh) });
    return { saleId: sale.id, saleNo: sale.no, warrantyId, again: false };
  });
}

/** A job done and paid online before the admin existed: a sale on the day it was paid, no film or fee taken. */
export async function recordOldJob(
  client: Db, ctx: Ctx, job: { id: number; customer_id: number; title: string }, paid: { method: Method; amountDh: number; reference?: string | null; onlineOrderId?: string },
): Promise<void> {
  const sale = await recordSale(client, ctx, {
    key: `old-job:${job.id}`, channel: "ppf", customerId: job.customer_id, jobId: job.id, imported: true, onlineOrderId: paid.onlineOrderId,
    lines: [{ kind: "ppf", nameEn: `PPF: ${job.title}`, nameAr: `PPF: ${job.title}`, qty: 1, unitDh: paid.amountDh }],
    discountDh: 0, discountLabel: null, deliveryDh: 0, taxRateBp: 0, payments: [{ method: paid.method, amountDh: paid.amountDh, reference: paid.reference }], note: null,
  });
  await client.query("UPDATE jobs SET status = 'done', sale_id = $2 WHERE id = $1", [job.id, sale.id]);
}

/** "Already done": a booking that came in as work to do, but was finished before the admin existed. */
export async function closeOldJob(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const jobId = int(asObject(raw).jobId, "the job", 1);
  return tx(async (client) => {
    const job = await lockJob(client, jobId);
    if (job.status === "done") return { ok: true };
    mustBeOpen(job);
    const from = await getPrivate<string>(client, "ordersFrom");
    if (!isOld(job, from)) throw new AppError("Finish this job the normal way, with its film and payment.");
    const { rows: film } = await client.query("SELECT 1 FROM job_film WHERE job_id = $1 AND back_move_id IS NULL LIMIT 1", [jobId]);
    const { rows: money } = await client.query<{ amount_dh: number; at: Date }>("SELECT amount_dh, at FROM payments WHERE job_id = $1 AND kind = 'account_payment' ORDER BY at", [jobId]);
    if (film.length || money.some((m) => m.at.toISOString() >= from!)) throw new AppError("Film or money was recorded on this job since, so finish it the normal way.");
    // Paid twice: the second payment stays on their account.
    const got = money.reduce((a, m) => a + m.amount_dh, 0);
    const paidDh = Math.min(got, job.price_dh ?? got);
    if (paidDh > 0 && -(await lockBalance(client, job.customer_id)).owes_dh < paidDh) throw new AppError(`Their account no longer holds the ${formatDh(paidDh)} they paid online, so finish this job the normal way.`);
    // Paid at the shop back then: that cash was never in these books, so there is only the job to close.
    if (paidDh > 0) await recordOldJob(client, { ...ctx, now: money.at(-1)!.at }, job, { method: "account", amountDh: paidDh });
    else await client.query("UPDATE jobs SET status = 'done' WHERE id = $1", [jobId]);
    await client.query("UPDATE jobs SET updated_at = $2 WHERE id = $1", [jobId, ctx.now]);
    await logActivity(client, ctx, "PPF job was already done", job.no);
    return { ok: true };
  });
}

function isOld(job: { online_order_id: string | null; at: Date }, from: string | null): boolean {
  return job.online_order_id !== null && from !== null && job.at.toISOString() < from;
}

export async function cancelJob(ctx: Ctx, raw: unknown) {
  need(ctx, "orders");
  const input = asObject(raw);
  const jobId = int(input.jobId, "the job", 1);
  const reason = text(input.reason, "the reason", 300);
  return tx(async (client) => {
    const job = await lockJob(client, jobId);
    mustBeOpen(job);
    const film = await client.query<FilmRow>("SELECT id, variant_id, base_qty, cost_dh FROM job_film WHERE job_id = $1 AND back_move_id IS NULL", [jobId]);
    if (film.rows.length) {
      need(ctx, "stock.change");
      const what = oneOf(input.film, ["back", "wasted"] as const, "what happens to the film already cut");
      await filmBack(client, ctx, job, film.rows, what === "wasted");
    }
    await client.query("UPDATE jobs SET status = 'cancelled', cancel_reason = $2, updated_at = $3 WHERE id = $1", [jobId, reason, ctx.now]);
    await logActivity(client, ctx, "PPF job cancelled", job.no, { reason });
    const c = await lockBalance(client, job.customer_id);
    return { holdsDh: Math.max(-c.owes_dh, 0) };
  });
}

/**
 * The cost of a film was entered after it was used: jobs already finished get
 * their cost now, once. Called with the film's row locked.
 */
export async function fillJobCosts(client: Db, v: LockedVariant, rollCostDh: number): Promise<number> {
  const { rows: film } = await client.query<{ id: number; base_qty: number; job_id: number }>("SELECT id, base_qty, job_id FROM job_film WHERE variant_id = $1 AND cost_dh IS NULL AND back_move_id IS NULL", [v.id]);
  for (const f of film) await client.query("UPDATE job_film SET cost_dh = $2 WHERE id = $1", [f.id, mulDiv(rollCostDh, f.base_qty, v.pack_base)]);
  await client.query(
    `UPDATE sale_lines l SET cost_dh = coalesce(j.fitter_fee_dh, 0) + (SELECT coalesce(sum(f.cost_dh),0)::bigint FROM job_film f WHERE f.job_id = j.id AND f.back_move_id IS NULL)
     FROM jobs j WHERE j.sale_id = l.sale_id AND l.kind = 'ppf' AND l.cost_dh IS NULL AND j.id = ANY($1::int[])
       AND NOT EXISTS (SELECT 1 FROM job_film f WHERE f.job_id = j.id AND f.back_move_id IS NULL AND f.cost_dh IS NULL)`,
    [film.map((f) => f.job_id)],
  );
  return new Set(film.map((f) => f.job_id)).size;
}

export async function jobPage(ctx: Ctx, id: number) {
  need(ctx, "orders");
  const { rows } = await db.query<JobSql & { customer: string; mobile: string; owes_dh: number; plate: string | null; make: string | null; model: string | null; year: number | null; fitter: string | null; sale_no: string | null }>(
    `SELECT j.*, coalesce(nullif(c.name,''), c.mobile) AS customer, c.mobile, k.plate, k.make, k.model, k.year, f.name AS fitter, s.no AS sale_no
     FROM jobs j JOIN customers c ON c.id = j.customer_id LEFT JOIN cars k ON k.id = j.car_id LEFT JOIN suppliers f ON f.id = j.fitter_id LEFT JOIN sales s ON s.id = j.sale_id WHERE j.id = $1`,
    [id],
  );
  const job = rows[0];
  if (!job) return null;
  const filmKey = typeof job.package.film === "string" ? job.package.film : null;
  const [from, film, paid, balance, warranties, shelf] = await Promise.all([
    getPrivate<string>(db, "ordersFrom"),
    db.query<{ id: number; variant_id: number; name: string; unit: "piece" | "film"; pack_base: number; base_qty: number; roll_no: string | null; cost_dh: number | null }>(
      `SELECT f.id, f.variant_id, p.name_en AS name, v.unit, v.pack_base, f.base_qty, f.roll_no, f.cost_dh FROM job_film f JOIN variants v ON v.id = f.variant_id JOIN products p ON p.id = v.product_id
       WHERE f.job_id = $1 AND f.back_move_id IS NULL ORDER BY f.id`, [id]),
    db.query<{ id: number; method: Method; amount_dh: number; reference: string | null; note: string | null; at: Date }>("SELECT id, method, amount_dh, reference, note, at FROM payments WHERE job_id = $1 AND kind = 'account_payment' ORDER BY id", [id]),
    db.query<{ holds_dh: number }>(
      "SELECT (coalesce(sum(CASE WHEN method = 'account' THEN -amount_dh WHEN kind = 'account_payment' THEN amount_dh ELSE 0 END),0))::bigint AS holds_dh FROM payments WHERE customer_id = $1", [job.customer_id]),
    db.query<{ id: number; no: string; product: string; ends_on: string }>("SELECT id, no, product, ends_on FROM warranties WHERE job_id = $1 AND void_at IS NULL ORDER BY id", [id]),
    db.query<{ id: number }>("SELECT id FROM products WHERE slug = $1", [FILMS.find((f) => f.key === filmKey)?.productSlug ?? ""]),
  ]);
  const costs = can(ctx, "costs");
  const known = film.rows.every((f) => f.cost_dh !== null);
  const filmCost = film.rows.reduce((a, f) => a + (f.cost_dh ?? 0), 0);
  const { fitter_fee_dh, ...rest } = job;
  return {
    ...rest,
    titleAr: arabicTitle(job),
    at: job.at.toISOString(),
    fitter_fee_dh: costs ? fitter_fee_dh : null,
    film: film.rows.map((f) => ({ ...f, length: `${f.base_qty / 100} m`, cost_dh: costs ? f.cost_dh : null })),
    paid: paid.rows.map((p) => ({ ...p, at: p.at.toISOString() })),
    paidDh: paid.rows.reduce((a, p) => a + p.amount_dh, 0),
    /** Booked before the admin existed, with nothing recorded on it since: it may be done already. */
    maybeDone: isOld(job, from) && film.rows.length === 0 && paid.rows.every((p) => p.at.toISOString() < from!),
    /** Money the shop holds for this customer: it can settle the job. */
    holdsDh: Math.max(balance.rows[0].holds_dh, 0),
    costDh: costs && known ? filmCost + (fitter_fee_dh ?? 0) : null,
    profitDh: costs && known && job.price_dh !== null ? job.price_dh - filmCost - (fitter_fee_dh ?? 0) : null,
    warrantyYears: FILMS.find((f) => f.key === filmKey)?.warrantyYears ?? null,
    filmName: FILMS.some((f) => f.key === filmKey) ? filmName(filmKey!).en : null,
    /** The same film among the shop's products. */
    filmProductId: shelf.rows[0]?.id ?? null,
    warranties: warranties.rows,
  };
}
export type JobView = NonNullable<Awaited<ReturnType<typeof jobPage>>>;
