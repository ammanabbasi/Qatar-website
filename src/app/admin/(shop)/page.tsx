import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/admin/icons";
import { AutoRefresh } from "@/components/admin/AutoRefresh";
import { formatDh, fullDay, METHOD } from "@/components/admin/format";
import { Badge, Body, Facts, LinkButton, PageHead, Panel, Row, Rows, Thumb } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { requireAdmin } from "@/lib/admin/session";
import { todayPage, type Alert } from "@/lib/admin/services/today";

export const metadata: Metadata = { title: "Today" };

const ICONS: Record<string, IconName> = { review: "warn", short: "warn", twice: "money", prepare: "truck", whatsapp: "whatsapp", jobs: "car", jobs_today: "car", back: "customers", claims: "warranties", close: "money", cost: "money", count: "stock" };

export default async function TodayPage() {
  const { ctx } = await requireAdmin("sell");
  const t = await todayPage(ctx);
  const f = t.figures;
  const needs = t.alerts.filter((a) => a.tone !== "info");
  const later = t.alerts.filter((a) => a.tone === "info");
  return (
    <>
      <AutoRefresh seconds={60} />
      <PageHead title="Today" sub={fullDay(t.day)}>
        <LinkButton href="/admin/sell" kind="main" icon="sell">New sale</LinkButton>
      </PageHead>
      <Body wide>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="flex flex-col gap-5">
            {/* What needs the owner comes before any number: that is why this screen is opened. */}
            <Panel title="Needs you" pad={false}>
              {needs.length === 0 ? <p className="flex items-center gap-3 p-4 font-medium"><Icon name="check" className="text-good" />Nothing right now.</p> : <Rows>{needs.map((a) => <AlertRow key={a.key} alert={a} />)}</Rows>}
            </Panel>
            {t.low.length > 0 && (
              <Panel title="Running low" pad={false} action={t.low.length > 8 ? <LinkButton size="sm" kind="quiet" href="/admin/stock?show=low">See all {t.low.length}</LinkButton> : undefined}>
                <Rows>
                  {t.low.slice(0, 8).map((i) => (
                    <Row key={i.id} href={`/admin/stock/${i.id}`} start={<Thumb src={i.image} size={40} />} title={i.size ? `${i.name} (${i.size})` : i.name} end={<Badge tone={i.packs === 0 ? "bad" : "gold"}>{i.packs === 0 ? "Out" : `${i.packs} left`}</Badge>} />
                  ))}
                </Rows>
              </Panel>
            )}
            {later.length > 0 && <Panel title="When you have time" pad={false}><Rows>{later.map((a) => <AlertRow key={a.key} alert={a} />)}</Rows></Panel>}
          </div>
          {f && (
            <div className="flex flex-col gap-5">
              <Panel title="So far today" action={<LinkButton size="sm" kind="quiet" href="/admin/money">Money</LinkButton>}>
                <Facts rows={[
                  ["Sales", formatDh(f.sales_dh), "strong"],
                  [f.sale_count === 1 ? "1 sale" : `${f.sale_count} sales`, f.returns_dh > 0 ? `after ${formatDh(f.returns_dh)} returned` : ""],
                  ["Gross profit", formatDh(f.gross_dh)],
                  f.expenses_dh > 0 && ["Expenses", `-${formatDh(f.expenses_dh)}`],
                  f.lost_dh !== 0 && ["Stock lost", formatDh(-f.lost_dh)],
                  ["Net profit", formatDh(f.net_dh), "strong"],
                ]} />
                {f.cost_missing > 0 && <p className="mt-3 text-sm text-gold-ink">Profit reads too high: {f.cost_missing} {f.cost_missing === 1 ? "sale has" : "sales have"} no cost yet.</p>}
              </Panel>
              <Panel title="Money received">
                {t.received && t.received.length > 0
                  ? <Facts rows={[...t.received.map((r): [string, string] => [METHOD[r.method], formatDh(r.in_dh - r.out_dh)]), ["Total", formatDh(t.receivedDh ?? 0), "strong"]]} />
                  : <p className="text-soft">Nothing yet.</p>}
              </Panel>
              {can(ctx, "money") && (
                <Panel pad={false}>
                  <Rows>
                    <Row href="/admin/money/close" title="Close the day" sub={t.expectedCashDh === null ? "Count the cash drawer" : `${formatDh(t.expectedCashDh)} should be in the drawer`} end={<Icon name="next" size={20} />} />
                    <Row href="/admin/orders/waiting" title={t.waiting === 0 ? "Nobody is waiting for an item" : `${t.waiting} ${t.waiting === 1 ? "person is" : "people are"} waiting for an item`} end={<Icon name="next" size={20} />} />
                    <Row href="/admin/sales" title="Past sales" end={<Icon name="next" size={20} />} />
                  </Rows>
                </Panel>
              )}
            </div>
          )}
        </div>
      </Body>
    </>
  );
}

function AlertRow({ alert }: { alert: Alert }) {
  return (
    <Row href={alert.href} title={<span className={alert.tone === "urgent" ? "text-bad" : ""}>{alert.title}</span>} sub={alert.text}
      start={<span className={`grid size-10 shrink-0 place-items-center rounded-lg ${alert.tone === "urgent" ? "bg-bad-pale text-bad" : alert.tone === "todo" ? "bg-gold-pale text-gold-ink" : "bg-sunk text-soft"}`}><Icon name={ICONS[alert.key] ?? "next"} size={20} /></span>}
      end={<Icon name="next" size={20} className="text-soft" />} />
  );
}
