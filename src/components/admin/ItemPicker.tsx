"use client";

/** Find an item by name, size, brand or barcode. Used wherever a screen needs one. */

import { useEffect, useMemo, useRef, useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { call } from "./api";
import { formatDh, itemLabel, matches } from "./format";
import { ScanSheet, useKeyboardScanner } from "./Scanner";
import { Badge, Button, Notice, Panel, Row, Rows, SearchBox, Sheet, Thumb } from "./ui";

/** Counted, and none left. */
export const soldOut = (i: ItemRow) => i.counted && i.packs <= 0 && i.on_hand <= 0;

/** The words under an item: price, and its stock when it has been counted. */
export function stockBadge(i: ItemRow): React.ReactNode {
  if (i.coming_soon) return <Badge tone="info">Coming soon</Badge>;
  if (!i.counted) return <Badge>Not counted</Badge>;
  if (soldOut(i)) return <Badge tone="bad">Out of stock</Badge>;
  return <Badge tone={i.low ? "gold" : "good"} wrap>{i.stock} left</Badge>;
}

export const byBarcode = (items: ItemRow[], code: string) => items.find((i) => i.barcode !== null && i.barcode === code.trim());
export const findItems = (items: ItemRow[], q: string) => items.filter((i) => matches(q, i.name, i.name_ar, i.size, i.brand, i.barcode));

let cache: { at: number; items: ItemRow[] } | null = null;
/** The item list, kept for half a minute so opening a picker twice is instant. */
export function useItems(start?: ItemRow[]): { items: ItemRow[] | null; error: string | null; reload: () => void } {
  const [items, setItems] = useState<ItemRow[] | null>(start ?? null);
  const [error, setError] = useState<string | null>(null);
  const [round, setRound] = useState(0);
  useEffect(() => {
    if (start && round === 0) return;
    let live = true;
    if (cache && round === 0 && Date.now() - cache.at < 30_000) { queueMicrotask(() => live && setItems(cache!.items)); return () => { live = false; }; }
    call("sell.items").then((rows) => { cache = { at: Date.now(), items: rows }; if (live) { setItems(rows); setError(null); } }, (e: Error) => live && setError(e.message));
    return () => { live = false; };
  }, [start, round]);
  return { items, error, reload: () => setRound((n) => n + 1) };
}

/** A sheet to pick one item. It stays open when `many`, so several can be added in a row. */
export function ItemPicker({ open, onClose, onPick, title = "Choose an item", only, first, many }: {
  open: boolean; onClose: () => void; onPick: (item: ItemRow) => void; title?: string; only?: (item: ItemRow) => boolean; many?: boolean;
  /** The likely ones, listed above the rest. */
  first?: (item: ItemRow) => boolean;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} footer={many ? <Button kind="main" size="lg" full onClick={onClose}>Done</Button> : undefined}>
      {open && <Finder only={only} first={first} many={many} onPick={(i) => { onPick(i); if (!many) onClose(); }} />}
    </Sheet>
  );
}

function Finder({ onPick, only, first, many }: { onPick: (item: ItemRow) => void; only?: (item: ItemRow) => boolean; first?: (item: ItemRow) => boolean; many?: boolean }) {
  const { items, error } = useItems();
  const [q, setQ] = useState("");
  const [scan, setScan] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const usable = useMemo(() => (items ?? []).filter((i) => !only || only(i)), [items, only]);
  const found = useMemo(() => {
    const hits = findItems(usable, q);
    return first ? [...hits].sort((a, b) => Number(first(b)) - Number(first(a))) : hits;
  }, [usable, q, first]);
  const box = useRef<HTMLDivElement>(null);
  const pick = (item: ItemRow) => {
    onPick(item);
    if (!many || !q) return;
    // The words stay, selected, so typing the next name replaces them. The list must not jump.
    const search = box.current?.querySelector("input");
    search?.focus({ preventScroll: true });
    search?.select();
  };
  const code = (value: string) => {
    setScan(false);
    const hit = byBarcode(usable, value);
    if (hit) pick(hit);
    else setMissing(value);
  };
  useKeyboardScanner(code);
  if (error) return <Notice tone="bad">{error}</Notice>;
  if (!items) return <p className="text-soft">Loading items…</p>;
  return (
    <>
      <div ref={box}><SearchBox value={q} onChange={(v) => { setQ(v); setMissing(null); }} placeholder="Name, size or barcode" onScan={() => setScan(true)} onEnter={() => { const hit = byBarcode(usable, q) ?? (found.length === 1 ? found[0] : undefined); if (hit) { onPick(hit); setQ(""); } }} /></div>
      {missing && <Notice tone="gold">No item has the barcode {missing}. Find it by name; you can save its barcode on the item&apos;s page.</Notice>}
      <Panel pad={false}>
        <Rows>
          {found.slice(0, 60).map((i) => <Row key={i.id} onClick={() => pick(i)} start={<Thumb src={i.image} />} title={itemLabel(i)} sub={stockBadge(i)} end={i.price_dh === null ? "" : formatDh(i.price_dh)} />)}
        </Rows>
        {found.length === 0 && <p className="p-4 text-soft">Nothing matches “{q}”.</p>}
        {found.length > 60 && <p className="p-4 text-soft">{found.length - 60} more. Type a bit more of the name.</p>}
      </Panel>
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={code} />
    </>
  );
}
