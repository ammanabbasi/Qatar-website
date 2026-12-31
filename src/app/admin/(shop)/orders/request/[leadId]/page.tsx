import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDh, itemLabel, mobileLabel, momentLabel, whatsappTo } from "@/components/admin/format";
import { cartMessage, itemWaitingMessage, waitingItem } from "@/components/admin/orders/messages";
import { CloseButton, MessageRequest, ReopenButton } from "@/components/admin/orders/RequestActions";
import { stockWords } from "@/components/admin/orders/words";
import { Badge, Body, Facts, LinkButton, Notice, PageHead, Panel, Row, Rows, TillBar } from "@/components/admin/ui";
import { getLead } from "@/lib/admin/services/leads";
import { listItems } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Request" };

export default async function RequestPage({ params }: { params: Promise<{ leadId: string }> }) {
  const { ctx } = await requireAdmin("orders");
  const { leadId } = await params;
  if (!/^\d{1,9}$/.test(leadId)) notFound();
  const lead = await getLead(ctx, Number(leadId));
  if (!lead) notFound();
  const items = await listItems(ctx);
  const find = (id: number | null) => items.find((i) => i.id === id);

  const cart = lead.kind === "cart";
  const wanted = cart
    ? (lead.detail.lines ?? []).map((l) => ({ id: l.variantId, label: itemLabel({ name: l.name, size: l.size }), qty: l.qty, unitDh: l.unitDh, out: l.out === true }))
    : [{ id: lead.variant_id, label: itemLabel({ name: lead.item ?? "Item", size: lead.size }), qty: lead.qty ?? 1, unitDh: find(lead.variant_id)?.price_dh ?? null, out: false }];
  const priced = wanted.every((w) => w.unitDh !== null);
  const totalDh = cart ? lead.total_dh : priced ? wanted.reduce((a, w) => a + w.unitDh! * w.qty, 0) : null;
  const open = lead.status === "new" || lead.status === "messaged";
  const item = find(lead.variant_id);
  const available = !cart && item !== undefined && !item.coming_soon && (!item.counted || item.packs >= 1);
  const message = cart
    ? cartMessage({
        language: lead.language, name: lead.name, ref: lead.ref, totalDh,
        lines: (lead.detail.lines ?? []).filter((l) => !l.out).map((l) => `${l.qty} × ${itemLabel({ name: lead.language === "ar" ? l.nameAr : l.name, size: lead.language === "ar" ? l.sizeAr : l.size })}`),
      })
    : itemWaitingMessage({ language: lead.language, name: lead.name, item: waitingItem(lead), qty: wanted[0].qty, priceDh: wanted[0].unitDh, available });
  const d = lead.detail;

  return (
    <>
      <PageHead title={cart ? "WhatsApp order" : "Reservation"} sub={`${lead.ref}, ${momentLabel(lead.at)}`} back={`/admin/orders?kind=${cart ? "whatsapp" : "reserve"}`} />
      <Body>
        {lead.status === "sold" && (
          <Notice tone="good" title="Sold">
            {lead.sale_id !== null && <LinkButton href={`/admin/sales/${lead.sale_id}`}>Open receipt {lead.sale_no}</LinkButton>}
          </Notice>
        )}
        {lead.status === "closed" && <Notice tone="plain" title="Closed">{lead.closed_reason}</Notice>}
        {lead.status === "messaged" && lead.messaged_at && <Notice>Messaged {momentLabel(lead.messaged_at)}.</Notice>}

        <Panel title="What they want" pad={false}>
          <Rows>
            {wanted.map((w, i) => {
              const stock = stockWords(find(w.id), w.qty);
              return (
                <Row key={i} href={w.id !== null && find(w.id) ? `/admin/stock/${w.id}` : undefined} title={`${w.qty} × ${w.label}`}
                  sub={w.out ? "Sold out when they ordered, so not in the total" : open ? <Badge tone={stock.tone}>{stock.text}</Badge> : undefined} strike={w.out}
                  end={w.out ? undefined : w.unitDh === null ? "No price" : formatDh(w.unitDh * w.qty)} />
              );
            })}
          </Rows>
          <div className="border-t border-line p-4">
            <Facts rows={[
              (d.discountDh ?? 0) > 0 && ["Website offer", `-${formatDh(d.discountDh!)}`],
              d.fulfilment === "delivery" && d.deliveryDh !== null && d.deliveryDh !== undefined && ["Delivery", formatDh(d.deliveryDh)],
              ["Total", totalDh === null ? "Price to confirm" : formatDh(totalDh), "strong"],
            ]} />
          </div>
        </Panel>

        {cart && (d.fulfilment || d.area || d.address || d.notes) && (
          <Panel title="Delivery or pickup">
            <Facts rows={[
              d.fulfilment ? ["How", d.fulfilment === "delivery" ? "Delivery" : "Pickup at the shop"] : null,
              d.area ? ["Area", d.area] : null,
              d.address ? ["Address", d.address] : null,
              d.notes ? ["Their note", d.notes] : null,
            ]} />
          </Panel>
        )}

        <Panel title="Customer">
          <div className="flex flex-col gap-3">
            <Facts rows={[["Name", lead.name], ["Mobile", mobileLabel(lead.mobile)], ["Language", lead.language === "ar" ? "Arabic" : "English"]]} />
            <MessageRequest id={lead.id} href={whatsappTo(lead.mobile, message)} mark={open && (cart || available)} />
            <div className="grid grid-cols-2 gap-2">
              <LinkButton href={`tel:${lead.mobile}`}>Call</LinkButton>
              <LinkButton href={`/admin/customers/${lead.customer_id}`}>Customer page</LinkButton>
            </div>
          </div>
        </Panel>

        {open && <CloseButton id={lead.id} name={lead.name} />}
        {lead.status === "closed" && <ReopenButton id={lead.id} />}
      </Body>
      {open && (
        <TillBar label="Total" amount={totalDh === null ? "To confirm" : formatDh(totalDh)}>
          <LinkButton kind="main" size="lg" href={`/admin/sell?lead=${lead.id}`}>Turn into a sale</LinkButton>
        </TillBar>
      )}
    </>
  );
}
