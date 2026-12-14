import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound, redirect } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { ProductDetail } from "@/components/product/ProductDetail";
import { getProductBySlug, getRelatedProducts, PRODUCTS } from "@/data/products";
import { metaDescription, pageMeta, productMetaTitle, productSocialImage } from "@/lib/seo";

// Reject any slug not produced by generateStaticParams — b2b-only products
// hit 404 under /b2c instead of rendering an orphan page no listing links to.
export const dynamicParams = false;

export async function generateStaticParams() {
  return PRODUCTS.filter(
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
  const product = getProductBySlug(slug);
  if (!product) return {};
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
          l === "ar"
            ? "متوفر لدى ABK في الدوحة، قطر. اطلب عبر واتساب."
            : "In stock at ABK, Doha, Qatar. WhatsApp to order.",
        );
  return {
    title: productMetaTitle(product.name[l], categoryLabel, l),
    description: desc,
    keywords: [
      product.name[l],
      product.brand,
      categoryLabel,
      ...(l === "ar"
        ? ["العناية بالسيارات قطر", "الدوحة"]
        : ["car care Qatar", "Doha"]),
    ],
    ...pageMeta(locale as Locale, `/b2c/products/${product.slug}`, {
      image: productSocialImage(product.slug, product.name[l]),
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
  const product = getProductBySlug(slug);
  if (!product) notFound();

  // If accessed directly via a variant slug, redirect to canonical product URL with ?size=
  if (slug !== product.slug) {
    const variant = product.variants?.find((v) => v.slug === slug);
    const sizeParam = variant ? `?size=${encodeURIComponent(variant.id)}` : "";
    redirect(`/${locale}/b2c/products/${product.slug}${sizeParam}`);
  }

  const related = getRelatedProducts(product, "b2c");
  const l = locale as "en" | "ar";

  return (
    <Shell audience="b2c" locale={l}>
      <ProductDetail
        product={product}
        related={related}
        audience="b2c"
        locale={l}
      />
    </Shell>
  );
}
