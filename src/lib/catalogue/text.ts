/**
 * Prices written inside the site's prose (guides, category and brand pages,
 * FAQs) are tokens, filled from the live catalogue when a page is rendered.
 * No page may show a raw text from src/data: pass it through fillText first.
 *
 *   {{price:slug}}          QAR 45 / ٤٥ ر.ق (a size has its own slug)
 *   {{was:slug}}            the price before the offer
 *   {{num:slug}}            the number alone
 *   {{min:a,b}} {{max:a,b}} lowest / highest of several items
 *   {{range:a,b,c}}         QAR 28–30; one figure when they cost the same
 *   {{ppf:film.coverage}}   lowest installed price today; add .body for one car size
 *   {{ppfnum:…}}            the same, number alone
 *   {{ppfregular:…}}        the same without the VORQN launch offer
 *   {{ppfpanels:film}}      the least a job of single panels costs today
 *   {{ppfdate:month}}       the month the installed prices last changed
 *   {{sale:slug}}…{{/sale}} kept only while the item is on offer
 *   {{launch}}…{{/launch}}  kept only while the VORQN launch offer is on
 *   {{after}}…{{/after}}    kept only once it has ended
 *
 * Options, after "|": latn (western digits in Arabic text), unit=… (a unit
 * word other than "ر.ق"), sep=… (between the two ends of a range).
 *
 * An item that is hidden or has no price reads "price on request".
 */

import { BODY_TYPES, PRICES_UPDATED_AT, isCoverage, isFilm, panelsFromQar, quotePpf } from "@/data/ppfInstall";
import type { Product } from "@/data/products";
import { formatNumber, formatQar, type PriceLocale } from "@/lib/pricing";
import type { Catalogue } from "./index";

export type PriceSource = Pick<Catalogue, "products" | "ppfPrices"> & Partial<Pick<Catalogue, "ppfPricesUpdated">>;

export const ON_REQUEST: Record<PriceLocale, string> = { en: "price on request", ar: "السعر عند الطلب" };

type Price = { now?: number; was?: number };

const indexes = new WeakMap<readonly Product[], Map<string, Price>>();

/** Every size by its own slug; a product without sizes by the product's. */
function priceIndex(products: readonly Product[]): Map<string, Price> {
  let index = indexes.get(products);
  if (!index) {
    index = new Map();
    for (const p of products) {
      if (p.comingSoon || p.specialOrder) continue;
      for (const item of p.variants?.length ? p.variants : [p]) {
        const now = item.priceQar;
        const was = item.originalPriceQar;
        index.set(item.slug, { now, ...(now !== undefined && was !== undefined && was > now ? { was } : {}) });
      }
    }
    indexes.set(products, index);
  }
  return index;
}

const SALE = /\{\{sale:([\w-]+)\}\}([\s\S]*?)\{\{\/sale\}\}/g;
const LAUNCH = /\{\{(launch|after)\}\}([\s\S]*?)\{\{\/\1\}\}/g;
const TOKEN = /\{\{(price|was|num|min|max|range|ppf|ppfnum|ppfregular|ppfpanels|ppfdate):([\w.,-]+)((?:\|[^{}|]*)*)\}\}/g;

function fillString(text: string, source: PriceSource, locale: PriceLocale): string {
  const index = priceIndex(source.products);
  return text
    .replace(SALE, (_, slug: string, inner: string) => (index.get(slug)?.was !== undefined ? inner : ""))
    .replace(LAUNCH, (_, when: string, inner: string) => ((when === "launch") === source.ppfPrices.launchOffer ? inner : ""))
    .replace(TOKEN, (_, kind: string, ref: string, flags: string) => {
      const options = new Map(flags.split("|").slice(1).map((f) => {
        const at = f.indexOf("=");
        return at < 0 ? [f, ""] : [f.slice(0, at), f.slice(at + 1)];
      }));
      const digits: PriceLocale = options.has("latn") ? "en" : locale;
      const number = (n: number) => formatNumber(n, digits);
      const money = (n: number) => {
        const unit = options.get("unit");
        if (unit) return `${number(n)} ${unit}`;
        return locale === "ar" ? `${number(n)} ر.ق` : formatQar(n, "en");
      };

      if (kind === "ppfdate") return new Date(source.ppfPricesUpdated ?? PRICES_UPDATED_AT).toLocaleDateString(locale === "ar" ? "ar-QA" : "en-QA", { year: "numeric", month: "long", timeZone: "UTC" });

      let found: number[];
      if (kind === "ppfpanels") {
        const from = isFilm(ref) ? panelsFromQar(source.ppfPrices, ref) : null;
        found = from === null ? [] : [from];
      } else if (kind.startsWith("ppf")) {
        const [film, coverage, size] = ref.split(".");
        found = !isFilm(film) || !isCoverage(coverage) ? [] : BODY_TYPES.filter((b) => !size || b.key === size).flatMap(({ key: body }) => {
          const quote = quotePpf(source.ppfPrices, { film, coverage, body, parts: [] });
          return (kind === "ppfregular" ? quote.regularQar : quote.priceQar) ?? [];
        });
      } else {
        found = ref.split(",").flatMap((slug) => {
          const price = index.get(slug);
          const n = kind === "was" ? price?.was : price?.now;
          return n === undefined ? [] : [n];
        });
      }
      if (found.length === 0) return ON_REQUEST[locale];

      const low = Math.min(...found);
      const high = Math.max(...found);
      if (kind === "num" || kind === "ppfnum") return number(low);
      if (kind === "max") return money(high);
      if (kind !== "range" || low === high) return money(low);
      const sep = options.get("sep") ?? "–";
      return locale === "ar" ? `${number(low)}${sep}${money(high)}` : `${money(low)}${sep}${number(high)}`;
    });
}

/**
 * A copy of `value` with every token filled. Strings under an "ar" key are
 * written the Arabic way and under "en" the English way; `locale` covers the
 * rest. Anything without a token is returned as it is, not copied.
 */
export function fillText<T>(value: T, source: PriceSource, locale: PriceLocale = "en"): T {
  if (typeof value === "string") {
    return (value.includes("{{") ? fillString(value, source, locale) : value) as T;
  }
  if (Array.isArray(value)) {
    const items = value.map((v) => fillText(v, source, locale));
    return (items.every((v, i) => v === value[i]) ? value : items) as T;
  }
  if (value === null || typeof value !== "object") return value;
  let changed = false;
  const entries = Object.entries(value).map(([key, v]) => {
    const next = fillText(v, source, key === "en" || key === "ar" ? key : locale);
    changed ||= next !== v;
    return [key, next] as const;
  });
  return (changed ? Object.fromEntries(entries) : value) as T;
}
