"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { customerInput, type PickedCustomer } from "@/components/admin/CustomerPicker";
import { formatDh, parseAmount } from "@/components/admin/format";
import { ActionError, Body, Button, TillBar, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { carInput, draftProblem, emptyDraft, jobFields, jobTyped, keepJob, keptJob, type Draft, type PpfPrice } from "./draft";
import { JobFields } from "./JobFields";

type Props = { customer: PickedCustomer | null; prices: PpfPrice[]; fitters: string[]; showFitter: boolean };

const never = () => () => {};

/** The kept job lives on the phone, so the form is drawn there and not on the server. */
export function NewJob(props: Props) {
  const onPhone = useSyncExternalStore(never, () => true, () => false);
  return onPhone ? <Form {...props} /> : <Body><p className="text-soft" role="status">Loading…</p></Body>;
}

function Form({ customer, prices, fitters, showFitter }: Props) {
  const router = useRouter();
  const [found] = useState(keptJob);
  // Opened from a customer's page, a job kept for somebody else is not this one.
  const kept = found && (!customer || found.draft.customer?.id === customer.id) ? found : null;
  // That other job stays kept until something is typed here.
  const owns = useRef(found === null || kept !== null);
  const [draft, setDraft] = useState(() => kept?.draft ?? emptyDraft(customer));
  const [round, setRound] = useState(0);
  const [done, setDone] = useState(false);
  const save = useAction("job.save");
  const [key, renew] = useSaveKey(kept?.key);
  const problem = draftProblem(draft);
  const priceDh = parseAmount(draft.price);
  const typed = jobTyped(draft);
  const started = typed || (draft.customer !== null && draft.customer.id !== (customer?.id ?? null));

  useEffect(() => {
    if (started) owns.current = true;
    if (!done && owns.current) keepJob(started ? { draft, key: key() } : null);
  }, [draft, done, started, key]);

  const startAgain = () => {
    if (typed && !window.confirm("Clear everything typed for this job?")) return;
    renew();
    setDraft(emptyDraft(customer));
    setRound((n) => n + 1); // the fields start over too, so an only car is filled in again
    save.clear();
  };

  const submit = async () => {
    const saved = await save.run({ ...jobFields(draft), key: key(), customer: customerInput(draft.customer), car: carInput(draft) });
    if (!saved) return;
    renew();
    keepJob(null);
    setDone(true); // stays off while the job's page opens
    toast("Job saved");
    router.replace(`/admin/orders/job/${saved.id}`);
    router.refresh(); // so the list behind it has the new job
  };

  return (
    <>
      <Body>
        <JobFields key={round} draft={draft} set={(change: Partial<Draft>) => setDraft((d) => ({ ...d, ...change }))} prices={prices} fitters={fitters} showFitter={showFitter} pickCustomer />
        {started && !done && <Button kind="quiet" size="sm" className="self-start" onClick={startAgain}>Start again</Button>}
        <ActionError error={save.error} />
      </Body>
      <TillBar label={problem ?? "Price"} amount={priceDh === null ? undefined : formatDh(priceDh)}>
        <Button kind="main" size="lg" busy={save.busy} disabled={problem !== null || done} onClick={submit}>Save job</Button>
      </TillBar>
    </>
  );
}
