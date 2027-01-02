/**
 * Retail "installed PPF" offer, as surfaced outside the installation page
 * itself (header, home, catalogue, film pages), and what to say about a film
 * that is out of stock in Qatar.
 * Every figure comes from the live prices the page passes in (src/lib/catalogue)
 * and the film data in src/data/ppfInstall.ts, so a price change reaches all of
 * these placements at once.
 */
import { BOOKABLE_FILMS, FILMS, WORKMANSHIP_COVER_MONTHS, fromPrice, type FilmKey } from "@/data/ppfInstall";

/** Opens the quote builder on arrival; `film` preselects that film. */
export function installHref(film?: FilmKey): string {
  return film ? `/b2c/ppf-installation?film=${film}#quote` : "/b2c/ppf-installation#quote";
}

export function filmForSlug(slug: string) {
  return FILMS.find((f) => f.productSlug === slug);
}

/** Said wherever a VTEK film would be offered while OUT_OF_STOCK_BRANDS names it. */
export const OUT_IN_QATAR = {
  film: { en: "Temporarily out of stock in Qatar", ar: "غير متوفر مؤقتاً في قطر" },
  films: { en: "VTEK films are temporarily out of stock in Qatar.", ar: "أفلام VTEK غير متوفرة مؤقتاً في قطر." },
};

const brands = [...new Set(BOOKABLE_FILMS.map((f) => f.brand))];
/** The brands ABK can fit in Doha today, in words: "VORQN", or "VORQN and VTEK". */
export const FITTED_BRANDS = { en: brands.join(" and "), ar: brands.join(" و") };

export { WORKMANSHIP_COVER_MONTHS, fromPrice };
