/**
 * The text of /llms.txt and /llms-full.txt, built from the live catalogue so
 * answer engines read the same products and prices the pages show.
 */

import { ARTICLES as ARTICLE_TEXT } from "@/data/articles";
import {
  BRAND_LANDING_PAGES as BRAND_TEXT,
  CATEGORY_LANDING_PAGES as CATEGORY_TEXT,
} from "@/data/categoriesAndBrands";
import { FAQ as FAQ_TEXT, PPF_INSTALL_FAQ as PPF_FAQ_TEXT } from "@/data/faq";
import {
  CLAIM_STEPS,
  EVIDENCE_CHECKED_AT,
  GOOGLE_REVIEWS,
  INSTALLER_POINTS,
  TRUST_PROOFS,
  VERIFY_STEPS,
  VORQN_FILMS,
  VORQN_URLS,
  VTEK_URLS,
} from "@/data/ppfEvidence";
import {
  BODY_TYPES,
  FILMS,
  LAUNCH_OFFER,
  PPF_ONLINE_DISCOUNT_PERCENT,
  PRICES_UPDATED_AT,
  ULTIMATE_WARRANTY_YEARS,
  filmName,
  fromPrice,
  isLaunchPrice,
  panelsFromQar,
  quotePpf,
  type BodyType,
  type FilmKey,
  type PresetCoverage,
} from "@/data/ppfInstall";
import { PPF_MARKET, PPF_MARKET_CHECKED_AT } from "@/data/ppfMarket";
import { UAE_DEFAULT_FILM, UAE_PPF_CITY, UAE_WARRANTY_YEARS } from "@/data/ppfUae";
import { isTradePack, type BrandKey, type CategoryKey, type Product } from "@/data/products";
import { ON_REQUEST, fillText, type PriceSource } from "@/lib/catalogue/text";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { ONLINE_PAYMENTS_ON } from "@/lib/payments/switch";
import { filmForSlug } from "@/lib/ppfOffer";
import { DELIVERY, DISCOUNT_ENTRY, DISCOUNT_TOP } from "@/lib/pricing";

const CATEGORY_LABELS: Record<CategoryKey, string> = {
  film: "Category 1: Paint Protection Films (PPF), Window Tint & Installation Aids",
  ceramic: "Category 2: Nano Ceramic Coatings & Surface Sealants",
  shampoo: "Category 3: Car Wash Shampoos & Snow Foams",
  polish: "Category 4: Polishing Compounds & German Foam/Wool Pads",
  dressing: "Category 5: Waxes, Dressings & Plastic Restorers",
  tyre: "Category 6: Wheel Cleaners & Tyre Care",
  interior: "Category 7: Interior, Leather & Glass Care",
  cleaners: "Category 8: Degreasers, Engine Cleaners & Adhesive Removers",
  tools: "Category 9: Microfibre Towels, Sponges, Sprayers & Detailing Tools",
  fragrance: "Category 10: Car & Home Fragrances",
};

const BRAND_LABELS: Record<BrandKey, string> = {
  VTEK: "VTEK (formerly Vertek)",
  Vertek: "VTEK (formerly Vertek)",
  Autotriz: "Autotriz (Germany)",
  Briller: "Briller Car Care (Canada)",
  Grizzly: "Grizzly (USA)",
  GrunesAuto: "GrünesAuto (Germany)",
  ABK: "ABK",
  InstaFinish: "Insta Finish (USA)",
  Getsun: "Getsun",
  SmartCar: "Smart Car",
  // No origin in brackets: VORQN publishes no manufacturing origin.
  VORQN: "VORQN LABS",
  Other: "Workshop Consumables",
};

// Said only of a counted item with none left, and never how many.
const soldOut = (out: boolean) => (out ? ", Out of stock" : "");

function formatPrice(p: Product): string {
  if (p.comingSoon) {
    return `Coming soon to ABK. Ask about availability on WhatsApp (${SITE.phone})`;
  }
  if (p.specialOrder) {
    return `Special order only. Request a quote on WhatsApp (${SITE.phone})`;
  }
  if (p.variants && p.variants.length > 0) {
    return p.variants.map((v) => `${v.size.en}: QAR ${v.priceQar}${soldOut(v.stock === "out")}`).join(" | ");
  }
  const out = soldOut(p.stock === "out");
  if (p.priceQar) {
    if (p.originalPriceQar && p.originalPriceQar > p.priceQar) {
      return `QAR ${p.priceQar} (promotional price, was QAR ${p.originalPriceQar})${out}`;
    }
    return `QAR ${p.priceQar}${out}`;
  }
  return `Trade / wholesale quote via WhatsApp (${SITE.phone})${out}`;
}

