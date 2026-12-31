/** The calm screen right after a sale: what was paid, what to hand back, and the receipt. */

import { formatDh } from "@/components/admin/format";
import { Icon } from "@/components/admin/icons";
import { Body, LinkButton, PageHead, TillBar } from "@/components/admin/ui";
import type { SaleView } from "@/lib/admin/services/sales";
import type { Settings } from "@/lib/admin/services/settings";
import { giveBack, salePaper } from "./doc";
import { Share, ShareNow } from "./ShareDoc";
import { ShortNotice } from "./ShortNotice";

/** `refunds` is what went back on the sale this one was exchanged from. */
export function SaleDone({ sale, shop, refunds }: { sale: SaleView; shop: Settings; refunds: { method: string; amount_dh: number }[] }) {
  const paper = salePaper(sale, shop);
  const sum = (method: (m: string) => boolean) => sale.payments.filter((p) => method(p.method)).reduce((a, p) => a + p.amount_dh, 0);
  const onAccount = sum((m) => m === "account");
  const money = sum((m) => m !== "account" && m !== "exchange");
  const exchange = sale.exchange_no !== null;
  const paidNow = exchange ? money + onAccount : sale.total_dh;

  const headline =
    paidNow === 0 ? (exchange ? "Exchange done" : "Saved. Nothing to pay")
    : onAccount === paidNow ? `Saved. ${formatDh(onAccount)} on account`
    : `Paid. ${formatDh(paidNow)}`;
  const back = giveBack(refunds);
  const notes = [
    onAccount > 0 && onAccount < paidNow && `${formatDh(onAccount)} of it is on account`,
    exchange && paidNow === 0 && back.length === 0 && "Nothing to pay",
  ].filter(Boolean);

  return (
    <Share paper={paper} mobile={sale.customer_mobile}>
      <PageHead title={`Sale ${sale.no}`} back="/admin/sales" />
      <Body>
        <div role="status" className="flex flex-col items-center gap-3 rounded-panel border border-line bg-panel px-4 py-8 text-center">
          <span className="grid size-16 place-items-center rounded-full bg-good-pale text-good"><Icon name="check" size={36} /></span>
          <p className="text-3xl font-bold text-balance tabular-nums sm:text-4xl">{headline}</p>
          {notes.map((n) => <p key={String(n)} className="text-soft">{n}</p>)}
          {paper.changeDh > 0 && <p className="rounded-key bg-gold-pale px-4 py-3 text-2xl font-bold tabular-nums">Give {formatDh(paper.changeDh)} change</p>}
          {back.map((line) => <p key={line} className="rounded-key bg-gold-pale px-4 py-3 text-2xl font-bold tabular-nums">{line}</p>)}
        </div>
        <ShortNotice lines={sale.lines} />
        <ShareNow />
        <LinkButton href={`/admin/sales/${sale.id}`} kind="quiet" full>See the sale</LinkButton>
      </Body>
      <TillBar>
        <LinkButton href="/admin/sell" kind="main" size="lg">New sale</LinkButton>
      </TillBar>
    </Share>
  );
}
