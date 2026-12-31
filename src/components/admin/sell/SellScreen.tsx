"use client";

/**
 * The counter. A walk-in sale is three taps: the item, Take payment, Finish.
 * On a phone the items and the basket take turns; on a wide screen they sit
 * side by side.
 */

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { call } from "../api";
import { formatDh, itemLabel, mobileLabel } from "../format";
import { CustomerPicker, customerInput, owesText } from "../CustomerPicker";
import { byBarcode, findItems, soldOut, stockBadge } from "../ItemPicker";
import { Icon } from "../icons";
import { PaySheet, type Payment } from "../PaySheet";
import { ScanSheet, useKeyboardScanner } from "../Scanner";
import { ActionError, Button, Facts, Notice, Panel, Row, Rows, SearchBox, Stepper, Thumb, TillBar, toast, useAction } from "../ui";
import { basketInput, emptyBasket, keep, missing, priceBasket, readKept, unitOf, type Basket, type Channel, type Line } from "./basket";
import { DeliverySheet, DiscountSheet, NoteSheet, OtherSheet, PriceSheet, QuoteSheet } from "./sheets";

type May = { prices: boolean; costs: boolean; stock: boolean };
type Open = null | "customer" | "discount" | "delivery" | "note" | "other" | "pay" | "quote" | "scan" | { price: number };

const CHANNELS: { value: Channel; label: string }[] = [{ value: "walkin", label: "Walk-in" }, { value: "whatsapp", label: "WhatsApp" }, { value: "wholesale", label: "Wholesale" }];

const itemCount = (n: number) => `${n} ${n === 1 ? "item" : "items"}`;

/** Where the items and the basket take turns, the one just shown must start at its top. */
const toTop = () => { if (window.matchMedia("(max-width: 1023px)").matches) window.scrollTo(0, 0); };