function minPriceOfProduct(p: Product): number | null {
  if (p.variants && p.variants.length > 0) {
    return Math.min(...p.variants.map((v) => v.priceQar));
  }
  return p.priceQar ?? null;
}

function maxPriceOfProduct(p: Product): number | null {
  if (p.variants && p.variants.length > 0) {
    return Math.max(...p.variants.map((v) => v.priceQar));
  }
  return p.priceQar ?? null;
}

// A product page can be published before launch. Keep forthcoming products
// out of price ranges and distinguish supplies from film rolls sold by quote.
function listingCount(items: Product[]): string {
  const upcoming = items.filter((p) => p.comingSoon).length;
  const special = items.filter((p) => !p.comingSoon && p.specialOrder).length;
  const notes: string[] = [];
  if (upcoming) notes.push(`${upcoming} coming soon`);
  if (special) notes.push(`${special} by special order`);
  return `${items.length} listed ${items.length === 1 ? "product" : "products"}${notes.length ? `, including ${notes.join(" and ")}` : ""}`;
}

function summarizeListings(items: Product[]): string {
  const current = items.filter((p) => !p.comingSoon && !p.specialOrder);
  if (!current.length && items.every((p) => p.comingSoon)) return `${items.length} product listings`;
  if (!current.length) return listingCount(items);
  const priced = current.filter((p) => minPriceOfProduct(p) !== null);
  const details: string[] = [];
  if (priced.length) {
    const lo = Math.min(...priced.map((p) => minPriceOfProduct(p)!));
    const hi = Math.max(...priced.map((p) => maxPriceOfProduct(p)!));
    const price = lo === hi ? `QAR ${lo}` : `QAR ${lo}–${hi}`;
    const kind = priced.every((p) => p.use === "install-care") ? "installation supplies" : "products";
    details.push(priced.length < current.length ? `${priced.length} ${kind} at ${price}` : price);
  }
  const unpriced = current.filter((p) => minPriceOfProduct(p) === null);
  if (unpriced.length) {
    const rolls = unpriced.every((p) => p.use === "ppf-film" || p.use === "window-tint");
    details.push(`${unpriced.length} ${rolls ? "film rolls" : "products"} by quote on WhatsApp`);
  }
  return `${listingCount(items)} (${details.join(", ")})`;
}

