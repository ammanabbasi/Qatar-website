import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { LegalSection } from "@/components/legal/LegalSection";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";
import { breadcrumbJsonLd } from "@/lib/jsonld";
import { SITE } from "@/lib/constants";
import { FILMS, LAUNCH_OFFER, type FilmKey } from "@/data/ppfInstall";
import { getCatalogue } from "@/lib/catalogue";
import { VTEK_MATTE_PRISM_YEARS } from "@/data/ppfEvidence";
import {
  DELIVERY,
  DISCOUNT_ENTRY,
  DISCOUNT_TOP,
  formatPercent,
  formatQar,
} from "@/lib/pricing";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const l = locale === "ar" ? "ar" : "en";
  return {
    title: fitTitle(
      l === "ar"
        ? "شروط الاستخدام والضمان — التجزئة والجملة وتركيب PPF في قطر"
        : "Terms of Use & Warranty — Retail, Wholesale & PPF in Qatar",
    ),
    description: clampDescription(
      l === "ar"
        ? "شروط الاستخدام والطلب عبر واتساب وضمان تركيب أفلام الحماية PPF لمدة 12 شهراً لدى ABK للتجارة والخدمات في مسيمير، الدوحة، قطر."
        : "Terms of Use for ABK Trading & Service in Doha, Qatar — covering retail orders, wholesale trade accounts, PPF installation bookings, and warranties.",
    ),
    ...pageMeta(locale as Locale, "/terms"),
  };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale, namespace: "Terms" });
  const eyebrows = await getTranslations({ locale, namespace: "Eyebrows" });

  // Sections 9 (retail orders) and 10 (returns) came later; they read best
  // after product information, and renumbering would move the PPF terms' anchor.
  const sections = [1, 2, 9, 10, 3, 4, 5, 6, 7, 8] as const;
  // Western digits, as in the rest of the PPF terms.
  const years = (n: number) => (l === "ar" ? `${n} ${n <= 10 ? "سنوات" : "سنة"}` : `${n} years`);
  const filmYears = (key: FilmKey) => years(FILMS.find((f) => f.key === key)!.warrantyYears);
  const { ppfPrices } = await getCatalogue();
  const values = {
    launchOffer: t(ppfPrices.launchOffer ? "launchOffer" : "launchOfferEnded", {
      percent: `${LAUNCH_OFFER.percent}%`,
      lastDay: LAUNCH_OFFER.lastDayPlain[l],
    }),
    armor: filmYears("armor"),
    armorX: filmYears("armor-x"),
    pro: filmYears("pro"),
    proPlus: filmYears("pro-plus"),
    matte: filmYears("matte"),
    vtekMatte: years(VTEK_MATTE_PRISM_YEARS),
    freeAmount: formatQar(DELIVERY.freeThresholdQar, l),
    fee: formatQar(DELIVERY.feeQar, l),
    low: formatPercent(DISCOUNT_ENTRY.percent, l),
    lowAmount: formatQar(DISCOUNT_ENTRY.minSubtotalQar, l),
    high: formatPercent(DISCOUNT_TOP.percent, l),
    highAmount: formatQar(DISCOUNT_TOP.minSubtotalQar, l),
  };

  const crumbLd = breadcrumbJsonLd([
    { name: l === "ar" ? "الرئيسية" : "Home", url: `${SITE.url}/${l}` },
    { name: t("title"), url: `${SITE.url}/${l}/terms` },
  ]);

  return (
    <Shell audience="b2c" locale={l}>
      <JsonLd id="ld-terms-crumb" data={crumbLd} />
      <PageHero eyebrow={eyebrows("legal")} title={t("title")} subtitle={t("subtitle")}>
        <p className="mt-4 text-caption text-white/50">{t("lastUpdated")}</p>
      </PageHero>
      <section className="pb-16 pt-10 sm:pt-12">
        <Container>
          <article className="flex max-w-3xl flex-col gap-8">
            <p className="text-body text-(--color-text-muted)">{t("intro")}</p>
            {sections.map((i) => (
              <LegalSection
                key={i}
                // Section 4 is the PPF installation terms; the PPF page links here.
                id={
                  i === 4
                    ? "ppf-bookings"
                    : i === 9
                      ? "retail-orders"
                      : i === 10
                        ? "returns"
                        : undefined
                }
                title={t(`section${i}Title`)}
                body={t(`section${i}Body`, values)}
              />
            ))}
          </article>
        </Container>
      </section>
    </Shell>
  );
}
