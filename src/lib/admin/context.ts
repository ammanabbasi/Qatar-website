/** Who is acting, when, and what the action touched. Every service function takes one. */

import { AppError } from "./input";
import { allowed, type Permission, type Role } from "./permissions";
import type { Db } from "./db";

export type Ctx = {
  accountId: number;
  role: Role;
  name: string;
  /** The moment the action counts for. Fixed once per action so all its records agree. */
  now: Date;
  /** Set by an action that changed what the website shows (product, price, in or out of stock). */
  websiteChanged: boolean;
};

export function makeCtx(account: { id: number; role: Role; name: string }, now = new Date()): Ctx {
  return { accountId: account.id, role: account.role, name: account.name, now, websiteChanged: false };
}

export function can(ctx: Ctx, permission: Permission): boolean {
  return allowed(ctx.role, permission);
}

export function need(ctx: Ctx, permission: Permission): void {
  if (!can(ctx, permission)) throw new AppError("This account is not allowed to do that.", "not_allowed");
}

/** The shop's calendar day in Qatar (UTC+3 all year), as YYYY-MM-DD. */
export function shopDay(at: Date): string {
  return new Date(at.getTime() + 3 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}

/** Same day `months` later, or the last day of that month (31 Jan + 1 month = 28/29 Feb). */
export function addMonths(day: string, months: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + months + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m - 1 + months, Math.min(d, last))).toISOString().slice(0, 10);
}

const PREFIX = { sale: "S", return: "R", quote: "Q", job: "J", warranty: "W", claim: "C", delivery: "D" } as const;

/** The next receipt, return, … number. Taken inside the transaction, so numbers have no gaps. */
export async function nextNo(client: Db, kind: keyof typeof PREFIX): Promise<string> {
  const { rows } = await client.query<{ n: number }>("UPDATE counters SET n = n + 1 WHERE name = $1 RETURNING n", [kind]);
  return `${PREFIX[kind]}-${rows[0].n}`;
}

export async function logActivity(client: Db, ctx: Ctx, action: string, subject: string | null, detail: Record<string, unknown> = {}): Promise<void> {
  await client.query("INSERT INTO activity (at, account_id, action, subject, detail) VALUES ($1, $2, $3, $4, $5)", [
    ctx.now,
    ctx.accountId,
    action,
    subject,
    JSON.stringify(detail),
  ]);
}

/** A key a screen makes once per form, so a double tap or a retry saves it once. */
export function saveKey(value: unknown): string {
  if (typeof value !== "string" || !/^[A-Za-z0-9:_-]{8,80}$/.test(value)) throw new AppError("Please try again.", "bad_key");
  return value;
}

let websiteAccount: number | null = null;
/** The account that automatic work (website orders, imports) is saved under. */
export async function websiteCtx(client: Db, now = new Date()): Promise<Ctx> {
  if (websiteAccount === null) {
    const { rows } = await client.query<{ id: number }>("SELECT id FROM accounts WHERE username = 'website'");
    websiteAccount = rows[0].id;
  }
  return makeCtx({ id: websiteAccount, role: "system", name: "Website" }, now);
}

/** Tests only: a new database has its own account ids. */
export function forgetWebsiteAccount(): void {
  websiteAccount = null;
}
