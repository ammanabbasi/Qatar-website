import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { HomeHero } from "@/components/home/HomeHero";
import { CategoryShelf } from "@/components/home/CategoryShelf";
import { HomeProducts } from "@/components/home/HomeProducts";
import { HomePpf } from "@/components/home/HomePpf";
import { HomeStory } from "@/components/home/HomeStory";
import { getCatalogue } from "@/lib/catalogue";
import { localBusinessJsonLd } from "@/lib/jsonld";
import { JsonLd } from "@/components/seo/JsonLd";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: { absolute: t("homeB2cTitle") },
    description: t("homeB2cDescription"),
    ...pageMeta(locale as Locale, ""),
  };
}

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const catalogue = await getCatalogue();
  const { products, ppfPrices } = catalogue;
  const jsonLd = localBusinessJsonLd(l, catalogue);
  return (
    <Shell audience="b2c" locale={l} retailPromo={false} floatingWhatsApp={false} flushFooter compactFooter>
      <JsonLd id="ld-localbusiness-b2c" data={jsonLd} />
      <HomeHero locale={l} ppfPrices={ppfPrices} />
      <CategoryShelf locale={l} products={products} />
      <HomeProducts locale={l} products={products} />
      <HomePpf locale={l} ppfPrices={ppfPrices} />
      <HomeStory locale={l} />
    </Shell>
  );
}
