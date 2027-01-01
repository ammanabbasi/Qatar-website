import type { ReactNode } from "react";
import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { CheckIcon, ChevronIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { Link } from "@/i18n/navigation";
import { UAE_PPF_PATH } from "@/lib/constants";
import { DEFAULT_FILM, filmName, isLaunchPrice, quotePpf, type PpfPrices, type VehicleBodySelection } from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatQar } from "@/lib/pricing";
import { LaunchBanner, LaunchSaving } from "./LaunchTag";
import { coverageSizes } from "./PpfCoverage";
import styles from "./PpfHero.module.css";

type Props = {
  locale: "en" | "ar";
  ppfPrices: PpfPrices;
  body: VehicleBodySelection | null;
  vehicle: string;
  children: ReactNode;
};

export function PpfHero({ locale, ppfPrices, body, vehicle, children }: Props) {
  const ar = locale === "ar";
  const size = body ?? "sedan";
  // Null for an unlisted car, or a size the price list has no row for: WhatsApp quotes it.
  const price = quotePpf(ppfPrices, { body: size, coverage: "full-body", film: DEFAULT_FILM, parts: [] });
  const onOffer = isLaunchPrice(price);
  const offer = OFFER_TEXT[locale];
  const included = ar ? "يشمل السعر الفيلم والتركيب." : "Film and fitting included.";

  return (
    <>
      <section id="quote" className={styles.hero} aria-labelledby="ppf-title">
        <div className={styles.photo} aria-hidden="true">
          <Image
            src="/ppf/film-installation.webp"
            alt=""
            fill
            preload
            sizes="(min-width: 1200px) 80vw, 100vw"
            className="object-cover"
          />
        </div>
        <Container>
          <div className={styles.intro}>
            <p className={styles.eyebrow}>
              <bdi dir="ltr">VORQN ARMOR<span className="max-sm:hidden"> · ARMOR&nbsp;X</span></bdi>
              <Link
                href={UAE_PPF_PATH}
                aria-label={ar ? "تركيب أفلام حماية الطلاء في الإمارات" : "PPF installation in the UAE"}
                className="inline-flex items-center gap-1 py-3 -my-3 font-medium tracking-normal text-white normal-case whitespace-nowrap before:me-2 before:h-4 before:border-s before:border-white/30 hover:underline"
              >
                {ar ? "أسعار التركيب في الإمارات" : "UAE PPF prices"}
                <ChevronIcon className="size-3 rtl:-scale-x-100" />
              </Link>
            </p>
            <h1 id="ppf-title" className={styles.title}>
              {ar ? <>تركيب أفلام حماية{" "}<br />الطلاء PPF في الدوحة</> : <>Paint protection{" "}<br />film (PPF) in Doha</>}
            </h1>
            {ppfPrices.launchOffer && <LaunchBanner large locale={locale} className="mb-4 sm:mb-5" />}
            {size === "custom" || price.priceQar === null ? (
              <p className={styles.sub}>{ar ? "نؤكد سعر سيارتك عبر واتساب." : "We’ll confirm your car’s price on WhatsApp."} {included}</p>
            ) : (
              <div className={styles.sub}>
                <p>
                  {ar ? "الهيكل بالكامل بفيلم" : "Full body in"} <bdi>{filmName(DEFAULT_FILM)[locale]}</bdi>{ar ? "، " : ", "}
                  <bdi>{vehicle || coverageSizes[size][locale]}</bdi>
                </p>
                <p className={styles.price}>
                  <strong>{formatQar(price.priceQar, locale)}</strong>
                  {onOffer && <LaunchSaving dark locale={locale} price={price} />}
                </p>
                <p>{onOffer && <><b>{offer.regular(formatQar(price.regularQar!, locale))}</b>. </>}{included}</p>
              </div>
            )}
            {children}
          </div>
        </Container>
      </section>
      <div className={styles.proofs}>
        <Container>
          <ul>
            <li><ShieldCheckIcon />{ar ? "ضمان مكتوب للفيلم ٨ أو ١٠ سنوات" : "Written film warranty, 8 or 10 years"}</li>
            <li><CheckIcon />{ar ? "تركيب لدى مركز معتمد في الدوحة" : "Fitted by an approved centre in Doha"}</li>
            <li><CheckIcon />{ar ? "ضمان تركيب من ABK لمدة ١٢ شهراً" : "12-month ABK fitting guarantee"}</li>
          </ul>
        </Container>
      </div>
    </>
  );
}
