import type { Metadata } from "next";
import { fullDay } from "@/components/admin/format";
import { CashMove } from "@/components/admin/money/CashMove";
import { CloseDay } from "@/components/admin/money/CloseDay";
import { PastCloses } from "@/components/admin/money/PastCloses";
import { Body, PageHead } from "@/components/admin/ui";
import { dayCloseView } from "@/lib/admin/services/money";
import { figures, received } from "@/lib/admin/services/reports";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Close the day" };

export default async function CloseDayPage() {
  const { ctx } = await requireAdmin("money");
  const view = await dayCloseView(ctx);
  const [day, paid] = await Promise.all([figures(ctx, view.day, view.day), received(ctx, view.day, view.day)]);
  return (
    <>
      <PageHead title="Close the day" back="/admin/money" sub={view.day === view.today ? fullDay(view.day) : `For yesterday, ${fullDay(view.day)}`} />
      <Body>
        <CloseDay view={view} day={day} paid={paid}>
          <CashMove />
          <PastCloses counts={view.counts} />
        </CloseDay>
      </Body>
    </>
  );
}
