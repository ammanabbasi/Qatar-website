"use client";

/** What can be done with one reservation or WhatsApp order, apart from selling it. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, LinkButton, toast, useAction } from "@/components/admin/ui";
import { CloseRequest } from "./CloseRequest";
import { useMarkMessaged } from "./useMarkMessaged";

export function MessageRequest({ id, href, mark }: { id: number; href: string; mark: boolean }) {
  const messaged = useMarkMessaged();
  return (
    <>
      <LinkButton href={href} icon="whatsapp" size="lg" full onClick={mark ? () => void messaged.mark(id) : undefined}>WhatsApp</LinkButton>
      <ActionError error={messaged.error} />
    </>
  );
}

export function CloseButton({ id, name }: { id: number; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button kind="danger" full onClick={() => setOpen(true)}>Not needed any more</Button>
      <CloseRequest id={open ? id : null} name={name} onClose={() => setOpen(false)} />
    </>
  );
}

export function ReopenButton({ id }: { id: number }) {
  const router = useRouter();
  const save = useAction("lead.status");
  const reopen = async () => {
    if (!(await save.run({ id, status: "new" }))) return;
    toast("Back on the list");
    router.refresh();
  };
  return (
    <>
      <Button full busy={save.busy} onClick={reopen}>Put back on the list</Button>
      <ActionError error={save.error} />
    </>
  );
}
