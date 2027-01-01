/**
 * Installed PPF packages, VORQN and VTEK — the retail "installed by a partner
 * centre" offer on /[locale]/b2c/ppf-installation.
 *
 * ABK sells the job and stands behind it; a partner centre in Doha approved
 * for the film does the fitting. Partner centres are deliberately not named
 * anywhere on the site (owner decision 2026-10-02).
 *
 * Pure data + pure functions. The prices themselves are not here: every price
 * function takes today's prices (PpfPrices, from the live catalogue) as its
 * first argument. The configurator (client) receives them from the page, and
 * the booking route (server) recomputes from its own copy and its own clock,
 * so neither a tampered request nor a page left open can change the price.
 *
 * Selling prices only. This repo is public — costs, installer fees and
 * margins must never be added here.
 */

import type { PpfPriceRow } from "./ppfPriceSeed";
import type { LocalizedText } from "./products";

export type BodyType = "sedan" | "suv" | "large-suv";
export type VehicleBodySelection = BodyType | "custom";
export type CoverageKey = "front-end" | "full-front" | "full-body" | "custom";
export type FilmKey = "armor" | "armor-x" | "pro" | "pro-plus" | "matte" | "prism";
export type FilmBrand = "VORQN" | "VTEK";
export type PartKey =
  | "front-bumper"
  | "bonnet"
  | "front-fenders"
  | "headlights"
  | "mirrors"
  | "front-doors"
  | "rear-doors"
  | "rockers"
  | "roof"
  | "rear-quarters"
  | "boot"
  | "rear-bumper";

export const BODY_TYPES: Array<{ key: BodyType; name: LocalizedText; examples: LocalizedText }> = [
  {
    key: "sedan",
    name: { en: "Sedan / Coupe", ar: "سيدان / كوبيه" },
    examples: { en: "e.g. Camry, Accord, Altima, Elantra", ar: "مثل كامري، أكورد، ألتيما، إلنترا" },
  },
  {
    key: "suv",
    name: { en: "Mid SUV / Crossover", ar: "SUV متوسطة / كروس أوفر" },
    examples: { en: "e.g. RAV4, Jetour T2, Cayenne, X5, Tucson", ar: "مثل راف فور، جيتور T2، كايين، X5، توسان" },
  },
  {
    // Owner, 2026-12-24: sports cars take as much labour as a large SUV, so
    // they share its price instead of getting a class of their own.
    key: "large-suv",
    name: { en: "Large SUV / Sports car", ar: "SUV كبيرة / سيارة رياضية" },
    examples: { en: "e.g. Land Cruiser, Patrol, Defender, 911, Corvette", ar: "مثل لاند كروزر، باترول، ديفندر، 911، كورفيت" },
  },
];

/** A single-part job still carries a booking, film delivery and a centre slot. */
export const CUSTOM_MINIMUM_QAR = 500;

export const COVERAGES: Array<{
  key: CoverageKey;
  name: LocalizedText;
  desc: LocalizedText;
}> = [
  {
    key: "front-end",
    name: { en: "Partial Front", ar: "الواجهة الجزئية" },
    desc: {
      en: "Front bumper, the leading edge of the bonnet and fenders, mirrors and headlights — where stone chips hit first.",
      ar: "الصدام الأمامي، الجزء الأمامي من الكبوت والرفارف، المرايا والمصابيح — حيث تصيب الحصى أولاً.",
    },
  },
  {
    key: "full-front",
    name: { en: "Full Front", ar: "الواجهة الكاملة" },
    desc: {
      en: "The whole bonnet, front bumper, both front fenders, mirrors and headlights — no visible film line on the bonnet.",
      ar: "الكبوت بالكامل، الصدام الأمامي، الرفرفان الأماميان، المرايا والمصابيح — دون خط ظاهر للفيلم على الكبوت.",
    },
  },
  {
    key: "full-body",
    name: { en: "Full Body", ar: "الهيكل بالكامل" },
    desc: {
      en: "Every painted panel, wrapped edge to edge — the complete shield against sand, chips and swirl marks.",
      ar: "جميع الألواح المطلية من الحافة إلى الحافة — حماية كاملة من الرمل والحصى وخدوش الغسيل.",
    },
  },
  {
    key: "custom",
    name: { en: "Choose parts", ar: "اختر القطع" },
    desc: {
      en: "Pick exactly the panels you want on the car diagram. Live estimate, confirmed on WhatsApp.",
      ar: "اختر القطع التي تريدها على مخطط السيارة. سعر تقديري فوري يُؤكَّد عبر واتساب.",
    },
  },
];

