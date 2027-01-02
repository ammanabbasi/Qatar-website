/**
 * The prices inside guides, category and brand pages, FAQs and llms*.txt are
 * tokens filled from the catalogue. With the catalogue in the code every text
 * must read exactly as it did when the figures were typed by hand
 * (scripts/fixtures/live-text.json holds a hash of each).
 *
 *   npm run test:text
 *
 * VTEK PPF products are marked out of stock the way the live catalogue marks
 * them (markOut), so the llms files are the ones the website serves.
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
import { BOOKABLE_FILMS, FILMS, filmOf, isBrandOut, quotePpf } from "../src/data/ppfInstall.ts";
import { PPF_PRICE_SEED } from "../src/data/ppfPriceSeed.ts";
import { PRODUCTS, type Product } from "../src/data/products.ts";
import { markOut } from "../src/lib/catalogue/index.ts";
import { ON_REQUEST, fillText, type PriceSource } from "../src/lib/catalogue/text.ts";
import { buildLlms } from "../src/lib/llms.ts";

/** The catalogue in the code, as the website reads it. */
const CODE: PriceSource = { products: PRODUCTS.map(markOut), ppfPrices: { rows: PPF_PRICE_SEED } };
const VTEK_OUT = isBrandOut("VTEK");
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
const hashes = () => hashesOf(CODE);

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
      if (kind === "ppfdate" || kind === "in" || kind === "out") continue;
      if (kind.startsWith("ppf")) {
        const [name, coverage, body] = ref.split(".");
        const film = filmOf(name);
        assert.ok(film, `${path}: ${ref}`);
        if (kind !== "ppfpanels") assert.ok(PPF_PRICE_SEED.some((r) => r.film === (film.pricedAs ?? film.key) && r.coverage === coverage && (!body || r.body === body)), `${path}: ${ref}`);
      } else for (const slug of ref.split(",")) assert.ok(slugs.has(slug), `${path}: ${slug}`);
    }
  }
});

/** What a text reads like with its {{in:…}} and {{out:…}} parts settled, tokens still in place. */
const settled = (text: string) => text.replace(/\{\{(in|out):(VORQN|VTEK)\}\}([\s\S]*?)\{\{\/\1\}\}/g, (_, when: string, brand: "VORQN" | "VTEK", inner: string) => ((when === "out") === isBrandOut(brand) ? inner : ""));
/** Said of the UAE, where VTEK has its own supply and its own prices in AED. */
const UAE = /UAE|Sharjah|AED|الإمارات|الشارقة|درهم/;

