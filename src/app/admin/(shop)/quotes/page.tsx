import type { Metadata } from "next";
import { dayLabel, formatDh, fullDay, today } from "@/components/admin/format";
import { Badge, Body, Empty, LinkButton, PageHead, Panel, Row, Rows, TillBar } from "@/components/admin/ui";
import { listQuotes } from "@/lib/admin/services/sales";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Quotes" };

type Quote = Awaited<ReturnType<typeof listQuotes>>[number];

function QuoteRow({ quote: q }: { quote: Quote }) {
  const ran = q.status === "open" && q.valid_until !== null && q.valid_until < today();
  return (
    <Row
      href={`/admin/quotes/${q.id}`}
      title={q.customer ?? "No customer"}
      sub={
        <>
          <span className="block">{q.no}, {dayLabel(today(new Date(q.at)))}</span>
          {q.status === "sold" && <Badge tone="good">Sold</Badge>}
          {q.status === "closed" && <Badge>Closed</Badge>}
          {ran && <Badge tone="gold">Ran out {fullDay(q.valid_until!, false)}</Badge>}
          {q.status === "open" && !ran && q.valid_until && <span className="block">Valid until {fullDay(q.valid_until, false)}</span>}
        </>
      }
      end={formatDh(q.total_dh)}
    />
  );
}

export default async function QuotesPage() {
  const { ctx } = await requireAdmin("sell");
  const quotes = await listQuotes(ctx);
  const groups = [
    { title: "Open", quotes: quotes.filter((q) => q.status === "open") },
    { title: "Sold or closed", quotes: quotes.filter((q) => q.status !== "open") },
  ].filter((g) => g.quotes.length > 0);
  return (
    <>
      <PageHead title="Quotes" back="/admin/sales" />
      <Body>
        {groups.length === 0 && <Empty title="No quotes yet" text="On the sell screen, add the items and save them as a quote." />}
        {groups.map((g) => (
          <Panel key={g.title} title={g.title} pad={false}>
            <Rows>{g.quotes.map((q) => <QuoteRow key={q.id} quote={q} />)}</Rows>
          </Panel>
        ))}
      </Body>
      <TillBar>
        <LinkButton href="/admin/sell" kind="main" size="lg">New quote</LinkButton>
      </TillBar>
    </>
  );
}
