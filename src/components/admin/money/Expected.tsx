"use client";

import { formatDh } from "@/components/admin/format";
import { Facts } from "@/components/admin/ui";
import type { DayCloseView } from "@/lib/admin/services/money";

/** Why the drawer should hold what it should, line by line. */
export function Expected({ view, openingDh }: { view: DayCloseView; openingDh: number | null }) {
  const start = view.started ? (view.lastLeftDh ?? 0) : (openingDh ?? 0);
  const m = view.moves;
  const lines: [string, number][] = [
    ["Cash sales", m.sales],
    ["Paid on account or in advance", m.account],
    ["Refunds", m.refunds],
    ["Expenses", m.expenses],
    ["Paid to suppliers", m.suppliers],
    ["Put in or taken out", m.moved],
  ];
  // Anything saved at the same moment as the last count, so the lines still add up.
  const other = view.expectedDh - (view.started ? start : 0) - lines.reduce((a, [, dh]) => a + dh, 0);
  if (other !== 0) lines.push(["Other cash changes", other]);
  return (
    <>
      <Facts rows={[
        [view.started ? "Left in the drawer last time" : "In the drawer at the start", !view.started && openingDh === null ? "Not typed yet" : formatDh(start)],
        ...lines.filter(([, dh]) => dh !== 0).map(([label, dh]): [string, string] => [label, `${dh > 0 ? "+" : ""}${formatDh(dh)}`]),
      ]} />
      {(view.started || openingDh !== null) && (
        <p className="mt-3 border-t-2 border-ink pt-3 text-lg font-bold tabular-nums">There should be {formatDh(view.expectedDh + (view.started ? 0 : openingDh!))} in the drawer</p>
      )}
    </>
  );
}
