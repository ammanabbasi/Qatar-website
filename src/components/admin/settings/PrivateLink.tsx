"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Notice, Panel, Sheet, toast } from "@/components/admin/ui";
import { QrPicture } from "./QrPicture";
import { useSessionAction } from "./session";

export function PrivateLink({ link }: { link: string }) {
  const router = useRouter();
  const renew = useSessionAction();
  const [shown, setShown] = useState(false);
  const [asking, setAsking] = useState(false);
  const [noCopy, setNoCopy] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast("Link copied");
    } catch {
      setNoCopy(true);
    }
  }

  async function makeNew() {
    if (!(await renew.run({ action: "renew_link" }))) return;
    setAsking(false);
    toast("New link made");
    router.refresh();
  }

  return (
    <Panel title="Add a new phone or computer">
      <div className="flex flex-col items-start gap-3">
        <p>A new device must open your private link once before it can see the sign-in page. Keep the link to yourself.</p>
        <Button aria-expanded={shown} onClick={() => setShown(!shown)}>{shown ? "Hide the link" : "Show the link"}</Button>
        {shown && (
          <div className="flex w-full flex-col items-start gap-3">
            <p className="w-full rounded-key bg-sunk px-3 py-2 select-all [overflow-wrap:anywhere]">{link}</p>
            <Button onClick={copy}>Copy the link</Button>
            {noCopy && <Notice tone="gold">Could not copy. Press and hold the link above to copy it.</Notice>}
            <p>Or point the new phone&apos;s camera at this.</p>
            <QrPicture text={link} label="QR code of your private link" />
          </div>
        )}
        <details className="w-full">
          <summary className="flex min-h-11 items-center font-medium underline underline-offset-4">Put the admin on your home screen</summary>
          <p className="font-semibold">iPhone</p>
          <p>Open the link in Safari and sign in. Tap the Share button, then Add to Home Screen. The first time you open it from there, sign in once more.</p>
          <p className="mt-3 font-semibold">Android</p>
          <p>Open the link in Chrome and sign in. Tap the three dots, then Add to Home screen.</p>
        </details>
        <Button kind="danger" onClick={() => { renew.clear(); setAsking(true); }}>Make a new link</Button>
      </div>
      <Sheet open={asking} onClose={() => setAsking(false)} title="Make a new link?"
        footer={<Button kind="main" size="lg" full disabled={renew.busy} onClick={makeNew}>{renew.busy ? "Making…" : "Make a new link"}</Button>}>
        <p>Do this if someone else got the link.</p>
        <p>The old link stops working. Every other device must open the new one once.</p>
        <ActionError error={renew.error} />
      </Sheet>
    </Panel>
  );
}
