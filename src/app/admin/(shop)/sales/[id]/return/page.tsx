import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { formatDh } from "@/components/admin/format";
import { backLines, deliveryLeft, paidMostlyBy } from "@/components/admin/sales/back";
import { allReturned, isCancelled } from "@/components/admin/sales/doc";
import { ReturnForm } from "@/components/admin/sales/ReturnForm";
import { Body, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/session";
import { saleAt } from "../load";

export const metadata: Metadata = { title: "Return items" };

export default async function ReturnPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("returns");
  const sale = await saleAt(ctx, (await params).id);
  if (isCancelled(sale) || (allReturned(sale) && deliveryLeft(sale) === 0)) redirect(`/admin/sales/${sale.id}`);
  const hasCustomer = sale.customer_id !== null;
  return (
    <>
      <PageHead title="Return items" back={`/admin/sales/${sale.id}`} sub={`Sale ${sale.no}, ${formatDh(sale.total_dh)}`} />
      <Body>
        <ReturnForm saleId={sale.id} lines={backLines(sale)} deliveryDh={deliveryLeft(sale)} unpaidDh={sale.unpaidDh} hasCustomer={hasCustomer} paidBy={paidMostlyBy(sale, hasCustomer)} />
      </Body>
    </>
  );
}
