"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "@/components/admin/format";
import { ActionError, Button, Choice, MoneyField, Sheet, TextField, TillBar, toast, typedAmount, useAction, useSaveKey } from "@/components/admin/ui";
import { PAID_BY, type PaidBy } from "./words";

export function PaySupplier({ supplierId, name, owedDh }: { supplierId: number; name: string; owedDh: number }) {
  const router = useRouter();
  const save = useAction("supplier.pay");
  const [key, renew] = useSaveKey();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<PaidBy>("cash");
  const [reference, setReference] = useState("");
  const amountDh = parseAmount(amount);
  const tooMuch = amountDh !== null && amountDh > owedDh;
  const ready = amountDh !== null && amountDh > 0 && !tooMuch;

  async function submit() {
    if (!ready) return;
    if (!(await save.run({ key: key(), supplierId, amountDh, method, reference: method === "bank" ? reference : "" }))) return;
    renew();
    setOpen(false);
    setReference("");
    toast(`Paid ${formatDh(amountDh)}`);
    router.refresh();
  }

  return (
    <>
      <TillBar label="I owe" amount={formatDh(owedDh)}>
        <Button kind="main" size="lg" onClick={() => { setAmount(typedAmount(owedDh)); save.clear(); setOpen(true); }}>Pay</Button>
      </TillBar>
      <Sheet open={open} onClose={() => setOpen(false)} title={`Pay ${name}`}
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={submit}>{ready ? `Pay ${formatDh(amountDh)}` : "Pay"}</Button>}>
        <MoneyField label="How much?" value={amount} onChange={setAmount} error={tooMuch ? `You owe ${formatDh(owedDh)}, not more` : null} hint={`You owe ${formatDh(owedDh)}`} />
        <Choice label="How are you paying?" columns={3} value={method} onChange={setMethod} options={PAID_BY} />
        {method === "bank" && <TextField label="Transfer reference" optional value={reference} onChange={setReference} maxLength={80} />}
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
