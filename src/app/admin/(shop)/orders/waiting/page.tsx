import type { Metadata } from "next";
import { WaitingList } from "@/components/admin/orders/WaitingList";
import { Body, Empty, PageHead } from "@/components/admin/ui";
import { waitingList } from "@/lib/admin/services/leads";
import { listItems } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "People waiting" };

export default async function WaitingPage() {
  const { ctx } = await requireAdmin("orders");
  const [people, items] = await Promise.all([waitingList(ctx), listItems(ctx)]);
  const wanted = new Set(people.map((p) => p.variant_id));
  return (
    <>
      <PageHead title="People waiting" back="/admin/orders" sub="Items you have now come first." />
      {people.length === 0 ? (
        <Body><Empty title="Nobody is waiting" text="When a customer reserves a sold-out item on the website, they appear here." /></Body>
      ) : (
        <WaitingList people={people} items={items.filter((i) => wanted.has(i.id))} />
      )}
    </>
  );
}
