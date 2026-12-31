/** The same money, split by day, month, product or type of sale. The totals match the sum above it. */

import type { BreakTable } from "@/components/admin/money/Breakdown";
import { CHANNEL, dayLabel, formatDh, monthLabel } from "@/components/admin/format";
import { addDays, addMonths, type Ctx } from "@/lib/admin/context";
import { byChannel, byPeriod, byProduct, type Figures } from "@/lib/admin/services/reports";
import type { Period, View } from "./period";

export async function breakdown(ctx: Ctx, period: Period, view: View, f: Figures): Promise<BreakTable> {
  const { from, to } = period;
  if (view === "product") {
    const rows = await byProduct(ctx, from, to);
    return {
      first: "Product",
      head: ["Quantity", "Sales", "Cost of goods", "Gross profit"],
      rows: rows.map((r, i) => ({
        key: String(i), title: r.item, noCost: r.cost_missing > 0,
        sub: r.qty ? `${r.qty} sold, ${formatDh(r.sales_dh)}` : `Sales ${formatDh(r.sales_dh)}`,
        cells: [r.qty ? String(r.qty) : "", formatDh(r.sales_dh), formatDh(r.cost_dh), formatDh(r.gross_dh)],
      })),
      total: ["", formatDh(f.sales_dh), formatDh(f.cost_dh), formatDh(f.gross_dh)],
    };
  }
  if (view === "channel") {
    const rows = await byChannel(ctx, from, to);
    return {
      first: "Type of sale",
      head: ["Sales made", "Sales", "Cost of goods", "Gross profit"],
      rows: rows.map((r) => ({
        key: r.channel, title: CHANNEL[r.channel] ?? r.channel, noCost: r.cost_missing > 0,
        sub: `${r.sale_count} ${r.sale_count === 1 ? "sale" : "sales"}, ${formatDh(r.sales_dh)}`,
        cells: [String(r.sale_count), formatDh(r.sales_dh), formatDh(r.cost_dh), formatDh(r.gross_dh)],
      })),
      total: [String(f.sale_count), formatDh(f.sales_dh), formatDh(f.cost_dh), formatDh(f.gross_dh)],
    };
  }
  const rows = await byPeriod(ctx, from, to, view);
  const cells = (r: Figures | (typeof rows)[number]) => [r.sales_dh, r.cost_dh, r.gross_dh, r.lost_dh, r.expenses_dh, r.cash_diff_dh, r.net_dh].map(formatDh);
  // A month opens as its days, kept inside the chosen period.
  const monthHref = (month: string) => {
    const first = `${month}-01`;
    const last = addDays(addMonths(first, 1), -1);
    return `/admin/money?from=${first > from ? first : from}&to=${last < to ? last : to}&view=day`;
  };
  return {
    first: view === "day" ? "Day" : "Month",
    head: ["Sales", "Cost of goods", "Gross profit", "Stock lost", "Expenses", "Cash over or short", "Net profit"],
    rows: rows.map((r) => ({
      key: r.period,
      title: view === "day" ? dayLabel(r.period, ctx.now) : monthLabel(r.period),
      href: view === "day" ? `/admin/sales?day=${r.period}` : monthHref(r.period),
      noCost: r.cost_missing > 0,
      sub: r.expenses_dh ? `Sales ${formatDh(r.sales_dh)}, expenses ${formatDh(r.expenses_dh)}` : `Sales ${formatDh(r.sales_dh)}`,
      cells: cells(r),
    })),
    total: cells(f),
  };
}
