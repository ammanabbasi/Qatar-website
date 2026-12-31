"use client";

/** The first count, made walking along the shelf: tap or scan, type the number, next. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { itemLabel } from "../format";
import { byBarcode, findItems, stockBadge } from "../ItemPicker";
import { ScanSheet, useKeyboardScanner } from "../Scanner";
import { Body, Button, Empty, Notice, Panel, Row, Rows, SearchBox, Thumb, TillBar, toast } from "../ui";
import { CountSheet } from "./CountSheet";

export function CountWalk({ items, showCost }: { items: ItemRow[]; showCost: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [scan, setScan] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const [current, setCurrent] = useState<number | null>(null);
  // Passed over during this visit: they come back when nothing else is left.
  const [skipped, setSkipped] = useState<ReadonlySet<number>>(new Set());
  // Counted a moment ago, before the fresh list has arrived.
  const [justCounted, setJustCounted] = useState<ReadonlySet<number>>(new Set());

  const counted = (i: ItemRow) => i.counted || justCounted.has(i.id);
  // Coming soon items are not on the shelf yet, so they are not part of the walk.
  const walk = items.filter((i) => !i.coming_soon || counted(i));
  const todo = walk.filter((i) => !counted(i));
  const done = walk.length - todo.length;
  // A scanned barcode with no item is offered to the item opened next, and to no other.
  const leave = (next: number | null) => { setMissing(null); setCurrent(next); };

  const nextAfter = (id: number, passed = skipped) => {
    const at = items.findIndex((i) => i.id === id);
    const left = [...items.slice(at + 1), ...items.slice(0, at)].filter((i) => todo.includes(i));
    return left.find((i) => !passed.has(i.id)) ?? left[0];
  };

  const code = (value: string) => {
    setScan(false);
    const hit = byBarcode(items, value);
    setMissing(hit ? null : value);
    if (hit) setCurrent(hit.id);
    setQ("");
  };
  const item = items.find((i) => i.id === current);
  useKeyboardScanner(code, !item && !scan);

  const onSaved = () => {
    if (!item) return;
    const first = !counted(item);
    setJustCounted((s) => new Set(s).add(item.id));
    // A recount is one item; the walk goes on to the next one not counted.
    const next = first ? nextAfter(item.id) : undefined;
    if (first && !next) toast("Everything is counted");
    leave(next?.id ?? null);
    router.refresh();
  };

  const skip = (id: number) => {
    const passed = new Set(skipped).add(id);
    setSkipped(passed);
    leave(nextAfter(id, passed)?.id ?? null);
  };

  const found = q.trim() ? findItems(items, q) : items;
  const groups = [
    { title: "Not counted yet", rows: found.filter((i) => !counted(i) && !i.coming_soon) },
    { title: "Counted", rows: found.filter(counted) },
    { title: "Coming soon", rows: found.filter((i) => !counted(i) && i.coming_soon) },
  ].filter((g) => g.rows.length > 0);

  return (
    <Body>
      <div>
        <p className="font-semibold" role="status">{done} of {walk.length} counted</p>
        <div aria-hidden className="mt-1.5 h-2 overflow-hidden rounded-full bg-sunk">
          <div className="h-full bg-good" style={{ width: `${walk.length ? Math.round((done * 100) / walk.length) : 0}%` }} />
        </div>
      </div>

      <SearchBox label="Find an item" value={q} onChange={setQ} placeholder="Name, size or barcode" onScan={() => setScan(true)}
        onEnter={() => {
          const hit = byBarcode(items, q) ?? (found.length === 1 ? found[0] : undefined);
          if (hit) { setCurrent(hit.id); setQ(""); }
          else if (/^\d{6,}$/.test(q.trim())) code(q.trim());
        }} />
      {missing && <Notice tone="gold">No item has the barcode {missing}. Find the item by its name and open it to save the barcode.</Notice>}

      {groups.length === 0 && <Empty title={q.trim() ? `Nothing matches “${q.trim()}”.` : "No items yet. Add a product first."} />}
      {groups.map((g) => (
        <Panel key={g.title} title={g.title} pad={false}>
          <Rows>
            {g.rows.map((i) => (
              <Row key={i.id} onClick={() => setCurrent(i.id)} start={<Thumb src={i.image} />} title={itemLabel(i)}
                sub={counted(i) ? <><span className="block">{i.brand}</span>{i.counted ? stockBadge(i) : "Saved"}</> : i.brand} />
            ))}
          </Rows>
        </Panel>
      ))}

      {item && (
        <CountSheet item={item} open walking showCost={showCost} onClose={() => leave(null)} onSaved={onSaved}
          onSkip={counted(item) ? undefined : () => skip(item.id)} offered={missing} onBarcodeSaved={() => setMissing(null)} />
      )}
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={code} />

      <TillBar>
        {todo.length > 0
          ? <Button kind="main" size="lg" onClick={() => setCurrent((todo.find((i) => !skipped.has(i.id)) ?? todo[0]).id)}>Count the next item</Button>
          : <Button kind="main" size="lg" onClick={() => router.push("/admin/stock")}>Done</Button>}
      </TillBar>
    </Body>
  );
}
