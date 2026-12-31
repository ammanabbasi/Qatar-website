import type { ReactNode } from "react";
import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { CheckIcon, ChevronIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import { Link } from "@/i18n/navigation";
import { UAE_PPF_PATH } from "@/lib/constants";
import { listPriceQar, type VehicleBodySelection } from "@/data/ppfInstall";
import type { PpfPriceRow } from "@/data/ppfPriceSeed";
import { formatQar } from "@/lib/pricing";
import { coverageSizes } from "./PpfCoverage";
import styles from "./PpfHero.module.css";

type Props = {
  locale: "en" | "ar";
  ppfPrices: PpfPriceRow[];
  body: VehicleBodySelection | null;
  vehicle: string;
  children: ReactNode;
};

export function PpfHero({ locale, ppfPrices, body, vehicle, children }: Props) {
  const ar = locale === "ar";
  const size = body ?? "sedan";
  // Null for an unlisted car, or a size the price list has no row for: WhatsApp quotes it.
  const amount = size === "custom" ? null : listPriceQar(ppfPrices, "pro", "full-body", size);
  const price = amount === null ? null : formatQar(amount, locale);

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
              <bdi dir="ltr">VTEK Weather Armor</bdi>
              <Link
                href={UAE_PPF_PATH}
                aria-label={ar ? "تركيب أفلام حماية الطلاء في الإمارات" : "PPF installation in the UAE"}
                className="inline-flex items-center gap-1 py-3 -my-3 font-medium tracking-normal text-white normal-case whitespace-nowrap before:me-2 before:h-4 before:border-s before:border-white/30 hover:underline"
              >
                {ar ? "سعر التركيب في الإمارات" : "UAE PPF quotes"}
                <ChevronIcon className="size-3 rtl:-scale-x-100" />
              </Link>
            </p>
            <h1 id="ppf-title" className={styles.title}>
              {ar ? <>تركيب أفلام حماية{" "}<br />الطلاء PPF في الدوحة</> : <>Paint protection{" "}<br />film (PPF) in Doha</>}
            </h1>
            <p className={styles.sub}>
              {size === "custom" || price === null ? (
                ar ? "نؤكد سعر سيارتك عبر واتساب." : "We’ll confirm your car’s price on WhatsApp."
              ) : body ? (
                <><bdi>{vehicle || coverageSizes[size][locale]}</bdi> · {ar ? "الهيكل بالكامل بفيلم PRO" : "Full body PRO"} <strong>{price}</strong></>
              ) : ar ? (
                <>حماية كاملة لسيارات السيدان من <strong>{price}</strong></>
              ) : (
                <>Full body from <strong>{price}</strong> for sedans.</>
              )}
              <br />
              {ar ? "يشمل السعر فيلم VTEK الأصلي والتركيب." : "Genuine VTEK film and fitting included."}
            </p>
            {children}
          </div>
        </Container>
      </section>
      <div className={styles.proofs}>
        <Container>
          <ul>
            <li><ShieldCheckIcon />{ar ? "تركيب لدى مركز معتمد من VTEK" : "VTEK-authorised installer"}</li>
            <li><CheckIcon />{ar ? "ضمان إلكتروني مسجّل" : "Registered e-warranty"}</li>
            <li><CheckIcon />{ar ? "ضمان تركيب من ABK لمدة ١٢ شهراً" : "12-month ABK fitting guarantee"}</li>
          </ul>
        </Container>
      </div>
    </>
  );
}
