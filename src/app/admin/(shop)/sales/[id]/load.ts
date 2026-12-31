import { notFound } from "next/navigation";
import type { Ctx } from "@/lib/admin/context";
import { getSale } from "@/lib/admin/services/sales";

/** The sale at this address, or "not found". */
export async function saleAt(ctx: Ctx, id: string) {
  const sale = /^\d{1,9}$/.test(id) ? await getSale(ctx, Number(id)) : null;
  if (!sale) notFound();
  return sale;
}
