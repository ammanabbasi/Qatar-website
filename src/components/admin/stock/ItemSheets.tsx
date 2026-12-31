"use client";

/** The small jobs on one item: damaged, price, cost, low-stock level. */

import { useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { latinDigits, parseAmount } from "../format";
import { ActionError, Button, Choice, CountField, MoneyField, Notice, parseCount, Sheet, TextField, toast, Toggle, typedAmount, useAction, useSaveKey } from "../ui";
import { cmOf } from "./words";

type SheetProps = { item: ItemRow; open: boolean; onClose: () => void; onSaved: () => void };

export function DamageSheet({ item, open, onClose, onSaved, onCount }: SheetProps & { onCount: () => void }) {
  const film = item.unit === "film";
  const [reason, setReason] = useState<"damaged" | "own_use">("damaged");
  const [packs, setPacks] = useState("");
  const [metres, setMetres] = useState("");
  const [note, setNote] = useState("");
  const save = useAction("stock.writeoff");
  const [key, renew] = useSaveKey();
  const qty = packs.trim() === "" ? 0 : parseCount(packs);
  const cm = metres.trim() === "" ? 0 : cmOf(metres);
  const ready = qty !== null && cm !== null && (qty > 0 || cm > 0) && note.trim() !== "";
  const submit = async () => {
    if (!ready) return;
    if (!(await save.run({ key: key(), variantId: item.id, reason, qty, ...(film ? { looseCm: cm } : {}), note }))) return;
    renew();
    toast(reason === "damaged" ? "Damaged stock taken off" : "Shop use taken off");
    onSaved();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Damaged or used"
      footer={item.counted
        ? <Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={submit}>Take off the shelf</Button>
        : <Button kind="main" size="lg" full onClick={onCount}>Count it first</Button>}>
      {!item.counted ? <Notice tone="gold">This item has not been counted yet. Count it, then you can take damaged ones off.</Notice> : (
        <>
          <Choice label="What happened to it?" value={reason} onChange={setReason} options={[{ value: "damaged", label: "Damaged" }, { value: "own_use", label: "Used in the shop" }]} />
          {film ? (
            <div className="grid grid-cols-2 gap-3">
              <CountField autoFocus label="Full rolls" value={packs} onChange={setPacks} />
              <TextField label="Loose metres" value={metres} onChange={(v) => setMetres(latinDigits(v))} inputMode="decimal" error={cm === null ? "Type metres like 4 or 4.5" : null} />
            </div>
          ) : <CountField autoFocus label="How many?" value={packs} onChange={setPacks} />}
          <TextField label="A short note" hint={reason === "damaged" ? "For example: bottle leaked in the box" : "For example: used to wash a customer car"} value={note} onChange={setNote} maxLength={300} />
          <ActionError error={save.error} />
        </>
      )}
    </Sheet>
  );
}

export function PriceSheet({ item, open, onClose, onSaved }: SheetProps) {
  const [price, setPrice] = useState(typedAmount(item.price_dh));
  const save = useAction("product.price");
  const priceDh = parseAmount(price);
  const submit = async () => {
    if (priceDh === null) return;
    if (!(await save.run({ variantId: item.id, priceDh }))) return;
    toast("Price saved");
    onSaved();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Change price" footer={<Button kind="main" size="lg" full busy={save.busy} disabled={priceDh === null} onClick={submit}>Save price</Button>}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <MoneyField autoFocus label={item.unit === "film" ? "Price of one roll" : "Price"} hint="The website shows the new price within a minute." value={price} onChange={setPrice} />
      </form>
      <ActionError error={save.error} />
    </Sheet>
  );
}

export function CostSheet({ item, open, onClose, onSaved }: SheetProps) {
  // The goods on the shelf have a cost already: only the sales made before it was known are missing theirs.
  const pastOnly = item.cost_known && item.on_hand > 0;
  const [cost, setCost] = useState(pastOnly ? typedAmount(item.avg_cost_dh) : "");
  const [fill, setFill] = useState(true);
  const save = useAction("stock.cost");
  const packCostDh = parseAmount(cost);
  const submit = async () => {
    if (packCostDh === null) return;
    const done = await save.run({ variantId: item.id, packCostDh, fillSales: fill });
    if (!done) return;
    toast(done.filled ? `Cost saved and added to ${done.filled} past sale${done.filled === 1 ? "" : "s"}` : "Cost saved");
    onSaved();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Set the cost" footer={<Button kind="main" size="lg" full busy={save.busy} disabled={packCostDh === null} onClick={submit}>Save cost</Button>}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <MoneyField autoFocus label={item.unit === "film" ? "What did one roll cost you?" : "What did one cost you?"} value={cost} onChange={setCost} />
      </form>
      {pastOnly
        ? <p className="text-soft">For {item.no_cost_sales} past sale{item.no_cost_sales === 1 ? "" : "s"} with no cost. What is on the shelf keeps its own cost.</p>
        : <Toggle label="Also use it for past sales" hint="Sales of this item with no cost get this one, so their profit is right." checked={fill} onChange={setFill} />}
      <ActionError error={save.error} />
    </Sheet>
  );
}

export function LowSheet({ item, open, onClose, onSaved }: SheetProps) {
  const [level, setLevel] = useState(item.low_level === null ? "" : String(item.low_level));
  const save = useAction("stock.low");
  const lowLevel = level.trim() === "" ? null : parseCount(level);
  const submit = async () => {
    if (!(await save.run({ variantId: item.id, lowLevel }))) return;
    toast("Low-stock level saved");
    onSaved();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Low-stock level" footer={<Button kind="main" size="lg" full busy={save.busy} onClick={submit}>Save level</Button>}>
      <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <CountField autoFocus label={item.unit === "film" ? "Call it low when this many rolls are left" : "Call it low when this many are left"} hint="Leave empty to use the shop's usual level." value={level} onChange={setLevel} />
      </form>
      <ActionError error={save.error} />
    </Sheet>
  );
}
