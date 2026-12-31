"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { startPaying, type PayMethod } from "@/components/admin/PaySheet";
import { formatDh } from "@/components/admin/format";
import { ActionError, Button, Panel, TillBar, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { backTotal, givingBack, refundsOf, picked, startPicks, type BackLine, type Picks } from "./back";
import { ComingBack, DeliveryToggle, noReason, Reason, reasonText, RefundHow, useReloadWhenStale } from "./ReturnParts";

export function ReturnForm({ saleId, lines, deliveryDh, unpaidDh, hasCustomer, paidBy }: { saleId: number; lines: BackLine[]; deliveryDh: number; unpaidDh: number; hasCustomer: boolean; paidBy: PayMethod }) {
  const router = useRouter();
  const [picks, setPicks] = useState<Picks>(() => startPicks(lines));
  const goodsLeft = lines.some((l) => l.left > 0);
  const [delivery, setDelivery] = useState(!goodsLeft);
  const [why, setWhy] = useState(noReason);
  const [how, setHow] = useState(() => startPaying(paidBy));
  const [sent, setSent] = useState("");
  const [key, renew] = useSaveKey();
  const save = useAction("return.save");
  useReloadWhenStale(save.error);

  const back = picked(lines, picks);
  const chosen = JSON.stringify([back, delivery]);
  // If the server worked out another refund for this same choice, its number is the right one.
  const theirs = chosen === sent && save.error?.code === "refund_total" ? (save.error.data as { totalDh?: number } | undefined)?.totalDh : undefined;
  const total = theirs ?? backTotal(lines, picks, delivery ? deliveryDh : 0);
  const reason = reasonText(why);
  const refunds = refundsOf(how, total, unpaidDh);
  const nothing = back.length === 0 && !delivery;
  const giving = givingBack(total, unpaidDh);
  const missing = nothing ? "Choose what is coming back" : !reason ? "Say why" : !refunds ? "Check the refund" : null;

  async function submit() {
    if (missing) return;
    setSent(chosen);
    const done = await save.run({ key: key(), saleId, kind: "return", reason, lines: back, refundDelivery: delivery, refunds });
    if (!done) return;
    renew();
    toast("Return saved");
    router.replace(`/admin/sales/${saleId}?returned=${done.id}`);
    router.refresh();
  }

  return (
    <>
      {goodsLeft && <ComingBack lines={lines} picks={picks} onChange={setPicks} />}
      <DeliveryToggle deliveryDh={deliveryDh} checked={delivery} onChange={setDelivery} />
      {!nothing && (
        <Panel>
          <div className="flex flex-col gap-4">
            <Reason value={why} onChange={setWhy} choices={["Changed their mind", "Wrong item", "Faulty"]} />
            {total > 0 && <RefundHow totalDh={total} unpaidDh={unpaidDh} value={how} onChange={setHow} hasCustomer={hasCustomer} />}
          </div>
        </Panel>
      )}
      <ActionError error={save.error} />
      <TillBar label={missing ?? giving.label} amount={nothing ? undefined : formatDh(giving.dh)}>
        <Button kind="main" size="lg" busy={save.busy} disabled={missing !== null} onClick={submit}>Save return</Button>
      </TillBar>
    </>
  );
}
