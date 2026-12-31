/** One past sale: what was sold, how it was paid, what happened since, and what can still be done. */

import Link from "next/link";
import { Fragment } from "react";
import { CHANNEL, formatDh, fullDay, METHOD, mobileLabel, momentLabel } from "@/components/admin/format";
import { Badge, Body, Facts, LinkButton, Notice, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import type { SaleView } from "@/lib/admin/services/sales";
import type { Settings } from "@/lib/admin/services/settings";
import { backLines, deliveryLeft, paidMostlyBy } from "./back";
import { CancelSale } from "./CancelSale";
import { allReturned, giveBack, isCancelled, salePaper } from "./doc";
import { LineCost } from "./LineCost";
import { SendBar, Share, SharePanel } from "./ShareDoc";
import { ShortNotice } from "./ShortNotice";

export type May = { customers: boolean; returns: boolean; warranties: boolean; orders: boolean; costs: boolean };
const KIND: Record<string, string> = { return: "Return", cancel: "Cancelled", exchange: "Exchange" };

export function SaleDetails({ sale, shop, may, justReturned }: { sale: SaleView; shop: Settings; may: May; justReturned: number | null }) {
  const cancelled = isCancelled(sale);
  const allBack = allReturned(sale);
  const paper = salePaper(sale, shop);
  const just = sale.returns.find((r) => r.id === justReturned);
  const cash = sale.payments.filter((p) => p.method === "cash").reduce((a, p) => a + p.amount_dh, 0);
  const canReturn = may.returns && !cancelled && !allBack;
  // Everything came back but not the delivery fee: that can still be given back.
  const feeOnly = may.returns && !cancelled && allBack && deliveryLeft(sale) > 0;

  return (
    <Share paper={paper} mobile={sale.customer_mobile}>
      <PageHead title={`Sale ${sale.no}`} back="/admin/sales" sub={`${momentLabel(sale.at)}, ${CHANNEL[sale.channel]}, by ${sale.who}`}>
        {(cancelled || paper.returnedDh > 0) && <Badge tone={cancelled || allBack ? "bad" : "gold"}>{cancelled ? "Cancelled" : allBack ? "Returned" : "Part returned"}</Badge>}
      </PageHead>
      <Body wide>
        {just && (
          <Notice tone="good" title={just.kind === "cancel" ? "Sale cancelled" : "Return saved"}>
            {giveBack(just.refunds).map((line) => <p key={line} className="text-lg font-semibold">{line}</p>)}
          </Notice>
        )}
        <ShortNotice lines={sale.lines} />
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-start">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel title="Items" pad={false}>
              <Rows>
                {sale.lines.map((l) => (
                  <Fragment key={l.id}>
                    <Row title={l.size_en ? `${l.name_en} (${l.size_en})` : l.name_en}
                      sub={<><span className="block">{l.qty} × {formatDh(l.unit_dh)}</span>{l.returned_qty > 0 && <Badge tone="gold">{l.returned_qty} returned</Badge>}</>}
                      end={formatDh(l.line_dh)} />
                    {may.costs && l.kind === "service" && l.cost_dh === null && <li className="px-4 py-2"><LineCost lineId={l.id} name={l.name_en} qty={l.qty} /></li>}
                  </Fragment>
                ))}
              </Rows>
              <div className="border-t border-line p-4">
                <Facts rows={[
                  (sale.discount_dh > 0 || sale.delivery_dh > 0 || sale.tax_dh > 0) && ["Subtotal", formatDh(sale.subtotal_dh)],
                  sale.discount_dh > 0 && [sale.discount_label ?? "Discount", formatDh(-sale.discount_dh)],
                  sale.delivery_dh > 0 && ["Delivery", formatDh(sale.delivery_dh)],
                  sale.tax_dh > 0 && [shop.taxName, formatDh(sale.tax_dh)],
                  ["Total", formatDh(sale.total_dh), "strong"],
                  paper.returnedDh > 0 && ["Returned", formatDh(-paper.returnedDh)],
                ]} />
              </div>
            </Panel>

            <Panel title="Paid by">
              <Facts rows={[
                ...sale.payments.map((p): [string, string] => [[METHOD[p.method], p.method === "exchange" ? sale.exchange_no : p.reference].filter(Boolean).join(" "), formatDh(p.amount_dh)]),
                sale.payments.length === 0 && ["Nothing to pay", formatDh(0)],
                paper.changeDh > 0 && ["Cash given", formatDh(cash + paper.changeDh)],
                paper.changeDh > 0 && ["Change", formatDh(paper.changeDh)],
              ]} />
            </Panel>

            <Panel title="Customer" pad={false}>
              {sale.customer_id !== null && sale.customer_mobile ? (
                <Rows>
                  <Row href={may.customers ? `/admin/customers/${sale.customer_id}` : undefined} title={sale.customer_name || mobileLabel(sale.customer_mobile)} sub={sale.customer_name ? mobileLabel(sale.customer_mobile) : undefined} />
                </Rows>
              ) : <p className="p-4 text-soft">No customer on this sale.</p>}
              {sale.note && <p className="border-t border-line p-4 [overflow-wrap:anywhere]"><span className="text-soft">Note: </span>{sale.note}</p>}
            </Panel>

            {sale.returns.length > 0 && (
              <Panel title="Returns and exchanges" pad={false}>
                <Rows>
                  {sale.returns.map((r) => (
                    <Row key={r.id} href={r.new_sale_id !== null ? `/admin/sales/${r.new_sale_id}` : undefined} title={`${KIND[r.kind]} ${r.no}`} end={formatDh(-r.total_dh)}
                      sub={<><span className="block">{momentLabel(r.at)}</span><span className="block">{r.reason}</span>{giveBack(r.refunds).map((line) => <span key={line} className="block">{line}</span>)}{r.refunds.filter((x) => x.method === "exchange").map((x, i) => <span key={i} className="block">{formatDh(x.amount_dh)} went towards the new items</span>)}</>} />
                  ))}
                </Rows>
              </Panel>
            )}
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <SharePanel title="Receipt" send={false} />

            {feeOnly && <LinkButton href={`/admin/sales/${sale.id}/return`} full>Refund the delivery</LinkButton>}
            {(canReturn || (may.warranties && !cancelled && !allBack)) && (
              <div className="flex flex-col gap-3">
                {canReturn && <LinkButton href={`/admin/sales/${sale.id}/return`} full>Return items</LinkButton>}
                {canReturn && <LinkButton href={`/admin/sales/${sale.id}/exchange`} full>Exchange</LinkButton>}
                {may.warranties && !cancelled && !allBack && <LinkButton href={`/admin/warranties/new?sale=${sale.id}`} full icon="warranties">Make a warranty</LinkButton>}
                {canReturn && <CancelSale saleId={sale.id} lines={backLines(sale)} deliveryDh={deliveryLeft(sale)} unpaidDh={sale.unpaidDh} hasCustomer={sale.customer_id !== null} paidBy={paidMostlyBy(sale, sale.customer_id !== null)} job={sale.job_id !== null} />}
              </div>
            )}

            {sale.warranties.length > 0 && (
              <Panel title="Warranties" pad={false}>
                <Rows>{sale.warranties.map((w) => <Row key={w.id} href={may.warranties ? `/admin/warranties/${w.id}` : undefined} title={w.product} sub={`${w.no}, until ${fullDay(w.ends_on)}`} />)}</Rows>
              </Panel>
            )}

            {may.orders && (sale.job_id !== null || sale.online_order_id !== null) && (
              <Panel pad={false}>
                <Rows>
                  {sale.job_id !== null && <Row href={`/admin/orders/job/${sale.job_id}`} title="Open the PPF job" />}
                  {sale.online_order_id !== null && <Row href={`/admin/orders/online/${sale.online_order_id}`} title="Open the website order" />}
                </Rows>
              </Panel>
            )}

            {may.costs && <Profit sale={sale} />}
          </div>
        </div>
      </Body>
      <SendBar />
    </Share>
  );
}

/** The server sends costs only to accounts that may see them. */
function Profit({ sale }: { sale: SaleView }) {
  const missing = sale.lines.filter((l) => l.cost_dh === null && l.returned_qty < l.qty);
  return (
    <Panel title="Cost and profit, only for you">
      {sale.profitDh !== null ? (
        <Facts rows={[
          [sale.returns.length ? "Cost after returns" : "Cost", formatDh(sale.lines.reduce((a, l) => a + (l.cost_dh ?? 0) - (l.returned_cost_dh ?? 0), 0))],
          [sale.returns.length ? "Profit after returns" : "Profit", formatDh(sale.profitDh), "strong"],
        ]} />
      ) : sale.costMissing ? (
        <div className="flex flex-col items-start gap-2">
          <p>Profit is not complete because a cost is missing.</p>
          {missing.map((l) => l.variant_id !== null
            ? <Link key={l.id} href={`/admin/stock/${l.variant_id}`} className="py-2 font-medium underline underline-offset-4">Enter the cost of {l.name_en}</Link>
            : <p key={l.id} className="text-sm text-soft">No cost was entered for {l.name_en}.</p>)}
        </div>
      ) : null}
    </Panel>
  );
}
