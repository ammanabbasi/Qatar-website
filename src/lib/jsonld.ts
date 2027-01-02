import { SITE } from "./constants";
import { defaultSocialImage } from "./seo";
import { BODY_TYPES, BOOKABLE_FILMS, COVERAGES, filmName, fromPrice, type PpfPrices, type PresetPrice } from "@/data/ppfInstall";
import { UAE_PPF_CITY } from "@/data/ppfUae";
import type { CategoryKey, StockState, UseKey } from "@/data/products";
import { ONLINE_PAYMENTS_ON } from "./payments/switch";
import { FITTED_BRANDS } from "./ppfOffer";
import { DELIVERY, formatNumber } from "./pricing";

/**
 * Single source of truth for the @id values used to link nodes together.
 * Schema.org best practice is for Product/Service nodes to reference the
 * provider/seller via @id rather than redefining the Organization inline —
 * this lets Google reconcile multiple JSON-LD blocks across the site into a
 * single entity graph.
 */
const IDS = {
  organization: `${SITE.url}#organization`,
  business: `${SITE.url}#business`,
  website: `${SITE.url}#website`,
  shipping: `${SITE.url}#shipping`,
  returns: `${SITE.url}#returns`,
} as const;

/**
 * Retail delivery terms (src/lib/pricing.ts) as Google's organization-level
 * shipping policy: one ShippingConditions per order-value band, both for
 * Qatar. Offers point at it by @id, which is what clears Search Console's
 * "Missing field 'shippingDetails'" merchant-listing warning without
 * restating the policy on every product. Delivery times are left out on
 * purpose: they are confirmed per order on WhatsApp, never promised.
 */
function shippingServiceJsonLd() {
  const destination = { "@type": "DefinedRegion", addressCountry: SITE.address.countryCode };
  const qar = (fields: Record<string, number>) => ({
    "@type": "MonetaryAmount",
    currency: "QAR",
    ...fields,
  });
  return {
    "@type": "ShippingService",
    "@id": IDS.shipping,
    name: "Delivery in Qatar",
    description: `Free delivery on orders of QAR ${DELIVERY.freeThresholdQar} or more, otherwise QAR ${DELIVERY.feeQar}. Showroom pickup in Mesaimeer is free.`,
    fulfillmentType: "https://schema.org/FulfillmentTypeDelivery",
    shippingConditions: [
      {
        "@type": "ShippingConditions",
        shippingDestination: destination,
        orderValue: qar({ maxValue: DELIVERY.freeThresholdQar - 0.01 }),
        shippingRate: qar({ value: DELIVERY.feeQar }),
      },
      {
        "@type": "ShippingConditions",
        shippingDestination: destination,
        orderValue: qar({ minValue: DELIVERY.freeThresholdQar }),
        shippingRate: qar({ value: 0 }),
      },
    ],
  };
}

/**
 * Offers point at the organization's return policy by @id alone, the form
 * Google documents for a store-wide policy. Without it Search Console flags
 * "Missing field 'hasMerchantReturnPolicy' (in 'offers')" on every product.
 */
const OFFER_RETURNS = { "@id": IDS.returns };

const OFFER_SHIPPING = {
  "@type": "OfferShippingDetails",
  hasShippingService: { "@id": IDS.shipping },
} as const;

// Service area for the storefront + workshop nodes: Doha first, then Qatar's
// other population centres. City nodes (not bare strings) let Google match
// "PPF Al Wakrah" style intents to the Mesaimeer shop.
const QATAR = { "@type": "Country", name: "Qatar" } as const;
const QATAR_SERVICE_AREA = [
  QATAR,
  ...["Doha", "Al Rayyan", "Al Wakrah", "Al Wukair", "Lusail", "Umm Salal", "Al Khor"].map(
    (name) => ({ "@type": "City", name, containedInPlace: QATAR }),
  ),
];

