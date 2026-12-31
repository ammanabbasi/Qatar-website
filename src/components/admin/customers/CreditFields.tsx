"use client";

/** Credit is money lent, so it says in plain words what switching it on allows. Owner only. */

import { MoneyField, Toggle } from "../ui";

export function CreditFields({ on, onToggle, limit, onLimit, error }: { on: boolean; onToggle: (on: boolean) => void; limit: string; onLimit: (limit: string) => void; error?: string | null }) {
  return (
    <>
      <Toggle label="Can buy now and pay later" hint="They take the goods and the amount waits on their account until they pay." checked={on} onChange={onToggle} />
      {on && <MoneyField label="Most they may owe" hint="A sale that would take them over this is refused." value={limit} onChange={onLimit} error={error} />}
    </>
  );
}