export function SellScreen({ items, often, taxRateBp, taxName, start, notice, may }: {
  items: ItemRow[]; often: number[]; taxRateBp: number; taxName: string; start: Basket | null; notice: string | null; may: May;
}) {
  const router = useRouter();
  const [basket, setBasket] = useState<Basket>(() => start ?? emptyBasket());
  const [held, setHeld] = useState<Basket[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [q, setQ] = useState("");
  const [picking, setPicking] = useState(false);
  const [open, setOpen] = useState<Open>(null);
  const [learn, setLearn] = useState<string | null>(null);
  const [earlier, setEarlier] = useState<{ id: number; no: string; totalDh: number } | null>(null);
  const sell = useAction("sell.save");

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);

  // The device remembers the open basket. One opened from an order does not overwrite it: the old one goes on hold.
  const opened = useRef<string | null | undefined>(undefined);
  useEffect(() => {
    // Reloading the page's figures sends the same `start` again: the basket on screen stays as it is.
    const from = start?.from ?? null;
    if (opened.current === from) return;
    opened.current = from;
    const kept = readKept();
    const fresh = start && kept.now.from !== start.from ? start : null;
    setHeld(fresh && kept.now.lines.length > 0 ? [kept.now, ...kept.held] : kept.held);
    setBasket(fresh ?? kept.now);
    setLoaded(true);
  }, [start]);
  useEffect(() => { if (loaded) keep({ now: basket, held }); }, [basket, held, loaded]);
  // Refused because a price or the stock moved on: read the items again.
  useEffect(() => {
    if (!sell.error || !["total_changed", "not_enough", "kept_for_order"].includes(sell.error.code)) return;
    // Kept for a paid order: after counting, "I have it" has to be tapped again, or it would add one that is not there.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- answers the server's refusal
    if (sell.error.code === "kept_for_order") setBasket((b) => ({ ...b, found: [] }));
    router.refresh();
  }, [sell.error, router]);

  const priced = priceBasket(basket, byId, taxRateBp);
  const short = missing(basket, byId);
  const units = basket.lines.reduce((a, l) => a + l.qty, 0);
  const empty = basket.lines.length === 0;
  // Now short: the payment sheet makes way for "I have it in my hand". The message stays on the page.
  if (open === "pay" && short.length > 0) setOpen(null);
  const showItems = empty || picking || q !== "";
  const change = (part: Partial<Basket>) => setBasket((b) => ({ ...b, ...part }));
  const setLine = (at: number, line: Line | null) => setBasket((b) => ({ ...b, lines: b.lines.flatMap((l, i) => (i === at ? (line ? [line] : []) : [l])) }));

  function add(item: ItemRow) {
    setQ("");
    setPicking(false);
    toTop();
    const at = basket.lines.findIndex((l) => l.variantId === item.id);
    setBasket((b) => (at >= 0 ? { ...b, lines: b.lines.map((l, i) => (i === at ? { ...l, qty: l.qty + 1 } : l)) } : { ...b, lines: [...b.lines, { variantId: item.id, qty: 1 }] }));
    if (at < 0 && item.price_dh === null) setOpen({ price: basket.lines.length });
    if (learn) {
      const code = learn;
      setLearn(null);
      if (!item.barcode && may.stock) call("product.barcode", { variantId: item.id, barcode: code }).then(() => { toast("Barcode remembered"); router.refresh(); }, (e: Error) => toast(e.message));
    }
  }
  function scanned(code: string) {
    setOpen(null);
    const hit = byBarcode(items, code);
    if (hit) { add(hit); return; }
    setLearn(code);
    setPicking(true);
  }
  useKeyboardScanner(scanned, open === null);

  const clear = () => { setBasket(emptyBasket()); setPicking(false); setQ(""); sell.clear(); };

  /** The last line takes the customer, discount and the rest with it: the next customer must not get them. */
  const removeLine = (at: number) => (basket.lines.length === 1 ? clear() : setLine(at, null));

  async function pay(payments: Payment[], cashGivenDh?: number) {
    const done = await sell.run({
      ...basketInput(basket, priced), key: basket.key, customer: customerInput(basket.customer), payments, cashGivenDh, expectedTotalDh: priced.totalDh, foundItems: basket.found, leadId: basket.leadId, quoteId: basket.quoteId,
    });
    if (!done) return;
    if (done.again && done.changed) {
      // The first try did arrive, and the basket was changed after it.
      setEarlier({ id: done.id, no: done.no, totalDh: done.totalDh });
      change({ key: emptyBasket().key });
      setOpen(null);
      return;
    }
    const cash = payments.reduce((a, p) => a + (p.method === "cash" ? p.amountDh : 0), 0);
    keep({ now: emptyBasket(), held });
    clear();
    router.push(`/admin/sales/${done.id}?done=1${cashGivenDh ? `&change=${cashGivenDh - cash}` : ""}`);
  }

  function takePayment() {
    const at = basket.lines.findIndex((l) => l.variantId !== null && unitOf(l, byId) === null);
    if (at >= 0) return setOpen({ price: at });
    sell.clear();
    setOpen("pay");
    refreshCustomer();
  }
  /** Their credit may have changed since they were picked. If this fails, the sale goes on with what we have. */
  function refreshCustomer() {
    const c = basket.customer;
    if (!c || c.id === null) return;
    call("customer.search", { q: c.mobile, limit: 5 }).then((rows) => {
      const row = rows.find((r) => r.id === c.id);
      if (row) setBasket((b) => (b.customer?.id === row.id ? { ...b, customer: { id: row.id, mobile: row.mobile, name: row.name, row } } : b));
    }, () => {});
  }

  const found = findItems(items, q);
  // What sells most and is there, then the rest with a price, out of stock, no price, coming soon.
  const rank = (i: ItemRow) => (i.coming_soon ? 1000 : often.includes(i.id) && !soldOut(i) ? often.indexOf(i.id) : i.price_dh === null ? 900 : soldOut(i) ? 800 : 700);
  const top = q ? [...found].sort((a, b) => Number(soldOut(a)) - Number(soldOut(b))) : [...items].sort((a, b) => rank(a) - rank(b));

  const itemList = (
    <section aria-label="Items" className={showItems ? "" : "hidden lg:block"}>
      {learn && <div className="mb-3"><Notice tone="info" title="New barcode">Tap the item it belongs to. It will be remembered.<Button kind="quiet" size="sm" onClick={() => { setLearn(null); setPicking(false); }}>Never mind</Button></Notice></div>}
      {top.length === 0 ? (
        <div className="flex flex-col items-start gap-3"><p className="text-soft">Nothing matches “{q}”.</p></div>
      ) : (
        <ul className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(10rem,1fr))]">
          {top.map((i) => (
            <li key={i.id}>
              <button type="button" onClick={() => add(i)} className="flex h-full w-full flex-col gap-2 rounded-panel border border-line bg-panel p-2.5 text-left hover:border-ink active:bg-sunk">
                <span className="flex w-full flex-wrap items-start justify-between gap-2"><Thumb src={i.image} size={56} /><span className="ml-auto text-right font-bold whitespace-nowrap tabular-nums">{i.price_dh === null ? "No price" : formatDh(i.price_dh)}</span></span>
                <span className="line-clamp-3 text-sm leading-snug font-medium">{itemLabel(i)}</span>
                {(i.counted || i.coming_soon) && <span className="mt-auto">{stockBadge(i)}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
      {may.prices && <div className="mt-4"><Button onClick={() => setOpen("other")} icon="plus">Something not in the list</Button></div>}
    </section>
  );

  const basketView = (
    <section aria-label="Basket" className={showItems ? "hidden lg:flex lg:flex-col lg:gap-4" : "flex flex-col gap-4"}>
      {empty ? (
        <p className="rounded-panel border border-dashed border-line px-4 py-6 text-soft">Tap an item to start a sale.</p>
      ) : (
        <>
          <Panel pad={false}>
            <ul className="divide-y divide-line">
              {basket.lines.map((l, at) => {
                const item = l.variantId === null ? null : byId.get(l.variantId);
                const unit = unitOf(l, byId);
                const name = l.variantId === null ? l.name : item ? itemLabel(item) : "Item no longer sold";
                return (
                  <li key={at} className="p-3">
                    <div className="flex items-start gap-3">
                      <Thumb src={item?.image ?? null} />
                      <p className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{name}</p>
                      <p className="shrink-0 font-bold tabular-nums">{unit === null ? "" : formatDh(unit * l.qty)}</p>
                    </div>
                    {/* Its own full-width row, and it may break: a long price must never push the page wider than the phone. */}
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <Stepper label={name} value={l.qty} onChange={(qty) => setLine(at, { ...l, qty })} />
                      <div className="ml-auto flex items-center">
                        {may.prices && <button type="button" onClick={() => setOpen({ price: at })} className="min-h-11 rounded-key px-1.5 text-sm font-medium whitespace-nowrap underline decoration-line underline-offset-4 hover:decoration-ink">{unit === null ? "Set price" : `${formatDh(unit)} each`}</button>}
                        <button type="button" aria-label={`Remove ${name}`} onClick={() => removeLine(at)} className="grid size-11 place-items-center rounded-key text-soft hover:bg-sunk hover:text-bad"><Icon name="bin" size={20} /></button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Panel>
          {short.map((i) => (
            <Notice key={i.id} tone="gold" title={i.packs > 0 ? `Only ${i.stock} of ${itemLabel(i)} on record` : `${itemLabel(i)} is out of stock on record`}>
              {may.stock ? <Button size="sm" className="mt-2" onClick={() => change({ found: [...basket.found, i.id] })}>I have it in my hand</Button> : "Choose fewer."}
            </Notice>
          ))}
          {priced.offer && may.prices && (
            <button type="button" onClick={() => change({ discount: { type: "website" } })} className="flex min-h-12 items-center justify-between gap-3 rounded-key border border-dashed border-gold bg-gold-pale px-4 py-2 text-left font-medium text-gold-ink">
              <span>Give the website offer, {priced.offer.percent}% off</span><span className="shrink-0 font-bold tabular-nums">-{formatDh(priced.offer.amountDh)}</span>
            </button>
          )}
          <Panel pad={false}>
            <Rows>
              <Row onClick={() => setOpen("customer")} start={<Icon name="customers" className="text-soft" />} title={basket.customer ? basket.customer.name || mobileLabel(basket.customer.mobile) : "Add the customer"}
                sub={basket.customer ? [basket.customer.name ? mobileLabel(basket.customer.mobile) : "", basket.customer.row ? owesText(basket.customer.row) : "New customer"].filter(Boolean).join(", ") : "For warranty, credit and their history"} end={<Icon name="next" size={20} />} />
              <Row onClick={() => setOpen("discount")} title={priced.discountLabel ?? "Discount"} end={priced.discountDh > 0 ? `-${formatDh(priced.discountDh)}` : <Icon name="next" size={20} />} />
              <Row onClick={() => setOpen("delivery")} title="Delivery" end={priced.deliveryDh > 0 ? formatDh(priced.deliveryDh) : basket.deliveryDh === "website" ? "Free" : <Icon name="next" size={20} />} />
              <Row onClick={() => setOpen("note")} title="Note" sub={basket.note || undefined} end={<Icon name="next" size={20} />} />
            </Rows>
          </Panel>
          {(priced.discountDh > 0 || priced.deliveryDh > 0 || priced.taxDh > 0) && (
            <Panel>
              <Facts rows={[["Items", formatDh(priced.subtotalDh)], priced.discountDh > 0 && [priced.discountLabel, `-${formatDh(priced.discountDh)}`], priced.deliveryDh > 0 && ["Delivery", formatDh(priced.deliveryDh)], priced.taxDh > 0 && [taxName, formatDh(priced.taxDh)], ["Total", formatDh(priced.totalDh), "strong"]]} />
            </Panel>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => setOpen("quote")}>Save as a quote</Button>
            <Button size="sm" onClick={() => { setHeld((h) => [basket, ...h].slice(0, 9)); clear(); toast("On hold"); }}>Put on hold</Button>
            <Button size="sm" kind="danger" onClick={() => { if (window.confirm("Empty the basket?")) clear(); }}>Empty the basket</Button>
          </div>
        </>
      )}
    </section>
  );

  return (
    <>
      <h1 className="sr-only">Sell</h1>
      <div className="no-print sticky top-0 z-10 border-b border-line bg-ground px-4 pt-3 pb-3 lg:px-8">
        <div className="flex max-w-6xl flex-col gap-3 lg:flex-row lg:items-center">
          <div role="radiogroup" aria-label="Kind of sale" className="grid shrink-0 grid-cols-3 rounded-key bg-sunk p-1 lg:w-80">
            {CHANNELS.map((c) => (
              <button key={c.value} type="button" role="radio" aria-checked={basket.channel === c.value} onClick={() => change({ channel: c.value, ...(c.value === "whatsapp" && basket.deliveryDh === 0 && !basket.quoteId ? { deliveryDh: "website" as const } : c.value !== "whatsapp" && basket.deliveryDh === "website" ? { deliveryDh: 0 } : {}) })}
                className="min-h-10 rounded-lg font-medium aria-checked:bg-panel aria-checked:shadow-sm">{c.label}</button>
            ))}
          </div>
          <div className="min-w-0 flex-1"><SearchBox value={q} onChange={setQ} placeholder="Find an item" onScan={() => setOpen("scan")} onEnter={() => { const hit = byBarcode(items, q) ?? (found.length === 1 ? found[0] : undefined); if (hit) add(hit); }} /></div>
        </div>
      </div>
      <div className="flex max-w-6xl flex-col gap-4 px-4 pt-4 lg:px-8">
        {notice && !start && <Notice tone="gold">{notice}</Notice>}
        {earlier && <Notice tone="gold" title={`Already saved as ${earlier.no}, ${formatDh(earlier.totalDh)}`}>The first tap was saved before you changed the basket. <Link className="font-semibold underline" href={`/admin/sales/${earlier.id}`}>Open {earlier.no}</Link>, then keep only what is still to be paid here.</Notice>}
        {basket.title && !empty && <p className="font-semibold">From {basket.title}</p>}
        {held.length > 0 && !(!empty && showItems) && (
          <div className="flex flex-wrap gap-2">
            {held.map((h, at) => (
              <Button key={h.key} size="sm" onClick={() => { setHeld((all) => [...(empty ? [] : [basket]), ...all.filter((_, i) => i !== at)]); setBasket(h); setPicking(false); }}>
                On hold: <bdi>{h.title ?? (h.customer?.name || itemCount(h.lines.reduce((a, l) => a + l.qty, 0)))}</bdi>, {formatDh(priceBasket(h, byId, taxRateBp).totalDh)}
              </Button>
            ))}
          </div>
        )}
        {!empty && !showItems && <div className="lg:hidden"><Button full icon="plus" onClick={() => { setPicking(true); toTop(); }}>Add another item</Button></div>}
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem] xl:grid-cols-[minmax(0,1fr)_24rem]">
          {itemList}
          <div className="lg:sticky lg:top-24">{basketView}</div>
        </div>
      </div>

      {!empty && (showItems ? (
        <div className="lg:hidden"><TillBar label={`${itemCount(units)} in the basket`} amount={formatDh(priced.totalDh)}><Button kind="dark" size="lg" className="border border-white/30" onClick={() => { setPicking(false); setQ(""); setLearn(null); toTop(); }}>Back to basket</Button></TillBar></div>
      ) : null)}
      {!empty && (
        <div className={showItems ? "hidden lg:block" : ""}>
          <TillBar label={short.length > 0 ? "Not enough stock on record" : itemCount(units)} amount={formatDh(priced.totalDh)}><Button kind="main" size="lg" disabled={short.length > 0} onClick={takePayment}>Take payment</Button></TillBar>
        </div>
      )}

      <ScanSheet open={open === "scan"} onClose={() => setOpen(null)} onCode={scanned} />
      <CustomerPicker open={open === "customer"} onClose={() => setOpen(null)} onRemove={basket.customer ? () => change({ customer: null, ...(basket.customer?.row?.wholesale && basket.channel === "wholesale" ? { channel: "walkin" as const } : {}) }) : undefined} onPick={(customer) => change({ customer, ...(customer.row?.wholesale && basket.channel === "walkin" ? { channel: "wholesale" as const } : {}) })} />
      <DiscountSheet open={open === "discount"} onClose={() => setOpen(null)} value={priced.discount} subtotalDh={priced.subtotalDh} may={may.prices} onSave={(discount) => change({ discount })} />
      <DeliverySheet open={open === "delivery"} onClose={() => setOpen(null)} value={basket.deliveryDh} onSave={(deliveryDh) => change({ deliveryDh })} />
      <NoteSheet open={open === "note"} onClose={() => setOpen(null)} value={basket.note} onSave={(note) => change({ note })} />
      <OtherSheet open={open === "other"} onClose={() => setOpen(null)} costs={may.costs} onSave={(line) => { setBasket((b) => ({ ...b, lines: [...b.lines, line] })); setPicking(false); setQ(""); toTop(); }} />
      {typeof open === "object" && open !== null && basket.lines[open.price] && (
        <PriceSheet key={open.price} open onClose={() => setOpen(null)} line={basket.lines[open.price]} item={basket.lines[open.price].variantId === null ? null : (byId.get(basket.lines[open.price].variantId!) ?? null)} onSave={(line) => setLine(open.price, line)} />
      )}
      <QuoteSheet open={open === "quote"} onClose={() => setOpen(null)} basket={basket} priced={priced} onSaved={(id) => { keep({ now: emptyBasket(), held }); clear(); router.push(`/admin/quotes/${id}`); }} />
      {open === "pay" && <PaySheet open onClose={() => setOpen(null)} totalDh={priced.totalDh} customer={basket.customer ? (basket.customer.row ?? { credit_on: false, credit_limit_dh: 0, owes_dh: 0 }) : null} start={basket.channel === "whatsapp" ? "bank" : "cash"} onPay={pay} busy={sell.busy} error={sell.error} />}
      {sell.error && open !== "pay" && <ActionError error={sell.error} />}
    </>
  );
}