// Saturday to Thursday, two sittings (SITE.hours). Shared by the storefront node
// and the PPF Service's WhatsApp channel so the two can never disagree.
const OPENING_HOURS = [
  { opens: "10:00", closes: "13:00" },
  { opens: "16:00", closes: "22:00" },
].map((h) => ({
  "@type": "OpeningHoursSpecification" as const,
  dayOfWeek: ["Saturday", "Sunday", "Monday", "Tuesday", "Wednesday", "Thursday"],
  ...h,
}));

function postalAddress() {
  return {
    "@type": "PostalAddress",
    streetAddress: `${SITE.address.line1}, ${SITE.address.line2}`,
    addressLocality: "Mesaimeer",
    addressRegion: "Doha",
    addressCountry: SITE.address.countryCode,
  };
}

/**
 * Top-level Organization for brand identity in the Knowledge Graph.
 * Distinct from `localBusinessJsonLd` (AutoPartsStore) — they live at
 * different @id and serve different roles: Organization carries the brand,
 * AutoPartsStore carries the storefront's NAP. Both are emitted because
 * Google Search Console treats them as complementary, not duplicate.
 */
export function organizationJsonLd(locale: "en" | "ar" = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": IDS.organization,
    name: SITE.name,
    alternateName: [SITE.shortName, "ABK Trading", "ABK للتجارة والخدمات"],
    url: SITE.url,
    logo: {
      "@type": "ImageObject",
      url: `${SITE.url}/logo.webp`,
    },
    // Google reads this node as a local business too (it has an address) and
    // flags a missing `image` in the Rich Results Test: same images as the store.
    image: [defaultSocialImage(locale).url, `${SITE.url}/og/abk-hero-1x1.jpg`],
    // This node is on every page, the store node only on two: keep the identity
    // facts here too, so a page fetched on its own still says who ABK is. "ABK"
    // alone is ambiguous (Google's AI Mode raises a Qatari produce trader).
    description:
      locale === "ar"
        ? `تبيع ABK منتجات العناية بالسيارات وأفلام حماية الطلاء بالتجزئة والجملة في مسيمير، الدوحة، قطر. تتوفر باقات تركيب أفلام ${FITTED_BRANDS.ar} بأسعار ثابتة في الدوحة. ولأصحاب السيارات في الإمارات، توفّر ABK تركيب أفلام VTEK في الشارقة بباقات ثابتة السعر بالدرهم، والحجز عبر واتساب. يُباع تظليل النوافذ والطلاء السيراميكي كمنتجات فقط.`
        : `ABK supplies car care products and paint protection film at retail and wholesale in Mesaimeer, Doha, Qatar. ${FITTED_BRANDS.en} PPF fitting in Doha has fixed package prices. For car owners in the UAE, ABK offers VTEK PPF fitted in Sharjah at fixed package prices in AED, booked on WhatsApp. Window tint and ceramic coatings are sold as products only.`,
    email: SITE.email,
    telephone: SITE.phoneE164,
    address: postalAddress(),
    sameAs: [SITE.mapsUrl, SITE.social.facebook, SITE.social.instagram, SITE.social.tiktok],
    contactPoint: [
      {
        "@type": "ContactPoint",
        telephone: SITE.phoneE164,
        contactType: "sales",
        email: SITE.email,
        areaServed: ["QA", "AE", "SA", "KW", "BH", "OM"],
        availableLanguage: ["en", "ar"],
      },
      {
        "@type": "ContactPoint",
        telephone: SITE.phoneSecondaryE164,
        contactType: "sales",
        email: SITE.email,
        areaServed: "QA",
        availableLanguage: ["en", "ar"],
      },
      {
        "@type": "ContactPoint",
        telephone: SITE.phoneLandlineE164,
        contactType: "customer service",
        areaServed: "QA",
        availableLanguage: ["en", "ar"],
      },
    ],
    hasShippingService: shippingServiceJsonLd(),
    hasMerchantReturnPolicy: {
      "@type": "MerchantReturnPolicy",
      "@id": IDS.returns,
      applicableCountry: "QA",
      returnPolicyCategory: "https://schema.org/MerchantReturnFiniteReturnWindow",
      merchantReturnDays: 7,
      itemCondition: "https://schema.org/NewCondition",
      // Terms §10: money back to the card or by transfer/cash. returnFees and
      // returnMethod stay out: the terms say neither who pays return delivery
      // nor how the item comes back ("message us on WhatsApp to arrange it").
      refundType: "https://schema.org/FullRefund",
      merchantReturnLink: `${SITE.url}/${locale}/terms#returns`,
    },
  };
}

