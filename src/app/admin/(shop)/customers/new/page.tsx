import type { Metadata } from "next";
import { NewCustomer } from "@/components/admin/customers/NewCustomer";
import { Body, PageHead } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Add a customer" };

export default async function NewCustomerPage() {
  const { ctx } = await requireAdmin("customers");
  return (
    <>
      <PageHead title="Add a customer" back="/admin/customers" />
      <Body><NewCustomer canCredit={can(ctx, "money")} /></Body>
    </>
  );
}
