import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { FILMS, ULTIMATE_WARRANTY_YEARS, type FilmKey } from "@/data/ppfInstall";
import { VTEK_URLS, yearsPhrase } from "@/data/ppfEvidence";
import styles from "./PpfFilmChoice.module.css";

// The same gloss swatch for both PRO grades is intentional. VTEK does not
// publish a separate optical specification or longer term for PRO PLUS.
const FINISH: Record<FilmKey, { swatch: string; en: string; ar: string }> = {
  pro: {
    swatch: styles.gloss,
    en: "Clear gloss keeps the original paint colour visible.",
    ar: "لمعان شفاف يُظهر لون الطلاء الأصلي.",
  },
  "pro-plus": {
    swatch: styles.gloss,
    en: "A higher-priced gloss option with the same warranty period as PRO.",
    ar: "خيار لامع بسعر أعلى وبمدة الضمان نفسها لفيلم PRO.",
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
          const name = film.name[locale];
          return (
            <li key={film.key} className="grid grid-cols-[auto_1fr] items-start gap-x-3 pt-4 first:pt-1 sm:grid-cols-[auto_1fr_auto] sm:gap-x-5 sm:pb-4">
              <span aria-hidden className={`${styles.sample} ${finish.swatch}`} />
              <div>
                <h3 className="font-semibold">
                  <Link href={`/b2c/products/${film.productSlug}`} className="inline-flex items-center gap-1 hover:underline">
                    <bdi>{name}</bdi>
                    <ArrowUpRightIcon className="size-3 shrink-0 rtl:-scale-x-100" />
                  </Link>
                </h3>
                <p className="mt-1 text-(--color-text-muted)">{finish[locale]}</p>
                <p className="mt-1">
                  {ar ? "ضمان الفيلم" : "Film warranty"} · {yearsPhrase(film.warrantyYears, locale)}
                </p>
              </div>
              <a
                href="#quote"
                aria-haspopup="dialog"
                data-ppf-film={film.key}
                className="col-start-2 inline-flex min-h-11 w-fit items-center font-semibold text-(--color-link) hover:underline sm:col-start-3 sm:self-center"
              >
                {t("filmChoose")}<span className="sr-only"> · {name}</span>
              </a>
            </li>
          );
        })}
      </ul>
      <p className="border-t border-(--color-border-soft) pt-4 text-(--color-text-muted)">
        {t("filmUltimateNote", { years: yearsPhrase(ULTIMATE_WARRANTY_YEARS, locale) })}
      </p>
      <a href={VTEK_URLS.films} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-(--color-link) hover:underline">
        {t("filmsVtekLink")}
        <ArrowUpRightIcon className="size-3.5 rtl:-scale-x-100" />
      </a>
      <p className="text-caption text-(--color-text-muted)">
        {ar ? "نماذج التشطيب للتوضيح فقط." : "Finish samples are illustrations."}
      </p>
    </>
  );
}
