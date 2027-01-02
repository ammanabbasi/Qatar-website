import {
  BODY_TYPES,
  BOOKABLE_FILMS,
  COVERAGES,
  FILMS,
  PPF_ONLINE_DISCOUNT_PERCENT,
  isBrandOut,
} from "./ppfInstall";
import { QATAR_CARS } from "./qatarCars";
import { UAE_PPF_PATH } from "@/lib/constants";
import { ONLINE_PAYMENTS_ON } from "@/lib/payments/switch";
import {
  DELIVERY,
  DISCOUNT_ENTRY,
  DISCOUNT_TOP,
  formatNumber,
  formatQar,
} from "@/lib/pricing";
import type { CategoryKey } from "./products";

/**
 * Blog article data — SEO-targeted content hub.
 * Each article targets a high-value keyword cluster that ABK isn't ranking for.
 * Articles render as full pages with their own meta, JSON-LD (Article schema),
 * and internal links back to products/services.
 */

/** A crawlable comparison table rendered under a section's paragraph. */
export type ArticleTable = {
  caption: { en: string; ar: string };
  head: Array<{ en: string; ar: string }>;
  /** One row per item; each cell is localised text. */
  rows: Array<Array<{ en: string; ar: string }>>;
  /** Where the figures come from, e.g. "Official brand pages, checked 20 Oct 2026". */
  source?: { en: string; ar: string };
};

export type Article = {
  slug: string;
  title: { en: string; ar: string };
  /**
   * `<title>` / og:title when the on-page H1 is too long for a SERP. Google
   * shows ~60 characters, so the keyword-bearing part must fit in that.
   */
  seoTitle?: { en: string; ar: string };
  description: { en: string; ar: string };
  date: string; // ISO date
  readingTime: number; // minutes
  category: string;
  /**
   * Catalogue categories the guide is genuinely useful for. Drives the
   * "Guides" strip on category, brand and product pages (see `relatedGuides`),
   * which is how each guide earns internal links beyond the blog index.
   */
  topics: CategoryKey[];
  keywords: { en: string[]; ar: string[] };
  sections: Array<{
    heading: { en: string; ar: string };
    body: { en: string; ar: string };
    link?: { href: string; label: { en: string; ar: string } };
    table?: ArticleTable;
  }>;
  /** Product slugs to cross-link at the bottom */
  relatedProducts: string[];
  /** Films this guide helps with but doesn't cross-link, as they are not on sale yet: their pages still show it. */
  alsoOn?: string[];
  /** Last meaningful edit — feeds dateModified and the sitemap lastmod. */
  updated?: string;
  /** Call to action rendered after the body (e.g. the installed-PPF page). */
  cta?: {
    href: string;
    title: { en: string; ar: string };
    body: { en: string; ar: string };
    action: { en: string; ar: string };
  };
  /** Contextual mid-article conversion module rendered after section 2. */
  inlineCta?: {
    badge: { en: string; ar: string };
    title: { en: string; ar: string };
    body: { en: string; ar: string };
    primaryHref: string;
    primaryLabel: { en: string; ar: string };
    primaryExternal?: boolean;
    secondaryHref?: string;
    secondaryLabel?: { en: string; ar: string };
  };
  /** Structured FAQ pairs rendered visibly at the bottom and emitted as FAQPage JSON-LD. */
  faqs: Array<{
    q: { en: string; ar: string };
    a: { en: string; ar: string };
  }>;
  /** Where the guide's facts come from: rendered as links and emitted as schema.org `citation`. */
  sources?: Array<{
    label: { en: string; ar: string };
    url: string;
  }>;
};

// Product and installed PPF prices in these texts are {{tokens}}, filled from
// the live catalogue when a page is rendered (src/lib/catalogue/text.ts).
const armor = FILMS.find((f) => f.key === "armor")!;
const armorX = FILMS.find((f) => f.key === "armor-x")!;
const pro = FILMS.find((f) => f.key === "pro")!;
const proPlus = FILMS.find((f) => f.key === "pro-plus")!;
const matte = FILMS.find((f) => f.key === "matte")!;
const prism = FILMS.find((f) => f.key === "prism")!;
// Cars for the "price by car" table in the PPF cost guide. Size class comes from
// the quote builder's data and each price from the live price list.
const PPF_PRICE_COVERAGES = ["front-end", "full-front", "full-body"] as const;
const PPF_PRICE_CARS = [
  "toyota-land-cruiser",
  "nissan-patrol",
  "toyota-prado",
  "lr-defender",
  "gmc-yukon",
  "lexus-lx",
  "jetour-t2",
  "toyota-rav4",
  "porsche-cayenne",
  "bmw-x5",
  "porsche-911",
  "chevy-corvette",
  "toyota-camry",
  "honda-accord",
].map((id) => {
  const car = QATAR_CARS.find((c) => c.id === id);
  if (!car) throw new Error(`PPF price table: unknown car "${id}"`);
  return car;
});
// Filled in when the page is shown (src/lib/catalogue/text.ts).
const PRICES_AS_OF = "{{ppfdate:month}}";

// Tables and boxes that only make sense while VTEK PPF can be booked in Qatar are
// left out while it is out of stock (OUT_OF_STOCK_BRANDS); sentences use {{in:VTEK}}.
const VTEK_OUT = isBrandOut("VTEK");

// Film warranty range of what ABK installs today (the films the quote builder
// offers). ULTIMATE (15 years) is a special roll order and is not installed from
// the builder, so a "5–15 years" line about an ABK installation overstates the term.
const installedYears = BOOKABLE_FILMS.map((f) => f.warrantyYears);
const INSTALLED_FILM_YEARS = { min: Math.min(...installedYears), max: Math.max(...installedYears) };

/** Same terms as the installation terms (Terms.section4Body in messages/*.json). */
const PPF_PAYMENT_TERMS = ONLINE_PAYMENTS_ON ? {
  en: `For a fixed-price package you can pay online when you book (through SADAD) and get ${PPF_ONLINE_DISCOUNT_PERCENT}% off, or pay the full price at handover by bank transfer, Fawran or cash, with a full refund if you cancel at least 48 hours before the confirmed slot.`,
  ar: `في الباقات ذات السعر الثابت يمكنك الدفع عبر الإنترنت عند الحجز (عبر SADAD) مع خصم ${PPF_ONLINE_DISCOUNT_PERCENT}%، أو دفع السعر كاملاً عند التسليم بتحويل بنكي أو فوران أو نقداً، مع استرداد كامل عند الإلغاء قبل 48 ساعة على الأقل من الموعد المؤكد.`,
} : {
  en: "You pay the full price at handover by bank transfer, Fawran or cash, and cancelling is free up to 48 hours before the confirmed slot.",
  ar: "تدفع السعر كاملاً عند التسليم بتحويل بنكي أو فوران أو نقداً، والإلغاء مجاني حتى 48 ساعة قبل الموعد المؤكد.",
};

/** Shared by every article that talks about having PPF fitted. */
const PPF_INSTALL_CTA: NonNullable<Article["cta"]> = {
  href: "/b2c/ppf-installation",
  title: {
    en: "Want PPF fitted? See the installed prices.",
    ar: "تريد تركيب PPF؟ اطّلع على أسعار التركيب.",
  },
  body: {
    en: `VORQN ARMOR film, fitted at an approved centre in Doha with a 12-month ABK fitting guarantee: from {{ppf:armor.front-end}} for a partial front kit and {{ppf:armor.full-body}} for a full body.{{in:VTEK}} VTEK films are available too.{{/in}}{{out:VTEK}} VTEK films are temporarily out of stock in Qatar.{{/out}}`,
    ar: `فيلم VORQN ARMOR يُركَّب في مركز معتمد في الدوحة مع ضمان تركيب من ABK لمدة 12 شهراً: من {{ppf:armor.front-end}} للواجهة الجزئية و{{ppf:armor.full-body}} للهيكل بالكامل.{{in:VTEK}} وتتوفر أفلام VTEK أيضاً.{{/in}}{{out:VTEK}} أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}}`,
  },
  action: { en: "Build your quote", ar: "احسب السعر" },
};

