/**
 * The prices inside guides, category and brand pages, FAQs and llms*.txt are
 * tokens filled from the catalogue. With the catalogue in the code every text
 * must read exactly as it did when the figures were typed by hand
 * (scripts/fixtures/live-text.json holds a hash of each).
 *
 *   npm run test:text
 *
 * Texts that name the VORQN launch offer are filled twice: as they read while it
 * is on, and as they read from the moment it ends.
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
import { LAUNCH_OFFER, LAUNCH_OFFER_ENDED_ON, filmOf } from "../src/data/ppfInstall.ts";
import { PPF_PRICE_SEED } from "../src/data/ppfPriceSeed.ts";
import { PRODUCTS, type Product } from "../src/data/products.ts";
import { ON_REQUEST, fillText, type PriceSource } from "../src/lib/catalogue/text.ts";
import { buildLlms } from "../src/lib/llms.ts";

/** While the launch offer is on, and once it has ended. */
const CODE: PriceSource = { products: PRODUCTS, ppfPrices: { rows: PPF_PRICE_SEED, launchOffer: true } };
const AFTER: PriceSource = { products: PRODUCTS, ppfPrices: { rows: PPF_PRICE_SEED, launchOffer: false }, ppfPricesUpdated: LAUNCH_OFFER_ENDED_ON };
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
function hashesOf(source: PriceSource): Record<string, string> {
  const llms = buildLlms(source);
  return {
    "llms.txt": hash(llms.llmsTxt),
    "llms-full.txt": hash(llms.llmsFullTxt),
    ...Object.fromEntries([...filled(source)].map(([path, v]) => [path, hash(v)])),
  };
}
/** Every text during the offer, then the ones that read differently after it. */
function hashes(): Record<string, string> {
  const during = hashesOf(CODE);
  return { ...during, ...Object.fromEntries(Object.entries(hashesOf(AFTER)).filter(([path, h]) => during[path] !== h).map(([path, h]) => [`after:${path}`, h])) };
}

test("with the catalogue in the code, every text reads as it did when typed", () => {
  if (process.env.UPDATE_FIXTURE) writeFileSync(FIXTURE, `${JSON.stringify(hashes(), null, 0).replace(/","/g, '",\n"')}\n`);
  const expected: Record<string, string> = JSON.parse(readFileSync(FIXTURE, "utf8"));
  const actual = hashes();
  const changed = [...new Set([...Object.keys(expected), ...Object.keys(actual)])].filter((k) => expected[k] !== actual[k]);
  assert.deepEqual(changed, []);
});

