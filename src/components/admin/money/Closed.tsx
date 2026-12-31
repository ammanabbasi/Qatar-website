"use client";

import { formatDh, METHOD } from "@/components/admin/format";
import { Button, Facts, LinkButton, Notice, Panel } from "@/components/admin/ui";
import type { Figures, ReceivedRow } from "@/lib/admin/services/reports";

export type CloseResult = { differenceDh: number; countedDh: number; takenDh: number };

/** What the day came to, once the drawer is counted. */
export function Closed({ result, day, paid, words, onAgain }: { result: CloseResult; day: Figures; paid: ReceivedRow[]; words: string; onAgain: () => void }) {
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
      <Panel title="Today">
        <Facts rows={[
          [`Sales (${day.sale_count})`, formatDh(day.sales_dh)],
          ...paid.map((p): [string, string] => [`${METHOD[p.method] ?? p.method} received${p.out_dh ? ", less given back" : ""}`, formatDh(p.in_dh - p.out_dh)]),
          ["Expenses", formatDh(day.expenses_dh)],
          ["Net profit", formatDh(day.net_dh), "strong"],
        ]} />
        {day.cost_missing > 0 && <p className="mt-2 text-sm text-soft">Profit reads too high: some items sold have no cost entered.</p>}
      </Panel>
      <div className="flex flex-wrap gap-2">
        <LinkButton href="/admin" kind="dark">Back to Today</LinkButton>
        <Button kind="quiet" onClick={onAgain}>Count again</Button>
      </div>
    </>
  );
}
