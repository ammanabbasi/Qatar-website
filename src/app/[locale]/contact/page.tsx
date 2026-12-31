import { setRequestLocale, getTranslations } from "next-intl/server";
import { hasLocale } from "next-intl";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/seo/JsonLd";
import { routing, type Locale } from "@/i18n/routing";
import { Shell } from "@/components/layout/Shell";
import { getCatalogue } from "@/lib/catalogue";
import { Container } from "@/components/ui/Container";
import { PageHero } from "@/components/ui/PageHero";
import { ButtonLink } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { PinIcon, ClockIcon, PhoneIcon, MailIcon } from "@/components/ui/Icons";
import { LazyMapEmbed } from "@/components/contact/LazyMapEmbed";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import { DELIVERY, formatQar } from "@/lib/pricing";
import { breadcrumbJsonLd, localBusinessJsonLd } from "@/lib/jsonld";
import { clampDescription, fitTitle, pageMeta } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const meta = await getTranslations({ locale, namespace: "Meta" });
  return {
    title: fitTitle(meta("contactTitle")),
    description: clampDescription(meta("contactDescription")),
    ...pageMeta(locale as Locale, "/contact"),
  };
}

export default async function ContactPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  setRequestLocale(locale);
  const l = locale as "en" | "ar";
  const t = await getTranslations({ locale });

  // LocalBusiness JSON-LD lives here (NAP-rich page) so Google has a single
  // canonical source per-locale for address/phone/hours. Also on audience
  // homepages. Removed from every other page to reduce duplicate-schema noise.
  const jsonLd = localBusinessJsonLd(l, await getCatalogue());
  const bcLd = breadcrumbJsonLd([
    { name: l === "ar" ? "الرئيسية" : "Home", url: `${SITE.url}/${l}` },
    { name: t("Contact.title"), url: `${SITE.url}/${l}/contact` },
  ]);
  const waHref = `https://wa.me/${SITE.whatsapp}`;

  return (
    // No floating bubble: it covered the email address on phones, and this page
    // already has a WhatsApp button and number.
    <Shell audience="b2c" locale={l} floatingWhatsApp={false}>
      <JsonLd id="ld-localbusiness-contact" data={jsonLd} />
      <JsonLd id="ld-contact-crumb" data={bcLd} />

      <PageHero
        eyebrow={t("Eyebrows.contact")}
        title={t("Contact.heading")}
        subtitle={t("Contact.subtitle")}
      />
      <section className="pb-8 pt-10 sm:pt-12">
        <Container>
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-5">
            <div className="lg:col-span-2">
              <div className="tile flex flex-col gap-5 p-6">
                <InfoRow
                  icon={<PinIcon className="h-[18px] w-[18px]" />}
                  label={t("Contact.address")}
                  value={t("Contact.addressValue")}
                />
                <InfoRow
                  icon={<ClockIcon className="h-[18px] w-[18px]" />}
                  label={t("Contact.hours")}
                  value={
                    <>
                      <p>
                        {t("Contact.hoursSatToThu")}:{" "}
                        <span className="ltr-nums">
                          <span className="whitespace-nowrap">{SITE.hours.weekdaysMorning}</span> &middot;{" "}
                          <span className="whitespace-nowrap">{SITE.hours.weekdaysEvening}</span>
                        </span>
                      </p>
                      <p className="text-(--color-text-muted)">
                        {t("Contact.hoursFri")}: {t("Contact.hoursClosed")}
                      </p>
                    </>
                  }
                />
                <InfoRow
                  icon={<PhoneIcon className="h-[18px] w-[18px]" />}
                  label={t("Contact.phone")}
                  value={
                    <div className="flex flex-col gap-1">
                      <a
                        href={waHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ltr-nums transition-colors hover:text-(--color-link) max-md:flex max-md:min-h-11 max-md:items-center"
                      >
                        {SITE.phone}
                      </a>
                      <a
                        href={`tel:${SITE.phoneSecondaryE164}`}
                        className="ltr-nums transition-colors hover:text-(--color-link) max-md:flex max-md:min-h-11 max-md:items-center"
                      >
                        {SITE.phoneSecondary}
                      </a>
                      <a
                        href={`tel:${SITE.phoneLandlineE164}`}
                        className="ltr-nums transition-colors hover:text-(--color-link) max-md:flex max-md:min-h-11 max-md:items-center"
                      >
                        {SITE.phoneLandline}
                      </a>
                    </div>
                  }
                />
                <InfoRow
                  icon={<MailIcon className="h-[18px] w-[18px]" />}
                  label={t("Contact.email")}
                  value={
                    <a
                      href={`mailto:${SITE.email}`}
                      className="wrap-anywhere transition-colors hover:text-(--color-link) max-md:inline-block max-md:py-2.5 max-[374px]:text-[16px]"
                    >
                      {SITE.email.split("@")[0]}@<wbr />
                      {SITE.email.split("@")[1]}
                    </a>
                  }
                />
                <div className="flex flex-wrap gap-3 border-t border-(--color-border-soft) pt-5">
                  <ButtonLink
                    href={SITE.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="primary"
                  >
                    {t("Cta.openMap")}
                  </ButtonLink>
                  <ButtonLink
                    href={waHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    variant="secondary"
                  >
                    {t("Cta.whatsAppUs")}
                  </ButtonLink>
                </div>
              </div>
            </div>
            <div className="lg:col-span-3">
              <LazyMapEmbed
                label={t("Contact.mapLoadAria")}
                iframeTitle={t("Contact.directionsLabel")}
                ctaLabel={t("Contact.mapLoadCta")}
                hintLabel={t("Contact.mapLoadHint")}
                locale={l}
              />
            </div>
          </div>
        </Container>
      </section>

      {/* Facts people ask before a visit. The address note is there because the
          Google listing and VTEK's contact page still show the two numbers
          swapped (26 Dec 2026): drop it once both are corrected. */}
      <section className="py-6 lg:py-8">
        <Container>
          <h2 className="text-title-sm font-semibold">{t("Contact.goodToKnowTitle")}</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <InfoTile title={t("Contact.findTitle")} body={t("Contact.findBody")} />
            <InfoTile
              title={t("Contact.orderTitle")}
              body={t("Contact.orderBody", {
                fee: formatQar(DELIVERY.feeQar, l),
                freeAmount: formatQar(DELIVERY.freeThresholdQar, l),
              })}
            />
            <InfoTile title={t("Contact.fittingTitle")} body={t("Contact.fittingBody")} />
            <InfoTile title={t("Contact.returnsTitle")} body={t("Contact.returnsBody")}>
              <TextLink href="/terms#returns">{t("Contact.returnsLink")}</TextLink>
            </InfoTile>
          </div>
        </Container>
      </section>

      {/* Internal cross-links from Contact — common SEO weakness is that
          Contact is a leaf page with no outbound links. Keyword-rich
          anchors give Google a topical map without disrupting the page's
          "get in touch" intent. */}
      <section className="py-6 lg:py-8">
        <Container>
          <nav aria-label={t("Contact.exploreTitle")} className="tile p-6">
            <h2 className="text-title-sm font-semibold">{t("Contact.exploreTitle")}</h2>
            <ul className="mt-4 flex flex-col gap-3">
              <li>
                <TextLink href="/b2c/products">
                  {t("Contact.exploreProductsLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2c/ppf-installation">
                  {t("Contact.explorePpfLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href={UAE_PPF_PATH}>
                  {locale === "ar" ? "استفسر عن تركيب VTEK PPF في الإمارات وسعره بالدرهم" : "Check UAE availability and request a VTEK PPF quote in AED"}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2c/blog">
                  {t("Contact.exploreBlogLabel")}
                </TextLink>
              </li>
              <li>
                <TextLink href="/b2b/become-a-dealer">
                  {t("Contact.exploreDealerLabel")}
                </TextLink>
              </li>
            </ul>
          </nav>
        </Container>
      </section>
    </Shell>
  );
}

function InfoTile({
  title,
  body,
  children,
}: {
  title: string;
  body: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="tile p-6">
      <h3 className="text-body font-semibold">{title}</h3>
      <p className="mt-1.5 text-body text-(--color-text-muted)">{body}</p>
      {children ? <div className="mt-3">{children}</div> : null}
    </div>
  );
}

function InfoRow({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3.5">
      <span
        aria-hidden
        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-(--color-brand)/12 text-(--color-brand-deep)"
      >
        {icon}
      </span>
      <div className="min-w-0">
        <p className="text-caption font-semibold text-(--color-text-muted)">{label}</p>
        <div className="mt-0.5 text-body text-(--color-text)">{value}</div>
      </div>
    </div>
  );
}
