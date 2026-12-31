import type { Metadata } from "next";
import Link from "next/link";
import { fullDay, formatDh } from "@/components/admin/format";
import { Icon } from "@/components/admin/icons";
import { Breakdown } from "@/components/admin/money/Breakdown";
import { OwnDates } from "@/components/admin/money/OwnDates";
import { Received } from "@/components/admin/money/Received";
import { Sum } from "@/components/admin/money/Sum";
import { Body, LinkButton, Notice, PageHead, Panel, Row, Rows, Tabs } from "@/components/admin/ui";
import { balances, figures, received, typedWithoutCost } from "@/lib/admin/services/reports";
import { requireAdmin } from "@/lib/admin/session";
import { breakdown } from "./breakdown";
import { pickPeriod, pickView, PRESETS, VIEWS, type Query } from "./period";

export const metadata: Metadata = { title: "Money" };

const next = <Icon name="next" size={20} />;
/** An amount with its arrow, or the same space when the row goes nowhere, so the figures line up. */
const amount = (dh: number, goes = false) => (
  <span className="flex items-center gap-2">{formatDh(dh)}{goes ? next : <span className="w-5" />}</span>
);

function Shortcuts({ className }: { className: string }) {
  return (
    <Panel pad={false} className={className}>
      <Rows>
        <Row href="/admin/money/close" start={<Icon name="check" />} title="Close the day" sub="Count the cash drawer" end={next} />
        <Row href="/admin/money/expenses" start={<Icon name="money" />} title="Expenses" sub="Rent, salaries, supplies" end={next} />
        <Row href="/admin/money/suppliers" start={<Icon name="truck" />} title="Suppliers" sub="Who you owe, and paying them" end={next} />
      </Rows>
    </Panel>
  );
}

export default async function MoneyPage({ searchParams }: { searchParams: Promise<Query> }) {
  const { ctx } = await requireAdmin("money");
  const query = await searchParams;
  const period = pickPeriod(query, ctx.now);
  const view = pickView(query, period);
  const [f, paid, now, typed] = await Promise.all([figures(ctx, period.from, period.to), received(ctx, period.from, period.to), balances(ctx), typedWithoutCost(ctx, period.from, period.to)]);
  const table = await breakdown(ctx, period, view, f);
  const { from, to } = period;
  const days = from === to ? fullDay(from) : `${fullDay(from, from.slice(0, 4) !== to.slice(0, 4))} to ${fullDay(to)}`;
  const periodHref = (name: string) => `/admin/money?period=${name}`;
  const ownHref = `/admin/money?from=${from}&to=${to}`;

  return (
    <>
      <PageHead title="Money" sub={days} />
      <Body wide>
        <Tabs label="Period" active={period.preset === "own" ? ownHref : periodHref(period.preset)}
          items={[...PRESETS.map((p) => ({ href: periodHref(p.name), label: p.label })), { href: ownHref, label: "Own dates" }]} />
        {period.preset === "own" && <OwnDates key={period.query} from={from} to={to} />}
        {/* On a phone these come first; on a computer they sit in the right column. */}
        <Shortcuts className="lg:hidden" />

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="flex flex-col gap-5">
            <Panel title="Profit">
              <Sum f={f} />
              <p className="mt-3 text-sm text-soft">
                Sales are after discounts and returns, with delivery. {f.sale_count} {f.sale_count === 1 ? "sale" : "sales"}, {f.return_count} {f.return_count === 1 ? "return" : "returns"}.
                {f.tax_dh !== 0 && ` Tax collected, not counted above: ${formatDh(f.tax_dh)}.`}
              </p>
            </Panel>
            {f.cost_missing > 0 && (
              <Notice tone="gold" title="Profit looks higher than it is">
                Some sold items have no cost yet.
                {f.cost_missing > typed.n && <Link href="/admin/stock?show=nocost" className="flex min-h-11 items-center font-semibold underline underline-offset-4">Enter what the items cost</Link>}
                {typed.sale_id !== null && <Link href={`/admin/sales/${typed.sale_id}`} className="flex min-h-11 items-center font-semibold underline underline-offset-4">Enter the cost on the sale</Link>}
              </Notice>
            )}
            <Panel title="Money received">
              <Received rows={paid} />
            </Panel>
          </div>
          <div className="flex flex-col gap-5">
            <Panel title="Right now" pad={false}>
              <Rows>
                <Row href="/admin/customers?filter=owes" title="Customers owe me" end={amount(now.customers_owe_dh, true)} />
                <Row title="Money I hold for customers" sub="Paid in advance" end={amount(now.held_dh)} />
                <Row href="/admin/money/suppliers" title="I owe suppliers" end={amount(now.suppliers_owed_dh, true)} />
                <Row title="What my stock cost" end={amount(now.stock_value_dh)}
                  sub={now.stock_cost_missing > 0 ? `${now.stock_cost_missing} ${now.stock_cost_missing === 1 ? "item has" : "items have"} no cost yet, so this is lower than it should be` : undefined} />
              </Rows>
            </Panel>
            <Shortcuts className="hidden lg:block" />
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Tabs label="Show the money" active={`/admin/money?${period.query}&view=${view}`}
            items={VIEWS.map((v) => ({ href: `/admin/money?${period.query}&view=${v.name}`, label: v.label }))} />
          <Breakdown {...table} />
          <div>
            <LinkButton href={`/api/admin/export/money?from=${from}&to=${to}`} icon="down">Download Excel</LinkButton>
          </div>
        </div>
      </Body>
    </>
  );
}