export const ARTICLES: Article[] = [
  {
    slug: "ppf-cost-qatar",
    title: {
      en: "How Much Does PPF Cost in Qatar? (2027 Price Guide)",
      ar: "كم تكلفة فيلم حماية الطلاء PPF في قطر؟ (دليل الأسعار 2027)",
    },
    // Arabic searches ask for "سعر" (price); this page had 137 impressions and
    // no click in the three months to 25 Dec 2026. English stays as it was.
    seoTitle: {
      en: "How Much Does PPF Cost in Qatar? (2027 Price Guide)",
      ar: "سعر حماية PPF للسيارات في قطر 2027: الأمامية والهيكل الكامل",
    },
    description: {
      en: `PPF prices in Qatar (2027): VORQN ARMOR from {{ppf:armor.front-end}} (partial front), {{ppf:armor.full-front}} (full front) & {{ppf:armor.full-body}} (full body){{in:VTEK}}, plus VTEK prices{{/in}}.`,
      ar: `أسعار فيلم حماية الطلاء في قطر 2027: تركيب VORQN ARMOR من {{ppf:armor.front-end}} للواجهة الجزئية و{{ppf:armor.full-front}} للكاملة و{{ppf:armor.full-body}} للهيكل كاملاً{{in:VTEK}}، مع أسعار VTEK{{/in}}.`,
    },
    date: "2026-10-02",
    updated: "2027-01-02",
    readingTime: 5,
    category: "buying-guide",
    topics: ["film"],
    keywords: {
      en: ["PPF price Qatar", "PPF cost Doha", "paint protection film price Qatar", "full body PPF price Qatar", "VTEK PPF price", "PPF installation Doha"],
      ar: ["سعر PPF قطر", "تكلفة فيلم حماية الطلاء الدوحة", "سعر حماية الطلاء للسيارات قطر", "سعر تركيب PPF الدوحة"],
    },
    sections: [
      {
        heading: {
          en: "PPF Prices in Qatar at a Glance",
          ar: "أسعار PPF في قطر باختصار",
        },
        body: {
          en: `These are ABK's fixed installed prices, as of ${PRICES_AS_OF}. The film we recommend is VORQN ARMOR (${armor.warrantyYears}-year film warranty). Partial front kit: {{ppf:armor.front-end.sedan}} for a sedan or coupe, {{ppf:armor.front-end.suv}} for an SUV and {{ppf:armor.front-end.large-suv}} for a large SUV, pickup or sports car. Full front: {{ppf:armor.full-front.sedan}}, {{ppf:armor.full-front.suv}} and {{ppf:armor.full-front.large-suv}}. Full body: {{ppf:armor.full-body.sedan}}, {{ppf:armor.full-body.suv}} and {{ppf:armor.full-body.large-suv}}. {{in:VTEK}}The same full body in VTEK Weather Armor PRO (${pro.warrantyYears}-year warranty) costs {{ppf:pro.full-body.sedan}}, {{ppf:pro.full-body.suv}} and {{ppf:pro.full-body.large-suv}}. VORQN ARMOR X, PRO PLUS and MATTE are in the table, and PRISM colour film is priced per car.{{/in}}{{out:VTEK}}VORQN ARMOR X is in the table too. VTEK films are temporarily out of stock in Qatar.{{/out}} Every price includes the film, fitting at an approved centre in Doha, registration with the film's brand and a 12-month ABK workmanship cover.`,
          ar: `هذه أسعار التركيب الثابتة لدى ABK، حتى ${PRICES_AS_OF}. الفيلم الذي ننصح به هو VORQN ARMOR (ضمان للفيلم مدته ${armor.warrantyYears} سنوات). الواجهة الجزئية: {{ppf:armor.front-end.sedan}} للسيدان أو الكوبيه، و{{ppf:armor.front-end.suv}} لسيارات SUV، و{{ppf:armor.front-end.large-suv}} لسيارات SUV الكبيرة أو البيك أب أو السيارات الرياضية. الواجهة الكاملة: {{ppf:armor.full-front.sedan}} و{{ppf:armor.full-front.suv}} و{{ppf:armor.full-front.large-suv}}. الهيكل بالكامل: {{ppf:armor.full-body.sedan}} و{{ppf:armor.full-body.suv}} و{{ppf:armor.full-body.large-suv}}. {{in:VTEK}}ويبلغ سعر الهيكل بالكامل بفيلم VTEK Weather Armor PRO (ضمان ${pro.warrantyYears} سنوات) {{ppf:pro.full-body.sedan}} و{{ppf:pro.full-body.suv}} و{{ppf:pro.full-body.large-suv}}. وأسعار VORQN ARMOR X وPRO PLUS وMATTE في الجدول، ويُسعَّر فيلم PRISM الملوّن لكل سيارة.{{/in}}{{out:VTEK}}وأسعار VORQN ARMOR X في الجدول أيضاً. أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}} يشمل كل سعر الفيلم والتركيب في مركز معتمد في الدوحة وتسجيل العمل لدى علامة الفيلم وضمان تركيب من ABK لمدة 12 شهراً.`,
        },
        link: {
          href: UAE_PPF_PATH,
          label: {
            en: "Fitting in the UAE? See the separate prices in AED for installation in Sharjah.",
            ar: "هل تريد التركيب في الإمارات؟ اطّلع على الأسعار الخاصة بالتركيب في الشارقة بالدرهم.",
          },
        },
        table: {
          caption: {
            en: "Installed VORQN{{in:VTEK}} and VTEK{{/in}} PPF prices in Doha, Qatar (QAR).",
            ar: "أسعار تركيب أفلام الحماية VORQN{{in:VTEK}} وVTEK{{/in}} في الدوحة، قطر (بالريال القطري).",
          },
          head: [
            { en: "Coverage", ar: "التغطية" },
            { en: "Film & Warranty", ar: "الفيلم والضمان" },
            ...BODY_TYPES.map((b) => b.name),
          ],
          rows: (["front-end", "full-front", "full-body"] as const).flatMap((cov) => {
            const covName = COVERAGES.find((c) => c.key === cov)!.name;
            return [
              ...[armor, armorX].map((f) => [
                covName,
                { en: `VORQN ${f.name.en} (${f.warrantyYears}-yr gloss)`, ar: `VORQN ${f.name.ar} (لامع · ${f.warrantyYears} سنوات)` },
                ...BODY_TYPES.map((b) => ({ en: `{{ppf:${f.key}.${cov}.${b.key}}}`, ar: `{{ppf:${f.key}.${cov}.${b.key}}}` })),
              ]),
              ...(VTEK_OUT ? [] : [[
                covName,
                { en: `VTEK PRO (${pro.warrantyYears}-yr gloss)`, ar: `VTEK PRO (لامع · ${pro.warrantyYears} سنوات)` },
                ...BODY_TYPES.map((b) => ({ en: `{{ppf:pro.${cov}.${b.key}}}`, ar: `{{ppf:pro.${cov}.${b.key}}}` })),
              ],
              [
                covName,
                { en: `VTEK PRO PLUS (${proPlus.warrantyYears}-yr) / MATTE (${matte.warrantyYears}-yr)`, ar: `VTEK PRO PLUS (${proPlus.warrantyYears} ${proPlus.warrantyYears <= 10 ? "سنوات" : "سنة"}) / MATTE (${matte.warrantyYears} سنوات)` },
                ...BODY_TYPES.map((b) => ({
                  en: `{{ppf:pro-plus.${cov}.${b.key}}}`,
                  ar: `{{ppf:pro-plus.${cov}.${b.key}}}`,
                })),
              ]]),
            ];
          }),
          source: {
            en: `Source: ABK fixed installed price schedule, updated ${PRICES_AS_OF}.{{in:VTEK}} PRISM colour-change PPF (${matte.warrantyYears}-yr warranty) is quoted per vehicle.{{/in}}`,
            ar: `المصدر: جدول أسعار التركيب الثابتة لدى ABK، آخر تحديث ${PRICES_AS_OF}.{{in:VTEK}} يُسعَّر فيلم PRISM الملوّن (ضمان ${matte.warrantyYears} سنوات) حسب السيارة.{{/in}}`,
          },
        },
      },
      {
        heading: {
          en: "PPF Price by Car: Land Cruiser, Patrol, Jetour T2 and More",
          ar: "سعر PPF حسب السيارة: لاند كروزر وباترول وجيتور T2 وغيرها",
        },
        body: {
          en: `Full-body VORQN ARMOR costs {{ppf:armor.full-body.large-suv}} installed on a Land Cruiser or Patrol, {{ppf:armor.full-body.suv}} on a Jetour T2 and {{ppf:armor.full-body.sedan}} on a Camry. ABK prices by class, not by badge, so cars in the same class cost the same. Sports cars such as the Porsche 911 and Chevrolet Corvette take the large-SUV price, because fitting film to them takes as much labour. If your car is not in the table, the quote builder finds its class from the make and model.`,
          ar: `يبلغ سعر تركيب فيلم VORQN ARMOR للهيكل بالكامل {{ppf:armor.full-body.large-suv}} للاند كروزر أو باترول، و{{ppf:armor.full-body.suv}} لجيتور T2، و{{ppf:armor.full-body.sedan}} لكامري. تسعّر ABK حسب الفئة لا حسب العلامة، لذا يتساوى سعر السيارات من الفئة نفسها. وتُحسب السيارات الرياضية مثل بورش 911 وشيفروليه كورفيت بسعر SUV الكبيرة لأن تركيب الفيلم عليها يتطلب جهداً مماثلاً. وإن لم تجد سيارتك في الجدول، تحدد أداة التسعير فئتها من الشركة والموديل.`,
        },
        link: {
          href: "/b2c/ppf-installation#quote",
          label: { en: "Find your car's price", ar: "اعرف سعر سيارتك" },
        },
        table: {
          caption: {
            en: "Installed VORQN ARMOR prices by car in Doha (QAR, film and fitting included).",
            ar: "أسعار تركيب VORQN ARMOR حسب السيارة في الدوحة (بالريال القطري، شاملة الفيلم والتركيب).",
          },
          head: [
            { en: "Car", ar: "السيارة" },
            { en: "Price class", ar: "فئة السعر" },
            ...PPF_PRICE_COVERAGES.map((cov) => COVERAGES.find((c) => c.key === cov)!.name),
          ],
          rows: PPF_PRICE_CARS.map((car) => [
            { en: `${car.make.en} ${car.model.en}`, ar: `${car.make.ar} ${car.model.ar}` },
            BODY_TYPES.find((b) => b.key === car.body)!.name,
            ...PPF_PRICE_COVERAGES.map((cov) => ({ en: `{{ppf:armor.${cov}.${car.body}}}`, ar: `{{ppf:armor.${cov}.${car.body}}}` })),
          ]),
          source: {
            en: `Source: ABK fixed installed price schedule, updated ${PRICES_AS_OF}. For cars with factory paint; removing old film or correcting paint is quoted separately.`,
            ar: `المصدر: جدول أسعار التركيب الثابتة لدى ABK، آخر تحديث ${PRICES_AS_OF}. للسيارات بطلاء المصنع؛ وتُسعَّر إزالة الفيلم القديم أو تصحيح الطلاء على حدة.`,
          },
        },
      },
      {
        heading: {
          en: "What Drives the Price of PPF",
          ar: "ما الذي يحدد سعر PPF",
        },
        body: {
          en: "Four things set the price of a PPF job. Coverage matters most: a partial front kit protects the bumper and the leading edges, a full front adds the whole bonnet and fenders, and a full body wraps every painted panel. Vehicle size comes next — a Land Cruiser or Patrol simply needs more film and more hours than a Camry. Then the film grade: thicker, glossier films with longer warranties cost more per metre. Finally the car's condition: old film or a wrap has to be removed first, and paint with heavy swirls or etching should be corrected before film goes on, because PPF seals in whatever is underneath it.",
          ar: "أربعة عوامل تحدد سعر أي عملية تركيب PPF. التغطية هي الأهم: الواجهة الجزئية تحمي الصدام والحواف الأمامية، والواجهة الكاملة تضيف الكبوت والرفارف بالكامل، والهيكل بالكامل يغطي كل لوح مطلي. ثم حجم السيارة — فلاندكروزر أو باترول تحتاج ببساطة فيلماً أكثر وساعات عمل أطول من كامري. ثم فئة الفيلم: الأفلام الأسمك والأكثر لمعاناً بضمان أطول أغلى للمتر. وأخيراً حالة السيارة: يجب إزالة الفيلم أو التغليف القديم أولاً، والطلاء الذي فيه دوائر أو حفر واضحة يُفضَّل تصحيحه قبل التركيب، لأن PPF يثبّت ما تحته كما هو.",
        },
      },
      {
        heading: {
          en: "Partial Front, Full Front or Full Body?",
          ar: "واجهة جزئية أم واجهة كاملة أم هيكل كامل؟",
        },
        body: {
          en: `These prices are for VORQN ARMOR. A partial front kit (from {{ppf:armor.front-end}}) is the entry point: it takes the first hit from stones on the bumper, mirrors and headlights. A full front (from {{ppf:armor.full-front}}) suits highway commuters because it covers the whole bonnet with no visible film line. A full body (from {{ppf:armor.full-body}}) adds the doors, sides, roof and rear against sand abrasion, parking scuffs and wash swirls — the choice for a new or high-value car you plan to keep. If you only want certain panels, they can be priced individually from {{ppfpanels:armor}}.`,
          ar: `هذه الأسعار لفيلم VORQN ARMOR. الواجهة الجزئية (من {{ppf:armor.front-end}}) هي نقطة البداية: تتلقى الضربة الأولى من الحصى على الصدام والمرايا والمصابيح. والواجهة الكاملة (من {{ppf:armor.full-front}}) تناسب من يقود كثيراً على الطرق السريعة لأنها تغطي الكبوت كاملاً دون خط ظاهر للفيلم. أما الهيكل بالكامل (من {{ppf:armor.full-body}}) فيضيف الأبواب والجوانب والسقف والخلفية لحمايتها من احتكاك الرمل وخدوش المواقف ودوائر الغسيل — وهو خيار السيارة الجديدة أو عالية القيمة التي تنوي الاحتفاظ بها. وإن أردت قطعاً محددة فقط، يمكن تسعيرها منفردة بدءاً من {{ppfpanels:armor}}.`,
        },
      },
      {
        heading: {
          en: "How to Compare PPF Quotes in Doha",
          ar: "كيف تقارن عروض أسعار PPF في الدوحة",
        },
        body: {
          en: "Two quotes are only comparable when they describe the same job. Ask every installer five things: which brand and which film line they will use (and to see the roll label); whether they are authorised by that brand, since film warranties usually depend on it; whether the warranty is registered to your car; how long they guarantee their own workmanship and what that covers; and exactly which panels and edges are included. A price that does not name the film, or a warranty that exists only verbally, is a warning sign — cheap unbranded film is what yellows, cracks and lifts in Qatar's summer.",
          ar: "لا يمكن مقارنة عرضين إلا إذا وصفا العمل نفسه. اسأل أي مُركّب خمسة أسئلة: ما العلامة التجارية وما خط الفيلم الذي سيستخدمه (واطلب رؤية ملصق الرول)؛ وهل هو معتمد من تلك العلامة، إذ يعتمد ضمان الفيلم عادةً على ذلك؛ وهل يُسجَّل الضمان باسم سيارتك؛ وكم مدة ضمانه لجودة التركيب وماذا يغطي؛ وما القطع والحواف المشمولة بالضبط. السعر الذي لا يذكر اسم الفيلم، أو الضمان الشفهي فقط، علامة تحذير — فالأفلام الرخيصة مجهولة المصدر هي التي تصفرّ وتتشقق وتنفصل في صيف قطر.",
        },
      },
      {
        heading: {
          en: "Why ABK Publishes Fixed Prices",
          ar: "لماذا تعلن ABK أسعاراً ثابتة",
        },
        body: {
          en: "ABK is an appointed VORQN distributor and the authorised VTEK distributor in Qatar, so the film on your car comes straight from our stock rather than through a reseller, and the installed price is set before you book: for a preset package on a car with factory paint, the price in the quote builder is the price you pay. Every job is fitted by an installer approved for the film, photographed at drop-off, inspected by ABK before handover and covered twice — by the film warranty and by ABK's own 12-month workmanship cover. You deal with one contact from quote to handover.",
          ar: "ABK موزّع معتمد لأفلام VORQN والموزع المعتمد لأفلام VTEK في قطر، لذا يأتي الفيلم على سيارتك من مخزوننا مباشرة لا عبر وسيط، ويُحدَّد سعر التركيب قبل الحجز: للباقات الجاهزة على سيارة بطلاء المصنع، السعر في أداة التسعير هو السعر الذي تدفعه. يُركَّب كل فيلم لدى مُركّب معتمد من علامته، وتُصوَّر السيارة عند الاستلام، وتفحصها ABK قبل التسليم، وتحظى بضمانين — ضمان الفيلم وضمان ABK للتركيب لمدة 12 شهراً. وتتعامل مع جهة تواصل واحدة من عرض السعر حتى التسليم.",
        },
      },
      {
        heading: {
          en: "Get the Exact Price for Your Car",
          ar: "احصل على السعر الدقيق لسيارتك",
        },
        body: {
          en: `Use the quote builder on the PPF installation page: choose your car, the coverage and the film and the installed price appears instantly. Send it to us on WhatsApp (+974 3083 8355) and we confirm the slot. ${PPF_PAYMENT_TERMS.en}`,
          ar: `استخدم أداة التسعير في صفحة تركيب أفلام الحماية: اختر سيارتك والتغطية والفيلم ليظهر سعر التركيب فوراً. أرسله إلينا عبر واتساب (+974 3083 8355) ونؤكد لك الموعد. ${PPF_PAYMENT_TERMS.ar}`,
        },
      },
    ],
    relatedProducts: [
      "vorqn-armor-ppf",
      "vorqn-armor-x-ppf",
      "vtek-ppf-weather-armor-pro",
      "vtek-ppf-weather-armor-pro-plus",
      "vtek-ppf-weather-armor-matte",
      "vtek-ppf-weather-armor-prism",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Instant Online Calculator", ar: "حاسبة الأسعار الفورية" },
      title: {
        en: "Calculate Your Exact Installed PPF Price in 30 Seconds",
        ar: "احسب سعر تركيب فيلم الحماية لسيارتك خلال 30 ثانية",
      },
      body: {
        en: `Select your vehicle body type (Sedan, SUV, or Large 4x4 / Sports car), coverage tier, and film (VORQN{{out:VTEK}} ARMOR or ARMOR X{{/out}}{{in:VTEK}} or VTEK{{/in}}) to see your fixed installed price in Doha with an ${INSTALLED_FILM_YEARS.min}–${INSTALLED_FILM_YEARS.max} year film warranty.`,
        ar: `اختر حجم سيارتك (سيدان، SUV، أو دفع رباعي كبير / سيارة رياضية) ومستوى التغطية والفيلم (VORQN{{out:VTEK}} ARMOR أو ARMOR X{{/out}}{{in:VTEK}} أو VTEK{{/in}}) لمعرفة سعر التركيب الثابت في الدوحة مع ضمان للفيلم من ${INSTALLED_FILM_YEARS.min} إلى ${INSTALLED_FILM_YEARS.max} ${INSTALLED_FILM_YEARS.max <= 10 ? "سنوات" : "سنة"}.`,
      },
      primaryHref: "/b2c/ppf-installation",
      primaryLabel: { en: "Open PPF Price Calculator", ar: "افتح حاسبة أسعار PPF" },
      secondaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20would%20like%20a%20PPF%20quote%20for%20my%20car.",
      secondaryLabel: { en: "Ask on WhatsApp (+974 3083 8355)", ar: "استفسر عبر واتساب" },
    },
    faqs: [
      {
        q: {
          en: "How much does full body PPF cost in Qatar in 2027?",
          ar: "كم سعر تركيب PPF للهيكل الكامل في قطر لعام 2027؟",
        },
        a: {
          en: `At ABK Trading & Service in Doha, installed full-body VORQN ARMOR PPF (${armor.warrantyYears}-year film warranty) costs {{ppf:armor.full-body.sedan}} for a sedan/coupe, {{ppf:armor.full-body.suv}} for a medium SUV, and {{ppf:armor.full-body.large-suv}} for a large SUV, pickup or sports car. Partial front packages start from {{ppf:armor.front-end}} and full-front packages start from {{ppf:armor.full-front}}.{{in:VTEK}} VTEK Weather Armor PRO (${pro.warrantyYears}-year warranty) costs {{ppf:pro.full-body.sedan}} for a full-body sedan.{{/in}}{{out:VTEK}} VTEK films are temporarily out of stock in Qatar.{{/out}}`,
          ar: `في شركة ABK للتجارة والخدمات بالدوحة، يبلغ سعر تركيب فيلم VORQN ARMOR للهيكل الكامل (ضمان للفيلم مدته ${armor.warrantyYears} سنوات) {{ppf:armor.full-body.sedan}} للسيدان والكوبيه، و{{ppf:armor.full-body.suv}} لسيارات SUV المتوسطة، و{{ppf:armor.full-body.large-suv}} لسيارات الدفع الرباعي الكبيرة والبيك أب والسيارات الرياضية. وتبدأ باقات الواجهة الجزئية من {{ppf:armor.front-end}} والواجهة الكاملة من {{ppf:armor.full-front}}.{{in:VTEK}} أما فيلم VTEK Weather Armor PRO (ضمان ${pro.warrantyYears} سنوات) فسعره {{ppf:pro.full-body.sedan}} للهيكل الكامل لسيارة السيدان.{{/in}}{{out:VTEK}} أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}}`,
        },
      },
      {
        q: {
          en: "What is included in ABK's installed PPF price?",
          ar: "ماذا يشمل سعر تركيب PPF لدى ABK؟",
        },
        a: {
          en: `Every published price includes genuine VORQN{{in:VTEK}} or VTEK{{/in}} film from ABK's own stock, installation by an approved installer in Doha, a film warranty (${armor.warrantyYears} years for VORQN ARMOR and ${armorX.warrantyYears} for ARMOR X{{in:VTEK}}; ${pro.warrantyYears} years for VTEK PRO, ${proPlus.warrantyYears} for PRO PLUS and ${matte.warrantyYears} for MATTE and PRISM{{/in}}) with the job registered with the film's brand, and ABK's 12-month fitting guarantee against edge lifting or bubbling.`,
          ar: `يشمل كل سعر معلن فيلم VORQN{{in:VTEK}} أو VTEK{{/in}} الأصلي من مخزون ABK، والتركيب لدى مُركّب معتمد في الدوحة، وضمان الفيلم (${armor.warrantyYears} سنوات لفيلم VORQN ARMOR و${armorX.warrantyYears} سنوات لفيلم ARMOR X{{in:VTEK}}، و${pro.warrantyYears} سنوات لفيلم VTEK PRO و${proPlus.warrantyYears} سنة لفيلم PRO PLUS و${matte.warrantyYears} سنوات لفيلمي MATTE وPRISM{{/in}}) مع تسجيل العمل لدى علامة الفيلم، بالإضافة إلى ضمان ABK لجودة التركيب لمدة 12 شهراً.`,
        },
      },
      {
        q: {
          en: "Can I buy VTEK PPF master rolls directly without installation?",
          ar: "هل يمكنني شراء رولات VTEK PPF مباشرة بدون تركيب؟",
        },
        a: {
          en: "{{out:VTEK}}Not at the moment: VTEK Weather Armor PPF is temporarily out of stock in Qatar. VORQN ARMOR and ARMOR\u00A0X rolls are in stock; ask for a roll price on WhatsApp (+974 3083 8355).{{/out}}{{in:VTEK}}Yes. ABK Trading & Service is the authorized Qatar distributor for VTEK and supplies master rolls of VTEK Weather Armor PPF (PRO, PRO PLUS, MATTE, PRISM, and special-order ULTIMATE) to detailing studios, body shops, and trade buyers from our Mesaimeer showroom via WhatsApp (+974 3083 8355).{{/in}}",
          ar: "{{out:VTEK}}ليس حالياً: أفلام حماية الطلاء VTEK Weather Armor غير متوفرة مؤقتاً في قطر. وتتوفر رولات VORQN ARMOR وARMOR\u00A0X من مخزوننا، فاسأل عن سعر الرول عبر واتساب (+974 3083 8355).{{/out}}{{in:VTEK}}نعم، شركة ABK للتجارة والخدمات هي الموزع المعتمد لأفلام VTEK في قطر وتوفر الرولات الكاملة من أفلام VTEK Weather Armor لمراكز التلميع والورش والمشترين مباشرة من معرضنا في مسيمير عبر واتساب (+974 3083 8355).{{/in}}",
        },
      },
    ],
    sources: [
      {
        label: { en: "VORQN LABS: warranty terms", ar: "VORQN LABS: شروط الضمان" },
        url: "https://vorqnlabs.com/en/warranty",
      },
      {
        label: { en: "VTEK: warranty terms by film", ar: "VTEK: شروط الضمان حسب الفيلم" },
        url: "https://www.vtekfilms.com/warranty",
      },
      {
        label: { en: "VTEK: regional contacts (lists ABK's Doha showroom)", ar: "VTEK: جهات التواصل الإقليمية (تدرج معرض ABK بالدوحة)" },
        url: "https://www.vtekfilms.com/contact-us",
      },
      {
        label: { en: "VTEK NFC e-Warranty verification portal", ar: "بوابة التحقق من الضمان الإلكتروني VTEK NFC" },
        url: "https://nfc.vtekfilms.com/verify",
      },
    ],
  },
  {
    slug: "window-tinting-rules-qatar-guide",
    title: {
      en: "Window Tinting in Qatar: Rules, Metrash Permits & Choosing the Right Film (2026 Guide)",
      ar: "تظليل السيارات (المخفي) في قطر: القانون وتصريح مطراش واختيار الفيلم المناسب (دليل 2026)",
    },
    seoTitle: {
      en: "Car Window Tinting Rules in Qatar (2026): New Law & Permits",
      ar: "قانون تظليل السيارات (المخفي) في قطر 2026: التصريح والغرامة",
    },
    description: {
      en: "Car tint in Qatar needs a written permit; without one the settlement is QR 2,000 under the law in force since 19 Dec 2026. Allowed windows, Metrash and fines.",
      ar: "تظليل السيارة (المخفي) في قطر يحتاج تصريحاً كتابياً، ومخالفته 2,000 ريال في قانون المرور الساري منذ 19 ديسمبر 2026. النوافذ المسموحة وتصريح مطراش.",
    },
    date: "2026-06-12",
    updated: "2026-12-22",
    readingTime: 8,
    category: "guide",
    topics: ["film", "interior"],
    keywords: {
      en: [
        "window tinting Qatar",
        "Qatar new traffic law tint",
        "Law 19 of 2026 window tint",
        "car tint law Qatar",
        "tint percentage Qatar",
        "tint allowed in Qatar",
        "car tinting Qatar limits",
        "how to apply car tint in Metrash Qatar",
        "Qatar window tint fine penalty",
        "window tint Doha",
      ],
      ar: [
        "تظليل النوافذ قطر",
        "قانون المرور الجديد قطر التظليل",
        "قانون تظليل السيارات قطر",
        "قانون المخفي في قطر",
        "تصريح المخفي مطراش",
        "نسبة التظليل المسموحة قطر",
        "تصريح تظليل مطراش قطر",
        "غرامة التظليل في قطر",
        "تظليل سيارات الدوحة",
      ],
    },
    sections: [
      {
        heading: {
          en: "Qatar's New Traffic Law and Window Tint (In Force Since 19 December 2026)",
          ar: "قانون المرور الجديد في قطر والتظليل (سارٍ منذ 19 ديسمبر 2026)",
        },
        body: {
          en: "You need a written permit to tint a car in Qatar, and tinting without one now carries a QR 2,000 settlement amount. Law No. 19 of 2026, the new Traffic Law, has applied since 19 December 2026 and replaced the 2007 law. It keeps the core rule: Article 76 says no means may be used to conceal a vehicle's glass without a written permit from the licensing authority, under the Executive Regulation's conditions and once the fee is paid.\n\nThe QR 2,000 figure comes from the law's official settlement schedule. Article 123 lets the licensing authority waive up to half of a settlement amount that is paid within 30 days of the violation being recorded; that is at the authority's discretion, not automatic. If a case goes to court, Article 111 allows up to one year in prison, a fine of up to QR 10,000, or either. Article 99 lets the Director General of Traffic impound the vehicle for up to 90 days.\n\nThe law states no tint percentage. We found no new Executive Regulation as of 22 December 2026, so the 2010 regulation stays in force where it does not conflict with the new law. Permits issued before 19 December 2026 stay valid until they expire. Registered owners also have up to six months from that date, which the Minister of Interior may extend, to bring their vehicles into line with the new law; the text does not say this suspends the tint-permit rule, so get the permit first.\n\nABK Trading & Service in Mesaimeer, Doha prepared this guide from the official legal texts, checked on 22 December 2026. We sell window film rolls and do not install window tint.",
          ar: "يلزمك تصريح كتابي لتظليل سيارتك (تركيب المخفي) في قطر، والتظليل دون تصريح يعرّضك الآن لمبلغ تصالح قدره 2,000 ريال. القانون رقم 19 لسنة 2026، وهو قانون المرور الجديد، سارٍ منذ 19 ديسمبر 2026 وحلّ محل قانون 2007، وأبقى القاعدة الأساسية: تنص المادة 76 على أنه لا يجوز استعمال أي وسيلة لإخفاء زجاج المركبة دون تصريح كتابي من السلطة المرخصة، وفق ضوابط اللائحة التنفيذية وبعد سداد الرسوم.\n\nرقم 2,000 ريال مأخوذ من جدول التصالح الرسمي الملحق بالقانون. وتجيز المادة 123 للسلطة المرخصة الإعفاء مما لا يجاوز نصف مبلغ التصالح إذا سُدّد خلال 30 يوماً من تسجيل المخالفة، وهو أمر تقديري للسلطة وليس تلقائياً. وإذا أُحيلت المخالفة إلى المحكمة، تجيز المادة 111 الحبس مدة لا تجاوز سنة والغرامة التي لا تزيد على 10,000 ريال أو إحداهما. وتجيز المادة 99 للمدير العام لإدارة المرور حجز المركبة حتى 90 يوماً.\n\nلا يذكر القانون أي نسبة للتظليل. ولم نجد حتى 22 ديسمبر 2026 لائحة تنفيذية جديدة، لذا تظل لائحة 2010 سارية بما لا يتعارض مع القانون الجديد. وتبقى التصاريح الصادرة قبل 19 ديسمبر 2026 سارية حتى انتهاء مدتها. كما أن أمام ملاك المركبات المسجلة مدة لا تجاوز ستة أشهر من ذلك التاريخ، يجوز لوزير الداخلية تمديدها، لتوفيق أوضاع مركباتهم مع القانون الجديد؛ ولا يذكر النص أن هذه المهلة توقف شرط تصريح التظليل، فاحصل على التصريح أولاً.\n\nأعدّت ABK للتجارة والخدمات في مسيمير بالدوحة هذا الدليل من النصوص القانونية الرسمية التي راجعتها في 22 ديسمبر 2026. نحن نبيع رولات أفلام التظليل ولا نقدّم خدمة تركيبها.",
        },
        table: {
          caption: {
            en: "Window tint under the repealed 2007 law and Law No. 19 of 2026 (in force since 19 December 2026).",
            ar: "التظليل في قانون 2007 الملغى والقانون رقم 19 لسنة 2026 (الساري منذ 19 ديسمبر 2026).",
          },
          head: [
            { en: "Topic", ar: "الموضوع" },
            { en: "2007 Traffic Law (repealed 19 December 2026)", ar: "قانون المرور لسنة 2007 (أُلغي في 19 ديسمبر 2026)" },
            { en: "Law No. 19 of 2026 (in force since 19 December 2026)", ar: "القانون رقم 19 لسنة 2026 (سارٍ منذ 19 ديسمبر 2026)" },
          ],
          rows: [
            [
              { en: "Permit", ar: "التصريح" },
              { en: "Art. 69: no concealing glass without a written permit", ar: "المادة 69: لا يجوز إخفاء الزجاج دون تصريح كتابي" },
              { en: "Art. 76(2): the same, under the Executive Regulation's conditions and fee", ar: "المادة 76 (فقرة 2): الحكم نفسه، وفق ضوابط اللائحة وسداد الرسوم" },
            ],
            [
              { en: "Settlement amount", ar: "مبلغ التصالح" },
              { en: "Not verified (guides quote QR 500 to 1,000)", ar: "غير مؤكد (تذكر الأدلة 500 إلى 1,000 ريال)" },
              { en: "QR 2,000 (official schedule); up to half may be waived if paid within 30 days (Art. 123, discretionary)", ar: "2,000 ريال (الجدول الرسمي)؛ ويجوز الإعفاء مما لا يجاوز النصف عند السداد خلال 30 يوماً (المادة 123، تقديري)" },
            ],
            [
              { en: "Court penalty", ar: "العقوبة القضائية" },
              { en: "Art. 95: one week to one year in prison, QR 3,000 to 10,000, or either", ar: "المادة 95: الحبس من أسبوع إلى سنة، والغرامة من 3,000 إلى 10,000 ريال، أو إحداهما" },
              { en: "Art. 111: up to one year in prison, up to QR 10,000, or either", ar: "المادة 111: الحبس حتى سنة، والغرامة حتى 10,000 ريال، أو إحداهما" },
            ],
            [
              { en: "Vehicle held", ar: "حجز المركبة" },
              { en: "Art. 88: up to 90 days", ar: "المادة 88: حتى 90 يوماً" },
              { en: "Art. 99: up to 90 days", ar: "المادة 99: حتى 90 يوماً" },
            ],
            [
              { en: "Which windows", ar: "النوافذ المسموحة" },
              { en: "Decision 6/2010, Art. 75 and 76", ar: "القرار 6/2010، المادتان 75 و76" },
              { en: "The same 2010 rules until a new regulation is issued (issuing law, Art. 3)", ar: "قواعد 2010 نفسها حتى صدور لائحة جديدة (قانون الإصدار، المادة 3)" },
            ],
            [
              { en: "Tint percentage", ar: "نسبة التظليل" },
              { en: "None published", ar: "لا توجد نسبة منشورة" },
              { en: "None published", ar: "لا توجد نسبة منشورة" },
            ],
          ],
          source: {
            en: "Law text and settlement schedule on Al Meezan, checked 22 December 2026. The Ministry of Interior repeated the QR 2,000 figure in a reminder reported by The Peninsula, 23 November 2026.",
            ar: "نص القانون وجدول التصالح على بوابة الميزان، روجعا في 22 ديسمبر 2026. وكررت وزارة الداخلية مبلغ 2,000 ريال في تذكير نشرته ذا بينينسولا في 23 نوفمبر 2026.",
          },
        },
      },
      {
        heading: {
          en: "What Qatar's Traffic Regulation Actually Says",
          ar: "ما الذي تنص عليه لائحة المرور في قطر فعلاً",
        },
        body: {
          en: "The law sets the permit requirement; the Executive Regulation sets where film may go. Until a regulation is issued under the new law, the 2010 Executive Regulations (Minister of Interior Decision 6 of 2010, published on Al Meezan, Qatar's official legal portal) stay in force where they do not conflict with it. Article 75 of that regulation sets the rule: the Traffic Department may permit an owner to fit tint film once the fee is paid, the film must be the shaded type and not reflective, and it is limited to the glass of the rear side doors. The front side doors, the windscreen and the rear screen are excluded. Article 76 of the same regulation (not to be confused with Article 76 of the new law) allows film on all of a vehicle's glass, again with a written permit, in only two cases: a medical report from the competent medical authority (for the period it sets, and personal to the applicant), or vehicles of certain ministries, government bodies and diplomatic missions. Neither the new law nor the 2010 regulation states a percentage or a VLT figure. When the new Executive Regulation is published, these rules may change, and we will update this guide.",
          ar: "يحدد القانون اشتراط التصريح، وتحدد اللائحة التنفيذية أين يجوز تركيب الفيلم. وإلى حين صدور لائحة بموجب القانون الجديد، تظل اللائحة التنفيذية لسنة 2010 (قرار وزير الداخلية رقم 6 لسنة 2010، المنشور على بوابة الميزان القانونية القطرية الرسمية) سارية بما لا يتعارض معه. وتحدد المادة 75 من تلك اللائحة القاعدة: يجوز لإدارة المرور التصريح كتابةً لمالك المركبة بتركيب المخفي بعد سداد الرسم المقرر، على أن يكون من النوع المظلل وليس العاكس، وأن يقتصر التركيب على زجاج الأبواب الخلفية الجانبية، دون زجاج الأبواب الجانبية الأمامية والزجاج الأمامي والخلفي. وتجيز المادة 76 من اللائحة نفسها (وهي غير المادة 76 من القانون الجديد)، بتصريح مكتوب أيضاً، تركيب المخفي على كامل زجاج المركبة في حالتين فقط: تقرير طبي من الجهة الطبية المختصة (في حدود المدة المقررة طبياً، ويكون التصريح شخصياً لطالبه)، أو مركبات بعض الوزارات والجهات الحكومية والهيئات الدبلوماسية. ولا يذكر القانون الجديد ولا لائحة 2010 أي نسبة مئوية أو رقماً لنفاذية الضوء. وعند نشر اللائحة التنفيذية الجديدة قد تتغير هذه القواعد، وسنحدّث هذا الدليل.",
        },
        table: {
          caption: {
            en: "Where film may go under the 2010 Executive Regulation, kept in force by Article 3 of the issuing law until a new regulation is published.",
            ar: "أين يجوز تركيب الفيلم وفق اللائحة التنفيذية لسنة 2010، السارية بموجب المادة 3 من قانون الإصدار حتى نشر لائحة جديدة.",
          },
          head: [
            { en: "Glass", ar: "الزجاج" },
            { en: "Published rule", ar: "القاعدة المنشورة" },
            { en: "Text", ar: "النص" },
          ],
          rows: [
            [
              { en: "Rear side doors", ar: "الأبواب الخلفية الجانبية" },
              { en: "Allowed with a written permit; shaded film, not reflective", ar: "مسموح بتصريح كتابي؛ فيلم مظلل وليس عاكساً" },
              { en: "Regulation (Decision 6/2010), Art. 75", ar: "اللائحة (القرار 6/2010)، المادة 75" },
            ],
            [
              { en: "Front side doors", ar: "الأبواب الأمامية الجانبية" },
              { en: "Excluded, unless an exception in Article 76 of the regulation applies", ar: "مستثناة، ما لم تنطبق إحدى حالتي المادة 76 من اللائحة" },
              { en: "Regulation, Art. 75 and 76", ar: "اللائحة، المادتان 75 و76" },
            ],
            [
              { en: "Windscreen", ar: "الزجاج الأمامي" },
              { en: "Excluded, unless an exception in Article 76 of the regulation applies", ar: "مستثنى، ما لم تنطبق إحدى حالتي المادة 76 من اللائحة" },
              { en: "Regulation, Art. 75 and 76", ar: "اللائحة، المادتان 75 و76" },
            ],
            [
              { en: "Rear screen", ar: "الزجاج الخلفي" },
              { en: "Excluded, unless an exception in Article 76 of the regulation applies", ar: "مستثنى، ما لم تنطبق إحدى حالتي المادة 76 من اللائحة" },
              { en: "Regulation, Art. 75 and 76", ar: "اللائحة، المادتان 75 و76" },
            ],
          ],
          source: {
            en: "Regulation read on almeezan.qa, 3 November 2026; the transition rule (Article 3 of Law 19 of 2026) read in the Official Gazette, 30 November 2026.",
            ar: "اللائحة قُرئت على almeezan.qa في 3 نوفمبر 2026؛ وحكم الانتقال (المادة 3 من القانون رقم 19 لسنة 2026) قُرئ في الجريدة الرسمية في 30 نوفمبر 2026.",
          },
        },
      },
      {
        heading: {
          en: "Why Everyone Quotes a Different Percentage",
          ar: "لماذا تختلف النسب التي يذكرها الجميع",
        },
        body: {
          en: "Ask around Doha and you will hear 10%, 20%, 30% or 50%. Those numbers are not in the published regulation or in the new Traffic Law, and the guides that quote them disagree with each other. Some mean darkness and others mean light passing through (VLT), so the same number can describe opposite films. We found no Ministry of Interior page that publishes a percentage, although enforcement practice or a later instruction may exist that is not published. So treat any figure, including one from a tint shop, as unverified until the Traffic Department or Metrash confirms it for your vehicle. An earlier version of this guide quoted 20% (80% VLT) for front windows and fines of QR 1,000 to 3,000; we removed both on 3 November 2026 because we could not trace them to a published text.",
          ar: "إذا سألت في الدوحة فستسمع 10% أو 20% أو 30% أو 50%. هذه الأرقام غير موجودة في اللائحة المنشورة ولا في قانون المرور الجديد، والأدلة التي تذكرها تختلف فيما بينها. بعضها يقصد درجة القتامة وبعضها نفاذية الضوء (VLT)، فقد يصف الرقم نفسه فيلمين متعاكسين. لم نجد صفحة لوزارة الداخلية تنشر نسبة محددة، وقد توجد ممارسة ميدانية أو تعليمات لاحقة غير منشورة. لذلك تعامل مع أي رقم، حتى لو جاء من مركز تظليل، على أنه غير مؤكد حتى تؤكده إدارة المرور أو تطبيق مطراش لسيارتك. وكانت نسخة سابقة من هذا الدليل تذكر 20% (نفاذية ضوء 80%) للنوافذ الأمامية وغرامة من 1,000 إلى 3,000 ريال؛ وقد حذفناهما في 3 نوفمبر 2026 لأننا لم نجد لهما أصلاً في نص منشور.",
        },
        table: {
          caption: {
            en: "What unofficial sources say. These are not official figures.",
            ar: "ما تذكره المصادر غير الرسمية. هذه ليست أرقاماً رسمية.",
          },
          head: [
            { en: "Source", ar: "المصدر" },
            { en: "Front side windows", ar: "النوافذ الأمامية الجانبية" },
            { en: "Rear side windows", ar: "النوافذ الخلفية الجانبية" },
            { en: "Date", ar: "التاريخ" },
          ],
          rows: [
            [
              { en: "ILoveQatar.net", ar: "ILoveQatar.net" },
              { en: "20%", ar: "20%" },
              { en: "Up to 100%", ar: "حتى 100%" },
              { en: "April 2025, citing the Madinat Khalifa Traffic Department", ar: "أبريل 2025، نقلاً عن إدارة المرور في مدينة خليفة" },
            ],
            [
              { en: "YallaMotor", ar: "YallaMotor" },
              { en: "50% VLT", ar: "نفاذية ضوء 50%" },
              { en: "30% VLT", ar: "نفاذية ضوء 30%" },
              { en: "2026", ar: "2026" },
            ],
            [
              { en: "Saaed Service", ar: "Saaed Service" },
              { en: "At least 70% VLT", ar: "نفاذية ضوء 70% على الأقل" },
              { en: "Up to 70% VLT reduction", ar: "خفض حتى 70% من نفاذية الضوء" },
              { en: "Undated", ar: "غير مؤرخ" },
            ],
          ],
          source: {
            en: "ILoveQatar.net read 26 December 2026; the others 3 November 2026.",
            ar: "قُرئ ILoveQatar.net في 26 ديسمبر 2026، والبقية في 3 نوفمبر 2026.",
          },
        },
      },
      {
        heading: {
          en: "How to Get the Permit (QR 20 on MOI or Metrash)",
          ar: "كيف تستخرج التصريح (20 ريالاً عبر وزارة الداخلية أو مطراش)",
        },
        body: {
          en: "Hukoomi, the government services portal, lists this as the Glass Tinting Permit for Vehicles. On the Ministry of Interior e-services portal: log in with your smart card, choose a personal or company transaction, then open Traffic Services, Vehicles, Glass Tinting Permit. Pick your vehicle from the list or enter the plate number and vehicle type, choose collection from the Traffic Department or delivery by Qatar Post, then pay by card. The service fee is QR 20, Qatar Post delivery costs extra, and Hukoomi says the service runs immediately and is also available in the Metrash app (page last updated January 2021). The permit comes as a new vehicle permit that includes the tint permission. Permits issued before 19 December 2026 remain valid until they expire, and renewals follow the new law (Issuing Article 2 of Law No. 19 of 2026, which also grants existing vehicle owners six months from 19 December 2026 to regularise compliance, extendable by the Minister of Interior — without waiving the tint permit rule). Hukoomi's QR 20 figure dates from 2021, so check the fee shown in Metrash when you apply. If you need film beyond the rear side doors on medical grounds, Article 76 of the 2010 regulation asks for a report from the competent medical authority; ask the Traffic Department how to submit it before fitting anything.",
          ar: "تدرج بوابة حكومي خدمة طلب تصريح تظليل زجاج المركبات. عبر بوابة الخدمات الإلكترونية لوزارة الداخلية: سجّل الدخول بالبطاقة الذكية، واختر نوع المعاملة (شخصية أو باسم الشركة)، ثم افتح خدمات المرور ← المركبات ← تصريح تظليل الزجاج. اختر مركبتك من القائمة أو أدخل رقم اللوحة ونوع المركبة، وحدد الاستلام من إدارة المرور أو التوصيل عبر بريد قطر، ثم ادفع بالبطاقة. رسوم الخدمة 20 ريالاً، والتوصيل عبر بريد قطر برسوم إضافية، وتذكر بوابة حكومي أن الخدمة فورية ومتاحة أيضاً في تطبيق مطراش (آخر تحديث للصفحة يناير 2021). ويصدر التصريح ضمن رخصة مركبة جديدة تتضمن تصريح التظليل. وتظل التصاريح الممنوحة قبل 19 ديسمبر 2026 سارية حتى انتهاء مدتها، ويكون تجديدها وفق القانون الجديد (المادة 2 من قانون إصدار القانون رقم 19 لسنة 2026، التي تمنح أيضاً ملاك المركبات المسجَّلة مهلة 6 أشهر من 19 ديسمبر 2026 لتوفيق أوضاعهم قابلة للتمديد بقرار من وزير الداخلية، دون الإعفاء من شرط تصريح التظليل). ورقم 20 ريالاً على بوابة حكومي يعود إلى 2021، لذا تحقق من الرسوم الظاهرة في مطراش عند التقديم. وإذا احتجت إلى فيلم خارج الأبواب الخلفية الجانبية لأسباب طبية، فالمادة 76 من لائحة 2010 تشترط تقريراً من الجهة الطبية المختصة؛ اسأل إدارة المرور عن طريقة تقديمه قبل تركيب أي فيلم.",
        },
      },
      {
        heading: {
          en: "Penalties: What the Law Says",
          ar: "العقوبات: ما ينص عليه القانون",
        },
        body: {
          en: "Law No. 19 of 2026 has applied since 19 December 2026, repealing the 2007 Traffic Law. The official settlement schedule sets QR 2,000 for tinting without a written permit, and under Article 123 the licensing authority may waive up to half of it if it is paid within 30 days of the violation being recorded. If a case goes to court, Article 111 sets imprisonment of up to one year, a fine of up to QR 10,000, or either, for breaching Article 76, and Article 99 lets the Director General of Traffic order the vehicle impounded for up to 90 days. For comparison, the repealed 2007 law (Article 95, amended in 2015) carried one week to one year in prison and QR 3,000 to QR 10,000 in court, with up to 90 days' vehicle impoundment under Article 88. Older guides quote fines of QR 500 to QR 1,000; we could not verify them, and they predate the 2026 law. A FAHES official said in 2016 that tinting the windscreen and the rear screen is not allowed (The Peninsula). This is a summary by a car care supplier, not legal advice: check Metrash or the Traffic Department before you fit film.",
          ar: "يُطبَّق القانون رقم 19 لسنة 2026 رسمياً منذ 19 ديسمبر 2026، وقد ألغى قانون المرور لسنة 2007. ويحدد جدول التصالح الرسمي 2,000 ريال عن التظليل دون تصريح كتابي، وتجيز المادة 123 للسلطة المرخصة الإعفاء مما لا يجاوز نصفه عند السداد خلال 30 يوماً من تسجيل المخالفة. وإذا أُحيلت المخالفة إلى المحكمة، تنص المادة 111 على الحبس مدة لا تجاوز سنة والغرامة التي لا تزيد على 10,000 ريال أو إحدى هاتين العقوبتين لمخالفة المادة 76، وتجيز المادة 99 للمدير العام لإدارة المرور حجز المركبة مدة لا تجاوز 90 يوماً. وللمقارنة، كان قانون 2007 الملغى (المادة 95 المعدلة في 2015) يفرض أمام المحكمة الحبس من أسبوع إلى سنة وغرامة من 3,000 إلى 10,000 ريال أو إحداهما وحجز المركبة حتى 90 يوماً (المادة 88). وتذكر أدلة أقدم غرامات من 500 إلى 1,000 ريال لم نتمكن من التحقق منها وهي سابقة لقانون 2026. وقال مسؤول في فاحص عام 2016 إن تظليل الزجاج الأمامي والخلفي غير مسموح (ذا بينينسولا). هذا ملخص من مورّد منتجات عناية بالسيارات وليس استشارة قانونية: تحقق عبر مطراش أو إدارة المرور قبل تركيب الفيلم.",
        },
      },
      {
        heading: {
          en: "Why Window Tint is Essential in Qatar",
          ar: "لماذا يعد تظليل النوافذ ضرورياً في قطر",
        },
        body: {
          en: "In a country where summer cabin temperatures can exceed 70°C in direct sun, window tint is not cosmetic — it is functional protection. A quality film rejects a large share of solar heat before it enters the cabin, which means cooler seats and steering wheel, less strain on your air conditioning, lower fuel consumption, and slower fading of leather and dashboard plastics. Tint also blocks more than 99% of UV radiation, protecting both your skin on long commutes and your car's interior trim. The difference between a cheap dyed film and a quality ceramic or carbon film is dramatic in Qatar: cheap films fade to purple, bubble in the heat, and reject far less infrared energy.",
          ar: "في بلد تتجاوز فيه حرارة مقصورة السيارة 70 درجة مئوية تحت الشمس المباشرة صيفاً، ليس تظليل النوافذ أمراً تجميلياً — بل حماية وظيفية. يحجب الفيلم عالي الجودة نسبة كبيرة من الحرارة الشمسية قبل دخولها المقصورة، ما يعني مقاعد ومقود أبرد، وضغطاً أقل على المكيف، واستهلاكاً أقل للوقود، وبهتاناً أبطأ للجلد والبلاستيك الداخلي. كما يحجب التظليل أكثر من 99% من الأشعة فوق البنفسجية، فيحمي بشرتك في الرحلات الطويلة والتجهيزات الداخلية لسيارتك. الفرق بين الفيلم المصبوغ الرخيص والفيلم السيراميكي أو الكربوني عالي الجودة هائل في قطر: الأفلام الرخيصة يتحول لونها إلى البنفسجي وتتكون فيها فقاعات بفعل الحرارة وتعزل حرارة أقل بكثير.",
        },
      },
      {
        heading: {
          en: "VLT, IR Rejection and Other Numbers Explained",
          ar: "شرح نفاذية الضوء وعزل الأشعة تحت الحمراء وبقية الأرقام",
        },
        body: {
          en: "Tint shopping comes with jargon. VLT (visible light transmission) is the percentage of visible light that passes through: a 70%–80% VLT film is nearly clear, whereas a 5% VLT film is limousine-dark. Heat rejection numbers split into TSER (total solar energy rejected) and IR rejection (the infrared portion you feel as burning skin heat). Because ceramic particles target infrared rather than visible light, a lighter ceramic film can still reject a lot of heat, so a darker film is not automatically a cooler one. VTEK describes its Solar Armor nano-ceramic films (ABK sells VUE, APEX and ICONIC) as metal-free with no signal interference, but it publishes no heat-rejection percentage; its only published figure is 99% UV blocking for the entry-level CORE film. Ask for the spec sheet of the exact film before you compare heat claims between quotes.",
          ar: "يأتي شراء التظليل مصحوباً بمصطلحات تقنية. نفاذية الضوء المرئي (VLT) هي نسبة الضوء المرئي الذي يمر عبر الفيلم: فيلم بنفاذية 70%–80% يكاد يكون شفافاً، بينما فيلم 5% غامق كزجاج الليموزين. أما أرقام العزل الحراري فتنقسم إلى إجمالي الطاقة الشمسية المرفوضة (TSER) وعزل الأشعة تحت الحمراء (IRR). ولأن حبيبات السيراميك تستهدف الأشعة تحت الحمراء لا الضوء المرئي، يمكن لفيلم سيراميكي أفتح أن يعزل حرارة كبيرة، فالفيلم الأغمق ليس بالضرورة أبرد. وتصف VTEK أفلام Solar Armor النانو سيراميكية (وتوفر ABK منها فئات VUE وAPEX وICONIC) بأنها خالية من المعادن ولا تشوّش على الإشارات، لكنها لا تنشر أي نسبة لعزل الحرارة؛ والرقم الوحيد المنشور هو حجب 99% من الأشعة فوق البنفسجية لفيلم CORE الأساسي. اطلب ورقة المواصفات للفيلم نفسه قبل مقارنة وعود العزل الحراري بين العروض.",
        },
      },
      {
        heading: {
          en: "Film and Fitting Supplies in Mesaimeer, Doha",
          ar: "أفلام ومستلزمات تركيب في مسيمير، الدوحة",
        },
        body: {
          en: "A film is only as good as its installation. Dust trapped under the film, stretched edges, and bubbling are the marks of rushed work — and in Qatar's heat, poor installations fail fast. At ABK Trading & Service in Mesaimeer we supply VTEK Solar Armor window tint rolls (product only — we do not install window tint) along with PPF installation gels, glass cleaners, and application tools for workshops and car owners across Qatar, with VORQN LABS NANO and NANO\u00A0X nano-ceramic tints coming soon. Message us on WhatsApp at +974 30838355 for VTEK Solar Armor roll specifications and VLT recommendations for your car model.",
          ar: "جودة الفيلم من جودة تركيبه. الغبار المحتجز تحت الفيلم والحواف المشدودة والفقاعات علامات على عمل متسرّع — وفي حرارة قطر تفشل التركيبات الرديئة سريعاً. في ABK للتجارة والخدمات بمسيمير نوفر رولات أفلام تظليل VTEK Solar Armor (للبيع كمنتجات فقط دون خدمة تركيب) مع محاليل التركيب ومنظفات الزجاج وأدوات التطبيق للمراكز وملاك السيارات في قطر، ومع توفر أفلام التظليل النانو سيراميك VORQN LABS NANO وNANO\u00A0X قريبًا. راسلنا على واتساب +974 30838355 لمعرفة مواصفات رولات VTEK Solar Armor ودرجات النفاذية المناسبة لسيارتك.",
        },
      },
    ],
    relatedProducts: [
      "vtek-window-tints",
      "vtek-solar-armor-apex",
      "vtek-solar-armor-iconic",
      "briller-glass-cleaner",
    ],
    alsoOn: ["vorqn-nano-window-tint", "vorqn-nano-x-window-tint"],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Nano-Ceramic Window Film in Doha", ar: "فيلم تظليل نانو سيراميك في الدوحة" },
      title: {
        en: "VTEK Solar Armor Film, Sold in Mesaimeer",
        ar: "أفلام VTEK Solar Armor تُباع في مسيمير",
      },
      body: {
        en: "ABK sells genuine VTEK Solar Armor (VUE, APEX & ICONIC) nano-ceramic window film rolls in Mesaimeer, Doha. Tell us which windows your permit covers and we will help you pick a film.",
        ar: "توفر ABK رولات أفلام التظليل النانو سيراميك الأصلية VTEK Solar Armor (فئات VUE وAPEX وICONIC) في مسيمير بالدوحة. أخبرنا بالنوافذ التي يشملها تصريحك وسنساعدك في اختيار الفيلم.",
      },
      primaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20want%20to%20enquire%20about%20VTEK%20Solar%20Armor%20window%20film%20in%20Qatar.",
      primaryLabel: { en: "Enquire on WhatsApp (+974 3083 8355)", ar: "اطلب عبر واتساب (+974 3083 8355)" },
      primaryExternal: true,
      secondaryHref: "/b2c/categories/film",
      secondaryLabel: { en: "Browse VTEK Window Tint & PPF", ar: "تصفح أفلام التظليل والحماية VTEK" },
    },
    faqs: [
      {
        q: {
          en: "Does Qatar's new traffic law change the window tint rules?",
          ar: "هل يغيّر قانون المرور الجديد في قطر قواعد التظليل؟",
        },
        a: {
          en: "Law No. 19 of 2026 entered into force on 19 December 2026 and kept the core rule: Article 76 bans concealing a vehicle's glass without a written permit from the licensing authority. The Ministry of Interior puts the settlement amount at QR 2,000, and the 2010 rules on which windows may be tinted stay in force until a new Council of Ministers Executive Regulation is published. Permits issued before 19 December 2026 remain valid until they expire.",
          ar: "دخل قانون المرور الجديد (القانون رقم 19 لسنة 2026) حيز التنفيذ في 19 ديسمبر 2026 وأبقى القاعدة الأساسية: تحظر المادة 76 إخفاء زجاج المركبة دون تصريح كتابي من السلطة المرخصة. وتحدد وزارة الداخلية مبلغ التصالح بـ 2,000 ريال، وتظل قواعد 2010 بشأن النوافذ التي يجوز تظليلها سارية حتى صدور لائحة تنفيذية جديدة من مجلس الوزراء. وتبقى التصاريح الممنوحة قبل 19 ديسمبر 2026 سارية حتى انتهاء مدتها.",
        },
      },
      {
        q: {
          en: "What percentage of car window tint is allowed in Qatar?",
          ar: "ما هي نسبة تظليل السيارات المسموح بها في قطر؟",
        },
        a: {
          en: "Neither the new Traffic Law nor the published regulation gives a percentage. Article 75 of Minister of Interior Decision 6 of 2010, which stays in force until a new regulation is issued, allows shaded, non-reflective film on the rear side door glass with a written Traffic Department permit, and excludes the front side doors, windscreen and rear screen. Figures of 10%, 20%, 30% or 50% come from shops and guides and disagree with each other, so confirm with the Traffic Department or Metrash for your vehicle.",
          ar: "لا يذكر قانون المرور الجديد ولا اللائحة المنشورة أي نسبة. تجيز المادة 75 من قرار وزير الداخلية رقم 6 لسنة 2010، السارية حتى صدور لائحة جديدة، تركيب فيلم مظلل غير عاكس على زجاج الأبواب الخلفية الجانبية بتصريح كتابي من إدارة المرور، وتستثني الأبواب الأمامية الجانبية والزجاج الأمامي والخلفي. أما نسب 10% أو 20% أو 30% أو 50% فمصدرها المراكز والأدلة وهي تختلف فيما بينها، لذا تأكد من إدارة المرور أو مطراش لسيارتك.",
        },
      },
      {
        q: {
          en: "Can I tint my front windows in Qatar?",
          ar: "هل يمكنني تظليل النوافذ الأمامية في قطر؟",
        },
        a: {
          en: "Under the published text, only with an exception in Article 76 of the 2010 regulation: a medical report from the competent medical authority, or certain government and diplomatic vehicles, and always with a written Traffic Department permit. If a shop tells you light film on front windows is fine, ask the Traffic Department to confirm it before you fit it.",
          ar: "وفق النص المنشور، فقط ضمن أحد استثناءي المادة 76 من لائحة 2010: تقرير طبي من الجهة الطبية المختصة، أو مركبات حكومية ودبلوماسية معينة، وبتصريح كتابي من إدارة المرور دائماً. وإذا أخبرك مركز بأن الفيلم الخفيف على النوافذ الأمامية مسموح، فاطلب تأكيد ذلك من إدارة المرور قبل التركيب.",
        },
      },
      {
        q: {
          en: "How do I apply for and pay for a car window tint permit in Metrash?",
          ar: "كيف أقدم على تصريح تظليل السيارة وأسدد الرسوم في تطبيق مطراش؟",
        },
        a: {
          en: "Hukoomi lists the Glass Tinting Permit for Vehicles at QR 20, available immediately through Ministry of Interior e-services (Traffic Services, Vehicles, Glass Tinting Permit) and in the Metrash app. Select your vehicle, choose collection from the Traffic Department or Qatar Post delivery (extra fee), and pay by card.",
          ar: "تدرج بوابة حكومي تصريح تظليل زجاج المركبات برسوم 20 ريالاً، وهو فوري عبر الخدمات الإلكترونية لوزارة الداخلية (خدمات المرور ← المركبات ← تصريح تظليل الزجاج) وفي تطبيق مطراش. اختر مركبتك، وحدد الاستلام من إدارة المرور أو التوصيل عبر بريد قطر (برسوم إضافية)، ثم ادفع بالبطاقة.",
        },
      },
      {
        q: {
          en: "What is the fine for illegal car window tinting in Qatar?",
          ar: "كم مخالفة وغرامة التظليل غير القانوني في قطر؟",
        },
        a: {
          en: "Under Law No. 19 of 2026 (in force since 19 December 2026), the settlement amount for tinting without a permit is QR 2,000. Article 123 lets the licensing authority waive up to half if it is paid within 30 days of the violation being recorded, at its discretion. In court, Article 111 allows up to one year in prison, a fine of up to QR 10,000, or either, and Article 99 allows the vehicle to be impounded for up to 90 days.",
          ar: "بموجب القانون رقم 19 لسنة 2026 (الساري منذ 19 ديسمبر 2026)، يبلغ مبلغ التصالح عن التظليل دون تصريح 2,000 ريال، وتجيز المادة 123 للسلطة المرخصة الإعفاء مما لا يجاوز نصفه عند السداد خلال 30 يوماً من تسجيل المخالفة، وهو أمر تقديري. وأمام المحكمة تجيز المادة 111 الحبس حتى سنة والغرامة حتى 10,000 ريال أو إحداهما، وتجيز المادة 99 حجز المركبة مدة تصل إلى 90 يوماً.",
        },
      },
    ],
    sources: [
      {
        label: { en: "Official Gazette: Law No. 19 of 2026 promulgating the Traffic Law (issuing articles 2–4; Articles 76, 99, 111, 123)", ar: "الجريدة الرسمية: القانون رقم 19 لسنة 2026 بإصدار قانون المرور (مواد الإصدار 2–4؛ المواد 76 و99 و111 و123)" },
        url: "https://officialgazette.gov.qa/legislations/84bbc496-bb03-4aca-b0d7-f2e884a332e8",
      },
      {
        label: { en: "Al Meezan: Law No. 19 of 2026 promulgating the Traffic Law (in force since 19 December 2026)", ar: "الميزان: القانون رقم 19 لسنة 2026 بإصدار قانون المرور (سارٍ منذ 19 ديسمبر 2026)" },
        url: "https://almeezan.qa/legislations/law/2026/19/amir-of-qatar",
      },
      {
        label: { en: "Al Meezan: settlement schedule for traffic offences under Law No. 19 of 2026 (Article 76, paragraph 2: QR 2,000)", ar: "الميزان: جدول التصالح عن جرائم قانون المرور رقم 19 لسنة 2026 (المادة 76 فقرة ثانية: 2,000 ريال)" },
        url: "https://files.almeezan.gov.qa/almeezan/b4ab77ae-61f1-456d-93ec-e8d3fbda04d0.html",
      },
      {
        label: { en: "The Peninsula: QR2,000 fine for unauthorised car window tinting, MoI reminds (23 November 2026)", ar: "ذا بينينسولا: غرامة 2,000 ريال للتظليل دون تصريح، تذكير من وزارة الداخلية (23 نوفمبر 2026)" },
        url: "https://thepeninsulaqatar.com/article/23/11/2026/qr2000-fine-for-unauthorised-car-window-tinting-moi-reminds",
      },
      {
        label: { en: "Gulf Times: New traffic law takes effect on December 19 (19 November 2026)", ar: "جلف تايمز: قانون المرور الجديد يدخل حيز التنفيذ في 19 ديسمبر (19 نوفمبر 2026)" },
        url: "https://www.gulf-times.com/article/738569/qatar/new-traffic-law-takes-effect-on-december-19",
      },
      {
        label: { en: "Al Meezan: Minister of Interior Decision 6 of 2010 (Articles 74–76), in force until a new Executive Regulation", ar: "الميزان: قرار وزير الداخلية رقم 6 لسنة 2010 (المواد 74–76)، سارٍ حتى صدور لائحة تنفيذية جديدة" },
        url: "https://almeezan.qa/legislations/ministerial-decision/2010/6/general",
      },
      {
        label: { en: "Al Meezan: Traffic Law, Decree-Law 19 of 2007 (Articles 69, 88, 95), repealed on 19 December 2026", ar: "الميزان: قانون المرور، المرسوم بقانون رقم 19 لسنة 2007 (المواد 69 و88 و95)، أُلغي في 19 ديسمبر 2026" },
        url: "https://almeezan.qa/legislations/decree-law/2007/19/general",
      },
      {
        label: { en: "Hukoomi: Request Glass Tinting Permit for Vehicles", ar: "حكومي: طلب تصريح تظليل زجاج المركبات" },
        url: "https://hukoomi.gov.qa/en/categories/transportation/request-glass-tinting-permit-for-vehicles",
      },
      {
        label: { en: "The Peninsula: More queries about tinted glasses (19 March 2016)", ar: "ذا بينينسولا: More queries about tinted glasses (19 مارس 2016)" },
        url: "https://s.thepeninsula.qa/article/19/03/2016/More-queries-about-tinted-glasses",
      },
      {
        label: { en: "ILoveQatar.net: How to tint your car in Qatar", ar: "ILoveQatar.net: How to tint your car in Qatar" },
        url: "https://www.iloveqatar.net/guide/transportation/how-to-tint-car-windows-metrash-permit-qatar",
      },
      {
        label: { en: "YallaMotor: GCC window tinting laws 2026", ar: "YallaMotor: GCC window tinting laws 2026" },
        url: "https://www.yallamotor.com/news/new-gcc-window-tinting-laws-2026-best-vlt-50c-heat-55420",
      },
      {
        label: { en: "Saaed Service: Car window tinting in Qatar", ar: "Saaed Service: تظليل زجاج السيارات في قطر" },
        url: "https://saaedservice.com/car-window-tinting-qatar",
      },
    ],
  },
  {
    slug: "ceramic-coating-cost-qatar",
    title: {
      en: "How Much Does Ceramic Coating Cost in Qatar? (2026 Price Guide for Sedans & SUVs)",
      ar: "كم تكلفة الطلاء السيراميكي في قطر؟ (دليل أسعار 2026 للسيدان والدفع الرباعي)",
    },
    seoTitle: {
      // "price" gets 13 times the search impressions of "cost" (GSC, 3 months
      // to 25 Dec 2026: 129 vs 10); the H1 keeps the question.
      en: "Ceramic Coating Price in Qatar (2026): Costs by Car Size",
      ar: "سعر النانو سيراميك للسيارات في قطر 2026 حسب حجم السيارة",
    },
    description: {
      en: "2026 ceramic coating prices in Qatar: Doha studio estimates QAR 800–3,200 (sedans to large 4x4s), Autotriz kits {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}, and how to compare quotes.",
      ar: "أسعار الطلاء السيراميكي في قطر لعام 2026 للسيدان وسيارات SUV المتوسطة والكبيرة — نطاقات الأسعار في الدوحة وأسعار أطقم Autotriz الألمانية الأصلية.",
    },
    date: "2026-06-11",
    updated: "2026-12-22",
    readingTime: 6,
    category: "buying-guide",
    topics: ["ceramic", "polish"],
    keywords: {
      en: [
        "ceramic coating price Qatar",
        "ceramic coating cost Doha",
        "ceramic coating price in Qatar for SUV medium size",
        "car ceramic Qatar",
        "nano ceramic Doha price",
        "Autotriz ceramic coating Qatar",
      ],
      ar: [
        "سعر السيراميك للسيارات قطر",
        "تكلفة طلاء سيراميك الدوحة",
        "سعر نانو سيراميك للدفع الرباعي قطر",
        "نانو سيراميك قطر",
      ],
    },
    sections: [
      {
        heading: {
          en: "What Ceramic Coating Costs in Qatar, and Why It Varies",
          ar: "كم يكلف السيراميك في قطر ولماذا يتفاوت السعر",
        },
        body: {
          en: "By ABK's estimate, having a car ceramic coated at a Doha studio costs from about QAR 800 for a sedan to QAR 3,200 or more for a large 4x4, wash and polish included. ProDip, one of the few studios that publishes a price, lists QAR 1,500 with a 5-year warranty (read 3 November 2026). The coating on its own costs {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}} to {{max:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}} for a 50 ml Autotriz kit at ABK, which the maker says covers about two sedans. ABK sells the kits only and does not apply ceramic coating.\n\nQuotes vary because the work behind them varies. The main cost drivers are: vehicle size (a Land Cruiser or Patrol takes far more product and labour than a sedan or compact crossover), paint condition (a brand-new car may need only a single-stage gloss enhancement polish, while a sun-damaged daily driver needs multi-stage paint correction with cutting compounds before any coating can bond), the coating chemistry itself (true German 9H SiO2/3D-matrix professional ceramics with multi-year durability cost more than consumer spray sealants), the number of cured layers, and whether wheel faces, glass, and leather trim are included.",
          ar: "بحسب تقدير ABK، تتراوح تكلفة تطبيق السيراميك لدى مراكز الدوحة من نحو 800 ريال للسيدان إلى 3,200 ريال أو أكثر لسيارات الدفع الرباعي الكبيرة، شاملة الغسيل والتلميع. وتنشر ProDip، وهي من المراكز القليلة التي تعلن سعراً، 1,500 ريال مع ضمان 5 سنوات (قُرئ في 3 نوفمبر 2026). أما المنتج وحده فسعره من {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn|unit=ريالاً|sep= إلى }} لطقم Autotriz بحجم 50 مل لدى ABK، وتذكر الشركة المصنّعة أنه يغطي نحو سيارتي سيدان. تبيع ABK الأطقم فقط ولا تطبّق السيراميك.\n\nتتفاوت العروض لأن العمل وراءها يتفاوت. أبرز محددات التكلفة: حجم المركبة (لاند كروزر أو باترول يستهلك منتجاً وجهداً أكبر بكثير من السيدان أو الكروس أوفر)، وحالة الطلاء (سيارة جديدة قد تكتفي بتلميع خفيف بمرحلة واحدة، بينما تحتاج سيارة متضررة من الشمس إلى تصحيح طلاء متعدد المراحل قبل أي طلاء)، وكيمياء منتج السيراميك نفسه (السيراميك الألماني الاحترافي الحقيقي بصلابة 9H ومتانة لسنوات أغلى من البخاخات الاستهلاكية)، وعدد الطبقات، وما إذا كانت الباقة تشمل الجنوط والزجاج والجلد الداخلي.",
        },
      },
      {
        heading: {
          en: "Typical Ceramic Coating Prices in Doha by Vehicle Size (Sedan, Medium SUV & Large 4x4)",
          ar: "متوسط أسعار الطلاء السيراميكي في الدوحة حسب حجم السيارة (سيدان، SUV متوسطة، دفع رباعي كبير)",
        },
        body: {
          en: "Few Doha studios publish ceramic prices, so these brackets are ABK's own estimate of typical quotes, not a price list. Full ceramic coating packages (including decontamination wash, machine polish, and 9H nano-ceramic application) typically fall into three vehicle-size brackets: (1) Sedans, Hatchbacks & Coupes: QAR 800 to QAR 1,800 depending on single-stage vs two-stage paint correction and 1-year vs 3–5-year coating durability; (2) Medium SUVs & Crossovers (e.g., Toyota Prado, Jetour T2, Porsche Cayenne, Nissan X-Trail, Range Rover Sport): QAR 1,200 to QAR 2,500 for a full exterior 9H multi-layer package with single- or two-stage polish; (3) Large SUVs & Pickups (e.g., Toyota Land Cruiser 300, Nissan Patrol, Lexus LX, GMC Yukon, Ford F-150): QAR 1,600 to QAR 3,200+ due to the larger surface area and roof/panel prep time. ProDip is one studio that publishes a figure: QAR 1,500 with a 5-year warranty (read 3 November 2026). If you are buying the genuine German ceramic coating kit directly to supply your detailer or apply yourself, ABK sells the complete Autotriz Germany lineup in Mesaimeer at fixed retail QAR prices (table below).",
          ar: "قليل من مراكز الدوحة ينشر أسعار السيراميك، لذا فهذه الفئات تقدير من ABK للأسعار المعتادة وليست قائمة أسعار. تنقسم أسعار باقات الطلاء السيراميكي الكاملة (شاملة الغسيل التفصيلي، والتلميع الآلي لتصحيح الطلاء، وتطبيق النانو سيراميك 9H) عادةً إلى ثلاث فئات حسب حجم المركبة: (1) سيارات السيدان والكوبيه والهاتشباك: من 800 إلى 1,800 ريال قطري بحسب مراحل تصحيح الطلاء ومدة ضمان السيراميك؛ (2) سيارات الدفع الرباعي المتوسطة والكروس أوفر (مثل تويوتا برادو، جيتور T2، بورش كايين، نيسان إكس تريل، رينج روفر سبورت): من 1,200 إلى 2,500 ريال قطري لباقة سيراميك 9H متعددة الطبقات مع تلميع؛ (3) سيارات الدفع الرباعي الكبيرة والبيك أب (مثل لاند كروزر، نيسان باترول، لكزس LX، جمسي يوكون): من 1,600 إلى 3,200+ ريال قطري نظراً لكبر المساحة السطحية. وتنشر ProDip سعراً واحداً: 1,500 ر.ق مع ضمان 5 سنوات (قُرئ في 3 نوفمبر 2026). أما عند شراء أطقم السيراميك الألماني الأصلي مباشرة من معرض ABK في مسيمير لتزويد مركز التلميع أو للتطبيق الشخصي، فيبين الجدول أدناه الأسعار الرسمية بالريال القطري.",
        },
        table: {
          caption: {
            en: "Autotriz Germany ceramic coating kits sold at ABK Mesaimeer, Doha (QAR).",
            ar: "أطقم النانو سيراميك الألمانية Autotriz التي تُباع في معرض ABK بمسيمير، الدوحة (بالريال القطري).",
          },
          head: [
            { en: "Autotriz Coating", ar: "منتج Autotriz" },
            { en: "Size", ar: "الحجم" },
            { en: "Surface & Chemistry", ar: "السطح والتقنية" },
            { en: "Price (QAR)", ar: "السعر" },
          ],
          rows: [
            [
              { en: "Autotriz REVO +15", ar: "Autotriz REVO +15" },
              { en: "50 ml", ar: "50 مل" },
              { en: "Paintwork · Rapid-flash hydrophobic nano-ceramic", ar: "الطلاء الخارجي · نانو سيراميك سريع الجفاف طارد للماء" },
              { en: "{{price:autotriz-revo-ceramic-coating}}", ar: "{{price:autotriz-revo-ceramic-coating|latn}}" },
            ],
            [
              { en: "Autotriz ION+ +15", ar: "Autotriz ION+ +15" },
              { en: "50 ml", ar: "50 مل" },
              { en: "Paintwork · Surface-ionized nano-ceramic", ar: "الطلاء الخارجي · نانو سيراميك مؤيّن السطح" },
              { en: "{{price:autotriz-ion-plus-ceramic-coating}}", ar: "{{price:autotriz-ion-plus-ceramic-coating|latn}}" },
            ],
            [
              { en: "Autotriz 3D Matrix Ultra", ar: "Autotriz 3D Matrix Ultra" },
              { en: "50 ml", ar: "50 مل" },
              { en: "Paintwork · Polysilazane, above 9H (professional use)", ar: "الطلاء الخارجي · بوليسيلازان بصلابة تفوق 9H (للاستخدام الاحترافي)" },
              { en: "{{price:autotriz-3d-matrix-ultra}}", ar: "{{price:autotriz-3d-matrix-ultra|latn}}" },
            ],
            [
              { en: "Autotriz 3D Matrix Hybrid", ar: "Autotriz 3D Matrix Hybrid" },
              { en: "50 ml", ar: "50 مل" },
              { en: "Paintwork · Graphene-infused polysilazane (anti-water-spot)", ar: "الطلاء الخارجي · بوليسيلازان معزز بالجرافين لتقليل بقع الماء" },
              { en: "{{price:autotriz-3d-matrix-hybrid}}", ar: "{{price:autotriz-3d-matrix-hybrid|latn}}" },
            ],
            [
              { en: "Autotriz Leather & Vinyl", ar: "Autotriz Leather & Vinyl" },
              { en: "50 ml", ar: "50 مل" },
              { en: "Interior leather, synthetic leather, vinyl & plastic", ar: "الجلد الطبيعي والصناعي والفينيل والبلاستيك الداخلي" },
              { en: "{{price:autotriz-leather-and-vinyl}}", ar: "{{price:autotriz-leather-and-vinyl|latn}}" },
            ],
            [
              { en: "Autotriz Fabric & Textile", ar: "Autotriz Fabric & Textile" },
              { en: "300 ml", ar: "300 مل" },
              { en: "Fabric seats, carpets, mats & convertible soft tops", ar: "المقاعد القماشية والسجاد والدعاسات والأسقف القماشية" },
              { en: "{{price:autotriz-fabric-textile-coating}}", ar: "{{price:autotriz-fabric-textile-coating|latn}}" },
            ],
          ],
          source: {
            en: "Source: ABK Trading & Service retail catalogue (product only; application arranged with your detailer).",
            ar: "المصدر: كتالوج التجزئة لدى ABK للتجارة والخدمات (سعر المنتج فقط دون أجور التطبيق).",
          },
        },
      },
      {
        heading: {
          en: "Professional Application vs Buying Ceramic Kits Direct",
          ar: "التطبيق الاحترافي مقابل شراء أطقم السيراميك مباشرة",
        },
        body: {
          en: "Consumer and professional ceramic kits can deliver outstanding results when paint is properly prepped with a dual-action polisher (using compounds like Autotriz Extreme Cut 801 or Power Cut 701 followed by Autotriz Ultimate Polish 302). Because ceramic coating locks in whatever is underneath, any swirl marks or hard-water etching must be levelled before coating. Many smart car owners in Qatar buy their genuine Autotriz 3D Matrix Ultra (9H, {{price:autotriz-3d-matrix-ultra}}) or REVO +15 kit ({{price:autotriz-revo-ceramic-coating}}) directly from ABK in Mesaimeer (product only — ABK does not apply ceramic coatings) so they know authentic German chemistry is going onto their paint, or pair it with installed VORQN ARMOR PPF (from {{ppf:armor.front-end}} partial front / {{ppf:armor.full-body}} full body).",
          ar: "تحقق أطقم السيراميك الاحترافية نتائج مذهلة عند تحضير الطلاء جيداً بآلة تلميع مزدوجة الحركة (باستخدام مركبات مثل Autotriz Extreme Cut 801 أو Power Cut 701 ثم ملمع التشطيب Autotriz Ultimate Polish 302). ولأن السيراميك يثبّت ما تحته، يجب إزالة دوائر الغسيل وبقع الماء قبل تطبيق الطبقة. يفضّل كثير من ملاك السيارات في قطر شراء طقم Autotriz 3D Matrix Ultra (بصلابة 9H، بسعر {{price:autotriz-3d-matrix-ultra|latn}}) أو REVO +15 ({{price:autotriz-revo-ceramic-coating|latn}}) الأصلي مباشرة من معرض ABK في مسيمير (المنتج فقط دون خدمة تطبيق) لضمان استخدام تركيبة ألمانية أصلية 100%، أو جمعه مع تركيب فيلم الحماية VORQN ARMOR (ابتداءً من {{ppf:armor.front-end|latn}} للواجهة الجزئية و{{ppf:armor.full-body|latn}} للهيكل الكامل).",
        },
      },
      {
        heading: {
          en: "Is Ceramic Coating Worth It in Qatar?",
          ar: "هل يستحق السيراميك تكلفته في قطر؟",
        },
        body: {
          en: "Run the numbers over three years. An unprotected daily driver in Doha needs frequent washing to fight dust, suffers hard-water etching from every careless rinse, and loses gloss to UV oxidation — costs that show up at resale time. A ceramic-coated car sheds dust and water, cuts washing time and frequency roughly in half, resists water-spot etching, and keeps showroom gloss years longer. For most owners keeping a car more than two years in Qatar's climate, the coating pays for itself in reduced maintenance and preserved resale value — and that is before counting the time saved every single wash.",
          ar: "احسبها على ثلاث سنوات. السيارة اليومية غير المحمية في الدوحة تحتاج غسيلاً متكرراً لمقاومة الغبار، وتعاني حفر الماء العسر بعد كل شطف مهمل، وتفقد لمعانها بأكسدة الأشعة فوق البنفسجية — وكلها تكاليف تظهر عند إعادة البيع. أما السيارة المطلية بالسيراميك فتطرد الغبار والماء، وتختصر وقت الغسيل وتكراره إلى النصف تقريباً، وتقاوم حفر بقع الماء، وتحافظ على لمعان المعرض سنوات أطول. لمعظم الملاك الذين يحتفظون بسياراتهم أكثر من سنتين في مناخ قطر، يسترد السيراميك تكلفته من الصيانة الأقل وقيمة إعادة البيع المحفوظة — قبل حتى حساب الوقت الموفَّر في كل غسلة.",
        },
      },
      {
        heading: {
          en: "Buy Genuine Autotriz Ceramic Coatings in Mesaimeer, Doha",
          ar: "اشترِ أطقم سيراميك Autotriz الأصلية في مسيمير، الدوحة",
        },
        body: {
          en: "ABK Trading & Service in Mesaimeer, Doha is the authorized Qatar distributor for Autotriz German nano-ceramic coatings, polishing compounds, and GrünesAuto pads. Order online or message us on WhatsApp at +974 30838355 with your vehicle model and year — we will recommend the right Autotriz ceramic kit ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}) or quote an installed PPF package for your car. Visit our showroom Saturday to Thursday, 10:00–13:00 and 16:00–22:00.",
          ar: "شركة ABK للتجارة والخدمات في مسيمير، الدوحة هي الموزع المعتمد في قطر لطلاءات النانو سيراميك الألمانية Autotriz ومركبات التلميع وإسفنجات GrünesAuto. اطلب عبر الموقع أو راسلنا على واتساب +974 30838355 بطراز سيارتك وسنوصيك بطقم السيراميك المناسب ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}}) أو بعرض سعر تركيب أفلام الحماية PPF. تفضل بزيارة معرضنا من السبت إلى الخميس، 10:00–13:00 و16:00–22:00.",
        },
      },
    ],
    relatedProducts: [
      "autotriz-revo-ceramic-coating",
      "autotriz-ion-plus-ceramic-coating",
      "autotriz-3d-matrix-ultra",
      "autotriz-3d-matrix-hybrid",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Genuine German Ceramic Kits", ar: "أطقم سيراميك ألمانية أصلية" },
      title: {
        en: "Buy Autotriz Nano-Ceramic Kits Direct in Doha ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}})",
        ar: "اشترِ أطقم النانو سيراميك الألمانية Autotriz مباشرة في الدوحة ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}})",
      },
      body: {
        en: "Whether you supply your own detailer or run a studio, get 100% genuine German Autotriz REVO +15 ({{price:autotriz-revo-ceramic-coating}}), ION+ +15 ({{price:autotriz-ion-plus-ceramic-coating}}), or 3D Matrix Ultra/Hybrid 9H ({{range:autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}) from ABK's Mesaimeer showroom.",
        ar: "سواء كنت تزود مركز التلميع أو تطبق بنفسك، احصل على أطقم السيراميك الألمانية الأصلية Autotriz REVO +15 ({{price:autotriz-revo-ceramic-coating|latn}}) وION+ +15 ({{price:autotriz-ion-plus-ceramic-coating|latn}}) و3D Matrix Ultra/Hybrid 9H ({{range:autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}}) مباشرة من معرض ABK في مسيمير.",
      },
      primaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20would%20like%20to%20order%20an%20Autotriz%20Ceramic%20Coating%20kit%20in%20Qatar.",
      primaryLabel: { en: "Order Kit on WhatsApp (+974 3083 8355)", ar: "اطلب الطقم عبر واتساب" },
      primaryExternal: true,
      secondaryHref: "/b2c/categories/ceramic",
      secondaryLabel: { en: "Browse All Ceramic Coatings", ar: "تصفح جميع أطقم السيراميك" },
    },
    faqs: [
      {
        q: {
          en: "How much does ceramic coating cost in Qatar for a medium-size SUV?",
          ar: "كم تكلفة الطلاء السيراميكي في قطر لسيارات الدفع الرباعي المتوسطة (SUV)؟",
        },
        a: {
          en: "By ABK's estimate of Doha studio quotes, a full 9H ceramic coating package (including decontamination wash, machine polish, and multi-layer coating) for a medium SUV (such as a Toyota Prado, Jetour T2, Porsche Cayenne, or Range Rover Sport) typically costs QAR 1,200 to QAR 2,500. Sedans range from QAR 800 to QAR 1,800, and large 4x4s (Land Cruiser, Patrol, Yukon) range from QAR 1,600 to QAR 3,200+. If you buy the genuine German Autotriz ceramic kit directly from ABK in Mesaimeer, 50ml kits cost {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating}} (REVO +15 / ION+ +15) to {{range:autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}} (3D Matrix Ultra / Hybrid 9H).",
          ar: "بحسب تقدير ABK لأسعار مراكز الدوحة، تتراوح تكلفة باقة النانو سيراميك 9H الكاملة (شاملة الغسيل التفصيلي والتلميع الآلي) لسيارة SUV متوسطة (مثل تويوتا برادو، جيتور T2، بورش كايين، أو رينج روفر سبورت) بين 1,200 و2,500 ريال قطري. وتتراوح للسيدان بين 800 و1,800 ر.ق، وللدفع الرباعي الكبير (لاند كروزر وباترول) بين 1,600 و3,200+ ر.ق. وعند شراء طقم السيراميك الألماني الأصلي Autotriz مباشرة من معرض ABK في مسيمير يبلغ سعر الطقم (50 مل) من {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating|latn}} (REVO +15 / ION+ +15) إلى {{range:autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}} (3D Matrix Ultra / Hybrid 9H).",
        },
      },
      {
        q: {
          en: "Which Autotriz ceramic coating kit is best for Qatar's climate?",
          ar: "أي طقم سيراميك من Autotriz هو الأفضل لمناخ قطر؟",
        },
        a: {
          en: "Autotriz 3D Matrix Ultra (50ml kit: {{price:autotriz-3d-matrix-ultra}}) and Autotriz 3D Matrix Hybrid (50ml kit: {{price:autotriz-3d-matrix-hybrid}}) offer the highest crosslinking density and chemical/UV resistance for 50°C Gulf summers, while Autotriz REVO +15 (50ml: {{price:autotriz-revo-ceramic-coating}}) and ION+ +15 (50ml: {{price:autotriz-ion-plus-ceramic-coating}}) provide extreme hydrophobic water-beading to prevent hard-water mineral spots.",
          ar: "يوفر كل من Autotriz 3D Matrix Ultra (طقم 50 مل: {{price:autotriz-3d-matrix-ultra|latn}}) وAutotriz 3D Matrix Hybrid (طقم 50 مل: {{price:autotriz-3d-matrix-hybrid|latn}}) أعلى كثافة ترابط ومقاومة للأشعة فوق البنفسجية والحرارة، بينما يمنح Autotriz REVO +15 وION+ +15 (بسعر {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating|latn}}) عزلاً مائياً فائقاً يمنع تكون بقع الماء الكلسية.",
        },
      },
      {
        q: {
          en: "How long does 9H ceramic coating last in Doha?",
          ar: "كم يدوم الطلاء السيراميكي 9H في الدوحة؟",
        },
        a: {
          en: "Genuine German 9H ceramic coatings like Autotriz last 2 to 5 years in Qatar when washed with pH-balanced car shampoo (such as Autotriz Rich Foam Shampoo) rather than harsh alkaline degreasers.",
          ar: "يدوم الطلاء السيراميكي الألماني الأصلي بصلابة 9H مثل Autotriz من سنتين إلى 5 سنوات في قطر عند غسل السيارة بشامبو متوازن الحموضة (مثل Autotriz Rich Foam) وتجنب المواد الكيميائية القلوية الحارقة.",
        },
      },
    ],
    sources: [
      {
        label: { en: "ProDip Qatar: published ceramic coating service price (read 3 Nov 2026)", ar: "ProDip قطر: السعر المنشور لخدمة الطلاء السيراميكي (قُرئ 3 نوفمبر 2026)" },
        url: "https://prodip.qa/en/services/ceramic-coating",
      },
    ],
  },
  {
    slug: "remove-hard-water-spots-car-qatar",
    title: {
      en: "Hard Water Spots on Your Car in Qatar: How to Remove & Prevent Them (2026 Guide)",
      ar: "بقع الماء العسر على سيارتك في قطر: كيف تزيلها وتمنعها (دليل 2026)",
    },
    seoTitle: {
      en: "Remove Hard Water Spots from Your Car in Qatar (2026)",
      ar: "إزالة بقع الماء العسر من سيارتك في قطر (دليل 2026)",
    },
    description: {
      en: "Why Doha's desalinated water leaves white mineral spots on paint and glass, how to remove fresh and etched spots, and how ceramic coating prevents them.",
      ar: "لماذا يترك ماء الدوحة بقعاً كلسية بيضاء على طلاء السيارة وزجاجها، وكيف تزيل البقع الجديدة والمحفورة بأمان في قطر، وكيف تمنع عودتها.",
    },
    date: "2026-06-10",
    updated: "2026-12-22",
    readingTime: 5,
    category: "car-care",
    topics: ["shampoo", "polish", "ceramic", "interior"],
    keywords: {
      en: [
        "water spots car Qatar",
        "water spot remover car Qatar",
        "remove water spots car paint",
        "hard water marks Doha",
        "water spot remover Qatar",
      ],
      ar: ["بقع الماء على السيارة", "إزالة بقع الماء من طلاء السيارة قطر", "علامات الماء العسر الدوحة"],
    },
    sections: [
      {
        heading: {
          en: "Why Qatar's Water Spots Your Paint",
          ar: "لماذا يبقّع ماء قطر طلاء سيارتك",
        },
        body: {
          en: "Most of Qatar's municipal water comes from desalinated seawater and carries dissolved minerals. When a wet car dries in the sun — which in Doha can happen in minutes — the water evaporates but the minerals stay behind as white rings. Caught early, these deposits sit on top of the paint and wipe away with the right product. Left baking in 45°C sun through repeated wet-dry cycles, the minerals etch into the clear coat itself, leaving craters that no shampoo can remove. Sprinkler overspray and careless hose rinses that are left to air-dry are the most common causes Doha detailers see.",
          ar: "يأتي معظم ماء قطر البلدي من تحلية مياه البحر ويحمل أملاحاً ومعادن ذائبة. عندما تجف سيارة مبتلة تحت الشمس — وهو ما قد يحدث في الدوحة خلال دقائق — يتبخر الماء وتبقى المعادن على شكل حلقات بيضاء. إذا عولجت مبكراً، تكون هذه الرواسب فوق الطلاء وتُمسح بالمنتج المناسب. أما إن تُركت تُخبز تحت شمس 45 درجة عبر دورات بلل وجفاف متكررة، فإن المعادن تحفر في طبقة الكلير نفسها تاركةً فوهات لا يزيلها أي شامبو. رذاذ مرشات الري والشطف المهمل بالخرطوم المتروك ليجف بالهواء هما أكثر سببين تلاحظهما مراكز التلميع في الدوحة.",
        },
      },
      {
        heading: {
          en: "Removing Fresh Water Spots",
          ar: "إزالة بقع الماء الحديثة",
        },
        body: {
          en: "For spots that appeared in the last days or weeks, start gentle. Wash the car in shade with a pH-balanced shampoo such as Autotriz Rich Foam Shampoo, using plenty of foam to lubricate the surface. Dry immediately with a clean microfibre towel — never let the car air-dry. If white rings survive the wash, a dedicated detailing spray or a wash-and-wax product like Briller Wash and Wax applied with light pressure will dissolve mineral deposits that have not yet bonded. On glass, Briller Glass Cleaner cuts mineral film and restores clarity — important for night driving, where water-spotted windshields scatter oncoming headlights.",
          ar: "للبقع التي ظهرت خلال الأيام أو الأسابيع الأخيرة، ابدأ بلطف. اغسل السيارة في الظل بشامبو متوازن الحموضة مثل Autotriz Rich Foam مع رغوة وفيرة لتزليق السطح. وجفف فوراً بمنشفة مايكروفايبر نظيفة — لا تدع السيارة تجف بالهواء أبداً. إن بقيت الحلقات البيضاء بعد الغسيل، فإن بخاخ تلميع مخصصاً أو منتج غسيل وتشميع مثل Briller Wash and Wax مع ضغط خفيف سيذيب الرواسب المعدنية التي لم ترتبط بعد. وعلى الزجاج، يزيل Briller Glass Cleaner الطبقة المعدنية ويعيد الوضوح — وهو أمر مهم للقيادة الليلية حيث يشتت الزجاج المبقّع أضواء السيارات المقابلة.",
        },
      },
      {
        heading: {
          en: "Removing Etched Spots: When You Need Polish",
          ar: "إزالة البقع المحفورة: متى تحتاج إلى التلميع",
        },
        body: {
          en: "If a spot remains after chemical cleaning, the mineral has etched a physical crater into the clear coat, and the only fix is mechanical: polishing levels the surrounding clear coat down to the depth of the etching. Light etching responds to a finishing polish like Autotriz Ultimate Polish 302 ({{price:autotriz-ultimate-polish-302}}) on a GrünesAuto German foam pad (DA: {{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in}} | Rotary: {{range:grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in}}). Deeper mineral craters need a cutting compound such as Autotriz Extreme Cut 801 (1L: {{price:autotriz-extreme-cut-801}}) or Power Cut 701 (4L: {{price:autotriz-power-cut-701}}) followed by a finishing pass. ABK sells these compounds, polishes and pads at its Mesaimeer showroom but does not polish cars or correct paint, so use them yourself or hand them to your detailer.",
          ar: "إذا بقيت البقعة بعد التنظيف الكيميائي، فقد حفرت المعادن فوهة فعلية في طبقة الكلير، والحل الوحيد ميكانيكي: التلميع الذي يسوّي الكلير المحيط حتى عمق الحفر. الحفر الخفيف يستجيب لملمع تشطيب مثل Autotriz Ultimate Polish 302 (بسعر {{price:autotriz-ultimate-polish-302|latn}}) مع إسفنجة تلميع ألمانية GrünesAuto (أجهزة DA: {{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in|latn}} | أجهزة Rotary: {{range:grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in|latn}}). أما الضرر الأعمق فيحتاج مركب قطع مثل Autotriz Extreme Cut 801 (1 لتر: {{price:autotriz-extreme-cut-801|latn}}) أو Power Cut 701 (4 لتر: {{price:autotriz-power-cut-701|latn}}) تتبعه مرحلة تشطيب. تبيع ABK هذه المركبات والملمعات والإسفنجات في معرضها بمسيمير لكنها لا تلمّع السيارات ولا تصحّح الطلاء، فاستخدمها بنفسك أو سلّمها لمركز التلميع الذي تتعامل معه.",
        },
      },
      {
        heading: {
          en: "Prevention: Stop the Spots Coming Back",
          ar: "الوقاية: امنع عودة البقع",
        },
        body: {
          en: "Three habits eliminate most water spotting in Qatar. First, never let water dry on the car — towel-dry after every wash and avoid parking near irrigation sprinklers. Second, wash in the early morning or evening, in shade, so water does not flash-evaporate mid-wash. Third — and most effective — give the paint a sacrificial hydrophobic layer. A ceramic coating such as Autotriz REVO +15 ({{price:autotriz-revo-ceramic-coating}}) makes water bead and roll off before it can evaporate in place, and the slick surface releases any deposits that do form with a gentle wash. Owners who combine a ceramic coating or VTEK PPF with proper drying habits almost never see etched spots again.",
          ar: "ثلاث عادات تقضي على معظم بقع الماء في قطر. أولاً، لا تدع الماء يجف على السيارة أبداً — جففها بالمنشفة بعد كل غسيل وتجنب الوقوف قرب مرشات الري. ثانياً، اغسل في الصباح الباكر أو المساء وفي الظل، حتى لا يتبخر الماء فوراً أثناء الغسيل. ثالثاً — وهو الأكثر فاعلية — امنح الطلاء طبقة حماية طاردة للماء. الطلاء السيراميكي مثل Autotriz REVO +15 (بسعر {{price:autotriz-revo-ceramic-coating|latn}}) يجعل الماء يتكوّر وينزلق قبل أن يتبخر مكانه، والسطح الأملس يتخلى عن أي رواسب تتكون بغسلة لطيفة.",
        },
      },
      {
        heading: {
          en: "Everything You Need, In One Place in Doha",
          ar: "كل ما تحتاجه في مكان واحد في الدوحة",
        },
        body: {
          en: "ABK Trading & Service in Mesaimeer supplies the full chain of water-spot solutions: pH-balanced shampoos, glass cleaners, finishing polishes, cutting compounds, PVA drying towels ({{price:premium-chamois-leather-towel}}), and professional ceramic coatings. ABK supplies these detailing products and ceramic coatings as products only — we do not perform paint correction or apply ceramic coatings (our only installed service is PPF fitted at a partner centre in Doha). Message us on WhatsApp at +974 30838355 with a photo of your paint and we will recommend the exact product from our Doha range.",
          ar: "يوفر ABK للتجارة والخدمات في مسيمير سلسلة الحلول الكاملة لبقع الماء: شامبوهات متوازنة الحموضة، ومنظفات زجاج، وملمعات تشطيب، ومركبات قطع، ومناشف تجفيف PVA (بسعر {{price:premium-chamois-leather-towel|latn}})، وطلاءات سيراميكية احترافية. وتبيع ABK مستحضرات التلميع وطلاءات السيراميك كمنتجات فقط — لا نقدّم خدمة تصحيح الطلاء ولا تطبيق السيراميك (الخدمة الوحيدة التي نبيعها مع التركيب هي أفلام حماية الطلاء PPF لدى مركز شريك في الدوحة). راسلنا على واتساب +974 30838355 مع صورة لطلاء سيارتك وسنوصيك بالمنتج المناسب فوراً.",
        },
      },
    ],
    relatedProducts: [
      "autotriz-rich-foam-shampoo",
      "briller-glass-cleaner",
      "autotriz-ultimate-polish-302",
      "autotriz-revo-ceramic-coating",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Water Spot Removal & Prevention", ar: "إزالة ومنع بقع الماء الكلسية" },
      title: {
        en: "Remove Mineral Rings & Seal Your Paint Against Doha's Hard Water",
        ar: "أزل البقع الكلسية واحمِ طلاء سيارتك من ماء الدوحة العسر",
      },
      body: {
        en: "Send us a photo of your water spots on WhatsApp — we will recommend the exact Autotriz polish (from {{price:autotriz-ultimate-polish-302}}), GrünesAuto pad ({{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in}}), or REVO +15 nano-ceramic kit ({{price:autotriz-revo-ceramic-coating}}) sold in Mesaimeer.",
        ar: "أرسل صورة لبقع الماء على سيارتك عبر واتساب — وسنوصيك بملمع Autotriz المناسب (من {{price:autotriz-ultimate-polish-302|latn}}) أو طقم النانو سيراميك REVO +15 (بسعر {{price:autotriz-revo-ceramic-coating|latn}}) الذي يُباع في مسيمير.",
      },
      primaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20need%20a%20water%20spot%20remover%20or%20polish%20recommendation%20for%20my%20car%20in%20Qatar.",
      primaryLabel: { en: "Message Us on WhatsApp (+974 3083 8355)", ar: "تواصل عبر واتساب (+974 3083 8355)" },
      primaryExternal: true,
      secondaryHref: "/b2c/categories/polish",
      secondaryLabel: { en: "Browse Polishes & Compounds", ar: "تصفح المركبات والملمعات" },
    },
    faqs: [
      {
        q: {
          en: "How do I remove baked-on hard water spots from car paint in Qatar?",
          ar: "كيف أزيل بقع الماء العسر المطبوعة على طلاء السيارة في قطر؟",
        },
        a: {
          en: "Fresh mineral rings wash off with pH-balanced shampoo (Autotriz Nano Rich Foam) or Briller Glass Cleaner on windows. If Qatar's sun has baked the minerals into the clear coat, level the etching mechanically using Autotriz Ultimate Polish 302 ({{price:autotriz-ultimate-polish-302}}) with a GrünesAuto foam pad ({{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in,grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in}}), or Autotriz Extreme Cut 801 (1L: {{price:autotriz-extreme-cut-801}}) for deeper craters.",
          ar: "البقع الحديثة تُزال بشامبو متوازن الحموضة (Autotriz Nano Rich Foam) أو منظف الزجاج Briller للنوافذ. أما البقع المحفورة بفعل الشمس فتُعالج بالتلميع الآلي باستخدام Autotriz Ultimate Polish 302 (بسعر {{price:autotriz-ultimate-polish-302|latn}}) مع إسفنجة GrünesAuto (بسعر {{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in,grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in|latn}})، أو مركب القطع Extreme Cut 801 (1 لتر: {{price:autotriz-extreme-cut-801|latn}}) للبقع العميقة.",
        },
      },
      {
        q: {
          en: "Does ceramic coating prevent water spots in Doha?",
          ar: "هل يمنع الطلاء السيراميكي تكون بقع الماء في الدوحة؟",
        },
        a: {
          en: "Yes. Applying a hydrophobic nano-ceramic coating like Autotriz REVO +15 ({{price:autotriz-revo-ceramic-coating}}) or 3D Matrix Hybrid ({{price:autotriz-3d-matrix-hybrid}}) causes rinse water to bead and roll off before evaporating, preventing mineral rings from bonding to the clear coat.",
          ar: "نعم، تطبيق طبقة نانو سيراميك طاردة للماء مثل Autotriz REVO +15 (بسعر {{price:autotriz-revo-ceramic-coating|latn}}) أو 3D Matrix Hybrid (بسعر {{price:autotriz-3d-matrix-hybrid|latn}}) يجعل قطرات الماء تتكوّر وتنزلق قبل تبخرها، مما يمنع التصاق الأملاح بطبقة الكلير.",
        },
      },
      {
        q: {
          en: "What is the best towel for drying a car in Qatar without streaks?",
          ar: "ما أفضل منشفة لتجفيف السيارة في قطر بدون ترك أثر؟",
        },
        a: {
          en: "ABK sells high-absorbency PVA Synthetic Chamois Drying Towels ({{price:premium-chamois-leather-towel}}) and 40×40cm / 40×60cm 380 GSM microfibre towels ({{range:premium-microfiber-towel-60x40,edgeless-microfiber-towel}}) in Mesaimeer, Doha to absorb rinse water before it flash-dries.",
          ar: "توفر ABK مناشف التجفيف فائقة الامتصاص PVA Chamois (بسعر {{price:premium-chamois-leather-towel|latn}}) ومناشف المايكروفايبر الاحترافية 380 GSM (بسعر {{range:premium-microfiber-towel-60x40,edgeless-microfiber-towel|latn}}) في معرض مسيمير لتجفيف الماء فوراً قبل تبخره.",
        },
      },
    ],
  },
  {
    slug: "how-to-protect-car-from-qatar-heat",
    title: {
      en: "How to Protect Your Car and Its Paint from the Heat in Qatar",
      ar: "كيف تحمي سيارتك وطلاءها من الحرارة في قطر",
    },
    description: {
      en: "How to protect car paint from the heat in Qatar: shade, paint protection film, ceramic coating and the right washing, plus care for the cabin and tyres.",
      ar: "كيف تحمي طلاء سيارتك من الحرارة في قطر: الظل وفيلم حماية الطلاء والسيراميك والغسيل الصحيح، مع العناية بالمقصورة والإطارات.",
    },
    date: "2026-05-10",
    readingTime: 6,
    category: "car-care",
    topics: ["film", "ceramic", "dressing", "interior"],
    keywords: {
      en: ["car protection Qatar", "protect car from heat Doha", "car care tips Qatar", "sun damage car Qatar"],
      ar: ["حماية السيارة قطر", "حماية السيارة من الحرارة", "نصائح العناية بالسيارات"],
    },
    sections: [
      {
        heading: {
          en: "The Short Answer: Four Things That Protect Paint",
          ar: "الإجابة المختصرة: أربعة أمور تحمي الطلاء",
        },
        body: {
          en: "To protect car paint from the heat in Qatar: park in the shade, wash off dust, salt and bird droppings before they bake on, dry the car before water spots form, and add a protective layer. Paint protection film (PPF) is the strongest layer because it also takes stone chips and scratches. A ceramic coating costs less and makes washing easier, but it does not stop stone chips. Wax or sealant is the cheapest and needs topping up most often. On a new car, film on the front and a coating on the rest is a common middle way.",
          ar: "لحماية طلاء السيارة من الحرارة في قطر: اركن في الظل، واغسل الغبار والأملاح وفضلات الطيور قبل أن تجف على الطلاء، وجفّف السيارة قبل أن تتكوّن بقع الماء، وأضف طبقة حماية. فيلم حماية الطلاء (PPF) هو الطبقة الأقوى لأنه يتلقى أيضاً ضربات الحصى والخدوش. أما السيراميك فأقل تكلفة ويسهّل الغسيل لكنه لا يمنع ضربات الحصى. والشمع أو السيلانت هو الأرخص ويحتاج إلى تجديد أكثر. وللسيارة الجديدة، يُعد الجمع بين فيلم على المقدمة وسيراميك على بقية الطلاء حلاً وسطاً شائعاً.",
        },
      },
      {
        heading: {
          en: "What Qatar's Climate Does to a Car",
          ar: "ماذا يفعل مناخ قطر بالسيارة",
        },
        body: {
          en: "The average daily high in Doha is about 41°C in June, July and August, according to the World Meteorological Organization, and a car standing in the sun gets far hotter than the air. In an Arizona State University test on days above 38°C, dashboards averaged 69°C after one hour in the sun and 48°C in the shade. Strong sunlight slowly fades paint, rubber seals and dashboard plastics. Sand-laden wind, humidity and salty coastal air near places like Lusail and the Corniche add to the wear.",
          ar: "يبلغ متوسط الحرارة العظمى اليومية في الدوحة نحو 41 درجة مئوية في يونيو ويوليو وأغسطس وفق المنظمة العالمية للأرصاد الجوية، وتسخن السيارة الواقفة في الشمس أكثر من الهواء بكثير. ففي اختبار لجامعة ولاية أريزونا في أيام تجاوزت 38 درجة، بلغ متوسط حرارة لوحة القيادة 69 درجة بعد ساعة في الشمس و48 درجة في الظل. وتُبهت الشمس القوية الطلاء والأختام المطاطية وبلاستيك المقصورة مع الوقت، ويزيد من ذلك الهواء المحمّل بالرمل والرطوبة وملوحة البحر قرب مناطق مثل لوسيل والكورنيش.",
        },
      },
      {
        heading: {
          en: "Paint Protection Film (PPF): Your First Line of Defence",
          ar: "فيلم حماية الطلاء (PPF): خط الدفاع الأول",
        },
        body: {
          en: "Paint protection film is a transparent urethane layer applied over your car's factory paint. Films such as VORQN ARMOR and VTEK Weather Armor have a self-healing top layer: light scratches from sand and dust fade with heat from the sun. Unlike wax or sealant, PPF physically blocks rock chips, key scratches, and abrasion from desert sand. A full-body PPF installation protects the entire vehicle, while partial front and full-front packages cover the bumper, bonnet, fenders and mirrors — the areas most exposed to road debris on Qatar's highways. The installed VORQN and VTEK films ABK sells carry film warranties of 8 to 12 years by grade (VTEK ULTIMATE carries 15 years by special roll order).",
          ar: "فيلم حماية الطلاء هو طبقة يوريثان شفافة تُطبق فوق طلاء المصنع. تتميز أفلام مثل VORQN ARMOR وVTEK Weather Armor بطبقة علوية ذاتية المعالجة: تتلاشى الخدوش الخفيفة من الرمل والغبار بحرارة الشمس. على عكس الشمع أو مانع التسرب، يحجب PPF فعلياً رقائق الحصى وخدوش المفاتيح وتآكل الرمل الصحراوي. تركيب PPF للهيكل الكامل يحمي السيارة بالكامل، بينما تغطي باقات الواجهة الجزئية والواجهة الكاملة الصدام والكبوت والرفارف والمرايا — وهي المناطق الأكثر تعرضاً لحطام الطريق على طرق قطر السريعة. وتأتي أفلام VORQN وVTEK التي ترتّب ABK تركيبها بضمان للفيلم من 8 إلى 12 سنة حسب الفئة (ويحمل VTEK ULTIMATE ضمان 15 سنة بالطلب الخاص للرول).",
        },
      },
      {
        heading: {
          en: "Ceramic Coating: Hydrophobic Protection Against Dust and Water Spots",
          ar: "الطلاء السيراميكي: حماية طاردة للماء ضد الغبار وبقع الماء",
        },
        body: {
          en: "Ceramic coatings create a chemical bond with your car's factory clearcoat, forming a hard, hydrophobic layer. In Qatar, the primary benefit is water-spot prevention — tap water leaves white mineral deposits when it dries on hot paint. Water runs off a coated car more easily, so less of it dries in place and washing takes less effort. Autotriz 3D Matrix Ultra and Autotriz ION+ +15 Ceramic Coating are two kits stocked in Doha (ABK supplies Autotriz ceramic coatings as products only and does not apply them). Many car owners in Qatar combine partial front PPF (to block stone chips on high-impact zones) with Autotriz ceramic coating on the remaining unfilmed paintwork, while maintaining PPF panels with PPF-specific care such as Autotriz PPF Refresh.",
          ar: "تُنشئ الطلاءات السيراميكية رابطاً كيميائياً مع طبقة الكلير الأصلية لطلاء سيارتك، مكوّنةً طبقة صلبة طاردة للماء. في قطر، الفائدة الأساسية هي منع بقع الماء — ماء الصنبور يترك رواسب معدنية بيضاء عند جفافه على الطلاء الساخن. وينزلق الماء بسهولة أكبر عن السيارة المطلية بالسيراميك، فيجف قدر أقل منه عليها ويصبح الغسيل أسهل. ومن الأطقم المتوفرة في الدوحة Autotriz 3D Matrix Ultra وAutotriz ION+ +15 (تورّد ABK أطقم سيراميك Autotriz كمنتجات فقط ولا تقدّم خدمة تطبيقها). كثير من ملاك السيارات في قطر يجمعون بين تركيب PPF على الواجهة الجزئية وتطبيق النانو سيراميك Autotriz على باقي الطلاء غير المغلف، مع صيانة أسطح الفيلم بمنتج مخصص مثل Autotriz PPF Refresh.",
        },
      },
      {
        heading: {
          en: "Window Tinting: Heat Rejection and UV Blocking",
          ar: "تظليل النوافذ: رفض الحرارة وحجب الأشعة فوق البنفسجية",
        },
        body: {
          en: "A quality window film rejects part of the sun's heat before it enters the cabin, so the interior stays cooler and the air conditioning works less. How much depends on the film and its shade: compare the total solar energy rejected (TSER) figure on the maker's data sheet. Less heat and UV also slows fading of leather and dashboard trim. VTEK Solar Armor window films come in several VLT (visible light transmission) grades; Qatar's regulation limits tint film to the rear side doors with a permit, so check our window tinting rules guide before fitting. ABK supplies the window film rolls and fitting tools as products only; we do not install window tint.",
          ar: "يحجب فيلم النوافذ عالي الجودة جزءاً من حرارة الشمس قبل دخولها المقصورة، فتبقى أبرد ويقل الحمل على التكييف. وتعتمد النسبة على الفيلم ودرجته: قارن رقم إجمالي الطاقة الشمسية المحجوبة (TSER) في ورقة مواصفات الشركة المصنّعة. كما يبطئ تقليل الحرارة والأشعة فوق البنفسجية بهتان الجلد ولوحة القيادة. وتتوفر أفلام VTEK Solar Armor بدرجات متعددة من نفاذية الضوء المرئي (VLT)؛ وتقصر اللائحة في قطر فيلم التظليل على الأبواب الخلفية الجانبية بتصريح، فراجع دليل قوانين التظليل قبل التركيب. وتورّد ABK رولات أفلام التظليل وأدوات التركيب كمنتجات فقط دون خدمة تركيب.",
        },
      },
      {
        heading: {
          en: "Daily Car Care Tips for Doha Drivers",
          ar: "نصائح يومية للعناية بالسيارة لسائقي الدوحة",
        },
        body: {
          en: "Park in the shade whenever you can: in the Arizona State University test, the cabin reached about 47°C after an hour in the sun and about 38°C in the shade. Use a pH-balanced car shampoo like Autotriz Rich Foam Shampoo or Briller Wash and Wax to avoid stripping protective coatings. Wash every 7 to 10 days to prevent sand accumulation from scratching paint. Apply tyre dressing like Briller Quick Tyre Shine to prevent UV cracking of sidewalls. Use a quality glass cleaner to keep windshield clarity in dusty conditions. Consider a car fragrance like ABK Mashmom to keep the interior fresh despite the heat.",
          ar: "اركن في الظل كلما أمكن: ففي اختبار جامعة ولاية أريزونا بلغت حرارة المقصورة نحو 47 درجة بعد ساعة في الشمس ونحو 38 درجة في الظل. استخدم شامبو سيارات متوازن الحموضة مثل Autotriz Rich Foam أو Briller Wash and Wax لتجنب إزالة الطلاءات الحماية. اغسل كل 7 إلى 10 أيام لمنع تراكم الرمل من خدش الطلاء. ضع ملمع إطارات مثل Briller Quick Tyre Shine لمنع تشقق الجوانب بالأشعة فوق البنفسجية. استخدم منظف زجاج عالي الجودة للحفاظ على وضوح الزجاج الأمامي في ظروف الغبار. فكر في معطر سيارة مثل ABK مشموم للحفاظ على انتعاش المقصورة رغم الحرارة.",
        },
      },
    ],
    relatedProducts: [
      "vorqn-armor-ppf",
      "autotriz-3d-matrix-ultra",
      "vtek-window-tints",
      "briller-wash-and-wax",
    ],
    updated: "2027-01-01",
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Gulf Summer Protection Bundle", ar: "باقة الحماية الكاملة لصيف قطر" },
      title: {
        en: "Shield Your Car Against Heat, UV & Desert Sand in Doha",
        ar: "احمِ سيارتك من الحرارة والأشعة فوق البنفسجية ورمل الطرق في الدوحة",
      },
      body: {
        en: "Combine installed self-healing VORQN ARMOR film (from {{ppf:armor.front-end}}, fitted at a partner centre in Doha), VTEK Solar Armor window film rolls, and Autotriz nano-ceramic coating kits (from {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}; films and coatings sold as products only).",
        ar: "اجمع بين تركيب فيلم الحماية VORQN ARMOR ذاتي المعالجة (من {{ppf:armor.front-end|latn}} لدى مركز شريك في الدوحة) ورولات تظليل VTEK Solar Armor وأطقم النانو سيراميك Autotriz (من {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}}؛ تُباع الرولات والسيراميك كمنتجات فقط).",
      },
      primaryHref: "/b2c/ppf-installation",
      primaryLabel: { en: "Get Installed PPF Quote", ar: "احسب سعر تركيب PPF" },
      secondaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20want%20recommendations%20to%20protect%20my%20car%20from%20Qatar%20summer%20heat.",
      secondaryLabel: { en: "Ask on WhatsApp (+974 3083 8355)", ar: "تواصل عبر واتساب" },
    },
    faqs: [
      {
        q: {
          en: "What is the best way to protect a new car from Qatar's summer heat?",
          ar: "ما أفضل طريقة لحماية سيارة جديدة من حرارة صيف قطر؟",
        },
        a: {
          en: "Protect it in three layers: (1) paint protection film on the partial front or the full body (installed VORQN ARMOR from {{ppf:armor.front-end}} and {{ppf:armor.full-body}}) to stop highway stone chips and sand abrasion; (2) Autotriz German nano-ceramic coating (kits from {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}) to prevent hard-water spots and UV oxidation; and (3) VTEK Solar Armor nano-ceramic window film on the rear side doors, with the QR 20 Traffic Department permit, to cut infrared cabin heat without signal interference.",
          ar: "احمِها بثلاث طبقات: (1) فيلم حماية الطلاء على الواجهة الجزئية أو الهيكل الكامل (تركيب VORQN ARMOR من {{ppf:armor.front-end|latn}} و{{ppf:armor.full-body|latn}}) لمنع ضربات الحصى وسافي الرمل؛ (2) تطبيق النانو سيراميك الألماني Autotriz (من {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}} للطقم) لمنع بقع الماء الكلسية؛ (3) فيلم VTEK Solar Armor على الأبواب الخلفية الجانبية بتصريح إدارة المرور (20 ريالاً) لتقليل حرارة الأشعة تحت الحمراء داخل المقصورة دون التأثير على الإشارات.",
        },
      },
      {
        q: {
          en: "How often should I wash my car in Doha during summer?",
          ar: "كل كم يوم يجب غسل السيارة في الدوحة خلال الصيف؟",
        },
        a: {
          en: "Wash every 7 to 10 days in the shade during early morning or evening hours using a pH-balanced snow foam like Autotriz Rich Foam Shampoo, and towel-dry immediately with a PVA or 380 GSM microfibre towel so desalinated tap water never evaporates on hot paint.",
          ar: "يُنصح بغسل السيارة كل 7 إلى 10 أيام في الظل صباحاً أو مساءً باستخدام شامبو متوازن الحموضة مثل Autotriz Rich Foam، مع التجفيف الفوري بمنشفة مايكروفايبر 380 GSM أو PVA لمنع تبخر الماء المالح على الطلاء الساخن.",
        },
      },
      {
        q: {
          en: "How do I stop my tyres and plastic trim from fading in Qatar?",
          ar: "كيف أمنع تشقق الإطارات وبهتان البلاستيك الخارجي في قطر؟",
        },
        a: {
          en: "Apply a UV-blocking dressing like Briller Quick Tyre Shine after washing to keep rubber sidewalls supple, and use ABK Rejuvenate Plastic Restorer (Made in France, from {{min:abk-rejuvenate-plastic-restorer,abk-rejuvenate-plastic-restorer-250ml,abk-rejuvenate-plastic-restorer-350ml,abk-rejuvenate-plastic-restorer-500ml}}) to restore and seal faded exterior bumpers and trims.",
          ar: "استخدم ملمع الإطارات الواقي من الأشعة فوق البنفسجية Briller Quick Tyre Shine بعد الغسيل لحماية المطاط من التشقق، واستخدم مجدد البلاستيك الفرنسي ABK Rejuvenate (ابتداءً من {{min:abk-rejuvenate-plastic-restorer,abk-rejuvenate-plastic-restorer-250ml,abk-rejuvenate-plastic-restorer-350ml,abk-rejuvenate-plastic-restorer-500ml|latn}}) لاستعادة وحماية الصدامات والأجزاء البلاستيكية.",
        },
      },
    ],
    sources: [
      {
        label: { en: "World Meteorological Organization: climate averages for Doha", ar: "المنظمة العالمية للأرصاد الجوية: المعدلات المناخية للدوحة" },
        url: "https://worldweather.wmo.int/en/city.html?cityId=221",
      },
      {
        label: { en: "Arizona State University: how hot parked cars get in sun and shade (2018)", ar: "جامعة ولاية أريزونا: حرارة السيارات المتوقفة في الشمس والظل (2018)" },
        url: "https://news.asu.edu/20180516-discoveries-asu-study-hot-cars-can-hit-deadly-temperatures-within-one-hour",
      },
    ],
  },
  {
    slug: "ppf-vs-ceramic-coating-qatar",
    title: {
      en: "PPF vs Ceramic Coating: Which is Right for Your Car in Qatar?",
      ar: "PPF مقابل الطلاء السيراميكي: أيهما يناسب سيارتك في قطر؟",
    },
    seoTitle: {
      en: "PPF vs Ceramic Coating in Qatar: Which Is Better?",
      ar: "PPF مقابل الطلاء السيراميكي: أيهما يناسب سيارتك في قطر؟",
    },
    description: {
      en: "PPF helps protect paint from stone chips. Ceramic coating makes washing easier. Compare costs in Qatar and see when it makes sense to combine them.",
      ar: "يحمي فيلم PPF الطلاء من ضربات الحصى، ويسهّل السيراميك غسل السيارة. قارن التكلفة في قطر واعرف متى يناسبك الجمع بينهما.",
    },
    date: "2026-05-08",
    readingTime: 5,
    category: "comparison",
    topics: ["film", "ceramic"],
    keywords: {
      en: ["PPF vs ceramic coating", "PPF Doha", "ceramic coating Qatar", "paint protection Qatar"],
      ar: ["PPF مقابل سيراميك", "حماية الطلاء قطر", "سيراميك سيارات قطر"],
    },
    sections: [
      {
        heading: { en: "Which protection suits your driving?", ar: "أي حماية تناسب استخدامك للسيارة؟" },
        body: {
          en: "If you drive on Qatar’s highways and want to reduce stone chips, start with paint protection film (PPF) on the front bumper, bonnet and mirrors. If your priority is washing off dust more easily and keeping the paint glossy, choose ceramic coating. The clear urethane film absorbs small impacts. The thin ceramic coating repels water, but gravel can still chip the paint underneath.",
          ar: "إذا كنت تقود كثيراً على الطرق السريعة في قطر وتخشى ضربات الحصى، فابدأ بفيلم حماية الطلاء (PPF) على الصدام الأمامي والكبوت والمرايا. وإذا كانت أولويتك سهولة غسل الغبار والحفاظ على لمعان السيارة، فاختر طلاء السيراميك. يمتصّ فيلم اليوريثان الشفاف الصدمات الخفيفة، بينما تطرد طبقة السيراميك الرقيقة الماء وقد يصل أثر الحصى إلى الطلاء تحتها.",
        },
        table: {
          caption: {
            en: "PPF vs Ceramic Coating in Qatar — side-by-side comparison.",
            ar: "مقارنة سريعة بين فيلم حماية الطلاء (PPF) والطلاء السيراميكي في قطر.",
          },
          head: [
            { en: "Factor", ar: "المعيار" },
            { en: "Paint Protection Film (VTEK TPU)", ar: "فيلم حماية الطلاء (VTEK TPU)" },
            { en: "Nano-Ceramic Coating (Autotriz Germany)", ar: "النانو سيراميك (Autotriz الألماني)" },
          ],
          rows: [
            [
              { en: "Protection type", ar: "نوع الحماية" },
              { en: "Physical thermoplastic polyurethane (TPU) film", ar: "غشاء يوريثان فيزيائي شفاف (TPU)" },
              { en: "Liquid polysilazane / SiO2 chemical bond", ar: "طبقة بوليسيلازان كيميائية سائلة ترتبط بالكلير" },
            ],
            [
              { en: "Stone chips & highway sand", ar: "ضربات الحصى وسافي الرمل" },
              { en: "Yes — absorbs gravel impacts & sand abrasion", ar: "نعم — يمتص ضربات الحصى واحتكاك الرمل" },
              { en: "No — does not stop physical rock chips", ar: "لا — لا يوقف ضربات الحصى الفيزيائية" },
            ],
            [
              { en: "Self-healing swirl marks", ar: "معالجة الخدوش الخفيفة ذاتياً" },
              { en: "Yes — heat-activated self-healing top layer", ar: "نعم — طبقة علوية تلتئم بالحرارة" },
              { en: "No — resists wash marring but does not self-heal", ar: "لا — يقلل خدوش الغسيل لكنه لا يلتئم ذاتياً" },
            ],
            [
              { en: "Hard-water spots & UV", ar: "بقع الماء الكلسية والأشعة فوق البنفسجية" },
              { en: "High UV & stain barrier", ar: "عزل ممتاز للأشعة فوق البنفسجية والبقع" },
              { en: "Strong water beading and chemical resistance", ar: "طرد قوي للماء ومقاومة للمواد الكيميائية" },
            ],
            [
              { en: "Warranty / typical lifespan", ar: "الضمان / العمر الافتراضي" },
              { en: "8 to 12-year warranty on installed VORQN and VTEK films, by grade (15 years on special-order VTEK ULTIMATE rolls)", ar: "ضمان من 8 إلى 12 سنة لأفلام VORQN وVTEK المركَّبة حسب الفئة (و15 سنة لرولات VTEK ULTIMATE بالطلب الخاص)" },
              { en: "2 to 5 years with pH-neutral wash care", ar: "من سنتين إلى 5 سنوات مع الغسيل المتوازن" },
            ],
            [
              { en: "Published Doha price at ABK", ar: "السعر المعلن لدى ABK في الدوحة" },
              {
                en: `Installed from {{ppf:armor.front-end}} (partial front) / {{ppf:armor.full-body}} (full-body sedan)`,
                ar: `شامل التركيب من {{ppf:armor.front-end}} للواجهة الجزئية و{{ppf:armor.full-body}} للهيكل الكامل`,
              },
              {
                en: "{{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}} per 50 ml Autotriz kit (product only)",
                ar: "{{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}} لطقم Autotriz سعة 50 مل (المنتج فقط)",
              },
            ],
          ],
        },
      },
      {
        heading: { en: "PPF: Best for Physical Protection", ar: "PPF: الأفضل للحماية الفيزيائية" },
        link: {
          href: "/b2c/blog/ppf-cost-qatar",
          label: { en: "Compare PPF prices by vehicle and coverage", ar: "قارن أسعار الحماية حسب السيارة والتغطية" },
        },
        body: {
          en: "PPF excels at preventing physical damage that ceramic coating simply cannot stop. Rock chips from highway driving between Doha and Al Khor, door dings in tight parking lots, key scratches, and the constant micro-abrasion from sand particles — PPF handles all of these. Films such as VORQN ARMOR and VTEK Weather Armor have a self-healing top layer, so light scratches fade when the film warms up (and Qatar has plenty of heat). The installed VORQN and VTEK films ABK sells carry film warranties of 8 to 12 years by grade (15 years on special-order VTEK ULTIMATE rolls), and a professional installer can take the film off later. The downside is cost — full-body PPF installation is a significant investment, though partial front packages offer strong protection at a lower price point.",
          ar: "يتفوق PPF في منع الضرر الفيزيائي الذي لا يستطيع الطلاء السيراميكي إيقافه ببساطة. رقائق الحصى من القيادة على الطريق السريع بين الدوحة والخور، خدوش الأبواب في المواقف الضيقة، خدوش المفاتيح، والتآكل المستمر من جزيئات الرمل — PPF يتعامل مع كل هذا. وتتميز أفلام مثل VORQN ARMOR وVTEK Weather Armor بطبقة علوية ذاتية المعالجة، فتتلاشى الخدوش الخفيفة عندما يدفأ الفيلم (والحرارة متوفرة في قطر). وتحمل أفلام VORQN وVTEK التي ترتّب ABK تركيبها ضماناً للفيلم من 8 إلى 12 سنة حسب الفئة (و15 سنة لرولات VTEK ULTIMATE بالطلب الخاص)، ويمكن لمُركّب محترف إزالة الفيلم لاحقاً. الجانب السلبي هو التكلفة — تركيب PPF للهيكل الكامل استثمار كبير، لكن باقات الواجهة الجزئية توفر حماية ممتازة بسعر أقل.",
        },
      },
      {
        heading: { en: "Ceramic Coating: Best for Easy Maintenance", ar: "السيراميك: الأفضل لسهولة الصيانة" },
        body: {
          en: "Ceramic coating shines (literally) when it comes to everyday maintenance. The hydrophobic surface means water, dust, and dirt slide off instead of sticking — a major advantage in dusty Doha where cars get dirty within days of washing. Hard water spots from Doha's mineral-rich tap water are dramatically reduced because water beads and rolls off before evaporating. A ceramic-coated car is faster to wash, needs fewer washes, and maintains a deeper gloss. Products like Autotriz 3D Matrix Ultra provide 9H hardness and UV resistance formulated specifically for Gulf climates. Ceramic coatings typically last 2 to 5 years depending on the product and maintenance.",
          ar: "يتألق الطلاء السيراميكي (حرفياً) في الصيانة اليومية. السطح الطارد للماء يعني أن الماء والغبار والأوساخ تنزلق بدلاً من التمسك — ميزة كبيرة في الدوحة المتربة حيث تتسخ السيارات خلال أيام من الغسيل. تُقلل بقع الماء العسر من ماء الدوحة الغني بالمعادن بشكل كبير لأن الماء يتكور وينزلق قبل أن يتبخر. السيارة المطلية بالسيراميك أسرع في الغسيل، وتحتاج غسيلاً أقل، وتحافظ على لمعان أعمق. منتجات مثل Autotriz 3D Matrix Ultra توفر صلابة 9H ومقاومة للأشعة فوق البنفسجية مصممة خصيصاً لمناخ الخليج. تدوم الطلاءات السيراميكية عادةً من سنتين إلى 5 سنوات حسب المنتج والصيانة.",
        },
      },
      {
        heading: { en: "The Best of Both Worlds: PPF + Ceramic", ar: "الأفضل من العالمين: الجمع بين PPF والسيراميك" },
        body: {
          en: "Many car owners in Qatar combine both: film on the high-impact partial front or full front (in VORQN ARMOR from {{ppf:armor.front-end}} and {{ppf:armor.full-front}}), and an Autotriz German ceramic coating (kits {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}, product only) on the remaining unfilmed painted panels. For the filmed panels themselves, VTEK notes in its FAQ that standard silicone-based paint ceramics do not bond well to PPF; instead, maintain PPF with dedicated film-safe products such as Autotriz PPF Refresh (1L: {{price:autotriz-ppf-refresh-1l}}) and Autotriz Nano Rich Foam Shampoo (20L: {{price:autotriz-rich-foam-shampoo}}{{sale:autotriz-rich-foam-shampoo}} promo{{/sale}}). At ABK Trading & Service in Mesaimeer, we supply both installed VORQN{{in:VTEK}} and VTEK{{/in}} PPF packages and genuine German Autotriz products so every panel gets the right chemistry.",
          ar: "يجمع كثير من ملاك السيارات في قطر بين التقنيتين: فيلم حماية على الواجهة الجزئية المعرضة للحصى أو الواجهة الكاملة (بفيلم VORQN ARMOR من {{ppf:armor.front-end|latn}} و{{ppf:armor.full-front|latn}})، والنانو سيراميك الألماني Autotriz (أطقم {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}}، المنتج فقط) على باقي ألواح الطلاء غير المغلفة. أما الأسطح المغلفة بفيلم PPF فتوضح VTEK في أسئلتها الشائعة أن طلاءات السيراميك السيليكونية العادية لا تلتصق جيداً بالفيلم، لذا يُنصح بصيانتها بمنتجات مخصصة للأفلام مثل Autotriz PPF Refresh (1 لتر: {{price:autotriz-ppf-refresh-1l|latn}}) وشامبو Autotriz Nano Rich Foam. توفر ABK في مسيمير باقات تركيب أفلام VORQN{{in:VTEK}} وVTEK{{/in}} وأطقم Autotriz الألمانية الأصلية معاً.",
        },
      },
    ],
    relatedProducts: [
      "vorqn-armor-ppf",
      "autotriz-3d-matrix-ultra",
      "autotriz-3d-matrix-hybrid",
      "autotriz-ppf-refresh-1l",
    ],
    updated: "2027-01-02",
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Compare Installed PPF & German Ceramic", ar: "قارن بين تركيب PPF وأطقم السيراميك الألماني" },
      title: {
        en: "Get Partial Front VORQN ARMOR (from {{ppf:armor.front-end}}) + Autotriz Ceramic (from {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}})",
        ar: "احصل على حماية الواجهة الجزئية VORQN ARMOR (من {{ppf:armor.front-end|latn}}) + سيراميك Autotriz (من {{min:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}})",
      },
      body: {
        en: "Can't decide between PPF and ceramic coating? You can have both: VORQN ARMOR film on the front panels that take the stone chips, and genuine Autotriz ceramic on the rest of the body.",
        ar: "محتار بين PPF والسيراميك؟ يمكنك الجمع بينهما: فيلم VORQN ARMOR على ألواح الواجهة المعرضة للحصى، وسيراميك Autotriz الأصلي على باقي الهيكل.",
      },
      primaryHref: "/b2c/ppf-installation",
      primaryLabel: { en: "Build Installed PPF Quote", ar: "احسب سعر تركيب PPF" },
      secondaryHref: "/b2c/categories/ceramic",
      secondaryLabel: { en: "Shop Autotriz Ceramic Kits ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}})", ar: "تصفح أطقم سيراميك Autotriz" },
    },
    faqs: [
      {
        q: {
          en: "Is PPF or ceramic coating better for Qatar highways?",
          ar: "أيهما أفضل لطرق قطر السريعة: PPF أم الطلاء السيراميكي؟",
        },
        a: {
          en: "For physical protection against rock chips and blowing sand on highways like Al Shamal Road and Salwa Road, only Paint Protection Film (PPF) absorbs physical impacts. Ceramic coating does not stop stone chips, but it excels at preventing hard-water mineral spots, UV fading, and dust adhesion.",
          ar: "للحماية الفيزيائية من ضربات الحصى وسافي الرمل على الطرق السريعة مثل طريق الشمال وطريق سلوى، وحده فيلم الحماية (PPF) يمتص الصدمات الفيزيائية. أما الطلاء السيراميكي فلا يمنع ضربات الحصى، لكنه يتفوق في منع بقع الماء الكلسية والأكسدة والتصاق الغبار.",
        },
      },
      {
        q: {
          en: "Can you combine PPF and ceramic coating on the same car?",
          ar: "هل يمكن الجمع بين فيلم PPF والطلاء السيراميكي على نفس السيارة؟",
        },
        a: {
          en: "Yes. A practical setup is fitting VORQN ARMOR film on the high-impact front panels (from {{ppf:armor.front-end}} partial front or {{ppf:armor.full-front}} full front) and applying an Autotriz ceramic coating ({{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}} kit) on the unfilmed panels. On the PPF itself, VTEK recommends PPF-specific maintenance products such as Autotriz PPF Refresh ({{price:autotriz-ppf-refresh-1l}}) rather than standard silicone paint ceramics.",
          ar: "نعم. الحل العملي هو تركيب فيلم VORQN ARMOR على الواجهة الأمامية (من {{ppf:armor.front-end|latn}} للواجهة الجزئية أو {{ppf:armor.full-front|latn}} للواجهة الكاملة) وتطبيق سيراميك Autotriz (بسعر {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}} للطقم) على باقي الألواح غير المغلفة. أما سطح الفيلم نفسه فتوصي VTEK بصيانته بمنتجات مخصصة للأفلام مثل Autotriz PPF Refresh (بسعر {{price:autotriz-ppf-refresh-1l|latn}}) بدلاً من السيراميك السيليكوني العادي.",
        },
      },
      {
        q: {
          en: "How does the price of PPF compare to ceramic coating in Doha?",
          ar: "كيف يقارن سعر PPF بسعر الطلاء السيراميكي في الدوحة؟",
        },
        a: {
          en: "Installed VORQN ARMOR film (8-year film warranty) at ABK starts at {{ppf:armor.front-end}} for a partial front kit, {{ppf:armor.full-front}} for full front and {{ppf:armor.full-body}} for full body.{{in:VTEK}} VTEK PRO (10-year film warranty) starts at {{ppf:pro.front-end}}, {{ppf:pro.full-front}} and {{ppf:pro.full-body}}.{{/in}}{{out:VTEK}} VTEK films are temporarily out of stock in Qatar.{{/out}} By ABK's estimate, studio ceramic coating in Doha costs QAR 800–2,500, while genuine Autotriz ceramic kits sold directly at ABK's Mesaimeer showroom cost {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid}}.",
          ar: "يبدأ تركيب فيلم VORQN ARMOR (ضمان الفيلم 8 سنوات) لدى ABK من {{ppf:armor.front-end|latn}} للواجهة الجزئية و{{ppf:armor.full-front|latn}} للواجهة الكاملة و{{ppf:armor.full-body|latn}} للهيكل الكامل.{{in:VTEK}} ويبدأ VTEK PRO (ضمان الفيلم 10 سنوات) من {{ppf:pro.front-end|latn}} و{{ppf:pro.full-front|latn}} و{{ppf:pro.full-body|latn}}.{{/in}}{{out:VTEK}} أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}} بينما يتراوح تطبيق السيراميك في المراكز بحسب تقدير ABK بين 800 و2,500 ر.ق، وتُباع أطقم السيراميك الألماني الأصلي Autotriz مباشرة في معرض ABK بمسيمير بسعر {{range:autotriz-revo-ceramic-coating,autotriz-ion-plus-ceramic-coating,autotriz-3d-matrix-ultra,autotriz-3d-matrix-hybrid|latn}}.",
        },
      },
    ],
    sources: [
      {
        label: { en: "VTEK: warranty terms by film", ar: "VTEK: شروط الضمان حسب الفيلم" },
        url: "https://www.vtekfilms.com/warranty",
      },
      {
        label: { en: "VTEK FAQ: PPF care and ceramic coating compatibility", ar: "أسئلة VTEK الشائعة: العناية بالفيلم وتوافق الطلاء السيراميكي" },
        url: "https://www.vtekfilms.com/faq",
      },
    ],
  },
  {
    slug: "complete-guide-car-care-products-qatar",
    title: {
      en: "The Complete Guide to Car Care & Detailing Products in Qatar (Retail & Wholesale)",
      ar: "الدليل الشامل لمنتجات ومواد العناية وتلميع السيارات في قطر (تجزئة وجملة)",
    },
    seoTitle: {
      en: "Car Care & Detailing Products in Qatar: 2026 Guide",
      ar: "دليل منتجات العناية بالسيارات والتلميع في قطر 2026",
    },
    description: {
      en: "Where to buy car care & detailing supplies in Qatar: 20L car wash drums, German polishing compounds, PPF film and Autotriz nano-ceramic coatings.",
      ar: "كل ما تحتاج معرفته عن منتجات ومواد العناية وتلميع السيارات في قطر — من شامبوهات الغسيل وبراميل 20 لتر للمغاسل إلى أفلام حماية الطلاء PPF وسيراميك Autotriz في الدوحة.",
    },
    date: "2026-05-05",
    updated: "2027-01-01",
    readingTime: 7,
    category: "buying-guide",
    topics: ["shampoo", "polish", "tyre", "tools", "cleaners", "dressing"],
    keywords: {
      en: [
        "car care products Qatar",
        "car detailing material suppliers in Qatar",
        "car shampoo Doha",
        "car polish Qatar",
        "auto detailing products Qatar",
        "wholesale car wash supplies Qatar",
      ],
      ar: [
        "منتجات العناية بالسيارات قطر",
        "موردي مواد تلميع السيارات في قطر",
        "شامبو سيارات الدوحة",
        "ملمع سيارات قطر",
        "مواد غسيل السيارات بالجملة قطر",
      ],
    },
    sections: [
      {
        heading: { en: "Car Shampoos: The Foundation of Car Care", ar: "شامبوهات السيارات: أساس العناية الآمنة" },
        link: {
          href: "/b2c/categories/shampoo",
          label: { en: "Compare car shampoos and pack sizes", ar: "قارن أنواع شامبو السيارات وأحجام العبوات" },
        },
        body: {
          en: "A quality car shampoo is the most-used product in any detailing kit. In Qatar, you need a pH-balanced formula that cleans effectively without stripping wax, sealant, or ceramic coating protection. Autotriz Nano Rich Foam Shampoo (20L drum: {{price:autotriz-rich-foam-shampoo}}{{sale:autotriz-rich-foam-shampoo}} promo{{/sale}}{{sale:autotriz-rich-foam-shampoo}}, was {{was:autotriz-rich-foam-shampoo}}{{/sale}}; 1:80 dilution) produces thick, lubricating snow foam engineered to renew PPF and ceramic topcoats while lifting sand safely. Briller Wash & Wax (20L drum: {{price:briller-wash-and-wax}}{{sale:briller-wash-and-wax}} promo{{/sale}}{{sale:briller-wash-and-wax}}, was {{was:briller-wash-and-wax}}{{/sale}}; 1:50 dilution) combines cleaning and gloss protection in one step for commercial bays, while Insta Finish Wash & Wax (473 ml: {{price:insta-finish-wash-and-wax}}) gives home detailers a ready-portioned USA concentrate. All three are sold in Mesaimeer, Doha.",
          ar: "شامبو السيارات عالي الجودة هو المنتج الأكثر استخداماً في أي مجموعة عناية أو مغسلة سيارات. في قطر، تحتاج إلى تركيبة متوازنة الحموضة تنظف بفعالية دون إزالة الشمع أو طبقة النانو سيراميك. ينتج شامبو Autotriz Nano Rich Foam (برميل 20 لتر بسعر {{sale:autotriz-rich-foam-shampoo}}عرض {{/sale}}{{price:autotriz-rich-foam-shampoo|latn}}{{sale:autotriz-rich-foam-shampoo}} بدلاً من {{was:autotriz-rich-foam-shampoo|latn}}{{/sale}}؛ تخفيف 1:80) رغوة كثيفة تجدد طبقة PPF والسيراميك وترفع الرمل بأمان. ويجمع شامبو Briller Wash & Wax (برميل 20 لتر بسعر {{sale:briller-wash-and-wax}}عرض {{/sale}}{{price:briller-wash-and-wax|latn}}{{sale:briller-wash-and-wax}} بدلاً من {{was:briller-wash-and-wax|latn}}{{/sale}}؛ تخفيف 1:50) بين التنظيف والتشميع في خطوة واحدة، كما يُباع شامبو Insta Finish Wash & Wax الأمريكي (473 مل: {{price:insta-finish-wash-and-wax|latn}}) للعناية المنزلية في معرض ABK بمسيمير.",
        },
      },
      {
        heading: { en: "Polishing Compounds: Restoring Paint to Showroom Condition", ar: "مركبات التلميع وإسفنجات القص: استعادة الطلاء لحالة المعرض" },
        body: {
          en: "Qatar's sand and dust cause micro-scratches and swirl marks that dull paint over time. Polishing compounds remove these imperfections by levelling the clear coat. Autotriz Heavy Cut 901 ({{price:autotriz-heavy-cut-901}}) and Extreme Cut 801 (1L: {{price:autotriz-extreme-cut-801}}) are professional German cutting compounds that remove deep scratches, P1500 sanding marks, and severe oxidation. Autotriz Power Cut 701 (4L: {{price:autotriz-power-cut-701}}) and One Step Finish (4L: {{price:autotriz-one-step-finish}}) handle medium defects, while Autotriz Ultimate Polish 302 ({{price:autotriz-ultimate-polish-302}}) restores hologram-free clarity. Pair them with GrünesAuto 6-inch German foam pads (DA: {{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in}} | Rotary: {{range:grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in}} across Step 1, 2, 3) or the Autotriz 8-inch Single-Sided Wool Pad ({{price:autotriz-wool-pad-8in}}).",
          ar: "يتسبب رمل وغبار قطر في خدوش دقيقة ودوائر غسيل تُبهت لمعة الطلاء بمرور الوقت، وتزيل مركبات التلميع الاحترافية هذه العيوب عبر تسوية طبقة الكلير. يُعد Autotriz Heavy Cut 901 ({{price:autotriz-heavy-cut-901|latn}}) وExtreme Cut 801 (عبوة 1 لتر: {{price:autotriz-extreme-cut-801|latn}}) من أقوى مركبات القطع الألمانية لإزالة الخدوش العميقة والأكسدة، بينما يعالج Power Cut 701 (عبوة 4 لتر: {{price:autotriz-power-cut-701|latn}}) وOne Step Finish (عبوة 4 لتر: {{price:autotriz-one-step-finish|latn}}) العيوب المتوسطة، ويمنح ملمع التشطيب Autotriz Ultimate Polish 302 (بسعر {{price:autotriz-ultimate-polish-302|latn}}) لمعاناً خالياً من الهولوجرام مع إسفنجات GrünesAuto الألمانية مقاس 6 بوصة (أجهزة DA: {{range:grunes-auto-pad-step1-da-6in,grunes-auto-pad-step2-da-6in,grunes-auto-pad-step3-da-6in|latn}} | أجهزة Rotary: {{range:grunes-auto-pad-step1-rotary-6in,grunes-auto-pad-step2-rotary-6in,grunes-auto-pad-step3-rotary-6in|latn}}) أو وسادة الصوف المفردة من Autotriz مقاس 8 إنش ({{price:autotriz-wool-pad-8in|latn}}).",
        },
      },
      {
        heading: { en: "Tyre, Wheel, Trim and Interior Care", ar: "العناية بالإطارات والجنوط والبلاستيك والمقصورة" },
        link: {
          href: "/b2c/categories/dressing",
          label: { en: "Shop waxes and trim dressings", ar: "تسوّق الشمع ومنتجات العناية بالبلاستيك" },
        },
        body: {
          en: "Qatar's intense UV radiation degrades tyre rubber and exterior plastic trim, causing grey fading and sidewall cracking. Regular application of Briller Quick Tyre Shine (20L aqua-based drum: {{price:briller-quick-tyre-shine}}) or Getsun / Smart Car Tyre Shine aerosols ({{range:getsun-tire-shine,smart-car-tyre-foam}}) protects rubber against UV damage, while ABK Rejuvenate Plastic Restorer (Made in France, from {{price:abk-rejuvenate-plastic-restorer}} for 60ml up to {{price:abk-rejuvenate-plastic-restorer-500ml}} for 500ml) revives sun-bleached bumpers and trims for up to 6 months. For wheels and engine bays, Briller Alloy Rim Cleaner (20L: {{price:briller-alloy-rim-cleaner}}{{sale:briller-alloy-rim-cleaner}} promo{{/sale}}{{sale:briller-alloy-rim-cleaner}}, was {{was:briller-alloy-rim-cleaner}}{{/sale}}), Autotriz Hyper Wheel Cleaner (20L: {{price:autotriz-hyper-wheel-cleaner}}), Briller Heavy Duty Degreaser (20L: {{price:briller-heavy-duty-degreaser}}), and Getsun Engine Cleaner Foam Spray ({{price:getsun-foam-out-engine-degreaser}}) dissolve baked-on brake dust and grease.",
          ar: "تُتلف الأشعة فوق البنفسجية الشديدة في قطر مطاط الإطارات والأجزاء البلاستيكية الخارجية. يحمي ملمع الإطارات المائي Briller Quick Tyre Shine (برميل 20 لتر: {{price:briller-quick-tyre-shine|latn}}) وبخاخات Getsun وSmart Car (بسعر {{range:getsun-tire-shine,smart-car-tyre-foam|latn}}) الجوانب المطاطية من التشقق، بينما يعيد مجدد البلاستيك الفرنسي ABK Rejuvenate (من {{price:abk-rejuvenate-plastic-restorer|latn}} لعبوة 60 مل حتى {{price:abk-rejuvenate-plastic-restorer-500ml|latn}} لعبوة 500 مل) اللون الأصلي للصدامات الباهتة لمدة تصل إلى 6 أشهر. ولتنظيف الجنوط والمحركات، يزيل منظف الجنوط Briller Alloy Rim Cleaner (برميل 20 لتر بسعر {{sale:briller-alloy-rim-cleaner}}عرض {{/sale}}{{price:briller-alloy-rim-cleaner|latn}}{{sale:briller-alloy-rim-cleaner}} بدلاً من {{was:briller-alloy-rim-cleaner|latn}}{{/sale}}) وAutotriz Hyper Wheel Cleaner ({{price:autotriz-hyper-wheel-cleaner|latn}}) ومزيل الشحوم Briller Heavy Duty Degreaser ({{price:briller-heavy-duty-degreaser|latn}}) وبخاخ المحرك Getsun ({{price:getsun-foam-out-engine-degreaser|latn}}) أصعب تراكمات غبار الفرامل والزيوت.",
        },
      },
      {
        heading: {
          en: "Car Detailing Material Suppliers in Qatar (Wholesale & Retail in Doha)",
          ar: "موردو مواد ومستلزمات تلميع وغسيل السيارات في قطر (تجزئة وجملة)",
        },
        body: {
          en: "Whether you are searching for car detailing material suppliers in Qatar to equip a commercial car wash, a detailing studio, or your own garage, ABK Trading & Service in Mesaimeer, Doha lists 64 products (60 regular or special-order SKUs plus 4 upcoming VORQN LABS films) directly from authorized brand supply chains. Commercial workshops can order 20L chemical drums (Briller and Autotriz shampoos, APCs, degreasers, glass cleaners, wheel cleaners, and dressings from {{range:briller-glass-cleaner,briller-wash-and-wax,briller-multipurpose-cleaner,briller-quick-tyre-shine,briller-heavy-duty-degreaser,briller-alloy-rim-cleaner,briller-quick-dressing,autotriz-rich-foam-shampoo,autotriz-hyper-wheel-cleaner,autotriz-ppf-gel-20l}}), {{in:VTEK}}VTEK Weather Armor PPF{{/in}}{{out:VTEK}}VORQN ARMOR PPF{{/out}} and VTEK Solar Armor window film master rolls, high-pressure foam guns ({{price:autotriz-foam-gun}}), microfibre towels ({{range:premium-microfiber-towel-60x40,edgeless-microfiber-towel}}), and masking tapes ({{range:fast-masking-tape,fast-masking-tape-2inch}}) with fast delivery across Doha, Al Rayyan, Lusail, Al Wakrah, and Al Khor (confirmed per order on WhatsApp) or free Mesaimeer showroom pickup. Visit our Mesaimeer showroom Saturday to Thursday (10:00–13:00 and 16:00–22:00) or message +974 3083 8355 on WhatsApp.",
          ar: "سواء كنت تبحث عن موردي مواد تلميع وغسيل السيارات في قطر لتجهيز مغسلة سيارات تجارية أو مركز عناية وتلميع أو كراجك الخاص، تعرض شركة ABK للتجارة والخدمات في مسيمير، الدوحة 64 منتجاً (60 صنفاً معروضاً أو بالطلب الخاص إضافةً إلى 4 أفلام قادمة قريبًا من VORQN LABS) مباشرة من قنوات التوريد المعتمدة. يمكن للمراكز والمغاسل طلب براميل 20 لتر الاقتصادية (شامبوهات ومنظفات ومزيلات شحوم وملمعات Briller وAutotriz من {{range:briller-glass-cleaner,briller-wash-and-wax,briller-multipurpose-cleaner,briller-quick-tyre-shine,briller-heavy-duty-degreaser,briller-alloy-rim-cleaner,briller-quick-dressing,autotriz-rich-foam-shampoo,autotriz-hyper-wheel-cleaner,autotriz-ppf-gel-20l|latn|sep= إلى }})، {{in:VTEK}}ورولات أفلام الحماية والتظليل VTEK{{/in}}{{out:VTEK}}ورولات فيلم الحماية VORQN ARMOR وأفلام التظليل VTEK Solar Armor{{/out}}، ومسدسات الرغوة ({{price:autotriz-foam-gun|latn}})، ومناشف المايكروفايبر ({{range:premium-microfiber-towel-60x40,edgeless-microfiber-towel|latn}}) مع توصيل سريع لجميع مناطق الدوحة والريان ولوسيل والوكرة والخور (يُؤكَّد عبر واتساب) أو استلام مجاني من المعرض. تفضل بزيارة معرضنا في مسيمير أو تواصل عبر واتساب 30838355 974+.",
        },
      },
    ],
    relatedProducts: [
      "autotriz-rich-foam-shampoo",
      "briller-wash-and-wax",
      "autotriz-heavy-cut-901",
      "briller-quick-tyre-shine",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Retail & Wholesale Supply in Doha", ar: "توريد تجزئة وجملة في الدوحة" },
      title: {
        en: "Order 20L Car Wash Drums, German Compounds & Detailing Supplies Direct",
        ar: "اطلب براميل غسيل 20 لتر ومركبات التلميع الألمانية مباشرة من الموزع",
      },
      body: {
        en: "Visit ABK's Mesaimeer showroom for free pickup or order online for fast Qatar delivery — 64 listed products across VTEK, Autotriz, Briller, GrünesAuto, Insta Finish, Getsun, ABK and VORQN LABS.",
        ar: "تفضل بزيارة معرض ABK في مسيمير للاستلام المجاني أو اطلب عبر الموقع للتوصيل السريع داخل قطر — 64 منتجاً معروضاً من VTEK وAutotriz وBriller وGrünesAuto وInsta Finish وGetsun وABK وVORQN LABS.",
      },
      primaryHref: "/b2c/products",
      primaryLabel: { en: "Browse All Detailing Products", ar: "تصفح جميع منتجات العناية والتلميع" },
      secondaryHref: "/b2b/become-a-dealer",
      secondaryLabel: { en: "Apply for B2B Wholesale Account", ar: "تقدم بطلب حساب جملة B2B" },
    },
    faqs: [
      {
        q: {
          en: "Where can I buy wholesale car detailing and car wash materials in Qatar?",
          ar: "أين يمكنني شراء مواد تلميع وغسيل السيارات بالجملة في قطر؟",
        },
        a: {
          en: "ABK Trading & Service in Mesaimeer, Doha (Showroom no. 2, Building 70, Street 1306, Zone 56, +974 3083 8355) lists 64 retail and wholesale car care products (60 regular or special-order SKUs plus 4 upcoming VORQN LABS films) — including 20L Briller and Autotriz chemical drums ({{range:briller-glass-cleaner,briller-wash-and-wax,briller-multipurpose-cleaner,briller-quick-tyre-shine,briller-heavy-duty-degreaser,briller-alloy-rim-cleaner,briller-quick-dressing,autotriz-rich-foam-shampoo,autotriz-hyper-wheel-cleaner,autotriz-ppf-gel-20l}}), German polishing compounds, GrünesAuto foam pads, and {{in:VTEK}}VTEK PPF and window film rolls{{/in}}{{out:VTEK}}VORQN ARMOR PPF and VTEK window film rolls{{/out}}.",
          ar: "تعرض شركة ABK للتجارة والخدمات في مسيمير، الدوحة (معرض رقم 2، مبنى 70، شارع 1306، منطقة 56، +974 3083 8355) 64 منتجاً للتجزئة والجملة (60 صنفاً معروضاً أو بالطلب الخاص إضافةً إلى 4 أفلام قادمة قريبًا من VORQN LABS) — تشمل براميل 20 لتر من Briller وAutotriz (بسعر {{range:briller-glass-cleaner,briller-wash-and-wax,briller-multipurpose-cleaner,briller-quick-tyre-shine,briller-heavy-duty-degreaser,briller-alloy-rim-cleaner,briller-quick-dressing,autotriz-rich-foam-shampoo,autotriz-hyper-wheel-cleaner,autotriz-ppf-gel-20l|latn}})، ومركبات التلميع الألمانية، وإسفنجات GrünesAuto، {{in:VTEK}}ورولات أفلام الحماية والتظليل VTEK{{/in}}{{out:VTEK}}ورولات فيلم الحماية VORQN ARMOR وأفلام التظليل VTEK{{/out}}.",
        },
      },
      {
        q: {
          en: "Do you deliver car care products across Doha and Qatar?",
          ar: "هل يتوفر توصيل لمنتجات العناية بالسيارات في الدوحة وقطر؟",
        },
        a: {
          en: `Yes. Retail orders of ${formatQar(DELIVERY.freeThresholdQar, "en")} or more get free delivery across Doha, Al Rayyan, Lusail, Al Wakrah and Al Khor (a flat ${formatQar(DELIVERY.feeQar, "en")} below that). Orders of ${formatQar(DISCOUNT_ENTRY.minSubtotalQar, "en")} or more get ${DISCOUNT_ENTRY.percent}% off and orders of ${formatQar(DISCOUNT_TOP.minSubtotalQar, "en")} or more get ${DISCOUNT_TOP.percent}% off, applied automatically in the website cart. You can also collect for free from our Mesaimeer showroom Saturday to Thursday.`,
          ar: `نعم، تحصل طلبات التجزئة بقيمة ${formatNumber(DELIVERY.freeThresholdQar, "en")} ر.ق فأكثر على توصيل مجاني في الدوحة والريان ولوسيل والوكرة والخور (ورسوم توصيل ثابتة ${formatNumber(DELIVERY.feeQar, "en")} ر.ق لما دون ذلك). وتحصل الطلبات بقيمة ${formatNumber(DISCOUNT_ENTRY.minSubtotalQar, "en")} ر.ق فأكثر على خصم ${DISCOUNT_ENTRY.percent}% والطلبات بقيمة ${formatNumber(DISCOUNT_TOP.minSubtotalQar, "en")} ر.ق فأكثر على خصم ${DISCOUNT_TOP.percent}%، ويُطبَّق الخصم تلقائياً في سلة الموقع. كما يتوفر الاستلام المجاني من معرضنا في مسيمير من السبت إلى الخميس.`,
        },
      },
      {
        q: {
          en: "What 20L bulk chemical drums are sold for Qatar car washes?",
          ar: "ما هي براميل 20 لتر التي تُباع للمغاسل ومراكز التلميع في قطر؟",
        },
        a: {
          en: "ABK sells ten 20L workshop drums in Doha: Autotriz Nano Rich Foam Shampoo ({{price:autotriz-rich-foam-shampoo}}{{sale:autotriz-rich-foam-shampoo}} promo{{/sale}}), Autotriz Hyper Wheel Cleaner ({{price:autotriz-hyper-wheel-cleaner}}), Autotriz PPF Gel ({{price:autotriz-ppf-gel-20l}}), Briller Wash & Wax ({{price:briller-wash-and-wax}}{{sale:briller-wash-and-wax}} promo{{/sale}}), Briller Multipurpose Cleaner APC ({{price:briller-multipurpose-cleaner}}{{sale:briller-multipurpose-cleaner}} promo{{/sale}}), Briller Heavy Duty Degreaser ({{price:briller-heavy-duty-degreaser}}), Briller Alloy Rim Cleaner ({{price:briller-alloy-rim-cleaner}}{{sale:briller-alloy-rim-cleaner}} promo{{/sale}}), Briller Glass Cleaner ({{price:briller-glass-cleaner}}), Briller Quick Tyre Shine ({{price:briller-quick-tyre-shine}}), and Briller Quick Dressing ({{price:briller-quick-dressing}}).",
          ar: "توفر ABK عشرة براميل سعة 20 لتر في الدوحة: شامبو Autotriz Nano Rich Foam ({{sale:autotriz-rich-foam-shampoo}}عرض {{/sale}}{{price:autotriz-rich-foam-shampoo|latn}})، ومنظف الجنوط Autotriz Hyper Wheel Cleaner ({{price:autotriz-hyper-wheel-cleaner|latn}})، وجل الأفلام Autotriz PPF Gel ({{price:autotriz-ppf-gel-20l|latn}})، وشامبو Briller Wash & Wax ({{sale:briller-wash-and-wax}}عرض {{/sale}}{{price:briller-wash-and-wax|latn}})، والمنظف الشامل Briller APC ({{sale:briller-multipurpose-cleaner}}عرض {{/sale}}{{price:briller-multipurpose-cleaner|latn}})، ومزيل الشحوم القوي ({{price:briller-heavy-duty-degreaser|latn}})، ومنظف الجنوط Briller Alloy Rim Cleaner ({{sale:briller-alloy-rim-cleaner}}عرض {{/sale}}{{price:briller-alloy-rim-cleaner|latn}})، ومنظف الزجاج ({{price:briller-glass-cleaner|latn}})، وملمع الإطارات Quick Tyre Shine ({{price:briller-quick-tyre-shine|latn}})، وملمع البلاستيك والمقصورة Quick Dressing ({{price:briller-quick-dressing|latn}}).",
        },
      },
    ],
  },
  {
    slug: "best-ppf-installers-doha-qatar-guide",
    title: {
      en: "Where to Get PPF Installed in Doha: Published Prices and How to Choose (2027)",
      ar: "أين تركّب فيلم حماية الطلاء PPF في الدوحة؟ الأسعار المنشورة وكيف تختار (2027)",
    },
    seoTitle: {
      en: "Best PPF Installer in Doha? Published Prices Compared (2027)",
      ar: "أفضل مركز تركيب PPF في الدوحة؟ مقارنة الأسعار المنشورة 2027",
    },
    description: {
      en: "PPF prices that five Doha businesses publish, side by side: front end, full body, film and warranty. Plus what to check before you book. Read 1 January 2027.",
      ar: "أسعار PPF التي تنشرها خمس جهات في الدوحة جنباً إلى جنب: الواجهة والهيكل الكامل والفيلم والضمان، وما يجب التحقق منه قبل الحجز. قُرئت في 1 يناير 2027.",
    },
    date: "2026-10-04",
    updated: "2027-01-02",
    readingTime: 6,
    category: "buying-guide",
    topics: ["film"],
    keywords: {
      en: ["best PPF installer Doha", "PPF Qatar", "paint protection film Doha", "VTEK PPF price Qatar", "car PPF installation Qatar", "edge wrapping PPF Doha"],
      ar: ["أفضل تركيب حماية سيارات الدوحة", "مركز حماية سيارات قطر", "سعر تركيب PPF قطر", "أفلام حماية الطلاء الدوحة"],
    },
    sections: [
      {
        heading: {
          en: "Where to Get PPF Installed in Doha: Five Published Price Lists",
          ar: "أين تركّب PPF في الدوحة: خمس قوائم أسعار منشورة",
        },
        body: {
          en: "Wolf Car, Trust Car Care, White Crown Car Care, ProDip and ABK all publish a starting price for paint protection film in Doha. For a full-body sedan, the lowest published prices run from {{ppf:armor.full-body}} to QAR 6,999. The table shows what each one states on its own website, read on 1 January 2027. There is no single best installer: a low price means little until you know the film, the warranty and the coverage behind it. ABK publishes this guide and sells installed PPF too, so check every price at its source. Other shops quote on request. XPEL's own directory lists eight in Doha, including Concours Automotive, Dip Master and White Crown.",
          ar: "تنشر كل من Wolf Car وTrust Car Care وWhite Crown Car Care وProDip وABK سعراً ابتدائياً لتركيب فيلم حماية الطلاء في الدوحة. وتتراوح أقل الأسعار المنشورة للهيكل الكامل لسيارة سيدان بين {{ppf:armor.full-body|latn}} و6,999 ر.ق. يعرض الجدول ما تذكره كل جهة على موقعها، وقد قُرئ في 1 يناير 2027. لا يوجد مركز واحد هو الأفضل للجميع: فالسعر المنخفض لا يعني الكثير قبل أن تعرف الفيلم والضمان والتغطية. وABK هي ناشرة هذا الدليل وتبيع تركيب PPF أيضاً، لذا تحقق من كل سعر في مصدره. وتسعّر مراكز أخرى عند الطلب، ويضم دليل XPEL الرسمي ثمانية مراكز في الدوحة منها Concours Automotive وDip Master وWhite Crown.",
        },
        table: {
          caption: {
            en: "PPF prices published by five Doha businesses, read on 1 January 2027.",
            ar: "أسعار PPF التي تنشرها خمس جهات في الدوحة، قُرئت في 1 يناير 2027.",
          },
          head: [
            { en: "Installer", ar: "الجهة" },
            { en: "Front of the car, from", ar: "مقدمة السيارة، من" },
            { en: "Full body, from", ar: "الهيكل الكامل، من" },
            { en: "Film and warranty as stated", ar: "الفيلم والضمان كما ذُكرا" },
            { en: "Where it is fitted", ar: "مكان التركيب" },
          ],
          rows: [
            [
              { en: "ABK (publisher of this guide)", ar: "ABK (ناشرة هذا الدليل)" },
              { en: "Partial front {{ppf:armor.front-end}}, full front {{ppf:armor.full-front}}", ar: "الواجهة الجزئية {{ppf:armor.front-end|latn}} والواجهة الكاملة {{ppf:armor.full-front|latn}}" },
              { en: "{{ppf:armor.full-body}} sedan", ar: "{{ppf:armor.full-body|latn}} للسيدان" },
              { en: `VORQN ARMOR, ${armor.warrantyYears} years{{in:VTEK}}. VTEK PRO, ${pro.warrantyYears} years, is {{ppf:pro.full-body}} for the same full body{{/in}}`, ar: `VORQN ARMOR بضمان ${armor.warrantyYears} سنوات{{in:VTEK}}. وسعر VTEK PRO بضمان ${pro.warrantyYears} سنوات {{ppf:pro.full-body|latn}} للتغطية نفسها{{/in}}` },
              { en: "Approved partner centre in Doha", ar: "مركز شريك معتمد في الدوحة" },
            ],
            [
              { en: "Wolf Car", ar: "Wolf Car" },
              { en: "Full front QAR 1,699 sedan, QAR 1,999 SUV", ar: "الواجهة الكاملة 1,699 ر.ق للسيدان و1,999 ر.ق للدفع الرباعي" },
              { en: "QAR 4,999 sedan, QAR 5,999 SUV", ar: "4,999 ر.ق للسيدان و5,999 ر.ق للدفع الرباعي" },
              { en: "American or German film by package. No brand or warranty stated", ar: "فيلم أمريكي أو ألماني حسب الباقة. لا تُذكر العلامة ولا الضمان" },
              { en: "Bin Omran", ar: "بن عمران" },
            ],
            [
              { en: "Trust Car Care", ar: "Trust Car Care" },
              { en: "QAR 1,500 sedan, QAR 1,600 SUV", ar: "1,500 ر.ق للسيدان و1,600 ر.ق للدفع الرباعي" },
              { en: "QAR 5,500", ar: "5,500 ر.ق" },
              { en: "Brand not stated. 5 to 10 years by film", ar: "لا تُذكر العلامة. من 5 إلى 10 سنوات حسب الفيلم" },
              { en: "Salwa Road and Mawater City", ar: "طريق سلوى ومدينة مواتر" },
            ],
            [
              { en: "White Crown Car Care", ar: "White Crown Car Care" },
              { en: "QAR 2,500, with other services", ar: "2,500 ر.ق مع خدمات أخرى" },
              { en: "QAR 6,999, with other services. XPEL package QAR 8,999", ar: "6,999 ر.ق مع خدمات أخرى. باقة XPEL بسعر 8,999 ر.ق" },
              { en: "Its own CROWN ULTRA film, 10 years. XPEL, lifetime", ar: "فيلمها CROWN ULTRA بضمان 10 سنوات. XPEL بضمان مدى الحياة" },
              { en: "Al Luqta and the Industrial Area", ar: "اللقطة والمنطقة الصناعية" },
            ],
            [
              { en: "ProDip", ar: "ProDip" },
              { en: "No separate price", ar: "لا يوجد سعر منفصل" },
              { en: "Prices start at QAR 5,500, by coverage and car size", ar: "تبدأ الأسعار من 5,500 ر.ق حسب التغطية وحجم السيارة" },
              { en: "Neither stated", ar: "لم يُذكر أي منهما" },
              { en: "Doha", ar: "الدوحة" },
            ],
          ],
          source: {
            en: "Each business's own price page, linked under Sources.",
            ar: "صفحة الأسعار لدى كل جهة، وروابطها ضمن المصادر.",
          },
        },
      },
      {
        heading: {
          en: "Fitting Environment: Why the Bay Matters in Qatar",
          ar: "بيئة التركيب: لماذا يهم مكان العمل في قطر",
        },
        body: {
          en: "In Qatar's desert climate, airborne sand and fine dust are constant, and any speck trapped under the film stays there as a visible blemish. Applying film in an open bay makes that far more likely. Before you book, ask to see where your car will be fitted: an enclosed, clean, well-lit bay is a better sign than any marketing term. Ask to see recent work under strong light too, because dust specks and uneven edges show up there.",
          ar: "في مناخ قطر الصحراوي يتطاير الرمل والغبار الناعم باستمرار، وأي ذرة تُحتجز تحت الفيلم تبقى عيباً ظاهراً. وتركيب الفيلم في مكان مفتوح يزيد هذا الاحتمال كثيراً. قبل الحجز، اطلب رؤية المكان الذي ستُركَّب فيه سيارتك: المكان المغلق والنظيف والجيد الإضاءة علامة أفضل من أي عبارة تسويقية. واطلب أيضاً رؤية أعمال حديثة تحت إضاءة قوية، فذرات الغبار والحواف غير المنتظمة تظهر هناك.",
        },
      },
      {
        heading: {
          en: "Cutting Technology & Edge Wrapping: Protecting Panel Seams",
          ar: "تقنية القص ولف الحواف: حماية فواصل الألواح",
        },
        body: {
          en: "There are two common approaches in Doha: pre-cut kits and hand-finished, wrapped edges. Pre-cut patterns usually stop a little short of each panel's edge, which leaves a visible line that can collect dirt. Wrapping the film around an edge hides that line where the panel shape allows it, but it takes more skill and more film. Ask which method the installer uses on each panel, and whether any cutting is done on the car, since a blade on the panel puts your paint at risk.",
          ar: "هناك أسلوبان شائعان في الدوحة: القوالب الجاهزة ولف الحواف يدوياً. القوالب الجاهزة تتوقف عادةً قبل حافة اللوح بقليل، ما يترك خطاً ظاهراً قد يجمع الأوساخ. أما لف الفيلم حول الحافة فيخفي هذا الخط حيث يسمح شكل اللوح، لكنه يحتاج مهارة أكبر وفيلماً أكثر. اسأل المركز عن الأسلوب المستخدم لكل لوح، وهل يتم أي قص على السيارة نفسها، لأن الشفرة على اللوح تعرّض الطلاء للخطر.",
        },
      },
      {
        heading: {
          en: "Film Material: TPU vs Cheap PVC and TPH",
          ar: "مادة الفيلم: TPU مقابل PVC وTPH الرخيصة",
        },
        body: {
          en: "Not all paint protection films survive a Gulf summer. Cheap films made from PVC or hybrid TPH can yellow, harden and leave adhesive behind far sooner in Doha's heat, which makes removal risky for your paint. VTEK Weather Armor is a thermoplastic polyurethane (TPU) film, and VTEK backs it with a written warranty against manufacturing defects such as bubbling, cracking, peeling and fading. TPU is built to absorb gravel impacts on highways like Salwa Road and Al Shamal Road, and VTEK describes a self-healing top layer that closes light swirl marks. Ask any installer to name the film and show the warranty it comes with.",
          ar: "ليست كل أفلام حماية الطلاء قادرة على الصمود أمام صيف الخليج. الأفلام الرخيصة المصنوعة من PVC أو TPH قد تصفرّ وتتصلب وتترك بقايا لاصق في وقت أقرب بكثير تحت حرارة الدوحة، ما يجعل إزالتها خطراً على الطلاء. أما VTEK Weather Armor فهو فيلم من البولي يوريثان الحراري (TPU) وتدعمه VTEK بضمان مكتوب ضد عيوب التصنيع مثل الفقاعات والتشقق والتقشّر وبهتان اللون. وصُممت مادة TPU لامتصاص ضربات الحصى على طرق مثل سلوى والشمال، وتصف VTEK طبقة علوية ذاتية الإصلاح تعالج الخدوش الدائرية الخفيفة. اطلب من أي مركز أن يسمّي الفيلم ويعرض لك ضمانه.",
        },
      },
      {
        heading: {
          en: "Comparing Two Quotes Fairly",
          ar: "كيف تقارن بين عرضين بإنصاف",
        },
        body: {
          en: "Ask both installers for the same four things in writing: the exact film and its thickness, the panels covered, the warranty term and who stands behind it, and every extra in the price. White Crown's packages include services such as ceramic coating and window tint, and Trust Car Care confirms the price after a free inspection, so their figures do not compare directly with a film-only price. ABK's prices are fixed by car size and film, and include the film and the fitting.",
          ar: "اطلب من المركزين الأمور الأربعة نفسها كتابةً: اسم الفيلم بدقة وسماكته، والألواح المغطاة، ومدة الضمان ومن يقف خلفه، وكل إضافة يشملها السعر. فباقات White Crown تشمل خدمات مثل الطلاء السيراميكي وتظليل الزجاج، وتؤكد Trust Car Care السعر بعد فحص مجاني، لذا لا تُقارَن أرقامهما مباشرة بسعر يشمل الفيلم وحده. أما أسعار ABK فثابتة حسب حجم السيارة والفيلم، وتشمل الفيلم والتركيب.",
        },
      },
      {
        heading: {
          en: "Warranties in Writing: Film Guarantee vs Workmanship Cover",
          ar: "الضمانات المكتوبة: ضمان خامة الفيلم مقابل ضمان جودة التركيب",
        },
        body: {
          en: `A verbal warranty in the car care industry is unenforceable. When comparing installers, demand two separate written guarantees. First, the film warranty (at ABK, ${armor.warrantyYears} years for VORQN ARMOR and ${armorX.warrantyYears} for ARMOR X{{in:VTEK}}; ${pro.warrantyYears} years for VTEK PRO, ${proPlus.warrantyYears} for PRO PLUS and ${matte.warrantyYears} for MATTE and PRISM{{/in}}) against defects such as bubbling, cracking and peeling, with the job registered with the film's brand. Second, an explicit installer workmanship guarantee. ABK backs every installation with its own 12-month workmanship cover: if an edge lifts, a corner peels, or a bubble develops from slip-solution trapping, ABK corrects it at zero cost. Every job includes photos at drop-off and an ABK inspection at handover.`,
          ar: `الضمان الشفهي في قطاع العناية بالسيارات لا قيمة له عند حدوث مشكلة. عند مقارنة المراكز، اطلب ضمانين كتابيين منفصلين: الأول هو ضمان خامة الفيلم (لدى ABK: ${armor.warrantyYears} سنوات لفيلم VORQN ARMOR و${armorX.warrantyYears} سنوات لفيلم ARMOR X{{in:VTEK}}، و${pro.warrantyYears} سنوات لفيلم VTEK PRO و${proPlus.warrantyYears} سنة لفيلم PRO PLUS و${matte.warrantyYears} سنوات لفيلمي MATTE وPRISM{{/in}}) ضد عيوب مثل الفقاعات والتشقق والتقشّر، مع تسجيل العمل لدى علامة الفيلم. والضمان الثاني هو ضمان جودة التركيب؛ حيث تدعم ABK كل عملية تركيب بضمان تركيب خاص لمدة 12 شهراً: إذا ارتفعت أي حافة أو ظهرت فقاعة يعالجها المركز مجاناً. ويشمل كل تركيب صوراً للسيارة عند الاستلام وفحصاً من ABK عند التسليم.`,
        },
      },
    ],
    relatedProducts: [
      "vorqn-armor-ppf",
      "vorqn-armor-x-ppf",
      "vtek-ppf-weather-armor-pro",
      "vtek-ppf-weather-armor-pro-plus",
      "vtek-ppf-weather-armor-matte",
      "vtek-ppf-weather-armor-prism",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Approved PPF Installation in Doha", ar: "تركيب PPF معتمد في الدوحة" },
      title: {
        en: "Book Fixed-Price PPF Installation (From {{ppf:armor.front-end}})",
        ar: "احجز تركيب PPF بسعر ثابت (من {{ppf:armor.front-end|latn}})",
      },
      body: {
        en: `Every ABK installation uses genuine VORQN{{in:VTEK}} or VTEK{{/in}} film from our own distributor stock, with an ${INSTALLED_FILM_YEARS.min}–${INSTALLED_FILM_YEARS.max} year film warranty (by film), registration with the film's brand and a 12-month fitting guarantee.`,
        ar: `يتم كل تركيب لدى ABK بفيلم VORQN{{in:VTEK}} أو VTEK{{/in}} الأصلي من مخزوننا المباشر، مع ضمان للفيلم من ${INSTALLED_FILM_YEARS.min} إلى ${INSTALLED_FILM_YEARS.max} ${INSTALLED_FILM_YEARS.max <= 10 ? "سنوات" : "سنة"} حسب نوعه وتسجيل لدى علامة الفيلم وضمان تركيب لمدة 12 شهراً.`,
      },
      primaryHref: "/b2c/ppf-installation",
      primaryLabel: { en: "See Fixed Prices & Book Online", ar: "اعرف السعر الثابت واحجز أونلاين" },
      secondaryHref: "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20would%20like%20to%20book%20PPF%20installation%20in%20Doha.",
      secondaryLabel: { en: "Book via WhatsApp (+974 3083 8355)", ar: "احجز عبر واتساب" },
    },
    faqs: [
      {
        q: {
          en: "How can I tell if a Doha PPF installer is using genuine TPU instead of cheap PVC/TPH?",
          ar: "كيف أتأكد أن مركز تركيب PPF في الدوحة يستخدم TPU أصلي وليس PVC أو TPH رخيص؟",
        },
        a: {
          en: "Ask to see the physical roll box and lot number before installation, verify that the shop is an authorized installer for the brand, and ensure the film warranty (8 years on VORQN ARMOR, 10 on ARMOR\u00A0X{{in:VTEK}}, and 8 to 12 on installed VTEK films{{/in}}) is registered to your car. At ABK Trading & Service, the film comes directly from our own stock: we are an appointed VORQN distributor and VTEK's authorised distributor in Qatar.",
          ar: "اطلب رؤية صندوق الرول ورقم التشغيلة قبل التركيب، وتأكد من اعتماد المركز لدى العلامة التجارية وتسجيل ضمان الفيلم (8 سنوات لفيلم VORQN ARMOR و10 سنوات لفيلم ARMOR\u00A0X{{in:VTEK}}، ومن 8 إلى 12 سنة لأفلام VTEK المركَّبة{{/in}}) باسم سيارتك. في ABK يأتي الفيلم مباشرة من مخزوننا: نحن موزّع معتمد لأفلام VORQN والموزع المعتمد لأفلام VTEK في قطر.",
        },
      },
      {
        q: {
          en: "Does ABK wrap PPF edges around panels?",
          ar: "هل يتم لف حواف فيلم PPF للداخل عند التركيب لدى ABK؟",
        },
        a: {
          en: "Full-body packages cover every painted panel edge to edge. Where a panel's shape allows it, film can be wrapped around the edge; ask us on WhatsApp how your car's panels will be handled before you book.",
          ar: "تغطي باقات الهيكل الكامل كل لوح مطلي من الحافة إلى الحافة. وحيث يسمح شكل اللوح يمكن لف الفيلم حول الحافة؛ راسلنا على واتساب لمعرفة كيفية التعامل مع ألواح سيارتك قبل الحجز.",
        },
      },
      {
        q: {
          en: "What happens if an edge lifts after PPF installation?",
          ar: "ماذا يحدث إذا ارتفعت حافة الفيلم بعد التركيب؟",
        },
        a: {
          en: `Every ABK PPF installation includes an ABK inspection at handover and a written 12-month ABK fitting guarantee on top of the ${INSTALLED_FILM_YEARS.min} to ${INSTALLED_FILM_YEARS.max}-year film warranty (by film). Any edge lifting or slip-solution bubble is rectified free of charge.`,
          ar: `يشمل كل تركيب لدى ABK فحصاً من ABK عند التسليم وضمان تركيب كتابي لمدة 12 شهراً بالإضافة إلى ضمان الفيلم (من ${INSTALLED_FILM_YEARS.min} إلى ${INSTALLED_FILM_YEARS.max} ${INSTALLED_FILM_YEARS.max <= 10 ? "سنوات" : "سنة"} حسب الفيلم)، وتُعالج أي ملاحظة في الحواف مجاناً.`,
        },
      },
    ],
    sources: [
      {
        label: { en: "VTEK: warranty terms by film", ar: "VTEK: شروط الضمان حسب الفيلم" },
        url: "https://www.vtekfilms.com/warranty",
      },
      {
        label: { en: "White Crown Care: protection film prices", ar: "White Crown Care: أسعار أفلام الحماية" },
        url: "https://whitecrowncare.com/en/services/protection-film/",
      },
      {
        label: { en: "Trust Car Care: Doha PPF packages & starting prices", ar: "Trust Car Care: باقات وأسعار PPF في الدوحة" },
        url: "https://tcc.com.qa/en/services/ppf/",
      },
      {
        label: { en: "ProDip: PPF service and pricing", ar: "ProDip: خدمة PPF وأسعارها" },
        url: "https://prodip.qa/en/services/ppf",
      },
      {
        label: { en: "Wolf Car: PPF price list", ar: "Wolf Car: قائمة أسعار PPF" },
        url: "https://wolfcar.qa/en/services/ppf",
      },
      {
        label: { en: "XPEL: installers in Qatar", ar: "XPEL: مراكز التركيب في قطر" },
        url: "https://www.xpel.com/installers/Qatar/All/All",
      },
    ],
  },
  {
    slug: "matte-colored-ppf-qatar",
    title: {
      // Read unfilled by the sitemap and the guide lists, so no token here.
      en: `Matte & Colored PPF in Qatar: ${VTEK_OUT ? "" : "Prices, "}Finishes and Care (2026 Guide)`,
      ar: `فيلم PPF المطفي والملوّن في قطر: ${VTEK_OUT ? "التشطيبات" : "الأسعار والتشطيبات"} والعناية (دليل 2026)`,
    },
    seoTitle: {
      en: "Matte & Colored PPF in Qatar: {{in:VTEK}}Prices & Finishes{{/in}}{{out:VTEK}}Finishes & Care{{/out}} (2026)",
      ar: "PPF مطفي وملوّن في قطر: {{in:VTEK}}الأسعار والتشطيبات{{/in}}{{out:VTEK}}التشطيبات والعناية{{/out}} (2026)",
    },
    description: {
      en: `Matte & colored PPF in Qatar: {{in:VTEK}}installed VTEK MATTE from {{ppf:matte.front-end.sedan}} (partial front) to {{ppf:matte.full-body.sedan}} (full-body sedan), PRISM per car & warranty.{{/in}}{{out:VTEK}}finishes, warranty and care. VTEK MATTE and PRISM are temporarily out of stock in Qatar.{{/out}}`,
      ar: `فيلم الحماية المطفي والملوّن في قطر: {{in:VTEK}}تركيب VTEK MATTE من {{ppf:matte.front-end.sedan}} للواجهة الجزئية إلى {{ppf:matte.full-body.sedan}} للهيكل كاملاً (سيدان)، وPRISM بسعر لكل سيارة، والضمان.{{/in}}{{out:VTEK}}التشطيبات والضمان والعناية. فيلما VTEK MATTE وPRISM غير متوفرين مؤقتاً في قطر.{{/out}}`,
    },
    date: "2026-10-20",
    updated: "2027-01-02",
    readingTime: 5,
    category: "buying-guide",
    topics: ["film"],
    keywords: {
      en: ["matte PPF Qatar", "colored PPF Qatar", "satin PPF Doha", "matte paint protection film price Qatar", "VTEK MATTE", "VTEK PRISM", "color PPF Doha"],
      ar: ["PPF مطفي قطر", "PPF ملون قطر", "سعر حماية الطلاء المطفي الدوحة", "فيلم ساتان للسيارات قطر"],
    },
    sections: [
      {
        heading: {
          en: "{{in:VTEK}}Matte and Colored PPF Prices in Qatar at a Glance{{/in}}{{out:VTEK}}Can You Get Matte or Colored PPF in Qatar Now?{{/out}}",
          ar: "{{in:VTEK}}أسعار PPF المطفي والملوّن في قطر باختصار{{/in}}{{out:VTEK}}هل يتوفر PPF المطفي أو الملوّن في قطر الآن؟{{/out}}",
        },
        body: {
          en: `{{out:VTEK}}VTEK Weather Armor MATTE (satin TPU, ${matte.warrantyYears}-year warranty) and Weather Armor PRISM colour film (${prism.warrantyYears}-year warranty) are temporarily out of stock in Qatar, so ABK has no price or booking for them right now. VORQN MATTE and COLOR are coming soon to ABK. For protection today, clear gloss VORQN ARMOR is in stock and fitted at an approved centre in Doha, from {{ppf:armor.front-end.sedan}} for a partial front and {{ppf:armor.full-body.sedan}} for a full-body sedan. Message us on WhatsApp (+974 3083 8355) to ask when matte or colour film is available.{{/out}}{{in:VTEK}}These are ABK's fixed installed prices for genuine VTEK Weather Armor MATTE (satin TPU, ${matte.warrantyYears}-year warranty), as of ${PRICES_AS_OF}: partial front kit from {{ppf:matte.front-end.sedan}}, full front from {{ppf:matte.full-front.sedan}} and full body from {{ppf:matte.full-body.sedan}} for a sedan or coupe. Mid SUVs, large SUVs, pickups and sports cars cost more (table below). Colour film — Weather Armor PRISM, ${prism.warrantyYears}-year warranty — is priced per car because colour, coverage and panel count vary: send the car and the colour on WhatsApp for a fixed quote. Every price includes the film, fitting at a VTEK-authorised centre in Doha, NFC e-Warranty registration and ABK's 12-month workmanship cover.{{/in}}`,
          ar: `{{out:VTEK}}فيلما VTEK Weather Armor MATTE (TPU ساتان، ضمان ${matte.warrantyYears} سنوات) وWeather Armor PRISM الملوّن (ضمان ${prism.warrantyYears} سنوات) غير متوفرين مؤقتاً في قطر، لذا لا يتوفر لدى ABK سعر أو حجز لهما حالياً. ويتوفر فيلما VORQN MATTE وCOLOR قريباً لدى ABK. ولحماية سيارتك اليوم، يتوفر فيلم VORQN ARMOR الشفاف اللامع من مخزوننا مع التركيب في مركز معتمد في الدوحة، من {{ppf:armor.front-end.sedan}} للواجهة الجزئية و{{ppf:armor.full-body.sedan}} للهيكل بالكامل لسيارة سيدان. راسلنا عبر واتساب (+974 3083 8355) لتسأل عن موعد توفّر الفيلم المطفي أو الملوّن.{{/out}}{{in:VTEK}}هذه أسعار التركيب الثابتة لدى ABK لفيلم VTEK Weather Armor MATTE الأصلي (TPU ساتان، ضمان ${matte.warrantyYears} سنوات)، حتى ${PRICES_AS_OF}: الواجهة الجزئية من {{ppf:matte.front-end.sedan}} والواجهة الكاملة من {{ppf:matte.full-front.sedan}} والهيكل بالكامل من {{ppf:matte.full-body.sedan}} للسيدان والكوبيه، وتزيد الأسعار لسيارات SUV المتوسطة والكبيرة والبيك أب والسيارات الرياضية (انظر الجدول). أما الفيلم الملوّن Weather Armor PRISM (ضمان ${prism.warrantyYears} سنوات) فيُسعَّر لكل سيارة لأن اللون وحجم التغطية وعدد القطع تختلف — أرسل سيارتك واللون المطلوب عبر واتساب لتحصل على سعر ثابت. يشمل كل سعر الفيلم والتركيب في مركز معتمد من VTEK في الدوحة وتسجيل الضمان الإلكتروني NFC وضمان ABK للتركيب لمدة 12 شهراً.{{/in}}`,
        },
        ...(VTEK_OUT ? {} : { table: {
          caption: {
            en: "Installed VTEK Weather Armor MATTE prices (QAR).",
            ar: "أسعار تركيب فيلم VTEK Weather Armor MATTE (بالريال القطري).",
          },
          head: [
            { en: "Coverage", ar: "التغطية" },
            ...BODY_TYPES.map((b) => b.name),
          ],
          rows: (["front-end", "full-front", "full-body"] as const).map((cov) => [
            COVERAGES.find((c) => c.key === cov)!.name,
            ...BODY_TYPES.map((b) => ({
              en: `{{ppf:matte.${cov}.${b.key}}}`,
              ar: `{{ppf:matte.${cov}.${b.key}}}`,
            })),
          ]),
          source: {
            en: `Source: ABK fixed price list, updated ${PRICES_AS_OF}.`,
            ar: `المصدر: قائمة أسعار ABK الثابتة، آخر تحديث ${PRICES_AS_OF}.`,
          },
        } }),
      },
      {
        heading: {
          en: "What Matte PPF Does (and Doesn't Do)",
          ar: "ماذا يفعل PPF المطفي وما حدوده",
        },
        body: {
          en: `Matte PPF is a clear urethane film with a satin finish that sits over your paint. On gloss paint it turns the look satin without repainting or wrapping the car in vinyl, and it can be removed later to bring back the original gloss. On factory matte or frozen paint — which cannot be polished or corrected — it protects against the same stone chips, sand abrasion and wash marks that gloss film stops on gloss paint. VTEK MATTE has a self-healing satin top-coat that clears light scratches with heat, resists grime and keeps an even sheen. The limits are worth knowing: a matte surface cannot be polished or waxed for shine, it needs a matte-safe shampoo, and its ${matte.warrantyYears}-year warranty is shorter than the ${pro.warrantyYears}-year warranty on gloss PRO.`,
          ar: `فيلم PPF المطفي طبقة يوريثان شفافة بتشطيب ساتان تُركَّب فوق طلاء السيارة. على الطلاء اللامع يحوّل المظهر إلى ساتان دون إعادة طلاء السيارة أو تغليفها بفينيل، ويمكن إزالته لاحقاً لاستعادة اللمعان الأصلي. وعلى الطلاء المطفي من المصنع — الذي لا يمكن تلميعه أو تصحيحه — يحميه من الحصى وخدوش الرمل وآثار الغسيل كما يفعل الفيلم اللامع للطلاء اللامع. يتميز VTEK MATTE بطبقة ساتان ذاتية الالتئام تعالج الخدوش الخفيفة بالحرارة وتقاوم الأوساخ وتحافظ على لمعان موحّد. وحدوده واضحة: لا يُلمَّع السطح المطفي ولا يُشمَّع لزيادة اللمعان، ويحتاج شامبو مناسباً للأسطح المطفية، وضمانه (${matte.warrantyYears} سنوات) أقصر من ضمان PRO اللامع (${pro.warrantyYears} سنوات).`,
        },
      },
      {
        heading: {
          en: "Colored PPF (PRISM): Protection Plus a New Colour",
          ar: "الفيلم الملوّن (PRISM): حماية ولون جديد",
        },
        body: {
          en: "PRISM is a coloured TPU film that protects the paint like clear PPF while changing the colour. The range ABK lists is Gloss Piano Black, Matte Black, Nardo Grey, Metallic Blue, Pearl White and Satin Metals. Because it is a film and not paint, the factory finish stays underneath and the colour can be removed later. A colour change can affect the car's registration details, so check the Traffic Department's current rules (through Metrash) before you book — ABK cannot give legal advice. Clear film does not change the car's colour.",
          ar: "PRISM فيلم TPU ملوّن يحمي الطلاء مثل الفيلم الشفاف ويغيّر اللون في الوقت نفسه. الألوان المعروضة لدى ABK: أسود بيانو لامع، أسود مطفي، رمادي ناردو، أزرق ميتاليك، أبيض لؤلؤي ومعادن ساتان. وبما أنه فيلم وليس طلاءً، يبقى طلاء المصنع تحته ويمكن إزالة اللون لاحقاً. قد يؤثر تغيير لون السيارة على بيانات تسجيلها، فتأكد من أنظمة إدارة المرور الحالية (عبر مطراش) قبل الحجز، علماً أن ABK لا تقدم استشارات قانونية. أما الفيلم الشفاف فلا يغيّر لون السيارة.",
        },
      },
      {
        heading: {
          en: "Caring for Matte PPF in Qatar's Heat and Dust",
          ar: "العناية بالفيلم المطفي في حرارة قطر وغبارها",
        },
        body: {
          en: "Hand-wash with a pH-neutral, wax-free shampoo and a clean microfibre mitt, in the shade and on a cool panel rather than in direct sun. Rinse sand off before the mitt touches the surface. Avoid brush car washes, abrasive compounds, wax and gloss sprays — they leave shiny patches on a matte film. Remove bird droppings and fuel splashes quickly with water and a soft cloth. With a pressure washer, keep the nozzle away from the film edges. Follow the care sheet you receive at handover.",
          ar: "اغسل السيارة يدوياً بشامبو متعادل الحموضة وخالٍ من الشمع ومنشفة مايكروفايبر نظيفة، في الظل وعلى سطح بارد وليس تحت الشمس المباشرة. اشطف الرمل عن السطح قبل أن تلمسه المنشفة. تجنّب مغاسل الفرش الآلية والمعاجين الكاشطة والشمع وبخاخات اللمعان لأنها تترك بقعاً لامعة على الفيلم المطفي. أزل فضلات الطيور وتناثر الوقود سريعاً بالماء وقطعة قماش ناعمة. وعند الغسيل بالضغط العالي ابقَ بالفوهة بعيداً عن حواف الفيلم. واتبع ورقة العناية التي تُسلَّم لك عند الاستلام.",
        },
      },
      {
        heading: {
          en: "Matte, Gloss or Colour: Which Film Should You Choose?",
          ar: "مطفي أم لامع أم ملوّن: أي فيلم تختار؟",
        },
        body: {
          en: `Choose {{in:VTEK}}gloss PRO (${pro.warrantyYears}-year warranty) or PRO PLUS{{/in}}{{out:VTEK}}a clear gloss film such as VORQN ARMOR (${armor.warrantyYears}-year warranty) or ARMOR X (${armorX.warrantyYears}-year warranty){{/out}} when you want the paint to look exactly as it does now, only better protected{{in:VTEK}} — the gloss films carry the longer warranties of the installed range{{/in}}. Choose MATTE when you want a satin look or your car has factory matte paint. Choose PRISM only when you want a new colour. On a tighter budget, start with a partial front or full-front kit: the front of the car takes most of the stone chips on Qatar's highways.`,
          ar: `اختر {{in:VTEK}}PRO اللامع (ضمان ${pro.warrantyYears} سنوات) أو PRO PLUS{{/in}}{{out:VTEK}}فيلماً شفافاً لامعاً مثل VORQN ARMOR (ضمان ${armor.warrantyYears} سنوات) أو ARMOR X (ضمان ${armorX.warrantyYears} سنوات){{/out}} إذا أردت أن يبدو الطلاء كما هو الآن لكن بحماية أفضل{{in:VTEK}} — فالأفلام اللامعة هي الأطول ضماناً بين الأفلام المركَّبة{{/in}}. واختر MATTE إذا أردت مظهر الساتان أو كان طلاء سيارتك مطفياً من المصنع. واختر PRISM فقط إذا أردت لوناً جديداً. وإن كانت ميزانيتك محدودة فابدأ بالواجهة الجزئية أو الكاملة، إذ تتلقى مقدمة السيارة معظم ضربات الحصى على طرق قطر السريعة.`,
        },
      },
      {
        heading: {
          en: "{{in:VTEK}}Get a Fixed Matte PPF Price for Your Car{{/in}}{{out:VTEK}}Ask About Matte or Colour Film for Your Car{{/out}}",
          ar: "{{in:VTEK}}احصل على سعر ثابت للفيلم المطفي لسيارتك{{/in}}{{out:VTEK}}اسأل عن الفيلم المطفي أو الملوّن لسيارتك{{/out}}",
        },
        body: {
          en: `{{in:VTEK}}Use the quote builder on the PPF installation page, choose the MATTE film and your car size, and the installed price appears instantly. Or send the car and the finish you want on WhatsApp (+974 3083 8355). ${PPF_PAYMENT_TERMS.en}{{/in}}{{out:VTEK}}Send the car and the finish you want on WhatsApp (+974 3083 8355), and we will tell you when a matte or colour film is available.{{/out}}`,
          ar: `{{in:VTEK}}استخدم أداة التسعير في صفحة تركيب أفلام الحماية، واختر فيلم MATTE وحجم سيارتك ليظهر سعر التركيب فوراً. أو أرسل سيارتك والتشطيب المطلوب عبر واتساب (+974 3083 8355). ${PPF_PAYMENT_TERMS.ar}{{/in}}{{out:VTEK}}أرسل سيارتك والتشطيب المطلوب عبر واتساب (+974 3083 8355)، ونخبرك عند توفّر فيلم مطفي أو ملوّن.{{/out}}`,
        },
      },
    ],
    relatedProducts: [
      "vtek-ppf-weather-armor-matte",
      "vtek-ppf-weather-armor-prism",
      "vtek-ppf-weather-armor-pro",
      "vtek-ppf-weather-armor-pro-plus",
    ],
    alsoOn: ["vorqn-matte-ppf", "vorqn-color-ppf"],
    cta: PPF_INSTALL_CTA,
    ...(VTEK_OUT ? {} : { inlineCta: {
      badge: { en: "Matte PPF Price Calculator", ar: "حاسبة أسعار PPF المطفي" },
      title: {
        en: "See the Installed Price of VTEK MATTE for Your Car",
        ar: "اعرف سعر تركيب VTEK MATTE لسيارتك",
      },
      body: {
        en: "Pick your car size and coverage and the fixed installed price for the matte film appears instantly — no waiting for a callback.",
        ar: "اختر حجم سيارتك ومستوى التغطية ليظهر سعر التركيب الثابت للفيلم المطفي فوراً — دون انتظار اتصال.",
      },
      primaryHref: "/b2c/ppf-installation?film=matte#quote",
      primaryLabel: { en: "Open the Matte PPF Calculator", ar: "افتح حاسبة PPF المطفي" },
      secondaryHref:
        "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20would%20like%20a%20matte%20or%20colour%20PPF%20quote%20for%20my%20car.",
      secondaryLabel: { en: "Ask on WhatsApp (+974 3083 8355)", ar: "استفسر عبر واتساب" },
    } }),
    faqs: [
      {
        q: {
          en: "How much does matte PPF cost in Qatar?",
          ar: "كم سعر PPF المطفي في قطر؟",
        },
        a: {
          en: `{{in:VTEK}}At ABK, installed VTEK Weather Armor MATTE costs {{ppf:matte.full-body.sedan}} for a full-body sedan or coupe, {{ppf:matte.full-body.suv}} for a mid SUV and {{ppf:matte.full-body.large-suv}} for a large SUV, pickup or sports car. Full-front kits start at {{ppf:matte.full-front.sedan}} and partial front kits at {{ppf:matte.front-end.sedan}}.{{/in}}{{out:VTEK}}There is no fixed price right now: VTEK Weather Armor MATTE is temporarily out of stock in Qatar, and VORQN MATTE is coming soon to ABK. Message us on WhatsApp (+974 3083 8355) to ask when matte film is available.{{/out}}`,
          ar: `{{in:VTEK}}لدى ABK يبلغ سعر تركيب VTEK Weather Armor MATTE للهيكل بالكامل {{ppf:matte.full-body.sedan}} للسيدان والكوبيه، و{{ppf:matte.full-body.suv}} لسيارات SUV المتوسطة، و{{ppf:matte.full-body.large-suv}} لسيارات SUV الكبيرة والبيك أب والسيارات الرياضية. وتبدأ الواجهة الكاملة من {{ppf:matte.full-front.sedan}} والواجهة الجزئية من {{ppf:matte.front-end.sedan}}.{{/in}}{{out:VTEK}}لا يوجد سعر ثابت حالياً: فيلم VTEK Weather Armor MATTE غير متوفر مؤقتاً في قطر، ويتوفر VORQN MATTE قريباً لدى ABK. راسلنا عبر واتساب (+974 3083 8355) لتسأل عن موعد توفّر الفيلم المطفي.{{/out}}`,
        },
      },
      {
        q: {
          en: "Is matte PPF the same as a matte vinyl wrap?",
          ar: "هل PPF المطفي هو نفسه تغليف الفينيل المطفي؟",
        },
        a: {
          en: "No. A vinyl wrap is mainly cosmetic. Matte PPF is a thicker, self-healing urethane film built to take stone chips, sand abrasion and light scratches while giving a satin finish.",
          ar: "لا. تغليف الفينيل تجميلي في الأساس، أما PPF المطفي فهو فيلم يوريثان أسمك وذاتي الالتئام صُمم لتحمّل الحصى وخدوش الرمل والخدوش الخفيفة مع منحك تشطيب ساتان.",
        },
      },
      {
        q: {
          en: "How long does matte PPF last in Qatar?",
          ar: "كم يدوم PPF المطفي في قطر؟",
        },
        a: {
          en: `ABK supplies VTEK MATTE with an ${matte.warrantyYears}-year film warranty against defects such as bubbling, cracking, peeling and fading when fitted by an authorised installer. Gloss PRO carries ${pro.warrantyYears} years.{{out:VTEK}} Both are temporarily out of stock in Qatar.{{/out}}`,
          ar: `توفّر ABK فيلم VTEK MATTE بضمان ${matte.warrantyYears} سنوات للفيلم ضد عيوب مثل الفقاعات والتشقق والتقشّر وبهتان اللون عند تركيبه لدى مركز معتمد، بينما يحمل PRO اللامع ${pro.warrantyYears} سنوات.{{out:VTEK}} والفيلمان غير متوفرين مؤقتاً في قطر.{{/out}}`,
        },
      },
      {
        q: {
          en: "Can I put matte PPF on a gloss car and remove it later?",
          ar: "هل يمكن تركيب PPF مطفي على سيارة لامعة ثم إزالته لاحقاً؟",
        },
        a: {
          en: "Yes. Fitted over sound factory paint, the film can be removed by a professional to bring back the original gloss. Repainted panels or paint with a weak bond can lift when film is removed, so tell the installer if any panel has been resprayed.",
          ar: "نعم. عند تركيبه على طلاء المصنع السليم يمكن إزالته على يد مختص لاستعادة اللمعان الأصلي. أما الألواح المعاد طلاؤها أو الطلاء ضعيف الالتصاق فقد يرتفع عند إزالة الفيلم، لذا أخبر الفني إن كان أي لوح قد أُعيد رشّه.",
        },
      },
      {
        q: {
          en: "How do I wash a car with matte PPF?",
          ar: "كيف أغسل سيارة عليها PPF مطفي؟",
        },
        a: {
          en: "Hand-wash in the shade with a pH-neutral, wax-free shampoo and a clean microfibre mitt, rinse sand off first, and avoid wax, polish, gloss sprays, abrasive compounds and brush washes, which leave shiny patches on a matte finish.",
          ar: "اغسلها يدوياً في الظل بشامبو متعادل الحموضة وخالٍ من الشمع ومنشفة مايكروفايبر نظيفة، واشطف الرمل أولاً، وتجنّب الشمع والملمّعات وبخاخات اللمعان والمعاجين الكاشطة ومغاسل الفرش لأنها تترك بقعاً لامعة على التشطيب المطفي.",
        },
      },
      {
        q: {
          en: "Can I get colored PPF in Qatar and what does it cost?",
          ar: "هل يتوفر PPF ملوّن في قطر وكم سعره؟",
        },
        a: {
          en: "{{in:VTEK}}Yes — ABK installs VTEK Weather Armor PRISM colour film. It is priced per car, so send the car and the colour you want on WhatsApp (+974 3083 8355) for a fixed quote. Check the Traffic Department's rules on colour changes before booking.{{/in}}{{out:VTEK}}Not from ABK right now: VTEK Weather Armor PRISM colour film is temporarily out of stock in Qatar, and VORQN COLOR is coming soon. Message us on WhatsApp (+974 3083 8355) to ask when it is available. A colour change is priced per car. Check the Traffic Department's rules on colour changes before booking.{{/out}}",
          ar: "{{in:VTEK}}نعم — تركّب ABK فيلم VTEK Weather Armor PRISM الملوّن. ويُسعَّر لكل سيارة، فأرسل سيارتك واللون المطلوب عبر واتساب (+974 3083 8355) لتحصل على سعر ثابت. وتأكد من أنظمة إدارة المرور بشأن تغيير اللون قبل الحجز.{{/in}}{{out:VTEK}}ليس لدى ABK حالياً: فيلم VTEK Weather Armor PRISM الملوّن غير متوفر مؤقتاً في قطر، ويتوفر VORQN COLOR قريباً. راسلنا عبر واتساب (+974 3083 8355) لتسأل عن موعد توفّره. ويُسعَّر تغيير اللون لكل سيارة. وتأكد من أنظمة إدارة المرور بشأن تغيير اللون قبل الحجز.{{/out}}",
        },
      },
    ],
    sources: [
      {
        label: { en: "VTEK: Weather Armor MATTE & PRISM film specifications", ar: "VTEK: مواصفات أفلام Weather Armor MATTE وPRISM" },
        url: "https://www.vtekfilms.com/weather-armor",
      },
      {
        label: { en: "VTEK: warranty terms by film", ar: "VTEK: شروط الضمان حسب الفيلم" },
        url: "https://www.vtekfilms.com/warranty",
      },
      {
        label: { en: "VTEK NFC e-Warranty verification portal", ar: "بوابة التحقق من الضمان الإلكتروني VTEK NFC" },
        url: "https://nfc.vtekfilms.com/verify",
      },
    ],
  },
  {
    slug: "best-ppf-brands-qatar",
    title: {
      en: "Best PPF Brands in Qatar (2026): XPEL, 3M, STEK, SunTek, LLumar and VTEK Compared",
      ar: "أفضل علامات PPF في قطر (2026): مقارنة XPEL و3M وSTEK وSunTek وLLumar وVTEK",
    },
    seoTitle: {
      en: "Best PPF Brands in Qatar (2026): XPEL, 3M, STEK & More",
      ar: "أفضل علامات PPF في قطر 2026: XPEL و3M وSTEK وVTEK",
    },
    description: {
      en: "PPF brands compared for Qatar buyers: warranty terms, installer rules and what to ask about XPEL, 3M, STEK, SunTek, LLumar and VTEK, sourced from each maker.",
      ar: "مقارنة علامات فيلم حماية الطلاء لمشتري قطر: شروط الضمان واشتراطات المُركّب وما تسأل عنه، لـ XPEL و3M وSTEK وSunTek وLLumar وVTEK من مصادر الشركات المصنِّعة.",
    },
    date: "2026-10-20",
    updated: "2027-01-01",
    readingTime: 6,
    category: "buying-guide",
    topics: ["film"],
    keywords: {
      en: ["best PPF brands Qatar", "XPEL PPF Qatar", "3M PPF Qatar", "STEK PPF Qatar", "SunTek PPF Qatar", "LLumar PPF Qatar", "VTEK PPF", "PPF warranty comparison"],
      ar: ["أفضل علامات PPF قطر", "XPEL قطر", "3M PPF قطر", "STEK قطر", "مقارنة ضمان فيلم حماية الطلاء"],
    },
    sections: [
      {
        heading: {
          en: "How to Compare PPF Brands in Qatar",
          ar: "كيف تقارن علامات PPF في قطر",
        },
        body: {
          en: "Six brands dominate the conversation when Qatar car owners ask about paint protection film: XPEL, 3M, STEK, SunTek, LLumar and VTEK. A brand name alone does not tell you what you are buying. Compare four things in writing: the exact film line (each brand sells several), the warranty terms and what they cover, whether the warranty requires an authorised installer, and who will physically fit the film — installer skill decides edges, seams and cleanliness as much as the roll does. ABK distributes VORQN and VTEK in Qatar, so we have an interest in this comparison; every figure below is taken from the manufacturer's own pages, with the source shown in the table.",
          ar: "تتصدّر ستّ علامات حديث أصحاب السيارات في قطر عن فيلم حماية الطلاء: XPEL و3M وSTEK وSunTek وLLumar وVTEK. واسم العلامة وحده لا يخبرك بما تشتريه. قارن أربعة أمور كتابةً: خط الفيلم بدقة (فلكل علامة عدة خطوط)، وشروط الضمان وما يغطيه، وهل يشترط الضمان مُركّباً معتمداً، ومن سيركّب الفيلم فعلياً — فمهارة المُركّب تحدد جودة الحواف والوصلات والنظافة بقدر ما يحددها الفيلم نفسه. تُوزّع ABK علامتَي VORQN وVTEK في قطر، لذا فلنا مصلحة في هذه المقارنة؛ وكل رقم أدناه مأخوذ من صفحات الشركة المصنِّعة نفسها مع ذكر المصدر في الجدول.",
        },
      },
      {
        heading: {
          en: "Published Warranty Terms, Brand by Brand",
          ar: "شروط الضمان المنشورة، علامةً بعلامة",
        },
        body: {
          en: "The table lists the flagship gloss and matte lines as each manufacturer describes them on its own website, read on 20 October 2026. Manufacturers change terms and some publish different terms by region, so confirm the current wording with the installer before you pay.",
          ar: "يعرض الجدول الخطوط الرئيسية اللامعة والمطفية كما تصفها كل شركة على موقعها، وقد قُرئت بتاريخ 20 أكتوبر 2026. تغيّر الشركات شروطها وبعضها ينشر شروطاً مختلفة حسب المنطقة، لذا تأكد من الصياغة الحالية مع المُركّب قبل الدفع.",
        },
        table: {
          caption: {
            en: "Manufacturer-published PPF warranty terms, read 20 October 2026. XPEL, STEK, SunTek Ultra, LLumar and VTEK read again 1 January 2027.",
            ar: "شروط ضمان PPF كما نشرتها الشركات المصنِّعة، قُرئت بتاريخ 20 أكتوبر 2026، وأُعيدت قراءة XPEL وSTEK وSunTek Ultra وLLumar وVTEK في 1 يناير 2027.",
          },
          head: [
            { en: "Brand and film", ar: "العلامة والفيلم" },
            { en: "Published warranty", ar: "الضمان المنشور" },
            { en: "Installer requirement", ar: "اشتراط المُركّب" },
            { en: "Source", ar: "المصدر" },
          ],
          rows: [
            [
              { en: "XPEL ULTIMATE PLUS (gloss), STEALTH (satin)", ar: "XPEL ULTIMATE PLUS (لامع) وSTEALTH (ساتان)" },
              { en: "10 years — yellowing, cracking, blistering and delaminating", ar: "10 سنوات — الاصفرار والتشقق والانتفاخ والانفصال" },
              { en: "Only on professionally installed film; claims go through the authorised installer", ar: "فقط على الفيلم المُركَّب باحتراف؛ وتمر المطالبات عبر المُركّب المعتمد" },
              { en: "xpel.com/warranty-information", ar: "xpel.com/warranty-information" },
            ],
            [
              { en: "3M Scotchgard Pro Series 200 (gloss and matte)", ar: "3M Scotchgard Pro Series 200 (لامع ومطفي)" },
              { en: "10 years — yellowing, bubbling and cracking", ar: "10 سنوات — الاصفرار والفقاعات والتشقق" },
              { en: "Qatar product page: professionally installed by 3M authorised installers", ar: "صفحة المنتج في قطر: تركيب احترافي لدى مُركّبين معتمدين من 3M" },
              { en: "3M Pro Series 200 brochure; 3m.com.qa product page", ar: "كتيّب 3M Pro Series 200؛ صفحة المنتج على 3m.com.qa" },
            ],
            [
              { en: "STEK DYNOshield, DYNOmatte", ar: "STEK DYNOshield وDYNOmatte" },
              { en: "10 years on the US site, or 12 with its Final Coat ceramic coating; 12 years, with conditions, on the global site", ar: "10 سنوات على الموقع الأمريكي، أو 12 سنة مع طلائها السيراميكي Final Coat؛ و12 سنة بشروط على الموقع العالمي" },
              { en: "Not stated; the global page says terms may vary by region", ar: "غير مذكور؛ وتذكر الصفحة العالمية أن الشروط قد تختلف حسب المنطقة" },
              { en: "stek-usa.com; stekautomotive.com", ar: "stek-usa.com؛ stekautomotive.com" },
            ],
            [
              { en: "SunTek Ultra, Ultra Matte; Reaction", ar: "SunTek Ultra وUltra Matte؛ وReaction" },
              { en: "Ultra: 10 years against cracking, bubbling or yellowing. Reaction: 12-year limited warranty", ar: "Ultra: 10 سنوات ضد التشقق والفقاعات والاصفرار. Reaction: ضمان محدود 12 سنة" },
              { en: "Sold and installed by professionals; “see dealer”", ar: "تُباع وتُركَّب عبر محترفين؛ «راجع الوكيل»" },
              { en: "suntekfilms.com", ar: "suntekfilms.com" },
            ],
            [
              { en: "LLumar Platinum; Valor", ar: "LLumar Platinum وValor" },
              { en: "Platinum: 10 years. Valor: limited 12-year warranty", ar: "Platinum: 10 سنوات. Valor: ضمان محدود 12 سنة" },
              { en: "“See dealer”", ar: "«راجع الوكيل»" },
              { en: "llumar.com", ar: "llumar.com" },
            ],
            [
              { en: "VTEK Weather Armor", ar: "VTEK Weather Armor" },
              { en: "ULTIMATE 15 years, PRO 10. From ABK in Qatar: MATTE 8, PRISM 8", ar: "ULTIMATE: 15 سنة، PRO: 10. لدى ABK في قطر: MATTE: 8، PRISM: 8" },
              { en: "Film professionally installed by authorised installers; roll checked through the NFC e-Warranty portal", ar: "فيلم يُركَّب باحتراف لدى مُركّبين معتمدين؛ ويُتحقق من الرول عبر بوابة الضمان الإلكتروني NFC" },
              { en: "vtekfilms.com/warranty", ar: "vtekfilms.com/warranty" },
            ],
          ],
        },
      },
      {
        heading: {
          en: "What the Warranty Numbers Do and Don't Tell You",
          ar: "ماذا تخبرك أرقام الضمان وماذا لا تخبرك",
        },
        body: {
          en: "Ten years is the common flagship warranty: it is what XPEL, 3M, SunTek Ultra, LLumar Platinum and STEK's US site publish. A few lines go to 12 years (SunTek Reaction, LLumar Valor, STEK's global site with conditions). VTEK's ULTIMATE line, at 15 years, is the longest warranty any of the six publishes for a standard film line, while VTEK PRO's 10 years matches the flagship tier of the others. A warranty is a promise about defects in the film, not a forecast of how long it will look new: manufacturer warranties typically exclude impact damage, accidents and improper care, and SunTek notes that its warranty is void over repainted or aftermarket paint. Only some brands publish a thickness — XPEL and STEK quote 8 mil on their product pages and STEK's DYNOmight is 10 mil — so do not choose on a thickness number alone.",
          ar: "عشر سنوات هي الضمان الشائع للخطوط الرئيسية: وهذا ما تنشره XPEL و3M وSunTek Ultra وLLumar Platinum وموقع STEK الأمريكي. وتصل بعض الخطوط إلى 12 سنة (SunTek Reaction وLLumar Valor وموقع STEK العالمي بشروط). أما خط VTEK ULTIMATE فبضمان 15 سنة هو الأطول بين ما تنشره العلامات الست لخط أفلام قياسي، بينما يطابق ضمان VTEK PRO البالغ 10 سنوات الفئة الرئيسية لدى الأخريات. والضمان وعدٌ بشأن عيوب في الفيلم لا توقّع لمدة بقائه جديداً: فضمانات الشركات المصنِّعة تستثني عادةً أضرار الصدمات والحوادث وسوء العناية، وتذكر SunTek أن ضمانها يسقط على الطلاء المعاد رشّه أو المعدَّل. ولا تنشر كل العلامات سماكة الفيلم — فـ XPEL وSTEK تذكران 8 مل في صفحات منتجاتهما وSTEK DYNOmight بسماكة 10 مل — لذا لا تختر بناءً على رقم السماكة وحده.",
        },
      },
      {
        heading: {
          en: "Where to Find Authorised Installers in Qatar",
          ar: "أين تجد مُركّبين معتمدين في قطر",
        },
        body: {
          en: "XPEL publishes an installer locator that lists eight Doha shops (xpel.com/installers/Qatar/All/All, read 1 January 2027). 3M, STEK, SunTek and LLumar each run their own locator or distributor map on their websites. For VTEK, ABK is the Qatar distributor — VTEK's contact page lists ABK's Mesaimeer showroom (vtekfilms.com/contact-us) — and ABK arranges the fitting at a VTEK-authorised centre in Doha{{out:VTEK}} (VTEK films are temporarily out of stock in Qatar){{/out}}; any roll's e-Warranty can be checked on nfc.vtekfilms.com/verify. ABK also distributes VORQN LABS films in Qatar and arranges the fitting at a VORQN-approved centre in Doha.",
          ar: "تنشر XPEL دليلاً للمُركّبين يضم ثمانية مراكز في الدوحة (xpel.com/installers/Qatar/All/All، قُرئ في 1 يناير 2027). وتوفّر 3M وSTEK وSunTek وLLumar دليلاً أو خريطة موزعين على مواقعها. وبالنسبة إلى VTEK فإن ABK هي الموزع في قطر — وتُدرج صفحة التواصل لدى VTEK معرض ABK في مسيمير (vtekfilms.com/contact-us) — وترتّب ABK التركيب لدى مركز معتمد من VTEK في الدوحة{{out:VTEK}} (أفلام VTEK غير متوفرة مؤقتاً في قطر){{/out}}؛ ويمكن التحقق من الضمان الإلكتروني لأي رول عبر nfc.vtekfilms.com/verify. كما توزّع ABK أفلام VORQN LABS في قطر وترتّب التركيب لدى مركز معتمد من VORQN في الدوحة.",
        },
      },
      {
        heading: {
          en: "Comparing Quotes Like for Like",
          ar: "مقارنة العروض على أساس متكافئ",
        },
        body: {
          en: `When you hold two quotes, line up the brand and exact film line, gloss or matte, the coverage (partial front, full front or full body) and which edges are wrapped, the written warranty and who issues it, the installer's own workmanship guarantee, and whether film removal or paint preparation is included. A cheaper quote that names no film line is not comparable. ABK's fixed installed prices for VORQN ARMOR start at {{ppf:armor.front-end}} for a partial front kit and {{ppf:armor.full-body.sedan}} for a full-body sedan{{in:VTEK}}, and for VTEK Weather Armor PRO at {{ppf:pro.front-end}} and {{ppf:pro.full-body.sedan}}, each{{/in}}{{out:VTEK}},{{/out}} with a 12-month ABK workmanship cover on top of the film warranty.`,
          ar: `عندما تحمل عرضين، قابِل بين العلامة وخط الفيلم بدقة، واللامع أو المطفي، والتغطية (واجهة جزئية أو كاملة أو هيكل كامل) وأي الحواف تُلَفّ، والضمان المكتوب ومن يُصدره، وضمان المُركّب لجودة عمله، وهل تُشمل إزالة الفيلم أو تجهيز الطلاء. والعرض الأرخص الذي لا يذكر خط الفيلم لا يصلح للمقارنة. تبدأ أسعار التركيب الثابتة لدى ABK لفيلم VORQN ARMOR من {{ppf:armor.front-end}} للواجهة الجزئية و{{ppf:armor.full-body.sedan}} للهيكل بالكامل لسيارة سيدان{{in:VTEK}}، ولفيلم VTEK Weather Armor PRO من {{ppf:pro.front-end}} و{{ppf:pro.full-body.sedan}}{{/in}}، مع ضمان تركيب من ABK لمدة 12 شهراً فوق ضمان الفيلم.`,
        },
      },
    ],
    relatedProducts: [
      "vorqn-armor-ppf",
      "vorqn-armor-x-ppf",
      "vtek-ppf-weather-armor-pro",
      "vtek-ppf-weather-armor-matte",
    ],
    cta: PPF_INSTALL_CTA,
    inlineCta: {
      badge: { en: "Installed VORQN and VTEK PPF", ar: "تركيب أفلام VORQN وVTEK" },
      title: {
        en: "See ABK's Fixed Installed Prices Before You Compare Quotes",
        ar: "اطّلع على أسعار ABK الثابتة قبل مقارنة العروض",
      },
      body: {
        en: "Pick your car size, coverage and film in the quote builder to see the exact installed price, then compare it with any other written quote.",
        ar: "اختر حجم سيارتك والتغطية والفيلم في أداة التسعير لتعرف سعر التركيب بدقة، ثم قارنه بأي عرض مكتوب آخر.",
      },
      primaryHref: "/b2c/ppf-installation#quote",
      primaryLabel: { en: "Open the PPF Price Calculator", ar: "افتح حاسبة أسعار PPF" },
      secondaryHref:
        "https://wa.me/97430838355?text=Hi%20ABK%2C%20I%20am%20comparing%20PPF%20brands%20and%20would%20like%20a%20quote%20for%20my%20car.",
      secondaryLabel: { en: "Ask on WhatsApp (+974 3083 8355)", ar: "استفسر عبر واتساب" },
    },
    faqs: [
      {
        q: {
          en: "Which PPF brand is best in Qatar?",
          ar: "ما أفضل علامة PPF في قطر؟",
        },
        a: {
          en: "There is no single best brand. XPEL, 3M, STEK, SunTek, LLumar and VTEK all publish a 10-year warranty on a flagship film. What separates one quote from another is the exact film line, the warranty conditions, who installs it and the installer's own guarantee, so compare those in writing. ABK sells VORQN and VTEK films and arranges the fitting.{{out:VTEK}} VTEK films are temporarily out of stock in Qatar.{{/out}}",
          ar: "لا توجد علامة واحدة هي الأفضل. فـ XPEL و3M وSTEK وSunTek وLLumar وVTEK تنشر جميعها ضمان 10 سنوات لفيلم رئيسي. وما يفرّق بين عرض وآخر هو خط الفيلم بدقة وشروط الضمان ومن يُركّب وضمان المُركّب نفسه، لذا قارن ذلك كتابةً. وتبيع ABK أفلام VORQN وVTEK وترتّب تركيبها.{{out:VTEK}} أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}}",
        },
      },
      {
        q: {
          en: "How long does 3M PPF last?",
          ar: "كم يدوم PPF من 3M؟",
        },
        a: {
          en: "3M's published warranty for Scotchgard Pro Series 200 gloss and matte is 10 years against yellowing, bubbling and cracking when professionally installed (3M Pro Series 200 brochure, read 20 October 2026); 3M's terms can differ by market, so ask for the Qatar warranty card. How long the film actually looks new depends on care, parking and Qatar's heat and sand.",
          ar: "ضمان 3M المنشور لفيلمي Scotchgard Pro Series 200 اللامع والمطفي هو 10 سنوات ضد الاصفرار والفقاعات والتشقق عند التركيب باحتراف (كتيّب 3M Pro Series 200، قُرئ بتاريخ 20 أكتوبر 2026)، وقد تختلف شروط 3M من سوق إلى آخر فاطلب بطاقة الضمان الخاصة بقطر. أما مدة بقاء الفيلم جديداً فعلياً فتعتمد على العناية ومكان الوقوف وحرارة قطر ورملها.",
        },
      },
      {
        q: {
          en: "How long does XPEL ULTIMATE PLUS last?",
          ar: "كم يدوم XPEL ULTIMATE PLUS؟",
        },
        a: {
          en: "XPEL publishes a 10-year warranty on ULTIMATE PLUS covering yellowing, cracking, blistering and delaminating, valid only on professionally installed film (xpel.com/warranty-information, read 20 October 2026).",
          ar: "تنشر XPEL ضمان 10 سنوات على ULTIMATE PLUS يغطي الاصفرار والتشقق والانتفاخ والانفصال، ويسري فقط على الفيلم المُركَّب باحتراف (xpel.com/warranty-information، قُرئ بتاريخ 20 أكتوبر 2026).",
        },
      },
      {
        q: {
          en: "Is XPEL better than 3M?",
          ar: "هل XPEL أفضل من 3M؟",
        },
        a: {
          en: "Both publish a 10-year warranty on their flagship gloss film. A warranty number does not show which film will last longer on your car; installer skill and aftercare matter as much. Compare the written terms and the installer's workmanship guarantee rather than the brand name.",
          ar: "تنشر الشركتان ضمان 10 سنوات على فيلمهما اللامع الرئيسي. ورقم الضمان لا يبيّن أي الفيلمين سيدوم أطول على سيارتك؛ فمهارة المُركّب والعناية اللاحقة لا تقلان أهمية. قارن الشروط المكتوبة وضمان المُركّب لجودة عمله بدل اسم العلامة.",
        },
      },
      {
        q: {
          en: "What does a PPF warranty cover?",
          ar: "ماذا يغطي ضمان PPF؟",
        },
        a: {
          en: "Manufacturer warranties cover defects in the film itself, for example yellowing, cracking, bubbling, peeling or blistering, and the list differs by brand. They normally require professional installation and typically exclude impact damage, accidents and improper care. Workmanship, such as lifting edges, is covered separately by the installer's own guarantee.",
          ar: "تغطي ضمانات الشركات المصنِّعة عيوباً في الفيلم نفسه، مثل الاصفرار والتشقق والفقاعات والتقشّر والانتفاخ، وتختلف القائمة من علامة إلى أخرى. وتشترط عادةً التركيب الاحترافي وتستثني غالباً أضرار الصدمات والحوادث وسوء العناية. أما جودة التركيب، كارتفاع الحواف، فيغطيها ضمان المُركّب نفسه بشكل منفصل.",
        },
      },
      {
        q: {
          en: "Where can I find XPEL installers in Qatar?",
          ar: "أين أجد مُركّبي XPEL في قطر؟",
        },
        a: {
          en: "XPEL's installer locator lists nine Doha shops at xpel.com/installers/Qatar/All/All (read 20 October 2026). ABK does not sell XPEL; ABK distributes VORQN and VTEK and arranges the fitting at an approved centre in Doha.{{out:VTEK}} VTEK films are temporarily out of stock in Qatar.{{/out}}",
          ar: "يضم دليل مُركّبي XPEL تسعة مراكز في الدوحة على xpel.com/installers/Qatar/All/All (قُرئ بتاريخ 20 أكتوبر 2026). ولا تبيع ABK علامة XPEL؛ فهي توزّع VORQN وVTEK وترتّب التركيب لدى مركز معتمد في الدوحة.{{out:VTEK}} أفلام VTEK غير متوفرة مؤقتاً في قطر.{{/out}}",
        },
      },
    ],
    sources: [
      {
        label: { en: "XPEL: published film warranty terms", ar: "XPEL: شروط ضمان الفيلم المنشورة" },
        url: "https://www.xpel.com/warranty-information",
      },
      {
        label: { en: "XPEL: Qatar authorised installer locator (read 20 Oct 2026)", ar: "XPEL: دليل المُركّبين المعتمدين في قطر (قُرئ 20 أكتوبر 2026)" },
        url: "https://www.xpel.com/installers/Qatar/All/All",
      },
      {
        label: { en: "3M Qatar: Scotchgard Paint Protection Film Pro Series 200", ar: "3M قطر: فيلم حماية الطلاء Scotchgard Pro Series 200" },
        url: "https://www.3m.com.qa/3M/en_QA/p/d/b5005352002/",
      },
      {
        label: { en: "STEK Automotive: DYNO film range (DYNOshield, DYNOmatte)", ar: "STEK Automotive: تشكيلة أفلام DYNO (DYNOshield وDYNOmatte)" },
        url: "https://www.stekautomotive.com/brands/dyno",
      },
      {
        label: { en: "SunTek Films: paint protection film lines & warranties", ar: "SunTek Films: خطوط أفلام الحماية والضمانات" },
        url: "https://suntekfilms.com/na/en/paint-protection-film/",
      },
      {
        label: { en: "LLumar: Platinum & Valor paint protection film", ar: "LLumar: أفلام الحماية Platinum وValor" },
        url: "https://llumar.com/na/en/automotive/paint-protection-film/",
      },
      {
        label: { en: "VTEK: warranty terms & regional Qatar contact", ar: "VTEK: شروط الضمان وجهة التواصل المعتمدة في قطر" },
        url: "https://www.vtekfilms.com/warranty",
      },
    ],
  },
];

