"use client";

import { useEffect, useState } from "react";
import type { CustomerRow } from "@/lib/admin/services/customers";
import { call } from "../api";
import { dayLabel, formatDh, mobileLabel } from "../format";
import { Empty, Notice, Panel, Parts, Row, Rows, SearchBox } from "../ui";
import { useKeptSearch } from "../useKeptSearch";
import { customerName } from "./words";

type Filter = "all" | "owes" | "wholesale";

const EMPTY: Record<Filter, { title: string; text: string }> = {
  all: { title: "No customers yet", text: "Add one here, or add their number while you sell." },
  owes: { title: "Nobody owes you money", text: "Sales put on account show here until they are paid." },
  wholesale: { title: "No wholesale customers yet", text: "Open a customer and switch on wholesale." },
};

/** "Last visit today", "Last visit 3 Dec". */
const visited = (day: string) => `Last visit ${dayLabel(day).replace(/^(Today|Yesterday)$/, (w) => w.toLowerCase())}`;

export function CustomerList({ first, filter }: { first: CustomerRow[]; filter: Filter }) {
  const [q, setQ] = useKeptSearch();
  const [found, setFound] = useState<{ q: string; rows: CustomerRow[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const words = q.trim();

  useEffect(() => {
    if (!words) return;
    let live = true;
    const timer = setTimeout(() => {
      call("customer.search", { q: words, filter }).then(
        (rows) => { if (live) { setFound({ q: words, rows }); setError(null); } },
        (e: Error) => { if (live) setError(e.message); },
      );
    }, 250);
    return () => { live = false; clearTimeout(timer); };
  }, [words, filter]);

  const all = words ? found?.rows ?? null : first;
  const rows = all;
  const searching = words !== "" && found?.q !== words && !error;

  return (
    <>
      <SearchBox label="Mobile, name, company or plate" placeholder="Mobile, name or plate" value={q} onChange={setQ} />
      {error && words && <Notice tone="bad">{error}</Notice>}
      <p role="status" className={searching ? "text-soft" : "sr-only"}>{searching ? "Searching…" : words && rows ? `${rows.length} found` : ""}</p>
      {rows && rows.length > 0 && (
        <Panel pad={false}>
          <Rows>
            {rows.map((r) => (
              <Row
                key={r.id}
                href={`/admin/customers/${r.id}`}
                title={customerName(r)}
                sub={<Parts list={[r.name && mobileLabel(r.mobile), r.company, r.plates, r.last_day && visited(r.last_day)]} />}
                end={r.owes_dh !== 0 ? <span className={r.owes_dh > 0 ? "text-bad" : "text-info"}>{formatDh(Math.abs(r.owes_dh))}</span> : undefined}
                endSub={r.owes_dh > 0 ? "owes" : r.owes_dh < 0 ? "we hold" : undefined}
              />
            ))}
          </Rows>
        </Panel>
      )}
      {rows?.length === 0 && !searching && (words
        ? <Empty title="Nobody matches" text="Try part of the mobile number, the name or the plate." />
        : <Empty {...EMPTY[filter]} />)}
    </>
  );
}
