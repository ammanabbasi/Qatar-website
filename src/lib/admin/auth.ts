/**
 * Signing in. Two locks:
 *
 *  1. The private link (/admin/enter/<key>), opened once on each device. The
 *     key is made by the app itself and emailed to the shop's own mailbox. A
 *     device that never opened it gets "page not found" everywhere, so nobody
 *     else ever sees a login page to try passwords on.
 *  2. Username and password. Only a scrambled (scrypt) form is stored.
 *
 * The first password comes from Railway (ADMIN_FIRST_PASSWORD) and is read
 * only while no owner account exists, so a restart or release can never put
 * it back. Forgot it, or lost the link? Set ADMIN_RESET_PASSWORD in Railway:
 * it is applied once, signs every device out and emails the link again.
 *
 *   ADMIN_FIRST_PASSWORD  the owner's first password
 *   ADMIN_RESET_PASSWORD  a new password, applied once per new value
 *   ADMIN_USERNAME        default abkowner
 *   ADMIN_LINK_KEY        optional: your own key for the private link (16+ letters and digits)
 */

import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { isDeployed } from "@/lib/payments/config";
import { sendStaffMail } from "@/lib/payments/email";
import { SITE } from "@/lib/constants";
import { logActivity, makeCtx, need, type Ctx } from "./context";
import { db, tx, type Db } from "./db";
import { AppError, asObject } from "./input";
import type { Role } from "./permissions";
import { getPrivate, setPrivate } from "./services/settings";

// ── passwords ────────────────────────────────────────────────────────────

const N = 32768;
const R = 8;
const P = 1;

function derive(password: string, salt: Buffer, n = N): Promise<Buffer> {
  return new Promise((resolve, reject) =>
    scrypt(password.normalize("NFKC"), salt, 32, { N: n, r: R, p: P, maxmem: 128 * n * R * 2 }, (err, key) => (err ? reject(err) : resolve(key))),
  );
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  return `scrypt$${N}$${salt.toString("base64url")}$${(await derive(password, salt)).toString("base64url")}`;
}

export async function passwordMatches(password: string, stored: string | null): Promise<boolean> {
  const [kind, n, salt, key] = (stored ?? "").split("$");
  // The same work for an unknown username, so the time taken says nothing.
  if (kind !== "scrypt" || !salt || !key) {
    await derive(password, Buffer.alloc(16));
    return false;
  }
  const want = Buffer.from(key, "base64url");
  const got = await derive(password, Buffer.from(salt, "base64url"), Number(n));
  return want.length === got.length && timingSafeEqual(want, got);
}

/** Any password the owner likes, however short. Only an empty one is refused. */
function newPassword(value: unknown): string {
  if (typeof value !== "string" || value.length === 0) throw new AppError("Enter the new password.");
  if (value.length > 200) throw new AppError("That password is too long.");
  return value;
}

// ── the owner account ────────────────────────────────────────────────────

/** Creates the owner on first start, applies a reset, and makes sure the link was emailed. Safe to run any time. */
export async function setUpOwner(): Promise<"ready" | "no_password_yet"> {
  const username = (process.env.ADMIN_USERNAME?.trim() || "abkowner").toLowerCase();
  const first = process.env.ADMIN_FIRST_PASSWORD ?? "";
  const reset = process.env.ADMIN_RESET_PASSWORD ?? "";
  const state = await tx(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('owner-account'))");
    const owner = await client.query<{ id: number }>("SELECT id FROM accounts WHERE role = 'owner' ORDER BY id LIMIT 1");
    let id = owner.rows[0]?.id ?? null;
    if (id === null) {
      const start = first || reset;
      if (!start) return "no_password_yet" as const;
      const { rows } = await client.query<{ id: number }>(
        "INSERT INTO accounts (username, display_name, role, password_hash, password_from, password_set_at) VALUES ($1,'Owner','owner',$2,'first',now()) RETURNING id",
        [username, await hashPassword(start)],
      );
      id = rows[0].id;
      if (reset) await setPrivate(client, "resetUsed", await hashPassword(reset));
      await logActivity(client, makeCtx({ id, role: "owner", name: "Owner" }), "Owner account made", username);
    } else if (reset && (await passwordMatches(reset, await getPrivate<string>(client, "resetUsed")))) {
      // Each value works once, so one left in Railway never undoes a later change.
      console.warn("[admin] ADMIN_RESET_PASSWORD was used before and does nothing now. Remove it, or to reset again set a password that was never used there.");
    } else if (reset) {
      await client.query("UPDATE accounts SET password_hash = $2, password_from = 'reset', password_set_at = now() WHERE id = $1", [id, await hashPassword(reset)]);
      await client.query("UPDATE sessions SET ended_at = now() WHERE account_id = $1 AND ended_at IS NULL", [id]);
      await client.query("DELETE FROM login_slowdown");
      await setPrivate(client, "resetUsed", await hashPassword(reset));
      await setPrivate(client, "linkMailed", null);
      await logActivity(client, makeCtx({ id, role: "owner", name: "Owner" }), "Password reset from Railway", username);
    }
    return "ready" as const;
  });
  if (state === "ready") await mailLink();
  return state;
}

