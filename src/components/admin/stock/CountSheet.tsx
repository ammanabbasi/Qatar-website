"use client";

/**
 * "How many are on the shelf?" for one item. Used on the item's page and on
 * the walk along the shelf. A change of item empties it.
 */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { itemLabel, latinDigits, parseAmount } from "../format";
import { ScanSheet } from "../Scanner";
import { ActionError, Button, CountField, MoneyField, Notice, parseCount, Sheet, TextField, Thumb, toast, useAction } from "../ui";
import { cmOf, stockWords } from "./words";

export function CountSheet({ item, open, onClose, onSaved, onSkip, offered, onBarcodeSaved, walking, showCost }: {
  item: ItemRow; open: boolean; onClose: () => void; onSaved: () => void;
  /** Walking the shelf: saving moves on to the next item, and a missing barcode can be scanned. */
  walking?: boolean; showCost: boolean;
  /** Moves on without saving. */
  onSkip?: () => void;
  /** A barcode that was scanned and belongs to no item yet. */
  offered?: string | null; onBarcodeSaved?: () => void;
}) {
  const router = useRouter();
  const film = item.unit === "film";
  const [packs, setPacks] = useState("");
  const [metres, setMetres] = useState("");
  const [cost, setCost] = useState("");
  const [scan, setScan] = useState(false);
  const [barcode, setBarcode] = useState<string | null>(null);
  const save = useAction("stock.count");
  const code = useAction("product.barcode");
  const form = useRef<HTMLFormElement>(null);

  const rolls = packs.trim() === "" ? 0 : parseCount(packs);
  const cm = metres.trim() === "" ? 0 : cmOf(metres);
  const typed = packs.trim() !== "" || metres.trim() !== "";
  const counted = typed && rolls !== null && cm !== null ? rolls * item.pack_base + cm : null;
  const differs = item.counted && counted !== null && counted !== item.on_hand;
  const costDh = cost.trim() === "" ? null : parseAmount(cost);
  const ready = counted !== null && (cost.trim() === "" || costDh !== null);
  const askCost = showCost && !item.counted && !item.cost_known;

  // The walk keeps this sheet, and so the phone's number pad, open from item to item: nothing typed may go along.
  const [shown, setShown] = useState(item.id);
  if (shown !== item.id) {
    setShown(item.id);
    setPacks("");
    setMetres("");
    setCost("");
    setScan(false);
    setBarcode(null);
    save.clear();
    code.clear();
  }
  // Called inside the tap itself: a phone opens or keeps the number pad only then.
  const toFirstNumber = () => form.current?.querySelector("input")?.focus();

  // It sold while being counted: fetch the new figure, keeping what was typed.
  const changed = save.error?.code === "changed";
  useEffect(() => { if (changed) router.refresh(); }, [changed, router]);

  const submit = async () => {
    if (!ready || code.busy) return;
    toFirstNumber();
    const done = await save.run({ variantId: item.id, qty: rolls, ...(film ? { looseCm: cm } : {}), packCostDh: askCost ? costDh : null, expected: item.on_hand });
    if (!done) return;
    toast(`${itemLabel(item)}: ${done.label}`);
    onSaved();
  };
  const scanned = async (value: string) => {
    setScan(false);
    if (await code.run({ variantId: item.id, barcode: value })) {
      setBarcode(value);
      onBarcodeSaved?.();
      router.refresh();
    }
  };

  const label = differs ? `Save ${stockWords(item.unit, item.pack_base, counted)}` : walking && !item.counted ? "Save and next" : "Save count";
  return (
    <>
      <Sheet open={open} onClose={onClose} title={item.counted ? "Count again" : "Count"}
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready || code.busy} onClick={submit}>{label}</Button>}>
        <div className="flex items-center gap-3">
          <Thumb src={item.image} size={88} />
          <p aria-live="polite" className="min-w-0 text-lg font-semibold [overflow-wrap:anywhere]">{itemLabel(item)}</p>
        </div>
        <form ref={form} className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <button type="submit" hidden />
          {/* One shape for film and pieces, so the first number is the same input from item to item. */}
          <fieldset>
            {film && <legend className="mb-2 text-lg font-semibold">How much is on the shelf?</legend>}
            <div className={film ? "grid grid-cols-2 gap-3" : undefined}>
              <CountField autoFocus label={film ? "Full rolls" : "How many are on the shelf?"} value={packs} onChange={(v) => { setPacks(v); save.clear(); }} />
              {film && <TextField label="Loose metres" value={metres} onChange={(v) => { setMetres(latinDigits(v)); save.clear(); }} inputMode="decimal" enterKeyHint="done" error={cm === null ? "Type metres like 4 or 4.5" : null} />}
            </div>
          </fieldset>
          {differs && <Notice tone="gold">The records say {item.stock}. Save {stockWords(item.unit, item.pack_base, counted)}?</Notice>}
          {askCost && <MoneyField label={film ? "What did one roll cost you?" : "What did one cost you?"} optional value={cost} onChange={setCost} />}
        </form>
        {walking && (barcode ? <Notice tone="good">Barcode {barcode} saved.</Notice> : !item.barcode && (
          offered ? (
            <div className="flex flex-col gap-2">
              <Button icon="check" busy={code.busy} disabled={save.busy} onClick={() => void scanned(offered)}>Save barcode {offered}</Button>
              <Button kind="quiet" disabled={code.busy || save.busy} onClick={() => setScan(true)}>Scan another barcode</Button>
            </div>
          ) : <Button icon="scan" busy={code.busy} disabled={save.busy} onClick={() => setScan(true)}>Scan its barcode</Button>
        ))}
        <ActionError error={code.error} />
        <ActionError error={save.error} />
        {onSkip && <Button kind="quiet" disabled={save.busy || code.busy} onClick={() => { toFirstNumber(); onSkip(); }}>Skip for now</Button>}
      </Sheet>
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={scanned} title="Scan its barcode" />
    </>
  );
}
