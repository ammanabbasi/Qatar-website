/**
 * Retail "installed PPF" offer, as surfaced outside the installation page
 * itself (header, home, catalogue, film pages), and the launch offer in words.
 * Every figure comes from the live prices the page passes in (src/lib/catalogue)
 * and the film data in src/data/ppfInstall.ts, so a price change reaches all of
 * these placements at once.
 */
import { FILMS, LAUNCH_OFFER, WORKMANSHIP_COVER_MONTHS, fromPrice, type FilmKey } from "@/data/ppfInstall";
import { formatPercent } from "./pricing";

/** Opens the quote builder on arrival; `film` preselects that film. */
export function installHref(film?: FilmKey): string {
  return film ? `/b2c/ppf-installation?film=${film}#quote` : "/b2c/ppf-installation#quote";
}

export function filmForSlug(slug: string) {
  return FILMS.find((f) => f.productSlug === slug);
}

const { percent, lastDayText } = LAUNCH_OFFER;

/**
 * The launch offer, worded the same everywhere. VORQN has never been sold at
 * the regular price, so that figure is never crossed out or called "was".
 */
export const OFFER_TEXT = {
  en: {
    name: "VORQN launch offer",
    off: `${formatPercent(percent, "en")} off`,
    save: (amount: string) => `Save ${amount}`,
    launch: "Launch price",
    regular: (price: string) => `Regular price ${price}`,
    until: `Book by ${lastDayText.en}`,
    full: (regular: string) => `Launch price when you book by ${lastDayText.en}. Regular price ${regular}.`,
    then: (regular: string) => `launch price until ${lastDayText.en}, then ${regular}`,
  },
  ar: {
    name: "عرض إطلاق VORQN",
    off: `خصم ${formatPercent(percent, "ar")}`,
    save: (amount: string) => `وفّر ${amount}`,
    launch: "سعر الإطلاق",
    regular: (price: string) => `السعر المعتاد ${price}`,
    until: `احجز حتى ${lastDayText.ar}`,
    full: (regular: string) => `سعر الإطلاق عند الحجز حتى ${lastDayText.ar}. السعر المعتاد ${regular}.`,
    then: (regular: string) => `سعر الإطلاق حتى ${lastDayText.ar}، ثم ${regular}`,
  },
};

export { WORKMANSHIP_COVER_MONTHS, fromPrice };
