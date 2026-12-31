"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "./icons";

export type NavItem = { href: string; label: string; icon: IconName };

/** The first four sit under the thumb on a phone; the rest are one tap away under More. */
const ON_PHONE = 4;

export function Nav({ pages }: { pages: NavItem[] }) {
  const path = usePathname();
  const under = (href: string) => path === href || path.startsWith(`${href}/`);
  // Quotes are opened from Past sales.
  const here = (href: string) => (href === "/admin" ? path === "/admin" : under(href) || (href === "/admin/sales" && under("/admin/quotes")));
  const tabs = pages.slice(0, ON_PHONE);
  const rest = pages.slice(ON_PHONE);
  const inRest = path.startsWith("/admin/more") || rest.some((p) => here(p.href));
  return (
    <>
      <nav aria-label="Screens" className="no-print fixed inset-y-0 left-0 z-20 hidden w-56 flex-col gap-1 bg-till p-3 text-white lg:flex">
        <p className="px-3 pt-3 pb-5 text-lg font-bold">ABK Admin</p>
        {pages.map((p) => (
          <Link key={p.href} href={p.href} aria-current={here(p.href) ? "page" : undefined}
            className="flex h-12 items-center gap-3 rounded-key px-3 font-medium text-white/75 hover:bg-till-soft hover:text-white aria-[current]:bg-till-soft aria-[current]:text-white">
            <Icon name={p.icon} className={here(p.href) ? "text-gold" : ""} />
            {p.label}
          </Link>
        ))}
      </nav>
      <nav aria-label="Screens" className="no-print fixed inset-x-0 bottom-0 z-30 grid auto-cols-fr grid-flow-col bg-till pb-(--safe) text-white lg:hidden">
        {[...tabs, ...(rest.length > 0 ? [{ href: "/admin/more", label: "More", icon: "more" as const }] : [])].map((p) => {
          const on = p.href === "/admin/more" ? inRest : here(p.href);
          return (
            <Link key={p.href} href={p.href} aria-current={on ? "page" : undefined}
              className="flex h-(--tabs) flex-col items-center justify-center gap-0.5 text-xs font-medium text-white/70 focus-visible:-outline-offset-4 aria-[current]:text-white">
              <Icon name={p.icon} className={on ? "text-gold" : ""} />
              {p.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
