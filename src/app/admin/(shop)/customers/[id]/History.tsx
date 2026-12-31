import Link from "next/link";
import { FirstFew } from "@/components/admin/customers/FirstFew";
import { dayLabel, formatDh, fullDay, METHOD, today } from "@/components/admin/format";
import { Badge, Panel, Row, type Tone } from "@/components/admin/ui";
import type { customerPage } from "@/lib/admin/services/customers";
import type { listQuotes } from "@/lib/admin/services/sales";

type Page = NonNullable<Awaited<ReturnType<typeof customerPage>>>;
const day = (at: string) => dayLabel(today(new Date(at)));
const joined = (...parts: (string | null | undefined)[]) => parts.filter(Boolean).join(", ");

export function Purchases({ timeline, cut, mobile }: { timeline: Page["timeline"]; cut: boolean; mobile: string }) {
  const rows = timeline.filter((t) => t.what !== "payment");
  return (
    <Panel title="Purchases and returns" pad={false}>
      {rows.length === 0 && <p className="p-4 text-soft">Nothing bought yet. Tap “Sell to them” to make a sale.</p>}
      <FirstFew rows={rows.map((t) => (
        <Row key={`${t.what}-${t.no}`} href={`/admin/sales/${t.id}`}
          title={t.what === "return" ? `Returned: ${t.label}` : t.label || t.no}
          sub={joined(t.no, day(t.at))}
          end={formatDh(t.amount_dh)} />
      ))} />
      {cut && (
        <p className="border-t border-line p-4">
          <Link className="font-medium underline underline-offset-4" href={`/admin/sales?q=${encodeURIComponent(mobile)}`}>Older ones are in Sales</Link>
        </p>
      )}
    </Panel>
  );
}

export function Payments({ timeline }: { timeline: Page["timeline"] }) {
  const rows = timeline.filter((t) => t.what === "payment");
  if (rows.length === 0) return null;
  return (
    <Panel title="Money paid on account" pad={false}>
      <FirstFew rows={rows.map((t) => (
        <Row key={t.id} title={t.amount_dh > 0 ? "They paid" : "You gave back"} sub={joined(METHOD[t.method ?? ""], t.label, day(t.at))} end={formatDh(Math.abs(t.amount_dh))} />
      ))} />
    </Panel>
  );
}

export function Warranties({ warranties }: { warranties: Page["warranties"] }) {
  if (warranties.length === 0) return null;
  return (
    <Panel title="Warranties" pad={false}>
      <FirstFew rows={warranties.map((w) => {
        const [tone, words]: [Tone, string] = w.state === "valid" ? ["good", `Until ${fullDay(w.ends_on)}`] : w.state === "cancelled" ? ["plain", "Cancelled"] : w.state === "not_started" ? ["info", "Not started yet"] : ["bad", `Ended ${fullDay(w.ends_on)}`];
        return <Row key={w.id} href={`/admin/warranties/${w.id}`} title={w.product} sub={<>{w.no} <Badge tone={tone}>{words}</Badge></>} />;
      })} />
    </Panel>
  );
}

const JOB: Record<string, string> = { booked: "Booked", in_progress: "In progress", done: "Done", cancelled: "Cancelled" };

export function Jobs({ jobs }: { jobs: Page["jobs"] }) {
  if (jobs.length === 0) return null;
  return (
    <Panel title="PPF jobs" pad={false}>
      <FirstFew rows={jobs.map((j) => (
        <Row key={j.id} href={`/admin/orders/job/${j.id}`} title={j.title} sub={joined(j.no, day(j.at))} endSub={JOB[j.status] ?? j.status} />
      ))} />
    </Panel>
  );
}

const QUOTE: Record<string, string> = { open: "Open", sold: "Sold", closed: "Closed" };

export function Quotes({ quotes }: { quotes: Awaited<ReturnType<typeof listQuotes>> }) {
  if (quotes.length === 0) return null;
  return (
    <Panel title="Quotes" pad={false}>
      <FirstFew rows={quotes.map((q) => (
        <Row key={q.id} href={`/admin/quotes/${q.id}`} title={q.no} sub={day(q.at)} end={formatDh(q.total_dh)} endSub={QUOTE[q.status] ?? q.status} />
      ))} />
    </Panel>
  );
}

export function Requests({ leads }: { leads: Page["leads"] }) {
  const open = leads.filter((l) => l.status === "new" || l.status === "messaged");
  if (open.length === 0) return null;
  return (
    <Panel title="Open requests" pad={false}>
      <FirstFew rows={open.map((l) => (
        <Row key={l.id} href={`/admin/orders/request/${l.id}`} title={l.kind === "reserve" ? "Waiting for an item" : "WhatsApp order from the website"} sub={joined(l.ref, day(l.at))} endSub={l.status === "new" ? "New" : "Messaged"} />
      ))} />
    </Panel>
  );
}
