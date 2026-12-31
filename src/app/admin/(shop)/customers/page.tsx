import type { Metadata } from "next";
import { CustomerList } from "@/components/admin/customers/CustomerList";
import { Body, LinkButton, PageHead, Tabs, TillBar } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { searchCustomers } from "@/lib/admin/services/customers";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Customers" };

export default async function CustomersPage({ searchParams }: { searchParams: Promise<{ filter?: string }> }) {
  const { ctx } = await requireAdmin("customers");
  const asked = (await searchParams).filter;
  const filter = asked === "owes" || asked === "wholesale" ? asked : "all";
  const rows = await searchCustomers(ctx, "", filter);
  return (
    <>
      <PageHead title="Customers">
        {can(ctx, "campaigns") && <LinkButton href="/admin/customers/lists">Customer lists</LinkButton>}
      </PageHead>
      <Body>
        <Tabs label="Which customers" active={filter === "all" ? "/admin/customers" : `/admin/customers?filter=${filter}`} items={[
          { href: "/admin/customers", label: "All" },
          { href: "/admin/customers?filter=owes", label: "Owes money" },
          { href: "/admin/customers?filter=wholesale", label: "Wholesale" },
        ]} />
        <CustomerList key={filter} first={rows} filter={filter} />
        {can(ctx, "campaigns") && <div><LinkButton href="/api/admin/export/customers" icon="down">Download all customers (Excel)</LinkButton></div>}
      </Body>
      <TillBar><LinkButton kind="main" size="lg" icon="plus" href="/admin/customers/new">Add a customer</LinkButton></TillBar>
    </>
  );
}
