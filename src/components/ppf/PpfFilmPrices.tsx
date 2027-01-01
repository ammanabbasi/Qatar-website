"use client";

import { useId } from "react";
import { BODY_TYPES, PRESET_COVERAGES, isLaunchPrice, quotePpf, type FilmKey, type PpfPrices } from "@/data/ppfInstall";
import { formatNumber } from "@/lib/pricing";
import { useTodaysPrices } from "./launchOffer";
import { coveragePackages, coverageSizes } from "./PpfCoverage";

/** One film's fixed installed prices, every coverage and car size, on the film's own page. */
export function PpfFilmPrices({ film, locale, ppfPrices }: { film: FilmKey; locale: "en" | "ar"; ppfPrices: PpfPrices }) {
  const id = useId();
  const prices = useTodaysPrices(ppfPrices);
  const ar = locale === "ar";
  const onOffer = isLaunchPrice(quotePpf(prices, { body: "sedan", coverage: "full-body", film, parts: [] }));

  return (
    <div className="mt-5">
      <h3 id={id} className="text-footnote font-semibold">
        {ar ? "أسعار التركيب في الدوحة بالريال القطري" : "Installed prices in Doha (QAR)"}
      </h3>
      {onOffer && (
        <p className="mt-0.5 text-caption text-white/70">
          {ar ? "السعر المعتاد أسفل كل سعر إطلاق." : "The regular price is under each launch price."}
        </p>
      )}
      <table aria-labelledby={id} className="mt-2 w-full table-fixed border-collapse text-center text-footnote tabular-nums">
        <thead>
          <tr className="align-bottom text-caption text-white/70">
            <td className="w-[28%]" />
            {BODY_TYPES.map(({ key }) => (
              <th key={key} scope="col" className="px-1 pb-2 font-medium">{coverageSizes[key][locale]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {PRESET_COVERAGES.map((coverage) => (
            <tr key={coverage} className="border-t border-white/15">
              <th scope="row" className="py-2 pe-1 text-start font-medium">{coveragePackages[coverage].title[locale]}</th>
              {BODY_TYPES.map(({ key: body }) => {
                const price = quotePpf(prices, { body, coverage, film, parts: [] });
                return (
                  <td key={body} className="py-2">
                    <span className="font-bold">{price.priceQar === null ? "—" : formatNumber(price.priceQar, locale)}</span>
                    {isLaunchPrice(price) && (
                      <span className="block text-caption text-white/70">
                        <span className="sr-only">{ar ? "المعتاد" : "Regular"} </span>
                        {formatNumber(price.regularQar!, locale)}
                      </span>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
