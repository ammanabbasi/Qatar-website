import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing, type Locale } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/layout/Shell";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { coveragePackages, coverageSizes } from "@/components/ppf/PpfCoverage";
import { UaePpfQuote } from "@/components/ppf/UaePpfQuote";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ChevronIcon, PlusIcon } from "@/components/ui/Icons";
import { buttonClasses } from "@/components/ui/Button";
import { yearsPhrase } from "@/data/ppfEvidence";
import { BODY_TYPES, PRESET_COVERAGES, filmName, fromPrice, type PpfPrices } from "@/data/ppfInstall";
import { UAE_DEFAULT_FILM, UAE_OFFER_UPDATED_AT, UAE_PPF_CITY, UAE_WARRANTY_YEARS, uaePriceList } from "@/data/ppfUae";
import { getCatalogue } from "@/lib/catalogue";
import { fillText } from "@/lib/catalogue/text";
import { formatAed, formatNumber } from "@/lib/pricing";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { breadcrumbJsonLd, faqJsonLd, uaePpfServiceJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { buildUaePpfWhatsAppUrl } from "@/lib/whatsapp";
import styles from "./page.module.css";

type Props = { params: Promise<{ locale: string }> };
const hero = "/ppf/uae-installation.webp";
const meta = {
  en: {
    name: "PPF Installation in Sharjah, UAE | VTEK PRO PLUS",
    alt: "Illustration of clear paint protection film being fitted to a car against the Dubai skyline",
  },
  ar: {
    name: "تركيب أفلام حماية الطلاء PPF في الشارقة، الإمارات",
    alt: "صورة توضيحية لتركيب فيلم حماية شفاف على سيارة وخلفها أبراج دبي",
  },
};

/** The search description, with today's "from" prices. Western digits in both languages, as on the Qatar page. */
function descriptionOf(locale: Locale, prices: PpfPrices): string {
  const ar = locale === "ar";
  const [front, fullFront, fullBody] = PRESET_COVERAGES.map((key) => fromPrice(prices, key, UAE_DEFAULT_FILM)?.priceQar);
  const n = (v: number) => formatNumber(v, "en");
  if (!front || !fullFront || !fullBody) {
    return ar
      ? `تركيب فيلم VTEK PRO PLUS في الشارقة مع ضمان للفيلم ${UAE_WARRANTY_YEARS} سنوات. اختر باقة الحماية واحجز عبر واتساب.`
      : `VTEK PRO PLUS paint protection film fitted in Sharjah with a ${UAE_WARRANTY_YEARS}-year film warranty. Choose your coverage and book on WhatsApp.`;
  }
  return ar
    ? `فيلم VTEK PRO PLUS مع التركيب في الشارقة وضمان ${UAE_WARRANTY_YEARS} سنوات: الواجهة الجزئية من ${n(front)} درهم، الواجهة الكاملة من ${n(fullFront)}، الهيكل بالكامل من ${n(fullBody)}.`
    : `VTEK PRO PLUS PPF fitted in Sharjah, ${UAE_WARRANTY_YEARS}-year film warranty. Partial front from AED ${n(front)}, full front from ${n(fullFront)}, full body from ${n(fullBody)}.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const { name, alt } = meta[locale];
  const { ppfPrices } = await getCatalogue();
  return {
    title: fitTitle(name),
    description: clampDescription(descriptionOf(locale, ppfPrices)),
    keywords: locale === "ar"
      ? ["تركيب PPF في الشارقة", "تركيب PPF في الإمارات", "حماية طلاء السيارات", "VTEK"]
      : ["PPF installation Sharjah", "PPF installation UAE", "paint protection film UAE", "VTEK"],
    other: {
      "geo.region": "AE-SH",
      "geo.placename": "Sharjah, United Arab Emirates",
      // Next merges "other" with the layout. Omit the Doha showroom coordinates.
      "geo.position": [],
      ICBM: [],
      "DC.title": name,
      "DC.creator": SITE.name,
      "DC.coverage": "United Arab Emirates",
    },
    ...pageMeta(locale, UAE_PPF_PATH, {
      image: { url: SITE.url + hero, width: 1672, height: 941, alt },
    }),
  };
}

export default async function UaePpfPage({ params }: Props) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const ar = locale === "ar";
  const nav = await getTranslations({ locale, namespace: "Nav" });
  const catalogue = await getCatalogue();
  const { ppfPrices } = catalogue;
  const priceList = uaePriceList(ppfPrices);
  const years = yearsPhrase(UAE_WARRANTY_YEARS, "ar");
  const page = {
    name: meta[locale].name,
    description: descriptionOf(locale, ppfPrices),
    url: `${SITE.url}/${locale}${UAE_PPF_PATH}`,
    imageUrl: SITE.url + hero,
  };
  // The answers carry price tokens: fill them from the live list.
  const faq = fillText(ar ? [
    {
      question: "أين يتم تركيب فيلم الحماية في الإمارات؟",
      answer: "في الشارقة. يمكنك إحضار سيارتك من أي إمارة. نرسل لك العنوان ونؤكد الموعد عبر واتساب، فانتظر تأكيدهما قبل التوجه إلى المركز.",
    },
    {
      question: "كم تكلفة تركيب فيلم الحماية في الإمارات؟",
      answer: "يبدأ سعر فيلم VTEK Weather Armor PRO PLUS مع التركيب من {{ppfnum:pro-plus.front-end}} د.إ للواجهة الجزئية، و{{ppfnum:pro-plus.full-front}} د.إ للواجهة الكاملة، و{{ppfnum:pro-plus.full-body}} د.إ للهيكل بالكامل. ويزيد السعر للسيارات الأكبر كما في جدول الأسعار. يُسعَّر فيلم PRISM الملوّن لكل سيارة. وإذا كانت السيارة مغطاة بفيلم قديم أو تغليف، أخبرنا لنحسب تكلفة الإزالة أيضاً.",
    },
    {
      question: "كم مدة ضمان الفيلم في الإمارات؟",
      answer: `ضمان فيلم VTEK Weather Armor PRO PLUS عند تركيبه في الشارقة ${years}. ونؤكد مدة ضمان MATTE وPRISM مع السعر. اسأل أيضاً عن ضمان التركيب قبل تأكيد الموعد.`,
    },
    {
      question: "هل تكفي حماية الواجهة لرحلاتي بين دبي وأبوظبي؟",
      answer: "إذا كان همّك الرئيسي هو الحصى على الطريق السريع، فباقة الواجهة الكاملة تغطي الكبوت والصدام الأمامي والرفارف والمرايا والمصابيح الأمامية. اختر حماية الهيكل بالكامل إذا أردت تغطية الأبواب والسقف والأجزاء الخلفية أيضاً.",
    },
    {
      question: "ما الفرق بين الفيلم الشفاف والمطفي والملوّن؟",
      answer: "يحافظ فيلم PRO PLUS على لون الطلاء ولمعانه، ويمنح MATTE الطلاء مظهراً مطفياً، بينما يغيّر PRISM لون السيارة. نؤكد لك الخيارات المتاحة لسيارتك عبر واتساب.",
    },
    {
      question: "لماذا أتواصل مع رقم قطري لحجز التركيب في الإمارات؟",
      answer: `يتولى فريق ABK في الدوحة حجوزات الإمارات عبر واتساب على الرقم ${SITE.phone}. يتم التركيب في الشارقة، والأسعار في هذه الصفحة بالدرهم. أما أسعار قطر وضماناتها وشروط الحجز فيها فتخصّ التركيب في الدوحة فقط.`,
    },
    {
      question: "كيف أقارن بين عرضين لتركيب أفلام الحماية؟",
      answer: "قارن نوع الفيلم والأجزاء المشمولة في كل عرض. تأكد مثلاً من تغطية الكبوت بالكامل أو جزء منه فقط، واسأل عن تكلفة إزالة الفيلم القديم ومن يتحمل ضمان الفيلم وضمان التركيب في الإمارات ومدة كل منهما.",
    },
    {
      question: "هل تكفي رسالة واتساب لتأكيد الحجز؟",
      answer: "ليس بعد. تفتح رسالة جاهزة في واتساب فيها سيارتك والباقة والسعر لتراجعها وترسلها بنفسك. يتم الحجز بعد أن نؤكد لك العنوان والموعد. لا يلزم الدفع لإرسال الرسالة.",
    },
  ] : [
    {
      question: "Where in the UAE is the film fitted?",
      answer: "In Sharjah. You can bring your car from any emirate. We send the address and confirm your date on WhatsApp, so wait for both before you travel.",
    },
    {
      question: "How much does PPF installation cost in the UAE?",
      answer: "VTEK Weather Armor PRO PLUS with fitting starts at AED {{ppfnum:pro-plus.front-end}} for Partial Front, AED {{ppfnum:pro-plus.full-front}} for Full Front and AED {{ppfnum:pro-plus.full-body}} for Full Body. Larger cars cost more, as the price table shows. PRISM colour film is priced per car. If your car has old PPF or a wrap, let us know so we can quote for removal too.",
    },
    {
      question: "How long is the film warranty in the UAE?",
      answer: `VTEK Weather Armor PRO PLUS fitted in Sharjah has a ${UAE_WARRANTY_YEARS}-year film warranty. For MATTE and PRISM we confirm the term with your price. Ask about the fitting guarantee too before you confirm a date.`,
    },
    {
      question: "Is front protection enough for the Dubai to Abu Dhabi drive?",
      answer: "If highway stone chips are your main concern, Full Front covers the bonnet, front bumper, front fenders, mirrors and headlights. Choose Full Body if you also want protection for the doors, roof and rear panels.",
    },
    {
      question: "What’s the difference between gloss, matte and colour film?",
      answer: "PRO PLUS keeps the original paint colour and gloss visible. MATTE softens reflections for a satin finish. PRISM changes the colour. We confirm the finishes available for your car on WhatsApp.",
    },
    {
      question: "Why does ABK use a Qatar number for UAE bookings?",
      answer: `ABK’s Doha team handles UAE bookings on WhatsApp at ${SITE.phone}. The film is fitted in Sharjah and the prices on this page are in AED. Our Qatar prices, warranties and booking terms apply to installation in Doha only.`,
    },
    {
      question: "How do I compare two PPF quotes?",
      answer: "Match the film and covered panels first. For example, check whether each quote covers the whole bonnet or just its leading edge. Ask about old film removal, who covers film defects and fitting issues in the UAE, and how long each warranty lasts.",
    },
    {
      question: "Does the WhatsApp message book my appointment?",
      answer: "Not yet. WhatsApp opens with your car, package and price filled in for you to review and send. Your booking is made once we confirm the address and date. There’s no payment to send the message.",
    },
  ], catalogue, locale);

  return (
    <Shell
      audience="b2c" locale={locale} floatingWhatsApp={false} retailPromo={false} compactFooter flushFooter
      footerTagline={ar ? "تركيب أفلام الحماية في الشارقة، والحجز مع فريق ABK في الدوحة." : "PPF fitting in Sharjah, booked with ABK’s Doha team."}
    >
      <JsonLd id="ld-webpage" data={webPageJsonLd({ ...page, locale, region: "AE", dateModified: [catalogue.ppfPricesUpdated, UAE_OFFER_UPDATED_AT].sort().at(-1)! })} />
      <JsonLd id="ld-service" data={uaePpfServiceJsonLd({ ...page, locale, prices: priceList })} />
      <JsonLd id="ld-breadcrumb" data={breadcrumbJsonLd([
        { name: nav("home"), url: `${SITE.url}/${locale}` },
        { name: nav("ppfInstallUae"), url: page.url },
      ])} />
      <JsonLd id="ld-faq" data={faqJsonLd(faq)} />

      <section className={styles.hero} aria-labelledby="ppf-uae">
        <div className={styles.photo}>
          <Image src={hero} alt={meta[locale].alt} fill preload sizes="100vw" className="object-cover" />
        </div>
        <Container>
          <div className={styles.intro}>
            <p className={styles.eyebrow}><bdi dir="ltr">{filmName(UAE_DEFAULT_FILM).en}</bdi></p>
            <h1 id="ppf-uae" className={styles.title}>
              {ar ? <>تركيب أفلام حماية الطلاء{" "}<br /><bdi dir="ltr">PPF</bdi> في <span>الشارقة</span>، الإمارات</> : <>PPF installation{" "}<br />in <span>Sharjah</span>, UAE</>}
            </h1>
            <p className={styles.description}>
              {ar
                ? `حماية للواجهة أو للسيارة بالكامل بسعر ثابت بالدرهم يشمل الفيلم والتركيب، مع ضمان ${years} لفيلم PRO PLUS.`
                : `Front or full body protection at a set price in AED, film and fitting included. PRO PLUS has a ${UAE_WARRANTY_YEARS}-year film warranty.`}
            </p>
            <div className={styles.actions}>
              <a href="#quote" className={buttonClasses("primary", "lg")}>
                {ar ? "اعرف سعر سيارتك" : "See your price"}
                <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
              </a>
              <a
                href={buildUaePpfWhatsAppUrl(locale)}
                target="_blank" rel="noopener noreferrer" data-placement="ppf_uae_hero"
                className="plausible-event-name=whatsapp_click plausible-event-audience=b2c"
              >
                <WhatsAppIcon className="size-5" />
              {ar ? "اسأل عبر واتساب" : "Ask on WhatsApp"}
              </a>
            </div>
          </div>
        </Container>
      </section>

      <UaePpfQuote locale={locale} ppfPrices={ppfPrices} />

      <section className="py-10 lg:py-16">
        <Container className="grid gap-5 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
          <div>
            <h2 className="text-title font-semibold lg:pt-3 lg:text-[36px]">{ar ? "قبل التركيب" : "Before installation"}</h2>
            <Link href="/b2c/ppf-installation" className="mt-2 inline-flex min-h-11 items-center gap-1 text-footnote font-medium text-(--color-link) hover:underline">
              {nav("ppfInstallQatar")} <ChevronIcon className="size-3 rtl:-scale-x-100" />
            </Link>
          </div>
          <div className="border-t border-(--color-border)">
            {priceList.length > 0 && (
              <details className="group border-b border-(--color-border)">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium hover:text-(--color-link) [&::-webkit-details-marker]:hidden">
                  {ar ? "كل الأسعار بالدرهم" : "All prices in AED"}
                  <PlusIcon className="size-5 shrink-0 group-open:rotate-45 motion-safe:transition-transform" />
                </summary>
                {/* Target the content, not the summary, so following #prices opens it. */}
                <div id="prices" className="scroll-mt-32 pb-5">
                  <table className="w-full table-fixed border-collapse text-footnote tabular-nums sm:text-[15px]">
                    <caption className="pb-3 text-start leading-relaxed text-(--color-text)/75">
                      {ar
                        ? `${filmName(UAE_DEFAULT_FILM).ar}، شاملاً الفيلم والتركيب في ${UAE_PPF_CITY.ar}.`
                        : `${filmName(UAE_DEFAULT_FILM).en}, film and fitting in ${UAE_PPF_CITY.en} included.`}
                    </caption>
                    <thead>
                      <tr className="border-y border-(--color-border-soft)">
                        <th scope="col" className="w-[34%] py-3 pe-2 text-start font-medium">{ar ? "السيارة" : "Car"}</th>
                        {PRESET_COVERAGES.map((key) => <th key={key} scope="col" className="px-1 py-3 font-medium">{coveragePackages[key].title[locale]}</th>)}
                      </tr>
                    </thead>
                    <tbody>
                      {BODY_TYPES.map(({ key: body }) => (
                        <tr key={body} className="border-b border-(--color-border-soft)">
                          <th scope="row" className="py-3 pe-2 text-start font-medium">{coverageSizes[body][locale]}</th>
                          {PRESET_COVERAGES.map((key) => {
                            const row = priceList.find((p) => p.body === body && p.coverage === key);
                            return <td key={key} className="px-1 py-3 text-center font-semibold">{row ? formatAed(row.priceQar, locale) : "—"}</td>;
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
            {faq.map(({ question, answer }) => (
              <details key={question} className="group border-b border-(--color-border)">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium hover:text-(--color-link) [&::-webkit-details-marker]:hidden">
                  {question}
                  <PlusIcon className="size-5 shrink-0 group-open:rotate-45 motion-safe:transition-transform" />
                </summary>
                <p className="max-w-prose pb-5 text-[15px] leading-relaxed text-(--color-text)/75">
                  {answer.includes(SITE.phone)
                    ? <>{answer.split(SITE.phone)[0]}<bdi dir="ltr">{SITE.phone}</bdi>{answer.split(SITE.phone)[1]}</>
                    : answer}
                </p>
              </details>
            ))}
          </div>
        </Container>
      </section>
    </Shell>
  );
}
