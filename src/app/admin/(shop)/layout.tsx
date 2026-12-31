import type { Metadata } from "next";
import { Nav, type NavItem } from "@/components/admin/Nav";
import { Toasts } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import type { Permission } from "@/lib/admin/permissions";
import { requireAdmin, whoIsIt } from "@/lib/admin/session";

const PAGES: (NavItem & { needs: Permission })[] = [
  { href: "/admin", label: "Today", icon: "today", needs: "sell" },
  { href: "/admin/sell", label: "Sell", icon: "sell", needs: "sell" },
  { href: "/admin/stock", label: "Stock", icon: "stock", needs: "stock.view" },
  { href: "/admin/orders", label: "Orders", icon: "orders", needs: "orders" },
  { href: "/admin/customers", label: "Customers", icon: "customers", needs: "customers" },
  { href: "/admin/warranties", label: "Warranties", icon: "warranties", needs: "warranties" },
  { href: "/admin/money", label: "Money", icon: "money", needs: "money" },
  { href: "/admin/settings", label: "Settings", icon: "settings", needs: "settings" },
];

/** Only a signed-in device learns what this is. */
export async function generateMetadata(): Promise<Metadata> {
  const who = await whoIsIt();
  if (who === null || who === "unknown_device") return {};
  return {
    title: { default: "ABK Admin", template: "%s | ABK Admin" },
    appleWebApp: { capable: true, title: "ABK Admin", statusBarStyle: "default" },
  };
}

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { ctx } = await requireAdmin();
  const pages = PAGES.filter((p) => can(ctx, p.needs)).map(({ href, label, icon }) => ({ href, label, icon }));
  return (
    <>
      {/* Signed-in devices only: it holds the private link for the home-screen app. */}
      <link rel="manifest" href="/admin/manifest" crossOrigin="use-credentials" />
      <Nav pages={pages} />
      <main className="pb-[calc(var(--tabs)+var(--safe)+24px)] lg:pl-56 print:p-0">{children}</main>
      <Toasts />
    </>
  );
}
