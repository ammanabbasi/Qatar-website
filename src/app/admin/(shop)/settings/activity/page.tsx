import type { Metadata } from "next";
import { ActivityList } from "@/components/admin/settings/ActivityList";
import { Body, PageHead } from "@/components/admin/ui";
import { activityLog } from "@/lib/admin/services/today";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Who did what" };

export default async function ActivityPage() {
  const { ctx } = await requireAdmin("settings");
  const first = await activityLog(ctx);
  return (
    <>
      <PageHead title="Who did what" back="/admin/settings" />
      <Body>
        <ActivityList first={first} />
      </Body>
    </>
  );
}
