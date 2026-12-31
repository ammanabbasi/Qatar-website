"use client";

import { useEffect, useState } from "react";
import type { WarrantyRow } from "@/lib/admin/services/warranties";
import { call } from "../api";
import { Badge, Empty, Notice, Panel, Parts, Row, Rows, SearchBox } from "../ui";
import { useKeptSearch } from "../useKeptSearch";
import { STATE_TEXT, stateWords } from "./state";

export function WarrantyList({ first }: { first: WarrantyRow[] }) {
  const [q, setQ] = useKeptSearch();
  const [found, setFound] = useState<{ q: string; rows: WarrantyRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const words = q.trim();

  useEffect(() => {
    if (!words) return;
    let live = true;
    const timer = setTimeout(() => {
      call("warranty.search", { q: words }).then(
        (rows) => { if (live) { setFound({ q: words, rows }); setError(null); } },
        (e: Error) => { if (live) setError(e.message); },
      );
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [words]);

  const all = words ? found?.rows ?? null : first;
  // Open claims are the ones waiting for the owner, so they lead. The sort keeps the newest first within each.
  const rows = all && [...all].sort((a, b) => Number(b.open_claims > 0) - Number(a.open_claims > 0));
  const searching = words !== "" && found?.q !== words && !error;

  return (
    <>
      <SearchBox label="Mobile, plate, name, receipt, warranty or roll number" placeholder="Mobile, plate or number" value={q} onChange={setQ} />
      {error && words && <Notice tone="bad">{error}</Notice>}
      <p role="status" className={searching ? "text-soft" : "sr-only"}>{searching ? "Searching…" : words && rows ? `${rows.length} found` : ""}</p>
      {rows && rows.length > 0 && (
        <Panel pad={false}>
          <Rows>
            {rows.map((w) => (
              <Row
                key={w.id}
                href={`/admin/warranties/${w.id}`}
                title={<span className={`text-lg font-bold ${STATE_TEXT[w.state]}`}>{stateWords(w)}</span>}
                sub={<>
                  <span className="block text-ink">{w.product}</span>
                  <span className="block"><Parts list={[w.customer, w.plate, w.no]} /></span>
                </>}
                end={w.open_claims > 0 ? <Badge tone="gold">Open claim</Badge> : undefined}
              />
            ))}
          </Rows>
        </Panel>
      )}
      {rows?.length === 0 && !searching && (words
        ? <Empty title="No warranty found" text="Try the mobile number, the plate or the receipt number." />
        : <Empty title="No warranties yet" text="Add one after a fitting, from the sale or by hand." />)}
    </>
  );
}
