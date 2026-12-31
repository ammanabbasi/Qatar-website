"use client";

/**
 * "How many are on the shelf?" for one item. Used on the item's page and on
 * the walk along the shelf. Give it key={item.id} so each item starts empty.
 */

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { itemLabel, latinDigits, parseAmount } from "../format";
import { ScanSheet } from "../Scanner";
import { ActionError, Button, CountField, MoneyField, Notice, parseCount, Sheet, TextField, Thumb, toast, useAction } from "../ui";
import { cmOf, stockWords } from "./words";

export function CountSheet({ item, open, onClose, onSaved, walking, showCost }: {
  item: ItemRow; open: boolean; onClose: () => void; onSaved: () => void;
  /** Walking the shelf: saving moves on to the next item, and a missing barcode can be scanned. */
  walking?: boolean; showCost: boolean;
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

  // The sheet opens after this runs, so wait a moment before putting the cursor in the number.
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => form.current?.querySelector("input")?.focus(), 60);
    return () => clearTimeout(t);
  }, [open]);

  // It sold while being counted: fetch the new figure, keeping what was typed.
  const changed = save.error?.code === "changed";
  useEffect(() => { if (changed) router.refresh(); }, [changed, router]);

  const submit = async () => {
    if (!ready) return;
    const done = await save.run({ variantId: item.id, qty: rolls, ...(film ? { looseCm: cm } : {}), packCostDh: askCost ? costDh : null, expected: item.on_hand });
    if (!done) return;
    toast(`Count saved: ${done.label}`);
    onSaved();
  };
  const scanned = async (value: string) => {
    setScan(false);
    if (await code.run({ variantId: item.id, barcode: value })) {
      setBarcode(value);
      router.refresh();
    }
  };

  const label = differs ? `Save ${stockWords(item.unit, item.pack_base, counted)}` : walking && !item.counted ? "Save and next" : "Save count";
  return (
    <>
      <Sheet open={open} onClose={onClose} title={item.counted ? "Count again" : "Count"}
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={submit}>{label}</Button>}>
        <div className="flex items-center gap-3">
          <Thumb src={item.image} size={88} />
          <p className="min-w-0 text-lg font-semibold [overflow-wrap:anywhere]">{itemLabel(item)}</p>
        </div>
        <form ref={form} className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <button type="submit" hidden />
          {film ? (
            <fieldset>
              <legend className="mb-2 text-lg font-semibold">How much is on the shelf?</legend>
              <div className="grid grid-cols-2 gap-3">
                <CountField label="Full rolls" value={packs} onChange={(v) => { setPacks(v); save.clear(); }} />
                <TextField label="Loose metres" value={metres} onChange={(v) => { setMetres(latinDigits(v)); save.clear(); }} inputMode="decimal" enterKeyHint="done" error={cm === null ? "Type metres like 4 or 4.5" : null} />
              </div>
            </fieldset>
          ) : (
            <CountField label="How many are on the shelf?" value={packs} onChange={(v) => { setPacks(v); save.clear(); }} />
          )}
          {differs && <Notice tone="gold">The records say {item.stock}. Save {stockWords(item.unit, item.pack_base, counted)}?</Notice>}
          {askCost && <MoneyField label={film ? "What did one roll cost you?" : "What did one cost you?"} optional value={cost} onChange={setCost} />}
        </form>
        {walking && !item.barcode && (
          barcode
            ? <Notice tone="good">Barcode {barcode} saved.</Notice>
            : <Button icon="scan" busy={code.busy} onClick={() => setScan(true)}>Scan its barcode</Button>
        )}
        <ActionError error={code.error} />
        <ActionError error={save.error} />
      </Sheet>
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={scanned} title="Scan its barcode" />
    </>
  );
}
