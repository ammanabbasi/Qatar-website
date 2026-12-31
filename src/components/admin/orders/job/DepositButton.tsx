"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, METHOD, parseAmount } from "@/components/admin/format";
import { ActionError, Button, Choice, MoneyField, Sheet, TextField, toast, useAction, useSaveKey } from "@/components/admin/ui";

// A deposit is real money, so "on account" is not one of the ways.
const WAYS = ["cash", "card", "bank", "sadad"] as const;

export function DepositButton({ jobId, customerId }: { jobId: number; customerId: number }) {
  const router = useRouter();
  const save = useAction("customer.pay");
  const [key, renew] = useSaveKey();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState("");
  const [method, setMethod] = useState<(typeof WAYS)[number]>("cash");
  const [reference, setReference] = useState("");
  const amountDh = parseAmount(typed);
  const ready = amountDh !== null && amountDh > 0;

  const close = () => {
    save.clear();
    setOpen(false);
  };
  const take = async () => {
    if (!ready) return;
    const done = await save.run({ key: key(), customerId, jobId, amountDh, method, advance: true, reference: method === "bank" ? reference : "" });
    if (!done) return;
    renew();
    toast("Deposit taken");
    setTyped("");
    setReference("");
    close();
    router.refresh();
  };

  return (
    <>
      <Button size="lg" full icon="plus" onClick={() => setOpen(true)}>Take a deposit</Button>
      <Sheet open={open} onClose={close} title="Take a deposit"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={take}>{ready ? `Take ${formatDh(amountDh)} deposit` : "Take deposit"}</Button>}>
        <MoneyField label="How much?" value={typed} onChange={setTyped} />
        <Choice label="How did they pay?" columns={2} value={method} onChange={setMethod} options={WAYS.map((w) => ({ value: w, label: METHOD[w] }))} />
        {method === "bank" && <TextField label="Transfer reference" optional value={reference} onChange={setReference} maxLength={80} />}
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
