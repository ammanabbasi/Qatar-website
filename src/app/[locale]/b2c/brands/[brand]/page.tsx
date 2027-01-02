import Image from "next/image";
import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { ChevronIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { ProductCard } from "@/components/product/ProductCard";
import { PpfInstallStrip } from "@/components/ppf/PpfInstallStrip";
import { RelatedGuides } from "@/components/blog/RelatedGuides";
import { relatedGuides } from "@/data/articles";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { Link } from "@/i18n/navigation";
import { isBrandOut } from "@/data/ppfInstall";
import { installHref } from "@/lib/ppfOffer";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/constants";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@/lib/jsonld";
import { WholesaleInquiryButton } from "@/components/wholesale/WholesaleInquiry";
import {
  BRAND_LANDING_PAGES,
  CATEGORY_LANDING_PAGES,
  getBrandLanding,
  getProductsByBrandLanding,
} from "@/data/categoriesAndBrands";

export const dynamicParams = false;

export async function generateStaticParams() {
  return BRAND_LANDING_PAGES.flatMap((b) =>
    routing.locales.map((locale) => ({ locale, brand: b.slug })),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; brand: string }>;
}) {
  const { locale, brand } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const raw = getBrandLanding(brand);
  if (!raw) return {};
  const data = fillText(raw, await getCatalogue());
  const l = (locale === "ar" ? "ar" : "en") as "en" | "ar";
  return {
    title: fitTitle(data.title[l]),
    description: clampDescription(data.description[l]),
    keywords: data.keywords[l],
    ...pageMeta(locale as Locale, `/b2c/brands/${data.slug}`),
  };
}

