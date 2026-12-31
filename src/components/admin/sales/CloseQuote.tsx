"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Sheet, toast, useAction } from "@/components/admin/ui";

/** For a quote that will not be bought. It stays in the list. */
export function CloseQuote({ id }: { id: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const save = useAction("quote.close");

  async function close() {
    if (!(await save.run({ id }))) return;
    setOpen(false);
    toast("Quote closed");
    router.refresh();
  }

  return (
    <>
      <Button full onClick={() => setOpen(true)}>Close quote</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Close this quote?" footer={<Button kind="main" size="lg" full busy={save.busy} onClick={close}>Close quote</Button>}>
        <p>It stays in your quotes, marked as closed. It can no longer be turned into a sale from here.</p>
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
