/**
 * Installed VTEK PPF packages — the retail "installed by a partner centre"
 * offer on /[locale]/b2c/ppf-installation.
 *
 * ABK sells the job and stands behind it; a VTEK-authorised partner centre in
 * Doha does the fitting. Partner centres are deliberately not named anywhere
 * on the site (owner decision 2026-10-02).
 *
 * Pure data + pure functions. The prices themselves are not here: every price
 * function takes the price list (PpfPriceRow[], from the live catalogue) as its
 * first argument. The configurator (client) receives that list from the page,
 * and the booking route (server) recomputes from its own copy, so a tampered
 * request can never change the quoted price.
 *
 * Selling prices only. This repo is public — costs, installer fees and
 * margins must never be added here.
 */

import type { PpfPriceRow } from "./ppfPriceSeed";
import type { LocalizedText } from "./products";

export type BodyType = "sedan" | "suv" | "large-suv";
export type VehicleBodySelection = BodyType | "custom";
export type CoverageKey = "front-end" | "full-front" | "full-body" | "custom";
export type FilmKey = "pro" | "pro-plus" | "matte" | "prism";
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
 * exactly 0.40, so choosing them one by one costs the same as the preset;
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

/**
 * Films offered for installation. `uplift` is the price increase over PRO;
 * `null` means the job is quoted individually (PRISM colour change).
 * PRO's term follows the VTEK e-warranty chart. ABK confirmed PRO PLUS, MATTE
 * and PRISM separately for the Qatar range (see PPF-CLAIMS-EVIDENCE.md).
 */
export const FILMS: Array<{
  key: FilmKey;
  productSlug: string;
  name: LocalizedText;
  desc: LocalizedText;
  warrantyYears: number;
  uplift: number | null;
}> = [
  {
    key: "pro",
    productSlug: "vtek-ppf-weather-armor-pro",
    name: { en: "Weather Armor PRO", ar: "Weather Armor PRO" },
    desc: {
      en: "High-clarity gloss with a self-healing top layer. The best value for daily drivers.",
      ar: "لمعان عالي الوضوح مع طبقة علوية ذاتية الإصلاح. أفضل قيمة للاستخدام اليومي.",
    },
    warrantyYears: 10,
    uplift: 0,
  },
  {
    key: "pro-plus",
    productSlug: "vtek-ppf-weather-armor-pro-plus",
    name: { en: "Weather Armor PRO PLUS", ar: "Weather Armor PRO PLUS" },
    desc: {
      en: "Clear gloss with a longer film warranty than PRO.",
      ar: "لمعان شفاف مع ضمان للفيلم يدوم أطول من ضمان PRO.",
    },
    // ABK confirmed the term on the PRO PLUS packaging on 2026-12-14.
    // The public VTEK chart lists PRO but has no separate PRO PLUS row.
    warrantyYears: 12,
    uplift: 0.18,
  },
  {
    key: "matte",
    productSlug: "vtek-ppf-weather-armor-matte",
    name: { en: "Weather Armor MATTE", ar: "Weather Armor MATTE" },
    desc: {
      en: "Satin, non-reflective finish — turns gloss paint matte, or protects factory matte paint.",
      ar: "لمسة ساتان غير لامعة — تحوّل الطلاء اللامع إلى مطفي أو تحمي الطلاء المطفي الأصلي.",
    },
    // 8 years on ABK's instruction of 2026-12-25; VTEK's public chart says 5.
    warrantyYears: 8,
    uplift: 0.18,
  },
  {
    key: "prism",
    productSlug: "vtek-ppf-weather-armor-prism",
    name: { en: "Weather Armor PRISM (colour)", ar: "Weather Armor PRISM (ملوّن)" },
    desc: {
      en: "Change your car's colour and protect it at the same time. Priced per car on WhatsApp.",
      ar: "غيّر لون سيارتك واحمِها في الوقت نفسه. يُسعَّر لكل سيارة عبر واتساب.",
    },
    // As MATTE: ABK's term, not the one on VTEK's public chart.
    warrantyYears: 8,
    uplift: null,
  },
];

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
  /** null when the job is priced individually (PRISM, custom vehicle offer, or no parts chosen) or has no listed price. */
  priceQar: number | null;
  /** Custom-parts totals are estimates; presets are fixed prices. */
  isEstimate: boolean;
};

