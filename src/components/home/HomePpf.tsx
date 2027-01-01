"use client";

import Image from "next/image";
import { useState } from "react";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, SlidersIcon } from "@/components/ui/Icons";
import { coveragePackages } from "@/components/ppf/PpfCoverage";
import { LaunchBanner, LaunchTag } from "@/components/ppf/LaunchTag";
import { useTodaysPrices } from "@/components/ppf/launchOffer";
import { DEFAULT_FILM, PRESET_COVERAGES, filmName, filmOf, isLaunchPrice, quotePpf, type PpfPrices, type PresetCoverage } from "@/data/ppfInstall";
import { formatNumber, formatQar } from "@/lib/pricing";
import { UAE_PPF_PATH } from "@/lib/constants";
import styles from "./HomePpf.module.css";

export function HomePpf({ locale, ppfPrices }: { locale: "en" | "ar"; ppfPrices: PpfPrices }) {
  const ar = locale === "ar";
  const prices = useTodaysPrices(ppfPrices);
  const [selected, setSelected] = useState<PresetCoverage>("full-front");
  const current = coveragePackages[selected];
  const sedanPrice = (key: PresetCoverage) => {
    const price = quotePpf(prices, { body: "sedan", coverage: key, film: DEFAULT_FILM, parts: [] });
    return (
      <>
        <strong>{price.priceQar === null ? (ar ? "حسب الطلب" : "On request") : formatQar(price.priceQar, locale)}</strong>
        {isLaunchPrice(price) && (
          <>
            <small>{ar ? "المعتاد" : "Regular"} {formatNumber(price.regularQar!, locale)}</small>
            <span><LaunchTag locale={locale} /></span>
          </>
        )}
      </>
    );
  };

  return (
    <section id="ppf-installation" aria-labelledby="home-ppf-title" className={styles.band}>
      <div className={styles.photo} aria-hidden="true">
        <Image src="/ppf/film-installation.webp" alt="" fill sizes="(min-width: 860px) 60vw, 100vw" />
      </div>
      <Container className={styles.layout}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <Link href={`/b2c/products/${filmOf(DEFAULT_FILM)!.productSlug}`} className="tap-area hover:underline"><bdi dir="ltr">{filmName(DEFAULT_FILM).en}</bdi></Link>
          </p>
          <h2 id="home-ppf-title" className={styles.title}>
            {ar ? "تركيب أفلام حماية الطلاء" : "Paint protection film"}
          </h2>
          {prices.launchOffer && <LaunchBanner locale={locale} className="mb-3" />}
          <p>
            {ar ? "تركيب لدى مركز معتمد في الدوحة." : "Fitted by an approved centre in Doha."}
          </p>
          <Link href={UAE_PPF_PATH} className="mt-1 inline-flex min-h-11 items-center gap-1.5 text-footnote font-semibold text-(--color-brand) hover:underline">
            {ar ? "أسعار تركيب PPF في الشارقة، الإمارات" : "PPF installation prices in Sharjah, UAE"}
            <ArrowRightIcon className="size-4 shrink-0 rtl:-scale-x-100" />
          </Link>
        </div>

        <div className={styles.preview}>
          <div className={styles.car} aria-hidden="true">
            {PRESET_COVERAGES.map((key) => (
              <Image
                key={key}
                src={`/ppf/sedan-${key}.svg`}
                alt=""
                width={600}
                height={214}
                unoptimized
                data-selected={selected === key}
              />
            ))}
          </div>
          <fieldset>
            <legend>{ar ? "أسعار السيدان في قطر شاملة الفيلم والتركيب" : "Qatar sedan prices including film and fitting"}</legend>
            <div className={styles.packages}>
              {PRESET_COVERAGES.map((key) => (
                <label key={key}>
                  <input
                    className="sr-only"
                    name="home-ppf-coverage"
                    type="radio"
                    value={key}
                    checked={selected === key}
                    onChange={() => setSelected(key)}
                  />
                  <span>{coveragePackages[key].title[locale]}</span>
                  {sedanPrice(key)}
                </label>
              ))}
            </div>
          </fieldset>
          <p className={styles.summary} aria-live="polite" aria-atomic="true">
            {current.summary[locale]}
          </p>
          <div className={styles.actions}>
            <Link href={`/b2c/ppf-installation?coverage=${selected}#quote`} className={styles.primary}>
              {ar ? "اعرف سعر سيارتك" : "Get my price"}
              <span className="sr-only"> · {current.title[locale]}</span>
              <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
            </Link>
            <Link href="/b2c/ppf-installation?coverage=custom#quote">
              <SlidersIcon className="size-4" />
              {ar ? "اختر أجزاء محددة" : "Choose panels"}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  );
}
