import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound, redirect } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { ProductDetail } from "@/components/product/ProductDetail";
import { isProductOut } from "@/components/product/stock";
import { getProductBySlug, getRelatedProducts } from "@/data/products";
import { LAUNCH_OFFER, fromPrice, type Film } from "@/data/ppfInstall";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { filmForSlug } from "@/lib/ppfOffer";
import { fitTitle, metaDescription, pageMeta, productMetaTitle, productSocialImage } from "@/lib/seo";

/** The films we recommend lead with their installed price; the launch wording ends with the offer. */
const installedMeta = ({ key, name, warrantyYears }: Film, locale: "en" | "ar") =>
  locale === "ar"
    ? {
        title: `فيلم VORQN ${name.en} في الدوحة: التركيب من {{ppf:${key}.front-end|latn}}`,
        description: `تركيب فيلم VORQN ${name.en} في الدوحة شاملاً الفيلم: الهيكل الكامل من {{ppf:${key}.full-body|latn}}{{launch}} (سعر الإطلاق حتى ${LAUNCH_OFFER.lastDayPlain.ar}){{/launch}} والواجهة الجزئية من {{ppf:${key}.front-end|latn}}. ضمان الفيلم ${warrantyYears} سنوات.`,
      }
    : {
        title: `VORQN ${name.en} PPF in Doha: Installed From {{ppf:${key}.front-end}}`,
        description: `VORQN ${name.en} PPF fitted in Doha, film included: full body from {{ppf:${key}.full-body}}{{launch}} (launch price until ${LAUNCH_OFFER.lastDayPlain.en}){{/launch}}, front from {{ppf:${key}.front-end}}. ${warrantyYears}-year film warranty.`,
      };

// Slugs not listed here are rendered on first visit, so a product added in the
// admin gets a page without a deploy. Unknown and b2b-only slugs call notFound().
export async function generateStaticParams() {
  const { products } = await getCatalogue();
  return products.filter(
    (p) => p.audience === "b2c" || p.audience === "both",
  ).flatMap((p) => {
    const slugs = [p.slug, ...(p.variants?.map((v) => v.slug).filter((s) => s !== p.slug) ?? [])];
    return routing.locales.flatMap((locale) => slugs.map((slug) => ({ locale, slug })));
  });
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const catalogue = await getCatalogue();
  const product = getProductBySlug(catalogue.products, slug);
  if (!product || product.audience === "b2b") return {};
  const out = isProductOut(product);
  const l = (locale === "ar" ? "ar" : "en") as "en" | "ar";
  const t = await getTranslations({ locale });
  const categoryLabel = t(`Categories.${product.category}`);
  // Next.js also uses this description for the Open Graph and Twitter cards.
  const desc = product.comingSoon
    ? t("Meta.comingSoonProductDescription", { product: product.name[l] })
    : product.specialOrder
      ? t("Meta.specialOrderProductDescription", { product: product.name[l] })
      : metaDescription(
          product.shortDesc[l],
          out
            ? l === "ar"
              ? "غير متوفر حالياً لدى ABK في الدوحة. احجز طلبك عبر واتساب."
              : "Out of stock at ABK, Doha. Reserve yours on WhatsApp."
            : l === "ar"
              ? "متوفر لدى ABK في الدوحة، قطر. اطلب عبر واتساب."
              : "In stock at ABK, Doha, Qatar. WhatsApp to order.",
        );
  const film = product.brand === "VORQN" && !product.comingSoon ? filmForSlug(product.slug) : undefined;
  const installed = film && fromPrice(catalogue.ppfPrices, "front-end", film.key)
    ? fillText(installedMeta(film, l), catalogue, l)
    : undefined;
  return {
    title: installed ? fitTitle(installed.title) : productMetaTitle(product.name[l], categoryLabel, l, out),
    description: installed?.description ?? desc,
    keywords: [
      product.name[l],
      product.brand,
      categoryLabel,
      ...(l === "ar"
        ? ["العناية بالسيارات قطر", "الدوحة"]
        : ["car care Qatar", "Doha"]),
    ],
    ...pageMeta(locale as Locale, `/b2c/products/${product.slug}`, {
      image: productSocialImage(product, product.name[l]),
    }),
  };
}

export default async function B2CProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const { products, ppfPrices } = await getCatalogue();
  const product = getProductBySlug(products, slug);
  if (!product || product.audience === "b2b") notFound();

  // If accessed directly via a variant slug, redirect to canonical product URL with ?size=
  if (slug !== product.slug) {
    const variant = product.variants?.find((v) => v.slug === slug);
    const sizeParam = variant ? `?size=${encodeURIComponent(variant.id)}` : "";
    redirect(`/${locale}/b2c/products/${product.slug}${sizeParam}`);
  }

  const related = getRelatedProducts(products, product, "b2c");
  const l = locale as "en" | "ar";

  return (
    <Shell audience="b2c" locale={l}>
      <ProductDetail
        product={product}
        related={related}
        ppfPrices={ppfPrices}
        audience="b2c"
        locale={l}
      />
    </Shell>
  );
}
