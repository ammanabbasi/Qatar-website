"use client";

/** Every item, filtered on the phone as you type. A scanned barcode opens the item. */

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { formatDh, itemLabel } from "../format";
import { byBarcode, findItems, stockBadge } from "../ItemPicker";
import { ScanSheet, useKeyboardScanner } from "../Scanner";
import { Body, Button, Empty, LinkButton, Notice, Panel, Row, Rows, SearchBox, Tabs, Thumb, TillBar } from "../ui";
import { useKeptSearch } from "../useKeptSearch";

type Show = "all" | "low" | "out" | "restock" | "uncounted" | "waiting" | "nocost";

const SHOWS: Record<Show, { label: string; has: (i: ItemRow) => boolean; empty: string; about?: string }> = {
  all: { label: "All", has: () => true, empty: "No items yet. Add your first product." },
  low: { label: "Low", has: (i) => i.counted && !i.coming_soon && i.low && i.on_hand > 0, empty: "Nothing is running low." },
  out: { label: "Out", has: (i) => i.counted && !i.coming_soon && i.on_hand <= 0, empty: "Nothing is out of stock." },
  // What Today's "Running low" lists. Its tab shows only while it is the view.
  restock: { label: "Low or out", has: (i) => i.counted && i.low, empty: "Nothing is running low." },
  uncounted: { label: "Not counted", has: (i) => !i.counted && !i.coming_soon, empty: "Everything is counted." },
  waiting: { label: "People waiting", has: (i) => i.waiting > 0, empty: "Nobody is waiting for an item." },
  nocost: {
    label: "No cost",
    has: (i) => i.no_cost_sales > 0 || (!i.cost_known && (i.counted || (!i.coming_soon && i.avg_cost_dh === null))),
    empty: "Every item has a cost.",
    about: "Profit is only right when the shop knows what things cost. Open an item and tap “Set the cost”.",
  },
};

export function StockList({ items, stopped, may }: { items: ItemRow[]; stopped: { id: number; name: string; image: string | null }[]; may: { change: boolean; products: boolean; costs: boolean } }) {
  const router = useRouter();
  const asked = useSearchParams().get("show") ?? "all";
  const keys = (Object.keys(SHOWS) as Show[]).filter((k) => (k !== "nocost" || may.costs) && (k !== "restock" || asked === k));
  const show: Show = keys.find((k) => k === asked) ?? "all";
  const [q, setQ] = useKeptSearch();
  const [scan, setScan] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);

  const open = (i: ItemRow) => router.push(`/admin/stock/${i.id}`);
  const code = (value: string) => {
    setScan(false);
    const hit = byBarcode(items, value);
    if (hit) return open(hit);
    setMissing(value);
    setQ("");
  };
  useKeyboardScanner(code, !scan);

  const inTab = items.filter(SHOWS[show].has);
  // With no cost: what was already sold comes first, then what is on the shelf now.
  const ordered = show === "nocost" ? [...inTab].sort((a, b) => b.no_cost_sales - a.no_cost_sales || Number(b.counted) - Number(a.counted)) : inTab;
  const found = q.trim() ? findItems(ordered, q) : ordered;

  const enter = () => {
    const typed = q.trim();
    const hit = byBarcode(items, typed) ?? (found.length === 1 ? found[0] : undefined);
    if (hit) open(hit);
    else if (/^\d{6,}$/.test(typed)) code(typed);
  };

  const href = (k: Show) => (k === "all" ? "/admin/stock" : `/admin/stock?show=${k}`);
  // Another view keeps the words that were typed.
  const go = (to: string) => window.history.pushState(null, "", q.trim() ? `${to}${to.includes("?") ? "&" : "?"}q=${encodeURIComponent(q)}` : to);

  return (
    <Body>
      {(may.change || may.products) && (
        <div className="grid grid-cols-2 gap-2 sm:flex">
          {may.change && <LinkButton href="/admin/stock/count" icon="check">Count stock</LinkButton>}
          {may.products && <LinkButton href="/admin/stock/product/new" icon="plus">Add a product</LinkButton>}
        </div>
      )}

      <SearchBox label="Find an item" value={q} onChange={(v) => { setQ(v); setMissing(null); }} placeholder="Name, size or barcode" onEnter={enter} onScan={() => setScan(true)} />
      {missing && <Notice tone="gold">No item has the barcode {missing}. Find the item by its name, open it and tap “Save barcode”.</Notice>}

      {/* The addresses change without asking the server again, so the list switches at once. */}
      <div onClickCapture={(e) => {
        const link = (e.target as HTMLElement).closest("a");
        if (!link || e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        go(link.getAttribute("href")!);
      }}>
        <Tabs label="Show" active={href(show)} items={keys.map((k) => ({ href: href(k), label: SHOWS[k].label, count: items.filter(SHOWS[k].has).length }))} />
      </div>

      {SHOWS[show].about && inTab.length > 0 && <p className="text-soft">{SHOWS[show].about}</p>}

      {found.length > 0 ? (
        <Panel pad={false}>
          <Rows>
            {found.map((i) => (
              <Row key={i.id} href={`/admin/stock/${i.id}`} start={<Thumb src={i.image} />} title={itemLabel(i)} sub={stockBadge(i)}
                end={i.price_dh === null ? <span className="font-normal text-soft">No price</span> : formatDh(i.price_dh)}
                endSub={i.waiting > 0 ? `${i.waiting} waiting` : undefined} />
            ))}
          </Rows>
        </Panel>
      ) : (
        <Empty title={q.trim() ? `Nothing here matches “${q.trim()}”.` : SHOWS[show].empty}>
          {q.trim() && show !== "all" && <Button onClick={() => go(href("all"))}>Look in all items</Button>}
        </Empty>
      )}

      {show === "all" && !q.trim() && stopped.length > 0 && (
        <details>
          <summary className="min-h-11 cursor-pointer py-2 font-medium">Products you stopped selling ({stopped.length})</summary>
          <Panel pad={false} className="mt-2">
            <Rows>{stopped.map((p) => <Row key={p.id} href={`/admin/stock/product/${p.id}`} start={<Thumb src={p.image} />} title={p.name} />)}</Rows>
          </Panel>
        </details>
      )}

      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={code} />
      {may.change && (
        <TillBar>
          <LinkButton kind="main" size="lg" href="/admin/stock/receive" icon="truck">Receive stock</LinkButton>
        </TillBar>
      )}
    </Body>
  );
}
