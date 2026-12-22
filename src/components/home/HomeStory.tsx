import Image from "next/image";
import { useTranslations } from "next-intl";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ArrowUpRightIcon, ClockIcon, PinIcon } from "@/components/ui/Icons";
import { buyingGuides } from "@/data/articles";
import { EVIDENCE_CHECKED_AT, GOOGLE_REVIEWS } from "@/data/ppfEvidence";
import type { LocalizedText } from "@/data/products";
import { Link } from "@/i18n/navigation";
import { SITE } from "@/lib/constants";
import { formatNumber } from "@/lib/pricing";
import { buildWhatsAppUrl } from "@/lib/whatsapp";
import styles from "./HomeStory.module.css";

type Props = { locale: "en" | "ar" };

const tips = [
  {
    image: "/home/climate-sand.webp",
    title: { en: "Sand and dust", ar: "الرمال والغبار" },
    text: {
      en: "Rinse off loose sand before washing so the mitt doesn’t drag grit across the paint.",
      ar: "اشطف الرمال بالماء قبل الغسيل حتى لا تخدش حبيبات الرمل الطلاء أثناء المسح.",
    },
    category: "shampoo",
  },
  {
    image: "/home/climate-heat.webp",
    title: { en: "Summer heat", ar: "حرارة الصيف" },
    text: {
      en: "Park in the shade and let the dashboard and seats cool before applying an interior cleaner.",
      ar: "اركن السيارة في الظل واترك لوحة القيادة والمقاعد تبرد قبل استخدام منظّف المقصورة.",
    },
    category: "interior",
  },
  {
    image: "/home/climate-salt.webp",
    title: { en: "Salt and water spots", ar: "رذاذ البحر وبقع المياه" },
    text: {
      en: "Rinse off sea salt with fresh water. Towel-dry the paint before spots form.",
      ar: "اشطف أملاح البحر بالماء العذب وجفّف كل جزء بمنشفة مايكروفايبر نظيفة قبل ظهور بقع المياه.",
    },
    category: "tools",
  },
] as const;

const guideLabels: Record<string, LocalizedText> = {
  "ppf-cost-qatar": { en: "PPF prices in Qatar", ar: "أسعار أفلام حماية الطلاء في قطر" },
  "ceramic-coating-cost-qatar": { en: "Ceramic coating prices in Qatar", ar: "أسعار طلاء السيراميك في قطر" },
  "ppf-vs-ceramic-coating-qatar": { en: "PPF or ceramic coating?", ar: "فيلم حماية أم طلاء سيراميك؟" },
  "best-ppf-brands-qatar": { en: "Compare PPF brands", ar: "مقارنة علامات أفلام الحماية" },
  "window-tinting-rules-qatar-guide": { en: "Window tint rules and permits", ar: "قوانين تظليل النوافذ والتصاريح" },
  "how-to-protect-car-from-qatar-heat": { en: "Protect your car from the heat", ar: "كيف تحمي سيارتك من الحرارة" },
};

const heading = "text-title font-semibold text-balance rtl:leading-[1.3] lg:text-[34px]";
const arrow = "size-4 shrink-0 rtl:-scale-x-100";