/**
 * Each part's share of the full-body price. The full-front parts add up to
 * exactly 0.40, so choosing them one by one costs about the same as the preset;
 * the whole list slightly exceeds 1 and is capped at the full-body price.
 */
export const PARTS: Array<{ key: PartKey; name: LocalizedText; share: number }> = [
  { key: "front-bumper", name: { en: "Front bumper", ar: "الصدام الأمامي" }, share: 0.13 },
  { key: "bonnet", name: { en: "Bonnet (full)", ar: "الكبوت (كامل)" }, share: 0.13 },
  { key: "front-fenders", name: { en: "Front fenders", ar: "الرفارف الأمامية" }, share: 0.08 },
  { key: "headlights", name: { en: "Headlights", ar: "المصابيح الأمامية" }, share: 0.03 },
  { key: "mirrors", name: { en: "Side mirrors", ar: "المرايا الجانبية" }, share: 0.03 },
  { key: "front-doors", name: { en: "Front doors", ar: "الأبواب الأمامية" }, share: 0.1 },
  { key: "rear-doors", name: { en: "Rear doors", ar: "الأبواب الخلفية" }, share: 0.1 },
  { key: "rockers", name: { en: "Side skirts / rockers", ar: "العتبات الجانبية" }, share: 0.04 },
  { key: "roof", name: { en: "Roof & pillars", ar: "السقف والأعمدة" }, share: 0.1 },
  { key: "rear-quarters", name: { en: "Rear quarter panels", ar: "الرفارف الخلفية" }, share: 0.1 },
  { key: "boot", name: { en: "Boot / tailgate", ar: "الشنطة / الباب الخلفي" }, share: 0.07 },
  { key: "rear-bumper", name: { en: "Rear bumper", ar: "الصدام الخلفي" }, share: 0.1 },
];

export const PART_KEYS = PARTS.map((p) => p.key);

/** Parts each preset covers — drives the diagram highlight. */
export const PRESET_PARTS: Record<Exclude<CoverageKey, "custom">, PartKey[]> = {
  "front-end": ["front-bumper", "headlights", "mirrors"],
  "full-front": ["front-bumper", "bonnet", "front-fenders", "headlights", "mirrors"],
  "full-body": PART_KEYS,
};

export type Film = {
  key: FilmKey;
  brand: FilmBrand;
  productSlug: string;
  /** Without its brand. Use filmName() wherever the brand is not already clear. */
  name: LocalizedText;
  warrantyYears: number;
  /** Price of hand-picked panels over PRO; null = the job is quoted per car (PRISM colour change). */
  uplift: number | null;
  /** The VTEK film whose regular prices it shares, package by package and panel by panel. */
  pricedAs?: "pro" | "pro-plus";
};

/**
 * Films offered for installation, in the order every list shows them: VORQN
 * first (owner, 2026-12-31), VTEK as the alternative. ARMOR costs the same as
 * PRO and ARMOR X the same as PRO PLUS, before the launch offer below.
 *
 * VORQN terms and descriptions are the ones on vorqnlabs.com. PRO's term
 * follows the VTEK e-warranty chart. ABK confirmed PRO PLUS, MATTE and PRISM
 * separately for the Qatar range (see PPF-CLAIMS-EVIDENCE.md).
 */
