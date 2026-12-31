import type { Metadata } from "next";
import { Receive } from "@/components/admin/stock/Receive";
import { PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { listItems } from "@/lib/admin/services/products";
import { supplierNames } from "@/lib/admin/services/suppliers";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Receive stock" };

export default async function ReceivePage({ searchParams }: { searchParams: Promise<{ item?: string }> }) {
  const { ctx } = await requireAdmin("stock.change");
  const { item } = await searchParams;
  const [items, suppliers] = await Promise.all([listItems(ctx), supplierNames(ctx)]);
  return (
    <>
      <PageHead title="Receive stock" back="/admin/stock" />
      <Receive items={items} suppliers={suppliers.filter((s) => s.kind === "supplier").map((s) => s.name)} canOrders={can(ctx, "orders")}
        add={item && /^\d{1,9}$/.test(item) ? Number(item) : null} />
    </>
  );
}