/**
 * WebSite node — surfaces the canonical site URL and (optionally) a
 * SearchAction for Google sitelinks search box. We omit SearchAction
 * because the site has no `/search` endpoint; advertising one Google
 * can't fulfil downgrades trust.
 */
export function websiteJsonLd(locale: "en" | "ar" = "en") {
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": IDS.website,
    url: SITE.url,
    name: SITE.name,
    alternateName: ["ABK Trading", SITE.shortName],
    inLanguage: locale === "ar" ? "ar-QA" : "en-QA",
    publisher: { "@id": IDS.organization },
  };
}

/**
 * Local-business node for Qatar GEO SEO. `AutoPartsStore` is the schema.org
 * type closest to the Google Business Profile category ("Car accessories
 * store") and is itself both a Store and an AutomotiveBusiness. `geo` and
 * `hasMap` come from the GBP pin (src/lib/constants.ts) so Search, Maps and
 * the website agree on one location.
 *
 * Deliberately NOT also `AutoRepair`: nothing is fitted at this address (the
 * installed PPF is applied at a partner centre, see llms.txt), and a repair-
 * shop type here contradicts the GBP category and the site's own copy, which
 * is exactly the kind of disagreement AI answer engines resolve against us.
 */
export function localBusinessJsonLd(
  locale: "en" | "ar",
  /** The live catalogue, for the product count and the installed-PPF "from" prices. */
  { products, ppfPrices }: { products: readonly unknown[]; ppfPrices: PpfPrices },
) {
  const fullBody = fromPrice(ppfPrices, "full-body");
  const front = fromPrice(ppfPrices, "front-end");
  const priced = fullBody !== null && front !== null;
  // Western digits in both languages, as the name has always been written.
  const n = (from: number | null) => formatNumber(from ?? 0, "en");
  return {
    "@context": "https://schema.org",
    "@type": "AutoPartsStore",
    "@id": IDS.business,
    name: SITE.name,
    // Second alternateName matches the Google Business Profile listing name
    // verbatim — helps Google reconcile this site entity with the GBP entity.
    alternateName: ["ABK", SITE.gbpName],
    url: SITE.url,
    hasMap: SITE.mapsUrl,
    geo: {
      "@type": "GeoCoordinates",
      latitude: SITE.geo.latitude,
      longitude: SITE.geo.longitude,
    },
    // Google asks for LocalBusiness images in more than one aspect ratio:
    // the 1.91:1 brand card plus the 1:1 product hero.
    image: [defaultSocialImage(locale).url, `${SITE.url}/og/abk-hero-1x1.jpg`],
    logo: `${SITE.url}/logo.webp`,
    slogan: SITE.tagline,
    description:
      locale === "ar"
        ? `الموزع والبائع للمنتجات الفاخرة للعناية بالسيارات في قطر — أفلام حماية الطلاء، الطلاءات السيراميكية، شامبو السيارات، التلميع والمزيد — مع باقات تركيب أفلام حماية الطلاء ${FITTED_BRANDS.ar} بأسعار ثابتة لدى مراكز معتمدة في الدوحة. يُباع تظليل النوافذ والطلاء السيراميكي كمنتجات فقط.`
        : `Qatar's distributor and retailer of premium automotive care — PPF, ceramic coatings, car shampoos, detailing compounds and more — plus installed ${FITTED_BRANDS.en} PPF packages at fixed prices, fitted at approved centres in Doha. Window tint and ceramic coatings are sold as products only.`,
    telephone: [SITE.phoneE164, SITE.phoneSecondaryE164, SITE.phoneLandlineE164],
    email: SITE.email,
    address: postalAddress(),
    openingHoursSpecification: OPENING_HOURS,
    areaServed: QATAR_SERVICE_AREA,
    currenciesAccepted: "QAR",
    parentOrganization: { "@id": IDS.organization },
    sameAs: [SITE.mapsUrl, SITE.social.facebook, SITE.social.instagram, SITE.social.tiktok],
    // Offer catalogue link — tells Google & AI agents this business sells retail products,
    // installed PPF packages, and wholesale trade supplies.
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name:
        locale === "ar"
          ? "منتجات العناية بالسيارات وتركيب أفلام حماية الطلاء"
          : "Car Care Products, PPF Installation & Wholesale Supply",
      url: `${SITE.url}/${locale}/b2c/products`,
      itemListElement: [
        {
          "@type": "OfferCatalog",
          name:
            locale === "ar"
              ? `كتالوج منتجات العناية بالسيارات (${products.length} منتجاً)`
              : `Retail Car Care & Detailing Catalogue (${products.length} SKUs)`,
          url: `${SITE.url}/${locale}/b2c/products`,
        },
        {
          "@type": "OfferCatalog",
          name:
            locale === "ar"
              ? `باقات تركيب أفلام حماية الطلاء ${FITTED_BRANDS.ar} في الدوحة${priced ? ` (الهيكل الكامل من ${n(fullBody)} ر.ق)` : ""}`
              : `Installed ${FITTED_BRANDS.en} PPF Packages in Doha${priced ? ` (Full-Body from QAR ${n(fullBody)}, Front from QAR ${n(front)})` : ""}`,
          url: `${SITE.url}/${locale}/b2c/ppf-installation`,
        },
        {
          "@type": "OfferCatalog",
          name:
            locale === "ar"
              ? "توريد الجملة للورش ومراكز التلميع في قطر والخليج"
              : "B2B Wholesale Trade & Bulk Detailing Supply (Qatar & GCC)",
          url: `${SITE.url}/${locale}/b2b/become-a-dealer`,
        },
      ],
    },
    // Topic expertise signals — helps Google/AI understand what ABK knows about.
    // Stocked brands belong HERE, not under `brand` (which would assert that
    // ABK owns them). Same four names as the trust strip (TrustBadges.tsx).
    knowsAbout: [
      "Paint Protection Film",
      "PPF Installation",
      "Full Body PPF Qatar",
      "Ceramic Coating",
      "Car Detailing",
      "Window Tinting",
      "Car Care Products",
      "Auto Detailing Supplies",
      "Car Shampoo",
      "Car Polish",
      "VTEK PPF",
      "VTEK Weather Armor",
      "VTEK Solar Armor",
      "Vertek PPF",
      "Autotriz",
      "Briller Car Care",
      "Grizzly",
      "GrünesAuto",
      "GrünesAuto Detailing Pads",
      "Insta Finish",
      "Getsun",
      "ABK Rejuvenate",
      "VORQN LABS",
      "VORQN ARMOR",
      "VORQN ARMOR X",
    ],
    paymentAccepted: ["Cash", "Credit Card", "Debit Card", "Bank Transfer", ...(ONLINE_PAYMENTS_ON ? ["Apple Pay", "Google Pay"] : [])],
    // Price range indicator for Google Knowledge Panel
    priceRange: "$$",
  };
}

