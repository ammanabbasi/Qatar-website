"use client";

import { useId } from "react";
import { BODY_TYPES, PRESET_COVERAGES, quotePpf, type FilmKey, type PpfPrices } from "@/data/ppfInstall";
import { formatNumber } from "@/lib/pricing";
import { coveragePackages, coverageSizes } from "./PpfCoverage";

/** One film's fixed installed prices, every coverage and car size, on the film's own page. */
export function PpfFilmPrices({ film, locale, ppfPrices }: { film: FilmKey; locale: "en" | "ar"; ppfPrices: PpfPrices }) {
  const id = useId();
  const ar = locale === "ar";

  return (
    <div className="mt-5">
      <h3 id={id} className="text-footnote font-semibold">
        {ar ? "أسعار التركيب في الدوحة بالريال القطري" : "Installed prices in Doha (QAR)"}
      </h3>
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
                const { priceQar } = quotePpf(ppfPrices, { body, coverage, film, parts: [] });
                return <td key={body} className="py-2 font-bold">{priceQar === null ? "—" : formatNumber(priceQar, locale)}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
