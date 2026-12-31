/** Profit written like a sum on paper, read from top to bottom. */

import { formatDh } from "@/components/admin/format";
import type { Figures } from "@/lib/admin/services/reports";

function Line({ label, dh, total }: { label: string; dh: number; total?: "part" | "end" }) {
  const look = total === "end" ? "mt-1 border-t-2 border-ink pt-3 text-xl font-bold" : total === "part" ? "mt-1 border-t border-line pt-2 font-semibold" : "";
  return (
    <div className={`flex items-baseline justify-between gap-4 ${look}`}>
      <dt className={total ? "" : "text-soft"}>{label}</dt>
      <dd className={`text-right tabular-nums ${total === "end" && dh < 0 ? "text-bad" : ""}`}>{formatDh(dh)}</dd>
    </div>
  );
}

export function Sum({ f }: { f: Figures }) {
  return (
    <dl className="flex flex-col gap-2">
      <Line label="Sales" dh={f.sales_dh} />
      <Line label="Less cost of goods" dh={f.cost_dh} />
      <Line label="Gross profit" dh={f.gross_dh} total="part" />
      {/* A count can find more than the records say: that adds to profit. */}
      {f.lost_dh < 0 ? <Line label="Plus stock found when counting" dh={-f.lost_dh} /> : <Line label="Less stock lost or damaged" dh={f.lost_dh} />}
      <Line label="Less expenses" dh={f.expenses_dh} />
      {f.cash_diff_dh > 0 ? <Line label="Plus cash over at day close" dh={f.cash_diff_dh} />
        : f.cash_diff_dh < 0 ? <Line label="Less cash short at day close" dh={-f.cash_diff_dh} />
        : <Line label="Plus or minus cash differences" dh={0} />}
      <Line label="Net profit" dh={f.net_dh} total="end" />
    </dl>
  );
}
