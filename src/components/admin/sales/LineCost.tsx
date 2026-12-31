"use client";

/** The cost of something that was not in the list, typed after the sale. Once only. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { parseAmount } from "../format";
import { ActionError, Button, MoneyField, Sheet, toast, useAction } from "../ui";

type Props = { lineId: number; name: string; qty: number };

export function LineCost(p: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>Add what it cost you</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="What it cost you">{open && <CostForm {...p} onDone={() => setOpen(false)} />}</Sheet>
    </>
  );
}

function CostForm({ lineId, name, qty, onDone }: Props & { onDone: () => void }) {
  const router = useRouter();
  const save = useAction("sale.lineCost");
  const [typed, setTyped] = useState("");
  const dh = parseAmount(typed);
  const submit = async () => {
    if (dh === null || !(await save.run({ lineId, costDh: dh }))) return;
    toast("Cost saved");
    onDone();
    router.refresh();
  };
  return (
    <>
      <p className="font-medium [overflow-wrap:anywhere]">{name}</p>
      <MoneyField label={qty > 1 ? `What all ${qty} cost you` : "What it cost you"} hint="It cannot be changed later." value={typed} onChange={setTyped} autoFocus onKeyDown={(e) => { if (e.key === "Enter") submit(); }} />
      <ActionError error={save.error} />
      <Button kind="main" size="lg" full busy={save.busy} disabled={dh === null} onClick={submit}>Save the cost</Button>
    </>
  );
}
