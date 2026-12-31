import type { Metadata } from "next";
import { CountWalk } from "@/components/admin/stock/CountWalk";
import { PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { listItems } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Count stock" };

export default async function CountPage() {
  const { ctx } = await requireAdmin("stock.change");
  const items = await listItems(ctx);
  return (
    <>
      <PageHead title="Count stock" back="/admin/stock" />
      <CountWalk items={items} showCost={can(ctx, "costs")} />
    </>
  );
}
