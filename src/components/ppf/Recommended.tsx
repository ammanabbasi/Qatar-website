/** The tag on both VORQN films, wherever films are listed. */
export function Recommended({ locale, className = "" }: { locale: "en" | "ar"; className?: string }) {
  return (
    <span className={`inline-block rounded-pill bg-(--color-brand) px-2.5 py-0.5 text-caption font-semibold text-(--color-ink) ${className}`}>
      {locale === "ar" ? "موصى به" : "Recommended"}
    </span>
  );
}
