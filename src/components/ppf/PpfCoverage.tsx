import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ClockIcon, SlidersIcon } from "@/components/ui/Icons";
import {
  BODY_TYPES,
  DEFAULT_FILM,
  PRESET_COVERAGES,
  filmName,
  quotePpf,
  quotePpfRange,
  type BodyType,
  type PpfPrices,
  type PresetCoverage,
  type VehicleBodySelection,
} from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatNumber, formatQar } from "@/lib/pricing";
import { LaunchTag } from "./LaunchTag";
import type { Model } from "./studio/models";
import styles from "./PpfCoverage.module.css";

type Props = {
  locale: "en" | "ar";
  ppfPrices: PpfPrices;
  body: VehicleBodySelection | null;
  vehicle: string;
  /** The car in the pictures. */
  model: Model;
  onBodyChange: (body: BodyType) => void;
  onChoose: (key: PresetCoverage) => void;
  onCustom: () => void;
  onUnknown: () => void;
};

export const coverageSizes = {
  sedan: { en: "Sedan", ar: "سيدان" },
  suv: { en: "Mid SUV", ar: "SUV متوسطة" },
  "large-suv": { en: "Large SUV / Sports car", ar: "SUV كبيرة / سيارة رياضية" },
};

export const coveragePackages = {
  "front-end": {
    title: { en: "Partial Front", ar: "الواجهة الجزئية" },
    duration: { en: "5–7 hours", ar: "٥–٧ ساعات" },
    summary: {
      en: "Full bumper and about 40 cm of the bonnet and front fenders. A film edge stays visible.",
      ar: "الصدام الأمامي بالكامل وأول ٤٠ سم تقريباً من الكبوت والرفارف الأمامية. تبقى حافة الفيلم ظاهرة.",
    },
  },
  "full-front": {
    title: { en: "Full Front", ar: "الواجهة الكاملة" },
    duration: { en: "1 day", ar: "يوم واحد" },
    summary: {
      en: "Full bonnet, front bumper and front fenders. No film line across the bonnet.",
      ar: "تغطية كاملة للكبوت والصدام الأمامي والرفارف الأمامية دون خط ظاهر على الكبوت.",
    },
  },
  "full-body": {
    title: { en: "Full Body", ar: "الهيكل بالكامل" },
    duration: { en: "2–3 days", ar: "٢–٣ أيام" },
    summary: {
      en: "All 12 exterior zones, including doors, side skirts, roof and rear panels.",
      ar: "جميع المناطق الخارجية الـ١٢، بما فيها الأبواب والعتبات الجانبية والسقف والأجزاء الخلفية.",
    },
  },
};

export function PpfCoverage({ locale, ppfPrices, body, vehicle, model, onBodyChange, onChoose, onCustom, onUnknown }: Props) {
  const ar = locale === "ar";
  const size = body ?? "sedan";
  const estimate = size === "custom";
  const offer = OFFER_TEXT[locale];
  const film = filmName(DEFAULT_FILM)[locale];
  const onOffer = ppfPrices.launchOffer;
  const description = ar
    ? `${onOffer ? "أسعار الإطلاق" : estimate ? "أسعار تقريبية" : "أسعار"} لفيلم ${film} شاملة التركيب`
    : `${onOffer ? "Launch prices" : estimate ? "Estimated prices" : "Prices"} for ${film}, fitting included`;
  /** Low to high for a car we don't list, one price for the rest. */
  const amount = (low: number, high: number) =>
    low === high ? formatQar(low, locale) : (
      <>
        {!ar && "QAR "}
        <bdi dir="ltr">{formatNumber(low, locale)}–{formatNumber(high, locale)}</bdi>
        {ar && " ر.ق"}
      </>
    );

  return (
    <section
      id="coverage"
      aria-labelledby="coverage-title"
      tabIndex={-1}
      className="scroll-mt-[var(--header-h)] bg-(--color-bg) py-7 text-(--color-ink) outline-none sm:py-9 lg:py-12"
    >
      <Container>
        <div className="flex flex-col gap-4 min-[880px]:flex-row min-[880px]:items-center min-[880px]:justify-between">
          <div className="min-w-0">
            <h2 id="coverage-title" className="text-title font-semibold tracking-tight lg:text-[36px]">
              {ar ? "قارن باقات الحماية" : "Compare coverage"}
            </h2>
            <p className="mt-1.5 text-[15px] wrap-anywhere text-(--color-text)/75 lg:text-base" aria-live="polite" aria-atomic="true">
              {vehicle && <><bdi>{vehicle}</bdi> · </>}
              {description}{onOffer && <>{ar ? "، " : ". "}{offer.until}</>}.
            </p>
          </div>
          <div className={styles.sizes} role="group" aria-label={ar ? "حجم السيارة" : "Vehicle size"}>
            {BODY_TYPES.map(({ key }) => (
              <button
                type="button"
                key={key}
                aria-pressed={size === key}
                onClick={() => { if (key !== size) onBodyChange(key); }}
              >
                {coverageSizes[key][locale]}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.choices}>
          {PRESET_COVERAGES.map((key) => {
            const { title, duration, summary } = coveragePackages[key];
            const job = { coverage: key, film: DEFAULT_FILM, parts: [] };
            const one = quotePpf(ppfPrices, { ...job, body: size });
            const price = estimate ? quotePpfRange(ppfPrices, job)
              : one.priceQar === null ? null
                : { minQar: one.priceQar, maxQar: one.priceQar, regularMinQar: one.regularQar!, regularMaxQar: one.regularQar! };
            return (
              <button
                type="button"
                key={key}
                aria-haspopup="dialog"
                className={styles.card}
                onClick={() => onChoose(key)}
              >
                <span className={styles.art} key={model}>
                  <Image src={`/ppf/3d/${model}/${key}.webp`} alt="" width={900} height={540} sizes="(min-width: 880px) 300px, 34vw" />
                </span>
                <span className={styles.title}>
                  <strong>{title[locale]}</strong>
                  <span className={styles.duration}>
                    <ClockIcon className="size-4" />
                    {duration[locale]}
                  </span>
                </span>
                <span className={styles.summary}>{summary[locale]}</span>
                <span className={styles.price}>
                  <span>
                    <span className={styles.now}>
                      <strong>{price ? amount(price.minQar, price.maxQar) : ar ? "حسب الطلب" : "On request"}</strong>
                      {price && onOffer && <LaunchTag locale={locale} />}
                    </span>
                    {price && onOffer && <small>{ar ? "السعر المعتاد " : "Regular price "}{amount(price.regularMinQar, price.regularMaxQar)}</small>}
                  </span>
                  <ArrowRightIcon className="rtl:-scale-x-100" />
                </span>
              </button>
            );
          })}
        </div>

        <p className="mt-4 text-footnote text-(--color-text)/75">
          {ar
            ? "تشمل جميع الباقات المرايا الجانبية والمصابيح الأمامية. اختر باقة للاطلاع على خيارات الفيلم."
            : "All packages include side mirrors and headlights. Choose a package to compare films."}
        </p>
        <div className={styles.actions}>
          <button type="button" aria-haspopup="dialog" onClick={onCustom}>
            <SlidersIcon className="size-4" />
            {ar ? "اختر أجزاء محددة" : "Choose individual panels"}
          </button>
          <button type="button" aria-haspopup="dialog" onClick={onUnknown}>
            {ar ? "سيارتي غير مدرجة" : "My car isn’t listed"}
          </button>
          <a href="#prices">{ar ? "كل الأسعار" : "All prices"}</a>
        </div>
      </Container>
    </section>
  );
}
