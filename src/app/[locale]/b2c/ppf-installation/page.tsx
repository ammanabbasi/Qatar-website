import { setRequestLocale, getMessages, getTranslations } from "next-intl/server";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { routing, type Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/layout/Shell";
import { Container } from "@/components/ui/Container";
import { PhoneIcon, PlusIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { PpfConfigurator } from "@/components/ppf/PpfConfigurator";
import { paymentsVisibility } from "@/lib/payments/config";
import { PpfDetails } from "@/components/ppf/PpfDetails";
import { PpfVorqn } from "@/components/ppf/PpfVorqn";
import { JsonLd } from "@/components/seo/JsonLd";
import { PPF_BOOKING_FAQ, PPF_INSTALL_FAQ, PPF_MORE_FAQ, type FaqEntry } from "@/data/faq";
import { LAUNCH_OFFER, fromPrice, presetPriceList, type PpfPrices } from "@/data/ppfInstall";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { formatNumber } from "@/lib/pricing";
import { EVIDENCE_CHECKED_AT } from "@/data/ppfEvidence";
import {
  breadcrumbJsonLd,
  faqJsonLd,
  localBusinessJsonLd,
  serviceJsonLd,
  webPageJsonLd,
} from "@/lib/jsonld";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";
import { SITE } from "@/lib/constants";
import { buildPpfEnquiryWhatsAppUrl } from "@/lib/whatsapp";

const PATH = "/b2c/ppf-installation";

/** The page's title and description, with the "from" prices of the live list. */
async function pageText(locale: Locale, prices: PpfPrices) {
  const meta = await getTranslations({ locale, namespace: "Meta" });
  const front = fromPrice(prices, "front-end");
  const fullFront = fromPrice(prices, "full-front");
  const fullBody = fromPrice(prices, "full-body");
  if (front === null || fullFront === null || fullBody === null) {
    return { title: meta("ppfInstallTitleNoPrice"), description: meta("ppfInstallDescriptionNoPrice") };
  }
  // These two texts write their figures in Western digits in both languages.
  const n = (v: number) => formatNumber(v, "en");
  return {
    title: meta("ppfInstallTitle", { fullBody: n(fullBody.priceQar) }),
    // Search engines can go on showing a copy after the offer ends, so its prices carry their date.
    description: meta(prices.launchOffer ? "ppfInstallDescriptionLaunch" : "ppfInstallDescription", {
      front: n(front.priceQar), fullFront: n(fullFront.priceQar), fullBody: n(fullBody.priceQar), lastDay: LAUNCH_OFFER.lastDayPlain[locale],
    }),
  };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const { ppfPrices } = await getCatalogue();
  const text = await pageText(locale as Locale, ppfPrices);
  return {
    title: fitTitle(text.title),
    description: clampDescription(text.description),
    ...pageMeta(locale as Locale, PATH),
  };
}

function Questions({ items, locale }: { items: FaqEntry[]; locale: Locale }) {
  return items.map(({ q, a }) => (
    <details key={q.en} className="group/faq border-b border-(--color-border)">
      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium hover:text-(--color-link) [&::-webkit-details-marker]:hidden">
        {q[locale]}
        <PlusIcon className="size-5 shrink-0 group-open/faq:rotate-45 motion-safe:transition-transform" />
      </summary>
      <p className="max-w-prose pb-5 text-[15px] leading-relaxed text-(--color-text-muted)">{a[locale]}</p>
    </details>
  ));
}

export default async function PpfInstallationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const ar = l === "ar";
  const t = await getTranslations({ locale, namespace: "PpfInstall" });
  const catalogue = await getCatalogue();
  const { ppfPrices } = catalogue;
  const text = await pageText(l, ppfPrices);
  // The answers carry price tokens: fill them from the live list.
  const bookingFaq = fillText(PPF_BOOKING_FAQ, catalogue);
  const moreFaq = fillText(PPF_MORE_FAQ, catalogue);
  const nav = await getTranslations({ locale, namespace: "Nav" });
  const allMessages = await getMessages();
  const ppfClientMessages = { PpfInstall: allMessages.PpfInstall };

  const priceList = presetPriceList(ppfPrices);
  const listed = priceList.map((p) => p.priceQar);
  const pageUrl = `${SITE.url}/${l}${PATH}`;
  const modified = [catalogue.ppfPricesUpdated, EVIDENCE_CHECKED_AT].sort().at(-1)!;

  return (
    <Shell audience="b2c" locale={l} floatingWhatsApp={false} retailPromo={false} flushFooter>
      <JsonLd id="ld-business" data={localBusinessJsonLd(l, catalogue)} />
      <JsonLd
        id="ld-webpage"
        data={webPageJsonLd({
          name: text.title,
          description: text.description,
          url: pageUrl,
          locale: l,
          dateModified: modified,
          lastReviewed: EVIDENCE_CHECKED_AT,
        })}
      />
      {listed.length > 0 && (
        <JsonLd
          id="ld-service"
          data={serviceJsonLd({
            name: text.title,
            description: text.description,
            url: pageUrl,
            serviceType: "Paint protection film installation",
            lowPriceQar: Math.min(...listed),
            highPriceQar: Math.max(...listed),
            prices: priceList,
            locale: l,
            termsUrl: `${SITE.url}/${l}/terms`,
          })}
        />
      )}
      <JsonLd
        id="ld-breadcrumb"
        data={breadcrumbJsonLd([
          { name: nav("home"), url: `${SITE.url}/${l}` },
          { name: nav("ppfInstall"), url: pageUrl },
        ])}
      />
      {/* FAQPage schema must sit on the same page as the rendered Q/A. */}
      <JsonLd
        id="ld-faq"
        data={faqJsonLd(fillText(PPF_INSTALL_FAQ, catalogue).map((e) => ({ question: e.q[l], answer: e.a[l] })))}
      />

      <NextIntlClientProvider messages={ppfClientMessages}>
        <PpfConfigurator ppfPrices={ppfPrices} payments={paymentsVisibility()} />
        <PpfVorqn locale={l} ppfPrices={ppfPrices} />
        <PpfDetails locale={l} ppfPrices={ppfPrices} updatedOn={catalogue.ppfPricesUpdated} />
      </NextIntlClientProvider>

      <section id="terms-and-aftercare" className="scroll-mt-16 py-9 lg:py-14">
        <Container className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:gap-16">
          <div>
            <h2 className="text-title font-semibold lg:pt-3 lg:text-[34px]">
              {ar ? "قبل الحجز" : "Before you book"}
            </h2>
            <p className="mt-3 max-w-sm text-footnote leading-relaxed text-(--color-text-muted)">
              {ar
                ? "تشمل الباقات تجهيز السطح والتركيب وتصوير السيارة عند التسليم والفحص النهائي وتسجيل الضمان. نؤكد تكلفة إزالة أي فيلم قديم قبل الدفع."
                : "Your package includes surface preparation, fitting, drop-off photos, a final inspection and warranty registration. We quote any old film removal separately before you pay."}
            </p>
          </div>
          <div className="min-w-0 border-t border-(--color-border)">
            <Questions items={bookingFaq} locale={l} />
            <details className="group/more">
              <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 py-4 font-semibold text-(--color-link) [&::-webkit-details-marker]:hidden">
                {ar ? "المزيد عن التركيب والعناية" : "More about installation and care"}
                <PlusIcon className="size-5 shrink-0 group-open/more:rotate-45 motion-safe:transition-transform" />
              </summary>
              <Questions items={moreFaq} locale={l} />
            </details>
          </div>
        </Container>
      </section>

      <section className="bg-[#141619] py-10 text-white lg:py-14">
        <Container>
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="max-w-lg">
              <h2 className="text-title font-semibold lg:text-[34px]">{t("ctaTitle")}</h2>
              <p className="mt-3 leading-relaxed text-white/75">{t("ctaBody")}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <a href="#quote" className={buttonClasses("primary", "lg")}>{t("launchStart")}</a>
              <a
                href={buildPpfEnquiryWhatsAppUrl(l)}
                target="_blank"
                rel="noopener noreferrer"
                data-placement="service_area_cta"
                className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("light", "lg")}`}
              >
                <WhatsAppIcon className="size-5 text-[#11783d]" />
                {ar ? "تواصل عبر واتساب" : "Chat on WhatsApp"}
              </a>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-white/15 pt-4 text-footnote text-white/75 [&_a]:inline-flex [&_a]:min-h-11 [&_a]:items-center [&_a:hover]:text-white">
            <a href={`tel:${SITE.phoneE164}`} className="gap-2">
              <PhoneIcon className="size-4" /><span dir="ltr">{SITE.phone}</span>
            </a>
            <Link href="/b2c/brands/vorqn">{ar ? "أفلام VORQN" : "VORQN films"}</Link>
            <Link href="/b2c/brands/vtek">{ar ? "أفلام VTEK" : "VTEK films"}</Link>
            <Link href="/b2c/categories/film">{ar ? "أفلام الحماية والتظليل" : "PPF and tint"}</Link>
            <Link href="/b2c/blog/ppf-cost-qatar">{ar ? "دليل الأسعار في قطر" : "Qatar price guide"}</Link>
            <Link href="/b2c/blog/best-ppf-installers-doha-qatar-guide">{ar ? "اختيار مركز تركيب" : "Choosing an installer"}</Link>
            <Link href="/b2c/blog/ppf-vs-ceramic-coating-qatar">{ar ? "فيلم الحماية أم السيراميك؟" : "PPF vs ceramic coating"}</Link>
          </div>
        </Container>
      </section>
    </Shell>
  );
}