export default async function BrandLandingPage({
  params,
}: {
  params: Promise<{ locale: string; brand: string }>;
}) {
  const { locale, brand } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const raw = getBrandLanding(brand);
  if (!raw) notFound();
  const catalogue = await getCatalogue();
  const data = fillText(raw, catalogue);

  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale });
  const products = getProductsByBrandLanding(catalogue.products, data);
  const pageUrl = `${SITE.url}/${l}/b2c/brands/${data.slug}`;
  const brandLabel = t(`Brands.${data.brandKey}`);
  // The two brands whose film ABK has fitted; the other hubs name neither.
  const ppfBrand = data.slug === "vtek" ? "VTEK" : data.slug === "vorqn" ? "VORQN" : null;
  // A brand that is out of stock in Qatar can't be booked: its page offers the installation page, not its film.
  const bookBrand = ppfBrand && !isBrandOut(ppfBrand) ? ppfBrand : null;

  const itemListLd =
    products.length > 0
      ? itemListJsonLd({
          name: data.h1[l],
          url: pageUrl,
          items: products.map((p) => ({
            name: p.name[l],
            url: `${SITE.url}/${l}/b2c/products/${p.slug}`,
            image: p.images[0] ? `${SITE.url}${p.images[0]}` : undefined,
          })),
        })
      : null;

  const collectionLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${pageUrl}#collection`,
    name: data.h1[l],
    description: data.description[l],
    url: pageUrl,
    inLanguage: l === "ar" ? "ar-QA" : "en-QA",
    isPartOf: { "@id": `${SITE.url}#website` },
    about: {
      "@type": "Brand",
      name: brandLabel,
      ...(data.officialUrl ? { url: data.officialUrl[l] } : {}),
    },
    ...(itemListLd ? { mainEntity: { "@id": `${pageUrl}#itemlist` } } : {}),
  };

  const crumbLd = breadcrumbJsonLd([
    { name: t("Nav.home"), url: `${SITE.url}/${l}` },
    { name: t("Nav.products"), url: `${SITE.url}/${l}/b2c/products` },
    { name: brandLabel, url: pageUrl },
  ]);

  const faqLd = faqJsonLd(
    data.faqs.map((f) => ({
      question: f.q[l],
      answer: f.a[l],
    })),
  );

  const crumb = "tap-area text-caption text-white/60 transition-colors hover:text-white";

  return (
    <Shell audience="b2c" locale={l}>
      <JsonLd id={`ld-brand-collection-${data.slug}`} data={collectionLd} />
      {itemListLd ? <JsonLd id={`ld-brand-itemlist-${data.slug}`} data={itemListLd} /> : null}
      <JsonLd id={`ld-brand-crumb-${data.slug}`} data={crumbLd} />
      <JsonLd id={`ld-brand-faq-${data.slug}`} data={faqLd} />

      <PageHero
        eyebrow={data.eyebrow[l]}
        title={data.h1[l]}
        subtitle={data.subtitle[l]}
        compact
        breadcrumb={
          <nav aria-label={t("Nav.breadcrumb")}>
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href="/" className={crumb}>
                  {t("Nav.home")}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronIcon className="h-2.5 w-2.5 text-white/40 rtl:-scale-x-100" />
              </li>
              <li>
                <Link href="/b2c/products" className={crumb}>
                  {t("Nav.products")}
                </Link>
              </li>
              <li aria-hidden>
                <ChevronIcon className="h-2.5 w-2.5 text-white/40 rtl:-scale-x-100" />
              </li>
              <li className="text-caption text-white/90">{brandLabel}</li>
            </ol>
          </nav>
        }
      />

      <section className="py-8 sm:py-10">
        <Container>
          <div className="flex flex-col gap-8">
            {/* Brand Switcher Navigation */}
            <nav
              aria-label={t("Products.filterBrand")}
              // One swipeable row on phones, starting with "All" and the page you
              // are on, so the products are not pushed down by five rows of pills.
              className="hide-scrollbar flex items-center gap-2 max-sm:-mx-6 max-sm:-my-1 max-sm:overflow-x-auto max-sm:px-6 max-sm:py-1 sm:flex-wrap"
            >
              <Link
                href="/b2c/products"
                className="inline-flex h-11 shrink-0 items-center rounded-pill sm:pointer-fine:h-9 max-sm:-order-2 bg-(--color-surface) px-4 text-caption font-medium text-(--color-text-muted) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:text-(--color-text)"
              >
                {t("Products.filterAll")}
              </Link>
              {BRAND_LANDING_PAGES.map((b) => {
                const active = b.slug === data.slug;
                return (
                  <Link
                    key={b.slug}
                    href={`/b2c/brands/${b.slug}`}
                    aria-current={active ? "page" : undefined}
                    className={
                      active
                        ? "inline-flex h-11 shrink-0 items-center rounded-pill sm:pointer-fine:h-9 max-sm:-order-1 bg-(--color-ink) px-4 text-caption font-semibold text-white"
                        : "inline-flex h-11 shrink-0 items-center rounded-pill sm:pointer-fine:h-9 bg-(--color-surface) px-4 text-caption font-medium text-(--color-text-muted) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:text-(--color-text)"
                    }
                  >
                    {t(`Brands.${b.brandKey}`)}
                  </Link>
                );
              })}
            </nav>

            {ppfBrand ? (
              <PpfInstallStrip locale={l} ppfPrices={catalogue.ppfPrices} brand={ppfBrand} />
            ) : null}

            {products.length > 0 ? (
              <>
                <div className="flex items-center justify-between text-footnote text-(--color-text-muted)">
                  <span>{t("Products.count", { count: products.length })}</span>
                  <Link
                    href={`/b2c/products?brand=${data.brandKey}`}
                    rel="nofollow"
                    className="text-link font-medium"
                  >
                    {l === "ar"
                      ? "البحث والفرز في الكتالوج الكامل ←"
                      : "Search & sort in full catalogue →"}
                  </Link>
                </div>

                <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
                  {products.map((p, i) => (
                    <ProductCard
                      key={p.slug}
                      product={p}
                      locale={l}
                      audience="b2c"
                      eager={i < 2}
                      as="h2"
                    />
                  ))}
                </div>
              </>
            ) : (
              <div className="tile grid items-center gap-8 overflow-hidden p-6 sm:p-8 lg:grid-cols-12">
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-(--color-tile-dark) lg:col-span-5">
                  <Image
                    src="/brands/grizzly-group.webp"
                    alt={
                      l === "ar"
                        ? `مجموعة أفلام ومنتجات العناية بالسيارات من ${brandLabel} لدى ABK في الدوحة`
                        : `${brandLabel} automotive films and detailing range at ABK Doha`
                    }
                    fill
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
                <div className="flex flex-col gap-4 lg:col-span-7">
                  <span className="inline-flex w-fit items-center rounded-pill bg-(--color-brand)/12 px-3 py-1 text-caption font-bold uppercase tracking-wider text-(--color-brand-deep)">
                    {l === "ar" ? "الاستفسار عن التوفر وأسعار الجملة" : "Showroom & Trade Enquiry"}
                  </span>
                  <h2 className="text-title font-bold text-(--color-text)">
                    {l === "ar"
                      ? `اطلب عرض سعر ومخزون ${brandLabel} عبر واتساب`
                      : `Request ${brandLabel} Showroom Stock & Trade Pricing`}
                  </h2>
                  <p className="text-body text-(--color-text-muted)">
                    {l === "ar"
                      ? "توفر ABK للتجارة والخدمات منتجات ورولات Grizzly للمراكز والورش والأفراد من معرضنا في مسيمير، الدوحة. راسل فريق المبيعات عبر واتساب للتحقق من الأصناف المتوفرة حالياً والحصول على عرض سعر فوري."
                      : "ABK Trading & Service supplies Grizzly films and car care products to workshops, detailing studios, and car owners from our Mesaimeer showroom in Doha. Message our sales desk on WhatsApp to confirm current showroom availability and trade or retail pricing."}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    {/* A trade-pricing inquiry: opens the wholesale form
                        (company, address, products and quantities) first. */}
                    <WholesaleInquiryButton
                      subject={{ name: brandLabel, url: pageUrl }}
                      quantityMode="list"
                      retail={{ href: "/b2c/categories/film" }}
                      placement="wholesale_brand_page"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-pill bg-(--color-brand) px-6 text-footnote font-bold text-black transition-colors hover:bg-(--color-brand-hover)"
                    >
                      <WhatsAppIcon className="h-4 w-4 text-black" />
                      <span>
                        {l === "ar"
                          ? `استفسر عن ${brandLabel} عبر واتساب`
                          : `Enquire About ${brandLabel} on WhatsApp`}
                      </span>
                    </WholesaleInquiryButton>
                    <Link
                      href="/b2c/categories/film"
                      className="inline-flex h-11 items-center justify-center rounded-pill border border-(--color-border) bg-(--color-surface) px-5 text-footnote font-semibold text-(--color-text) transition-colors hover:bg-(--color-fill)"
                    >
                      {l === "ar" ? "تصفح أفلام الحماية" : "Browse PPF & Window Films"}
                    </Link>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Container>
      </section>

      {/* Brand Overview & FAQ */}
      <section className="border-t border-(--color-border-soft) py-12 sm:py-16">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-pill bg-(--color-fill) px-3 py-1 text-caption font-semibold text-(--color-text)">
                  {data.roleBadge[l]}
                </span>
                {data.origin ? (
                  <span className="text-caption text-(--color-text-muted)">
                    {l === "ar" ? `المنشأ: ${data.origin.ar}` : `Origin: ${data.origin.en}`}
                  </span>
                ) : null}
                {data.officialUrl ? (
                  <a href={data.officialUrl[l]} className="text-caption font-medium text-link">
                    {l === "ar" ? "الموقع الرسمي: " : "Official site: "}
                    <bdi dir="ltr">{new URL(data.officialUrl[l]).host}</bdi>
                  </a>
                ) : null}
              </div>
              <h2 className="text-title-sm font-semibold lg:text-title">
                {data.guideTitle[l]}
              </h2>
              <div className="mt-4 flex flex-col gap-4 text-body text-(--color-text-muted)">
                {data.guideParagraphs[l].map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/b2b/become-a-dealer"
                  className="inline-flex min-h-11 items-center rounded-pill py-2 sm:pointer-fine:min-h-10 bg-(--color-brand) px-5 text-footnote font-semibold text-(--color-ink) transition-colors hover:bg-(--color-brand-hover)"
                >
                  {l === "ar"
                    ? "كن موزعاً معتمداً أو اطلب تسعير جملة"
                    : "Apply for Wholesale / Dealer Account"}
                </Link>
                <Link
                  href={bookBrand === "VTEK" ? installHref("pro") : "/b2c/ppf-installation"}
                  className="inline-flex min-h-11 items-center rounded-pill py-2 sm:pointer-fine:min-h-10 bg-(--color-surface) px-5 text-footnote font-semibold text-(--color-text) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:bg-(--color-fill)"
                >
                  {l === "ar"
                    ? `احجز تركيب أفلام ${bookBrand ?? "الحماية"}${bookBrand ? " PPF" : ""} في الدوحة`
                    : `Book ${bookBrand ? `${bookBrand} ` : ""}PPF Installation in Doha`}
                </Link>
              </div>
            </div>

            <div>
              <h2 className="text-title-sm font-semibold">
                {l === "ar" ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
              </h2>
              <div className="mt-4 flex flex-col gap-3">
                {data.faqs.map((faq, idx) => (
                  <details
                    key={idx}
                    open={idx === 0}
                    className="tile group p-4"
                  >
                    <summary className="-my-3 flex cursor-pointer py-3 list-none items-center justify-between gap-3 text-footnote font-semibold text-(--color-text)">
                      <span>{faq.q[l]}</span>
                      <ChevronIcon className="h-3.5 w-3.5 shrink-0 rotate-90 text-(--color-text-muted) transition-transform group-open:-rotate-90" />
                    </summary>
                    <p className="mt-2.5 text-footnote text-(--color-text-muted)">
                      {faq.a[l]}
                    </p>
                  </details>
                ))}
              </div>
            </div>
          </div>

          <RelatedGuides
            guides={relatedGuides({
              products: products.map((p) => p.slug),
              categories:
                products.length > 0
                  ? [...new Set(products.map((p) => p.category))]
                  : ["film", "polish"],
              // Hubs index their topic, so they list every matching guide (two
              // rows) — with three, VTEK's PPF guides crowded out the tint guide.
              limit: 6,
            })}
            locale={l}
            className="mt-12 border-t border-(--color-border-soft) pt-8"
          />

          {/* Shop by Category Cross-Links */}
          <div className="mt-12 border-t border-(--color-border-soft) pt-8">
            <h3 className="text-footnote font-semibold text-(--color-text-muted)">
              {l === "ar" ? "تصفح حسب الفئة" : "Browse by Category"}
            </h3>
            <div className="mt-3 flex flex-wrap gap-2">
              {CATEGORY_LANDING_PAGES.map((c) => (
                <Link
                  key={c.slug}
                  href={`/b2c/categories/${c.slug}`}
                  className="inline-flex h-11 items-center rounded-pill sm:pointer-fine:h-8 bg-(--color-surface) px-3.5 text-caption font-medium text-(--color-text) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:bg-(--color-fill)"
                >
                  {t(`Categories.${c.slug}`)}
                </Link>
              ))}
            </div>
          </div>
        </Container>
      </section>
    </Shell>
  );
}
