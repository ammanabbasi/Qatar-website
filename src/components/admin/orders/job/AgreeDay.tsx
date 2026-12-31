"use client";

/** A day agreed on the phone or on WhatsApp, saved without opening the whole job form. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, TextField, toast, useAction } from "@/components/admin/ui";

export function AgreeDay({ jobId, asked }: { jobId: number; asked: string }) {
  const router = useRouter();
  const save = useAction("job.day");
  const [day, setDay] = useState(asked);
  const submit = async () => {
    if (!(await save.run({ id: jobId, day }))) return;
    toast("Day saved");
    router.refresh();
  };
  return (
    <div className="mt-2 flex flex-col items-start gap-3">
      <div className="w-full max-w-xs"><TextField label="Day agreed" type="date" value={day} onChange={setDay} /></div>
      <Button busy={save.busy} disabled={!day} onClick={submit}>Save the day</Button>
      <ActionError error={save.error} />
    </div>
  );
}