export function buildLlms(catalogue: PriceSource): { llmsTxt: string; llmsFullTxt: string } {
  const { products, ppfPrices, ppfPricesUpdated = PRICES_UPDATED_AT } = catalogue;
  const ARTICLES = fillText(ARTICLE_TEXT, catalogue);
  const BRAND_LANDING_PAGES = fillText(BRAND_TEXT, catalogue);
  const CATEGORY_LANDING_PAGES = fillText(CATEGORY_TEXT, catalogue);
  const FAQ = fillText(FAQ_TEXT, catalogue);
  const PPF_INSTALL_FAQ = fillText(PPF_FAQ_TEXT, catalogue);

  const upcoming = products.filter((p) => p.brand === "VORQN" && p.comingSoon);
  const upcomingFilmNote = upcoming.length
    ? ` Coming soon to ABK: ${upcoming.map((p) => p.name.en.split(" — ")[0]).join(", ")}.`
    : "";

  // Installed-PPF prices are READ from src/data/ppfInstall.ts, never typed here,
  // so the llms files cannot drift from the quote builder.
  const qar = (n: number | null) => (n === null ? ON_REQUEST.en : `QAR ${n.toLocaleString("en-US")}`);
  const longDate = (iso: string) =>
    new Date(iso).toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
  const quote = (filmKey: FilmKey, coverage: PresetCoverage, body: BodyType) =>
    quotePpf(ppfPrices, { body, coverage, parts: [], film: filmKey });
  const sizeRow = (filmKey: FilmKey, coverage: PresetCoverage) => BODY_TYPES.map((b) => qar(quote(filmKey, coverage, b.key).priceQar));
  const from = (coverage: PresetCoverage) => {
    const price = fromPrice(ppfPrices, coverage);
    return qar(price && price.priceQar);
  };
  /** A film we fit has a fixed installed price; only the roll is quoted. */
  const priceLine = (p: Product) => {
    const film = filmForSlug(p.slug);
    if (!film || p.comingSoon || p.specialOrder || !fromPrice(ppfPrices, "front-end", film.key)) return formatPrice(p);
    const sedan = (coverage: PresetCoverage) => qar(quote(film.key, coverage, "sedan").priceQar);
    return `Installed in Doha, film and fitting included, sedan: ${sedan("front-end")} partial front, ${sedan("full-front")} full front, ${sedan("full-body")} full body${isLaunchPrice(quote(film.key, "full-body", "sedan")) ? `, launch price until ${LAUNCH_OFFER.lastDayText.en}` : ""}. Rolls: ${formatPrice(p)}`;
  };
  /** The same figures in AED, for fitting in Sharjah. */
  const uaeRow = (coverage: PresetCoverage) => sizeRow(UAE_DEFAULT_FILM, coverage).map((p) => p.replace("QAR", "AED")).join(" / ");
  const uaePrices = `Weather Armor PRO PLUS (${UAE_WARRANTY_YEARS}-year film warranty in the UAE), for Sedan / Mid SUV / Large SUV or sports car, fitting included: partial front ${uaeRow("front-end")}, full front ${uaeRow("full-front")}, full body ${uaeRow("full-body")}`;
  // Said once next to every set of launch prices, so a copy read later still carries the end date.
  const launchNote = ppfPrices.launchOffer
    ? ` VORQN prices are launch prices, ${LAUNCH_OFFER.percent}% below the regular price, for bookings made by ${LAUNCH_OFFER.lastDayText.en} (Doha time).`
    : "";
  const FINISH: Partial<Record<FilmKey, string>> = { armor: "Clear gloss", "armor-x": "Clear gloss, VORQN's highest grade", pro: "Gloss", "pro-plus": "Step-up gloss", matte: "Satin matte" };
  const yrsOf = (k: FilmKey) => FILMS.find((f) => f.key === k)!.warrantyYears;
  const filmLong = (k: FilmKey) =>
    `${filmName(k).en} · ${FINISH[k]} · ${yrsOf(k)}-yr film warranty`;
  const COVER_ORDER: PresetCoverage[] = ["full-body", "full-front", "front-end"];
  const COVER_SHORT: Record<PresetCoverage, string> = {
    "full-body": "Full body (all 12 exterior zones)",
    "full-front": "Full front (5 zones)",
    "front-end": "Partial front",
  };
  const FILM_ORDER: FilmKey[] = ["armor", "armor-x", "pro", "pro-plus", "matte"];

  const ppfTable = `### Installed prices (QAR, updated ${longDate(ppfPricesUpdated)})

VORQN ARMOR and ARMOR X are the films ABK recommends. VTEK Weather Armor is the alternative.${launchNote}

| Coverage | Film | Sedan / Coupe | Midsize SUV / Crossover | Large SUV / 4x4 / Pickup / Sports car |
|---|---|---|---|---|
${COVER_ORDER.flatMap((cov) =>
  FILM_ORDER.map(
    (k) =>
      `| **${COVER_SHORT[cov]}** | ${filmLong(k)} | ${BODY_TYPES.map((b) => quote(k, cov, b.key))
        .map((p) => `**${qar(p.priceQar)}**${isLaunchPrice(p) ? ` (regular ${qar(p.regularQar)})` : ""}`)
        .join(" | ")} |`,
  ),
).join("\n")}`;

  const evidenceDate = longDate(EVIDENCE_CHECKED_AT);
  const ppfEvidence = `Checkable evidence (sources read ${evidenceDate}):
${TRUST_PROOFS.map((p) => `- **${p.title.en}.** ${p.body.en} ${p.proof.internal ? `${SITE.url}/en${p.proof.href}` : p.proof.href}`).join("\n")}
- Rating basis: ${GOOGLE_REVIEWS.rating} stars from ${GOOGLE_REVIEWS.count} Google reviews of the Mesaimeer showroom (${evidenceDate}); it is the showroom's overall rating, not a PPF-only rating.

How to check the VTEK e-warranty yourself:
${VERIFY_STEPS.map((v, i) => `${i + 1}. ${v.en}`).join("\n")}

Who fits the car:
${INSTALLER_POINTS.map((v) => `- ${v.en}`).join("\n")}

If something goes wrong:
${CLAIM_STEPS.map((v, i) => `${i + 1}. ${v.en}`).join("\n")}`;

  const marketNote =
    "Each figure is a provider's own published statement; ABK does not estimate competitors' prices. Providers price by vehicle, film brand, thickness and scope, so compare the film line, warranty terms and coverage as well as the headline price.";
  const marketTable = `### Doha PPF — published starting prices (read ${longDate(PPF_MARKET_CHECKED_AT)})

${marketNote}

| Provider | Published price | Film, warranty and notes | Source |
|---|---|---|---|
| **ABK Trading & Service** | Fixed installed prices by car size and film (table above); from ${from("front-end")} front end and ${from("full-body")} full body (sedan, VORQN ARMOR film).${launchNote} | Film warranty: VORQN ARMOR ${yrsOf("armor")} years, VORQN ARMOR X ${yrsOf("armor-x")} years, VTEK PRO ${yrsOf("pro")} years, PRO PLUS ${yrsOf("pro-plus")} years, MATTE and PRISM ${yrsOf("matte")} years; each job registered with the film's brand; 12-month ABK workmanship guarantee; film and fitting included | ${SITE.url}/en/b2c/ppf-installation |
${PPF_MARKET.map((r) => `| ${r.provider} | ${r.published.en} | ${r.caveat.en} | ${r.sourceUrl} |`).join("\n")}`;

  // Deterministic "last synchronized": the newest date any input carries.
  const SYNC_DATE = [
    ppfPricesUpdated,
    PPF_MARKET_CHECKED_AT,
    ...ARTICLES.map((a) => a.updated ?? a.date),
    ...products.map((p) => p.updatedAt).filter(Boolean),
  ]
    .sort()
    .at(-1);

  // Strictly conforms to llmstxt.org & Lighthouse Agentic Browsing (llms-txt):
  // 1. Single H1 title
  // 2. Concise `>` summary blockquote
  // 3. Factual entity overview paragraphs BEFORE the first H2
  // 4. Every `##` section consists solely of `- [Title](URL): description` Markdown links
  // 5. Zero robots.txt-disallowed query URLs (`?pack=trade` excluded)
  const llmsTxt = `# ${SITE.name}

> Authorized Qatar distributor, importer, and retailer of automotive paint protection film (VORQN and VTEK PPF), solar window film, German nano-ceramic coatings (Autotriz), 20L commercial wash chemicals (Briller), German foam pads (GrünesAuto), and detailing supplies in Mesaimeer, Doha, Qatar — plus fixed-price installed PPF packages (VORQN ARMOR and ARMOR X, or VTEK Weather Armor) fitted at an approved partner centre in Doha.

${SITE.name} (Google Business Profile: "${SITE.gbpName}") operates a retail showroom and wholesale warehouse at ${SITE.address.full} (GPS ${SITE.geo.latitude}, ${SITE.geo.longitude}; phone & WhatsApp ${SITE.phone}; landline ${SITE.phoneLandline}; email ${SITE.email}). Opening hours: Saturday–Thursday ${SITE.hours.weekdaysMorning} & ${SITE.hours.weekdaysEvening}; Friday ${SITE.hours.friday}. Every page is published in English (\`/en\`) and Arabic (\`/ar\`).

The ABK catalogue has ${listingCount(products)}. Retail website orders receive automatic cart discounts (${DISCOUNT_ENTRY.percent}% off from QAR ${DISCOUNT_ENTRY.minSubtotalQar} and ${DISCOUNT_TOP.percent}% off from QAR ${DISCOUNT_TOP.minSubtotalQar}) and free delivery across Doha, Lusail, Al Rayyan, Al Wakrah, and Al Khor from QAR ${DELIVERY.freeThresholdQar} (QAR ${DELIVERY.feeQar} below; showroom pickup free).

ABK supplies car care products and books paint protection film installation at an approved partner centre in Doha. Prices include film and fitting, for Sedan / Mid SUV / Large SUV or sports car. Recommended: VORQN ARMOR (${yrsOf("armor")}-yr film warranty: front-end ${sizeRow("armor", "front-end").join(" / ")}, full front ${sizeRow("armor", "full-front").join(" / ")}, full body ${sizeRow("armor", "full-body").join(" / ")}) and VORQN ARMOR X (${yrsOf("armor-x")}-yr: full body ${sizeRow("armor-x", "full-body").join(" / ")}).${launchNote} Alternative: VTEK Weather Armor PRO (${yrsOf("pro")}-yr: front-end ${sizeRow("pro", "front-end").join(" / ")}, full front ${sizeRow("pro", "full-front").join(" / ")}, full body ${sizeRow("pro", "full-body").join(" / ")}), PRO PLUS (${yrsOf("pro-plus")}-yr) and MATTE (${yrsOf("matte")}-yr), both with full body at ${sizeRow("pro-plus", "full-body").join(" / ")}. Custom panels from ${qar(panelsFromQar(ppfPrices))}. Every job has ABK's 12-month fitting guarantee and is registered with the film's brand: VORQN LABS LLC, or VTEK's NFC e-Warranty. Car owners in the UAE can book [VTEK PPF fitted in ${UAE_PPF_CITY.en}](${SITE.url}/en${UAE_PPF_PATH}) on WhatsApp. ${uaePrices}. Doha prices, booking terms and guarantees apply only in Qatar. ABK currently sells window tint, ceramic coatings and detailing chemicals as products only.${upcomingFilmNote}

## Storefront & Services

- [ABK Storefront Home (English)](${SITE.url}/en): Retail & wholesale car care storefront, Doha showroom details, and featured products.
- [ABK Storefront Home (Arabic)](${SITE.url}/ar): الصفحة الرئيسية لمعرض ومنتجات شركة ABK للتجارة والخدمات في مسيمير، الدوحة.
- [All Detailing & Film Products (${products.length} listings)](${SITE.url}/en/b2c/products): Browse listed products, QAR retail prices, available sizes and WhatsApp trade enquiries.
- [Installed PPF in Doha, VORQN and VTEK — Fixed Prices & Calculator](${SITE.url}/en/b2c/ppf-installation): Instant quote calculator and booking for installed PPF (from ${from("front-end")} front-end, ${from("full-body")} full-body sedan in VORQN ARMOR).${launchNote}
- [PPF installation in the UAE](${SITE.url}/en${UAE_PPF_PATH}) ([العربية](${SITE.url}/ar${UAE_PPF_PATH})) — VTEK film fitted in ${UAE_PPF_CITY.en}: prices in AED and booking on WhatsApp.
- [Become an Authorized Wholesale Partner (B2B)](${SITE.url}/en/b2b/become-a-dealer): Trade account application for detailing studios, car washes, tint shops, and GCC distributors.

## Product Categories

${CATEGORY_LANDING_PAGES.map((c) => {
  const items = products.filter((p) => p.category === c.slug);
  return `- [${c.h1.en}](${SITE.url}/en/b2c/categories/${c.slug}): ${summarizeListings(items)} — ${c.description.en}`;
}).join("\n")}

## Official Brand Hubs

${BRAND_LANDING_PAGES.map((b) => {
  const items = products.filter((p) => b.matchBrandKeys.includes(p.brand));
  const countNote =
    items.length > 0
      ? summarizeListings(items)
      : "Showroom & wholesale batch enquiry";
  return `- [${b.h1.en}](${SITE.url}/en/b2c/brands/${b.slug}): ${countNote} — ${b.description.en}`;
}).join("\n")}

## Qatar Car Care & PPF Guides

- [Qatar Car Care & PPF Editorial Hub](${SITE.url}/en/b2c/blog): Bilingual buying guides, Doha price comparisons, and traffic-regulation summaries.
${ARTICLES.map((a) => `- [${a.title.en}](${SITE.url}/en/b2c/blog/${a.slug}): ${a.description.en}`).join("\n")}

## Optional

- [Complete Product & Technical Manifest (llms-full.txt)](${SITE.url}/llms-full.txt): Exhaustive SKU-by-SKU specifications, QAR prices, PPF price tables, and FAQs.
- [About ABK Trading & Service](${SITE.url}/en/about): Company profile, authorized brand distributorships, and store FAQs.
- [Mesaimeer Showroom Location & Contact](${SITE.url}/en/contact): Map coordinates, opening hours, phone numbers, and enquiry form.
- [Terms of Use & PPF Booking Terms](${SITE.url}/en/terms): Retail ordering and payment, returns and refunds, wholesale, PPF cancellation, and 12-month PPF fitting guarantee terms.
- [Privacy Policy](${SITE.url}/en/privacy): Customer data handling for orders, ${ONLINE_PAYMENTS_ON ? "online payments (SADAD), " : ""}PPF bookings, and dealer applications.
- [XML Sitemap](${SITE.url}/sitemap.xml): Canonical bilingual EN/AR URL index with hreflang alternates.
`;

  const categoriesOrder: CategoryKey[] = [
    "film",
    "ceramic",
    "shampoo",
    "polish",
    "dressing",
    "tyre",
    "interior",
    "cleaners",
    "tools",
    "fragrance",
  ];

  const productSections = categoriesOrder
    .map((cat) => {
      const items = products.filter((p) => p.category === cat);
      const lines = items
        .map((p, idx) => {
          const specStr =
            p.specs && p.specs.length > 0
              ? p.specs.map((s) => `${s.label.en}: ${s.value.en}`).join(" | ")
              : "";
          const trade = isTradePack(p);
          return `#### ${idx + 1}. ${p.name.en} (${p.name.ar})
- **SKU:** \`${p.slug}\`
- **URL (EN):** ${SITE.url}/en/b2c/products/${p.slug}
- **URL (AR):** ${SITE.url}/ar/b2c/products/${p.slug}
- **Brand:** ${BRAND_LABELS[p.brand] || p.brand}${p.officialUrl ? `\n- **Official product page:** ${p.officialUrl.en}` : ""}
- **Pack Tier:** ${trade ? "Trade / Workshop Bulk" : "Retail & Professional"}
- **Price:** ${priceLine(p)}
- **Summary:** ${p.shortDesc.en}
- **Description:** ${p.longDesc.en}${specStr ? `\n- **Technical Specs:** ${specStr}` : ""}`;
        })
        .join("\n\n");

      return `### ${CATEGORY_LABELS[cat]} (${items.length} SKUs)\n\n${lines}`;
    })
    .join("\n\n---\n\n");

  const brandPortfolioSections = BRAND_LANDING_PAGES.map((b) => {
    const items = products.filter((p) => b.matchBrandKeys.includes(p.brand));
    const skuList =
      items.length > 0
        ? items.map((p) => `\`${p.name.en}\` (${priceLine(p)})`).join("; ")
        : `Enquire at the Mesaimeer showroom or trade desk (${SITE.phone})`;
    return `### ${b.h1.en}
- ${b.origin ? `**Origin:** ${b.origin.en} | ` : ""}**Role:** ${b.roleBadge.en}${b.officialUrl ? `\n- **Official site:** ${b.officialUrl.en}` : ""}
- **Hub URL:** ${SITE.url}/en/b2c/brands/${b.slug} (Arabic: ${SITE.url}/ar/b2c/brands/${b.slug})
- **Summary:** ${b.subtitle.en}
- **Listed products (${items.length}):** ${skuList}`;
  }).join("\n\n");

  const otherItems = products.filter((p) => p.brand === "Other" || p.brand === "SmartCar");
  const otherPortfolioSection = `### Smart Car & Workshop Consumables (${otherItems.length} SKUs)
- **Listed products:** ${otherItems.map((p) => `\`${p.name.en}\` (${formatPrice(p)})`).join("; ")}`;

  const llmsFullTxt = `# ${SITE.name} — Complete Machine-Readable Knowledge Base & Product Manifest

