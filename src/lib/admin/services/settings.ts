/** The few settings the shop has. Unknown keys fall back to the values here. */

import { logActivity, need, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, int, optText } from "../input";

export type Settings = {
  /** Hundredths of a percent added to a sale. 0 until Qatar's VAT applies. */
  taxRateBp: number;
  taxName: string;
  /** Items at or below this many show as low, unless the item has its own level. */
  lowStock: number;
  /** Printed at the bottom of receipts. */
  receiptNote: string;
  receiptNoteAr: string;
};

export const DEFAULTS: Settings = { taxRateBp: 0, taxName: "VAT", lowStock: 2, receiptNote: "Thank you for shopping with ABK.", receiptNoteAr: "شكراً لتسوقكم من ABK." };

export async function getSetting<K extends keyof Settings>(client: Db, key: K): Promise<Settings[K]> {
  const { rows } = await client.query<{ value: Settings[K] }>("SELECT value FROM settings WHERE key = $1", [key]);
  return rows[0] ? rows[0].value : DEFAULTS[key];
}

export async function getSettings(): Promise<Settings> {
  const { rows } = await db.query<{ key: string; value: unknown }>("SELECT key, value FROM settings WHERE key = ANY($1)", [Object.keys(DEFAULTS)]);
  return { ...DEFAULTS, ...Object.fromEntries(rows.map((r) => [r.key, r.value])) } as Settings;
}

/** Private values the app keeps for itself (sign-in link, import marks). Never sent to a screen as a group. */
export async function getPrivate<T>(client: Db, key: string): Promise<T | null> {
  const { rows } = await client.query<{ value: T }>("SELECT value FROM settings WHERE key = $1", [`private:${key}`]);
  return rows[0]?.value ?? null;
}

export async function setPrivate(client: Db, key: string, value: unknown): Promise<void> {
  await client.query(
    "INSERT INTO settings (key, value) VALUES ($1, $2) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now()",
    [`private:${key}`, JSON.stringify(value)],
  );
}

export async function saveSettings(ctx: Ctx, raw: unknown) {
  need(ctx, "settings");
  const input = asObject(raw);
  const next: Partial<Settings> = {};
  if (input.taxRateBp !== undefined) next.taxRateBp = int(input.taxRateBp, "the tax rate", 0, 5000);
  if (input.taxName !== undefined) next.taxName = optText(input.taxName, 40) ?? DEFAULTS.taxName;
  if (input.lowStock !== undefined) next.lowStock = int(input.lowStock, "the low-stock level", 0, 1000);
  if (input.receiptNote !== undefined) next.receiptNote = optText(input.receiptNote, 300) ?? "";
  if (input.receiptNoteAr !== undefined) next.receiptNoteAr = optText(input.receiptNoteAr, 300) ?? "";
  if (Object.keys(next).length === 0) throw new AppError("Nothing to save.");
  return tx(async (client) => {
    for (const [key, value] of Object.entries(next)) {
      await client.query(
        "INSERT INTO settings (key, value, updated_by) VALUES ($1, $2, $3) ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = now(), updated_by = excluded.updated_by",
        [key, JSON.stringify(value), ctx.accountId],
      );
    }
    await logActivity(client, ctx, "Settings changed", null, next);
    return { ok: true };
  });
}
