"use client";

import { formatDh, METHOD } from "@/components/admin/format";
import { Button, Facts, LinkButton, Notice, Panel } from "@/components/admin/ui";
import type { Figures, ReceivedRow } from "@/lib/admin/services/reports";

export type ClosedDay = { differenceDh: number; countedDh: number; takenDh: number; day: Figures; paid: ReceivedRow[]; title: string };

/** What the day came to, once the drawer is counted. */
export function Closed({ result, words, onAgain }: { result: ClosedDay; words: string; onAgain: () => void }) {
  const { day, paid } = result;
  return (
    <>
      <Notice tone="good" title="Day closed">{words}.</Notice>
      <Panel title="The drawer">
        <Facts rows={[
          ["Counted", formatDh(result.countedDh)],
          ["Taken out", formatDh(result.takenDh)],
          ["Stays for tomorrow", formatDh(result.countedDh - result.takenDh), "strong"],
        ]} />
      </Panel>
      <Panel title={result.title}>
        <Facts rows={[
          [`Sales (${day.sale_count})`, formatDh(day.sales_dh)],
          ...paid.map((p): [string, string] => [`${METHOD[p.method] ?? p.method} received${p.out_dh ? ", less given back" : ""}`, formatDh(p.in_dh - p.out_dh)]),
          ["Expenses", formatDh(day.expenses_dh)],
          ["Net profit", formatDh(day.net_dh), "strong"],
        ]} />
        {day.cost_missing > 0 && <p className="mt-2 text-sm text-soft">Profit looks higher than it is: some sold items have no cost yet.</p>}
      </Panel>
      <div className="flex flex-wrap gap-2">
        <LinkButton href="/admin" kind="dark">Back to Today</LinkButton>
        <Button kind="quiet" onClick={onAgain}>Count again</Button>
      </div>
    </>
  );
}
