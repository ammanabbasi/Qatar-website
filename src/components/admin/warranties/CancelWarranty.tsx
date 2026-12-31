"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Sheet, TextField, toast, useAction } from "../ui";

export function CancelWarranty({ id }: { id: number }) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <Button kind="danger" onClick={() => setOpen(true)}>Cancel warranty</Button>
      {open && <Reason id={id} onClose={() => setOpen(false)} />}
    </div>
  );
}

function Reason({ id, onClose }: { id: number; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("warranty.cancel");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!reason.trim()) return;
    if (!(await save.run({ id, reason }))) return;
    toast("Warranty cancelled");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title="Cancel this warranty?" footer={<Button kind="danger" size="lg" full type="submit" form="cancel-warranty" busy={save.busy}>Cancel warranty</Button>}>
      <form id="cancel-warranty" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <p>It will no longer count as covered. This cannot be undone.</p>
        <TextField label="Why?" maxLength={300} value={reason} onChange={setReason} error={tried && !reason.trim() ? "Write the reason." : null} />
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
