"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ItemPicker, stockBadge } from "@/components/admin/ItemPicker";
import { PaySheet, startPaying, type Payment, type PayMethod } from "@/components/admin/PaySheet";
import { call } from "@/components/admin/api";
import { formatDh, itemLabel, parseAmount } from "@/components/admin/format";
import { ActionError, Button, Facts, MoneyField, Notice, Panel, Stepper, Thumb, TillBar, toast, typedAmount, useAction, useSaveKey } from "@/components/admin/ui";
import type { CustomerRow } from "@/lib/admin/services/customers";
import type { ItemRow } from "@/lib/admin/services/products";
import { backTotal, givingBack, refundsOf, picked, startPicks, type BackLine, type Picks } from "./back";
import { ComingBack, DeliveryToggle, noReason, Reason, reasonText, RefundHow, useReloadWhenStale } from "./ReturnParts";

type NewLine = { item: ItemRow; qty: number; price: string };

export function ExchangeForm({ saleId, lines, deliveryDh, unpaidDh, channel, customer, paidBy }: {
  saleId: number; lines: BackLine[]; deliveryDh: number; unpaidDh: number; channel: "walkin" | "whatsapp" | "wholesale";
  customer: Pick<CustomerRow, "credit_on" | "credit_limit_dh" | "owes_dh"> | null; paidBy: PayMethod;
}) {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>(() => startPicks(lines));
  const [delivery, setDelivery] = useState(false);
  const [why, setWhy] = useState(noReason);
  const [items, setItems] = useState<NewLine[]>([]);
  const [picking, setPicking] = useState(false);
  const [paying, setPaying] = useState(false);
  const [how, setHow] = useState(() => startPaying(paidBy));
  const [found, setFound] = useState<number[]>([]);
  const [priced, setPriced] = useState<{ for: string; totalDh: number } | null>(null);
  const [priceError, setPriceError] = useState<string | null>(null);
  const [sent, setSent] = useState("");
  const [key, renew] = useSaveKey();
  const save = useAction("return.save");
  useReloadWhenStale(save.error);

  // The server prices the new items, so tax and price rules are the same as on the sell screen.
  // Priced again after a refused save, in case a price changed meanwhile.
  const ready = items.length > 0 && items.every((l) => parseAmount(l.price) !== null);
  const basket = ready ? JSON.stringify(items.map((l) => ({ variantId: l.item.id, qty: l.qty, unitDh: parseAmount(l.price) }))) : "";
  useEffect(() => {
    if (!basket) return;
    let live = true;
    const timer = setTimeout(() => {
      call("sell.price", { channel, lines: JSON.parse(basket), discount: { type: "none" } }).then(
        (t) => { if (live) { setPriced({ for: basket, totalDh: t.totalDh }); setPriceError(null); } },
        (e: Error) => live && setPriceError(e.message),
      );
    }, 200);
    return () => { live = false; clearTimeout(timer); };
  }, [basket, channel, save.error]);

  const back = picked(lines, picks);
  const chosen = JSON.stringify([back, delivery, basket]);
  const backDh = backTotal(lines, picks, delivery ? deliveryDh : 0);
  const newDh = priced && priced.for === basket ? priced.totalDh : null;
  const theirs = chosen === sent && save.error?.code === "refund_total" ? (save.error.data as { totalDh?: number } | undefined)?.totalDh : undefined;
  const difference = theirs !== undefined ? -theirs : newDh !== null && back.length > 0 ? newDh - backDh : null;
  const giving = givingBack(Math.max(0, -(difference ?? 0)), unpaidDh, "You give back");
  const reason = reasonText(why);
  const refunds = difference !== null && difference < 0 ? refundsOf(how, -difference, unpaidDh) : [];
  const missing = back.length === 0 ? "Choose what is coming back" : items.length === 0 ? "Add the new items" : !ready ? "Enter every price" : difference === null ? "Working out the total" : !reason ? "Say why" : !refunds ? "Check the refund" : null;
  // Kept for a paid order: after counting, "I have it" has to be tapped again, or it would add one that is not there.
  if (save.error?.code === "kept_for_order" && found.length > 0) setFound([]);
  const short = save.error?.code === "not_enough" ? (save.error.data as { variantId?: number } | undefined)?.variantId : undefined;

  async function submit(payments: Payment[], cashGivenDh?: number) {
    if (missing || newDh === null) return;
    setSent(chosen);
    const done = await save.run({
      key: key(), saleId, kind: "exchange", reason, lines: back, refundDelivery: delivery, refunds,
      newSale: { channel, lines: JSON.parse(basket), discount: { type: "none" }, expectedTotalDh: newDh, payments, cashGivenDh, foundItems: found },
    });
    if (!done) return;
    renew();
    toast("Exchange saved");
    router.replace(done.sale ? `/admin/sales/${done.sale.id}?done=1&from=${saleId}` : `/admin/sales/${saleId}`);
    router.refresh();
  }

  const add = (item: ItemRow) => {
    save.clear();
    setItems((now) => now.some((l) => l.item.id === item.id) ? now.map((l) => (l.item.id === item.id ? { ...l, qty: l.qty + 1 } : l)) : [...now, { item, qty: 1, price: typedAmount(item.price_dh) }]);
    toast(`${itemLabel(item)} added`);
  };
  const change = (id: number, next: Partial<NewLine>) => { save.clear(); setItems((now) => now.map((l) => (l.item.id === id ? { ...l, ...next } : l))); };

  return (
    <>
      <ComingBack lines={lines} picks={picks} onChange={(p) => { save.clear(); setPicks(p); }} />
      <DeliveryToggle deliveryDh={deliveryDh} checked={delivery} onChange={(on) => { save.clear(); setDelivery(on); }} />

      <Panel title="What do they take instead?" pad={false}>
        {items.length > 0 && (
          <ul className="divide-y divide-line border-b border-line">
            {items.map((l) => (
              <li key={l.item.id} className="flex flex-col gap-3 px-4 py-3">
                <div className="flex items-center gap-3">
                  <Thumb src={l.item.image} />
                  <p className="min-w-0 flex-1 [overflow-wrap:anywhere]"><span className="block font-medium">{itemLabel(l.item)}</span><span className="block text-sm text-soft">{stockBadge(l.item)}</span></p>
                </div>
                <div className="flex items-end justify-between gap-3">
                  <div className="min-w-0 flex-1"><MoneyField label="Price each" value={l.price} onChange={(price) => change(l.item.id, { price })} /></div>
                  <div className="pb-0.5"><Stepper label={itemLabel(l.item)} value={l.qty} min={1} onChange={(qty) => change(l.item.id, { qty })} /></div>
                </div>
                <Button kind="quiet" size="sm" icon="bin" className="self-start" onClick={() => { save.clear(); setItems((now) => now.filter((x) => x.item.id !== l.item.id)); }}>Remove</Button>
              </li>
            ))}
          </ul>
        )}
        <div className="p-4"><Button full icon="plus" onClick={() => setPicking(true)}>{items.length ? "Add another item" : "Add an item"}</Button></div>
      </Panel>
      {basket && priceError && <Notice tone="bad">{priceError}</Notice>}

      {back.length > 0 && items.length > 0 && (
        <Panel>
          <div className="flex flex-col gap-4">
            <Facts rows={[["Coming back", formatDh(backDh)], ["New items", newDh === null ? "…" : formatDh(newDh)], difference === null ? null : [difference > 0 ? "They pay" : difference < 0 ? giving.label : "Even", formatDh(difference < 0 ? giving.dh : difference), "strong"]]} />
            <Reason value={why} onChange={setWhy} choices={["Wrong item", "Wrong size", "Faulty"]} />
            {difference !== null && difference < 0 && <RefundHow totalDh={-difference} unpaidDh={unpaidDh} value={how} onChange={setHow} hasCustomer={customer !== null} />}
          </div>
        </Panel>
      )}
      {!paying && <ActionError error={save.error} />}
      {short !== undefined && !found.includes(short) && (
        <Notice tone="gold" title="Is it in your hand?">
          <p className="mb-2">If it is here, the count is corrected and the exchange can go on.</p>
          <Button onClick={() => { setFound((f) => [...f, short]); save.clear(); }}>I have it in my hand</Button>
        </Notice>
      )}

      <TillBar label={missing ?? (difference! > 0 ? "They pay" : difference! < 0 ? giving.label : "Even")} amount={difference === null ? undefined : formatDh(difference < 0 ? giving.dh : difference)}>
        {difference !== null && difference > 0
          ? <Button kind="main" size="lg" disabled={missing !== null} onClick={() => setPaying(true)}>Take payment</Button>
          : <Button kind="main" size="lg" busy={save.busy} disabled={missing !== null} onClick={() => submit([])}>Save exchange</Button>}
      </TillBar>

      <ItemPicker open={picking} onClose={() => setPicking(false)} onPick={add} many title="What do they take?" />
      <PaySheet open={paying && short === undefined} onClose={() => setPaying(false)} totalDh={Math.max(difference ?? 0, 0)} customer={customer}
        onPay={submit} busy={save.busy} error={save.error} title="Take the difference" finish="Finish exchange" />
    </>
  );
}