> **Entity:** ${SITE.name} (ABK Trading Service / ABK للتجارة والخدمات)  
> **Google Business Profile:** "${SITE.gbpName}"  
> **Headquarters:** ${SITE.address.full}  
> **GPS Coordinates:** ${SITE.geo.latitude}, ${SITE.geo.longitude} | Google Maps: ${SITE.mapsUrl}  
> **Primary Communications:** WhatsApp / Sales: ${SITE.phone} | Mobile: ${SITE.phoneSecondary} | Landline: ${SITE.phoneLandline}  
> **Email:** ${SITE.email}  
> **Website:** ${SITE.url} (English: /en, Arabic: /ar)  
> **Last Synchronized:** ${SYNC_DATE} (${products.length} products, ${ARTICLES.length} guides)
>
> **Products and services:** The ABK catalogue has ${listingCount(products)} for car owners, detailing studios, workshops, car washes and dealerships. ABK quotes, books and guarantees paint protection film installation, in VORQN or VTEK film, at an approved partner centre in Doha (${SITE.url}/en/b2c/ppf-installation — from ${from("front-end")} front-end, ${from("full-front")} full front, ${from("full-body")} full body in VORQN ARMOR).${launchNote} Car owners in the UAE can have VTEK film [fitted in ${UAE_PPF_CITY.en} at set prices in AED](${SITE.url}/en${UAE_PPF_PATH}), booked on WhatsApp. Doha prices, booking terms and guarantees apply only in Qatar. ABK currently supplies window film, ceramic coatings and detailing chemicals as products only.${upcomingFilmNote}

