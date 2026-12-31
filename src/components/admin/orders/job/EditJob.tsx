"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Notice, Sheet, toast, useAction } from "@/components/admin/ui";
import { carInput, carTyped, draftProblem, jobFields, type Draft, type PpfPrice } from "./draft";
import { JobFields } from "./JobFields";

export function EditJob({ jobId, start, hadCar, prices, fitters, showFitter }: { jobId: number; start: Draft; hadCar: boolean; prices: PpfPrice[]; fitters: string[]; showFitter: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const save = useAction("job.save");
  const car = useAction("customer.car");
  const problem = draft && draftProblem(draft);

  const submit = async () => {
    if (!draft) return;
    let chosen: ReturnType<typeof carInput> | { id: number } = carInput(draft);
    // A different car gets its own record first, so the car already on the job is not written over.
    if (hadCar && draft.carId === null && carTyped(draft)) {
      const made = await car.run({ ...carInput(draft), customerId: draft.customer?.id });
      if (!made) return;
      chosen = { id: made.id };
    }
    if (!(await save.run({ ...jobFields(draft), id: jobId, car: chosen }))) return;
    toast("Job saved");
    setDraft(null);
    router.refresh();
  };
  const close = () => {
    save.clear();
    car.clear();
    setDraft(null);
  };

  return (
    <>
      <Button size="sm" icon="edit" onClick={() => setDraft(start)}>Change</Button>
      <Sheet open={draft !== null} onClose={close} title="Edit job"
        footer={<Button kind="main" size="lg" full busy={save.busy || car.busy} disabled={problem !== null} onClick={submit}>Save job</Button>}>
        {draft && <JobFields draft={draft} set={(change) => setDraft((d) => d && { ...d, ...change })} prices={prices} fitters={fitters} showFitter={showFitter} />}
        {problem && <Notice tone="gold">{problem}.</Notice>}
        <ActionError error={car.error ?? save.error} />
      </Sheet>
    </>
  );
}
