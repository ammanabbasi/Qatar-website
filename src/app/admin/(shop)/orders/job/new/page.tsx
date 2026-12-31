import type { Metadata } from "next";
import type { PickedCustomer } from "@/components/admin/CustomerPicker";
import { NewJob } from "@/components/admin/orders/job/NewJob";
import { PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { customerPage } from "@/lib/admin/services/customers";
import { listPpfPrices } from "@/lib/admin/services/products";
import { supplierNames } from "@/lib/admin/services/suppliers";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "New PPF job" };

export default async function NewJobPage({ searchParams }: { searchParams: Promise<{ customer?: string }> }) {
  const { ctx } = await requireAdmin("orders");
  const { customer: asked = "" } = await searchParams;
  const found = /^\d{1,9}$/.test(asked) && can(ctx, "customers") ? await customerPage(ctx, Number(asked)) : null;
  const customer: PickedCustomer | null = found ? { id: found.customer.id, mobile: found.customer.mobile, name: found.customer.name, row: found.customer } : null;
  const showFitter = can(ctx, "costs");
  const [prices, suppliers] = await Promise.all([
    can(ctx, "products") ? listPpfPrices(ctx) : [],
    showFitter && can(ctx, "stock.change") ? supplierNames(ctx) : [],
  ]);
  return (
    <>
      <PageHead title="New PPF job" back="/admin/orders?kind=ppf" />
      <NewJob customer={customer} prices={prices} fitters={suppliers.filter((s) => s.kind === "fitter").map((s) => s.name)} showFitter={showFitter} />
    </>
  );
}