function ClimateTips({ locale }: Props) {
  const categories = useTranslations("Categories");
  return (
    <section aria-labelledby="care-title" className="bg-white py-8 lg:py-14">
      <Container>
        <h2 id="care-title" className={heading}>
          {locale === "ar" ? "العناية بسيارتك في أجواء قطر" : "Car care for Qatar’s climate"}
        </h2>
        <ul className="mt-5 grid gap-5 md:grid-cols-3 lg:mt-7 lg:gap-7">
          {tips.map((tip) => (
            <li key={tip.category}>
              <Link href={`/b2c/categories/${tip.category}`} className={styles.tip}>
                <span className={styles.landscape}>
                  <Image
                    src={tip.image}
                    alt=""
                    fill
                    sizes="(min-width: 1280px) 380px, (min-width: 768px) 31vw, 24vw"
                    className="object-cover object-[40%_center]"
                  />
                </span>
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-semibold leading-tight lg:text-[20px]">{tip.title[locale]}</span>
                  <span className="mt-1.5 mb-3 flex-1 text-footnote leading-relaxed text-(--color-ink)/75 lg:text-[15px]">
                    {tip.text[locale]}
                  </span>
                  <span className={styles.action}>{categories(tip.category)} <ArrowRightIcon className={arrow} /></span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

function Showroom({ locale }: Props) {
  const ar = locale === "ar";
  const t = useTranslations("Contact");
  const reviewDate = new Date(EVIDENCE_CHECKED_AT).toLocaleDateString(ar ? "ar-QA" : "en-QA", {
    month: "short", year: "numeric", timeZone: "UTC",
  });
  const rating = formatNumber(GOOGLE_REVIEWS.rating, locale);
  const reviews = formatNumber(GOOGLE_REVIEWS.count, locale);
  const hours = (range: string) => range.replaceAll(" ", "").replace(/\d/g, (digit) => ar ? "٠١٢٣٤٥٦٧٨٩"[Number(digit)] : digit);

  return (
    <section
      id="showroom"
      aria-labelledby="showroom-title"
      className="scroll-mt-[var(--header-h)] bg-[#141619] py-8 text-white lg:py-14"
    >
      <Container className="grid items-center gap-6 md:grid-cols-[2fr_3fr] lg:grid-cols-2 lg:gap-14">
        <div className={styles.studio}>
          <div>
            <Image
              src="/home/abk-office-branding.webp"
              alt={ar ? "عيّنات أفلام VTEK في معرض ABK بمسيمير" : "VTEK film samples at ABK’s Mesaimeer showroom"}
              fill
              sizes="(min-width: 1024px) 285px, (min-width: 768px) 39vw, 48vw"
              className="object-cover"
            />
          </div>
          <div>
            <Image
              src="/home/abk-office-shelves.webp"
              alt={ar ? "رفوف منتجات العناية بالسيارات في المعرض" : "Detailing supplies on the showroom shelves"}
              fill
              sizes="(min-width: 1024px) 285px, 48vw"
              className="object-cover"
            />
          </div>
        </div>
        <div className="min-w-0">
          <h2 id="showroom-title" className={heading}>
            {ar ? "زوروا معرضنا في مسيمير" : "Visit our Mesaimeer showroom"}
          </h2>
          <p className={styles.brands}>
            {ar ? "نحن موزّع معتمد في قطر لعلامات " : "ABK is an authorised distributor in Qatar for "}
            <Link href="/b2c/brands/vtek">VTEK</Link>
            {ar ? " و" : ", "}
            <Link href="/b2c/brands/autotriz">Autotriz</Link>
            {ar ? " و" : " and "}
            <Link href="/b2c/brands/briller">Briller</Link>
            {ar ? "، ومورّد معتمد لمنتجات " : ", and an authorised supplier of "}
            <Link href="/b2c/brands/grizzly">Grizzly</Link>.{" "}
            <Link href="/b2c/brands/vorqn">VORQN LABS</Link>
            {ar ? " قريباً." : " films are coming soon."}
          </p>
          <div className="mt-4 grid gap-2 text-footnote text-white/85">
            <p className="flex items-start gap-2.5">
              <PinIcon className="mt-0.5 size-4 shrink-0 text-(--color-brand)" />
              {t("addressValue")}
            </p>
            <p className="flex items-start gap-2.5">
              <ClockIcon className="mt-0.5 size-4 shrink-0 text-(--color-brand)" />
              <span className="flex flex-wrap gap-x-2">
                <span>{t("hoursSatToThu")}</span>
                <bdi dir="ltr">{hours(SITE.hours.weekdaysMorning)} · {hours(SITE.hours.weekdaysEvening)}</bdi>
                <span className="basis-full">{t("hoursFri")} · {t("hoursClosed")}</span>
              </span>
            </p>
          </div>
          <a className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-[13px] hover:underline sm:text-footnote" href={GOOGLE_REVIEWS.url} target="_blank" rel="noopener noreferrer">
            <span className="text-(--color-brand)" aria-hidden>★</span>
            <span className="text-balance">{ar ? `${rating} على Google · ${reviews} مراجعة · ${reviewDate}` : `${rating} on Google · ${reviews} reviews · ${reviewDate}`}</span>
            <ArrowUpRightIcon className="size-3.5 shrink-0 rtl:-scale-x-100" />
          </a>
          <div className={styles.buttons}>
            <a href={SITE.mapsUrl} target="_blank" rel="noopener noreferrer">
              {ar ? "الاتجاهات" : "Directions"} <ArrowUpRightIcon className={arrow} />
            </a>
            <a
              href={buildWhatsAppUrl({ audience: "b2c", locale })}
              className="plausible-event-name=whatsapp_click plausible-event-audience=b2c"
              data-placement="home_showroom"
              target="_blank"
              rel="noopener noreferrer"
            >
              <WhatsAppIcon className="size-4 shrink-0" /> {ar ? "واتساب" : "WhatsApp"}
            </a>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-5 text-footnote font-medium">
            <Link href="/contact" className="inline-flex min-h-11 items-center hover:underline">
              {ar ? "اتصل بنا" : "Contact ABK"}
            </Link>
            <Link href="/about" className="inline-flex min-h-11 items-center hover:underline">
              {ar ? "عن ABK" : "About ABK"}
            </Link>
            <Link href="/b2c/products?pack=trade" rel="nofollow" className="inline-flex min-h-11 items-center gap-2 hover:underline">
              {ar ? "تسوّق بالجملة" : "Shop wholesale"} <ArrowRightIcon className={arrow} />
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}

function Guides({ locale }: Props) {
  const ar = locale === "ar";
  return (
    <section aria-labelledby="guides-title" className="bg-white py-8 lg:py-14">
      <Container className="grid gap-4 lg:grid-cols-[1fr_2fr] lg:gap-12">
        <div className="flex flex-wrap items-center justify-between gap-x-3 lg:block">
          <h2 id="guides-title" className={heading}>{ar ? "أدلة الشراء" : "Buying guides"}</h2>
          <Link href="/b2c/blog" className={`${styles.action} min-h-11 lg:mt-2`}>
            {ar ? "كل الأدلة" : "All guides"} <ArrowRightIcon className={arrow} />
          </Link>
        </div>
        <ul className="grid gap-x-8 sm:grid-cols-2">
          {buyingGuides().map(({ slug, title }) => (
            <li key={slug} className="border-t border-(--color-border)">
              <Link href={`/b2c/blog/${slug}`} className={styles.guide}>
                {guideLabels[slug]?.[locale] ?? title[locale]}
                <ArrowRightIcon className={arrow} />
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

export function HomeStory({ locale }: Props) {
  return (
    <>
      <ClimateTips locale={locale} />
      <Showroom locale={locale} />
      <Guides locale={locale} />
    </>
  );
}
