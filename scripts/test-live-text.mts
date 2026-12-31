/**
 * The prices inside guides, category and brand pages, FAQs and llms*.txt are
 * tokens filled from the catalogue. With the catalogue in the code every text
 * must read exactly as it did when the figures were typed by hand
 * (scripts/fixtures/live-text.json holds a hash of each).
 *
 *   npm run test:text
 *
 * After editing a text on purpose: UPDATE_FIXTURE=1 npm run test:text
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { test } from "node:test";
import assert from "node:assert/strict";
import * as articles from "../src/data/articles.ts";
import * as landing from "../src/data/categoriesAndBrands.ts";
import * as faq from "../src/data/faq.ts";
import { PPF_PRICE_SEED } from "../src/data/ppfPriceSeed.ts";
import { PRODUCTS, type Product } from "../src/data/products.ts";
import { ON_REQUEST, fillText, type PriceSource } from "../src/lib/catalogue/text.ts";
import { buildLlms } from "../src/lib/llms.ts";

const CODE: PriceSource = { products: PRODUCTS, ppfPrices: PPF_PRICE_SEED };
const TEXTS = {
  ARTICLES: articles.ARTICLES,
  CATEGORY_LANDING_PAGES: landing.CATEGORY_LANDING_PAGES,
  BRAND_LANDING_PAGES: landing.BRAND_LANDING_PAGES,
  FAQ: faq.FAQ,
  PPF_INSTALL_FAQ: faq.PPF_INSTALL_FAQ,
  PPF_BOOKING_FAQ: faq.PPF_BOOKING_FAQ,
  PPF_MORE_FAQ: faq.PPF_MORE_FAQ,
};

/** "ARTICLES/ppf-cost-qatar/title/en" → the string. */
function strings(value: unknown, path = "", out = new Map<string, string>()): Map<string, string> {
  if (typeof value === "string") out.set(path, value);
  else if (value && typeof value === "object") {
    for (const [key, v] of Object.entries(value)) {
      const name = (v as { slug?: string } | null)?.slug ?? key;
      strings(v, path ? `${path}/${name}` : name, out);
    }
  }
  return out;
}
const filled = (source: PriceSource) => strings(fillText(TEXTS, source));
const raw = strings(TEXTS);
const priced = [...raw].filter(([, v]) => v.includes("{{"));

const hash = (s: string) => createHash("sha256").update(s.replace(/\r\n/g, "\n")).digest("hex").slice(0, 16);
const FIXTURE = new URL("./fixtures/live-text.json", import.meta.url);
function hashes() {
  const llms = buildLlms(CODE);
  return {
    "llms.txt": hash(llms.llmsTxt),
    "llms-full.txt": hash(llms.llmsFullTxt),
    ...Object.fromEntries([...filled(CODE)].map(([path, v]) => [path, hash(v)])),
  };
}

test("with the catalogue in the code, every text reads as it did when typed", () => {
  if (process.env.UPDATE_FIXTURE) writeFileSync(FIXTURE, `${JSON.stringify(hashes(), null, 0).replace(/","/g, '",\n"')}\n`);
  const expected: Record<string, string> = JSON.parse(readFileSync(FIXTURE, "utf8"));
  const actual: Record<string, string> = hashes();
  const changed = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].filter((k) => expected[k] !== actual[k]);
  assert.deepEqual(changed, []);
});