test("every slug and PPF row a text asks for exists", () => {
  // A typo would otherwise read "price on request" without anyone noticing.
  const slugs = new Set(PRODUCTS.flatMap((p) => (p.variants?.length ? p.variants.map((v) => v.slug) : [p.slug])));
  for (const [path, text] of priced) {
    for (const [, kind, ref] of text.matchAll(/\{\{(\w+):([\w.,-]+)/g)) {
      if (kind === "ppfdate") continue;
      if (kind.startsWith("ppf")) {
        const [name, coverage, body] = ref.split(".");
        const film = filmOf(name);
        assert.ok(film, `${path}: ${ref}`);
        if (kind !== "ppfpanels") assert.ok(PPF_PRICE_SEED.some((r) => r.film === (film.pricedAs ?? film.key) && r.coverage === coverage && (!body || r.body === body)), `${path}: ${ref}`);
      } else for (const slug of ref.split(",")) assert.ok(slugs.has(slug), `${path}: ${slug}`);
    }
  }
});

test("the launch offer is named, with its date, while it is on and nowhere once it has ended", () => {
  const OFFER = /launch (price|offer)|الإطلاق|February 2027|فبراير/i;
  const during = [...filled(CODE)].filter(([, v]) => OFFER.test(v));
  assert.ok(during.some(([path]) => path.endsWith("/en")) && during.some(([path]) => path.endsWith("/ar")));
  for (const [path, v] of filled(AFTER)) assert.doesNotMatch(v, OFFER, path);
  const llms = { during: buildLlms(CODE), after: buildLlms(AFTER) };
  for (const file of ["llmsTxt", "llmsFullTxt"] as const) {
    assert.ok(llms.during[file].includes(LAUNCH_OFFER.lastDayPlain.en), file);
    assert.ok(llms.during[file].includes("3,600") && llms.after[file].includes("4,500"), file);
    assert.doesNotMatch(llms.after[file], /launch (offer|price)|February 2027|3,600|4,320/i, file);
  }
  // A launch price never stands in a text that is read after the offer: only the ones ARMOR and ARMOR X have during it
  // (not 1,200, also a regular price). 800 and 2,000 are also in texts on coating and tint, so they count where a VORQN film is named.
  const launchOnly = /(?<![\d,.])(880|1,040|1,440|1,680|3,600|4,320|4,960|960|1,120|2,080|2,320|5,120|5,920)(?![\d,])/;
  for (const [path, v] of filled(AFTER)) assert.doesNotMatch(v, launchOnly, path);
  for (const [path, v] of filled(AFTER)) if (/ARMOR/.test(v)) assert.doesNotMatch(v, /(?<![\d,.])(800|2,000)(?![\d,–]| و)/, path);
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
    ppfPrices: { rows: PPF_PRICE_SEED.map((r) => ({ ...r, priceQar: r.priceQar + 7 })), launchOffer: true },
    ppfPricesUpdated: "2027-03-05",
  };
}

test("a changed price changes the text in both languages", () => {
  const before = filled(CODE);
  const after = filled(raised());
  // The smallest panel job has its own minimum, which a small change in the list doesn't move.
  const moves = (text: string) => /\{\{(?!ppfpanels|launch|after|\/)/.test(text);
  for (const [path, text] of priced) if (moves(text)) assert.notEqual(after.get(path), before.get(path), path);
  assert.ok(priced.some(([path]) => path.endsWith("/en")) && priced.some(([path]) => path.endsWith("/ar")));

  const source = raised();
  assert.equal(fillText("{{price:insta-finish-spray-wax}}", source), "QAR 52");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax}}" }, source).ar, "٥٢ ر.ق");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax|latn}}" }, source).ar, "52 ر.ق");
  assert.equal(fillText("{{ppf:pro.front-end}} / {{ppfnum:pro.full-body.suv}}", source), "QAR 1,007 / 5,407");
  assert.equal(fillText("{{ppf:armor.front-end}} / {{ppfregular:armor.front-end}} / {{ppfpanels:armor}}", source), "QAR 805 / QAR 1,007 / QAR 400");
  assert.equal(fillText({ ar: "{{ppf:armor-x.full-body.sedan}}{{launch}} حتى {{/launch}}{{after}} بعد {{/after}}" }, source).ar, "٤٬٣٢٥ ر.ق حتى ");
  const ended: PriceSource = { ...source, ppfPrices: { ...source.ppfPrices, launchOffer: false } };
  assert.equal(fillText("{{ppf:armor.front-end}} / {{ppfregular:armor.front-end}} / {{ppfpanels:armor}}{{launch}} now{{/launch}}{{after}} later{{/after}}", ended), "QAR 1,007 / QAR 1,007 / QAR 500 later");
  assert.equal(fillText("{{ppfdate:month}}", source), "March 2027");
  assert.equal(fillText({ ar: "{{range:autotriz-revo-ceramic-coating,autotriz-3d-matrix-ultra|latn|sep= إلى |unit=ريالاً}}" }, source).ar, "257 إلى 287 ريالاً");
  assert.equal(fillText("{{min:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{max:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{num:getsun-tire-shine}}", source), "QAR 137 QAR 287 22");
});

test("no token is left, and a missing price reads as price on request", () => {
  const nothing: PriceSource = { products: [], ppfPrices: { rows: [], launchOffer: true } };
  for (const source of [CODE, AFTER, raised(), nothing]) {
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
