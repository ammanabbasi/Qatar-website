import { useLocale, useTranslations } from "next-intl";
import { FooterGroup } from "./FooterGroup";
import { Container } from "@/components/ui/Container";
import { Link } from "@/i18n/navigation";
import { SITE, UAE_PPF_PATH } from "@/lib/constants";
import {
  InstagramIcon,
  FacebookIcon,
  TikTokIcon,
  PinIcon,
  ClockIcon,
  MobilePhoneIcon,
  PhoneIcon,
  MailIcon,
} from "@/components/ui/Icons";
import type { Audience } from "@/lib/whatsapp";
import type { CategoryKey } from "@/data/products";

const SHOP_CATEGORIES = [
  "film",
  "shampoo",
  "polish",
  "ceramic",
  "dressing",
  "tyre",
  "interior",
  "cleaners",
  "tools",
  "fragrance",
] as const satisfies readonly CategoryKey[];

// The guides that answer buying questions (price, comparison, tint law). They
// rank for those queries but were linked from only 9 to 19 pages each, against
// about 96 for a footer hub.
const FOOTER_GUIDES = [
  { slug: "ppf-cost-qatar", labelKey: "guidePpfCost" },
  { slug: "ceramic-coating-cost-qatar", labelKey: "guideCeramicCost" },
  { slug: "ppf-vs-ceramic-coating-qatar", labelKey: "guidePpfVsCeramic" },
  { slug: "best-ppf-brands-qatar", labelKey: "guidePpfBrands" },
  { slug: "window-tinting-rules-qatar-guide", labelKey: "guideTintRules" },
] as const;