test("every slug and PPF row a text asks for exists", () => {
  // A typo would otherwise read "price on request" without anyone noticing.
  const slugs = new Set(PRODUCTS.flatMap((p) => (p.variants?.length ? p.variants.map((v) => v.slug) : [p.slug])));
  for (const [path, text] of priced) {
    for (const [, kind, ref] of text.matchAll(/\{\{(\w+):([\w.,-]+)/g)) {
      if (kind === "ppfdate") continue;
      if (kind === "ppf" || kind === "ppfnum") {
        const [film, coverage, body] = ref.split(".");
        assert.ok(PPF_PRICE_SEED.some((r) => r.film === film && r.coverage === coverage && (!body || r.body === body)), `${path}: ${ref}`);
      } else for (const slug of ref.split(",")) assert.ok(slugs.has(slug), `${path}: ${slug}`);
    }
  }
});

/** Every price and former price moved up by 7. */
function raised(): PriceSource {
  const up = <T extends { priceQar?: number; originalPriceQar?: number }>(x: T): T => ({
    ...x,
    ...(x.priceQar !== undefined ? { priceQar: x.priceQar + 7 } : {}),
    ...(x.originalPriceQar !== undefined ? { originalPriceQar: x.originalPriceQar + 7 } : {}),
  });
  return {
    products: PRODUCTS.map((p): Product => ({ ...up(p), ...(p.variants ? { variants: p.variants.map(up) } : {}) })),
    ppfPrices: PPF_PRICE_SEED.map((r) => ({ ...r, priceQar: r.priceQar + 7 })),
    ppfPricesUpdated: "2027-03-05",
  };
}

test("a changed price changes the text in both languages", () => {
  const before = filled(CODE);
  const after = filled(raised());
  for (const [path] of priced) assert.notEqual(after.get(path), before.get(path), path);
  assert.ok(priced.some(([path]) => path.endsWith("/en")) && priced.some(([path]) => path.endsWith("/ar")));

  const source = raised();
  assert.equal(fillText("{{price:insta-finish-spray-wax}}", source), "QAR 52");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax}}" }, source).ar, "٥٢ ر.ق");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax|latn}}" }, source).ar, "52 ر.ق");
  assert.equal(fillText("{{ppf:pro.front-end}} / {{ppfnum:pro.full-body.suv}}", source), "QAR 906 / 4,806");
  assert.equal(fillText("{{ppfdate:month}}", source), "March 2027");
  assert.equal(fillText({ ar: "{{range:autotriz-revo-ceramic-coating,autotriz-3d-matrix-ultra|latn|sep= إلى |unit=ريالاً}}" }, source).ar, "257 إلى 287 ريالاً");
  assert.equal(fillText("{{min:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{max:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{num:getsun-tire-shine}}", source), "QAR 137 QAR 287 22");
});

test("no token is left, and a missing price reads as price on request", () => {
  const nothing: PriceSource = { products: [], ppfPrices: [] };
  for (const source of [CODE, raised(), nothing]) {
    for (const [path, text] of filled(source)) assert.doesNotMatch(text, /\{\{|\}\}|Infinity|NaN|undefined|\bnull\b/, path);
  }
  assert.equal(fillText("{{price:gone}}", CODE), ON_REQUEST.en);
  assert.equal(fillText({ ar: "{{ppf:pro.front-end}}" }, nothing).ar, ON_REQUEST.ar);
  assert.equal(fillText("{{range:gone,autotriz-spray-bottle}}", CODE), "QAR 15");
  assert.equal(fillText("{{range:gone,also-gone}}", CODE), ON_REQUEST.en);
  // Coming soon and special order never show a figure.
  const hidden: PriceSource = { ...CODE, products: PRODUCTS.map((p) => ({ ...p, comingSoon: true })) };
  assert.equal(fillText("{{price:insta-finish-spray-wax}}", hidden), ON_REQUEST.en);
});

test("AI search engines read out of stock where the page says it, and only there", () => {
  const text = (p: Partial<Product>) => buildLlms({ ...CODE, products: PRODUCTS.map((x) => (x.slug === "insta-finish-spray-wax" ? { ...x, ...p } : x)) }).llmsFullTxt;
  assert.ok(!text({}).includes("Out of stock"));
  assert.ok(!text({ stock: "in" }).includes("Out of stock"));
  assert.equal(text({ stock: "out" }).split("QAR 45, Out of stock").length - 1, 2, "in the brand list and in its own entry");
  assert.ok(!text({ stock: "out", comingSoon: true }).includes("Out of stock"));
});

test("words about an offer go when the offer ends", () => {
  const text = "{{sale:briller-wash-and-wax}}on offer {{/sale}}at {{price:briller-wash-and-wax}}{{sale:briller-wash-and-wax}}, was {{was:briller-wash-and-wax}}{{/sale}}";
  assert.equal(fillText(text, CODE), "on offer at QAR 350, was QAR 400");
  const ended: PriceSource = { ...CODE, products: PRODUCTS.map((p) => ({ ...p, originalPriceQar: undefined })) };
  assert.equal(fillText(text, ended), "at QAR 350");
  for (const [path, v] of filled(ended)) assert.doesNotMatch(v, /\bwas price|was QAR|بدلاً من [0-9]/, path);
});

test("titles, links and slugs carry no token, so they can be read unfilled", () => {
  // The sitemap, the homepage guide list and the page refresher use them raw.
  for (const [path] of priced) assert.doesNotMatch(path, /\/(slug|href|url)$|^ARTICLES\/[^/]+\/title\/|officialUrl/, path);
});
