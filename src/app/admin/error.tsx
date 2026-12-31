"use client";

import { Button } from "@/components/admin/ui";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">This page could not load</h1>
      <p className="text-soft">Check the internet, then try again. Everything already saved is safe, and the website keeps working.</p>
      <Button kind="main" onClick={reset}>Try again</Button>
    </main>
  );
}
