/** Expenses, the cash drawer and the end-of-day count. */

import { addDays, logActivity, need, saveKey, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, date, int, oneOf, optInt, optText, text } from "../input";
import { formatDh } from "../money";
import { savedBefore } from "../once";

export const EXPENSE_KINDS = ["Rent", "Salaries", "Electricity & water", "Phone & internet", "Delivery & fuel", "Advertising", "Shop supplies", "Bank & card fees", "Government fees", "Other"] as const;

export async function addExpense(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const category = oneOf(input.category, EXPENSE_KINDS, "what it was for");
  const amount = int(input.amountDh, "the amount", 1);
  const method = oneOf(input.method, ["cash", "card", "bank"] as const, "how you paid");
  const day = input.day ? date(input.day, "the date") : shopDay(ctx.now);
  if (day > shopDay(ctx.now)) throw new AppError("The date is in the future.");
  const paidTo = optText(input.paidTo, 120);
  const note = optText(input.note, 500);
  return tx(async (client) => {
    if (await savedBefore(client, key, input)) return (await client.query<{ id: number }>("SELECT id FROM expenses WHERE key = $1", [key])).rows[0];
    const { rows } = await client.query<{ id: number }>(
      "INSERT INTO expenses (key, category, amount_dh, method, paid_to, note, day, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id",
      [key, category, amount, method, paidTo, note, day, ctx.now, ctx.accountId],
    );
    await client.query("INSERT INTO payments (kind, method, amount_dh, expense_id, note, day, at, created_by) VALUES ('expense',$1,$2,$3,$4,$5,$6,$7)", [
      method, -amount, rows[0].id, category, day, ctx.now, ctx.accountId,
    ]);
    await logActivity(client, ctx, "Expense", category, { amount: formatDh(amount), method });
    return { id: rows[0].id };
  });
}

/** Entered by mistake: it stays on record as cancelled and the money goes back where it came from. */
export async function cancelExpense(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const id = int(input.id, "the expense", 1);
  const reason = text(input.reason, "the reason", 300);
  return tx(async (client) => {
    const { rows } = await client.query<{ category: string; amount_dh: number; method: string; day: string }>(
      "UPDATE expenses SET void_at = $2, void_reason = $3, void_by = $4 WHERE id = $1 AND void_at IS NULL RETURNING category, amount_dh, method, day",
      [id, ctx.now, reason, ctx.accountId],
    );
    const e = rows[0];
    if (!e) throw new AppError("This expense is already cancelled.");
    await client.query("INSERT INTO payments (kind, method, amount_dh, expense_id, note, day, at, created_by) VALUES ('expense_void',$1,$2,$3,$4,$5,$6,$7)", [
      e.method, e.amount_dh, id, reason, e.day, ctx.now, ctx.accountId,
    ]);
    await logActivity(client, ctx, "Expense cancelled", e.category, { amount: formatDh(e.amount_dh), reason });
    return { ok: true };
  });
}

export type ExpenseRow = { id: number; day: string; category: string; amount_dh: number; method: string; paid_to: string | null; note: string | null; void_reason: string | null };

export async function listExpenses(ctx: Ctx, from: string, to: string): Promise<ExpenseRow[]> {
  need(ctx, "money");
  const { rows } = await db.query<ExpenseRow>(
    "SELECT id, day, category, amount_dh, method, paid_to, note, void_reason FROM expenses WHERE day BETWEEN $1 AND $2 ORDER BY day DESC, id DESC", [date(from, "the start"), date(to, "the end")]);
  return rows;
}

// ── the cash drawer ──────────────────────────────────────────────────────

/**
 * What should be in the drawer: the float it started with, every cash
 * movement since, the differences already found, less what was taken out.
 * Worked out from the whole history each time, so nothing can slip between
 * two counts.
 */
async function drawer(client: Db): Promise<{ started: boolean; expected_dh: number; last_day: string | null; last_at: Date | null; last_left_dh: number | null }> {
  const { rows } = await client.query<{ first: number | null; cash: number; adjust: number; last_day: string | null; last_at: Date | null; last_left_dh: number | null }>(
    `SELECT (SELECT opening_dh FROM cash_counts ORDER BY id LIMIT 1) AS first,
       (SELECT coalesce(sum(amount_dh),0)::bigint FROM payments WHERE method = 'cash') AS cash,
       (SELECT coalesce(sum(difference_dh - taken_out_dh),0)::bigint FROM cash_counts) AS adjust,
       l.day AS last_day, l.at AS last_at, l.left_dh AS last_left_dh
     FROM (SELECT 1) one LEFT JOIN LATERAL (SELECT day, at, left_dh FROM cash_counts ORDER BY id DESC LIMIT 1) l ON true`,
  );
  const r = rows[0];
  return { started: r.first !== null, expected_dh: (r.first ?? 0) + r.cash + r.adjust, last_day: r.last_day, last_at: r.last_at, last_left_dh: r.last_left_dh };
}

const MOVES = `
  SELECT coalesce(sum(amount_dh) FILTER (WHERE kind = 'sale'),0)::bigint AS sales,
    coalesce(sum(amount_dh) FILTER (WHERE kind = 'refund'),0)::bigint AS refunds,
    coalesce(sum(amount_dh) FILTER (WHERE kind = 'account_payment'),0)::bigint AS account,
    coalesce(sum(amount_dh) FILTER (WHERE kind IN ('expense','expense_void')),0)::bigint AS expenses,
    coalesce(sum(amount_dh) FILTER (WHERE kind = 'supplier_payment'),0)::bigint AS suppliers,
    coalesce(sum(amount_dh) FILTER (WHERE kind IN ('cash_in','cash_out')),0)::bigint AS moved
  FROM payments WHERE method = 'cash'`;
