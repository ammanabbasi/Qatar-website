"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { LocaleSwitch } from "./LocaleSwitch";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, BagIcon, MenuIcon, CloseIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { HEADER_CART_BUTTON_ID, useCartUi } from "@/components/cart/CartProvider";
import { buildPpfEnquiryWhatsAppUrl, buildUaePpfWhatsAppUrl, buildWhatsAppUrl, type Audience, type WALocale } from "@/lib/whatsapp";
import { UAE_PPF_PATH } from "@/lib/constants";
import { useCart } from "@/lib/cart";
import { findProduct, formatNumber } from "@/lib/pricing";
import { LaunchTag } from "@/components/ppf/LaunchTag";
import { TodaysPrice, WhileOffer } from "@/components/ppf/launchOffer";
import { isLaunchPrice } from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";

/** The one standout retail item: professionally installed PPF. */
const PPF_HREF = "/b2c/ppf-installation";

export function Header({
  audience,
  tone = "light",
  ppfFrom,
}: {
  audience: Audience;
  /** Installed PPF "from" price of the live list, for the menu; null when unlisted. */
  ppfFrom: { priceQar: number; regularQar: number } | null;
  /** "dark" pairs the glass bar with the dark homepage hero. */
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  const t = useTranslations("Nav");
  const c = useTranslations("Cta");
  const locale = useLocale() as WALocale;
  const pathname = usePathname();
  const uae = pathname === UAE_PPF_PATH;
  // The sheet is "open for" a pathname, so any navigation (including one
  // started from inside the sheet) closes it without needing an effect.
  const [openFor, setOpenFor] = useState<string | null>(null);
  const page = `${locale}:${pathname}`;
  const open = openFor === page;
  const setOpen = (next: boolean) => setOpenFor(next ? page : null);
  const menuButton = useRef<HTMLButtonElement>(null);
  // The sheet starts where the header bar ends. That is lower than the bar's own
  // height while the offer strip is still above it, at the top of retail pages.
  const bar = useRef<HTMLDivElement>(null);
  const [sheetTop, setSheetTop] = useState(48);
  const placeSheet = () => setSheetTop(Math.round(bar.current?.getBoundingClientRect().bottom ?? 48));
  const { lines: cartLines, hydrated } = useCart(audience);
  const { openDrawer, drawerOpen, catalogue } = useCartUi();
  // Only lines whose product still exists count (the provider prunes the rest).
  const count = cartLines.reduce(
    (sum, l) => sum + (findProduct(catalogue, l.slug) ? l.qty : 0),
    0,
  );
  const tp = useTranslations("PpfPromo");
  const tc = useTranslations("Cart");
  const tt = useTranslations("Tray");
  const isRetail = audience === "b2c";
  // Retail says "Cart"; wholesale keeps its quote-tray wording.
  const cartLabel = isRetail ? tc("open", { count }) : tt("open", { count });
  const badge = count > 99 ? "99+" : formatNumber(count, locale);

  const homeHref = "/";

  const home = isRetail && pathname === homeHref;
  const primaryLinks = [
    { href: "/", label: t("home") },
    { href: "/b2c/products", label: t("products") },
    { href: uae ? UAE_PPF_PATH : PPF_HREF, label: t("ppfInstall") },
    ...(home ? [
      { href: "/b2c/products?pack=trade", label: t("wholesale") },
      { href: "/#showroom", label: t("visitUs") },
    ] : []),
  ];
  const links = [
    ...primaryLinks,
    { href: "/b2c/blog", label: t("blog") },
    { href: "/b2b/become-a-dealer", label: t("becomeDealer") },
    { href: "/about", label: t("about") },
    { href: "/contact", label: t("contact") },
  ];

  // On the storefront the company links remain in the menu and footer.
  const desktopLinks = home ? primaryLinks : links;

  // The menu covers the page below the header. Keep the covered links
  // out of keyboard navigation and release the lock on landscape rotation.
  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia("(min-width: 48rem)");
    const onWide = () => { if (wide.matches) setOpenFor(null); };
    const onResize = () => placeSheet();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpenFor(null);
      menuButton.current?.focus({ preventScroll: true });
    };
    const covered = document.querySelectorAll<HTMLElement>("main:not([inert]), footer:not([inert])");
    covered.forEach((element) => { element.inert = true; });
    wide.addEventListener("change", onWide);
    window.addEventListener("resize", onResize);
    window.addEventListener("keydown", onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      covered.forEach((element) => { element.inert = false; });
      wide.removeEventListener("change", onWide);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const installation = pathname === PPF_HREF || uae;
  const waHref = uae ? buildUaePpfWhatsAppUrl(locale)
    : installation ? buildPpfEnquiryWhatsAppUrl(locale) : buildWhatsAppUrl({ audience, locale });

  return (
    <header className="sticky top-0 z-40">
      {/* The blur lives on this inner bar, not on <header>: backdrop-filter
          turns an element into the containing block for fixed descendants,
          which would trap the mobile sheet inside the 48px bar. */}
      <div
        ref={bar}
        className={
          installation || home
            ? "border-b border-white/10 bg-[#101113]"
            : dark
            ? "nav-glass-dark border-b border-white/10"
            : "nav-glass border-b border-black/8"
        }
      >
      <Container className="flex h-12 items-center justify-between gap-4">
        <Link
          href={homeHref}
          onClick={() => setOpen(false)}
          className="relative flex shrink-0 items-center gap-2.5 before:absolute before:-inset-2 before:content-['']"
          aria-label={t("home")}
        >
          {dark ? (
            // Transparent wordmark (white letters + gold swoosh keyed out of
            // the studio logo) — the baked-background tile would show as a
            // grey box on the dark glass, and its own "ABK" letters would
            // duplicate the text label.
            <Image
              src="/logo-dark.webp"
              alt={uae ? "ABK Trading & Service" : "ABK Trading & Service — Car Care & PPF Qatar"}
              width={42}
              height={28}
              loading="eager"
              className="h-7 w-auto"
            />
          ) : (
            <>
              <Image
                src="/logo-mark.webp"
                alt="ABK Trading & Service"
                width={28}
                height={28}
                loading="eager"
                className="rounded-[7px]"
              />
              <span className="text-[15px] font-semibold tracking-[-0.01em] text-(--color-text)">
                ABK
              </span>
            </>
          )}
        </Link>

        {/* Desktop nav */}
        <nav aria-label={t("menu")} className="hidden md:flex md:items-center md:gap-3 lg:gap-7">
          {desktopLinks.map((link) => {
            const active =
              pathname === link.href ||
              (link.href !== homeHref && pathname.startsWith(link.href));
            if (link.href === PPF_HREF && !active && !home) {
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`group/ppf inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-pill border px-2.5 text-caption font-semibold transition-colors duration-200 ease-soft rtl:text-[13px] lg:ps-3 lg:pe-1.5 ${
                    dark
                        ? "border-(--color-brand)/55 bg-(--color-brand)/12 text-(--color-brand) hover:bg-(--color-brand)/22"
                        : "border-(--color-ink) bg-(--color-ink) text-white hover:bg-black"
                  }`}
                >
                  <span>{link.label}</span>
                  <span className="hidden rounded-pill bg-(--color-brand) px-1.5 py-px text-[10px] font-bold uppercase leading-[1.5] tracking-[0.08em] text-black lg:inline">
                    {tp("newTag")}
                  </span>
                </Link>
              );
            }
            return (
              <Link
                key={link.href}
                href={link.href}
                rel={link.href.includes("?pack=trade") ? "nofollow" : undefined}
                aria-current={active ? "page" : undefined}
                className={`whitespace-nowrap text-caption transition-colors duration-200 ease-soft rtl:text-[13px] ${
                  active && (installation || home)
                    ? "font-semibold text-(--color-brand)"
                    : active
                    ? `font-medium ${dark ? "text-white" : "text-(--color-text)"}`
                    : dark
                      ? "text-white/90 hover:text-white"
                      : "text-(--color-text)/80 hover:text-(--color-text)"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-0 md:gap-2 max-md:[&>button]:min-h-11 max-md:[&>button]:min-w-11">
          <LocaleSwitch current={locale} tone={tone} />
          {/* Always visible — shoppers look top-right for the cart. The badge
              waits for hydration so the server HTML never shows a stale 0. */}
          <button
            type="button"
            id={HEADER_CART_BUTTON_ID}
            onClick={() => {
              setOpen(false);
              openDrawer();
            }}
            aria-label={cartLabel}
            aria-haspopup="dialog"
            aria-expanded={drawerOpen}
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 ease-soft ${
              dark
                ? "text-white hover:bg-white/12 active:bg-white/20"
                : "text-(--color-text) hover:bg-(--color-fill) active:bg-(--color-fill-hover)"
            }`}
          >
            <BagIcon className="h-[19px] w-[19px]" />
            {hydrated && count > 0 ? (
              <span
                aria-hidden
                className="absolute start-[calc(50%+1px)] bottom-[calc(50%-1px)] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-(--color-brand) px-1 text-caption font-bold leading-none text-(--color-ink) tabular-nums"
              >
                {badge}
              </span>
            ) : null}
          </button>
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={c("whatsAppUs")}
            className={`plausible-event-name=whatsapp_click plausible-event-audience=${audience} hidden h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 ease-soft md:inline-flex ${
              dark
                ? "text-white hover:bg-white/10"
                : "text-(--color-text) hover:bg-(--color-fill)"
            }`}
          >
            <WhatsAppIcon className="h-[18px] w-[18px]" />
          </a>
          <button
            type="button"
            aria-label={open ? t("close") : t("menu")}
            aria-expanded={open}
            ref={menuButton}
            aria-controls="mobile-menu"
            onClick={() => {
              placeSheet();
              setOpen(!open);
            }}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200 ease-soft md:hidden ${
              dark
                ? "text-white hover:bg-white/10"
                : "text-(--color-text) hover:bg-(--color-fill)"
            }`}
          >
            {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </Container>
      </div>

      {/* Mobile sheet */}
      {open && (
        <div
          id="mobile-menu"
          style={{ top: sheetTop }}
          className={`fixed inset-x-0 bottom-0 overflow-y-auto overscroll-contain md:hidden ${
            dark ? "bg-(--color-hero-dark)" : "bg-white"
          }`}
        >
          <Container className="flex flex-col gap-3 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {isRetail && !home && !uae && (
              <Link
                href={PPF_HREF}
                onClick={() => setOpen(false)}
                className="group/ppf relative isolate flex min-h-[72px] items-center justify-between gap-3 overflow-hidden rounded-2xl bg-(--color-tile-dark) p-4 text-white ring-1 ring-inset ring-(--color-brand)/45"
              >
                <span aria-hidden className="ppf-blueprint absolute inset-0 -z-10" />
                <span className="min-w-0">
                  <span className="flex items-center gap-2 text-caption font-bold uppercase tracking-[0.14em] text-(--color-brand)">
                    <span className="rounded-pill bg-(--color-brand) px-1.5 py-px text-caption leading-[1.5] tracking-[0.08em] text-black">
                      {tp("newTag")}
                    </span>
                    {tp("menuEyebrow")}
                  </span>
                  <span className="mt-1 block text-title-sm font-bold">{t("ppfInstall")}</span>
                  {ppfFrom !== null && (
                    <span className="mt-0.5 block text-footnote text-white/65">
                      {tp("menuSub")} <TodaysPrice price={ppfFrom} locale={locale} />.
                    </span>
                  )}
                  {ppfFrom !== null && isLaunchPrice(ppfFrom) && (
                    <WhileOffer on>
                      <span className="mt-2 flex items-center gap-2 text-footnote font-semibold"><LaunchTag locale={locale} /> {OFFER_TEXT[locale].name}</span>
                    </WhileOffer>
                  )}
                </span>
                <ArrowRightIcon className="h-5 w-5 shrink-0 text-(--color-brand) transition-transform duration-200 ease-soft group-hover/ppf:translate-x-0.5 rtl:rotate-180 rtl:group-hover/ppf:-translate-x-0.5" />
              </Link>
            )}

            {hydrated && count > 0 && (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openDrawer();
                }}
                className={`flex w-full items-center justify-between rounded-xl border p-3 text-start font-semibold transition-all ${
                  dark
                    ? "border-(--color-brand)/40 bg-(--color-brand)/10 text-white"
                    : "border-(--color-brand)/40 bg-(--color-brand)/10 text-(--color-text)"
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-(--color-brand) text-(--color-ink)">
                    <BagIcon className="h-4 w-4" />
                  </span>
                  <span className="text-footnote font-bold">
                    {isRetail ? tc("viewCart") : tt("title")}
                  </span>
                </div>
                <span className="rounded-full bg-(--color-brand) px-2 py-0.5 text-caption font-bold text-(--color-ink)">
                  {isRetail ? tc("items", { count }) : tt("units", { count })}
                </span>
              </button>
            )}

            <nav aria-label={t("menu")} className="flex flex-col">
              {links.filter((link) => home || link.href !== PPF_HREF).map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  rel={link.href.includes("?pack=trade") ? "nofollow" : undefined}
                  onClick={() => setOpen(false)}
                  className={`py-3 text-title-sm font-semibold last:border-b-0 ${
                    dark
                      ? "border-b border-white/10 text-white"
                      : "border-b border-(--color-border-soft) text-(--color-text)"
                  }`}
                >
                  {link.label}
                </Link>
              ))}
            </nav>

            <div className="pt-2">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className={`plausible-event-name=whatsapp_click plausible-event-audience=${audience} inline-flex h-11 w-full items-center justify-center gap-2 whitespace-nowrap rounded-pill bg-(--color-brand) px-[22px] text-body font-bold text-black transition-colors hover:bg-(--color-brand-hover)`}
              >
                <WhatsAppIcon className="h-5 w-5" />
                {c("whatsAppUs")}
              </a>
            </div>
          </Container>
        </div>
      )}
    </header>
  );
}