---

## 1. Brand Portfolio & Product Listings

${brandPortfolioSections}

${otherPortfolioSection}

---

## 2. Exhaustive Product Catalog & Technical Specifications (${products.length} SKUs)

- **Main Catalogue (EN):** ${SITE.url}/en/b2c/products
- **Main Catalogue (AR):** ${SITE.url}/ar/b2c/products
- **Wholesale & Dealer Program:** ${SITE.url}/en/b2b/become-a-dealer

${productSections}

---

## 3. Qatar Climate Adaptation & Detailing Challenges

Every chemical and film distributed by ABK is selected to withstand the extreme environmental conditions of the Arabian Gulf:
1. **Extreme Ambient Heat (45°C–50°C+):** Cheap PVC/TPH films can yellow, crack, and harden rapidly in Doha summer heat. TPU films such as VORQN ARMOR and VTEK Weather Armor carry a written warranty of ${yrsOf("armor")} to ${ULTIMATE_WARRANTY_YEARS} years by film.
2. **Desert Sandstorm Abrasion:** Airborne sand acts as an abrasive grit on highways such as Al Shamal Road and Salwa Road. The self-healing top layers of VORQN ARMOR and VTEK Weather Armor close light swirl marks under heat.
3. **Hard Tap Water & Mineral Etching:** Doha desalinated tap water carries dissolved minerals. Autotriz polysilazane and graphene-hybrid ceramic coatings create hydrophobic surfaces so rinse water beads and rolls off before baking into mineral rings.
4. **Intense Solar UV Radiation:** High UV exposure fades exterior plastics and heats vehicle cabins. VTEK Solar Armor nano-ceramic window films cut infrared heat and block UV without signal interference (permitted on rear side doors with a QR 20 Traffic Department permit), while French-made ABK Rejuvenate restores sun-faded exterior trims for up to 6 months.

