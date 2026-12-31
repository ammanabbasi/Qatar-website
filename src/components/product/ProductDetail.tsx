import { JsonLd } from "@/components/seo/JsonLd";
import { useTranslations } from "next-intl";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { SectionHeading } from "@/components/ui/SectionHeading";
import { Shelf } from "@/components/ui/Shelf";
import { ChevronIcon, PinIcon, BadgeIcon } from "@/components/ui/Icons";
import { ProductCard } from "./ProductCard";
import { ProductGallery } from "./ProductGallery";
import { ProductPurchasePanel } from "./ProductPurchasePanel";
import { isProductOut } from "./stock";
import { PpfInstallBanner } from "@/components/ppf/PpfInstallBanner";
import { Link } from "@/i18n/navigation";
import { getBrandLanding, getBrandSlugForKey } from "@/data/categoriesAndBrands";
import { relatedGuides } from "@/data/articles";
import { RelatedGuides } from "@/components/blog/RelatedGuides";
import type { Product } from "@/data/products";
import type { PpfPriceRow } from "@/data/ppfPriceSeed";
import type { Audience, WALocale } from "@/lib/whatsapp";
import { SITE } from "@/lib/constants";
import { productJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";

type Props = {
  product: Product;
  related: Product[];
  ppfPrices: PpfPriceRow[];
  audience: Audience;
  locale: WALocale;
};

export function ProductDetail({ product, related, ppfPrices, audience, locale }: Props) {
  const t = useTranslations();
  const name = product.name[locale];
  const longDesc = product.longDesc[locale];
  const shortDesc = product.shortDesc[locale];
  const brandLabel = t(`Brands.${product.brand}`);
  const categoryLabel = t(`Categories.${product.category}`);
  const brandSlug = getBrandSlugForKey(product.brand);
  // The brand's own site, when its hub names one (VORQN: vorqnlabs.com).
  const brandSite = brandSlug ? getBrandLanding(brandSlug)?.officialUrl?.[locale] : undefined;
  const productUrl = `${SITE.url}/${locale}/b2c/products/${product.slug}`;
  // Every size at zero. One size out is the purchase panel's business.
  const out = isProductOut(product);
  // Announced and special-order products make no stock claim.
  const stock = product.comingSoon || product.specialOrder ? undefined : product.stock;

  const productLd = productJsonLd({
    name,
    description: longDesc || shortDesc,
    brand: brandLabel,
    brandUrl: brandSite,
    category: product.category,
    use: product.use,
    categoryLabel,
    sku: product.slug,
    images: product.images.map((src) => `${SITE.url}${src}`),
    url: productUrl,
    priceQar: product.priceQar,
    stock,
    variants: product.variants?.map((v) => ({
      key: v.id,
      label: v.size[locale],
      priceQar: v.priceQar,
      stock: product.comingSoon || product.specialOrder ? undefined : v.stock,
    })),
    specs: product.specs?.map((s) => ({
      label: s.label[locale],
      value: s.value[locale],
    })),
  });
  const homeHref = "/";
  const bcLd = breadcrumbJsonLd([
    {
      name: t("Brand.name"),
      url: `${SITE.url}/${locale}`,
    },
    { name: t("Products.title"), url: `${SITE.url}/${locale}/b2c/products` },
    {
      name: categoryLabel,
      url: `${SITE.url}/${locale}/b2c/categories/${product.category}`,
    },
    { name, url: productUrl },
  ]);

  const crumb = "tap-area text-caption text-white/60 transition-colors hover:text-white";

  return (
    <>
      <JsonLd id="ld-product" data={productLd} />
      <JsonLd id="ld-breadcrumb" data={bcLd} />

      {/* The name + brand eyebrow open in the same dark band as every other
          page; the gallery and buying column continue on the light ground. */}
      <PageHero
        eyebrow={`${brandLabel} · ${categoryLabel}`}
        title={name}
        subtitle={shortDesc}
        compact
        breadcrumb={
          <nav aria-label={t("Nav.breadcrumb")}>
            <ol className="flex flex-wrap items-center gap-1.5">
              <li>
                <Link href={homeHref} className={crumb}>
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
              <li>
                <Link
                  href={`/b2c/categories/${product.category}`}
                  className={crumb}
                >
                  {categoryLabel}
                </Link>
              </li>
              {/* The title sits right below: phones skip the repeat. */}
              <li aria-hidden className="max-sm:hidden">
                <ChevronIcon className="h-2.5 w-2.5 text-white/40 rtl:-scale-x-100" />
              </li>
              <li className="text-caption text-white/90 max-sm:hidden">{name}</li>
            </ol>
          </nav>
        }
      />

      <section className="py-8 sm:py-10">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-16">
            <ProductGallery images={product.images} alt={name} />

            <div className="flex flex-col gap-6">

              <p className="text-body text-(--color-text-muted)">{longDesc}</p>

              <div className="flex flex-wrap gap-2">
                <Link
                  href={`/b2c/categories/${product.category}`}
                  className="inline-flex h-11 items-center rounded-pill sm:pointer-fine:h-8 bg-(--color-surface) px-3.5 text-caption font-medium text-(--color-text) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:bg-(--color-fill)"
                >
                  {categoryLabel}
                </Link>
                {brandSlug ? (
                  <Link
                    href={`/b2c/brands/${brandSlug}`}
                    className="inline-flex h-11 items-center rounded-pill sm:pointer-fine:h-8 bg-(--color-surface) px-3.5 text-caption font-medium text-(--color-text) shadow-[0_0_0_1px_var(--color-border)] transition-colors hover:bg-(--color-fill)"
                  >
                    {brandLabel}
                  </Link>
                ) : null}
              </div>

              {product.officialUrl ? (
                <p className="text-footnote">
                  <a href={product.officialUrl[locale]} className="text-link font-medium">
                    {locale === "ar" ? "صفحة المنتج الرسمية على " : "Official product page on "}
                    <bdi dir="ltr">{new URL(product.officialUrl[locale]).host}</bdi>
                  </a>
                </p>
              ) : null}

              {!product.comingSoon && !product.specialOrder && (
                <ul className="flex flex-col gap-2 text-footnote text-(--color-text)">
                  <li className="flex items-center gap-2.5">
                    <PinIcon className="h-[18px] w-[18px] shrink-0 text-(--color-text-muted)" />
                    <span>{out ? t("Products.outOfStock") : t("Products.availableAt")}</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <BadgeIcon className="h-[18px] w-[18px] shrink-0 text-(--color-text-muted)" />
                    <span>{t("Products.retailWholesale")}</span>
                  </li>
                </ul>
              )}

              {/* Differentiated Purchase & Quote Panel. While the page is one
                  column, price and "Add to cart" come straight after the photo. */}
              <div className="max-lg:-order-1">
                <ProductPurchasePanel
                  product={product}
                  audience={audience}
                  locale={locale}
                  productUrl={productUrl}
                />
              </div>

              <PpfInstallBanner slug={product.slug} locale={locale} ppfPrices={ppfPrices} />

              {/* Specs */}
              {product.specs && product.specs.length > 0 && (
                <div>
                  <h2 className="text-body font-semibold">{t("Products.detailSpecs")}</h2>
                  <dl className="mt-2 divide-y divide-(--color-border-soft) border-y border-(--color-border-soft)">
                    {product.specs.map((s) => (
                      <div
                        key={s.label[locale]}
                        className="grid gap-1 py-3 text-footnote sm:grid-cols-[9rem_1fr] sm:gap-4"
                      >
                        <dt className="text-(--color-text-muted)">{s.label[locale]}</dt>
                        <dd className="text-(--color-text)">{s.value[locale]}</dd>
                      </div>
                    ))}
                  </dl>
                </div>
              )}
            </div>
          </div>
        </Container>
      </section>

      {/* Related */}
      {related.length > 0 && (
        <section className="py-8 sm:py-12">
          <Container className="mb-4">
            <SectionHeading title={t("Products.detailRelated")} />
          </Container>
          <Shelf ariaLabel={t("Products.detailRelated")}>
            {related.map((r) => (
              <ProductCard
                key={r.slug}
                product={r}
                locale={locale}
                audience={audience}
                className="w-[240px] lg:w-[280px]"
              />
            ))}
          </Shelf>
        </section>
      )}

      <Container>
        <RelatedGuides
          guides={relatedGuides({
            products: [product.slug],
            categories: [product.category],
          })}
          locale={locale}
          className="border-t border-(--color-border-soft) py-10 sm:py-12"
        />
      </Container>
    </>
  );
}