const roundUp50 = (n: number) => Math.ceil(n / 50) * 50;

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
  return FILMS.some((f) => f.key === v) || v === "ultimate";
}
export function isPart(v: unknown): v is PartKey {
  return PARTS.some((p) => p.key === v);
}

/** One fixed price from the list; null when the list has no such row. */
export function listPriceQar(
  prices: readonly PpfPriceRow[],
  film: PpfPriceRow["film"],
  coverage: PpfPriceRow["coverage"],
  body: BodyType,
): number | null {
  return prices.find((r) => r.film === film && r.coverage === coverage && r.body === body)?.priceQar ?? null;
}

/** Estimate for hand-picked panels in PRO, before any film upgrade. */
function proPartsPrice(prices: readonly PpfPriceRow[], body: BodyType, parts: PartKey[]): number | null {
  if (parts.length === 0) return null;
  const fullBody = listPriceQar(prices, "pro", "full-body", body);
  if (fullBody === null) return null;
  const share = PARTS.filter((p) => parts.includes(p.key)).reduce((s, p) => s + p.share, 0);
  return Math.min(fullBody, Math.max(CUSTOM_MINIMUM_QAR, roundUp50(fullBody * share)));
}

/**
 * Owner, 2026-11-20: a fixed-price package paid online when booking gets 5%
 * off. Rounded down to whole riyals, in the customer's favour (899 → 854).
 */
export const PPF_ONLINE_DISCOUNT_PERCENT = 5;

export function ppfOnlinePriceQar(priceQar: number): number {
  return Math.floor((priceQar * (100 - PPF_ONLINE_DISCOUNT_PERCENT)) / 100);
}

export function quotePpf(prices: readonly PpfPriceRow[], sel: PpfSelection): PpfQuote {
  if (sel.body === "custom") {
    return { priceQar: null, isEstimate: true };
  }
  const filmKey = ((sel.film as string) === "ultimate" ? "pro-plus" : sel.film) as FilmKey;
  const film = FILMS.find((f) => f.key === filmKey);
  const isEstimate = sel.coverage === "custom";
  if (!film || film.uplift === null) return { priceQar: null, isEstimate };

  if (sel.coverage !== "custom") {
    // Packages are priced film by film in the list (PRISM has left by now).
    return { priceQar: listPriceQar(prices, filmKey as PpfPriceRow["film"], sel.coverage, sel.body), isEstimate: false };
  }

  const base = proPartsPrice(prices, sel.body, sel.parts);
  if (base === null) return { priceQar: null, isEstimate };
  return {
    priceQar: film.uplift === 0 ? base : roundUp50(base * (1 + film.uplift)),
    isEstimate,
  };
}

/**
 * Guide price range (Sedan -> Large SUV) when the customer chooses the
 * "Not sure / Custom offer by Make & Model" path (`body === "custom"`).
 */
export function quotePpfRange(
  prices: readonly PpfPriceRow[],
  sel: {
    coverage: CoverageKey;
    parts: PartKey[];
    film: FilmKey;
  },
): { minQar: number; maxQar: number } | null {
  const low = quotePpf(prices, { ...sel, body: "sedan" }).priceQar;
  const high = quotePpf(prices, { ...sel, body: "large-suv" }).priceQar;
  if (low === null || high === null) return null;
  return { minQar: low, maxQar: high };
}

/** Lowest listed PRO price per coverage — the "From QAR …" on each card; null when none is listed. */
export function fromPrice(prices: readonly PpfPriceRow[], coverage: Exclude<CoverageKey, "custom">): number | null {
  const listed = BODY_TYPES.map((b) => listPriceQar(prices, "pro", coverage, b.key)).filter((p) => p !== null);
  return listed.length > 0 ? Math.min(...listed) : null;
}

/**
 * The day of the prices in src/data/ppfPriceSeed.ts. Once a price is changed
 * in the admin, the website shows that day instead (catalogue.ppfPricesUpdated).
 */
export const PRICES_UPDATED_AT = "2026-12-24";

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
};

export function presetPriceList(prices: readonly PpfPriceRow[]): PresetPrice[] {
  const out: PresetPrice[] = [];
  for (const film of FILMS) {
    for (const coverage of PRESET_COVERAGES) {
      for (const { key: body } of BODY_TYPES) {
        const { priceQar } = quotePpf(prices, { body, coverage, parts: [], film: film.key });
        if (priceQar !== null) out.push({ coverage, body, film: film.key, priceQar });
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