export const FILMS: Film[] = [
  {
    key: "armor",
    brand: "VORQN",
    productSlug: "vorqn-armor-ppf",
    name: { en: "ARMOR", ar: "ARMOR" },
    warrantyYears: 8,
    uplift: 0,
    pricedAs: "pro",
  },
  {
    key: "armor-x",
    brand: "VORQN",
    productSlug: "vorqn-armor-x-ppf",
    name: { en: "ARMOR X", ar: "ARMOR X" },
    warrantyYears: 10,
    uplift: 0.18,
    pricedAs: "pro-plus",
  },
  {
    key: "pro",
    brand: "VTEK",
    productSlug: "vtek-ppf-weather-armor-pro",
    name: { en: "Weather Armor PRO", ar: "Weather Armor PRO" },
    warrantyYears: 10,
    uplift: 0,
  },
  {
    key: "pro-plus",
    brand: "VTEK",
    productSlug: "vtek-ppf-weather-armor-pro-plus",
    name: { en: "Weather Armor PRO PLUS", ar: "Weather Armor PRO PLUS" },
    // ABK confirmed the term on the PRO PLUS packaging on 2026-12-14.
    // The public VTEK chart lists PRO but has no separate PRO PLUS row.
    warrantyYears: 12,
    uplift: 0.18,
  },
  {
    key: "matte",
    brand: "VTEK",
    productSlug: "vtek-ppf-weather-armor-matte",
    name: { en: "Weather Armor MATTE", ar: "Weather Armor MATTE" },
    // 8 years on ABK's instruction of 2026-12-25; VTEK's public chart says 5.
    warrantyYears: 8,
    uplift: 0.18,
  },
  {
    key: "prism",
    brand: "VTEK",
    productSlug: "vtek-ppf-weather-armor-prism",
    name: { en: "Weather Armor PRISM (colour)", ar: "Weather Armor PRISM (ملوّن)" },
    // As MATTE: ABK's term, not the one on VTEK's public chart.
    warrantyYears: 8,
    uplift: null,
  },
];

/** The film chosen for a customer who hasn't picked one. */
export const DEFAULT_FILM: FilmKey = "armor";

/** "ultimate" is a retired choice that old links and saved pages still send: it was priced as PRO PLUS. */
export const filmOf = (key: string): Film | undefined => FILMS.find((f) => f.key === (key === "ultimate" ? "pro-plus" : key));

/** The film with its brand: "VORQN ARMOR", "VTEK Weather Armor PRO". */
export function filmName(key: string): LocalizedText {
  const film = filmOf(key);
  return film ? { en: `${film.brand} ${film.name.en}`, ar: `${film.brand} ${film.name.ar}` } : { en: key, ar: key };
}

/** "ARMOR", "PRO PLUS", "PRISM": where the brand is already on show. */
export const shortFilmName = (film: Film) => film.name.en.replace("Weather Armor ", "").replace(" (colour)", "");

/**
 * Launch offer on both VORQN films (owner, 2026-12-31): 20% off with fitting
 * included, through the last day in Doha. It ends by itself. Everything that
 * shows or charges an installed price asks launchOfferOn(), so changing these
 * lines changes it everywhere. VTEK films are never part of it.
 */
export const LAUNCH_OFFER = {
  percent: 20,
  lastDay: "2027-02-28",
  lastDayText: { en: "28 February 2027", ar: "٢٨ فبراير ٢٠٢٧" } as LocalizedText,
  /** For the terms and search descriptions, which write Western digits in Arabic too. */
  lastDayPlain: { en: "28 February 2027", ar: "28 فبراير 2027" } as LocalizedText,
};
/** The first moment without it: midnight after the last day. Doha is UTC+3 all year. */
export const LAUNCH_OFFER_ENDS_AT = Date.parse(`${LAUNCH_OFFER.lastDay}T00:00:00+03:00`) + 24 * 60 * 60 * 1000;

