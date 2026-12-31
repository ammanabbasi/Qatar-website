import type { Metadata } from "next";
import { SaleDetails } from "@/components/admin/sales/SaleDetails";
import { SaleDone } from "@/components/admin/sales/SaleDone";
import { can } from "@/lib/admin/context";
import { getSale } from "@/lib/admin/services/sales";
import { getSettings } from "@/lib/admin/services/settings";
import { requireAdmin } from "@/lib/admin/session";
import { saleAt } from "./load";

export const metadata: Metadata = { title: "Sale" };

type Search = { done?: string; from?: string; returned?: string };

export default async function SalePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const { ctx } = await requireAdmin("sell");
  const [{ id }, search] = await Promise.all([params, searchParams]);
  const [sale, shop] = await Promise.all([saleAt(ctx, id), getSettings()]);

  // Once something has come back, the confirmation is old news.
  if (search.done === "1" && sale.returns.length === 0) {
    const old = sale.exchange_no !== null && /^\d{1,9}$/.test(search.from ?? "") ? await getSale(ctx, Number(search.from)) : null;
    return <SaleDone sale={sale} shop={shop} refunds={old?.returns.find((r) => r.no === sale.exchange_no)?.refunds ?? []} />;
  }

  return (
    <SaleDetails
      sale={sale}
      shop={shop}
      justReturned={search.returned ? Number(search.returned) : null}
      may={{ customers: can(ctx, "customers"), returns: can(ctx, "returns"), warranties: can(ctx, "warranties"), orders: can(ctx, "orders"), costs: can(ctx, "costs") }}
    />
  );
}
