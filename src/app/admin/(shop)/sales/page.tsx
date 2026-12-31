import type { Metadata } from "next";
import { SalesList } from "@/components/admin/sales/SalesList";
import { Body, LinkButton, PageHead, TillBar } from "@/components/admin/ui";
import { listSales } from "@/lib/admin/services/sales";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Sales" };

/** A day the database will accept, or nothing. */
function validDay(value: string | string[] | undefined): string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const d = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== value ? "" : value;
}

export default async function SalesPage({ searchParams }: { searchParams: Promise<{ q?: string | string[]; day?: string | string[] }> }) {
  const { ctx } = await requireAdmin("sell");
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 80) : "";
  const day = validDay(params.day);
  const rows = await listSales(ctx, { q, day: day || null });
  return (
    <>
      <PageHead title="Sales" back="/admin/sell">
        <LinkButton href="/admin/quotes">Quotes</LinkButton>
      </PageHead>
      <Body>
        <SalesList rows={rows} q={q} day={day} />
      </Body>
      <TillBar>
        <LinkButton href="/admin/sell" kind="main" size="lg">New sale</LinkButton>
      </TillBar>
    </>
  );
}