/** The day the regular prices came back, for "Prices updated" and the search data. */
export const LAUNCH_OFFER_ENDED_ON = new Date(Date.parse(LAUNCH_OFFER.lastDay) + 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

export function launchOfferOn(now: number = Date.now()): boolean {
  return now < LAUNCH_OFFER_ENDS_AT;
}

/** Today's installed prices: the list from the admin (VTEK's own rows), and whether the launch offer is on. */
export type PpfPrices = { rows: readonly PpfPriceRow[]; launchOffer: boolean };

/** Rounded down to whole riyals, in the customer's favour (4,500 → 3,600). */
const launchPriceQar = (regularQar: number) => Math.floor((regularQar * (100 - LAUNCH_OFFER.percent)) / 100);

/** ABK's own cover on the fitting (lifting, bubbles, edges) — separate from the film warranty. */
export const WORKMANSHIP_COVER_MONTHS = 12;

/**
 * VTEK's flagship gloss film. Not in the quote builder: ABK supplies it by
 * special roll order only. Term per the VTEK e-warranty chart.
 */
export const ULTIMATE_WARRANTY_YEARS = 15;

export type PpfSelection = {
  body: VehicleBodySelection;
  coverage: CoverageKey;
  parts: PartKey[];
  film: FilmKey;
};

export type PpfQuote = {
  /** What the customer pays. null when the job is priced individually (PRISM, custom vehicle offer, or no parts chosen) or has no listed price. */
  priceQar: number | null;
  /** The price without the launch offer; the same as priceQar when no offer applies. */
  regularQar: number | null;
  /** Custom-parts totals are estimates; presets are fixed prices. */
  isEstimate: boolean;
};

/** Owner, 2027-01-01: PPF prices are whole hundreds. */
const nearest100 = (n: number) => Math.round(n / 100) * 100;

export function isBodyType(v: unknown): v is BodyType {
  return BODY_TYPES.some((b) => b.key === v);
}
export function isVehicleBodySelection(v: unknown): v is VehicleBodySelection {
  return isBodyType(v) || v === "custom";
}
export function isCoverage(v: unknown): v is CoverageKey {
  return COVERAGES.some((c) => c.key === v);
}
export function isFilm(v: unknown): v is FilmKey {
  return typeof v === "string" && filmOf(v) !== undefined;
}
export function isPart(v: unknown): v is PartKey {
  return PARTS.some((p) => p.key === v);
}

/** One fixed price from the list; null when the list has no such row. */
function listPriceQar(
  rows: readonly PpfPriceRow[],
  film: PpfPriceRow["film"],
  coverage: PpfPriceRow["coverage"],
  body: BodyType,
): number | null {
  return rows.find((r) => r.film === film && r.coverage === coverage && r.body === body)?.priceQar ?? null;
}

/** Estimate for hand-picked panels in PRO, before any film upgrade. */
function proPartsPrice(rows: readonly PpfPriceRow[], body: BodyType, parts: PartKey[]): number | null {
  if (parts.length === 0) return null;
  const fullBody = listPriceQar(rows, "pro", "full-body", body);
  if (fullBody === null) return null;
  const share = PARTS.filter((p) => parts.includes(p.key)).reduce((s, p) => s + p.share, 0);
  return Math.min(fullBody, Math.max(CUSTOM_MINIMUM_QAR, nearest100(fullBody * share)));
}

/**
 * Owner, 2026-11-20: a fixed-price package paid online when booking gets 5%
 * off. Rounded down to whole riyals, in the customer's favour (4,500 → 4,275).
 */
export const PPF_ONLINE_DISCOUNT_PERCENT = 5;

export function ppfOnlinePriceQar(priceQar: number): number {
  return Math.floor((priceQar * (100 - PPF_ONLINE_DISCOUNT_PERCENT)) / 100);
}

/** The price before the launch offer. */
function regularPrice({ rows }: PpfPrices, film: Film, { body, coverage, parts }: PpfSelection): number | null {
  if (body === "custom") return null;
  // VORQN follows the VTEK film it is priced as, so the two can never drift apart.
  const { key, uplift } = film.pricedAs ? filmOf(film.pricedAs)! : film;
  if (uplift === null) return null;
  // Packages are priced film by film in the list (PRISM has left by now).
  if (coverage !== "custom") return listPriceQar(rows, key as PpfPriceRow["film"], coverage, body);
  const base = proPartsPrice(rows, body, parts);
  return base === null || uplift === 0 ? base : nearest100(base * (1 + uplift));
}

export function quotePpf(prices: PpfPrices, sel: PpfSelection): PpfQuote {
  const film = filmOf(sel.film);
  const isEstimate = sel.body === "custom" || sel.coverage === "custom";
  const regularQar = film ? regularPrice(prices, film, sel) : null;
  const onOffer = regularQar !== null && prices.launchOffer && film!.brand === "VORQN";
  return { priceQar: onOffer ? launchPriceQar(regularQar) : regularQar, regularQar, isEstimate };
}

/**
 * Guide price range (Sedan -> Large SUV) when the customer chooses the
 * "Not sure / Custom offer by Make & Model" path (`body === "custom"`).
 */
export function quotePpfRange(
  prices: PpfPrices,
  sel: {
    coverage: CoverageKey;
    parts: PartKey[];
    film: FilmKey;
  },
): { minQar: number; maxQar: number; regularMinQar: number; regularMaxQar: number } | null {
  const low = quotePpf(prices, { ...sel, body: "sedan" });
  const high = quotePpf(prices, { ...sel, body: "large-suv" });
  if (low.priceQar === null || high.priceQar === null) return null;
  return { minQar: low.priceQar, maxQar: high.priceQar, regularMinQar: low.regularQar!, regularMaxQar: high.regularQar! };
}

/** The smallest job there is, one small panel on a sedan: the "from" price of hand-picked panels. */
export function panelsFromQar(prices: PpfPrices, film: FilmKey = DEFAULT_FILM): number | null {
  return quotePpf(prices, { body: "sedan", coverage: "custom", parts: ["mirrors"], film }).priceQar;
}

/** The launch price, not the regular one. */
export const isLaunchPrice = (q: { priceQar: number | null; regularQar: number | null }) =>
  q.priceQar !== null && q.priceQar < q.regularQar!;

/** Lowest price per coverage in one film — the "From QAR …" around the site; null when none is listed. */
export function fromPrice(prices: PpfPrices, coverage: Exclude<CoverageKey, "custom">, film: FilmKey = DEFAULT_FILM): { priceQar: number; regularQar: number } | null {
  const listed = BODY_TYPES.map((b) => quotePpf(prices, { body: b.key, coverage, parts: [], film })).filter((q) => q.priceQar !== null);
  if (listed.length === 0) return null;
  return { priceQar: Math.min(...listed.map((q) => q.priceQar!)), regularQar: Math.min(...listed.map((q) => q.regularQar!)) };
}

/**
 * The day of the prices in src/data/ppfPriceSeed.ts and of the launch offer. Once a price is changed
 * in the admin, the website shows that day instead (catalogue.ppfPricesUpdated).
 */
export const PRICES_UPDATED_AT = "2027-01-01";

export type PresetCoverage = Exclude<CoverageKey, "custom">;
export const PRESET_COVERAGES: PresetCoverage[] = ["front-end", "full-front", "full-body"];

/**
 * Every fixed price, film by film — the server-rendered price list, the
 * Service offer catalogue and the cost guide all read from here, so a crawler
 * that never runs the configurator still sees the same numbers it would.
 * PRISM is left out: it is priced per car.
 */
export type PresetPrice = {
  coverage: PresetCoverage;
  body: BodyType;
  film: FilmKey;
  priceQar: number;
  /** Without the launch offer; the same as priceQar when none applies. */
  regularQar: number;
};

export function presetPriceList(prices: PpfPrices): PresetPrice[] {
  const out: PresetPrice[] = [];
  for (const film of FILMS) {
    for (const coverage of PRESET_COVERAGES) {
      for (const { key: body } of BODY_TYPES) {
        const { priceQar, regularQar } = quotePpf(prices, { body, coverage, parts: [], film: film.key });
        if (priceQar !== null) out.push({ coverage, body, film: film.key, priceQar, regularQar: regularQar! });
      }
    }
  }
  return out;
}

// Same alphabet as makeOrderRef in src/lib/cart.ts (no 0/O or 1/I/L — the
// reference gets read aloud and retyped). Kept here because cart.ts is a
// client module and the booking route generates references on the server.
const REF_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

export function makeBookingRef(): string {
  const bytes = new Uint8Array(5);
  crypto.getRandomValues(bytes);
  let code = "";
  for (const b of bytes) code += REF_ALPHABET[b % REF_ALPHABET.length];
  return `PPF-${code}`;
}
