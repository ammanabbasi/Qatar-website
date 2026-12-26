import { buildWhatsAppUrl, type Audience, type WALocale } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./WhatsAppIcon";

type Props = {
  audience: Audience;
  locale: WALocale;
  label: string;
  /** Page-specific pre-fill (e.g. the PPF installation page); defaults to the audience message. */
  href?: string;
};

/** Persistent chat entry point — a circle on phones, a labelled pill from sm up. */
export function FloatingWhatsApp({ audience, locale, label, href: hrefOverride }: Props) {
  const href = hrefOverride ?? buildWhatsAppUrl({ audience, locale });
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={label}
      // Plausible goals are tagged by CLASS (plausible-event-name=…), not data attributes.
      // z-30 keeps it under the header's z-40 stacking context so the open
      // mobile sheet covers it. `floating-wa` (globals.css) owns the
      // transition and lifts the bubble above the product page's sticky
      // "Add to cart" bar on phones.
      className={`plausible-event-name=whatsapp_floating_click plausible-event-audience=${audience} floating-wa fixed bottom-5 end-5 z-30 inline-flex h-12 w-12 items-center justify-center gap-2.5 rounded-pill bg-(--color-brand) text-(--color-ink) shadow-[0_8px_24px_rgba(245,166,35,0.4)] hover:bg-(--color-brand-hover) sm:h-14 sm:w-auto sm:ps-4 sm:pe-5`}
    >
      <WhatsAppIcon className="h-6 w-6 shrink-0" />
      <span className="hidden text-footnote font-medium sm:inline">{label}</span>
    </a>
  );
}
