"use client";

/** The small sheets of the sell screen: price, discount, delivery, note, an item not in the list, and a quote. */

import { useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { DELIVERY } from "@/lib/pricing";
import { CustomerPicker, customerInput, type PickedCustomer } from "../CustomerPicker";
import { formatDh, itemLabel, latinDigits, mobileLabel, parseAmount, today } from "../format";
import { ActionError, Button, Choice, CountField, Field, MoneyField, parseCount, Sheet, TextField, typedAmount, useAction, useSaveKey } from "../ui";
import { basketInput, type Basket, type Discount, type Line, type Priced } from "./basket";

type Base = { open: boolean; onClose: () => void };
const Save = ({ children, ...p }: { children: string; disabled?: boolean; busy?: boolean; onClick: () => void }) => <Button kind="main" size="lg" full {...p}>{children}</Button>;

export function PriceSheet({ open, onClose, line, item, onSave }: Base & { line: Line; item: ItemRow | null; onSave: (line: Line) => void }) {
  const [typed, setTyped] = useState(typedAmount(line.unitDh ?? item?.price_dh));
  const dh = parseAmount(typed);
  const save = () => {
    if (dh === null) return;
    onSave(line.variantId === null ? { ...line, unitDh: dh } : dh === item?.price_dh ? { variantId: line.variantId, qty: line.qty } : { ...line, unitDh: dh });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Price for this sale" footer={<Save disabled={dh === null} onClick={save}>Use this price</Save>}>
      <p className="font-medium">{line.variantId === null ? line.name : item ? itemLabel(item) : ""}</p>
      <MoneyField label="Price for each" hint={item?.price_dh != null ? `The usual price is ${formatDh(item.price_dh)}. It does not change.` : "This item has no price yet. The one you type is for this sale only."} value={typed} onChange={setTyped} autoFocus onFocus={(e) => e.target.select()} onKeyDown={(e) => { if (e.key === "Enter") save(); }} />
    </Sheet>
  );
}

export function DiscountSheet(p: Base & { value: Discount; subtotalDh: number; may: boolean; onSave: (d: Discount) => void }) {
  return <Sheet open={p.open} onClose={p.onClose} title="Discount" footer={undefined}>{p.open && <DiscountForm {...p} />}</Sheet>;
}
function DiscountForm({ value, subtotalDh, may, onSave, onClose }: Base & { value: Discount; subtotalDh: number; may: boolean; onSave: (d: Discount) => void }) {
  const [type, setType] = useState<Discount["type"]>(value.type === "none" ? "percent" : value.type);
  const [percent, setPercent] = useState(value.type === "percent" ? String(value.value / 100) : "");
  const [amount, setAmount] = useState(value.type === "amount" ? typedAmount(value.value) : "");
  // "12.5" → 1250, without passing through a fraction.
  const bp = parseAmount(percent);
  const dh = parseAmount(amount);
  const next: Discount | null = type === "website" || type === "none" ? { type } : type === "percent" ? (bp !== null && bp <= 10_000 ? { type, value: bp } : null) : dh !== null && dh <= subtotalDh ? { type, value: dh } : null;
  return (
    <>
      <Choice label="What kind" value={type} onChange={setType} columns={2} options={[{ value: "percent", label: "Percent", disabled: !may }, { value: "amount", label: "Amount", disabled: !may }, { value: "website", label: "Website offer" }, { value: "none", label: "No discount" }]} />
      {type === "percent" && (
        <>
          <div className="flex gap-2">{[5, 10, 15, 20].map((n) => <Button key={n} className="flex-1" onClick={() => setPercent(String(n))}>{n}%</Button>)}</div>
          <Field label="Percent off" error={percent !== "" && next === null ? "Type a number from 0 to 100" : null}>{(a) => <input {...a} inputMode="decimal" value={percent} onChange={(e) => setPercent(latinDigits(e.target.value))} autoComplete="off" />}</Field>
        </>
      )}
      {type === "amount" && <MoneyField label="Amount off" value={amount} onChange={setAmount} error={dh !== null && dh > subtotalDh ? "More than the items cost" : null} />}
      {type === "website" && <p className="text-soft">The same offer as the website: it depends on the total of the items.</p>}
      <Button kind="main" size="lg" full disabled={next === null} onClick={() => { if (next) { onSave(next); onClose(); } }}>Use this</Button>
    </>
  );
}

export function DeliverySheet(p: Base & { value: number | "website"; onSave: (v: number | "website") => void }) {
  return <Sheet open={p.open} onClose={p.onClose} title="Delivery">{p.open && <DeliveryForm {...p} />}</Sheet>;
}
function DeliveryForm({ value, onSave, onClose }: Base & { value: number | "website"; onSave: (v: number | "website") => void }) {
  const [kind, setKind] = useState<"none" | "website" | "own">(value === "website" ? "website" : value === 0 ? "none" : "own");
  const [typed, setTyped] = useState(typeof value === "number" && value > 0 ? typedAmount(value) : "");
  const dh = parseAmount(typed);
  return (
    <>
      <Choice label="Delivery fee" value={kind} onChange={setKind} options={[{ value: "none", label: "No delivery" }, { value: "website", label: "As the website" }, { value: "own", label: "Other" }]} columns={3} />
      {kind === "website" && <p className="text-soft">QAR {DELIVERY.feeQar}, free from QAR {DELIVERY.freeThresholdQar}.</p>}
      {kind === "own" && <MoneyField label="Fee" value={typed} onChange={setTyped} autoFocus />}
      <Button kind="main" size="lg" full disabled={kind === "own" && dh === null} onClick={() => { onSave(kind === "website" ? "website" : kind === "none" ? 0 : dh!); onClose(); }}>Use this</Button>
    </>
  );
}

export function NoteSheet(p: Base & { value: string; onSave: (v: string) => void }) {
  return <Sheet open={p.open} onClose={p.onClose} title="Note">{p.open && <NoteForm {...p} />}</Sheet>;
}
function NoteForm({ value, onSave, onClose }: Base & { value: string; onSave: (v: string) => void }) {
  const [note, setNote] = useState(value);
  return (
    <>
      <TextField label="Note for this sale" hint="Only you see it, not the customer." rows={3} value={note} onChange={setNote} maxLength={500} />
      <Button kind="main" size="lg" full onClick={() => { onSave(note); onClose(); }}>Keep the note</Button>
    </>
  );
}

export function OtherSheet(p: Base & { costs: boolean; onSave: (line: Line) => void }) {
  return <Sheet open={p.open} onClose={p.onClose} title="Something not in the list">{p.open && <OtherForm {...p} />}</Sheet>;
}
function OtherForm({ costs, onSave, onClose }: Base & { costs: boolean; onSave: (line: Line) => void }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const [cost, setCost] = useState("");
  const [qty, setQty] = useState("1");
  const dh = parseAmount(price);
  const n = parseCount(qty);
  const ready = name.trim() !== "" && dh !== null && n !== null && n > 0 && (cost.trim() === "" || parseAmount(cost) !== null);
  return (
    <>
      <TextField label="What is it" placeholder="Polishing, a used machine" value={name} onChange={setName} maxLength={160} autoFocus />
      <div className="grid grid-cols-[1fr_7rem] gap-3"><MoneyField label="Price for each" value={price} onChange={setPrice} /><CountField label="How many" value={qty} onChange={setQty} /></div>
      {costs && <MoneyField label="What they all cost you" optional hint="For your profit. Leave it empty if you do not know." value={cost} onChange={setCost} />}
      <Button kind="main" size="lg" full disabled={!ready} onClick={() => { onSave({ variantId: null, name: name.trim(), qty: n!, unitDh: dh!, costDh: parseAmount(cost) }); onClose(); }}>Add to basket</Button>
    </>
  );
}

export function QuoteSheet(p: Base & { basket: Basket; priced: Priced; onSaved: (id: number) => void }) {
  return <Sheet open={p.open} onClose={p.onClose} title="Save as a quote">{p.open && <QuoteForm {...p} />}</Sheet>;
}
function QuoteForm({ basket, priced, onSaved }: Base & { basket: Basket; priced: Priced; onSaved: (id: number) => void }) {
  const save = useAction("quote.save");
  const [key] = useSaveKey();
  const [customer, setCustomer] = useState<PickedCustomer | null>(basket.customer);
  const [until, setUntil] = useState(() => today(new Date(Date.now() + 14 * 86_400_000)));
  const [picking, setPicking] = useState(false);
  return (
    <>
      <p className="text-3xl font-bold tabular-nums">{formatDh(priced.totalDh)}</p>
      <div className="flex items-center justify-between gap-3">
        <p className="font-medium">{customer ? customer.name || mobileLabel(customer.mobile) : "No customer yet"}</p>
        <Button size="sm" onClick={() => setPicking(true)}>{customer ? "Change" : "Add the customer"}</Button>
      </div>
      <TextField label="Good until" type="date" min={today()} value={until} onChange={setUntil} />
      <p className="text-soft">Nothing leaves the stock. You can turn the quote into a sale with one tap.</p>
      <ActionError error={save.error} />
      <Button kind="main" size="lg" full busy={save.busy} onClick={async () => {
        const done = await save.run({ ...basketInput(basket, priced), key: key(), customer: customerInput(customer), validUntil: until || null });
        if (done) onSaved(done.id);
      }}>Save quote</Button>
      <CustomerPicker open={picking} onClose={() => setPicking(false)} onPick={setCustomer} onRemove={customer ? () => setCustomer(null) : undefined} />
    </>
  );
}