/**
 * Product schema for priced retail/multi-variant SKUs, and WebPage schema for
 * quote-only trade roll pages. Google Search Console flags a `@type: "Product"`
 * node that lacks `offers`, `review`, AND `aggregateRating` as a critical
 * invalid Product snippet ("Either 'offers', 'review' or 'aggregateRating'
 * should be specified"). Quote-only SKUs have no published QAR price and no
 * per-SKU reviews, so emitting `WebPage` keeps Rich Results 100% valid while
 * preserving full entity metadata for search and AI crawlers.
 */
/**
 * Google Product Category ids (taxonomy 2021-09-21) by product use, else by
 * catalogue category. Where no leaf fits the product, the parent does.
 */
const GPC = {
  care: "913", // Vehicle Maintenance, Care & Decor
  cleaning: "2895", // … > Vehicle Cleaning
  wash: "2590", // … > Vehicle Cleaning > Car Wash Solutions
  protect: "2643", // … > Vehicle Cleaning > Vehicle Waxes, Polishes & Protectants
  glass: "2846", // … > Vehicle Cleaning > Vehicle Glass Cleaners
  homeFragrance: "592", // Home & Garden > Decor > Home Fragrances
} as const;
const GPC_BY_USE: Partial<Record<UseKey, string>> = {
  "wash-wax": GPC.wash,
  "foam-wash": GPC.wash,
  compound: GPC.protect,
  "spray-wax": GPC.protect,
  "trim-dressing": GPC.protect,
  restorer: GPC.protect,
  "tyre-shine": GPC.protect,
  "interior-protect": GPC.protect,
  "glass-care": GPC.glass,
};
const GPC_BY_CATEGORY: Record<CategoryKey, string> = {
  film: GPC.care,
  shampoo: GPC.wash,
  polish: GPC.cleaning,
  ceramic: GPC.protect,
  dressing: GPC.protect,
  tyre: GPC.cleaning,
  interior: GPC.cleaning,
  cleaners: GPC.cleaning,
  tools: GPC.cleaning,
  fragrance: GPC.homeFragrance,
};