export function getArticleBySlug(slug: string): Article | undefined {
  return ARTICLES.find((a) => a.slug === slug);
}

/**
 * Guides for a page, most relevant first. A guide that names one of the
 * page's products outranks one that only shares a category (2 points per
 * product, 1 per category); ties go to the most recently updated guide.
 * Guides with no overlap are left out: an unrelated link earns no click and
 * tells crawlers nothing.
 */
/** The guides that answer buying questions, for the homepage and the PPF page. */
export function buyingGuides(
  slugs: readonly string[] = [
    "ppf-cost-qatar",
    "ceramic-coating-cost-qatar",
    "ppf-vs-ceramic-coating-qatar",
    "best-ppf-brands-qatar",
    "window-tinting-rules-qatar-guide",
    "how-to-protect-car-from-qatar-heat",
  ],
): Article[] {
  return slugs.flatMap((s) => ARTICLES.find((a) => a.slug === s) ?? []);
}

export function relatedGuides(opts: {
  products?: readonly string[];
  categories?: readonly CategoryKey[];
  excludeSlug?: string;
  limit?: number;
}): Article[] {
  const products = new Set(opts.products ?? []);
  const categories = new Set(opts.categories ?? []);
  return ARTICLES.filter((a) => a.slug !== opts.excludeSlug)
    .map((a) => ({
      a,
      score:
        2 * [...a.relatedProducts, ...(a.alsoOn ?? [])].filter((s) => products.has(s)).length +
        a.topics.filter((c) => categories.has(c)).length,
    }))
    .filter((x) => x.score > 0)
    .sort(
      (x, y) =>
        y.score - x.score ||
        (y.a.updated ?? y.a.date).localeCompare(x.a.updated ?? x.a.date),
    )
    .slice(0, opts.limit ?? 3)
    .map((x) => x.a);
}
