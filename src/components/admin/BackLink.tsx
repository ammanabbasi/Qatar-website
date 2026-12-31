"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "./icons";

/** The lists and overviews a detail page is opened from. Going back to one keeps its search, filter and place. */
const LISTS = /^\/admin(\/(more|stock|orders|orders\/waiting|customers|warranties|money|money\/expenses|money\/suppliers|sales|quotes))?$/;

/**
 * The arrow goes back to the list the page was opened from. From anywhere else
 * (a form, a shared address, a browser that cannot say) it goes to `href`.
 */
export function BackLink({ href }: { href: string }) {
  const router = useRouter();
  return (
    <Link href={href} aria-label="Back" className="-ml-2 grid size-11 shrink-0 place-items-center rounded-full hover:bg-sunk"
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        const nav = (window as { navigation?: { currentEntry: { index: number } | null; entries: () => { url: string | null }[] } }).navigation;
        const before = nav?.currentEntry ? nav.entries()[nav.currentEntry.index - 1]?.url : null;
        if (!before) return;
        const from = new URL(before);
        // The same page with another month or filter is not where you came from.
        if (from.origin !== window.location.origin || from.pathname === window.location.pathname || !LISTS.test(from.pathname)) return;
        e.preventDefault();
        router.back();
      }}>
      <Icon name="back" />
    </Link>
  );
}
