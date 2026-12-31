import { Suspense } from "react";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { ProductGrid } from "@/components/product/ProductGrid";
import { ProductGridView } from "@/components/product/ProductGridView";
import type { CardProduct } from "@/components/product/ProductCard";
import { WhyQatar } from "@/components/home/WhyQatar";
import { Link } from "@/i18n/navigation";
import { getCatalogue } from "@/lib/catalogue";
import { pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/constants";
import { breadcrumbJsonLd, itemListJsonLd } from "@/lib/jsonld";
import {
  BRAND_LANDING_PAGES,
  CATEGORY_LANDING_PAGES,
} from "@/data/categoriesAndBrands";
import {
  PACKS,
  getBrandsFor,
  getCategoriesFor,
  getProductsFor,
  isTradePack,
  type Product,
} from "@/data/products";

function toCardProduct(product: Product): CardProduct {
  const card: Partial<Product> = { ...product };
  delete card.longDesc;
  delete card.specs;
  return card as CardProduct;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: { absolute: t("b2cProductsTitle") },
    description: t("b2cProductsDescription"),
    ...pageMeta(locale as Locale, "/b2c/products"),
  };
}

export default async function B2cProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale, namespace: "Products" });
  const meta = await getTranslations({ locale, namespace: "Meta" });
  const eyebrows = await getTranslations({ locale, namespace: "Eyebrows" });

  // ItemList helps Google interpret this page as a catalogue rather than a
  // generic content page. `audience: "both"` and `audience: "b2c"` both
  // surface here — same items as the visible grid, but without the JS-only
  // filter state (which is irrelevant to crawlers).
  const { products, ppfPrices } = await getCatalogue();
  const audienceProducts = getProductsFor(products, "b2c");
  // The grid runs in the browser: no long descriptions or spec tables (neither is searched).
  const gridProducts = audienceProducts.map(toCardProduct);
  const itemListLd = itemListJsonLd({
    name: meta("b2cProductsTitle"),
    url: `${SITE.url}/${l}/b2c/products`,
    items: audienceProducts.map((p) => ({
      name: p.name[l],
      url: `${SITE.url}/${l}/b2c/products/${p.slug}`,
      image: p.images[0] ? `${SITE.url}${p.images[0]}` : undefined,
    })),
  });
  const crumbLd = breadcrumbJsonLd([
    { name: l === "ar" ? "الرئيسية" : "Home", url: `${SITE.url}/${l}` },
    { name: t("title"), url: `${SITE.url}/${l}/b2c/products` },
  ]);

  return (
    <Shell audience="b2c" locale={l}>
      <JsonLd id="ld-itemlist-b2c-products" data={itemListLd} />
      <JsonLd id="ld-b2c-products-crumb" data={crumbLd} />
      <PageHero
        compact
        eyebrow={eyebrows("products")}
        title={t("heading")}
        subtitle={t("subtitleB2c")}
      />
      <section className="pb-8 pt-3 sm:pt-10">
        <Container>
          <div>
            {/* The grid reads its filters from the URL (useSearchParams), which
                on a static route renders client-side. The fallback is the same
                grid, unfiltered and non-interactive, so the full catalogue is
                in the prerendered HTML and nothing shifts on hydration. */}
            <Suspense
              fallback={
                <ProductGridView
                  audience="b2c"
                  locale={l}
                  products={gridProducts}
                  ppfPrices={ppfPrices}
                  categories={getCategoriesFor(products, "b2c").map((key) => ({ key }))}
                  uses={[]}
                  brands={getBrandsFor(products, "b2c").map((key) => ({
                    key,
                    count: audienceProducts.filter((p) => p.brand === key).length,
                  }))}
                  packs={PACKS.map((key) => ({
                    key,
                    count: audienceProducts.filter((p) => isTradePack(p) === (key === "trade"))
                      .length,
                  }))}
                  filters={{ brand: "all", category: "all", use: "all", pack: "all" }}
                  retailTools={{ query: "", sort: "recommended", pricedOnly: false }}
                />
              }
            >
              <ProductGrid audience="b2c" locale={l} products={gridProducts} ppfPrices={ppfPrices} />
            </Suspense>
          </div>
        </Container>
      </section>
      <section className="border-t border-(--color-border-soft) py-8">
        <Container>
          <div className="grid gap-6 lg:grid-cols-2">
            <div>
              <h2 className="text-footnote font-bold uppercase tracking-[0.08em] text-(--color-text-muted)">
                {l === "ar" ? "تصفّح حسب الفئة في قطر" : "Browse by Category in Qatar"}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {CATEGORY_LANDING_PAGES.map((c) => (
                  <Link
                    key={c.slug}
                    href={`/b2c/categories/${c.slug}`}
                    className="inline-flex items-center rounded-pill border border-(--color-border) bg-(--color-surface) px-3.5 py-1.5 pointer-coarse:min-h-11 text-caption font-medium text-(--color-text) transition-colors hover:border-(--color-brand) hover:text-(--color-brand-deep)"
                  >
                    {c.h1[l]}
                  </Link>
                ))}
              </div>
            </div>
            <div>
              <h2 className="text-footnote font-bold uppercase tracking-[0.08em] text-(--color-text-muted)">
                {l === "ar" ? "تصفّح حسب العلامة التجارية" : "Browse by Official Brand"}
              </h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {BRAND_LANDING_PAGES.map((b) => (
                  <Link
                    key={b.slug}
                    href={`/b2c/brands/${b.slug}`}
                    className="inline-flex items-center rounded-pill border border-(--color-border) bg-(--color-surface) px-3.5 py-1.5 pointer-coarse:min-h-11 text-caption font-medium text-(--color-text) transition-colors hover:border-(--color-brand) hover:text-(--color-brand-deep)"
                  >
                    {b.h1[l]}
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </Container>
      </section>
      {/* Topical context block — gives Google + AI shopping engines the
          Qatar-climate signals (heat, sand, hard water, salt air) needed to
          rank this catalog page for unbranded queries like "car care
          products Qatar". Placed after the grid so users scan inventory
          first; depth content reinforces below. */}
      <WhyQatar />
    </Shell>
  );
}