export type CashMoves = { sales: number; refunds: number; account: number; expenses: number; suppliers: number; moved: number };

/**
 * The day a count made now is for. Just after midnight it is still last
 * evening's, unless cash has already moved today or that day was counted.
 */
async function countDay(client: Db, now: Date): Promise<string> {
  const today = shopDay(now);
  // Before 05:00 in Qatar, the shop's time is still on the same day five hours back.
  if (shopDay(new Date(now.getTime() - 5 * 60 * 60 * 1000)) === today) return today;
  const yesterday = addDays(today, -1);
  const { rows } = await client.query<{ today_counts: boolean }>(
    "SELECT EXISTS (SELECT 1 FROM payments WHERE method = 'cash' AND day = $1) OR EXISTS (SELECT 1 FROM cash_counts WHERE day = $2) AS today_counts", [today, yesterday]);
  return rows[0].today_counts ? today : yesterday;
}

/** For the Close the day screen: what should be in the drawer and why. */
export async function dayCloseView(ctx: Ctx) {
  need(ctx, "money");
  const d = await drawer(db);
  const [day, moves, counts] = await Promise.all([
    countDay(db, ctx.now),
    db.query<CashMoves>(`${MOVES} AND ($1::timestamptz IS NULL OR at > $1)`, [d.last_at]),
    db.query<{ id: number; day: string; at: Date; expected_dh: number; counted_dh: number; difference_dh: number; taken_out_dh: number; left_dh: number; note: string | null }>(
      "SELECT id, day, at, expected_dh, counted_dh, difference_dh, taken_out_dh, left_dh, note FROM cash_counts ORDER BY id DESC LIMIT 60"),
  ]);
  return {
    today: shopDay(ctx.now), day, started: d.started, expectedDh: d.expected_dh, lastDay: d.last_day, lastLeftDh: d.last_left_dh, moves: moves.rows[0],
    counts: counts.rows.map((c) => ({ ...c, at: c.at.toISOString() })),
  };
}
export type DayCloseView = Awaited<ReturnType<typeof dayCloseView>>;

export async function closeDay(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const counted = int(input.countedDh, "the cash you counted");
  const takenOut = optInt(input.takenOutDh, "the cash you take out") ?? 0;
  const note = optText(input.note, 500);
  if (takenOut > counted) throw new AppError("You cannot take out more than you counted.");
  return tx(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(hashtext('cash-count'))");
    if (await savedBefore(client, key, input)) return { differenceDh: (await client.query<{ n: number }>("SELECT difference_dh AS n FROM cash_counts WHERE key = $1", [key])).rows[0].n };
    const d = await drawer(client);
    // The very first count: the float the shop already had in the drawer.
    const float = d.started ? 0 : (optInt(input.openingDh, "the cash the drawer started with") ?? 0);
    const expected = d.expected_dh + float;
    const shown = optInt(input.expectedDh, "the expected cash", -1_000_000_000);
    if (shown !== null && shown !== d.expected_dh) throw new AppError(`Cash moved while you counted. The drawer should now have ${formatDh(expected)}.`, "changed", { expectedDh: d.expected_dh });
    const moves = await client.query<CashMoves>(`${MOVES} AND ($1::timestamptz IS NULL OR at > $1)`, [d.last_at]);
    const day = await countDay(client, ctx.now);
    const last = await client.query<{ id: number }>("SELECT coalesce(max(id),0)::bigint AS id FROM payments");
    const difference = counted - expected;
    if (difference !== 0 && !note) throw new AppError(`The drawer is ${formatDh(Math.abs(difference))} ${difference < 0 ? "short" : "over"}. Add a short note about why.`, "needs_note", { differenceDh: difference });
    await client.query(
      `INSERT INTO cash_counts (key, day, opening_dh, expected_dh, counted_dh, difference_dh, taken_out_dh, left_dh, note, summary, last_payment_id, at, created_by) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)`,
      [key, day, d.started ? d.last_left_dh : float, expected, counted, difference, takenOut, counted - takenOut, note, JSON.stringify(moves.rows[0]), last.rows[0].id, ctx.now, ctx.accountId],
    );
    await logActivity(client, ctx, "Day closed", day, { counted: formatDh(counted), difference: formatDh(difference) });
    return { differenceDh: difference };
  });
}

/** Cash put into the drawer or taken out between counts (change from the bank, cash to the owner). */
export async function moveCash(ctx: Ctx, raw: unknown) {
  need(ctx, "money");
  const input = asObject(raw);
  const key = saveKey(input.key);
  const kind = oneOf(input.kind, ["cash_in", "cash_out"] as const, "in or out");
  const amount = int(input.amountDh, "the amount", 1);
  const why = text(input.note, "why", 300);
  return tx(async (client) => {
    if (await savedBefore(client, key, input)) return { ok: true };
    await client.query("INSERT INTO payments (kind, method, amount_dh, note, key, day, at, created_by) VALUES ($1,'cash',$2,$3,$4,$5,$6,$7)", [
      kind, kind === "cash_in" ? amount : -amount, why, key, shopDay(ctx.now), ctx.now, ctx.accountId,
    ]);
    await logActivity(client, ctx, kind === "cash_in" ? "Cash put in" : "Cash taken out", null, { amount: formatDh(amount), why });
    return { ok: true };
  });
}
