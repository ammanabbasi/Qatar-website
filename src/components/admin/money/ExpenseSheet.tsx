"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, fullDay } from "@/components/admin/format";
import { ActionError, Button, Facts, Notice, Sheet, TextField, toast, useAction } from "@/components/admin/ui";
import type { ExpenseRow } from "@/lib/admin/services/money";
import { PAID_FROM } from "./words";

/** One expense, and cancelling it when it was entered by mistake. */
export function ExpenseSheet({ expense, onClose }: { expense: ExpenseRow | null; onClose: () => void }) {
  const router = useRouter();
  const cancel = useAction("expense.cancel");
  const [reason, setReason] = useState("");
  const close = () => { setReason(""); cancel.clear(); onClose(); };

  async function submit() {
    if (!expense || !(await cancel.run({ id: expense.id, reason }))) return;
    close();
    toast("Expense cancelled");
    router.refresh();
  }

  return (
    <Sheet open={expense !== null} onClose={close} title={expense?.category ?? "Expense"}>
      {expense && (
        <>
          <Facts rows={[
            ["Amount", formatDh(expense.amount_dh), "strong"],
            ["Day", fullDay(expense.day)],
            ["Paid with", PAID_FROM[expense.method]],
            expense.paid_to !== null && ["Paid to", expense.paid_to],
            expense.note !== null && ["Note", expense.note],
          ]} />
          {expense.void_reason !== null ? <Notice tone="plain" title="Cancelled">{expense.void_reason}</Notice> : (
            <form className="flex flex-col gap-3 border-t border-line pt-4" onSubmit={(e) => { e.preventDefault(); if (reason.trim()) submit(); }}>
              <TextField label="Entered by mistake? Say why" value={reason} onChange={setReason} maxLength={300} hint="It stays on the list, crossed out, and the money goes back where it came from." />
              <Button type="submit" kind="danger" full busy={cancel.busy} disabled={!reason.trim()}>Cancel this expense</Button>
              <ActionError error={cancel.error} />
            </form>
          )}
        </>
      )}
    </Sheet>
  );
}
