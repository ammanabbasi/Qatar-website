"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "@/components/admin/format";
import { ActionError, Button, Choice, MoneyField, Sheet, TextField, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { PAID_BY, type PaidBy } from "./words";

export function AddExpense({ open, onClose, kinds, today, month }: { open: boolean; onClose: () => void; kinds: string[]; today: string; month: string }) {
  const router = useRouter();
  const save = useAction("expense.save");
  const [key, renew] = useSaveKey();
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<string | null>(null);
  const [method, setMethod] = useState<PaidBy>("cash");
  const [paidTo, setPaidTo] = useState("");
  const [note, setNote] = useState("");
  const [day, setDay] = useState(today);
  const amountDh = parseAmount(amount);
  const ready = amountDh !== null && amountDh > 0 && category !== null && day !== "" && day <= today;

  async function submit() {
    if (!ready) return;
    if (!(await save.run({ key: key(), category, amountDh, method, paidTo, note, day }))) return;
    renew();
    setAmount(""); setCategory(null); setMethod("cash"); setPaidTo(""); setNote(""); setDay(today);
    onClose();
    toast("Expense saved");
    // Show the month it went into.
    if (day.slice(0, 7) !== month) router.push(`/admin/money/expenses?month=${day.slice(0, 7)}`);
    router.refresh();
  }

  return (
    <Sheet open={open} onClose={onClose} title="Add an expense"
      footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={submit}>{ready ? `Save expense, ${formatDh(amountDh)}` : "Save expense"}</Button>}>
      <MoneyField label="How much?" value={amount} onChange={setAmount} autoFocus />
      <Choice label="What was it for?" columns={2} value={category} onChange={setCategory} options={kinds.map((k) => ({ value: k, label: k }))} />
      <Choice label="How did you pay?" columns={3} value={method} onChange={setMethod} options={PAID_BY} />
      <TextField label="Paid to" optional value={paidTo} onChange={setPaidTo} maxLength={120} />
      <TextField label="Note" optional value={note} onChange={setNote} maxLength={500} />
      <TextField label="Day" type="date" max={today} value={day} onChange={setDay} error={day > today ? "This date is in the future" : null} />
      <ActionError error={save.error} />
    </Sheet>
  );
}
