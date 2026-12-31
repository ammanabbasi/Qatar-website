import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { ArticleCard } from "@/components/blog/ArticleCard";
import { ARTICLES } from "@/data/articles";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";
import { itemListJsonLd, breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE } from "@/lib/constants";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Blog" });
  return {
    title: fitTitle(t("metaTitle")),
    description: clampDescription(t("metaDescription")),
    ...pageMeta(locale as Locale, "/b2c/blog"),
  };
}

export default async function BlogListingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale, namespace: "Blog" });
  const articles = fillText(ARTICLES, await getCatalogue());

  const listLd = itemListJsonLd({
    name: l === "ar" ? "مقالات العناية بالسيارات" : "Car Care Articles",
    url: `${SITE.url}/${l}/b2c/blog`,
    items: articles.map((a) => ({
      name: a.title[l],
      url: `${SITE.url}/${l}/b2c/blog/${a.slug}`,
    })),
  });

  const crumbLd = breadcrumbJsonLd([
    { name: l === "ar" ? "الرئيسية" : "Home", url: `${SITE.url}/${l}` },
    { name: t("title"), url: `${SITE.url}/${l}/b2c/blog` },
  ]);

  return (
    <Shell audience="b2c" locale={l}>
      <JsonLd id="ld-blog-list" data={listLd} />
      <JsonLd id="ld-blog-crumb" data={crumbLd} />
      <PageHero
        eyebrow={t("eyebrow")}
        title={t("heading")}
        subtitle={t("subtitle")}
      />
      <section className="pb-8 pt-8 sm:pt-10">
        <Container>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((article) => (
              <ArticleCard key={article.slug} article={article} locale={l} headingLevel="h2" />
            ))}
          </div>
        </Container>
      </section>
    </Shell>
  );
}
