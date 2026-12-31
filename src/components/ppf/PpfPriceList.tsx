import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import {
  BODY_TYPES,
  CUSTOM_MINIMUM_QAR,
  PRESET_COVERAGES,
  quotePpf,
} from "@/data/ppfInstall";
import type { PpfPriceRow } from "@/data/ppfPriceSeed";
import { formatNumber, formatQar } from "@/lib/pricing";
import { coveragePackages, coverageSizes } from "./PpfCoverage";

const COLUMNS = [
  { key: "pro", title: "PRO" },
  { key: "pro-plus", title: "PRO PLUS" },
  { key: "matte", title: "MATTE" },
] as const;

export async function PpfPriceList({ locale, ppfPrices, updatedOn }: { locale: "en" | "ar"; ppfPrices: PpfPriceRow[]; updatedOn: string }) {
  const t = await getTranslations({ locale, namespace: "PpfInstall" });
  const ar = locale === "ar";
  const updated = new Date(updatedOn).toLocaleDateString(ar ? "ar-QA" : "en-QA", {
    year: "numeric", month: "long", day: "numeric", timeZone: "UTC",
  });

  return (
    <>
      <table className="w-full table-fixed border-collapse text-start text-footnote tabular-nums">
        <caption className="pb-4 text-start leading-relaxed text-(--color-text-muted)">
          {ar
            ? "الأسعار بالريال القطري وتشمل الفيلم والتركيب. اختر سعراً لمتابعة عرضك."
            : "Prices in QAR include film and fitting. Select a price to continue with that package."}
        </caption>
        <thead>
          <tr className="border-t border-(--color-border-soft) text-caption sm:text-footnote">
            <th scope="col" className="w-[30%] py-3 text-start font-medium">{t("pricesCar")}</th>
            {COLUMNS.map(({ key, title }) => (
              <th key={key} scope="col" className="text-center font-semibold">
                <bdi dir="ltr">{title}</bdi>
              </th>
            ))}
          </tr>
        </thead>
        {PRESET_COVERAGES.map((coverage) => {
          const label = coveragePackages[coverage].title[locale];
          return (
            <tbody key={coverage}>
              <tr>
                <th colSpan={COLUMNS.length + 1} scope="rowgroup" className="bg-(--color-bg) px-2 py-2 text-start font-semibold">
                  {label} <span className="font-normal text-(--color-text)/75">· {coveragePackages[coverage].duration[locale]}</span>
                </th>
              </tr>
              {BODY_TYPES.map(({ key: body, name }) => (
                <tr key={body} className="border-b border-(--color-border-soft)">
                  <th scope="row" className="py-1 pe-1 text-start font-medium">
                    <span className="sm:hidden">{coverageSizes[body][locale]}</span>
                    <span className="hidden sm:inline">{name[locale]}</span>
                  </th>
                  {COLUMNS.map(({ key: film, title }) => {
                    const { priceQar } = quotePpf(ppfPrices, { body, coverage, film, parts: [] });
                    return (
                      <td key={film} className="text-center">
                        {priceQar !== null ? (
                          <a
                            href="#quote"
                            aria-haspopup="dialog"
                            data-ppf-body={body}
                            data-ppf-coverage={coverage}
                            data-ppf-film={film}
                            aria-label={[name[locale], label, title, formatQar(priceQar, locale)].join(" · ")}
                            className="flex min-h-11 scroll-my-24 items-center justify-center rounded-lg font-semibold underline decoration-(--color-border) underline-offset-4 transition-colors hover:bg-(--color-brand)/15 hover:text-(--color-link) focus-visible:outline-offset-[-2px]"
                          >
                            {formatNumber(priceQar, locale)}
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
      <p className="mt-4 text-(--color-text-muted)">
        {t("pricesNotes", { minimum: formatQar(CUSTOM_MINIMUM_QAR, locale) })}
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