export function Footer({ flush = false, compact = false, tagline }: { audience: Audience; flush?: boolean; compact?: boolean; tagline?: string }) {
  const t = useTranslations();
  const isAr = useLocale() === "ar";
  const year = new Date().getFullYear();

  const linkCls =
    "text-caption text-white/70 transition-colors duration-200 ease-soft hover:text-white hover:underline underline-offset-4";
  const headCls =
    "text-caption font-bold tracking-widest uppercase text-(--color-brand)";

  /** A phone needs a fingertip of height; the row itself doesn't grow. */
  const tapCls = "max-md:-my-3 max-md:py-3 max-md:text-footnote";
  const groupHead = "text-footnote font-semibold text-(--color-brand)";

  const shop = (
    <>
      <Link className={linkCls} href="/b2c/products">
        {t("Nav.products")}
      </Link>
      <Link className={linkCls} href="/b2c/ppf-installation">
        {t("Nav.ppfInstallQatar")}
      </Link>
      <Link className={linkCls} href={UAE_PPF_PATH}>
        {t("Nav.ppfInstallUae")}
      </Link>
      {SHOP_CATEGORIES.map((c) => (
        <Link
          key={c}
          className={linkCls}
          href={`/b2c/categories/${c}`}
        >
          {t(`Categories.${c}`)}
        </Link>
      ))}
    </>
  );
  const guides = (
    <>
      {FOOTER_GUIDES.map((g) => (
        <Link
          key={g.slug}
          className={linkCls}
          href={`/b2c/blog/${g.slug}`}
        >
          {t(`Footer.${g.labelKey}`)}
        </Link>
      ))}
    </>
  );
  const company = (
    <>
      <Link className={linkCls} href="/">
        {t("Nav.home")}
      </Link>
      <Link className={linkCls} href="/b2c/blog">
        {t("Nav.blog")}
      </Link>
      <Link className={linkCls} href="/about">
        {t("Nav.about")}
      </Link>
      <Link className={linkCls} href="/contact">
        {t("Nav.contact")}
      </Link>
      <Link className={linkCls} href="/b2b/become-a-dealer">
        {t("Nav.becomeDealer")}
      </Link>
    </>
  );
  const brands = (
    <>
      <Link className={linkCls} href="/b2c/brands/vtek">
        {isAr ? "أفلام VTEK للحماية والتظليل" : "VTEK PPF & Window Tint"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/autotriz">
        {isAr ? "Autotriz الألمانية" : "Autotriz Germany"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/briller">
        {isAr ? "Briller للعناية بالسيارات" : "Briller Car Care"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/grizzly">
        {isAr ? "Grizzly الأمريكية" : "Grizzly USA"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/grunes-auto">
        {isAr ? "وسائد GrünesAuto الألمانية" : "GrünesAuto Pads"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/abk">
        {isAr ? "ABK Rejuvenate ومعطرات ABK" : "ABK Rejuvenate & Scents"}
      </Link>
      <Link className={linkCls} href="/b2c/brands/instafinish">
        Insta Finish
      </Link>
      <Link className={linkCls} href="/b2c/brands/getsun">
        Getsun
      </Link>
      <Link className={linkCls} href="/b2c/brands/vorqn">
        {isAr ? "أفلام VORQN LABS للحماية والتظليل" : "VORQN LABS PPF & Tint"}
      </Link>
    </>
  );

  return (
    <footer className={`border-t border-white/10 bg-(--color-hero-dark) text-white ${flush ? "" : "mt-20"}`}>
      <Container className={compact ? "py-7 md:py-12" : "py-7 md:py-12 lg:py-16"}>
        {/* Top brand tagline */}
        <div className="flex flex-col gap-2 pb-8 border-b border-white/10">
          <p className="text-body font-medium text-white/90">
            {tagline ?? t("Footer.tagline")}
          </p>
        </div>

        <div className={compact ? "md:mt-8 md:grid md:grid-cols-4 md:gap-6 lg:grid-cols-[1fr_1.05fr_.85fr_1.1fr_minmax(14.5rem,1.2fr)]" : "md:mt-8 md:grid md:grid-cols-12 md:gap-10"}>
          {compact ? (
            <>
              <FooterGroup headingClass={groupHead} title={t("Footer.shop")}>{shop}</FooterGroup>
              <FooterGroup headingClass={groupHead} title={t("Footer.guides")}>{guides}</FooterGroup>
              <FooterGroup headingClass={groupHead} title={t("Footer.company")}>{company}</FooterGroup>
              <FooterGroup headingClass={groupHead} title={t("Footer.brands")}>{brands}</FooterGroup>
            </>
          ) : (
            <>
              <div className="md:col-span-3 md:flex md:flex-col md:gap-7">
                <FooterGroup headingClass={headCls} title={t("Footer.shop")}>{shop}</FooterGroup>
                <FooterGroup headingClass={headCls} title={t("Footer.guides")}>{guides}</FooterGroup>
              </div>
              <div className="md:col-span-3 md:flex md:flex-col md:gap-7">
                <FooterGroup headingClass={headCls} title={t("Footer.company")}>{company}</FooterGroup>
                <FooterGroup headingClass={headCls} title={t("Footer.brands")}>{brands}</FooterGroup>
              </div>
            </>
          )}

          <div className={compact ? "mt-7 flex min-w-0 flex-col gap-4 md:mt-0 md:max-lg:col-span-full md:max-lg:flex-row md:max-lg:items-center md:max-lg:justify-between md:max-lg:border-t md:max-lg:border-white/10 md:max-lg:pt-6" : "mt-8 flex flex-col gap-4 md:col-span-6 md:mt-0"}>
            <h2 className={compact ? "text-footnote font-semibold text-(--color-brand)" : headCls}>
              {compact ? t("Nav.contact") : t("Footer.visitUs")}
            </h2>

            <div className={compact ? "min-w-0" : "grid grid-cols-1 gap-6 sm:grid-cols-2 items-start"}>
              {/* Address details */}
              <address className={`flex flex-col gap-3.5 text-caption not-italic text-white/75 ${compact ? "md:max-lg:grid md:max-lg:grid-cols-2" : ""}`}>
                {/* The homepage already has a full showroom section. */}
                {!compact && (
                  <>
                    {/* Location pin */}
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                        <PinIcon className="h-3.5 w-3.5" />
                      </span>
                      <p className="pt-0.5 leading-snug">{t("Contact.addressValue")}</p>
                    </div>

                    {/* Hours */}
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                        <ClockIcon className="h-3.5 w-3.5" />
                      </span>
                      <div className="pt-0.5 leading-snug">
                        <span className="text-white/95">{t("Contact.hoursSatToThu")}</span>{" "}
                        <span className="ltr-nums block">
                          {SITE.hours.weekdaysMorning} · {SITE.hours.weekdaysEvening}
                        </span>
                        <span className="text-white/95 mt-1 block">
                          {t("Contact.hoursFri")}: {t("Contact.hoursClosed")}
                        </span>
                      </div>
                    </div>
                  </>
                )}

                {/* Mobile 1 */}
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                    <MobilePhoneIcon className="h-3.5 w-3.5" />
                  </span>
                  <a className={`${linkCls} ${tapCls} ltr-nums md:pt-0.5`} href={`tel:${SITE.phoneE164}`}>
                    {SITE.phone}
                  </a>
                </div>

                {/* Mobile 2 */}
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                    <MobilePhoneIcon className="h-3.5 w-3.5" />
                  </span>
                  <a
                    className={`${linkCls} ${tapCls} ltr-nums md:pt-0.5`}
                    href={`tel:${SITE.phoneSecondaryE164}`}
                  >
                    {SITE.phoneSecondary}
                  </a>
                </div>

                {/* Landline */}
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                    <PhoneIcon className="h-3.5 w-3.5" />
                  </span>
                  <a
                    className={`${linkCls} ${tapCls} ltr-nums md:pt-0.5`}
                    href={`tel:${SITE.phoneLandlineE164}`}
                  >
                    {SITE.phoneLandline}
                  </a>
                </div>

                {/* Email */}
                <div className="flex items-center gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-(--color-brand)/10 text-(--color-brand) border border-(--color-brand)/25 shadow-xs">
                    <MailIcon className="h-3.5 w-3.5" />
                  </span>
                  <a className={`${linkCls} ${tapCls} min-w-0 wrap-anywhere md:pt-0.5`} href={`mailto:${SITE.email}`}>
                    {SITE.email}
                  </a>
                </div>
              </address>

              {/* Dark Map Tile with Gold Pin */}
              {!compact && (
                <a
                  href={SITE.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={isAr ? "عرض ABK للتجارة والخدمات على خرائط Google" : "View ABK Trading on Google Maps"}
                  className="group relative block h-48 w-full overflow-hidden rounded-2xl border border-white/15 bg-[#14161a] transition-transform duration-300 hover:scale-[1.02] shadow-lg"
                >
                  {/* Visual Dark Map Grid Lines */}
                  <svg
                    className="absolute inset-0 h-full w-full opacity-40"
                    xmlns="http://www.w3.org/2000/svg"
                    width="100%"
                    height="100%"
                  >
                    <defs>
                      <pattern
                        id="dark-map-grid"
                        width="32"
                        height="32"
                        patternUnits="userSpaceOnUse"
                      >
                        <path
                          d="M 32 0 L 0 0 0 32"
                          fill="none"
                          stroke="rgba(255, 255, 255, 0.08)"
                          strokeWidth="1"
                        />
                      </pattern>
                    </defs>
                    <rect width="100%" height="100%" fill="#121316" />
                    <rect width="100%" height="100%" fill="url(#dark-map-grid)" />
                    {/* Road diagonals */}
                    <line
                      x1="0"
                      y1="180"
                      x2="300"
                      y2="20"
                      stroke="rgba(255, 255, 255, 0.18)"
                      strokeWidth="3"
                    />
                    <line
                      x1="40"
                      y1="0"
                      x2="240"
                      y2="200"
                      stroke="rgba(255, 255, 255, 0.12)"
                      strokeWidth="2"
                    />
                    <line
                      x1="120"
                      y1="200"
                      x2="280"
                      y2="40"
                      stroke="rgba(255, 255, 255, 0.15)"
                      strokeWidth="2.5"
                    />
                  </svg>

                  {/* Glowing Golden Map Pin */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-[#f5a623] to-[#d48806] text-black shadow-[0_0_20px_rgba(245,166,35,0.6)] ring-4 ring-black/40 group-hover:scale-110 transition-transform">
                      <span className="text-body font-black">ABK</span>
                    </div>
                    <span className="mt-2 rounded-full bg-black/80 px-2.5 py-0.5 text-caption font-bold tracking-wide text-white border border-white/10 shadow-sm">
                      {isAr ? "مسيمير، الدوحة" : "Mesaimeer, Doha"}
                    </span>
                  </div>
                </a>
              )}
            </div>

            {/* Social Icons */}
            <div className="mt-3 flex items-center gap-3">
              <a
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/80 transition-all duration-200 hover:text-(--color-brand) hover:border-(--color-brand)/60 hover:bg-white/10 hover:scale-105"
                href={SITE.social.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <InstagramIcon className="h-4.5 w-4.5" />
              </a>
              <a
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/80 transition-all duration-200 hover:text-(--color-brand) hover:border-(--color-brand)/60 hover:bg-white/10 hover:scale-105"
                href={SITE.social.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <FacebookIcon className="h-4.5 w-4.5" />
              </a>
              <a
                className="flex h-11 w-11 items-center justify-center rounded-full bg-white/5 border border-white/10 text-white/80 transition-all duration-200 hover:text-(--color-brand) hover:border-(--color-brand)/60 hover:bg-white/10 hover:scale-105"
                href={SITE.social.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="TikTok"
              >
                <TikTokIcon className="h-4.5 w-4.5" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom copyright bar */}
        <div className="mt-12 flex flex-col gap-3 border-t border-white/10 pt-6 text-caption text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>{t("Footer.copyright", { year })}</p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <Link className={`${linkCls} ${tapCls}`} href="/privacy">
              {t("Footer.privacy")}
            </Link>
            <span aria-hidden className="text-white/20">
              |
            </span>
            <Link className={`${linkCls} ${tapCls}`} href="/terms">
              {t("Footer.terms")}
            </Link>
            <span aria-hidden className="text-white/20">
              |
            </span>
            <span className="text-white/60">{t("Footer.builtBy")}</span>
          </div>
        </div>
      </Container>
    </footer>
  );
}
