import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { itemLabel } from "@/components/admin/format";
import { Body, PageHead } from "@/components/admin/ui";
import { NewWarranty, type FromSale } from "@/components/admin/warranties/NewWarranty";
import type { Ctx } from "@/lib/admin/context";
import { getSale } from "@/lib/admin/services/sales";
import { requireAdmin } from "@/lib/admin/session";
import { QATAR_CARS } from "@/data/qatarCars";

export const metadata: Metadata = { title: "New warranty" };

const MAKES = [...new Set(QATAR_CARS.map((c) => c.make.en))].sort();

async function fromSale(ctx: Ctx, id: string): Promise<FromSale> {
  if (!/^\d{1,9}$/.test(id)) notFound();
  const s = await getSale(ctx, Number(id));
  if (!s) notFound();
  return {
    id: s.id,
    no: s.no,
    day: s.day,
    customer: s.customer_id !== null && s.customer_mobile ? { id: s.customer_id, name: s.customer_name ?? "", mobile: s.customer_mobile } : null,
    lines: s.lines.filter((l) => l.returned_qty < l.qty).map((l) => ({ id: l.id, title: itemLabel({ name: l.name_en, size: l.size_en }), qty: l.qty - l.returned_qty })),
    warranties: s.warranties,
  };
}

export default async function NewWarrantyPage({ searchParams }: { searchParams: Promise<{ sale?: string }> }) {
  const { ctx } = await requireAdmin("warranties");
  const { sale } = await searchParams;
  return (
    <>
      <PageHead title="New warranty" back={sale ? `/admin/sales/${encodeURIComponent(sale)}` : "/admin/warranties"} />
      <Body><NewWarranty sale={sale ? await fromSale(ctx, sale) : null} makes={MAKES} /></Body>
    </>
  );
}