test("no text and no llms file names an offer, a saving, a regular price or an end date", () => {
  const OFFER = /launch (price|offer)|launch-price|(سعر|أسعار|عرض|بسعر) الإطلاق|February 2027|فبراير 2027|28 Feb|regular price|السعر المعتاد|20% (off|below)|خصم\s*(20|٢٠)\s*[%٪]|save QAR|(?<![\u0600-\u06FF])وفّر/i;
  for (const [path, v] of raw) assert.doesNotMatch(v, /\{\{\/?(launch|after)\}\}|\{\{ppfregular/, `${path}: a token of the old offer`);
  for (const [path, v] of filled(CODE)) assert.doesNotMatch(v, OFFER, path);
  const llms = buildLlms(CODE);
  for (const file of ["llmsTxt", "llmsFullTxt"] as const) assert.doesNotMatch(llms[file], OFFER, file);
});

test("VORQN costs what customers were already paying, in every text that states it", () => {
  const sedan = (film: "armor" | "armor-x", coverage: "front-end" | "full-front" | "full-body") => quotePpf(CODE.ppfPrices, { body: "sedan", coverage, parts: [], film }).priceQar;
  assert.deepEqual([sedan("armor", "front-end"), sedan("armor", "full-front"), sedan("armor", "full-body"), sedan("armor-x", "front-end"), sedan("armor-x", "full-body")], [800, 1440, 3600, 960, 4320]);
  assert.equal(fillText("{{ppf:armor.front-end}} / {{ppf:armor.full-front}} / {{ppf:armor.full-body.sedan}} {{ppfnum:armor.full-body.suv}} {{ppfnum:armor.full-body.large-suv}}", CODE), "QAR 800 / QAR 1,440 / QAR 3,600 4,320 4,960");
  assert.equal(fillText("{{ppf:armor-x.front-end}} / {{ppf:armor-x.full-body.sedan}} {{ppfnum:armor-x.full-body.suv}} {{ppfnum:armor-x.full-body.large-suv}}", CODE), "QAR 960 / QAR 4,320 5,120 5,920");
  const llms = buildLlms(CODE);
  for (const file of ["llmsTxt", "llmsFullTxt"] as const) for (const price of ["QAR 800", "QAR 1,440", "QAR 3,600", "QAR 4,320", "QAR 4,960", "QAR 5,120", "QAR 5,920"]) assert.ok(llms[file].includes(price), `${file}: ${price}`);
  const cost = filled(CODE).get("ARTICLES/ppf-cost-qatar/sections/0/body/en")!;
  for (const price of ["QAR 800", "QAR 1,440", "QAR 3,600", "QAR 4,320", "QAR 4,960"]) assert.ok(cost.includes(price), price);
});

test("a film that is out of stock in Qatar has no Qatar price in any text, and the UAE keeps its prices", () => {
  const out = FILMS.filter((f) => isBrandOut(f.brand)).map((f) => f.key);
  assert.deepEqual(out, VTEK_OUT ? ["pro", "pro-plus", "matte", "prism"] : []);
  // In the texts as written: once the in-stock parts are gone, the only prices of these films left are the UAE's.
  for (const [path, text] of raw) for (const [token, , film] of settled(text).matchAll(/\{\{(ppf|ppfnum|ppfpanels):([\w-]+)[^}]*\}\}/g)) {
    if ((out as string[]).includes(film)) assert.match(text, UAE, `${path}: ${token} is a Qatar price of a film that is out of stock`);
  }
  const llms = buildLlms(CODE);
  for (const file of ["llmsTxt", "llmsFullTxt"] as const) {
    const text = llms[file];
    assert.equal(text.includes("temporarily out of stock in Qatar"), VTEK_OUT, file);
    // PRO is not sold in the UAE, so its full-body prices can only be Qatar's. The UAE's figures read AED.
    assert.equal(/QAR (4,500|5,400|6,200|6,400|7,400)/.test(text), !VTEK_OUT, `${file}: a VTEK price in QAR`);
    for (const price of ["AED 1,200", "AED 2,100", "AED 5,400", "AED 7,400"]) assert.ok(text.includes(price), `${file}: ${price} in the UAE`);
  }
  if (VTEK_OUT) {
    assert.doesNotMatch(llms.llmsFullTxt, /\| VTEK Weather Armor (PRO|PRO PLUS|MATTE) ·/, "no VTEK row in the installed price table");
    for (const p of CODE.products.filter((x) => x.brand === "VTEK" && x.use === "ppf-film" && !x.comingSoon && !x.specialOrder)) {
      const entry = llms.llmsFullTxt.split(`- **SKU:** \`${p.slug}\``)[1]?.split("\n#### ")[0] ?? "";
      assert.ok(/Out of stock/.test(entry) && !/Installed in Doha/.test(entry), `${p.slug}: out of stock, with no installed price`);
    }
  }
  // The UAE page's own question is filled with PRO PLUS prices whatever Qatar's stock is.
  const uae = [...filled(CODE)].filter(([path, v]) => path.startsWith("PPF_") && /Sharjah|الشارقة/.test(v) && /1,200|١٬٢٠٠/.test(v));
  assert.ok(uae.some(([path]) => path.endsWith("/en")) && uae.some(([path]) => path.endsWith("/ar")), "the UAE answer states PRO PLUS from 1,200 in both languages");
  assert.deepEqual(BOOKABLE_FILMS.map((f) => f.brand).filter((b, i, all) => all.indexOf(b) === i), VTEK_OUT ? ["VORQN"] : ["VORQN", "VTEK"]);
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
    ppfPrices: { rows: PPF_PRICE_SEED.map((r) => ({ ...r, priceQar: r.priceQar + 7 })) },
    ppfPricesUpdated: "2027-03-05",
  };
}

test("a changed price changes the text in both languages", () => {
  const before = filled(CODE);
  const after = filled(raised());
  // The smallest panel job has its own minimum, which a small change in the list doesn't move.
  // Nor does a text whose only prices sit in a part that is left out today.
  const moves = (text: string) => /\{\{(?!ppfpanels|\/)/.test(settled(text));
  for (const [path, text] of priced) if (moves(text)) assert.notEqual(after.get(path), before.get(path), path);
  assert.ok(priced.some(([path]) => path.endsWith("/en")) && priced.some(([path]) => path.endsWith("/ar")));

  const source = raised();
  assert.equal(fillText("{{price:insta-finish-spray-wax}}", source), "QAR 52");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax}}" }, source).ar, "٥٢ ر.ق");
  assert.equal(fillText({ ar: "{{price:insta-finish-spray-wax|latn}}" }, source).ar, "52 ر.ق");
  assert.equal(fillText("{{ppf:pro.front-end}} / {{ppfnum:pro.full-body.suv}}", source), "QAR 1,007 / 5,407");
  // VORQN is 80% of the VTEK row it is priced as, in whole riyals.
  assert.equal(fillText("{{ppf:armor.front-end}} / {{ppfpanels:armor}}", source), "QAR 805 / QAR 400");
  assert.equal(fillText({ ar: "{{ppf:armor-x.full-body.sedan}}{{in:VTEK}} متوفر{{/in}}{{out:VTEK}} غير متوفر{{/out}}" }, source).ar, `٤٬٣٢٥ ر.ق${VTEK_OUT ? " غير متوفر" : " متوفر"}`);
  assert.equal(fillText("{{in:VORQN}}in{{/in}}{{out:VORQN}}out{{/out}}", source), "in");
  // A price inside a part that is kept is still filled, and VTEK's own prices keep working for the UAE.
  assert.equal(fillText("{{out:VTEK}}x{{/out}}{{in:VTEK}}y{{/in}} {{ppfnum:pro-plus.front-end}}", source), `${VTEK_OUT ? "x" : "y"} 1,207`);
  assert.equal(fillText("{{ppfdate:month}}", source), "March 2027");
  assert.equal(fillText({ ar: "{{range:autotriz-revo-ceramic-coating,autotriz-3d-matrix-ultra|latn|sep= إلى |unit=ريالاً}}" }, source).ar, "257 إلى 287 ريالاً");
  assert.equal(fillText("{{min:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{max:autotriz-heavy-cut-901,autotriz-power-cut-701}} {{num:getsun-tire-shine}}", source), "QAR 137 QAR 287 22");
});

test("no token is left, and a missing price reads as price on request", () => {
  const nothing: PriceSource = { products: [], ppfPrices: { rows: [] } };
  for (const source of [CODE, raised(), nothing]) {
    for (const [path, text] of filled(source)) assert.doesNotMatch(text, /\{\{|\}\}|Infinity|NaN|undefined|\bnull\b/, path);
    const llms = buildLlms(source);
    for (const file of ["llmsTxt", "llmsFullTxt"] as const) assert.doesNotMatch(llms[file], /\{\{|\}\}|Infinity|NaN|undefined/, file);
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
