import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDh, fullDay, mobileLabel, momentLabel, today } from "@/components/admin/format";
import { CloseQuote } from "@/components/admin/sales/CloseQuote";
import { quotePaper } from "@/components/admin/sales/doc";
import { Share, SharePanel } from "@/components/admin/sales/ShareDoc";
import { Badge, Body, Facts, LinkButton, Notice, PageHead, Panel, Row, Rows, TillBar } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { getQuote } from "@/lib/admin/services/sales";
import { getSettings } from "@/lib/admin/services/settings";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Quote" };

export default async function QuotePage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("sell");
  const { id } = await params;
  const quote = /^\d{1,9}$/.test(id) ? await getQuote(ctx, Number(id)) : null;
  if (!quote) notFound();
  const shop = await getSettings();
  const open = quote.status === "open";
  const ran = open && quote.valid_until !== null && quote.valid_until < today();
  const { totals, lines, discountLabel, note } = quote.content;

  return (
    <Share paper={quotePaper(quote, shop)} mobile={quote.customer_mobile}>
      <PageHead title={`Quote ${quote.no}`} back="/admin/quotes" sub={momentLabel(quote.at)}>
        {!open && <Badge tone={quote.status === "sold" ? "good" : "plain"}>{quote.status === "sold" ? "Sold" : "Closed"}</Badge>}
      </PageHead>
      <Body wide>
        {ran && <Notice tone="gold" title={`This quote ran out on ${fullDay(quote.valid_until!)}.`}>Check the prices before you sell.</Notice>}
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel title="Items" pad={false}>
              <Rows>
                {lines.map((l, i) => <Row key={i} title={l.sizeEn ? `${l.nameEn} (${l.sizeEn})` : l.nameEn} sub={`${l.qty} × ${formatDh(l.unitDh)}`} end={formatDh(l.qty * l.unitDh)} />)}
              </Rows>
              <div className="border-t border-line p-4">
                <Facts rows={[
                  (totals.discountDh > 0 || totals.deliveryDh > 0 || totals.taxDh > 0) && ["Subtotal", formatDh(totals.subtotalDh)],
                  totals.discountDh > 0 && [discountLabel ?? "Discount", formatDh(-totals.discountDh)],
                  totals.deliveryDh > 0 && ["Delivery", formatDh(totals.deliveryDh)],
                  totals.taxDh > 0 && [shop.taxName, formatDh(totals.taxDh)],
                  ["Total", formatDh(quote.total_dh), "strong"],
                  quote.valid_until !== null && ["Valid until", fullDay(quote.valid_until)],
                ]} />
              </div>
            </Panel>

            <Panel title="Customer" pad={false}>
              {quote.customer_id !== null && quote.customer_mobile ? (
                <Rows>
                  <Row href={can(ctx, "customers") ? `/admin/customers/${quote.customer_id}` : undefined} title={quote.customer_name || mobileLabel(quote.customer_mobile)} sub={quote.customer_name ? mobileLabel(quote.customer_mobile) : undefined} />
                </Rows>
              ) : <p className="p-4 text-soft">No customer on this quote.</p>}
              {note && <p className="border-t border-line p-4 [overflow-wrap:anywhere]"><span className="text-soft">Note: </span>{note}</p>}
            </Panel>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <SharePanel title="Send or print" />
            {open && <CloseQuote id={quote.id} />}
          </div>
        </div>
      </Body>
      {open && (
        <TillBar label="Total" amount={formatDh(quote.total_dh)}>
          <LinkButton href={`/admin/sell?quote=${quote.id}`} kind="main" size="lg">Turn into a sale</LinkButton>
        </TillBar>
      )}
      {quote.sale_id !== null && (
        <TillBar label="Sold" amount={formatDh(quote.total_dh)}>
          <LinkButton href={`/admin/sales/${quote.sale_id}`} kind="main" size="lg">See the sale</LinkButton>
        </TillBar>
      )}
    </Share>
  );
}
