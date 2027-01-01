/**
 * PPF installation in the UAE, on /[locale]/b2c/ppf-installation/uae.
 *
 * Owner, 2027-01-01: VTEK film only and without PRO, fitted in Sharjah, for the
 * same figures as in Qatar with AED in place of QAR. There are no UAE prices of
 * their own: they come from the live Qatar list, so a change in the admin
 * changes both. VORQN and its launch offer stay in Qatar.
 */

import { presetPriceList, type FilmKey, type PpfPrices, type PresetPrice } from "./ppfInstall";
import type { LocalizedText } from "./products";

export const UAE_PPF_CITY: LocalizedText = { en: "Sharjah", ar: "الشارقة" };

export type UaeFilmKey = Extract<FilmKey, "pro-plus" | "matte" | "prism">;

/** The films on offer, in the order the page lists them. */
export const UAE_FILMS: Record<UaeFilmKey, {
  finish: LocalizedText;
  /** null: ABK has not set a UAE term, so it is confirmed with the price. */
  warrantyYears: number | null;
}> = {
  // The owner's term for the UAE. In Qatar ABK sells PRO PLUS with 12 years (FILMS in ppfInstall.ts).
  "pro-plus": { finish: { en: "Clear gloss", ar: "شفاف لامع" }, warrantyYears: 10 },
  matte: { finish: { en: "Satin", ar: "مطفي" }, warrantyYears: null },
  prism: { finish: { en: "Colour change", ar: "تغيير اللون" }, warrantyYears: null },
};
export const UAE_FILM_KEYS = Object.keys(UAE_FILMS) as UaeFilmKey[];

/** The film behind every "from" price, and the one chosen until the customer picks another. */
export const UAE_DEFAULT_FILM = "pro-plus" satisfies UaeFilmKey;
export const UAE_WARRANTY_YEARS = UAE_FILMS[UAE_DEFAULT_FILM].warrantyYears!;

/** The day the offer above last changed; the prices carry their own date. */
export const UAE_OFFER_UPDATED_AT = "2027-01-01";

/** The PRO PLUS package prices, for the price table and the search data. The figures are AED, whatever the field is called. */
export const uaePriceList = (prices: PpfPrices): PresetPrice[] =>
  presetPriceList(prices).filter((p) => p.film === UAE_DEFAULT_FILM);
