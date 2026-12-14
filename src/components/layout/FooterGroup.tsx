"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { ChevronIcon } from "@/components/ui/Icons";

const desktop = "(min-width: 768px)";
function subscribe(notify: () => void) {
  const media = window.matchMedia(desktop);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
}

/** A compact footer on phones with the same crawlable links as the desktop columns. */
export function FooterGroup({ title, children }: { title: string; children: ReactNode }) {
  const wide = useSyncExternalStore(subscribe, () => window.matchMedia(desktop).matches, () => false);
  if (wide) return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="text-footnote font-semibold text-(--color-brand)">{title}</h2>
      {children}
    </div>
  );

  return (
    <details className="group border-b border-white/15">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 text-body font-medium [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronIcon className="size-4 rotate-90 text-(--color-brand) group-open:-rotate-90 motion-safe:transition-transform" />
      </summary>
      <div className="grid grid-cols-2 gap-x-4 pb-4 [&_a]:flex [&_a]:min-h-11 [&_a]:items-center [&_a]:text-footnote">{children}</div>
    </details>
  );
}
