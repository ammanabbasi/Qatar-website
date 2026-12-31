"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh } from "@/components/admin/format";
import { ActionError, Button, Choice, Notice, Sheet, TextField, toast, useAction } from "@/components/admin/ui";

export function CancelJob({ jobId, customerId, hasFilm, holdsDh }: { jobId: number; customerId: number; hasFilm: boolean; holdsDh: number }) {
  const router = useRouter();
  const save = useAction("job.cancel");
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [film, setFilm] = useState<"back" | "wasted" | null>(null);
  const ready = reason.trim() !== "" && (!hasFilm || film !== null);

  const close = () => {
    save.clear();
    setOpen(false);
  };
  const cancel = async () => {
    if (!(await save.run({ jobId, reason, film }))) return;
    toast("Job cancelled");
    close();
    router.refresh();
  };

  return (
    <>
      <Button kind="danger" full onClick={() => setOpen(true)}>Cancel job</Button>
      <Sheet open={open} onClose={close} title="Cancel job"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!ready} onClick={cancel}>Cancel this job</Button>}>
        <TextField label="Why is it cancelled?" value={reason} onChange={setReason} maxLength={300} />
        {hasFilm && (
          <Choice label="What happens to the film already cut?" columns={2} value={film} onChange={setFilm}
            options={[{ value: "back", label: "Back on the roll" }, { value: "wasted", label: "Wasted" }]} />
        )}
        {holdsDh > 0 && (
          <Notice tone="gold" title={`We hold ${formatDh(holdsDh)} for this customer`}>
            Cancelling does not give it back. Do that from <Link href={`/admin/customers/${customerId}`} className="font-semibold underline">their page</Link>.
          </Notice>
        )}
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
