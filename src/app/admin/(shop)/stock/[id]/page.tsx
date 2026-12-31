import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDh } from "@/components/admin/format";
import { History } from "@/components/admin/stock/History";
import { ItemActions } from "@/components/admin/stock/ItemActions";
import { Body, Facts, LinkButton, Notice, PageHead, Panel, Thumb, TillBar } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { getItem, getRemovedItem, type ItemRow } from "@/lib/admin/services/products";
import { itemHistory, type StockHistoryRow } from "@/lib/admin/services/stock";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Item" };

function stockNow(i: ItemRow): string {
  if (!i.counted) return "Not counted yet";
  if (i.on_hand <= 0) return "Out of stock";
  // A line may break between the parts, never between a number and its unit.
  return i.unit === "film" ? `${i.stock?.replace(/ (?=rolls?\b|m\b)/g, "\u00a0")} left` : `${i.on_hand} left`;
}

function onWebsite(i: ItemRow): string {
  if (!i.on_website) return "Hidden";
  if (i.coming_soon) return "Shown as coming soon";
  if (i.special_order) return "Shown as special order";
  if (!i.counted) return "Shown as before until counted";
  return i.on_hand >= i.pack_base ? "Shown as in stock" : "Shown as out of stock";
}

/** Nothing can be done with it any more, only looked at. */
function RemovedItem({ item, history, back }: { item: ItemRow; history: StockHistoryRow[]; back: string }) {
  return (
    <>
      <PageHead title={item.name} sub={item.size || item.brand} back={back} />
      <Body wide>
        <Notice tone="gold" title="Not sold any more">You can only look at its stock and history.</Notice>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <Panel>
            <div className="flex items-center gap-4">
              <Thumb src={item.image} size={96} />
              <p className="min-w-0 text-3xl leading-tight font-bold tabular-nums">{stockNow(item)}</p>
            </div>
          </Panel>
          <History variantId={item.id} first={history} gone />
        </div>
      </Body>
    </>
  );
}

export default async function ItemPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const { ctx } = await requireAdmin("stock.view");
  const item = await getItem(ctx, Number(id));
  if (!item) {
    const removed = await getRemovedItem(ctx, Number(id));
    if (!removed) notFound();
    return <RemovedItem item={removed} history={await itemHistory(ctx, removed.id)} back={can(ctx, "products") ? `/admin/stock/product/${removed.product_id}` : "/admin/stock"} />;
  }
  const history = await itemHistory(ctx, item.id);
  const costs = can(ctx, "costs");
  const film = item.unit === "film";
  return (
    <>
      <PageHead title={item.name} sub={item.size || item.brand} back="/admin/stock" />
      <Body wide>
        {item.waiting > 0 && (
          <Notice tone="gold" title={item.waiting === 1 ? "1 person is waiting for this" : `${item.waiting} people are waiting for this`}>
            {can(ctx, "orders") && <LinkButton className="mt-2" href="/admin/orders/waiting">See who is waiting</LinkButton>}
          </Notice>
        )}
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel>
              <div className="flex items-center gap-4">
                <Thumb src={item.image} size={96} />
                <p className={`min-w-0 text-3xl leading-tight font-bold tabular-nums ${item.low ? "text-gold-ink" : ""}`}>{stockNow(item)}</p>
              </div>
              <div className="mt-4 border-t border-line pt-4">
                <Facts rows={[
                  ["Price", item.price_dh === null ? "No price" : formatDh(item.price_dh)],
                  costs && [film ? "Average cost of a roll" : "Average cost", item.avg_cost_dh === null ? "Not entered" : formatDh(item.avg_cost_dh)],
                  costs && item.counted && item.cost_known && item.value_dh !== null && ["Stock value", formatDh(item.value_dh)],
                  ["Low-stock level", item.low_level === null ? "Shop's usual" : film ? `${item.low_level} rolls` : String(item.low_level)],
                  ["Barcode", item.barcode ?? "None saved"],
                  ["Website", onWebsite(item)],
                ]} />
              </div>
            </Panel>
            <ItemActions item={item} may={{ change: can(ctx, "stock.change"), products: can(ctx, "products"), costs }} />
          </div>
          <History key={history[0]?.id ?? 0} variantId={item.id} first={history} />
        </div>
        {can(ctx, "stock.change") && (
          <TillBar>
            <LinkButton kind="main" size="lg" href={`/admin/stock/receive?item=${item.id}`} icon="truck">Receive stock</LinkButton>
          </TillBar>
        )}
      </Body>
    </>
  );
}
