"use client";

import Image from "next/image";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, CheckIcon } from "@/components/ui/Icons";
import { buttonClasses } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { FILMS, filmName, isLaunchPrice, quotePpf, shortFilmName, type FilmKey, type PpfPrices } from "@/data/ppfInstall";
import { VORQN_FILMS, yearsPhrase } from "@/data/ppfEvidence";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatNumber, formatQar } from "@/lib/pricing";
import { useTodaysPrices } from "./launchOffer";
import { LaunchBanner, LaunchSaving, LaunchTag } from "./LaunchTag";
import { Recommended } from "./Recommended";

const CARDS = [
  { key: "armor", photo: "/products/vorqn/vorqn-armor-box.webp" },
  { key: "armor-x", photo: "/products/vorqn/vorqn-armor-x-box.webp" },
] as const;
/** Side by side: the clear gloss films of both brands. */
const COMPARED = FILMS.filter((f) => ["armor", "armor-x", "pro", "pro-plus"].includes(f.key));

/** Why we recommend VORQN: its two films, then their warranty and price next to VTEK's. */
export function PpfVorqn({ locale, ppfPrices }: { locale: "en" | "ar"; ppfPrices: PpfPrices }) {
  const prices = useTodaysPrices(ppfPrices);
  const ar = locale === "ar";
  const offer = OFFER_TEXT[locale];
  const money = (n: number) => formatQar(n, locale);
  const fullBody = (film: FilmKey) => quotePpf(prices, { body: "sedan", coverage: "full-body", film, parts: [] });

  const [armorX, pro] = [fullBody("armor-x"), fullBody("pro")];
  const saving = (pro.priceQar ?? 0) - (armorX.priceQar ?? Infinity);
  const [xYears, proYears] = ["armor-x", "pro"].map((key) => FILMS.find((f) => f.key === key)!.warrantyYears);

  return (
    <section id="vorqn" aria-labelledby="vorqn-title" className="scroll-mt-16 bg-(--color-surface) py-9 lg:py-14">
      <Container>
        <h2 id="vorqn-title" className="text-title font-semibold tracking-tight lg:text-[36px]">
          {ar ? "لماذا تختار VORQN؟" : "Why choose VORQN"}
        </h2>
        <p className="mt-1.5 max-w-prose text-[15px] text-(--color-text)/75 lg:text-base">
          {ar ? "فيلمان شفافان يحافظان على مظهر طلائك." : "Two clear films that keep your paint’s own look."}
        </p>
        {prices.launchOffer && <LaunchBanner locale={locale} className="mt-4" />}

        <ul className="mt-6 grid gap-4 md:grid-cols-2 lg:gap-6">
          {CARDS.map(({ key, photo }) => {
            const film = FILMS.find((f) => f.key === key)!;
            const price = fullBody(key);
            const name = filmName(key)[locale];
            return (
              <li key={key} className="flex flex-col overflow-hidden rounded-2xl border border-(--color-border)">
                <div className="relative h-52 bg-[#fcfcfc] sm:h-64">
                  <Image src={photo} alt="" fill sizes="256px" className="object-contain" />
                  <Recommended locale={locale} className="absolute start-4 top-4" />
                  {isLaunchPrice(price) && <LaunchTag large locale={locale} className="absolute end-4 top-4" />}
                </div>
                <div className="flex flex-1 flex-col p-5 lg:p-6">
                  <h3 className="text-title-sm font-semibold"><bdi>{name}</bdi></h3>
                  <p className="mt-1 text-[15px] text-(--color-text)/75">{VORQN_FILMS[key].line[locale]}</p>
                  {price.priceQar !== null && (
                    <p className="mt-4">
                      <span className="flex flex-wrap items-center gap-x-3">
                        <strong className="text-title font-semibold tracking-tight tabular-nums">{money(price.priceQar)}</strong>
                        {isLaunchPrice(price) && <LaunchSaving locale={locale} price={price} />}
                      </span>
                      {isLaunchPrice(price) && <span className="mt-0.5 block text-[15px] font-medium">{offer.regular(money(price.regularQar!))}</span>}
                      <span className="block text-footnote text-(--color-text)/75">
                        {ar ? "الهيكل بالكامل، سيدان، شامل التركيب" : "Full body, sedan, fitting included"}
                      </span>
                    </p>
                  )}
                  <ul className="mt-4 mb-6 grid gap-2 text-[15px]">
                    <li className="flex gap-2.5 font-semibold">
                      <CheckIcon className="mt-0.5 size-5 shrink-0 text-(--color-brand-deep)" />
                      {ar ? `ضمان مكتوب للفيلم ${yearsPhrase(film.warrantyYears, "ar")}` : `${film.warrantyYears}-year written film warranty`}
                    </li>
                    {VORQN_FILMS[key].reasons.map((reason) => (
                      <li key={reason.en} className="flex gap-2.5">
                        <CheckIcon className="mt-0.5 size-5 shrink-0 text-(--color-brand-deep)" />
                        {reason[locale]}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-auto flex flex-wrap items-center gap-x-6 gap-y-2">
                    <a href="#quote" aria-haspopup="dialog" data-ppf-film={key} className={buttonClasses("primary", "lg")}>
                      {ar ? <>اختر <bdi>{shortFilmName(film)}</bdi></> : <>Choose {shortFilmName(film)}</>}
                    </a>
                    <Link href={`/b2c/products/${film.productSlug}`} className="inline-flex min-h-11 items-center gap-1.5 text-footnote font-semibold text-(--color-link) hover:underline">
                      {ar ? "تفاصيل الفيلم" : "Film details"}
                      <span className="sr-only"> · {name}</span>
                      <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
                    </Link>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-8 lg:mt-12">
          <h3 id="vorqn-compare" className="text-title-sm font-semibold">
            {ar ? "ضمان الأفلام الشفافة جنباً إلى جنب" : "Clear film warranties, side by side"}
          </h3>
          <table aria-labelledby="vorqn-compare" className="mt-3 w-full table-fixed border-collapse text-center text-[15px] tabular-nums">
            <thead>
              <tr className="border-t border-(--color-border)">
                <td className="w-[27%] sm:w-[23%]" />
                <th scope="colgroup" colSpan={2} className="rounded-t-lg bg-(--color-brand)/12 pt-3 font-semibold">
                  <bdi>VORQN</bdi>{prices.launchOffer && <> <LaunchTag locale={locale} className="ms-1" /></>}
                </th>
                <th scope="colgroup" colSpan={2} className="pt-3 font-semibold"><bdi>VTEK</bdi></th>
              </tr>
              <tr>
                <td />
                {COMPARED.map((film) => (
                  <th key={film.key} scope="col" className={`pb-3 text-caption font-semibold whitespace-nowrap sm:text-[15px] ${film.brand === "VORQN" ? "bg-(--color-brand)/12" : ""}`}>
                    <bdi>{shortFilmName(film)}</bdi>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr className="border-t border-(--color-border-soft)">
                <th scope="row" className="py-3 pe-1 text-start text-footnote font-medium sm:text-[15px]">{ar ? "ضمان الفيلم (بالسنوات)" : "Film warranty (years)"}</th>
                {COMPARED.map((film) => (
                  <td key={film.key} className={`font-semibold ${film.brand === "VORQN" ? "bg-(--color-brand)/12" : ""}`}>{formatNumber(film.warrantyYears, locale)}</td>
                ))}
              </tr>
              <tr className="border-t border-(--color-border-soft)">
                <th scope="row" className="py-3 pe-1 text-start text-footnote font-medium sm:text-[15px]">{ar ? "الهيكل بالكامل، سيدان (ر.ق)" : "Full body, sedan (QAR)"}</th>
                {COMPARED.map((film) => {
                  const price = fullBody(film.key);
                  return (
                    <td key={film.key} className={film.brand === "VORQN" ? "bg-(--color-brand)/12" : ""}>
                      <strong className={`block font-semibold ${isLaunchPrice(price) ? "text-(--color-offer)" : ""}`}>{price.priceQar === null ? "—" : formatNumber(price.priceQar, locale)}</strong>
                      {isLaunchPrice(price) && (
                        <span className="block text-caption text-(--color-text)/75"><span className="max-sm:block">{ar ? "المعتاد" : "Regular"}</span> {formatNumber(price.regularQar!, locale)}</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
          <div className="mt-4 grid max-w-prose gap-2 text-footnote text-(--color-text)/75">
            {xYears === proYears && saving > 0 && (
              <p>
                {ar
                  ? `ضمان ARMOR\u00A0X مدته ${yearsPhrase(xYears, "ar")}، وهي مدة ضمان PRO نفسها، وسعره عند الإطلاق أقل بـ ${money(saving)} للهيكل بالكامل على سيدان.`
                  : `ARMOR\u00A0X has the same ${xYears}-year film warranty as PRO and costs ${money(saving)} less at its launch price for a full-body sedan.`}
              </p>
            )}
            <p>
              {ar
                ? "ضمان VORQN للمالك الأول فقط، أما ضمان VTEK فيمكن نقله إلى مالك جديد مع إثبات الشراء."
                : "VORQN’s warranty stays with the first owner. VTEK’s can pass to a new owner with proof of purchase."}
            </p>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-6 text-footnote font-semibold text-(--color-link)">
            <a href="#films" className="inline-flex min-h-11 items-center hover:underline">{ar ? "تفضّل VTEK؟ قارن كل الأفلام" : "Prefer VTEK? Compare all films"}</a>
            <a href="#prices" className="inline-flex min-h-11 items-center hover:underline">{ar ? "كل الأسعار" : "All prices"}</a>
            <a href="#warranty" className="inline-flex min-h-11 items-center hover:underline">{ar ? "شروط الضمان" : "Warranty terms"}</a>
          </div>
        </div>
      </Container>
    </section>
  );
}