/**
 * schema.org `category`: Google's code, plus the shop's own label when it has
 * Latin letters. Google rejects Arabic-only text ("Invalid value in field
 * 'category'" in Search Console), so Arabic pages carry the code alone.
 */
function productCategoryJsonLd(category: CategoryKey, use: UseKey | undefined, label: string) {
  return [
    {
      "@type": "CategoryCode",
      inCodeSet: "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
      codeValue: (use && GPC_BY_USE[use]) || GPC_BY_CATEGORY[category],
    },
    ...(/[a-z]/i.test(label) ? [label] : []),
  ];
}

/** In stock unless counted and at zero. */
function availability(stock: StockState | undefined): string {
  return stock === "out" ? "https://schema.org/OutOfStock" : "https://schema.org/InStock";
}

export function productJsonLd(opts: {
  name: string;
  description: string;
  brand: string;
  /** The brand's own website, when ABK's brand hub names one. */
  brandUrl?: string;
  category: CategoryKey;
  use?: UseKey;
  /** The category's name in the page's language. */
  categoryLabel: string;
  sku: string;
  images: string[];
  url: string;
  priceQar?: number;
  variants?: Array<{ key: string; label: string; priceQar: number; stock?: StockState }>;
  /** A single-size product's stock; sizes carry their own. */
  stock?: StockState;
  specs?: Array<{ label: string; value: string }>;
}) {
  const hasVariants = opts.variants && opts.variants.length > 1;
  const variantPrices = hasVariants
    ? opts.variants!.map((v) => v.priceQar)
    : [];
  const hasPrice = Boolean(hasVariants || opts.priceQar);

  if (!hasPrice) {
    return {
      "@context": "https://schema.org",
      "@type": "WebPage",
      "@id": `${opts.url}#webpage`,
      name: opts.name,
      description: opts.description,
      url: opts.url,
      image: opts.images,
      isPartOf: { "@id": IDS.website },
      provider: { "@id": IDS.organization },
      about: {
        "@type": "Brand",
        name: opts.brand,
        ...(opts.brandUrl ? { url: opts.brandUrl } : {}),
      },
    };
  }

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${opts.url}#product`,
    name: opts.name,
    description: opts.description,
    sku: opts.sku,
    category: productCategoryJsonLd(opts.category, opts.use, opts.categoryLabel),
    brand: { "@type": "Brand", name: opts.brand, ...(opts.brandUrl ? { url: opts.brandUrl } : {}) },
    image: opts.images,
    url: opts.url,
    itemCondition: "https://schema.org/NewCondition",
    ...(opts.specs && opts.specs.length > 0
      ? {
          additionalProperty: opts.specs.map((s) => ({
            "@type": "PropertyValue",
            name: s.label,
            value: s.value,
          })),
        }
      : {}),
    ...(hasVariants
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: "QAR",
            lowPrice: Math.min(...variantPrices),
            highPrice: Math.max(...variantPrices),
            offerCount: opts.variants!.length,
            // Out only when every size is.
            availability: availability(opts.variants!.every((v) => v.stock === "out") ? "out" : "in"),
            url: opts.url,
            seller: { "@id": IDS.organization },
            offers: opts.variants!.map((v) => ({
              "@type": "Offer",
              name: `${opts.name} (${v.label})`,
              sku: `${opts.sku}-${v.key}`,
              price: v.priceQar,
              priceCurrency: "QAR",
              availability: availability(v.stock),
              itemCondition: "https://schema.org/NewCondition",
              url: opts.url,
              seller: { "@id": IDS.organization },
              areaServed: { "@type": "Country", name: "Qatar" },
              shippingDetails: OFFER_SHIPPING,
              hasMerchantReturnPolicy: OFFER_RETURNS,
            })),
          },
        }
      : opts.priceQar
        ? {
            offers: {
              "@type": "Offer",
              price: opts.priceQar,
              priceCurrency: "QAR",
              availability: availability(opts.stock),
              itemCondition: "https://schema.org/NewCondition",
              url: opts.url,
              seller: { "@id": IDS.organization },
              areaServed: { "@type": "Country", name: "Qatar" },
              shippingDetails: OFFER_SHIPPING,
              hasMerchantReturnPolicy: OFFER_RETURNS,
            },
          }
        : {}),
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; url: string }>,
) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: it.name,
      item: it.url,
    })),
  };
}

