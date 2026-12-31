import type { Metadata } from "next";
import { Icon } from "@/components/admin/icons";
import { BooksCheck } from "@/components/admin/settings/BooksCheck";
import { Devices } from "@/components/admin/settings/Devices";
import { Password } from "@/components/admin/settings/Password";
import { PrivateLink } from "@/components/admin/settings/PrivateLink";
import { ShopSettings } from "@/components/admin/settings/ShopSettings";
import { SignOut } from "@/components/admin/SignOut";
import { Body, LinkButton, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { listDevices, privateLink } from "@/lib/admin/auth";
import { getSettings } from "@/lib/admin/services/settings";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const { ctx, session } = await requireAdmin("settings");
  const [settings, devices, link] = await Promise.all([getSettings(), listDevices(ctx, session.id), privateLink()]);
  return (
    <>
      <PageHead title="Settings" />
      <Body>
        <ShopSettings settings={settings} />
        <Panel title="Backup">
          <div className="flex flex-col items-start gap-3">
            <p>One file with all your records: sales, stock, customers and money. Download one before big changes and now and then, and keep it somewhere private. Railway also keeps daily copies.</p>
            <LinkButton href="/api/admin/backup" icon="down">Download a backup</LinkButton>
          </div>
        </Panel>
        <BooksCheck />
        <Password username={session.username} />
        <Devices devices={devices} />
        <PrivateLink link={link} />
        <Panel pad={false}>
          <Rows>
            <Row href="/admin/settings/activity" title="Who did what" sub="Everything saved, newest first" end={<Icon name="next" size={20} />} />
          </Rows>
        </Panel>
        <SignOut />
      </Body>
    </>
  );
}
