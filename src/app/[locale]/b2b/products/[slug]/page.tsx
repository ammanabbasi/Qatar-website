import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound, redirect } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { isProductOut } from "@/components/product/stock";
import { getProductBySlug } from "@/data/products";
import { getCatalogue } from "@/lib/catalogue";
import { metaDescription, pageMeta, productMetaTitle, productSocialImage } from "@/lib/seo";

// Slugs not listed here are rendered on first visit, so a product added in the
// admin redirects without a deploy. Unknown and b2c-only slugs call notFound().
export async function generateStaticParams() {
  const { products } = await getCatalogue();
  return products.filter(
    (p) => p.audience === "b2b" || p.audience === "both",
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
  const product = getProductBySlug((await getCatalogue()).products, slug);
  if (!product || product.audience === "b2c") return {};
  const l = (locale === "ar" ? "ar" : "en") as "en" | "ar";
  const t = await getTranslations({ locale, namespace: "Categories" });
  const categoryLabel = t(product.category);
  const desc = metaDescription(
    product.shortDesc[l],
    l === "ar"
      ? "بالجملة من ABK في الدوحة، قطر. استفسر عبر واتساب."
      : "Wholesale from ABK, Doha, Qatar. WhatsApp for pricing.",
  );
  return {
    title: productMetaTitle(product.name[l], categoryLabel, l, isProductOut(product)),
    description: desc,
    keywords: [
      product.name[l],
      product.brand,
      categoryLabel,
      ...(l === "ar"
        ? ["جملة العناية بالسيارات قطر", "الدوحة"]
        : ["wholesale car care Qatar", "Doha"]),
    ],
    // Products sold to BOTH audiences render near-identical pages at
    // /b2c/products/X and /b2b/products/X (same title, same ProductDetail
    // body). Two self-canonical duplicates split ranking signals and let
    // Google pick the winner arbitrarily — so the b2b copy canonicalises to
    // the b2c URL. b2b-ONLY products have no b2c twin and stay self-canonical.
    ...pageMeta(
      locale as Locale,
      product.audience === "both"
        ? `/b2c/products/${product.slug}`
        : `/b2b/products/${product.slug}`,
      { image: productSocialImage(product, product.name[l]) },
    ),
  };
}

export default async function B2BProductPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const product = getProductBySlug((await getCatalogue()).products, slug);
  if (!product || product.audience === "b2c") notFound();

  // If accessed directly via a variant slug, redirect to canonical product URL with ?size=
  const variant = product.variants?.find((v) => v.slug === slug);
  const sizeParam = variant ? `?size=${encodeURIComponent(variant.id)}` : "";
  redirect(`/${locale}/b2c/products/${product.slug}${sizeParam}`);
}
