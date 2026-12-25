"use client";

import { useId, useState, type ReactNode } from "react";
import { ChevronIcon } from "@/components/ui/Icons";

/** One column on wide screens. On phones, a heading that opens the same links (always in the page, so still crawlable). */
export function FooterGroup({ title, headingClass, children }: { title: string; headingClass: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div className="max-md:border-b max-md:border-white/15 md:flex md:min-w-0 md:flex-col md:gap-3">
      <h2 className={`max-md:hidden ${headingClass}`}>{title}</h2>
      <h2 className="md:hidden">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 text-start text-body font-medium"
        >
          {title}
          <ChevronIcon className={`size-4 text-(--color-brand) motion-safe:transition-transform ${open ? "-rotate-90" : "rotate-90"}`} />
        </button>
      </h2>
      <div
        id={id}
        className={`md:contents max-md:grid-cols-2 max-md:gap-x-4 max-md:pb-4 max-md:[&_a]:flex max-md:[&_a]:min-h-11 max-md:[&_a]:items-center max-md:[&_a]:text-footnote ${open ? "max-md:grid" : "max-md:hidden"}`}
      >
        {children}
      </div>
    </div>
  );
}
