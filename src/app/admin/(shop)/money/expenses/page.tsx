import type { Metadata } from "next";
import { formatDh, monthLabel } from "@/components/admin/format";
import { Expenses } from "@/components/admin/money/Expenses";
import { Body, Facts, LinkButton, PageHead, Panel } from "@/components/admin/ui";
import { addDays, addMonths, shopDay } from "@/lib/admin/context";
import { EXPENSE_KINDS, listExpenses } from "@/lib/admin/services/money";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Expenses" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<{ month?: string }> }) {
  const { ctx } = await requireAdmin("money");
  const asked = (await searchParams).month;
  const today = shopDay(ctx.now);
  const thisMonth = today.slice(0, 7);
  const month = typeof asked === "string" && /^20\d\d-(0[1-9]|1[0-2])$/.test(asked) && asked <= thisMonth ? asked : thisMonth;
  const first = `${month}-01`;
  const rows = await listExpenses(ctx, first, addDays(addMonths(first, 1), -1));

  const kinds = new Map<string, number>();
  for (const r of rows) if (!r.void_reason) kinds.set(r.category, (kinds.get(r.category) ?? 0) + r.amount_dh);
  const total = [...kinds.values()].reduce((a, b) => a + b, 0);
  const near = (step: number) => addMonths(first, step).slice(0, 7);

  return (
    <>
      <PageHead title="Expenses" back="/admin/money" sub={monthLabel(month)} />
      <Body>
        <nav aria-label="Month" className="flex justify-between gap-3">
          <LinkButton href={`/admin/money/expenses?month=${near(-1)}`} icon="back">{monthLabel(near(-1))}</LinkButton>
          {month < thisMonth && <LinkButton href={`/admin/money/expenses?month=${near(1)}`}>{monthLabel(near(1))}</LinkButton>}
        </nav>
        {kinds.size > 0 && (
          <Panel title="What it went on">
            <Facts rows={[...[...kinds].sort((a, b) => b[1] - a[1]).map(([kind, dh]): [string, string] => [kind, formatDh(dh)]), ["Total", formatDh(total), "strong"]]} />
          </Panel>
        )}
        <Expenses rows={rows} kinds={[...EXPENSE_KINDS]} today={today} month={month} />
      </Body>
    </>
  );
}
