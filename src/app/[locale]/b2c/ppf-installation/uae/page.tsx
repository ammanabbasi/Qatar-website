import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { hasLocale } from "next-intl";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { Shell } from "@/components/layout/Shell";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { UaePpfQuote } from "@/components/ppf/UaePpfQuote";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ChevronIcon, PlusIcon } from "@/components/ui/Icons";
import { buttonClasses } from "@/components/ui/Button";
import { fitTitle, pageMeta } from "@/lib/seo";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { breadcrumbJsonLd, faqJsonLd, uaePpfServiceJsonLd, webPageJsonLd } from "@/lib/jsonld";
import { buildUaePpfWhatsAppUrl } from "@/lib/whatsapp";
import styles from "./page.module.css";

type Props = { params: Promise<{ locale: string }> };
const hero = "/ppf/uae-installation.webp";
const meta = {
  en: {
    name: "PPF Installation in the UAE | VTEK Paint Protection Film",
    description: "Compare partial front, full front and full body VTEK PPF. Ask ABK on WhatsApp for a fitted price in AED and check availability in your emirate.",
    alt: "Illustration of clear paint protection film being fitted to a car against the Dubai skyline",
  },
  ar: {
    name: "تركيب أفلام حماية الطلاء PPF في الإمارات",
    description: "قارن بين حماية الواجهة وحماية السيارة بالكامل بأفلام VTEK PPF. اطلب من ABK عبر واتساب سعر الفيلم والتركيب بالدرهم وتحقق من التوفر في إمارتك.",
    alt: "صورة توضيحية لتركيب فيلم حماية شفاف على سيارة وخلفها أبراج دبي",
  },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const { name, description, alt } = meta[locale];
  return {
    title: fitTitle(name),
    description,
    keywords: locale === "ar"
      ? ["تركيب PPF في الإمارات", "حماية طلاء السيارات", "VTEK"]
      : ["PPF installation UAE", "paint protection film UAE", "VTEK"],
    other: {
      "geo.region": "AE",
      "geo.placename": "United Arab Emirates",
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
  const page = {
    name: meta[locale].name,
    description: meta[locale].description,
    url: `${SITE.url}/${locale}${UAE_PPF_PATH}`,
    imageUrl: SITE.url + hero,
  };
  const faq = ar ? [
    {
      question: "هل يتوفر التركيب في إمارتي؟",
      answer: "نؤكد التوفر لكل طلب على حدة. اختر إمارتك من القائمة وأضف اسم منطقتك في رسالة واتساب. انتظر تأكيد موقع التركيب والموعد قبل التوجه إلى المركز.",
    },
    {
      question: "كيف أعرف تكلفة تركيب فيلم الحماية في الإمارات؟",
      answer: "يعتمد السعر على طراز السيارة والأجزاء التي تريد حمايتها ونوع الفيلم. أرسل اختياراتك لنحدد السعر بالدرهم شاملاً الفيلم والتركيب. إذا كانت السيارة مغطاة بفيلم قديم أو تغليف، أخبرنا لنحسب تكلفة الإزالة أيضاً.",
    },
    {
      question: "هل تكفي حماية الواجهة لرحلاتي بين دبي وأبوظبي؟",
      answer: "إذا كان همّك الرئيسي هو الحصى على الطريق السريع، فباقة الواجهة الكاملة تغطي الكبوت والصدام الأمامي والرفارف والمرايا والمصابيح الأمامية. اختر حماية الهيكل بالكامل إذا أردت تغطية الأبواب والسقف والأجزاء الخلفية أيضاً.",
    },
    {
      question: "ما الفرق بين الفيلم الشفاف والمطفي والملوّن؟",
      answer: "يحافظ فيلما PRO وPRO PLUS على لون الطلاء ولمعانه، ويمنح MATTE الطلاء مظهراً مطفياً، بينما يغيّر PRISM لون السيارة. يمكننا تأكيد الخيارات المتاحة عند طلب عرض السعر.",
    },
    {
      question: "لماذا أتواصل مع رقم قطري لطلب التركيب في الإمارات؟",
      answer: `يتولى فريق ABK في الدوحة متابعة طلبات الإمارات عبر واتساب على الرقم ${SITE.phone}. نؤكد معك السعر بالدرهم وموقع التركيب في الإمارات حسب التوفر. الأسعار وشروط الحجز المنشورة لقطر تخصّ التركيب في الدوحة فقط.`,
    },
    {
      question: "كيف أقارن بين عرضين لتركيب أفلام الحماية؟",
      answer: "قارن نوع الفيلم والأجزاء المشمولة في كل عرض. تأكد مثلاً من تغطية الكبوت بالكامل أو جزء منه فقط، واسأل عن تكلفة إزالة الفيلم القديم ومن يتحمل ضمان الفيلم وضمان التركيب في الإمارات ومدة كل منهما.",
    },
    {
      question: "هل يُعدّ طلب السعر حجزاً؟",
      answer: "لا. تفتح رسالة جاهزة في واتساب لتراجعها وترسلها بنفسك. اسأل عن مدة التركيب وضمان الفيلم وضمان التركيب قبل تأكيد الموعد. لا يلزم الدفع لطلب عرض السعر.",
    },
  ] : [
    {
      question: "Is installation available in my emirate?",
      answer: "We check availability for each enquiry. Select your emirate and add your neighbourhood to the WhatsApp message. Wait for confirmation of the fitting location and date before you travel.",
    },
    {
      question: "How much does PPF installation cost in the UAE?",
      answer: "The price depends on your car, the panels you want covered and the film you choose. Send us your selection for an AED quote that includes film and fitting. If your car has old PPF or a wrap, let us know so we can quote for removal too.",
    },
    {
      question: "Is front protection enough for the Dubai to Abu Dhabi drive?",
      answer: "If highway stone chips are your main concern, Full Front covers the bonnet, front bumper, front fenders, mirrors and headlights. Choose Full Body if you also want protection for the doors, roof and rear panels.",
    },
    {
      question: "What’s the difference between gloss, matte and colour film?",
      answer: "PRO and PRO PLUS keep the original paint colour and gloss visible. MATTE softens reflections for a satin finish. PRISM changes the colour. Ask which finishes are available for your car when you request a quote.",
    },
    {
      question: "Why does ABK use a Qatar number for UAE quotes?",
      answer: `ABK’s Doha team handles UAE enquiries on WhatsApp at ${SITE.phone}. The team checks the fitting location in the UAE and quotes in AED. Our published Qatar prices and booking terms apply to installation in Doha only.`,
    },
    {
      question: "How do I compare two PPF quotes?",
      answer: "Match the film and covered panels first. For example, check whether each quote covers the whole bonnet or just its leading edge. Ask about old film removal, who covers film defects and fitting issues in the UAE, and how long each warranty lasts.",
    },
    {
      question: "Does requesting a quote book an appointment?",
      answer: "No. WhatsApp opens with a message for you to review and send. Ask about fitting time, film warranty and workmanship cover before confirming an appointment. There’s no payment to request a quote.",
    },
  ];

  return (
    <Shell
      audience="b2c" locale={locale} floatingWhatsApp={false} retailPromo={false} compactFooter flushFooter
      footerTagline={ar ? "للاستفسار عن تركيب أفلام الحماية في الإمارات، تواصل مع فريق ABK في الدوحة." : "ABK’s Doha team handles UAE installation enquiries."}
    >
      <JsonLd id="ld-webpage" data={webPageJsonLd({ ...page, locale, region: "AE", dateModified: "2026-12-28" })} />
      <JsonLd id="ld-service" data={uaePpfServiceJsonLd(page)} />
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
            <p className={styles.eyebrow}><bdi dir="ltr">VTEK Weather Armor</bdi></p>
            <h1 id="ppf-uae" className={styles.title}>
              {ar ? <>تركيب أفلام حماية الطلاء{" "}<br /><bdi dir="ltr">PPF</bdi> في <span>الإمارات</span></> : <>PPF installation{" "}<br />in the <span>UAE</span></>}
            </h1>
            <p className={styles.description}>
              {ar
                ? "اختر حماية الواجهة أو السيارة بالكامل. أرسل لنا إمارتك وطراز سيارتك عبر واتساب لنتحقق من التوفر ونحدد سعر الفيلم والتركيب بالدرهم."
                : "Choose front or full body paint protection film. Send ABK your emirate and car model on WhatsApp to check availability and get a quote in AED for film and fitting."}
            </p>
            <div className={styles.actions}>
              <a href="#quote" className={buttonClasses("primary", "lg")}>
                {ar ? "اطلب عرض سعر" : "Get a quote"}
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

      <UaePpfQuote locale={locale} />

      <section className="py-10 lg:py-16">
        <Container className="grid gap-5 lg:grid-cols-[1fr_1.8fr] lg:gap-16">
          <div>
            <h2 className="text-title font-semibold lg:pt-3 lg:text-[36px]">{ar ? "قبل التركيب" : "Before installation"}</h2>
            <Link href="/b2c/ppf-installation" className="mt-2 inline-flex min-h-11 items-center gap-1 text-footnote font-medium text-(--color-link) hover:underline">
              {nav("ppfInstallQatar")} <ChevronIcon className="size-3 rtl:-scale-x-100" />
            </Link>
          </div>
          <div className="border-t border-(--color-border)">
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
