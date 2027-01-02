import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { FILMS, ULTIMATE_WARRANTY_YEARS, filmName, isBrandOut, type FilmKey } from "@/data/ppfInstall";
import { VORQN_URLS, VTEK_URLS, yearsPhrase } from "@/data/ppfEvidence";
import { OUT_IN_QATAR } from "@/lib/ppfOffer";
import { Recommended } from "./Recommended";
import styles from "./PpfFilmChoice.module.css";

// ARMOR, ARMOR X and both PRO grades have a clear gloss finish.
const FINISH: Record<FilmKey, { swatch: string; en: string; ar: string }> = {
  armor: {
    swatch: styles.gloss,
    en: "Clear gloss that keeps the paint's own look. Light swirl marks fade with warmth.",
    ar: "لمعان شفاف يحافظ على مظهر الطلاء الأصلي، وتتلاشى الخدوش السطحية الخفيفة مع الدفء.",
  },
  "armor-x": {
    swatch: styles.gloss,
    en: "VORQN's highest grade of clear film, with two more years of film warranty than ARMOR.",
    ar: "أعلى درجة في أفلام VORQN الشفافة، مع ضمان للفيلم أطول بسنتين من ضمان ARMOR.",
  },
  pro: {
    swatch: styles.gloss,
    en: "Clear gloss keeps the original paint colour visible.",
    ar: "لمعان شفاف يُظهر لون الطلاء الأصلي.",
  },
  "pro-plus": {
    swatch: styles.gloss,
    en: "Clear gloss with two more years of film coverage than PRO.",
    ar: "لمعان شفاف مع ضمان للفيلم أطول بسنتين من ضمان PRO.",
  },
  matte: {
    swatch: styles.matte,
    en: "A satin finish that softens reflections, including on glossy paint.",
    ar: "لمسة ساتان مطفية تخفف الانعكاسات حتى على الطلاء اللامع.",
  },
  prism: {
    swatch: styles.prism,
    en: "Change the colour of your car. ABK confirms the price on WhatsApp.",
    ar: "لتغيير لون سيارتك. تؤكد ABK السعر عبر واتساب.",
  },
};

export async function PpfFilmChoice({ locale }: { locale: "en" | "ar" }) {
  const t = await getTranslations({ locale, namespace: "PpfInstall" });
  const ar = locale === "ar";
  return (
    <>
      <ul className="divide-y divide-(--color-border-soft)">
        {FILMS.map((film) => {
          const finish = FINISH[film.key];
          const name = filmName(film.key)[locale];
          return (
            <li key={film.key} className="grid grid-cols-[auto_1fr] items-start gap-x-3 pt-4 first:pt-1 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5 sm:pb-4">
              <span aria-hidden className={`${styles.sample} ${finish.swatch}`} />
              <div>
                <h3 className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-semibold">
                  <Link href={`/b2c/products/${film.productSlug}`} className="inline-flex items-center gap-1 hover:underline">
                    <bdi>{name}</bdi>
                    <ArrowUpRightIcon className="size-3 shrink-0 rtl:-scale-x-100" />
                  </Link>
                  {film.brand === "VORQN" && <Recommended locale={locale} />}
                </h3>
                <p className="mt-1 text-(--color-text-muted)">{finish[locale]}</p>
                <p className="mt-1">
                  {ar ? "ضمان الفيلم" : "Film warranty"} · {yearsPhrase(film.warrantyYears, locale)}
                </p>
              </div>
              {isBrandOut(film.brand) ? (
                <p className="col-start-2 pt-2 pb-4 font-semibold text-(--color-danger) sm:col-start-3 sm:max-w-40 sm:self-center sm:py-0 sm:text-end">
                  {OUT_IN_QATAR.film[locale]}
                </p>
              ) : (
                <a
                  href="#quote"
                  aria-haspopup="dialog"
                  data-ppf-film={film.key}
                  className="col-start-2 inline-flex min-h-11 w-fit items-center font-semibold text-(--color-link) hover:underline sm:col-start-3 sm:self-center"
                >
                  {t("filmChoose")}<span className="sr-only"> · {name}</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {!isBrandOut("VTEK") && (
        <p className="border-t border-(--color-border-soft) pt-4 text-(--color-text-muted)">
          {t("filmUltimateNote", { years: yearsPhrase(ULTIMATE_WARRANTY_YEARS, locale) })}
        </p>
      )}
      <div className="flex flex-wrap gap-x-6">
        {[
          { href: VORQN_URLS.films[locale], label: t("filmsVorqnLink") },
          { href: VTEK_URLS.films, label: t("filmsVtekLink") },
        ].map(({ href, label }) => (
          <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-(--color-link) hover:underline">
            {label}
            <ArrowUpRightIcon className="size-3.5 rtl:-scale-x-100" />
          </a>
        ))}
      </div>
      <p className="text-caption text-(--color-text-muted)">
        {ar ? "نماذج التشطيب للتوضيح فقط." : "Finish samples are illustrations."}
      </p>
    </>
  );
}
