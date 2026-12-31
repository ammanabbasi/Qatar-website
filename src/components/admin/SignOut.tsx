"use client";

import { useState } from "react";
import { callSession } from "./api";
import { ActionError, Button } from "./ui";

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        try { await callSession({ action: "sign_out" }); window.location.replace("/admin/login"); } catch (e) { setError(e as Error); setBusy(false); }
      }}>Sign out on this device</Button>
      <ActionError error={error} />
    </div>
  );
}