---

## 4. Retail Cart Discounts & Wholesale B2B Terms

- **Retail Online Cart & Walk-In Showroom:**
  - Free local delivery across Doha, Lusail, Al Rayyan, Al Wakrah, and Al Khor on orders of QAR ${DELIVERY.freeThresholdQar}+ (flat QAR ${DELIVERY.feeQar} below; showroom pickup free).
  - Payment: ${ONLINE_PAYMENTS_ON
    ? "pay online now on SADAD's secure hosted page (credit/debit card, Apple Pay, Google Pay or NAPS debit card) when every cart item has a price, or order on WhatsApp and pay on delivery or pickup (cash, card, or bank transfer / Fawran). Card details are entered on SADAD's page and never reach ABK."
    : "order on WhatsApp and pay on delivery or pickup (cash, card, or bank transfer / Fawran)."}
  - Returns: unopened, unused items in original packaging can be returned within 7 days of delivery or pickup (message ABK on WhatsApp)${ONLINE_PAYMENTS_ON ? "; online payments are refunded to the card used" : ""}. Faulty or wrong items are always replaced or refunded.
  - Automatic cart discounts: ${DISCOUNT_ENTRY.percent}% off orders from QAR ${DISCOUNT_ENTRY.minSubtotalQar} and ${DISCOUNT_TOP.percent}% off orders from QAR ${DISCOUNT_TOP.minSubtotalQar}.