// ── the private link ─────────────────────────────────────────────────────

export async function linkKey(): Promise<string> {
  const own = process.env.ADMIN_LINK_KEY?.trim() ?? "";
  if (/^[A-Za-z0-9_-]{16,100}$/.test(own)) return own;
  const known = await getPrivate<string>(db, "linkKey");
  if (known) return known;
  return tx(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('link-key'))");
    const again = await getPrivate<string>(client, "linkKey");
    if (again) return again;
    const key = randomBytes(24).toString("base64url");
    await setPrivate(client, "linkKey", key);
    return key;
  });
}

export async function privateLink(origin: string = SITE.url): Promise<string> {
  return `${origin}/admin/enter/${await linkKey()}`;
}

async function mailLink(): Promise<void> {
  const key = await linkKey();
  const mark = createHash("sha256").update(key).digest("base64url");
  if ((await getPrivate<string>(db, "linkMailed")) === mark) return;
  if (!isDeployed()) return; // a local copy has nobody to write to
  const link = await privateLink();
  const sent = await sendStaffMail(
    "Your private link to the ABK admin",
    [
      "Open this link once on each phone, tablet or computer you use for the shop, then sign in with your username and password.",
      link,
      "Keep it private and do not forward it. Without it, the admin does not exist for anyone else. If someone else gets it, make a new one in Settings.",
    ],
  );
  if (sent) await setPrivate(db, "linkMailed", mark);
}

/** For the regular sweep: sends the link again when an earlier send failed. */
export async function retryLinkMail(): Promise<void> {
  const owner = await db.query("SELECT 1 FROM accounts WHERE role = 'owner' LIMIT 1");
  if (owner.rows[0]) await mailLink();
}

/** What a device keeps after opening the link. A new link makes the old value useless. */
export async function deviceValue(): Promise<string> {
  return createHmac("sha256", await linkKey()).update("abk-admin-device:v1").digest("base64url");
}

export async function isKnownDevice(value: string | undefined): Promise<boolean> {
  if (!value) return false;
  return same(value, await deviceValue());
}

export async function isLinkKey(value: string): Promise<boolean> {
  return same(value, await linkKey());
}

function same(a: string, b: string): boolean {
  const x = createHash("sha256").update(a).digest();
  const y = createHash("sha256").update(b).digest();
  return timingSafeEqual(x, y);
}

/** Someone else got the link: the old one stops working, and only this device stays known. */
export async function renewLink(ctx: Ctx): Promise<{ device: string }> {
  need(ctx, "settings");
  if (/^[A-Za-z0-9_-]{16,100}$/.test(process.env.ADMIN_LINK_KEY?.trim() ?? "")) throw new AppError("The link is set in Railway (ADMIN_LINK_KEY). Change it there.");
  await tx(async (client) => {
    await setPrivate(client, "linkKey", randomBytes(24).toString("base64url"));
    await logActivity(client, ctx, "New private link", null);
  });
  await mailLink();
  return { device: await deviceValue() };
}

// ── signing in ───────────────────────────────────────────────────────────

export type Session = { id: string; accountId: number; role: Role; name: string; username: string; seenAt: Date };

const tokenHash = (token: string) => createHash("sha256").update(token).digest("base64url");

