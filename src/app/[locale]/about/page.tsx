import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import Image from "next/image";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { TextLink } from "@/components/ui/TextLink";
import { BadgeIcon, TruckIcon, SparkleIcon } from "@/components/ui/Icons";
import { FaqSection } from "@/components/home/FaqSection";
import { JsonLd } from "@/components/seo/JsonLd";
import { FAQ } from "@/data/faq";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { EVIDENCE_CHECKED_AT, GOOGLE_REVIEWS } from "@/data/ppfEvidence";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { formatNumber } from "@/lib/pricing";
import { breadcrumbJsonLd, faqJsonLd } from "@/lib/jsonld";
import { pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const meta = await getTranslations({ locale, namespace: "Meta" });
  // `title.absolute` bypasses the `%s | ABK Trading` template suffix so we
  // don't produce "About ABK Trading & Service … | ABK Trading". The string
  // is already brand-inclusive.
  return {
    title: { absolute: meta("aboutTitle") },
    description: meta("aboutDescription"),
    ...pageMeta(locale as Locale, "/about"),
  };
}

const VALUES = [
  { i: 1, Icon: BadgeIcon },
  { i: 2, Icon: TruckIcon },
  { i: 3, Icon: SparkleIcon },
] as const;

export default async function AboutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale, namespace: "About" });
  const eyebrows = await getTranslations({ locale, namespace: "Eyebrows" });
  const tFaq = await getTranslations({ locale, namespace: "Faq" });
  const rating = formatNumber(GOOGLE_REVIEWS.rating, l);
  const reviews = formatNumber(GOOGLE_REVIEWS.count, l);
  const reviewsReadOn = new Date(EVIDENCE_CHECKED_AT).toLocaleDateString(
    l === "ar" ? "ar-QA-u-nu-arab" : "en-GB",
    { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" },
  );
  // The answers carry price tokens: fill them from the live catalogue.
  const faqs = fillText(FAQ, await getCatalogue());
  const faqLd = faqJsonLd(
    faqs.map((entry) => ({ question: entry.q[l], answer: entry.a[l] })),
  );
  const bcLd = breadcrumbJsonLd([
    { name: l === "ar" ? "الرئيسية" : "Home", url: `${SITE.url}/${l}` },
    { name: t("title"), url: `${SITE.url}/${l}/about` },
  ]);

  return (
    <Shell audience="b2c" locale={l}>
      {/* FAQPage schema must sit on the same page as the rendered Q/A or
          Google treats the mismatch as cloaking - see FaqSection. */}
      <JsonLd id="ld-faq" data={faqLd} />
      <JsonLd id="ld-about-crumb" data={bcLd} />
      <PageHero
        eyebrow={eyebrows("about")}
        title={t("heading")}
        subtitle={t("subtitle")}
      />
      <section className="pb-8 pt-10 sm:pt-12">
        <Container>
          <div className="grid gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
            <div className="flex flex-col gap-5">
              <p className="text-body-lg text-(--color-text-muted)">{t("paragraph1")}</p>
              <p className="text-body-lg text-(--color-text-muted)">{t("paragraph2")}</p>
              <p className="text-body-lg text-(--color-text-muted)">
                {l === "ar"
                  ? "يستقبل فريقنا في الدوحة أيضاً طلبات أصحاب السيارات في الإمارات. أرسل إمارتك وطراز سيارتك عبر واتساب لنتحقق من توفّر التركيب وموقعه ونحدّد السعر بالدرهم. "
                  : "Our Doha team also handles enquiries from individual car owners in the UAE. Send us your emirate and car model on WhatsApp so we can check fitting availability and location and quote in AED. "}
                <TextLink href={UAE_PPF_PATH} icon="none" size="body-lg">
                  {l === "ar" ? "اطلب سعر تركيب أفلام VTEK PPF في الإمارات" : "Request a VTEK PPF installation quote in the UAE"}
                </TextLink>
              </p>
              <p className="text-body-lg text-(--color-text-muted)">{t("paragraph3")}</p>
              <p className="text-body-lg text-(--color-text-muted)">
                {t.rich("paragraph4", {
                  brand: (chunks) => (
                    <TextLink href="/b2c/brands/vorqn" icon="none" size="body-lg">
                      {chunks}
                    </TextLink>
                  ),
                  site: (chunks) => (
                    <TextLink
                      href={`https://vorqnlabs.com/${l}`}
                      external
                      icon="none"
                      size="body-lg"
                    >
                      <bdi dir="ltr">{chunks}</bdi>
                    </TextLink>
                  ),
                })}
              </p>
              {/* Plain text on purpose: AI answers asked for reviews of ABK found
                  none (22 Dec 2026). Not marked up as schema.org reviews. */}
              <p className="text-body-lg text-(--color-text-muted)">
                {l === "ar"
                  ? `تقييم ABK للتجارة والخدمات على خرائط Google هو ${rating} من 5 بناءً على ${reviews} مراجعة (قُرئ في ${reviewsReadOn}). `
                  : `ABK Trading & Service is rated ${rating} out of 5 on Google Maps from ${reviews} customer reviews (read ${reviewsReadOn}). `}
                <TextLink href={GOOGLE_REVIEWS.url} external icon="none" size="body-lg">
                  {l === "ar" ? "اقرأ المراجعات على Google" : "Read the reviews on Google"}
                </TextLink>
              </p>
              <div className="mt-4 grid grid-cols-2 gap-4">
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-md">
                  <Image
                    src="/home/abk-office-branding.webp"
                    alt={
                      l === "ar"
                        ? "واجهة معرض ABK للتجارة والخدمات في مسيمير، الدوحة"
                        : "ABK Trading & Service Showroom Wall in Mesaimeer Doha"
                    }
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
                <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-md">
                  <Image
                    src="/home/abk-office-shelves.webp"
                    alt={
                      l === "ar"
                        ? "أرفف ومخزون منتجات العناية بالسيارات لدى ABK في مسيمير"
                        : "ABK Detailing Products & Chemical Inventory"
                    }
                    fill
                    sizes="(max-width: 1024px) 50vw, 25vw"
                    className="object-cover"
                  />
                </div>
              </div>
            </div>
            <aside className="flex flex-col gap-4">
              <h2 className="text-title-sm font-semibold">{t("valuesTitle")}</h2>
              {VALUES.map(({ i, Icon }) => (
                <div key={i} className="tile flex gap-4 p-5">
                  <span
                    aria-hidden
                    className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-(--color-brand)/12 text-(--color-brand-deep)"
                  >
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-body font-semibold">{t(`value${i}Title`)}</h3>
                    <p className="mt-1 text-footnote text-(--color-text-muted)">
                      {t(`value${i}Desc`)}
                    </p>
                  </div>
                </div>
              ))}
            </aside>
          </div>
        </Container>
      </section>

      {/* Internal cross-links — keyword-rich anchors so Google sees About
          as a linking hub for products + services + dealer pages, not a
          link-equity dead end. */}
      <section className="py-6 lg:py-8">
        <Container>
          <nav aria-label={t("exploreTitle")} className="tile p-6">
            <h2 className="text-title-sm font-semibold">{t("exploreTitle")}</h2>
            <ul className="mt-4 flex flex-col gap-3">
              <li>
                <TextLink href="/b2c/products">
                  {t("exploreProductsLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2c/ppf-installation">
                  {t("explorePpfLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2c/blog">
                  {t("exploreBlogLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2b/become-a-dealer">{t("exploreDealerLabel")}</TextLink>
              </li>
            </ul>
          </nav>
        </Container>
      </section>
      <FaqSection locale={l} title={tFaq("title")} subtitle={tFaq("subtitle")} items={faqs} />
    </Shell>
  );
}
