import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { EVIDENCE_CHECKED_AT, GOOGLE_REVIEWS, VTEK_URLS } from "@/data/ppfEvidence";
import { formatNumber } from "@/lib/pricing";

export function PpfTrustStrip({ locale }: { locale: "en" | "ar" }) {
  const ar = locale === "ar";
  const checked = new Date(EVIDENCE_CHECKED_AT).toLocaleDateString(ar ? "ar-QA" : "en-QA", {
    day: "numeric", month: "long", year: "numeric", timeZone: "UTC",
  });
  const rating = formatNumber(GOOGLE_REVIEWS.rating, locale);
  const reviews = formatNumber(GOOGLE_REVIEWS.count, locale);

  return (
    <div id="trust" className="scroll-mt-16 self-start text-footnote lg:col-start-1 lg:row-start-2">
      <h3 className="text-body font-semibold">
        {ar ? "معرض ABK في مسيمير" : "ABK Mesaimeer showroom"}
      </h3>
      <a
        href={GOOGLE_REVIEWS.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex min-h-11 w-fit items-center gap-2 font-medium hover:underline"
      >
        <span className="text-(--color-brand-deep)" aria-hidden>★</span>
        {ar ? `${rating} على Google · ${reviews} مراجعة` : `${rating} on Google · ${reviews} reviews`}
        <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
      </a>
      <p className="text-caption text-(--color-text-muted)">
        {ar ? `تقييم المعرض بتاريخ ${checked}` : `Showroom rating as of ${checked}`}
      </p>
      <a
        href={VTEK_URLS.contact}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-flex min-h-11 items-center gap-1.5 font-semibold text-(--color-link) hover:underline"
      >
        {ar ? "تحقق من بيانات ABK على موقع VTEK" : "Find ABK on VTEK’s Qatar listing"}
        <ArrowUpRightIcon className="h-3.5 w-3.5 shrink-0 rtl:-scale-x-100" />
      </a>
    </div>
  );
}
