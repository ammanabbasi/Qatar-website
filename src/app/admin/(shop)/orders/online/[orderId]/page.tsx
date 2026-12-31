import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDh, itemLabel, mobileLabel, momentLabel, whatsappTo } from "@/components/admin/format";
import { onlineMessage, type OnlineMessage } from "@/components/admin/orders/messages";
import { CloseOrderButton, OnlineActions, type OnlineNext } from "@/components/admin/orders/OnlineActions";
import { ORDER_TONE } from "@/components/admin/orders/words";
import { Badge, Body, Facts, LinkButton, Notice, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { searchCustomers } from "@/lib/admin/services/customers";
import { syncWebsiteOrders } from "@/lib/admin/services/online";
import { getOnlineOrder, type OnlineOrderView } from "@/lib/admin/services/orders";
import { listItems } from "@/lib/admin/services/products";
import { getSale } from "@/lib/admin/services/sales";
import { requireAdmin } from "@/lib/admin/session";
import { normaliseMobile } from "@/lib/payments/validate";

export const metadata: Metadata = { title: "Website order" };

function payment(o: OnlineOrderView): string {
  if (o.payStatus === "paid") return o.flags.includes("paid_twice") ? "Paid twice with SADAD" : "Paid with SADAD";
  if (o.payStatus === "review") return o.checked ? "Checked by you" : "Needs checking";
  if (o.payStatus === "failed") return "Payment failed";
  if (o.payStatus === "booked") return "Pays at handover";
  return "Not finished";
}

/** Why SADAD's answer could not be trusted, in shop words. */
function reviewReason(o: OnlineOrderView): string {
  const got = o.events.filter((e) => e.outcome === "paid").at(-1)?.amountDh ?? null;
  if (o.flags.includes("test_payment")) return "SADAD reported a test payment. No money moved.";
  if (o.flags.includes("amount_mismatch") && got !== null) return `SADAD reported a payment of ${formatDh(got)}, but the order is ${formatDh(o.totalDh)}.`;
  return "SADAD reported a payment that does not match this order.";
}

export default async function OnlineOrderPage({ params }: { params: Promise<{ orderId: string }> }) {
  const { ctx } = await requireAdmin("orders");
  const id = decodeURIComponent((await params).orderId);
  if (!/^[A-Za-z0-9-]{1,40}$/.test(id)) notFound();
  // A payment that just arrived gets its sale before it is shown; a failure must not hide the order.
  await syncWebsiteOrders().catch((err: unknown) => console.error(`[admin] order sync: ${err instanceof Error ? err.message : err}`));
  const o = await getOnlineOrder(ctx, id);
  if (!o) notFound();

  const mobile = normaliseMobile(o.customer.mobile);
  // Some orders are not linked to their customer, so the number finds them.
  const customerId = o.customerId ?? (mobile && can(ctx, "customers") ? ((await searchCustomers(ctx, mobile)).find((c) => c.mobile === mobile)?.id ?? null) : null);
  const sale = o.saleId === null ? null : await getSale(ctx, o.saleId);
  const refunded = sale !== null && sale.lines.every((l) => l.returned_qty >= l.qty);
  const waiting = sale?.lines.filter((l) => l.short_open > 0 && l.variant_id !== null) ?? [];
  const items = waiting.length ? await listItems(ctx) : [];
  const short = waiting.map((l) => {
    const item = items.find((i) => i.id === l.variant_id);
    return { variantId: l.variant_id!, label: itemLabel({ name: l.name_en, size: l.size_en }), here: item !== undefined && item.counted && item.on_hand >= l.short_open };
  });

  const paidTwice = o.saleId === null && o.payStatus === "paid" && (o.note?.startsWith("Paid twice") ?? false);
  const toCheck = o.payStatus === "review" && !o.checked;
  const saleHref = o.saleId === null ? undefined : `/admin/sales/${o.saleId}`;

  let next: OnlineNext | null = null;
  const chargedTwice = o.flags.includes("paid_twice") && !o.checked;
  if (toCheck) next = can(ctx, "money") ? { do: "check" } : null;
  else if (chargedTwice && can(ctx, "money")) next = { do: "check" };
  else if (o.payStatus === "paid" && (o.kind === "shop" || paidTwice) && o.step !== "closed" && o.step !== "done") {
    const ready = short.find((s) => s.here) ?? short[0];
    if (paidTwice) next = customerId === null ? null : { do: "customer", href: `/admin/customers/${customerId}` };
    else if (refunded) next = { do: "closed" };
    else if (ready && saleHref && can(ctx, "stock.change")) next = { do: ready.here ? "fill" : "restock", variantId: ready.variantId, item: ready.label, saleHref };
    else if (!ready) next = { do: o.step === "ready" ? "done" : "ready" };
  }

  const delivery = o.shop?.fulfilment === "delivery";
  const messageKind: OnlineMessage = o.payStatus === "awaiting_payment" || o.payStatus === "failed" ? "unpaid" : o.payStatus === "paid" && !paidTwice && short.length === 0 && o.step === "ready" ? (delivery ? "ready_delivery" : "ready_pickup") : "about";
  const settled = o.step === "done" || o.step === "closed";
  // The list does not know about refunds or a second payment; this page does.
  const status = !settled && paidTwice ? { status: "Paid twice", tone: "warn" as const } : !settled && refunded ? { status: "Refunded", tone: "off" as const } : o;

  return (
    <>
      <PageHead title="Website order" sub={`${o.ref}, ${momentLabel(o.createdAt)}`} back="/admin/orders?kind=online" />
      <Body>
        <div><Badge tone={ORDER_TONE[status.tone]}>{status.status}</Badge></div>

        {toCheck && (
          <Notice tone="bad" title="Check this payment before handing anything over">
            <p>{reviewReason(o)}</p>
            <p>Open the SADAD panel and find {o.transaction ? `transaction ${o.transaction}` : "this payment"}. {o.kind === "ppf" ? "If the money did arrive, take it as a deposit on the PPF job." : "If the money did arrive, ring up the sale on the Sell screen."}</p>
            {!can(ctx, "money") && <p>The owner needs to check this.</p>}
          </Notice>
        )}
        {chargedTwice && (
          <Notice tone="bad" title="SADAD took this payment twice">Check both payments in the SADAD panel and refund the extra one there. Then tap &ldquo;I checked this&rdquo;.</Notice>
        )}
        {paidTwice && (
          <Notice tone="bad" title="The same order was paid twice">
            The extra money is on the customer&apos;s account until you give it back. Nothing extra needs to be handed over.
          </Notice>
        )}
        {short.length > 0 && (
          <Notice tone="bad" title="Paid, but an item is not in stock">
            <p>{short.map((s) => s.label).join(", ")}</p>
            <p>Either receive it into stock and hand it over, or give the money back from the sale.</p>
          </Notice>
        )}
        {refunded && <Notice tone="gold" title="Everything on this order was refunded" />}
        {(o.payStatus === "awaiting_payment" || o.payStatus === "failed") && (
          <Notice tone="gold" title="The customer did not finish paying">Nothing to prepare. Send a message if you want to help them.</Notice>
        )}
        {o.note && <Notice title="Note">{o.note}</Notice>}

        {o.shop && (
          <Panel title="Items" pad={false}>
            <Rows>
              {o.shop.lines.map((l, i) => <Row key={i} title={`${l.qty} × ${itemLabel(l)}`} sub={l.qty > 1 ? `${formatDh(l.unitDh)} each` : undefined} end={formatDh(l.lineDh)} />)}
            </Rows>
            <div className="border-t border-line p-4">
              <Facts rows={[
                o.shop.discountDh > 0 && ["Website offer", `-${formatDh(o.shop.discountDh)}`],
                o.shop.deliveryDh > 0 && ["Delivery", formatDh(o.shop.deliveryDh)],
                ["Total", formatDh(o.totalDh), "strong"],
              ]} />
            </div>
          </Panel>
        )}

        {o.shop && (
          <Panel title={delivery ? "Deliver to" : "Pickup"}>
            <Facts rows={[
              delivery ? ["Area", o.shop.area] : ["How", "Collects from the shop"],
              delivery && o.shop.address ? ["Address", o.shop.address] : null,
              o.notes ? ["Their note", o.notes] : null,
            ]} />
          </Panel>
        )}

        <Panel title="Customer">
          <div className="flex flex-col gap-3">
            <Facts rows={[
              ["Name", o.customer.name],
              ["Mobile", mobile ? mobileLabel(mobile) : o.customer.mobile],
              o.customer.email ? ["Email", o.customer.email] : null,
              ["Language", o.language === "ar" ? "Arabic" : "English"],
            ]} />
            {mobile && <LinkButton href={whatsappTo(mobile, onlineMessage(messageKind, o.language, o.customer.name, o.ref))} icon="whatsapp" size="lg" full>WhatsApp</LinkButton>}
            <div className="grid grid-cols-2 gap-2">
              {mobile && <LinkButton href={`tel:${mobile}`}>Call</LinkButton>}
              {customerId !== null && <LinkButton href={`/admin/customers/${customerId}`}>Customer page</LinkButton>}
            </div>
          </div>
        </Panel>

        <Panel title="Payment">
          <div className="flex flex-col gap-3">
            <Facts rows={[
              ["Status", payment(o)],
              ["Amount", formatDh(o.totalDh)],
              o.transaction ? ["SADAD transaction", o.transaction] : null,
            ]} />
            {saleHref && <LinkButton href={saleHref} full>{short.length ? "Open the sale to refund" : `Receipt ${o.saleNo}`}</LinkButton>}
          </div>
        </Panel>

        {paidTwice && o.step !== "closed" && <CloseOrderButton id={o.id} />}
      </Body>
      {next && <OnlineActions id={o.id} label="Total" amount={formatDh(o.totalDh)} next={next} />}
    </>
  );
}
