"use client";

/** "Not needed any more": takes a reservation or WhatsApp order off the list, with why. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Choice, Sheet, TextField, toast, useAction } from "@/components/admin/ui";

const REASONS = ["Changed their mind", "Bought somewhere else", "No answer", "Something else"] as const;
type Reason = (typeof REASONS)[number];

export function CloseRequest({ id, name, onClose }: { id: number | null; name: string; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("lead.status");
  const [reason, setReason] = useState<Reason | null>(null);
  const [other, setOther] = useState("");
  const why = reason === "Something else" ? other.trim() : (reason ?? "");

  const close = () => {
    save.clear();
    setReason(null);
    setOther("");
    onClose();
  };
  const confirm = async () => {
    if (!(await save.run({ id, status: "closed", reason: why }))) return;
    toast("Taken off the list");
    close();
    router.refresh();
  };

  return (
    <Sheet open={id !== null} onClose={close} title="Not needed any more"
      footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!why} onClick={confirm}>Take off the list</Button>}>
      <p className="text-soft">{name}</p>
      <Choice label="Why?" columns={2} value={reason} onChange={setReason} options={REASONS.map((r) => ({ value: r, label: r }))} />
      {reason === "Something else" && <TextField label="What happened?" value={other} onChange={setOther} maxLength={200} />}
      <ActionError error={save.error} />
    </Sheet>
  );
}