/** Seconds to wait after `fails` wrong tries in a row: grows, but never past the cap. */
export function slowdown(fails: number, free: number, capSeconds: number): number {
  return fails < free ? 0 : Math.min(capSeconds, 5 * 2 ** Math.min(fails - free, 20));
}

const RULES = {
  ip: { free: 4, cap: 15 * 60 }, // one address: 5 s, 10 s, 20 s … 15 minutes
  user: { free: 12, cap: 60 }, // many addresses at once: at most a minute
  known: { free: 4, cap: 15 * 60 }, // a device that signed in before, on its own count
};
const FORGET_HOURS = 12;

export type SignInResult = { ok: true; token: string; known: string } | { ok: false; waitSeconds: number };

/**
 * A device that signed in once keeps "id.mark". Its wrong tries are counted on
 * their own, so someone guessing from many addresses can slow each other down
 * but never keeps the owner out of the owner's own phone.
 */
const knownMark = async (id: string) => createHmac("sha256", await linkKey()).update(`abk-admin-known:${id}`).digest("base64url");
async function knownDevice(value: string | undefined): Promise<string | null> {
  const [id, mark] = (value ?? "").split(".");
  return id && mark && same(mark, await knownMark(id)) ? id : null;
}

export async function signIn(username: unknown, password: unknown, from: { ip: string | null; device: string; known?: string }, now = new Date()): Promise<SignInResult> {
  const name = (typeof username === "string" ? username : "").trim().toLowerCase().slice(0, 60);
  const pass = typeof password === "string" ? password.slice(0, 200) : "";
  const mine = await knownDevice(from.known);
  const counts = mine ? [{ key: `known:${mine}`, rule: RULES.known }] : [{ key: `ip:${from.ip ?? "unknown"}`, rule: RULES.ip }, { key: `user:${name}`, rule: RULES.user }];
  const keys = counts.map((c) => c.key);
  const id = mine ?? randomBytes(16).toString("base64url");
  const known = `${id}.${await knownMark(id)}`;
  return tx(async (client): Promise<SignInResult> => {
    // One try at a time per address, so a burst of guesses cannot run ahead of the counter.
    for (const k of keys) await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`login:${k}`]);
    const { rows } = await client.query<{ key: string; fails: number; last_at: Date; wait_until: Date | null }>("SELECT key, fails, last_at, wait_until FROM login_slowdown WHERE key = ANY($1)", [keys]);
    const wait = Math.max(0, ...rows.map((r) => (r.wait_until ? Math.ceil((r.wait_until.getTime() - now.getTime()) / 1000) : 0)));
    if (wait > 0) return { ok: false, waitSeconds: wait };

    const found = await client.query<{ id: number; password_hash: string | null }>("SELECT id, password_hash FROM accounts WHERE username = $1 AND active AND role <> 'system'", [name]);
    if (await passwordMatches(pass, found.rows[0]?.password_hash ?? null)) {
      await client.query("DELETE FROM login_slowdown WHERE key = ANY($1)", [keys]);
      return { ok: true, token: await startSession(client, found.rows[0].id, from.device, now), known };
    }
    let next = 0;
    for (const { key, rule } of counts) {
      const r = rows.find((x) => x.key === key);
      const fails = r && now.getTime() - r.last_at.getTime() < FORGET_HOURS * 3_600_000 ? r.fails + 1 : 1;
      const seconds = slowdown(fails, rule.free, rule.cap);
      next = Math.max(next, seconds);
      await client.query(
        "INSERT INTO login_slowdown (key, fails, last_at, wait_until) VALUES ($1,$2,$3,$4) ON CONFLICT (key) DO UPDATE SET fails = excluded.fails, last_at = excluded.last_at, wait_until = excluded.wait_until",
        [key, fails, now, seconds ? new Date(now.getTime() + seconds * 1000) : null],
      );
    }
    return { ok: false, waitSeconds: next };
  });
}

async function startSession(client: Db, accountId: number, device: string, now: Date): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  await client.query("INSERT INTO sessions (token_hash, account_id, device, created_at, last_seen_at) VALUES ($1,$2,$3,$4,$4)", [tokenHash(token), accountId, device.slice(0, 120), now]);
  return token;
}

/** A device unused for this long signs in again. Used at least once a year, it stays signed in. */
const SESSION_DAYS = 400;

