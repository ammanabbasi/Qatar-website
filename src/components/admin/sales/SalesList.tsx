"use client";

/** Past sales, newest first, by day. Search and day live in the address, so Back returns to the same list. */

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CHANNEL, dayLabel, formatDh, timeLabel, today } from "@/components/admin/format";
import { ActionError, Badge, Button, Empty, Panel, Row, Rows, SearchBox, TextField, useAction } from "@/components/admin/ui";
import type { listSales } from "@/lib/admin/services/sales";

type Sale = Awaited<ReturnType<typeof listSales>>[number];
const PAGE = 60; // what one call returns

export function SalesList({ rows, q, day }: { rows: Sale[]; q: string; day: string }) {
  const router = useRouter();
  const [typed, setTyped] = useState(q);
  const [chosen, setChosen] = useState(day);
  useEffect(() => {
    if (typed.trim() === q && chosen === day) return;
    const timer = setTimeout(() => {
      const params = new URLSearchParams();
      if (typed.trim()) params.set("q", typed.trim());
      if (chosen) params.set("day", chosen);
      router.replace(params.size ? `/admin/sales?${params}` : "/admin/sales", { scroll: false });
    }, 250);
    return () => clearTimeout(timer);
  }, [typed, chosen, q, day, router]);

  return (
    <>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1"><SearchBox label="Search sales" value={typed} onChange={setTyped} placeholder="Receipt, name or mobile" /></div>
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1 sm:w-48"><TextField label="Day" type="date" max={today()} value={chosen} onChange={setChosen} /></div>
          {chosen && <Button onClick={() => setChosen("")}>All days</Button>}
        </div>
      </div>
      <Days key={`${q}|${day}`} rows={rows} q={q} day={day} />
    </>
  );
}

function Days({ rows, q, day }: { rows: Sale[]; q: string; day: string }) {
  const [older, setOlder] = useState<Sale[]>([]);
  const [more, setMore] = useState(rows.length === PAGE);
  const load = useAction("sell.list");
  const all = [...rows, ...older];

  async function showOlder() {
    const next = await load.run({ q, day: day || null, before: all[all.length - 1].id });
    if (!next) return;
    setOlder((now) => [...now, ...next]);
    setMore(next.length === PAGE);
  }

  if (all.length === 0) {
    return q || day
      ? <Empty title="No sale matches" text="Try the receipt number, name or mobile, or another day." />
      : <Empty title="No sales yet" text="Your first sale shows here. Press New sale to make it." />;
  }
  const days = new Map<string, Sale[]>();
  for (const s of all) {
    const d = today(new Date(s.at));
    days.set(d, [...(days.get(d) ?? []), s]);
  }
  return (
    <>
      {[...days].map(([d, sales]) => (
        <Panel key={d} title={dayLabel(d)} pad={false}>
          <Rows>{sales.map((s) => <SaleRow key={s.id} sale={s} />)}</Rows>
        </Panel>
      ))}
      <ActionError error={load.error} />
      {more && <Button full onClick={showOlder} disabled={load.busy}>{load.busy ? "Loading…" : "Show older"}</Button>}
    </>
  );
}

function SaleRow({ sale: s }: { sale: Sale }) {
  const gone = s.returned_dh > 0 && s.returned_dh >= s.total_dh;
  return (
    <Row
      href={`/admin/sales/${s.id}`}
      title={<span className="line-clamp-2">{s.items}</span>}
      sub={
        <>
          <span className="block">{[s.no, CHANNEL[s.channel], s.customer].filter(Boolean).join(", ")}</span>
          {s.returned_dh > 0 && <Badge tone={gone ? "bad" : "gold"}>{s.cancelled ? "Cancelled" : gone ? "Returned in full" : `Returned ${formatDh(s.returned_dh)}`}</Badge>}
        </>
      }
      end={<span className={gone ? "text-soft line-through" : ""}>{formatDh(s.total_dh)}</span>}
      endSub={timeLabel(s.at)}
    />
  );
}
