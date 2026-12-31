"use client";

/**
 * Taking (or giving back) money. The usual case is two taps: open, confirm.
 * Used by the sell screen, exchanges, PPF jobs and refunds, so paying always
 * looks the same.
 */

import { useState } from "react";
import type { CustomerRow } from "@/lib/admin/services/customers";
import { formatAmount, formatDh, METHOD, parseAmount } from "./format";
import { ActionError, Button, MoneyField, Notice, Sheet, TextField, typedAmount } from "./ui";

export type PayMethod = "cash" | "card" | "bank" | "sadad" | "account";
export type Payment = { method: PayMethod; amountDh: number; reference?: string };
const METHODS: PayMethod[] = ["cash", "card", "bank", "sadad", "account"];

/** How much this customer can put on account right now: their limit less what they owe, or money already paid in advance. */
export function accountRoom(c: Pick<CustomerRow, "credit_on" | "credit_limit_dh" | "owes_dh"> | null): number {
  return c ? Math.max(0, (c.credit_on ? c.credit_limit_dh : 0) - c.owes_dh) : 0;
}

/**
 * Pick one way to pay, or split it. Reports the payments, or null while they
 * do not add up to the total.
 */
export function MethodPicker({ totalDh, value, onChange, limits = {}, verb = "Pay" }: {
  totalDh: number;
  value: { split: boolean; method: PayMethod; amounts: Partial<Record<PayMethod, string>>; reference: string };
  onChange: (v: { split: boolean; method: PayMethod; amounts: Partial<Record<PayMethod, string>>; reference: string }) => void;
  /** For a method that is limited or not possible: the most it can take, and why. */
  limits?: Partial<Record<PayMethod, { maxDh: number; hint: string }>>;
  verb?: string;
}) {
  const used = METHODS.reduce((a, m) => a + (parseAmount(value.amounts[m] ?? "") ?? 0), 0);
  const left = totalDh - used;
  const possible = (m: PayMethod) => (limits[m] ? limits[m].maxDh >= (value.split ? 1 : totalDh) : true);
  return (
    <div className="flex flex-col gap-4">
      {!value.split ? (
        <div role="radiogroup" aria-label="How" className="grid grid-cols-2 gap-2">
          {METHODS.map((m) => (
            <button key={m} type="button" role="radio" aria-checked={value.method === m} disabled={!possible(m)} onClick={() => onChange({ ...value, method: m })}
              className="flex min-h-16 flex-col items-center justify-center rounded-key border border-line bg-panel px-2 py-2 text-lg font-semibold aria-checked:border-ink aria-checked:bg-ink aria-checked:text-white disabled:opacity-45">
              {METHOD[m]}
              {limits[m]?.hint && <span className="text-sm font-normal opacity-80">{limits[m].hint}</span>}
            </button>
          ))}
          <button type="button" onClick={() => onChange({ ...value, split: true, amounts: {} })} className="min-h-16 rounded-key border border-dashed border-[#b9c0ca] px-2 text-lg font-semibold hover:bg-sunk">Split it</button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {METHODS.filter((m) => possible(m) || value.amounts[m]).map((m) => (
            <div key={m} className="flex items-end gap-2">
              <div className="min-w-0 flex-1"><MoneyField label={METHOD[m]} hint={limits[m]?.hint} value={value.amounts[m] ?? ""} onChange={(t) => onChange({ ...value, amounts: { ...value.amounts, [m]: t } })} /></div>
              {left > 0 && <Button size="sm" className="mb-1" onClick={() => {
                const have = parseAmount(value.amounts[m] ?? "") ?? 0;
                const most = limits[m] ? limits[m].maxDh : Infinity;
                onChange({ ...value, amounts: { ...value.amounts, [m]: typedAmount(Math.min(have + left, most)) } });
              }}>+ {formatAmount(left)}</Button>}
            </div>
          ))}
          <p aria-live="polite" className={left === 0 ? "font-semibold text-good" : "font-semibold text-bad"}>{left === 0 ? "Adds up." : left > 0 ? `${formatDh(left)} still to ${verb.toLowerCase()}` : `${formatDh(-left)} too much`}</p>
          <Button kind="quiet" onClick={() => onChange({ ...value, split: false, amounts: {} })}>Do not split</Button>
        </div>
      )}
      {(value.split ? parseAmount(value.amounts.bank ?? "") : value.method === "bank") ? <TextField label="Transfer reference" optional value={value.reference} onChange={(reference) => onChange({ ...value, reference })} maxLength={80} /> : null}
    </div>
  );
}