/** "Full Front · Sedan / Coupe · VTEK Weather Armor PRO" */
const presetLabel = (p: PresetPrice, locale: "en" | "ar") =>
  [
    COVERAGES.find((c) => c.key === p.coverage)?.name[locale],
    BODY_TYPES.find((b) => b.key === p.body)?.name[locale],
    filmName(p.film)[locale],
  ].join(" · ");

/**
 * Service node for the installed-PPF page. ABK is the provider: it sells the
 * job and stands behind it, even though a partner centre does the fitting.
 * Every offer below is a row of the server-rendered price list on the same
 * page (PpfPriceList) — an Offer whose price isn't shown is an error.
 */
export function serviceJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  serviceType: string;
  lowPriceQar: number;
  highPriceQar: number;
  prices: PresetPrice[];
  locale: "en" | "ar";
  termsUrl: string;
}) {
  const mappedOffers = opts.prices.map((p) => ({
    "@type": "Offer" as const,
    name: presetLabel(p, opts.locale),
    price: p.priceQar,
    priceCurrency: "QAR",
    availability: "https://schema.org/InStock",
    url: `${opts.url}#prices`,
    seller: { "@id": IDS.business },
    areaServed: QATAR,
  }));
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${opts.url}#service`,
    name: opts.name,
    description: opts.description,
    serviceType: opts.serviceType,
    url: opts.url,
    image: [defaultSocialImage(opts.locale).url],
    brand: [...new Set(BOOKABLE_FILMS.map((f) => (f.brand === "VORQN" ? "VORQN LABS" : f.brand)))].map((name) => ({ "@type": "Brand", name })),
    provider: { "@id": IDS.business },
    areaServed: QATAR_SERVICE_AREA,
    audience: { "@type": "Audience", audienceType: "Car owners in Qatar" },
    termsOfService: opts.termsUrl,
    // Booking is a WhatsApp conversation: say so in machine-readable form.
    availableChannel: [
      {
        "@type": "ServiceChannel",
        name: opts.locale === "ar" ? "الحجز عبر واتساب" : "Book on WhatsApp",
        serviceUrl: `https://wa.me/${SITE.whatsapp}`,
        availableLanguage: ["en", "ar"],
        servicePhone: {
          "@type": "ContactPoint",
          telephone: SITE.phoneE164,
          contactType: "reservations",
          areaServed: "QA",
          availableLanguage: ["en", "ar"],
        },
      },
    ],
    hoursAvailable: OPENING_HOURS,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "QAR",
      lowPrice: opts.lowPriceQar,
      highPrice: opts.highPriceQar,
      offerCount: opts.prices.length,
      availability: "https://schema.org/InStock",
      offers: mappedOffers,
    },
    hasOfferCatalog: {
      "@type": "OfferCatalog",
      name: opts.name,
      itemListElement: mappedOffers,
    },
  };
}

