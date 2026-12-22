import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import Script from "next/script";
import { routing, type Locale } from "@/i18n/routing";
import { fontSans, fontArabic } from "@/lib/fonts";
import { SITE } from "@/lib/constants";
import { organizationJsonLd, websiteJsonLd } from "@/lib/jsonld";
import { defaultSocialImage } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) return {};
  const t = await getTranslations({ locale, namespace: "Meta" });

  // `alternates` intentionally omitted here — child pages set their own
  // canonical + hreflang via `pageMeta()` in `src/lib/seo.ts`. Setting
  // alternates at the layout level canonicalised every page to the bare
  // `/${locale}` root, collapsing 95+ URLs in Google's index.
  //
  // Icons auto-wire from `app/icon.png` + `app/apple-icon.png` conventions.
  // Social images do NOT: a file-convention `opengraph-image.jpg` only binds
  // to its own segment, so the card is wired explicitly — here as the
  // fallback, and per page through `pageMeta()`.
  const socialImage = defaultSocialImage(locale as Locale);
  return {
    metadataBase: new URL(SITE.url),
    title: {
      default: t("defaultTitle"),
      // Brand suffix on every page title. Page strings in messages/*.json must
      // NOT repeat the brand — the template adds it once. Home/About pass
      // `title: { absolute }` because their strings already carry the brand.
      template: "%s | ABK Trading",
    },
    description: t("defaultDescription"),
    // Secondary keyword signal — deprecated by Google but still consumed by
    // Bing, Yandex, DuckDuckGo and AI answer engines. Zero downside.
    keywords:
      locale === "ar"
        ? [
            "العناية بالسيارات قطر",
            "أفلام حماية الطلاء الدوحة",
            "سيراميك سيارات",
            "تلميع سيارات قطر",
            "شامبو سيارات",
            "تظليل نوافذ قطر",
            "PPF قطر",
            "ABK",
          ]
        : [
            "car care Qatar",
            "car care products Doha",
            "paint protection film Qatar",
            "PPF Doha",
            "ceramic coating Qatar",
            "car detailing Doha",
            "car shampoo Qatar",
            "car polish",
            "window tinting Qatar",
            "auto detailing products",
            "ABK Trading",
          ],
    // NOTE: `openGraph.title` / `openGraph.description` intentionally OMITTED —
    // Next.js auto-maps the page-level `title` and `description` fields to
    // og:title / og:description / twitter:title / twitter:description. Setting
    // them at the layout would make every page inherit the DEFAULT site
    // title/description in social previews. Pages replace this whole block
    // via `pageMeta()`; it only covers routes that don't call it (not-found).
    openGraph: {
      type: "website",
      siteName: SITE.name,
      locale: locale === "ar" ? "ar_QA" : "en_QA",
      images: [socialImage],
    },
    twitter: {
      card: "summary_large_image",
      images: [socialImage],
    },
    // One `robots` meta for every crawler (Google and Bing both honour the
    // max-* directives): full-size product photos in Search/Discover, and no
    // cap on how much of a page may be quoted in snippets and AI Overviews.
    robots: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
    // Local GEO meta tags — Bing, Yandex, Applebot and local regional crawlers
    // read these. QA-DA = ISO 3166-2 Doha municipality.
    other: {
      "geo.region": "QA-DA",
      "geo.placename": "Mesaimeer, Doha, Qatar",
      "geo.position": `${SITE.geo.latitude};${SITE.geo.longitude}`,
      ICBM: `${SITE.geo.latitude}, ${SITE.geo.longitude}`,
      "DC.title": SITE.name,
      "DC.creator": SITE.name,
      "DC.coverage": "Mesaimeer, Doha, Qatar",
    },
    // Search engine verification — set via Vercel env vars, no code change needed.
    // NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION → Google Search Console
    // NEXT_PUBLIC_BING_SITE_VERIFICATION  → Bing Webmaster Tools
    // ⚠ Paste ONLY the content value (e.g. "abc123"), NOT the full <meta> tag.
    verification: {
      google:
        process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION ||
        "DWgKK56ptNXhOa2sMpNN_d0C4H8823pSesM8bbARInM",
      other: {
        "msvalidate.01":
          process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION ||
          "8F255517EF109A16B63BCAA87B78286B",
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }
  setRequestLocale(locale as Locale);

  const dir = locale === "ar" ? "rtl" : "ltr";

  // Plausible is env-gated — unset on dev/preview so localhost traffic
  // doesn't pollute production stats. Set NEXT_PUBLIC_PLAUSIBLE_DOMAIN on
  // Vercel production env only.
  const plausibleDomain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;

  const skipLabel =
    locale === "ar" ? "تخطَّ إلى المحتوى" : "Skip to content";

  // Site-wide brand identity schema. Emitted ONCE at the layout (not per page)
  // because the Organization + WebSite entities are global. Google merges
  // multiple JSON-LD blocks across pages by @id, so duplicating these on
  // every page would not strengthen them — only bloat the HTML.
  const orgLd = organizationJsonLd(locale as "en" | "ar");
  const siteLd = websiteJsonLd(locale as "en" | "ar");

  // Only pass namespaces actually read by shared/catalogue Client Components.
  // Server-only copy (Privacy, Terms, Meta, About, WhyQatar, Blog, Faq, etc.)
  // and single-page form namespaces (PpfInstall, DealerPage) stay off the
  // global RSC hydration payload (~34 KB EN / ~50 KB AR saved on every page).
  const allMessages = await getMessages();
  const CLIENT_NAMESPACES = [
    "Nav",
    "Cta",
    "Promo",
    "PpfPromo",
    "Shelf",
    "Tray",
    "Wholesale",
    "Cart",
    "Products",
    "Categories",
    "Uses",
    "Packs",
    "Brands",
    "Contact",
    "Home",
  ] as const;
  const clientMessages = Object.fromEntries(
    CLIENT_NAMESPACES.filter((k) => k in allMessages).map((k) => [k, allMessages[k]]),
  );

  return (
    <html
      lang={locale}
      dir={dir}
      className={locale === "ar" ? fontArabic.variable : fontSans.variable}
      suppressHydrationWarning
    >
      {/* The Google Ads tag is NOT here. It loads from
          src/instrumentation-client.ts, which gates it on the real hostname so
          preview deployments and localhost cannot report into the live account.
          A hand-written <head> is also discouraged by the Next docs. */}
      <body className="flex min-h-dvh flex-col bg-(--color-bg) text-(--color-text) antialiased">
        {/* Keyboard-first users land here — `sr-only` hides until focus,
            then `focus:not-sr-only` reveals the link as a visible gold pill. */}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:start-3 focus:z-50 focus:rounded-pill focus:bg-(--color-brand) focus:px-4 focus:py-2 focus:text-footnote focus:font-medium focus:text-(--color-ink) focus:shadow-tile"
        >
          {skipLabel}
        </a>
        <JsonLd id="ld-organization" data={orgLd} />
        <JsonLd id="ld-website" data={siteLd} />
        {plausibleDomain && (
          <Script
            defer
            data-domain={plausibleDomain}
            src="https://plausible.io/js/script.tagged-events.js"
          />
        )}
        <NextIntlClientProvider messages={clientMessages}>
          {children}
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
