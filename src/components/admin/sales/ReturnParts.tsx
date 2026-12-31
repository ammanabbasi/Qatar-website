"use client";

/** The parts of a return, an exchange and a cancelled sale: what comes back, why, and how the money goes back. */

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { MethodPicker, type Paying } from "@/components/admin/PaySheet";
import { formatDh } from "@/components/admin/format";
import { Choice, Notice, Panel, Stepper, TextField, Toggle } from "@/components/admin/ui";
import type { BackLine, Condition, Picks } from "./back";

/**
 * Reads the sale again when the server says it moved on. Only then: reloading
 * on a lost connection would throw away what was typed.
 */
export function useReloadWhenStale(error: { code: string } | null) {
  const router = useRouter();
  useEffect(() => {
    if (error && ["refund_total", "too_many", "total_changed", "owes_first", "saved_before"].includes(error.code)) router.refresh();
  }, [error, router]);
}

export function ComingBack({ lines, picks, onChange }: { lines: BackLine[]; picks: Picks; onChange: (picks: Picks) => void }) {
  return (
    <Panel title="What is coming back?" pad={false}>
      <ul className="divide-y divide-line">
        {lines.filter((l) => l.left > 0).map((l) => {
          const pick = picks[l.id] ?? { qty: 0, condition: "good" as Condition };
          const set = (next: Partial<typeof pick>) => onChange({ ...picks, [l.id]: { ...pick, ...next } });
          return (
            <li key={l.id} className="flex flex-col gap-3 px-4 py-3">
              <div className="flex items-center gap-3">
                <p className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                  <span className="block font-medium">{l.name}</span>
                  <span className="block text-sm text-soft">{l.left === l.qty ? `Sold ${l.qty}` : `${l.left} of ${l.qty} can still come back`}</span>
                </p>
                <Stepper label={`${l.name} coming back`} value={pick.qty} min={0} max={l.left} onChange={(qty) => set({ qty })} />
              </div>
              {pick.qty > 0 && l.notHandedOver && <p className="text-sm font-medium text-bad">Not handed over yet, so nothing goes back on the shelf for the missing ones.</p>}
              {pick.qty > 0 && l.product && (
                <Choice label="Condition" value={pick.condition} onChange={(condition) => set({ condition })} options={[{ value: "good", label: "Good, back on the shelf" }, { value: "damaged", label: "Damaged" }]} />
              )}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function DeliveryToggle({ deliveryDh, checked, onChange }: { deliveryDh: number; checked: boolean; onChange: (on: boolean) => void }) {
  return deliveryDh > 0 ? <Panel><Toggle label="Refund the delivery too" hint={formatDh(deliveryDh)} checked={checked} onChange={onChange} /></Panel> : null;
}

export type Why = { pick: string | null; more: string };
export const noReason: Why = { pick: null, more: "" };
const OTHER = "Something else";
/** The reason as it is saved; empty until there is one. */
export function reasonText(why: Why): string {
  const more = why.more.trim();
  if (!why.pick || why.pick === OTHER) return more;
  return more ? `${why.pick}: ${more}` : why.pick;
}

export function Reason({ value, onChange, choices }: { value: Why; onChange: (why: Why) => void; choices: string[] }) {
  return (
    <div className="flex flex-col gap-3">
      <Choice label="Why?" columns={2} value={value.pick} onChange={(pick) => onChange({ ...value, pick })} options={[...choices, OTHER].map((c) => ({ value: c, label: c }))} />
      <TextField label={value.pick === OTHER || !value.pick ? "What happened" : "More about it"} optional={value.pick !== null && value.pick !== OTHER} value={value.more} onChange={(more) => onChange({ ...value, more })} maxLength={240} />
    </div>
  );
}

/** `unpaidDh`: what they still owe for this sale. That comes off their account first, so there is only something to choose for the rest. */
export function RefundHow({ totalDh, unpaidDh, value, onChange, hasCustomer }: { totalDh: number; unpaidDh: number; value: Paying; onChange: (v: Paying) => void; hasCustomer: boolean }) {
  const debt = Math.min(totalDh, unpaidDh);
  const rest = totalDh - debt;
  return (
    <div className="flex flex-col gap-1.5">
      {debt > 0 && <Notice tone="info" title={`${formatDh(debt)} comes off what they owe`}>They have not paid {rest > 0 ? "that part" : "for this"} yet.{rest === 0 && " Give no money back."}</Notice>}
      {rest > 0 && <p className="font-medium">How does {debt > 0 ? `the other ${formatDh(rest)}` : "the money"} go back?</p>}
      {rest > 0 && <MethodPicker verb="Refund" totalDh={rest} value={value} onChange={onChange}
        limits={{ account: hasCustomer ? { maxDh: Number.MAX_SAFE_INTEGER, hint: "Their account" } : { maxDh: 0, hint: "No customer on this sale" } }} />}
    </div>
  );
}