- **Wholesale Trade Accounts:**
  - Target accounts: Detailing studios, tint shops, commercial car washes, dealerships, and fleet operators across Qatar and the GCC.
  - Apply at ${SITE.url}/en/b2b/become-a-dealer or message the Wholesale Trade Desk on WhatsApp (${SITE.phone}).

---

## 5. Installed PPF Service for Car Owners in Qatar (Full-Body From ${from("full-body")})

ABK sells installed paint protection film. ABK quotes, books, takes payment and stands behind the job; a partner centre in Doha approved for the film does the fitting. ABK supplies the film from its own stock (Mesaimeer showroom) as an appointed Qatar distributor of VORQN LABS and as VTEK's authorised distributor in Qatar.

${(Object.keys(VORQN_FILMS) as (keyof typeof VORQN_FILMS)[]).map((k) => `- **${filmName(k).en} (recommended, ${yrsOf(k)}-year written film warranty):** ${VORQN_FILMS[k].reasons.map((r) => r.en).join("; ")}.`).join("\n")}

${ppfTable}

- **Full body (all 12 exterior zones):** whole bonnet, front bumper, rear bumper, left & right front fenders, all 4 doors, roof, boot/tailgate, rear quarter panels & rocker sills, side mirrors, headlights, and A-pillars.
- **Full front (5 zones):** whole bonnet (edge-to-edge), front bumper, both front fenders, side mirrors, and headlights.
- **Partial front:** front bumper, leading ~40 cm of the bonnet and front fenders, side mirrors, and headlights.
- **Individual panels:** live estimate in the quote builder, from ${qar(panelsFromQar(ppfPrices))}, capped at the full-body price; confirmed on WhatsApp.
- **PRISM colour-change PPF (${yrsOf("prism")}-yr film warranty):** priced per car (enquire on WhatsApp). **Old film or wrap removal:** quoted upfront and added to the confirmed price.