export async function readSession(token: string | undefined, now = new Date()): Promise<Session | null> {
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const { rows } = await db.query<{ id: string; account_id: number; role: Role; name: string; username: string; last_seen_at: Date }>(
    `SELECT s.token_hash AS id, s.account_id, a.role, a.display_name AS name, a.username, s.last_seen_at FROM sessions s JOIN accounts a ON a.id = s.account_id
     WHERE s.token_hash = $1 AND s.ended_at IS NULL AND a.active AND s.last_seen_at > $2::timestamptz - make_interval(days => ${SESSION_DAYS})`,
    [tokenHash(token), now],
  );
  const s = rows[0];
  if (!s) return null;
  if (now.getTime() - s.last_seen_at.getTime() > 10 * 60_000) await db.query("UPDATE sessions SET last_seen_at = $2 WHERE token_hash = $1", [s.id, now]);
  return { id: s.id, accountId: s.account_id, role: s.role, name: s.name, username: s.username, seenAt: s.last_seen_at };
}

export async function endSession(sessionId: string): Promise<void> {
  await db.query("UPDATE sessions SET ended_at = now() WHERE token_hash = $1 AND ended_at IS NULL", [sessionId]);
}

export async function endAllSessions(ctx: Ctx): Promise<void> {
  await tx(async (client) => {
    await client.query("UPDATE sessions SET ended_at = $2 WHERE account_id = $1 AND ended_at IS NULL", [ctx.accountId, ctx.now]);
    await logActivity(client, ctx, "Signed out everywhere", null);
  });
}

export async function changePassword(ctx: Ctx, sessionId: string, raw: unknown): Promise<{ ok: true }> {
  const input = asObject(raw);
  const next = newPassword(input.next);
  if (typeof input.again === "string" && input.again !== next) throw new AppError("The two new passwords are not the same.");
  return tx(async (client) => {
    const { rows } = await client.query<{ password_hash: string }>("SELECT password_hash FROM accounts WHERE id = $1 FOR UPDATE", [ctx.accountId]);
    if (!(await passwordMatches(typeof input.current === "string" ? input.current : "", rows[0].password_hash))) throw new AppError("The current password is not right.", "wrong_password");
    await client.query("UPDATE accounts SET password_hash = $2, password_from = 'owner', password_set_at = $3 WHERE id = $1", [ctx.accountId, await hashPassword(next), ctx.now]);
    // Anyone signed in with the old password is out; this device stays.
    await client.query("UPDATE sessions SET ended_at = $3 WHERE account_id = $1 AND token_hash <> $2 AND ended_at IS NULL", [ctx.accountId, sessionId, ctx.now]);
    await logActivity(client, ctx, "Password changed", null);
    return { ok: true };
  });
}

export async function listDevices(ctx: Ctx, sessionId: string) {
  const { rows } = await db.query<{ id: string; device: string; created_at: Date; last_seen_at: Date }>(
    "SELECT token_hash AS id, device, created_at, last_seen_at FROM sessions WHERE account_id = $1 AND ended_at IS NULL ORDER BY last_seen_at DESC LIMIT 50", [ctx.accountId]);
  return rows.map((r) => ({ device: r.device, since: r.created_at.toISOString(), lastSeen: r.last_seen_at.toISOString(), thisOne: r.id === sessionId }));
}

/** "iPhone · Safari": enough to recognise a device in Settings. */
export function deviceName(userAgent: string): string {
  const os = /iPhone/.test(userAgent) ? "iPhone" : /iPad/.test(userAgent) ? "iPad" : /Android/.test(userAgent) ? (/Mobile/.test(userAgent) ? "Android phone" : "Android tablet") : /Windows/.test(userAgent) ? "Windows computer" : /Mac OS X/.test(userAgent) ? "Mac" : "Device";
  const browser = /Edg\//.test(userAgent) ? "Edge" : /SamsungBrowser/.test(userAgent) ? "Samsung Internet" : /(Chrome|CriOS)\//.test(userAgent) ? "Chrome" : /(Firefox|FxiOS)\//.test(userAgent) ? "Firefox" : /Safari\//.test(userAgent) ? "Safari" : "Browser";
  return `${os} · ${browser}`;
}
