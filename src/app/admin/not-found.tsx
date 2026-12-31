/** What a stranger sees at any admin address, and a signed-in owner at a wrong one. Says nothing about an admin. */

import type { Metadata } from "next";

export const metadata: Metadata = { title: { absolute: "Page not found" } };

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col items-start justify-center gap-4 px-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-soft">There is nothing at this address.</p>
      {/* A plain link: the website has its own page frame. */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a href="/" className="font-medium underline underline-offset-4">Go to the ABK website</a>
    </main>
  );
}
