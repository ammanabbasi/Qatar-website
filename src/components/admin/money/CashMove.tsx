"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "@/components/admin/format";
import { ActionError, Button, Choice, MoneyField, Sheet, TextField, toast, useAction, useSaveKey } from "@/components/admin/ui";

/** Cash that goes in or out between counts: change from the bank, money to the owner. */
export function CashMove() {
  const router = useRouter();
  const save = useAction("cash.move");
  const [key, renew] = useSaveKey();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<"cash_in" | "cash_out" | null>(null);
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const amountDh = parseAmount(amount);
  const ready = kind !== null && amountDh !== null && amountDh > 0 && note.trim() !== "";
  const verb = kind === "cash_in" ? "Put in" : kind === "cash_out" ? "Take out" : "Save";

  async function submit() {
    if (!ready) return;
    if (!(await save.run({ key: key(), kind, amountDh, note }))) return;
    renew();
    setOpen(false);
    setKind(null); setAmount(""); setNote("");
    toast(kind === "cash_in" ? "Cash put in" : "Cash taken out");
    router.refresh();
  }

  return (
    <div>
      <Button onClick={() => setOpen(true)}>Put cash in or take cash out</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Cash in or out"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={submit}>{ready ? `${verb} ${formatDh(amountDh)}` : verb}</Button>}>
        <Choice label="Which way?" columns={2} value={kind} onChange={setKind}
          options={[{ value: "cash_in", label: "Put in", hint: "Into the drawer" }, { value: "cash_out", label: "Take out", hint: "From the drawer" }]} />
        <MoneyField label="How much?" value={amount} onChange={setAmount} />
        <TextField label="What for?" value={note} onChange={setNote} maxLength={300} hint="Shop costs go in Expenses, not here." />
        <ActionError error={save.error} />
      </Sheet>
    </div>
  );
}