export const startPaying = (method: PayMethod = "cash") => ({ split: false, method, amounts: {} as Partial<Record<PayMethod, string>>, reference: "" });
export type Paying = ReturnType<typeof startPaying>;

/** What to send as `payments` or `refunds`; null while it does not add up. */
export function paymentsOf(v: Paying, totalDh: number): Payment[] | null {
  if (totalDh === 0) return [];
  const ref = v.reference.trim();
  const list: Payment[] = v.split ? METHODS.map((m) => ({ method: m, amountDh: parseAmount(v.amounts[m] ?? "") ?? 0 })).filter((p) => p.amountDh > 0) : [{ method: v.method, amountDh: totalDh }];
  if (list.reduce((a, p) => a + p.amountDh, 0) !== totalDh) return null;
  return list.map((p) => (p.method === "bank" && ref ? { ...p, reference: ref } : p));
}

/** Notes a customer is likely to hand over for this amount. */
function notesFor(dh: number): number[] {
  return [5000, 10000, 20000, 50000].map((n) => Math.ceil(dh / n) * n).filter((n, i, all) => n > dh && all.indexOf(n) === i).slice(0, 4);
}

export function PaySheet({ open, onClose, totalDh, customer, onPay, busy, error, title = "Take payment", finish = "Finish sale", start = "cash" }: {
  open: boolean; onClose: () => void; totalDh: number;
  /** The chosen customer, for "On account". Null: nobody chosen. */
  customer: Pick<CustomerRow, "credit_on" | "credit_limit_dh" | "owes_dh"> | null;
  onPay: (payments: Payment[], cashGivenDh?: number) => void; busy: boolean; error?: { message: string } | null; title?: string; finish?: string; start?: PayMethod;
}) {
  const [how, setHow] = useState<Paying>(() => startPaying(start));
  const [given, setGiven] = useState("");
  const payments = paymentsOf(how, totalDh);
  const cash = payments?.find((p) => p.method === "cash")?.amountDh ?? 0;
  const givenDh = given.trim() === "" ? null : parseAmount(given);
  const change = cash > 0 && givenDh !== null ? givenDh - cash : null;
  const room = accountRoom(customer);
  const account = customer === null ? { maxDh: 0, hint: "Add the customer first" }
    : !how.split && room > 0 && room < totalDh ? { maxDh: room, hint: `Only ${formatDh(room)}, split it` }
    : customer.owes_dh < 0 ? { maxDh: room, hint: `${formatDh(room)} available` }
    : customer.credit_on ? { maxDh: room, hint: `${formatDh(room)} left` } : { maxDh: 0, hint: "Pay later is off" };
  const ready = payments !== null && (change === null || change >= 0) && !(given.trim() !== "" && givenDh === null);
  const words = totalDh === 0 ? finish : !how.split && payments ? (how.method === "account" ? `Put ${formatDh(totalDh)} on account` : `${finish}, ${METHOD[how.method].toLowerCase()}`) : finish;
  return (
    <Sheet open={open} onClose={onClose} title={title} footer={<Button kind="main" size="lg" full busy={busy} disabled={!ready} onClick={() => payments && onPay(payments, change !== null ? givenDh! : undefined)}>{words}</Button>}>
      <p className="text-4xl font-bold tabular-nums">{formatDh(totalDh)}</p>
      {totalDh > 0 && <MethodPicker totalDh={totalDh} value={how} onChange={setHow} limits={{ account }} />}
      {cash > 0 && (
        <div className="flex flex-col gap-2">
          <MoneyField label="Cash given" optional hint="To work out the change." value={given} onChange={setGiven} />
          <div className="flex flex-wrap gap-2">{notesFor(cash).map((n) => <Button key={n} size="sm" onClick={() => setGiven(typedAmount(n))}>{formatAmount(n)}</Button>)}</div>
          {change !== null && (change >= 0 ? <Notice tone="good" title={`Change: ${formatDh(change)}`} /> : <Notice tone="gold">{formatDh(-change)} short.</Notice>)}
        </div>
      )}
      <ActionError error={error} />
    </Sheet>
  );
}
