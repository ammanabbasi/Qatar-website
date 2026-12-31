"use client";

import { useEffect, useState } from "react";
import { CallError } from "./api";
import { ForgotPassword } from "./settings/Password";
import { Button, Notice, TextField } from "./ui";

export function LoginForm({ to }: { to: string }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  async function signIn(e: React.FormEvent) {
    e.preventDefault();
    if (busy || wait > 0) return;
    setBusy(true);
    setError(null);
    try {
      const r = await fetch("/api/admin/session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "sign_in", username, password }) });
      const body = (await r.json().catch(() => null)) as { ok?: boolean; message?: string; waitSeconds?: number } | null;
      if (body?.ok) return window.location.replace(to);
      setWait(body?.waitSeconds ?? 0);
      throw new CallError(body?.message ?? "Could not sign in. Please refresh the page and try again.", "wrong");
    } catch (err) {
      setError(err instanceof CallError ? err.message : "No answer from the server. Check the internet and try again.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 px-6 py-10">
      <h1 className="text-3xl font-bold tracking-tight">ABK Admin</h1>
      <form onSubmit={signIn} className="flex flex-col gap-4">
        <TextField label="Username" value={username} onChange={setUsername} name="username" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus />
        <TextField label="Password" value={password} onChange={setPassword} name="password" type={show ? "text" : "password"} autoComplete="current-password" autoCapitalize="none" autoCorrect="off" spellCheck={false} required />
        <label className="flex min-h-11 items-center gap-3"><input type="checkbox" className="size-5 accent-ink" checked={show} onChange={(e) => setShow(e.target.checked)} />Show password</label>
        {error && <Notice tone="bad">{error}</Notice>}
        <Button type="submit" kind="main" size="lg" full disabled={busy || wait > 0}>{busy ? "Signing in…" : wait > 0 ? `Wait ${wait >= 120 ? `${Math.ceil(wait / 60)} minutes` : `${wait} seconds`}` : "Sign in"}</Button>
      </form>
      <ForgotPassword />
      <p className="text-sm text-soft">This device stays signed in until you sign out.</p>
    </main>
  );
}
