import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { ArrowUpRightIcon } from "@/components/ui/Icons";
import { CLAIM_STEPS, TERMS_PPF_PATH, VTEK_URLS } from "@/data/ppfEvidence";
import { buildPpfEnquiryWhatsAppUrl } from "@/lib/whatsapp";

const linkClass = "inline-flex min-h-11 items-center gap-1 font-semibold text-(--color-link) hover:underline";

export async function PpfWarranty({ locale }: { locale: "en" | "ar" }) {
  const t = await getTranslations({ locale, namespace: "PpfInstall" });
  const ar = locale === "ar";

  return (
    <div className="grid gap-4">
      <p>
        {ar
          ? "توفّر ABK الفيلم الأصلي من مخزونها بصفتها موزّع VTEK المعتمد في قطر. يتولى التركيب مُركّب معتمد من VTEK في الدوحة. نفحص التشطيب ونسجل ضمانك الإلكتروني قبل تسليم السيارة."
          : "ABK supplies the film as VTEK’s authorised distributor in Qatar. A VTEK-authorised installer fits it in Doha. ABK inspects the finish and registers your e-warranty before handover."}
      </p>
      <div className="grid gap-3 border-y border-(--color-border-soft) py-4 sm:grid-cols-2 sm:gap-6">
        <div>
          <h3 className="font-semibold">{t("warrantyFilmTitle")}</h3>
          <p className="mt-1 text-(--color-text-muted)">{t("warrantyFilmBody")}</p>
          <a href={VTEK_URLS.warranty} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {t("warrantyChartLink")}
            <ArrowUpRightIcon className="size-3.5 shrink-0 rtl:-scale-x-100" />
          </a>
        </div>
        <div>
          <h3 className="font-semibold">{t("warrantyWorkTitle")}</h3>
          <p className="mt-1 text-(--color-text-muted)">{t("warrantyWorkBody")}</p>
          <Link href={TERMS_PPF_PATH} className={linkClass}>{t("termsLink")}</Link>
        </div>
      </div>
      <div>
        <h3 className="font-semibold">{t("verifyTitle")}</h3>
        <p className="mt-1 text-(--color-text-muted)">
          {ar
            ? "أدخل رقم لوحة سيارتك ورقم هاتفك في موقع VTEK لعرض الفيلم وتاريخ التركيب وبيانات المُركّب وشروط الضمان."
            : "Enter your plate and phone number on VTEK’s site to see the film, fitting date, installer and warranty terms."}
        </p>
        <a href={VTEK_URLS.eWarrantyCheck} target="_blank" rel="noopener noreferrer" className={linkClass}>
          <bdi dir="ltr">nfc.vtekfilms.com/verify</bdi>
          <ArrowUpRightIcon className="size-3.5 rtl:-scale-x-100" />
        </a>
      </div>
      <div>
        <h3 className="font-semibold">{t("claimTitle")}</h3>
        <ol className="mt-2 list-decimal space-y-1 ps-5 text-(--color-text-muted)">
          {CLAIM_STEPS.map((step) => <li key={step.en}>{step[locale]}</li>)}
        </ol>
        <a
          href={buildPpfEnquiryWhatsAppUrl(locale)}
          target="_blank"
          rel="noopener noreferrer"
          data-placement="warranty_whatsapp"
          className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${linkClass}`}
        >
          {ar ? "تواصل مع ABK على واتساب" : "Contact ABK on WhatsApp"}
        </a>
      </div>
    </div>
  );
}
