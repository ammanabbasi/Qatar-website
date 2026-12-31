/** Suppliers and fitting partners: who they are, what is owed, and paying them. */

import { logActivity, need, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, bool, int, oneOf, optInt, optText, text, type Input } from "../input";
import { formatDh } from "../money";

/** `supplierId`, or `supplierName` (found or created), or null for none. */
export async function resolveSupplier(client: Db, ctx: Ctx, input: Input, kind: "supplier" | "fitter" = "supplier"): Promise<number | null> {
  const id = optInt(input.supplierId, "the supplier", 1);
  if (id !== null) {
    const { rows } = await client.query<{ id: number }>("SELECT id FROM suppliers WHERE id = $1", [id]);
    if (!rows[0]) throw new AppError("That supplier was not found.");
    return id;
  }
  const name = optText(input.supplierName, 120);
  if (!name) return null;
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO suppliers (name, kind, created_by) VALUES ($1,$2,$3)
     ON CONFLICT (lower(name)) DO UPDATE SET archived = false RETURNING id`,
    [name, kind, ctx.accountId],
  );
  return rows[0].id;
}

const OWED = `
  SELECT s.id, s.name, s.mobile, s.kind, s.note, s.archived,
    (coalesce((SELECT sum(total_dh) FROM deliveries d WHERE d.supplier_id = s.id),0)
     + coalesce((SELECT sum(amount_dh) FROM supplier_bills b WHERE b.supplier_id = s.id),0)
     + coalesce((SELECT sum(amount_dh) FROM payments p WHERE p.supplier_id = s.id AND p.kind = 'supplier_payment'),0))::bigint AS owed_dh
  FROM suppliers s`;

export type SupplierRow = { id: number; name: string; mobile: string | null; kind: "supplier" | "fitter"; note: string | null; archived: boolean; owed_dh: number };

export async function listSuppliers(ctx: Ctx): Promise<SupplierRow[]> {
  need(ctx, "money");
  const { rows } = await db.query<SupplierRow>(`${OWED} ORDER BY s.archived, owed_dh DESC, s.name`);
  return rows;
}

export async function supplierNames(ctx: Ctx): Promise<{ id: number; name: string; kind: string }[]> {
  need(ctx, "stock.change");
  const { rows } = await db.query<{ id: number; name: string; kind: string }>("SELECT id, name, kind FROM suppliers WHERE NOT archived ORDER BY name");
  return rows;
}

export async function supplierPage(ctx: Ctx, id: number) {
  need(ctx, "money");
  const { rows } = await db.query<SupplierRow>(`${OWED} WHERE s.id = $1`, [id]);
  if (!rows[0]) return null;
  const lines = await db.query<{ at: Date; day: string; what: string; ref: string | null; amount_dh: number }>(
    `SELECT at, day, what, ref, amount_dh FROM (
       SELECT at, day, 'Delivery' AS what, no || coalesce(' · invoice ' || invoice_no, '') AS ref, total_dh AS amount_dh FROM deliveries WHERE supplier_id = $1
       UNION ALL
       SELECT b.at, b.day, coalesce(b.note, 'Bill'), j.no, b.amount_dh FROM supplier_bills b LEFT JOIN jobs j ON j.id = b.job_id WHERE b.supplier_id = $1
       UNION ALL
       SELECT at, day, 'Paid (' || method || ')', reference, amount_dh FROM payments WHERE supplier_id = $1 AND kind = 'supplier_payment'
     ) x ORDER BY at DESC, amount_dh LIMIT 500`,
    [id],
  );
  return { supplier: rows[0], lines: lines.rows.map((l) => ({ ...l, at: l.at.toISOString() })) };
}

export async function saveSupplier(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const id = optInt(input.id, "the supplier", 1);
  const name = text(input.name, "the name", 120);
  const kind = oneOf(input.kind ?? "supplier", ["supplier", "fitter"] as const, "the kind");
  return tx(async (client) => {
    const clash = await client.query("SELECT 1 FROM suppliers WHERE lower(name) = lower($1) AND id IS DISTINCT FROM $2", [name, id]);
    if (clash.rows[0]) throw new AppError("There is already a supplier with that name.");
    const values = [name, optText(input.mobile, 40), kind, optText(input.note, 500), bool(input.archived)];
    const { rows } =
      id === null
        ? await client.query<{ id: number }>("INSERT INTO suppliers (name, mobile, kind, note, archived, created_by) VALUES ($1,$2,$3,$4,$5,$6) RETURNING id", [...values, ctx.accountId])
        : await client.query<{ id: number }>("UPDATE suppliers SET name=$1, mobile=$2, kind=$3, note=$4, archived=$5 WHERE id=$6 RETURNING id", [...values, id]);
    if (!rows[0]) throw new AppError("That supplier was not found.");
    return { id: rows[0].id };
  });
}

export async function paySupplier(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const id = int(input.supplierId, "the supplier", 1);
  const amount = int(input.amountDh, "the amount", 1);
  const method = oneOf(input.method, ["cash", "card", "bank"] as const, "how you paid");
  return tx(async (client) => {
    const seen = await client.query("SELECT 1 FROM payments WHERE key = $1", [key]);
    if (seen.rows[0]) return { ok: true };
    await client.query("SELECT id FROM suppliers WHERE id = $1 FOR UPDATE", [id]);
    const { rows } = await client.query<SupplierRow>(`${OWED} WHERE s.id = $1`, [id]);
    if (!rows[0]) throw new AppError("That supplier was not found.");
    if (amount > rows[0].owed_dh) throw new AppError(`You owe ${rows[0].name} ${formatDh(Math.max(rows[0].owed_dh, 0))}, not more.`, "too_much");
    await client.query(
      `INSERT INTO payments (kind, method, amount_dh, supplier_id, reference, note, key, day, at, created_by) VALUES ('supplier_payment',$1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [method, -amount, id, optText(input.reference, 80), optText(input.note, 300), key, shopDay(ctx.now), ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "Supplier paid", rows[0].name, { amount: formatDh(amount), method });
    return { ok: true };
  });
}
