"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Panel, TextField, toast, useAction } from "../ui";
import { saveInput, type EditableCustomer } from "./words";

export function Note({ customer }: { customer: EditableCustomer }) {
  const router = useRouter();
  const save = useAction("customer.save");
  const [note, setNote] = useState(customer.note ?? "");
  const changed = note.trim() !== (customer.note ?? "");

  async function submit() {
    if (!(await save.run({ ...saveInput(customer), note }))) return;
    toast("Note saved");
    router.refresh();
  }

  return (
    <Panel>
      <div className="flex flex-col items-start gap-3">
        <div className="w-full"><TextField label="Note about this customer" rows={3} maxLength={1000} value={note} onChange={setNote} /></div>
        {changed && <Button busy={save.busy} onClick={submit}>Save note</Button>}
        <ActionError error={save.error} />
      </div>
    </Panel>
  );
}
