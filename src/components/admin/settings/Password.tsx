"use client";

import { useId, useState } from "react";
import { ActionError, Button, Panel, Sheet, TextField, Toggle, toast } from "@/components/admin/ui";
import { useSessionAction } from "./session";

function Form({ username, onClose }: { username: string; onClose: () => void }) {
  const id = useId();
  const save = useSessionAction();
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const differ = again !== "" && again !== next;
  const ready = current !== "" && next !== "" && again === next;
  const type = show ? "text" : "password";
  const plain = { type, autoCapitalize: "none", autoCorrect: "off", spellCheck: false } as const;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!ready || !(await save.run({ action: "password", current, next, again }))) return;
    onClose();
    toast("Password changed");
  }

  return (
    <Sheet open onClose={onClose} title="Change password"
      footer={<Button type="submit" form={id} kind="main" size="lg" full busy={save.busy} disabled={!ready}>Change password</Button>}>
      <form id={id} onSubmit={submit} className="flex flex-col gap-4">
        {/* Lets the phone's password keeper know which account this is. */}
        <input type="text" name="username" autoComplete="username" value={username} readOnly hidden />
        <TextField label="Current password" {...plain} autoComplete="current-password" value={current} onChange={setCurrent} />
        <TextField label="New password" {...plain} autoComplete="new-password" value={next} onChange={setNext} />
        <TextField label="New password again" {...plain} autoComplete="new-password" value={again} onChange={setAgain} error={differ ? "Not the same as the one above" : null} />
        <Toggle label="Show passwords" checked={show} onChange={setShow} />
        <p className="text-soft">Your other devices are signed out. This one stays signed in.</p>
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}

/** Also shown on the sign-in page. */
export function ForgotPassword() {
  return (
    <details className="w-full">
      <summary className="flex min-h-11 items-center font-medium underline underline-offset-4">Forgot the password?</summary>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Open Railway, then this website&apos;s project, then Variables.</li>
        <li>Add <span className="font-semibold [overflow-wrap:anywhere]">ADMIN_RESET_PASSWORD</span> with a new password as its value.</li>
        <li>Wait for the website to restart.</li>
        <li>Sign in with the new password.</li>
        <li>Remove ADMIN_RESET_PASSWORD from Railway.</li>
      </ol>
      <p className="mt-2 text-soft">Doing this signs out every device. Each value works once.</p>
    </details>
  );
}

export function Password({ username }: { username: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Password">
      <div className="flex flex-col items-start gap-3">
        <p>Your username is <span className="font-semibold">{username}</span>.</p>
        <Button onClick={() => setOpen(true)}>Change password</Button>
        <ForgotPassword />
      </div>
      {open && <Form username={username} onClose={() => setOpen(false)} />}
    </Panel>
  );
}
