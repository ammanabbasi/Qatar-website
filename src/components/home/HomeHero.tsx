import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ArrowUpRightIcon, ChevronIcon, PinIcon, SparkleIcon, TruckIcon } from "@/components/ui/Icons";
import { DELIVERY, DISCOUNT_ENTRY, DISCOUNT_TOP, formatPercent, formatQar } from "@/lib/pricing";
import { fromPrice } from "@/lib/ppfOffer";
import { isLaunchPrice, type PpfPrices } from "@/data/ppfInstall";
import { LaunchTag } from "@/components/ppf/LaunchTag";
import { TodaysPrice, WhileOffer } from "@/components/ppf/launchOffer";
import styles from "./HomeHero.module.css";

type Props = { locale: "en" | "ar" };

export function HomeHero({ locale, ppfPrices }: Props & { ppfPrices: PpfPrices }) {
  const t = useTranslations("Home");
  const frontFrom = fromPrice(ppfPrices, "front-end");
  return (
    <>
      <section aria-labelledby="home-title" className={styles.hero}>
        <div className={styles.photo} aria-hidden="true">
          <Image
            src="/home/hero-showroom.webp"
            alt=""
            fill
            sizes="(min-width: 1600px) 1080px, (min-width: 768px) 68vw, 100vw"
            preload
          />
        </div>
        <Container>
          <div className={styles.copy}>
            <p className={styles.kicker}><bdi dir="ltr">{t("heroEyebrowB2c")}</bdi></p>
            <h1 id="home-title">
              {t("heroTitleLine1B2c")}<br />{t("heroTitleLine2B2c")}
            </h1>
            <p className={styles.lead}>
              {t("heroBodyB2c")}
              {frontFrom !== null && (
                <>
                  <br />
                  {t("heroPrice")} <span className="whitespace-nowrap"><TodaysPrice price={frontFrom} locale={locale} />.</span>
                  {isLaunchPrice(frontFrom) && <WhileOffer on> <LaunchTag locale={locale} className="ms-1" /></WhileOffer>}
                </>
              )}
            </p>
            <div className={styles.actions}>
              <Link href="/b2c/products" className={styles.primary}>
                {t("heroCtaProductsB2c")}<ArrowRightIcon className="size-[18px] rtl:-scale-x-100" />
              </Link>
              <a href="#ppf-installation">{t("heroCompare")}</a>
            </div>
            <Link href="/b2c/products?pack=trade" rel="nofollow" className={styles.bulk}>
              {t("heroCtaQuoteB2c")}
              <ArrowUpRightIcon className="size-4 rtl:-scale-x-100" />
            </Link>
          </div>
        </Container>
      </section>
      <StoreBenefits locale={locale} />
    </>
  );
}

// Keep the discount with merchandise and explain the thresholds on demand.
// Native disclosure and links also work before hydration.
function StoreBenefits({ locale }: Props) {
  const ar = locale === "ar";
  const delivery = formatQar(DELIVERY.freeThresholdQar, locale);
  const top = formatPercent(DISCOUNT_TOP.percent, locale);
  const first = formatPercent(DISCOUNT_ENTRY.percent, locale);
  const entry = formatQar(DISCOUNT_ENTRY.minSubtotalQar, locale);
  const highest = formatQar(DISCOUNT_TOP.minSubtotalQar, locale);

  return (
    <div className={styles.benefits}>
      <Container className={styles.items}>
        <span className={styles.shipping}>
          <TruckIcon />
          <span>{ar ? "توصيل مجاني من " : "Free delivery from "}<bdi>{delivery}</bdi></span>
        </span>
        <details>
          <summary>
            <SparkleIcon />
            <span>{ar ? `خصم حتى ${top} على المنتجات` : `Up to ${top} off product orders`}</span>
            <ChevronIcon className={styles.chevron} />
          </summary>
          <p>
            {ar
              ? `خصم ${first} من ${entry} و${top} من ${highest}. يُطبّق تلقائياً على طلبات التجزئة، ولا يشمل الجملة أو تركيب أفلام الحماية.`
              : `${first} off from ${entry} and ${top} off from ${highest}. Applied automatically to retail orders. Wholesale and PPF installation are excluded.`}
          </p>
        </details>
        <a href="#showroom"><PinIcon />{ar ? "معرض مسيمير" : "Mesaimeer showroom"}</a>
      </Container>
    </div>
  );
}
