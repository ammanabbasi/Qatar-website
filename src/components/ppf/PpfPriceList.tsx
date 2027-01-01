"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { BODY_TYPES, FILMS, PRESET_COVERAGES, isLaunchPrice, panelsFromQar, quotePpf, shortFilmName, type PpfPrices } from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatNumber, formatQar } from "@/lib/pricing";
import { useTodaysPrices } from "./launchOffer";
import { coveragePackages, coverageSizes } from "./PpfCoverage";
import { LaunchBanner } from "./LaunchTag";
import { Recommended } from "./Recommended";

/** PRISM is left out: it is priced per car. */
const TABLES = (["VORQN", "VTEK"] as const).map((brand) => ({ brand, films: FILMS.filter((f) => f.brand === brand && f.uplift !== null) }));

export function PpfPriceList({ locale, ppfPrices, updatedOn }: { locale: "en" | "ar"; ppfPrices: PpfPrices; updatedOn: string }) {
  const t = useTranslations("PpfInstall");
  const prices = useTodaysPrices(ppfPrices);
  const ar = locale === "ar";
  const offer = OFFER_TEXT[locale];
  const minimum = panelsFromQar(prices);
  const updated = new Date(updatedOn).toLocaleDateString(ar ? "ar-QA" : "en-QA", {
    year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  });

  return (
    <>
      <p className="leading-relaxed text-(--color-text-muted)">
        {ar
          ? "الأسعار بالريال القطري وتشمل الفيلم والتركيب. اختر سعراً لمتابعة عرضك."
          : "Prices in QAR include film and fitting. Select a price to continue with that package."}
      </p>
      {TABLES.map(({ brand, films }) => (
        <table key={brand} data-brand={brand} className="mt-6 w-full table-fixed border-collapse text-start text-footnote tabular-nums">
          <caption className="pb-3 text-start leading-relaxed">
            <span className="flex flex-wrap items-center gap-x-2.5 text-body font-semibold">
              <bdi>{brand}</bdi>
              {brand === "VORQN" && <Recommended locale={locale} />}
            </span>
            {brand === "VORQN" && prices.launchOffer && (
              <>
                <LaunchBanner locale={locale} className="my-2.5" />
                <span className="text-(--color-text-muted)">{ar ? "السعر المعتاد مذكور أسفل كل سعر." : "The regular price is under each launch price."}</span>
              </>
            )}
          </caption>
          <thead>
            <tr className="border-t border-(--color-border-soft) text-caption sm:text-footnote">
              <th scope="col" className="w-[30%] py-3 text-start font-medium">{t("pricesCar")}</th>
              {films.map((film) => (
                <th key={film.key} scope="col" className="text-center font-semibold">
                  <bdi dir="ltr">{shortFilmName(film)}</bdi>
                </th>
              ))}
            </tr>
          </thead>
          {PRESET_COVERAGES.map((coverage) => {
            const label = coveragePackages[coverage].title[locale];
            return (
              <tbody key={coverage}>
                <tr>
                  <th colSpan={films.length + 1} scope="rowgroup" className="bg-(--color-bg) px-2 py-2 text-start font-semibold">
                    {label} <span className="font-normal text-(--color-text)/75">· {coveragePackages[coverage].duration[locale]}</span>
                  </th>
                </tr>
                {BODY_TYPES.map(({ key: body, name }) => (
                  <tr key={body} className="border-b border-(--color-border-soft)">
                    <th scope="row" className="py-1 pe-1 text-start font-medium">
                      <span className="sm:hidden">{coverageSizes[body][locale]}</span>
                      <span className="hidden sm:inline">{name[locale]}</span>
                    </th>
                    {films.map((film) => {
                      const price = quotePpf(prices, { body, coverage, film: film.key, parts: [] });
                      const regular = isLaunchPrice(price) ? price.regularQar! : null;
                      return (
                        <td key={film.key} className="text-center">
                          {price.priceQar !== null ? (
                            <a
                              href="#quote"
                              aria-haspopup="dialog"
                              data-ppf-body={body}
                              data-ppf-coverage={coverage}
                              data-ppf-film={film.key}
                              aria-label={[name[locale], label, `${brand} ${shortFilmName(film)}`, formatQar(price.priceQar, locale), ...(regular ? [offer.regular(formatQar(regular, locale))] : [])].join(" · ")}
                              className="flex min-h-11 scroll-my-24 flex-col items-center justify-center rounded-lg py-1.5 leading-snug transition-colors hover:bg-(--color-brand)/15 hover:text-(--color-link) focus-visible:outline-offset-[-2px]"
                            >
                              <span className={`font-semibold underline decoration-(--color-border) underline-offset-4 ${regular ? "text-(--color-offer)" : ""}`}>{formatNumber(price.priceQar, locale)}</span>
                              {regular && <span className="mt-0.5 text-caption text-(--color-text-muted)">{ar ? "المعتاد" : "Regular"} {formatNumber(regular, locale)}</span>}
                            </a>
                          ) : "—"}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            );
          })}
        </table>
      ))}
      <p className="mt-4 text-(--color-text-muted)">
        {minimum !== null && t("pricesNotes", { minimum: formatQar(minimum, locale) })}
      </p>
      <div className="mt-1 flex flex-wrap gap-x-6 font-semibold text-(--color-link)">
        <a href="#quote-custom" aria-haspopup="dialog" className="inline-flex min-h-11 items-center hover:underline">
          {ar ? "اطلب عرضاً مخصصاً" : "Request a custom quote"}
        </a>
        <Link id="market-comparison" href="/b2c/blog/ppf-cost-qatar" className="inline-flex min-h-11 scroll-mt-20 items-center hover:underline">
          {ar ? "دليل مقارنة أسعار الحماية في قطر" : "Compare PPF prices in Qatar"}
        </Link>
      </div>
      <p className="text-caption text-(--color-text-muted)">{t("pricesUpdated", { date: updated })}</p>
    </>
  );
}
