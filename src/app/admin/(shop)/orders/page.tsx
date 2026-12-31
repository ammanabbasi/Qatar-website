import type { Metadata } from "next";
import { dayLabel, formatDh, mobileLabel, today } from "@/components/admin/format";
import { AutoRefresh } from "@/components/admin/orders/AutoRefresh";
import { ORDER_TONE, statusWords } from "@/components/admin/orders/words";
import { Badge, Body, Empty, LinkButton, PageHead, Panel, Row, Rows, Tabs, TillBar } from "@/components/admin/ui";
import { listOrders, type OrderKind } from "@/lib/admin/services/orders";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Orders" };

const KINDS: { kind: OrderKind | "all"; label: string; one: string; empty: string }[] = [
  { kind: "all", label: "All", one: "", empty: "Website orders and bookings appear here by themselves." },
  { kind: "online", label: "Online", one: "Website order", empty: "Orders paid on the website appear here by themselves." },
  { kind: "ppf", label: "PPF jobs", one: "PPF job", empty: "Tap New PPF job to book one. Website bookings appear here by themselves." },
  { kind: "reserve", label: "Reservations", one: "Reservation", empty: "People who reserve a sold-out item on the website appear here." },
  { kind: "whatsapp", label: "WhatsApp", one: "WhatsApp order", empty: "Carts sent from the website on WhatsApp appear here." },
];

const address = (kind: OrderKind | "all", show: "open" | "all") => {
  const q = new URLSearchParams({ ...(kind !== "all" ? { kind } : {}), ...(show === "all" ? { show } : {}) }).toString();
  return q ? `/admin/orders?${q}` : "/admin/orders";
};

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ kind?: string; show?: string }> }) {
  const { ctx } = await requireAdmin("orders");
  const asked = await searchParams;
  const current = KINDS.find((k) => k.kind === asked.kind) ?? KINDS[0];
  const show = asked.show === "all" ? "all" : "open";
  // listOrders picks up new website orders first, and every kind is read once so each tab can show its count.
  const all = await listOrders(ctx, { show, kind: "all" });
  const rows = current.kind === "all" ? all : all.filter((r) => r.kind === current.kind);
  const count = (kind: OrderKind | "all") => (show === "open" ? all.filter((r) => kind === "all" || r.kind === kind).length : undefined);

  return (
    <>
      <AutoRefresh />
      <PageHead title="Orders" />
      <Body>
        <Tabs label="Kind of order" active={address(current.kind, show)} items={KINDS.map((k) => ({ href: address(k.kind, show), label: k.label, count: count(k.kind) }))} />
        <Tabs label="Open or all" active={address(current.kind, show)} items={[{ href: address(current.kind, "open"), label: "Open" }, { href: address(current.kind, "all"), label: "Include finished" }]} />
        {rows.length === 0 ? (
          <Empty title={show === "open" ? "Nothing open" : "Nothing here yet"} text={current.empty} />
        ) : (
          <Panel pad={false}>
            <Rows>
              {rows.map((r) => (
                <Row key={r.key} href={r.href} title={<span className="line-clamp-2">{r.title || r.ref}</span>}
                  sub={
                    <>
                      <span className="block">{r.name || mobileLabel(r.mobile)}</span>
                      <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
                        <Badge tone={ORDER_TONE[r.tone]}>{statusWords(r.status)}</Badge>
                        <span>{current.kind === "all" ? `${KINDS.find((k) => k.kind === r.kind)?.one} ${r.ref}` : r.ref}</span>
                      </span>
                    </>
                  }
                  end={r.amountDh === null ? undefined : formatDh(r.amountDh)}
                  endSub={dayLabel(today(new Date(r.at)))} />
              ))}
            </Rows>
          </Panel>
        )}
      </Body>
      <TillBar>
        <LinkButton href="/admin/orders/waiting">People waiting</LinkButton>
        <LinkButton kind="main" href="/admin/orders/job/new">New PPF job</LinkButton>
      </TillBar>
    </>
  );
}
