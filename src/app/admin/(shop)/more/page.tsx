import type { Metadata } from "next";
import { Icon, type IconName } from "@/components/admin/icons";
import { SignOut } from "@/components/admin/SignOut";
import { Body, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import type { Permission } from "@/lib/admin/permissions";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "More" };

const LINKS: { href: string; label: string; text: string; icon: IconName; needs: Permission }[] = [
  { href: "/admin/sales", label: "Past sales", text: "Returns, exchanges, receipts, quotes", icon: "history", needs: "sell" },
  { href: "/admin/money/close", label: "Close the day", text: "Count the cash drawer", icon: "check", needs: "money" },
  { href: "/admin/customers", label: "Customers", text: "Purchases, cars, what they owe", icon: "customers", needs: "customers" },
  { href: "/admin/warranties", label: "Warranties", text: "Check one, or log a claim", icon: "warranties", needs: "warranties" },
  { href: "/admin/money", label: "Money", text: "Profit, expenses, suppliers", icon: "money", needs: "money" },
    { href: "/admin/customers/lists", label: "Customer lists", text: "Who to contact, with Excel", icon: "down", needs: "campaigns" },
  { href: "/admin/settings", label: "Settings", text: "Password, devices, backup", icon: "settings", needs: "settings" },
];

export default async function MorePage() {
  const { ctx } = await requireAdmin();
  return (
    <>
      <PageHead title="More" />
      <Body>
        <Panel pad={false}>
          <Rows>{LINKS.filter((l) => can(ctx, l.needs)).map((l) => <Row key={l.href} href={l.href} start={<Icon name={l.icon} />} title={l.label} sub={l.text} end={<Icon name="next" size={20} />} />)}</Rows>
        </Panel>
        <SignOut />
      </Body>
    </>
  );
}
