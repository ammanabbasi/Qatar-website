import type { Metadata } from "next";
import { StockList } from "@/components/admin/stock/StockList";
import { LinkButton, PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { listItems, listStopped } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Stock" };

export default async function StockPage() {
  const { ctx } = await requireAdmin("stock.view");
  const [items, stopped] = await Promise.all([listItems(ctx), can(ctx, "products") ? listStopped(ctx) : []]);
  return (
    <>
      <PageHead title="Stock">
        {can(ctx, "products") && <LinkButton kind="quiet" href="/admin/stock/ppf-prices">PPF prices</LinkButton>}
      </PageHead>
      <StockList items={items} stopped={stopped} may={{ change: can(ctx, "stock.change"), products: can(ctx, "products"), costs: can(ctx, "costs") }} />
    </>
  );
}
