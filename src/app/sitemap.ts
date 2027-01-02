import type { MetadataRoute } from "next";
import { PRODUCT_DEFAULT_UPDATED_AT } from "@/data/products";
import { ARTICLES } from "@/data/articles";
import {
  BRAND_LANDING_PAGES,
  CATEGORY_LANDING_PAGES,
} from "@/data/categoriesAndBrands";
import { getCatalogue } from "@/lib/catalogue";
import { UAE_OFFER_UPDATED_AT } from "@/data/ppfUae";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { pageLanguages as languages } from "@/lib/seo";
import { routing } from "@/i18n/routing";

// Bump when static-page content meaningfully changes. Pinned (not `new Date()`)
// because sitemaps claiming lastmod=now on every URL at every build get their
// lastmod signals ignored by Google — same principle as product lastmods below.
// 2026-06-12: homepage moved from /{locale}/b2c to the locale root.
// 2026-08-22: storefront redesign rewrote every static page's copy + layout.
// 2026-09-03: updated telephone landline, refreshed packshots, catalog updates.
// 2026-09-22: B2C/B2B funnels redesign, WhatsApp order tray, dealer onboarding upgrade.
// 2026-09-24: shop-first homepage order, catalogue search/sort, retail cart
//             (the /b2c/cart checkout page is noindex and deliberately absent).
// 2026-10-17: removed 308-redirecting /b2b and /b2b/products URLs; added
//             dedicated SSG category and brand landing pages.
// 2026-10-20: every title and meta description rewritten to fit the SERP;
//             warranty copy reconciled (5-12 years by film).
// 2026-10-20: PPF installation page rebuilt around checkable evidence (VTEK
//             pages, e-warranty check, Google rating); PRO PLUS term aligned to
//             VTEK's chart (10 years). See marketing/seo/PPF-CLAIMS-EVIDENCE.md.
const STATIC_PAGES_UPDATED_AT = "2026-10-20";
// Pages whose own content changed after the date above; the rest keep it, since
// lastmod is only useful while it means the page itself changed.
// 2026-11-03: homepage stats replaced with checkable figures, guides section;
//             dealer page copy; PPF page evidence re-read, guides section.
const STATIC_PAGE_OVERRIDES: Record<string, string> = {
  // 2026-12-22: audit fixes across homepage (AR font/Footer/WhyQatar/messages),
  // about (AR photo alts), PPF installation (evidence/market/reviews/FAQ),
  // contact (Footer/AR copy), and terms (5% online PPF discount + VORQN LABS).
  // 2026-12-26: terms and PPF page state who covers the film warranty, and for how long;
  // contact page gained visiting/ordering facts, about page a "real shop" answer.
  // 2026-12-31: online payment switched off (src/lib/payments/switch.ts): the about FAQ,
  // PPF, contact, terms and privacy pages say how to pay without it.
  // 2027-01-01: VORQN ARMOR and ARMOR X are the main installed films (home, about, contact,
  // PPF, terms and privacy pages).
  // 2027-01-02: VORQN at one price with no offer; VTEK PPF temporarily out of stock in Qatar.
  "": "2027-01-02",
  "/about": "2027-01-02",
  "/b2c/ppf-installation": "2027-01-02",
  [UAE_PPF_PATH]: UAE_OFFER_UPDATED_AT,
  "/b2c/products": "2026-12-28",
  "/contact": "2027-01-01",
  "/terms": "2027-01-02",
  "/privacy": "2027-01-01",
  "/b2b/become-a-dealer": "2027-01-02",
};
// Category and brand hubs change on their own schedule; keep their lastmod
// separate so a hub edit doesn't claim the legal pages changed too.
// 2026-10-23: every hub gained a related-guides section.
// 2026-11-16: all active category and brand hubs audited and aligned with live SKU/price data; discontinued Sitrett hub removed (308-redirected).
const HUB_PAGES_UPDATED_AT = "2026-11-16";
// 2026-12-10: VORQN LABS hub added; its six films joined the film category.
// 2026-12-11: VORQN hub and its six film cards marked coming soon.
// 2026-12-22: VORQN PDF refinements, film/ceramic/VTEK/Autotriz copy & schema
//             fixes, and Grizzly hub cleanup (removed VTEK PPF strip, AR alt).
// 2027-01-01: VORQN ARMOR and ARMOR X on sale and fitted in Doha.
// 2027-01-02: VORQN at one price with no offer; VTEK PPF temporarily out of stock in Qatar.
const HUB_PAGE_OVERRIDES: Record<string, string> = {
  vorqn: "2027-01-02",
  film: "2027-01-02",
  vtek: "2027-01-02",
  ceramic: "2026-12-22",
  autotriz: "2026-12-22",
  grizzly: "2026-12-22",
  shampoo: "2026-12-26",
};

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products } = await getCatalogue();
  const base = SITE.url;
  const staticLastMod = new Date(STATIC_PAGES_UPDATED_AT);
  const hubLastMod = new Date(HUB_PAGES_UPDATED_AT);

  // `""` is the locale root (`/en`, `/ar`) — the B2C homepage renders there
  // directly (it previously lived at `/b2c`, which now 308s to the root).
  // Note: `/b2b` and `/b2b/products` permanently 308-redirect to `/b2c/products`
  // (see next.config.ts), so they are deliberately excluded from the sitemap.
  const staticPaths = [
    "",
    "/b2c/products",
    "/b2c/ppf-installation",
    UAE_PPF_PATH,
    "/b2c/blog",
    "/b2b/become-a-dealer",
    "/about",
    "/contact",
    "/privacy",
    "/terms",
  ];

  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    for (const path of staticPaths) {
      entries.push({
        url: `${base}/${locale}${path}`,
        lastModified: STATIC_PAGE_OVERRIDES[path]
          ? new Date(STATIC_PAGE_OVERRIDES[path])
          : staticLastMod,
        changeFrequency: "weekly",
        priority:
          path === ""
            ? 1.0
            : path === "/b2c/ppf-installation" || path === UAE_PPF_PATH
              ? 0.9
              : path === "/privacy" || path === "/terms"
                ? 0.3
                : 0.7,
        alternates: { languages: languages(path) },
      });
    }
    // Category landing pages (/b2c/categories/[category])
    for (const cat of CATEGORY_LANDING_PAGES) {
      const catPath = `/b2c/categories/${cat.slug}`;
      entries.push({
        url: `${base}/${locale}${catPath}`,
        lastModified: HUB_PAGE_OVERRIDES[cat.slug]
          ? new Date(HUB_PAGE_OVERRIDES[cat.slug])
          : hubLastMod,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages: languages(catPath) },
      });
    }
    // Brand landing pages (/b2c/brands/[brand])
    for (const brand of BRAND_LANDING_PAGES) {
      const brandPath = `/b2c/brands/${brand.slug}`;
      entries.push({
        url: `${base}/${locale}${brandPath}`,
        lastModified: HUB_PAGE_OVERRIDES[brand.slug]
          ? new Date(HUB_PAGE_OVERRIDES[brand.slug])
          : hubLastMod,
        changeFrequency: "weekly",
        priority: 0.85,
        alternates: { languages: languages(brandPath) },
      });
    }
    for (const p of products) {
      // Per-product lastmod: stable when the product hasn't changed,
      // bumps when `updatedAt` is updated in the data. Sitemaps that
      // claim `lastmod=now` on every URL get downgraded by Google.
      const productLastMod = new Date(
        p.updatedAt ?? PRODUCT_DEFAULT_UPDATED_AT,
      );
      // Canonical-only URLs. Products visible to BOTH audiences render at
      // /b2c/... and /b2b/... with near-identical content; the b2b copy
      // canonicalises to the b2c URL (see b2b/products/[slug]/page.tsx), so
      // only the b2c URL belongs in the sitemap — listing non-canonical URLs
      // makes Google flag "Duplicate, submitted URL not selected as canonical".
      const audiences =
        p.audience === "both" ? (["b2c"] as const) : ([p.audience] as const);
      for (const aud of audiences) {
        entries.push({
          url: `${base}/${locale}/${aud}/products/${p.slug}`,
          lastModified: productLastMod,
          changeFrequency: "monthly",
          priority: p.featured ? 0.8 : 0.6,
          // Image-sitemap entries: the product photos are what Google Images
          // ranks for "vertek ppf", "autotriz v-9" and similar queries.
          images: p.images.map((src) => `${base}${src}`),
          alternates: { languages: languages(`/${aud}/products/${p.slug}`) },
        });
      }
    }
    // Blog articles
    for (const article of ARTICLES) {
      entries.push({
        url: `${base}/${locale}/b2c/blog/${article.slug}`,
        lastModified: new Date(article.updated ?? article.date),
        changeFrequency: "monthly",
        priority: 0.7,
        alternates: { languages: languages(`/b2c/blog/${article.slug}`) },
      });
    }
  }

  return entries;
}
