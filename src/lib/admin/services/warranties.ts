/** Warranties and claims. Valid or not is always worked out from the dates, never stored. */

import { addMonths, logActivity, need, nextNo, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { foldArabic, foldSql } from "../fold";
import { AppError, asObject, date, int, oneOf, optInt, optText, text, type Input } from "../input";
import { latinDigits } from "../money";
import { savedBefore } from "../once";
import { warrantyState, type WarrantyState } from "../warranty-state";
import { resolveCustomer, upsertCar } from "./customers";

export type WarrantyRow = {
  id: number; no: string; product: string; film: string | null; roll_no: string | null; covers: string | null; starts_on: string; ends_on: string;
  customer_id: number; customer: string; mobile: string; plate: string | null; car: string | null; sale_no: string | null; job_no: string | null; open_claims: number; state: WarrantyState;
};

const ROW = `
  SELECT w.id, w.no, w.product, w.film, w.roll_no, w.covers, w.starts_on, w.ends_on, w.void_at, w.customer_id, coalesce(nullif(c.name,''), c.mobile) AS customer, c.mobile,
    k.plate, nullif(concat_ws(' ', k.make, k.model, k.year), '') AS car, s.no AS sale_no, j.no AS job_no,
    (SELECT count(*) FROM claims x WHERE x.warranty_id = w.id AND x.result = 'open')::int AS open_claims
  FROM warranties w JOIN customers c ON c.id = w.customer_id LEFT JOIN cars k ON k.id = w.car_id LEFT JOIN sales s ON s.id = w.sale_id LEFT JOIN jobs j ON j.id = w.job_id`;

type Raw = Omit<WarrantyRow, "state"> & { void_at: Date | null };

function toRow({ void_at, ...w }: Raw, today: string): WarrantyRow {
  return { ...w, state: warrantyState({ void_at, ...w }, today) };
}

/** By mobile, plate, receipt, warranty, job or roll number, or name. Empty shows open claims, then the newest. */
export async function searchWarranties(ctx: Ctx, q: string): Promise<WarrantyRow[]> {
  need(ctx, "warranties");
  const words = foldArabic(latinDigits(q).trim().slice(0, 80));
  const digits = words.replace(/\D/g, "");
  const compact = words.replace(/[\s-]/g, "");
  const { rows } = await db.query<Raw>(
    `${ROW} WHERE $1 = '' OR w.no ILIKE $2 OR s.no ILIKE $2 OR j.no ILIKE $2 OR w.roll_no ILIKE $2 OR ${foldSql("c.name")} ILIKE $2 OR ${foldSql("w.product")} ILIKE $2
       OR ($3 <> '' AND c.mobile LIKE $4) OR ($5 <> '' AND replace(replace(k.plate,' ',''),'-','') ILIKE $6)
     ORDER BY ($1 = '' AND EXISTS (SELECT 1 FROM claims q WHERE q.warranty_id = w.id AND q.result = 'open')) DESC, w.id DESC LIMIT 60`,
    [words, `%${words.replace(/[%_\\]/g, "\\$&")}%`, digits.length >= 4 ? digits : "", `%${digits}%`, compact, `%${compact.replace(/[%_\\]/g, "\\$&")}%`],
  );
  return rows.map((r) => toRow(r, shopDay(ctx.now)));
}

export async function warrantyPage(ctx: Ctx, id: number) {
  need(ctx, "warranties");
  const { rows } = await db.query<Raw & { note: string | null; void_reason: string | null; sale_id: number | null; job_id: number | null; language: "en" | "ar"; who: string }>(
    `SELECT r.*, w.note, w.void_reason, w.sale_id, w.job_id, c.language, a.display_name AS who FROM (${ROW} WHERE w.id = $1) r
     JOIN warranties w ON w.id = r.id JOIN customers c ON c.id = w.customer_id JOIN accounts a ON a.id = w.created_by`,
    [id],
  );
  if (!rows[0]) return null;
  const claims = await db.query<{ id: number; no: string; problem: string; was_valid: boolean; result: ClaimResult; result_note: string | null; day: string; closed_at: Date | null }>(
    "SELECT id, no, problem, was_valid, result, result_note, day, closed_at FROM claims WHERE warranty_id = $1 ORDER BY id DESC", [id]);
  const { void_at, ...rest } = rows[0];
  return {
    ...rest, state: warrantyState({ void_at, ...rest }, shopDay(ctx.now)),
    claims: claims.rows.map((c) => ({ ...c, closed_at: c.closed_at?.toISOString() ?? null })),
  };
}
export type WarrantyView = NonNullable<Awaited<ReturnType<typeof warrantyPage>>>;

/** Reads the length as years or months; "until" can be given instead. */
function endDate(input: Input, start: string): string {
  if (input.endsOn) {
    const end = date(input.endsOn, "the end date");
    if (end <= start) throw new AppError("The end date must be after the fitting date.");
    return end;
  }
  const months = optInt(input.months, "the length", 1, 600);
  if (months === null) throw new AppError("Choose how long the warranty lasts.");
  return addMonths(start, months);
}

export type WarrantyLinks = { customerId: number; carId: number | null; saleId?: number | null; saleLineId?: number | null; jobId?: number | null };

/** In an open transaction, so a finished PPF job and its warranty are saved together. */
export async function createWarrantyIn(client: Db, ctx: Ctx, input: Input, key: string, links: WarrantyLinks): Promise<{ id: number; no: string }> {
  const seen = await client.query<{ id: number; no: string }>("SELECT id, no FROM warranties WHERE key = $1", [key]);
  if (seen.rows[0]) return seen.rows[0];
  const start = input.startsOn ? date(input.startsOn, "the fitting date") : shopDay(ctx.now);
  const end = endDate(input, start);
  const no = await nextNo(client, "warranty");
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO warranties (no, key, customer_id, car_id, sale_id, sale_line_id, job_id, product, film, roll_no, covers, starts_on, ends_on, note, at, created_by)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16) RETURNING id`,
    [
      no, key, links.customerId, links.carId, links.saleId ?? null, links.saleLineId ?? null, links.jobId ?? null, text(input.product, "the product", 160), optText(input.film, 120), optText(input.rollNo, 80),
      optText(input.covers, 300), start, end, optText(input.note, 500), ctx.now, ctx.accountId,
    ],
  );
  await logActivity(client, ctx, "Warranty", no, { until: end });
  return { id: rows[0].id, no };
}

/** From a sale line (its customer and receipt come along), or typed in for an older job. */
export async function createWarranty(ctx: Ctx, raw: unknown) {
  need(ctx, "warranties");
  const input = asObject(raw);
  const key = saveKey(input.key);
  return tx(async (client) => {
    await savedBefore(client, key, input); // the same again: createWarrantyIn finds it by its key
    const lineId = optInt(input.saleLineId, "the item", 1);
    let saleId: number | null = null;
    let customerId: number | null = null;
    let jobId: number | null = null;
    let jobCarId: number | null = null;
    if (lineId !== null) {
      const { rows } = await client.query<{ sale_id: number; customer_id: number | null; job_id: number | null; car_id: number | null }>(
        "SELECT l.sale_id, s.customer_id, s.job_id, j.car_id FROM sale_lines l JOIN sales s ON s.id = l.sale_id LEFT JOIN jobs j ON j.id = s.job_id WHERE l.id = $1", [lineId]);
      if (!rows[0]) throw new AppError("That sale was not found.");
      saleId = rows[0].sale_id;
      customerId = rows[0].customer_id;
      jobId = rows[0].job_id;
      jobCarId = rows[0].car_id;
    }
    customerId ??= await resolveCustomer(client, ctx, input.customer);
    if (customerId === null) throw new AppError("Add the customer's mobile number.", "needs_customer");
    const car = input.car === null || input.car === undefined ? null : asObject(input.car);
    // Nothing sent: the job's own car. "No car" is sent as null and is kept.
    const carId = car ? (await upsertCar(client, ctx, customerId, car)).id : input.car === undefined ? jobCarId : null;
    return createWarrantyIn(client, ctx, input, key, { customerId, carId, saleId, saleLineId: lineId, jobId });
  });
}

export async function cancelWarranty(ctx: Ctx, raw: unknown) {
  need(ctx, "warranties");
  const input = asObject(raw);
  const id = int(input.id, "the warranty", 1);
  const reason = text(input.reason, "the reason", 300);
  return tx(async (client) => {
    const { rows } = await client.query<{ no: string }>("UPDATE warranties SET void_at = $2, void_reason = $3, void_by = $4 WHERE id = $1 AND void_at IS NULL RETURNING no", [id, ctx.now, reason, ctx.accountId]);
    if (!rows[0]) throw new AppError("This warranty is already cancelled.");
    await logActivity(client, ctx, "Warranty cancelled", rows[0].no, { reason });
    return { ok: true };
  });
}

export const CLAIM_RESULTS = ["approved", "repaired", "replaced", "rejected"] as const;
export type ClaimResult = (typeof CLAIM_RESULTS)[number] | "open";

export async function addClaim(ctx: Ctx, raw: unknown) {
  need(ctx, "warranties");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const id = int(input.warrantyId, "the warranty", 1);
  const problem = text(input.problem, "what is wrong", 1000);
  return tx(async (client) => {
    if (await savedBefore(client, key, input)) return (await client.query<{ id: number; no: string }>("SELECT id, no FROM claims WHERE key = $1", [key])).rows[0];
    const { rows } = await client.query<{ void_at: Date | null; starts_on: string; ends_on: string; no: string }>("SELECT void_at, starts_on, ends_on, no FROM warranties WHERE id = $1", [id]);
    if (!rows[0]) throw new AppError("That warranty was not found.");
    const no = await nextNo(client, "claim");
    // Whether it was valid on the day is kept with the claim, for later.
    const valid = warrantyState(rows[0], shopDay(ctx.now)) === "valid";
    const made = await client.query<{ id: number }>("INSERT INTO claims (no, key, warranty_id, problem, was_valid, day, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id", [
      no, key, id, problem, valid, shopDay(ctx.now), ctx.now, ctx.accountId,
    ]);
    await logActivity(client, ctx, "Claim", no, { warranty: rows[0].no, valid });
    return { id: made.rows[0].id, no };
  });
}

export async function closeClaim(ctx: Ctx, raw: unknown) {
  need(ctx, "warranties");
  const input = asObject(raw);
  const id = int(input.id, "the claim", 1);
  const result = oneOf(input.result, CLAIM_RESULTS, "the result");
  const note = optText(input.note, 1000);
  return tx(async (client) => {
    const { rows } = await client.query<{ no: string }>("UPDATE claims SET result = $2, result_note = $3, closed_at = $4, closed_by = $5 WHERE id = $1 AND result = 'open' RETURNING no", [id, result, note, ctx.now, ctx.accountId]);
    if (!rows[0]) throw new AppError("This claim already has a result.");
    await logActivity(client, ctx, "Claim closed", rows[0].no, { result });
    return { ok: true };
  });
}
