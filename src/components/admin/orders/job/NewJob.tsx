"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { customerInput, type PickedCustomer } from "@/components/admin/CustomerPicker";
import { formatDh, parseAmount } from "@/components/admin/format";
import { ActionError, Body, Button, TillBar, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { carInput, draftProblem, emptyDraft, jobFields, type Draft, type PpfPrice } from "./draft";
import { JobFields } from "./JobFields";

export function NewJob({ customer, prices, fitters, showFitter }: { customer: PickedCustomer | null; prices: PpfPrice[]; fitters: string[]; showFitter: boolean }) {
  const router = useRouter();
  const [draft, setDraft] = useState(() => emptyDraft(customer));
  const [done, setDone] = useState(false);
  const save = useAction("job.save");
  const [key, renew] = useSaveKey();
  const problem = draftProblem(draft);
  const priceDh = parseAmount(draft.price);

  const submit = async () => {
    const saved = await save.run({ ...jobFields(draft), key: key(), customer: customerInput(draft.customer), car: carInput(draft) });
    if (!saved) return;
    renew();
    setDone(true); // stays off while the job's page opens
    toast("Job saved");
    router.replace(`/admin/orders/job/${saved.id}`);
  };

  return (
    <>
      <Body>
        <JobFields draft={draft} set={(change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))} prices={prices} fitters={fitters} showFitter={showFitter} pickCustomer />
        <ActionError error={save.error} />
      </Body>
      <TillBar label={problem ?? "Price"} amount={priceDh === null ? undefined : formatDh(priceDh)}>
        <Button kind="main" size="lg" busy={save.busy} disabled={problem !== null || done} onClick={submit}>Save job</Button>
      </TillBar>
    </>
  );
}
