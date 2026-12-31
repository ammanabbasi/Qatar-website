"use client";

import { useState } from "react";
import { dayLabel, timeLabel, today } from "@/components/admin/format";
import { ActionError, Button, Empty, Panel, Row, Rows, useAction } from "@/components/admin/ui";
import { sentence, type Entry } from "./sentences";

/** The server sends this many at a time. */
const PAGE = 100;

export function ActivityList({ first }: { first: Entry[] }) {
  const load = useAction("settings.activity");
  const [entries, setEntries] = useState(first);
  const [more, setMore] = useState(first.length === PAGE);

  async function older() {
    const next = await load.run({ before: entries[entries.length - 1].id });
    if (!next) return;
    setEntries((e) => [...e, ...next]);
    setMore(next.length === PAGE);
  }

  if (entries.length === 0) return <Empty title="Nothing yet" text="Sales, stock and money show here as you save them." />;

  const days = new Map<string, Entry[]>();
  for (const e of entries) {
    const day = today(new Date(e.at));
    days.set(day, [...(days.get(day) ?? []), e]);
  }
  return (
    <>
      {[...days].map(([day, list]) => (
        <Panel key={day} title={dayLabel(day)} pad={false}>
          <Rows>
            {list.map((e) => <Row key={e.id} title={<span className="font-normal">{sentence(e)}</span>} sub={`${timeLabel(e.at)}, ${e.who}`} />)}
          </Rows>
        </Panel>
      ))}
      <ActionError error={load.error} />
      {more && <Button disabled={load.busy} onClick={older}>{load.busy ? "Loading…" : "Show older"}</Button>}
    </>
  );
}
