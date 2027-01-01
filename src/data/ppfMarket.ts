/**
 * Doha PPF market comparison — ONLY figures a provider publishes itself.
 *
 * Earlier versions of the comparison table and of /llms*.txt carried
 * estimated ranges per vehicle size, "public rate card" labels and rows for
 * businesses whose sites publish no PPF price at all. None of it was
 * checkable, the two files disagreed with each other, and AI answer engines
 * quote this kind of table. Every row below is a price statement taken from
 * the provider's own page, with the URL it was read at and the date.
 * Nothing is estimated, rounded or inferred, and providers that publish no
 * price are simply not listed.
 *
 * To refresh: open each `sourceUrl`, compare the statement, bump
 * `PPF_MARKET_CHECKED_AT`. Remove a row whose page no longer shows a price.
 * Never add a figure that is not on the page.
 */

import type { LocalizedText } from "./products";

/** Date every row below was last read from the provider's own page. */
export const PPF_MARKET_CHECKED_AT = "2027-01-01";

export type MarketRow = {
  provider: string;
  /** Where the statement was read. */
  sourceUrl: string;
  /** The provider's own statement of price, close to verbatim. */
  published: LocalizedText;
  /** What changes how the price should be read (bundles, stock, missing specs). */
  caveat: LocalizedText;
};

export const PPF_MARKET: MarketRow[] = [
  {
    provider: "White Crown Care",
    sourceUrl: "https://whitecrowncare.com/en/services/protection-film/",
    published: {
      en: "PPF prices at White Crown start from QAR 2,500 for front-end protection and QAR 6,999 for full-car protection.",
      ar: "تبدأ أسعار PPF لدى White Crown من 2,500 ر.ق للحماية الأمامية ومن 6,999 ر.ق لحماية السيارة بالكامل.",
    },
    caveat: {
      en: "The QAR 2,500 and QAR 6,999 packages use CROWN ULTRA (White Crown's own 8-mil clear gloss film with a 10-year limited warranty from White Crown directly) and bundle other services (polish, ceramic coating, window tint, windscreen film). A QAR 8,999 full-body XPEL package is also listed with a lifetime warranty.",
      ar: "تستخدم باقتا 2,500 و6,999 ر.ق فيلم CROWN ULTRA (فيلم لامع شفاف بسماكة 8 ميل خاص بـ White Crown مع ضمان محدود 10 سنوات من White Crown مباشرة) وتشمل خدمات أخرى (تلميع وطلاء سيراميك وتظليل وحماية الزجاج الأمامي). كما تُعرض باقة هيكل كامل بفيلم XPEL بسعر 8,999 ر.ق مع ضمان مدى الحياة.",
    },
  },
  {
    provider: "Trust Car Care",
    sourceUrl: "https://tcc.com.qa/en/services/ppf/",
    published: {
      en: "Front-end protection starts from QAR 1,500 and full body from QAR 5,500, after a free inspection at Salwa Road and Mawater City studios.",
      ar: "تبدأ حماية الواجهة الأمامية من 1,500 ر.ق والهيكل بالكامل من 5,500 ر.ق بعد فحص مجاني في فرعي طريق سلوى ومدينة مواتر.",
    },
    caveat: {
      en: "Final price is confirmed after a free inspection; warranty is 5 to 10 years by film (8-mil film with a 10-year agent-backed warranty on Elite and Ultimate packages), and packages bundle PPF, nano ceramic coating and heat-rejection window tint.",
      ar: "يُؤكَّد السعر النهائي بعد الفحص المجاني؛ والضمان من 5 إلى 10 سنوات حسب الفيلم (فيلم بسماكة 8 ميل وضمان 10 سنوات من الوكيل في باقتي Elite وUltimate)، وتجمع الباقات بين PPF والنانو سيراميك وتظليل العزل الحراري.",
    },
  },
  {
    provider: "Wolf Car",
    sourceUrl: "https://wolfcar.qa/en/services/ppf",
    published: {
      en: "Full front from QAR 1,699 (sedan) or QAR 1,999 (SUV). Full body from QAR 4,999 (sedan) or QAR 5,999 (SUV).",
      ar: "الواجهة الكاملة من 1,699 ر.ق للسيدان أو 1,999 ر.ق للدفع الرباعي. والهيكل الكامل من 4,999 ر.ق للسيدان أو 5,999 ر.ق للدفع الرباعي.",
    },
    caveat: {
      en: "American or German film by package; no film brand or warranty term is published. Fitted at the Bin Omran branch.",
      ar: "فيلم أمريكي أو ألماني حسب الباقة؛ ولا تُنشر علامة الفيلم ولا مدة الضمان. ويتم التركيب في فرع بن عمران.",
    },
  },
  {
    provider: "ProDip",
    sourceUrl: "https://prodip.qa/en/services/ppf",
    published: {
      en: "Pricing starts from QAR 5,500 and depends on coverage (partial front or full body) and body size.",
      ar: "تبدأ الأسعار من 5,500 ر.ق وتعتمد على التغطية (واجهة جزئية أو هيكل كامل) وحجم السيارة.",
    },
    caveat: {
      en: "No film brand, thickness or warranty term is published; the page says a quality PPF installation lasts 5–7 years with proper care.",
      ar: "لا تُنشر علامة الفيلم ولا سماكته ولا مدة الضمان؛ وتذكر الصفحة أن التركيب الجيد يدوم من 5 إلى 7 سنوات مع العناية الصحيحة.",
    },
  },
  {
    provider: "EV Care Qatar",
    sourceUrl: "https://evcare.qa/product/29178/ppf-installation-advanced",
    published: {
      en: "PPF Installation Basic: QAR 5,999 (was QAR 7,990). PPF Installation Advanced: QAR 6,999 (was QAR 8,999).",
      ar: "PPF Installation Basic: ‏5,999 ر.ق (كان 7,990). PPF Installation Advanced: ‏6,999 ر.ق (كان 8,999).",
    },
    caveat: {
      en: "Listed in stock when read; no film brand, thickness, warranty term or vehicle size is published on the product page.",
      ar: "ظهر المنتج متوفراً عند القراءة؛ ولا تُنشر علامة الفيلم ولا السماكة ولا مدة الضمان ولا حجم السيارة في صفحة المنتج.",
    },
  },
];