/** Fitted in Sharjah for customers from anywhere in the UAE. The provider is ABK, which has no storefront there. */
export function uaePpfServiceJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  imageUrl: string;
  locale: "en" | "ar";
  /** AED figures: uaePriceList(), the rows of the price table on the page. */
  prices: PresetPrice[];
}) {
  const amounts = opts.prices.map((p) => p.priceQar);
  return {
    "@context": "https://schema.org",
    "@type": "Service",
    "@id": `${opts.url}#service`,
    name: opts.name,
    description: opts.description,
    serviceType: "Paint protection film installation",
    url: opts.url,
    image: [opts.imageUrl],
    brand: { "@type": "Brand", name: "VTEK" },
    provider: { "@id": IDS.organization },
    areaServed: { "@type": "Country", name: "United Arab Emirates" },
    availableChannel: {
      "@type": "ServiceChannel",
      serviceUrl: `${opts.url}#quote`,
      availableLanguage: ["en", "ar"],
      serviceLocation: {
        "@type": "Place",
        address: { "@type": "PostalAddress", addressLocality: UAE_PPF_CITY[opts.locale], addressCountry: "AE" },
      },
    },
    ...(amounts.length > 0 && {
      offers: {
        "@type": "AggregateOffer",
        priceCurrency: "AED",
        lowPrice: Math.min(...amounts),
        highPrice: Math.max(...amounts),
        offerCount: amounts.length,
        offers: opts.prices.map((p) => ({
          "@type": "Offer",
          name: presetLabel(p, opts.locale),
          price: p.priceQar,
          priceCurrency: "AED",
          url: `${opts.url}#prices`,
          seller: { "@id": IDS.organization },
        })),
      },
    }),
  };
}

/**
 * WebPage node for the installation page. It ties the page to the Service it
 * describes and carries the freshness dates AI answer engines weigh:
 * `dateModified` is the newest of the price and evidence dates, `lastReviewed`
 * the day the VTEK and Google sources were last read (src/data/ppfEvidence.ts).
 */
export function webPageJsonLd(opts: {
  name: string;
  description: string;
  url: string;
  locale: "en" | "ar";
  dateModified: string;
  lastReviewed?: string;
  region?: "AE" | "QA";
  imageUrl?: string;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "@id": `${opts.url}#webpage`,
    url: opts.url,
    name: opts.name,
    description: opts.description,
    inLanguage: `${opts.locale}-${opts.region ?? "QA"}`,
    isPartOf: { "@id": IDS.website },
    about: { "@id": `${opts.url}#service` },
    mainEntity: { "@id": `${opts.url}#service` },
    primaryImageOfPage: {
      "@type": "ImageObject",
      url: opts.imageUrl ?? defaultSocialImage(opts.locale).url,
    },
    dateModified: opts.dateModified,
    lastReviewed: opts.lastReviewed,
  };
}

/**
 * FAQPage. The Q/A pairs render as expandable items in Google search results
 * (when eligible) and are quoted heavily by AI Overviews / ChatGPT / Perplexity
 * shopping answers. High-leverage for a small Qatar retail site.
 */
export function faqJsonLd(items: Array<{ question: string; answer: string }>) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((it) => ({
      "@type": "Question",
      name: it.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: it.answer,
      },
    })),
  };
}

/**
 * ItemList for category/listing pages — helps Google understand the catalogue
 * structure and improves sitelink eligibility.
 */
export function itemListJsonLd(opts: {
  name: string;
  url: string;
  items: Array<{ name: string; url: string; image?: string }>;
}) {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    "@id": `${opts.url}#itemlist`,
    name: opts.name,
    url: opts.url,
    numberOfItems: opts.items.length,
    itemListElement: opts.items.map((it, i) => ({
      "@type": "ListItem",
      position: i + 1,
      url: it.url,
      name: it.name,
      ...(it.image ? { image: it.image } : {}),
    })),
  };
}
