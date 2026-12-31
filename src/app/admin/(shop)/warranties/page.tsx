import type { Metadata } from "next";
import { Body, LinkButton, PageHead, TillBar } from "@/components/admin/ui";
import { WarrantyList } from "@/components/admin/warranties/WarrantyList";
import { searchWarranties } from "@/lib/admin/services/warranties";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Warranties" };

export default async function WarrantiesPage() {
  const { ctx } = await requireAdmin("warranties");
  const rows = await searchWarranties(ctx, "");
  return (
    <>
      <PageHead title="Warranties" />
      <Body><WarrantyList first={rows} /></Body>
      <TillBar><LinkButton kind="main" size="lg" icon="plus" href="/admin/warranties/new">New warranty</LinkButton></TillBar>
    </>
  );
}