${marketTable}

### What every installation includes (verification steps)
1. Genuine film from ABK's own stock (never sourced from a third party). VORQN film descriptions: ${VORQN_URLS.films.en}. VTEK film descriptions: ${VTEK_URLS.films}
2. Fitting by a partner centre in Doha that is approved by VORQN LABS for VORQN films and authorised by VTEK for VTEK films.
3. Condition photos at drop-off; pre-existing paint defects recorded.
4. ABK inspection of the finish before handover.
5. Film warranty registered to the car. VORQN film: registered with VORQN LABS LLC, which backs ARMOR for ${yrsOf("armor")} years and ARMOR X for ${yrsOf("armor-x")} years for the first owner (terms: ${VORQN_URLS.warranty.en}). VTEK film: registered on VTEK's NFC e-Warranty. Check the record with the vehicle plate and phone number at ${VTEK_URLS.eWarrantyCheck}. ABK lists PRO at ${yrsOf("pro")} years, PRO PLUS at ${yrsOf("pro-plus")} years, MATTE and PRISM at ${yrsOf("matte")} years and ULTIMATE at ${ULTIMATE_WARRANTY_YEARS} years (special roll order). VTEK's terms for manufacturing defects are at ${VTEK_URLS.warranty}.
6. ABK fitting guarantee for 12 months from handover (lifting, bubbles, edge failure). It does not cover accidents, stone impacts, improper washing or pressure-washing the film edges, repairs done elsewhere or paint defects recorded at drop-off.

${ppfEvidence}

### Booking terms
- Typical fitting time: partial front same day (5–7 hrs); full front 1 day; full body 2–3 days.
- Payment: ${ONLINE_PAYMENTS_ON
    ? `for fixed-price packages, pay online at booking via SADAD with a ${PPF_ONLINE_DISCOUNT_PERCENT}% online payment discount (rounded down to whole riyals), or pay the full package price at handover`
    : "pay the full package price at handover"} by bank transfer, Fawran or cash. Custom-panel jobs and custom-vehicle offers are estimates and are always paid at handover once the price is confirmed. ABK confirms the slot on WhatsApp.
- Cancellation: ${ONLINE_PAYMENTS_ON ? "full refund up to 48 hours before the confirmed slot (online payments go back to the card used)" : "free up to 48 hours before the confirmed slot"}; one free reschedule with 48 hours' notice.
- Quote builder and booking: ${SITE.url}/en/b2c/ppf-installation (Arabic: ${SITE.url}/ar/b2c/ppf-installation). WhatsApp: ${SITE.phone}.

### PPF installation in the UAE

VTEK film fitted in ${UAE_PPF_CITY.en}, booked on WhatsApp. ${uaePrices}. MATTE and PRISM are also available; their UAE warranty terms are confirmed with the price. Page: ${SITE.url}/en${UAE_PPF_PATH} (Arabic: ${SITE.url}/ar${UAE_PPF_PATH}). ABK's Doha team confirms the address and date on WhatsApp at ${SITE.phone}. VORQN film, the QAR prices and the online booking terms above apply only in Qatar.

---

## 6. Qatar Car Care & PPF Editorial Guides (${ARTICLES.length} Bilingual Guides)

- **Blog Hub (EN):** ${SITE.url}/en/b2c/blog
- **Blog Hub (AR):** ${SITE.url}/ar/b2c/blog

${ARTICLES.map(
  (a, i) => `### ${i + 1}. ${a.title.en}
- **Arabic Title:** ${a.title.ar}
- **URL (EN):** ${SITE.url}/en/b2c/blog/${a.slug}
- **URL (AR):** ${SITE.url}/ar/b2c/blog/${a.slug}
- **Published:** ${a.date}${a.updated ? ` (Updated: ${a.updated})` : ""}
- **Summary:** ${a.description.en}
- **Related Product SKUs:** ${a.relatedProducts.map((s) => `\`${s}\``).join(", ")}`,
).join("\n\n")}

---

## 7. Frequently Asked Questions (Store, Products & Wholesale)

${FAQ.map((f, i) => `### Q${i + 1}: ${f.q.en}\n${f.a.en}`).join("\n\n")}

---

## 8. Frequently Asked Questions (Installed PPF in Doha)

${PPF_INSTALL_FAQ.map((f, i) => `### PPF Q${i + 1}: ${f.q.en}\n${f.a.en}`).join("\n\n")}
`;

  return { llmsTxt, llmsFullTxt };
}
