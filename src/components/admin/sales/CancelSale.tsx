"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startPaying, type PayMethod } from "@/components/admin/PaySheet";
import { formatDh } from "@/components/admin/format";
import { ActionError, Button, Notice, Sheet, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { backTotal, refundsOf, type BackLine, type Picks } from "./back";
import { noReason, Reason, reasonText, RefundHow, useReloadWhenStale } from "./ReturnParts";

/** Takes back everything still on the sale and refunds it, delivery included. */
export function CancelSale({ saleId, lines, deliveryDh, unpaidDh, hasCustomer, paidBy, job }: { saleId: number; lines: BackLine[]; deliveryDh: number; unpaidDh: number; hasCustomer: boolean; paidBy: PayMethod; job: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [why, setWhy] = useState(noReason);
  const [how, setHow] = useState(() => startPaying(paidBy));
  const [key, renew] = useSaveKey();
  const save = useAction("return.save");
  useReloadWhenStale(save.error);

  const everything: Picks = Object.fromEntries(lines.filter((l) => l.left > 0).map((l) => [l.id, { qty: l.left, condition: "good" as const }]));
  const theirs = save.error?.code === "refund_total" ? (save.error.data as { totalDh?: number } | undefined)?.totalDh : undefined;
  const total = theirs ?? backTotal(lines, everything, deliveryDh);
  const reason = reasonText(why);
  const refunds = refundsOf(how, total, unpaidDh);
  const goods = lines.some((l) => l.left > 0 && l.product);

  async function submit() {
    if (!reason || !refunds) return;
    const done = await save.run({ key: key(), saleId, kind: "cancel", reason, refunds });
    if (!done) return;
    renew();
    setOpen(false);
    toast("Sale cancelled");
    router.replace(`/admin/sales/${saleId}?returned=${done.id}`);
    router.refresh();
  }

  return (
    <>
      <Button kind="danger" full onClick={() => setOpen(true)}>Cancel sale</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Cancel this sale?"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!reason || !refunds} onClick={submit}>{total > unpaidDh ? `Cancel sale and refund ${formatDh(total - unpaidDh)}` : "Cancel sale"}</Button>}>
        <Notice tone="bad" title="This cannot be undone.">
          The sale stays on record, marked as cancelled.
          {goods && " The items go back on the shelf. If one is damaged, use Return items instead."}
          {job && " The PPF job is cancelled too, and film already used stays used."}
        </Notice>
        <Reason value={why} onChange={setWhy} choices={["Entered by mistake", "Customer cancelled", "Wrong item or price"]} />
        {total > 0 && <RefundHow totalDh={total} unpaidDh={unpaidDh} value={how} onChange={setHow} hasCustomer={hasCustomer} />}
        {!reason && <p className="text-soft">Say why to cancel the sale.</p>}
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
