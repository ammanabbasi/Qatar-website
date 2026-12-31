import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { formatDh } from "@/components/admin/format";
import { backLines, deliveryLeft, paidMostlyBy } from "@/components/admin/sales/back";
import { allReturned, isCancelled } from "@/components/admin/sales/doc";
import { ExchangeForm } from "@/components/admin/sales/ExchangeForm";
import { Body, PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { searchCustomers } from "@/lib/admin/services/customers";
import { CHANNELS } from "@/lib/admin/services/sales";
import { requireAdmin } from "@/lib/admin/session";
import { saleAt } from "../load";

export const metadata: Metadata = { title: "Exchange" };

export default async function ExchangePage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("returns");
  const sale = await saleAt(ctx, (await params).id);
  if (isCancelled(sale) || allReturned(sale)) redirect(`/admin/sales/${sale.id}`);
  // Credit limit and balance, to know whether the difference can go on account.
  const customer = sale.customer_mobile && can(ctx, "customers")
    ? (await searchCustomers(ctx, sale.customer_mobile)).find((c) => c.id === sale.customer_id) ?? null
    : null;
  return (
    <>
      <PageHead title="Exchange" back={`/admin/sales/${sale.id}`} sub={`Sale ${sale.no}, ${formatDh(sale.total_dh)}`} />
      <Body>
        <ExchangeForm
          saleId={sale.id}
          lines={backLines(sale)}
          deliveryDh={deliveryLeft(sale)}
          unpaidDh={sale.unpaidDh}
          channel={CHANNELS.find((c) => c === sale.channel) ?? "walkin"}
          customer={customer}
          paidBy={paidMostlyBy(sale, customer !== null)}
        />
      </Body>
    </>
  );
}
