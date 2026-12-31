"use client";

import { useState } from "react";
import { callSession } from "./api";
import { ActionError, Button } from "./ui";

/** Half-typed forms can hold a customer's name and mobile, so they leave with you. */
function forgetDrafts() {
  try {
    for (const name of Object.keys(sessionStorage)) if (name.startsWith("abk-admin-")) sessionStorage.removeItem(name);
  } catch {
    // The browser does not allow keeping, so there is nothing to forget.
  }
}

export function SignOut() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  return (
    <div className="flex flex-col items-start gap-3">
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        try { await callSession({ action: "sign_out" }); forgetDrafts(); window.location.replace("/admin/login"); } catch (e) { setError(e as Error); setBusy(false); }
      }}>Sign out on this device</Button>
      <ActionError error={error} />
    </div>
  );
}
