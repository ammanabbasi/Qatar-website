"use client";

/** Find a customer by mobile, name or plate, or add a new one with just a mobile number. */

import { useEffect, useState } from "react";
import type { CustomerRow } from "@/lib/admin/services/customers";
import { normaliseMobile } from "@/lib/payments/validate";
import { call } from "./api";
import { formatDh, mobileLabel } from "./format";
import { Button, Notice, Panel, Row, Rows, SearchBox, Sheet, TextField } from "./ui";

/** What a form sends as `customer`: an existing person, or a new mobile number with a name. */
export type PickedCustomer = { id: number; mobile: string; name: string; row: CustomerRow } | { id: null; mobile: string; name: string; row: null };
export const customerInput = (c: PickedCustomer | null) => (c === null ? null : c.id !== null ? { id: c.id } : { mobile: c.mobile, name: c.name });
export const owesText = (c: { owes_dh: number }) => (c.owes_dh > 0 ? `Owes ${formatDh(c.owes_dh)}` : c.owes_dh < 0 ? `We hold ${formatDh(-c.owes_dh)}` : "");

/** `onRemove`: given only when a customer is set and may be taken off again. */
export function CustomerPicker({ open, onClose, onPick, onRemove, title = "Who is the customer?" }: { open: boolean; onClose: () => void; onPick: (customer: PickedCustomer) => void; onRemove?: () => void; title?: string }) {
  return (
    <Sheet open={open} onClose={onClose} title={title}>
      {open && onRemove && <Button icon="close" className="shrink-0" onClick={() => { onRemove(); onClose(); }}>No customer</Button>}
      {open && <Finder onPick={(c) => { onPick(c); onClose(); }} />}
    </Sheet>
  );
}

function Finder({ onPick }: { onPick: (customer: PickedCustomer) => void }) {
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [rows, setRows] = useState<CustomerRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      call("customer.search", { q, limit: 20 }).then((r) => { if (live) { setRows(r); setError(null); } }, (e: Error) => live && setError(e.message));
    }, q ? 200 : 0);
    return () => { live = false; clearTimeout(timer); };
  }, [q]);
  const mobile = normaliseMobile(q);
  const known = mobile !== null && rows?.some((r) => r.mobile === mobile);
  return (
    <>
      <SearchBox label="Mobile, name or plate" value={q} onChange={setQ} placeholder="Mobile, name or plate" autoFocus
        onEnter={() => { const hit = rows?.find((r) => r.mobile === mobile) ?? (rows?.length === 1 ? rows[0] : undefined); if (hit) onPick({ id: hit.id, mobile: hit.mobile, name: hit.name, row: hit }); }} />
      {error && <Notice tone="bad">{error}</Notice>}
      {mobile && rows && !known && (
        <form className="flex flex-col gap-3 rounded-panel border border-line bg-panel p-4" onSubmit={(e) => { e.preventDefault(); onPick({ id: null, mobile, name: name.trim(), row: null }); }}>
          <p className="font-semibold">New customer, {mobileLabel(mobile)}</p>
          <TextField label="Name" optional value={name} onChange={setName} maxLength={120} autoCapitalize="words" />
          <Button type="submit" kind="main">Use this number</Button>
        </form>
      )}
      {rows && rows.length > 0 && (
        <Panel pad={false} title={q ? undefined : "Latest customers"}>
          <Rows>
            {rows.map((r) => <Row key={r.id} onClick={() => onPick({ id: r.id, mobile: r.mobile, name: r.name, row: r })} title={r.name || mobileLabel(r.mobile)} sub={[r.name ? mobileLabel(r.mobile) : "", r.company, r.plates].filter(Boolean).join(", ")} endSub={owesText(r)} />)}
          </Rows>
        </Panel>
      )}
      {rows?.length === 0 && q && !mobile && <p className="text-soft">Nobody matches. Type the full mobile number to add them.</p>}
    </>
  );
}
