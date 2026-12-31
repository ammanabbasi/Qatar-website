"use client";

/** A booking from before this admin existed: one tap when the car was fitted back then. */

import { useRouter } from "next/navigation";
import { formatDh } from "@/components/admin/format";
import { ActionError, Button, Notice, toast, useAction } from "@/components/admin/ui";

export function AlreadyDone({ jobId, paidDh }: { jobId: number; paidDh: number }) {
  const router = useRouter();
  const save = useAction("job.before");
  const close = async () => {
    if (!(await save.run({ jobId }))) return;
    toast("Job closed as done");
    router.refresh();
  };
  return (
    <Notice tone="gold" title="Booked before this admin existed">
      <p>{paidDh > 0 ? `If the car was already fitted, the ${formatDh(paidDh)} they paid online is saved as that day's sale.` : "If the car was already fitted, close it here. No sale is added."}</p>
      <div className="mt-2"><Button busy={save.busy} onClick={close}>It was already done</Button></div>
      <ActionError error={save.error} />
    </Notice>
  );
}
