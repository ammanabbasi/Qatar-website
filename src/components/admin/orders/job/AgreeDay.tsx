"use client";

/** A day agreed on the phone or on WhatsApp, saved without opening the whole job form. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, TextField, toast, useAction } from "@/components/admin/ui";
import type { FinishingJob } from "./FinishJob";

export function AgreeDay({ job, asked }: { job: Omit<FinishingJob, "bookedFor">; asked: string }) {
  const router = useRouter();
  const save = useAction("job.save");
  const [day, setDay] = useState(asked);
  const submit = async () => {
    // job.save writes every one of these, so all but the day go back as they are.
    if (!(await save.run({ id: job.id, title: job.title, priceDh: job.priceDh, bookedFor: day, note: job.note, fitterId: job.fitterId, fitterFeeDh: job.feeDh }))) return;
    toast("Day saved");
    router.refresh();
  };
  return (
    <div className="mt-2 flex flex-col items-start gap-3">
      <div className="w-full max-w-xs"><TextField label="Day agreed" type="date" value={day} onChange={setDay} /></div>
      <Button busy={save.busy} disabled={!day} onClick={submit}>Save the day</Button>
      <ActionError error={save.error} />
    </div>
  );
}
