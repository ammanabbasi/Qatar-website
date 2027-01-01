/**
 * FAQ entries used both as visible content on the About page AND as
 * FAQPage JSON-LD for Google rich results / AI Overview answers.
 *
 * Constraints (Google FAQ rich results spec):
 *  - Plain text only in answers — NO HTML tags. JSON-LD will be rejected.
 *  - Keep answers under ~250 chars when possible (longer answers are accepted
 *    but rarely surfaced in rich results).
 *  - Q/A must match the visible page content exactly. Don't add JSON-LD-only
 *    questions — Google penalises that as cloaking.
 *
 * TODO (owner): refine these with the actual top questions you receive on
 * WhatsApp. The current set is a reasonable seed based on common Qatar PPF
 * buyer intents; replace with the real ones as you gather them.
 */

import {
  FILMS,
  LAUNCH_OFFER,
  PPF_ONLINE_DISCOUNT_PERCENT,
  ULTIMATE_WARRANTY_YEARS,
} from "./ppfInstall";
import { EVIDENCE_CHECKED_AT, GOOGLE_REVIEWS, VTEK_MATTE_PRISM_YEARS, yearsPhrase } from "./ppfEvidence";
import { UAE_WARRANTY_YEARS } from "./ppfUae";
import { SITE } from "@/lib/constants";
import { ONLINE_PAYMENTS_ON } from "@/lib/payments/switch";
import {
  DELIVERY,
  DISCOUNT_ENTRY,
  DISCOUNT_TOP,
  formatNumber as num,
  formatPercent as pct,
  formatQar as qar,
} from "@/lib/pricing";

// Warranty years in the answers below are read from ppfInstall.ts. Prices are
// {{tokens}}: pass an entry through fillText (src/lib/catalogue/text.ts) before
// showing it or putting it in JSON-LD.
const film = (key: string) => FILMS.find((f) => f.key === key)!;

const reviewsReadOn = (l: "en" | "ar") =>
  new Date(EVIDENCE_CHECKED_AT).toLocaleDateString(l === "ar" ? "ar-QA-u-nu-arab" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

export type FaqEntry = {
  q: { en: string; ar: string };
  a: { en: string; ar: string };
};

export const FAQ: FaqEntry[] = [
  {
    q: {
      en: "How long does paint protection film last?",
      ar: "ما مدة عمر فيلم حماية الطلاء PPF؟",
    },
    a: {
      en: `VORQN ARMOR carries an ${film("armor").warrantyYears}-year written film warranty and ARMOR X a ${film("armor-x").warrantyYears}-year one. Installed VTEK Weather Armor films carry 8–12 year warranties depending on the film grade (with ULTIMATE carrying 15 years by special roll order), under normal use and care. The self-healing top-coat regenerates light scratches with heat from the sun or warm water.`,
      ar: `يأتي فيلم VORQN ARMOR بضمان مكتوب مدته ${film("armor").warrantyYears} سنوات، وفيلم ARMOR X بضمان مدته ${film("armor-x").warrantyYears} سنوات. وتأتي أفلام VTEK Weather Armor المركَّبة بضمان من 8 إلى 12 سنة حسب فئة الفيلم (ويحمل ULTIMATE ضمان 15 سنة بالطلب الخاص للرول) في الاستخدام الطبيعي مع العناية المناسبة. وتعيد طبقة الإصلاح الذاتي ترميم الخدوش الخفيفة بحرارة الشمس أو الماء الدافئ.`,
    },
  },
  {
    q: {
      en: "Do you supply car care products wholesale to other shops in Qatar?",
      ar: "هل تورّدون منتجات العناية بالسيارات بالجملة لمحلات أخرى في قطر؟",
    },
    a: {
      en: "Yes. ABK supplies wholesale VTEK PPF, Autotriz and Briller products to detailing shops, body shops and car-wash businesses across Qatar and the GCC. Volume pricing is quoted per request on WhatsApp.",
      ar: "نعم. تورّد ABK أفلام VTEK PPF ومنتجات Autotriz وBriller بالجملة لورش التلميع والكراجات ومحطات الغسيل في قطر والخليج. تُحدَّد الأسعار حسب الكمية عبر واتساب.",
    },
  },
  {
    q: {
      en: "Do your window films meet Qatar tint regulations?",
      ar: "هل أفلام التظليل لديكم متوافقة مع قوانين قطر؟",
    },
    a: {
      en: "Qatar's published regulation allows shaded, non-reflective film on the rear side door glass with a written Traffic Department permit (QR 20 on Metrash), and gives no percentage. The new Traffic Law (Law No. 19 of 2026, in force since 19 December 2026) keeps the permit requirement, and the Ministry of Interior puts the settlement for tinting without one at QR 2,000. Our heat-rejecting films come in several VLT (visible light transmission) grades (sold as film rolls only — ABK does not install window tint). Tell us your vehicle and what your permit covers and we will help you pick a grade.",
      ar: "تجيز اللائحة المنشورة في قطر فيلماً مظللاً غير عاكس على زجاج الأبواب الخلفية الجانبية بتصريح كتابي من إدارة المرور (20 ريالاً عبر مطراش) ولا تذكر نسبة محددة. ويُبقي قانون المرور الجديد (القانون رقم 19 لسنة 2026، النافذ منذ 19 ديسمبر 2026) اشتراط التصريح، وتحدد وزارة الداخلية مبلغ التصالح عن التظليل دونه بـ 2,000 ريال. وتتوفر أفلامنا العازلة للحرارة بدرجات نفاذية ضوئية متعددة (تُباع كرولات فقط — لا تقدّم ABK خدمة تركيب التظليل). أخبرنا بسيارتك وما يشمله تصريحك وسنساعدك في اختيار الدرجة.",
    },
  },
  {
    q: {
      en: "What is the difference between PPF and ceramic coating?",
      ar: "ما الفرق بين PPF والطلاء السيراميكي؟",
    },
    a: {
      en: "PPF is a thick urethane film that physically blocks rock chips, scratches and impacts. Ceramic coating is a thin chemical layer that bonds to factory paint for gloss and water-repellency, but it does not stop stone chips. Many drivers in Qatar fit PPF on high-impact front panels and ceramic-coat the remaining unfilmed paint, while maintaining PPF with a film-specific product such as Autotriz PPF Refresh.",
      ar: "PPF فيلم يوريثاني سميك يحجب الحصى والخدوش والصدمات الفيزيائية، أما الطلاء السيراميكي فهو طبقة كيميائية رقيقة ترتبط بطلاء المصنع لإضافة اللمعان وطرد الماء دون منع ضربات الحصى. يجمع كثير من السائقين في قطر بين تركيب PPF على الواجهة الأمامية وتطبيق السيراميك على باقي الطلاء غير المغلف، مع صيانة الفيلم بمنتج مخصص مثل Autotriz PPF Refresh.",
    },
  },
  {
    q: {
      en: "Where is the ABK store located in Doha?",
      ar: "أين يقع متجر ABK في الدوحة؟",
    },
    a: {
      en: "ABK Trading & Service is at Showroom no. 2, Building 70, Street 1306, Zone 56, Mesaimeer, Doha, Qatar. Open Saturday to Thursday, 10:00–13:00 and 16:00–22:00. Closed Friday.",
      ar: "يقع متجر ABK للتجارة والخدمات في المعرض رقم 2، مبنى 70، شارع 1306، منطقة 56، مسيمير، الدوحة، قطر. مفتوح من السبت إلى الخميس، 10:00–13:00 و16:00–22:00. الجمعة مغلق.",
    },
  },
  // AI assistants mixed ABK up with unrelated firms that share the letters, and
  // reported no reviews (Copilot and Perplexity, 26 Dec 2026).
  {
    q: {
      en: "Is ABK Trading & Service a real shop, and how can I check it before I pay?",
      ar: "هل ABK للتجارة والخدمات متجر حقيقي، وكيف أتأكد قبل الدفع؟",
    },
    a: {
      en: `Yes. You can visit the showroom at Building 70, Street 1306, Zone 56, Mesaimeer, Doha from Saturday to Thursday, or call the landline ${SITE.phoneLandline}. The film maker VTEK gives ABK's phone number as its Qatar contact on vtekfilms.com/contact-us, and the shop's Google Maps listing is rated ${num(GOOGLE_REVIEWS.rating, "en")} out of 5 from ${num(GOOGLE_REVIEWS.count, "en")} reviews (read ${reviewsReadOn("en")}). WhatsApp orders are paid on delivery or pickup, and unopened items can be returned within 7 days. Other companies also use the letters ABK, so check that the website is abktradingservice.com.`,
      ar: `نعم. يمكنك زيارة المعرض في مبنى 70، شارع 1306، منطقة 56، مسيمير، الدوحة من السبت إلى الخميس، أو الاتصال بالهاتف الأرضي ${SITE.phoneLandline}. وتذكر شركة VTEK المصنّعة للأفلام رقم هاتف ABK كجهة التواصل الخاصة بها في قطر على صفحة vtekfilms.com/contact-us، وتقييم المتجر على خرائط Google هو ${num(GOOGLE_REVIEWS.rating, "ar")} من 5 بناءً على ${num(GOOGLE_REVIEWS.count, "ar")} مراجعة (قُرئ في ${reviewsReadOn("ar")}). تُدفع طلبات واتساب عند التوصيل أو الاستلام، ويمكن إرجاع المنتجات غير المفتوحة خلال 7 أيام. وهناك شركات أخرى تستخدم الأحرف ABK، فتأكد من أن الموقع هو abktradingservice.com.`,
    },
  },
  {
    q: {
      en: "How much does paint protection film cost in Qatar?",
      ar: "كم تبلغ تكلفة فيلم حماية الطلاء في قطر؟",
    },
    a: {
      en: `Installed VORQN ARMOR from ABK starts at {{ppf:armor.front-end}} for a partial front kit, {{ppf:armor.full-front}} for a full front and {{ppf:armor.full-body}} for a full body, depending on car size.{{launch}} These are launch prices for bookings made by ${LAUNCH_OFFER.lastDayText.en}. VTEK Weather Armor PRO starts at {{ppf:pro.front-end}}, {{ppf:pro.full-front}} and {{ppf:pro.full-body}}.{{/launch}}{{after}} VTEK Weather Armor PRO costs the same.{{/after}} Film by the roll is quoted on WhatsApp.`,
      ar: `يبدأ تركيب فيلم VORQN ARMOR من ABK من {{ppf:armor.front-end}} للواجهة الجزئية، و{{ppf:armor.full-front}} للواجهة الكاملة، و{{ppf:armor.full-body}} للهيكل بالكامل، حسب حجم السيارة.{{launch}} وهذه أسعار الإطلاق للحجوزات حتى ${LAUNCH_OFFER.lastDayText.ar}. ويبدأ فيلم VTEK Weather Armor PRO من {{ppf:pro.front-end}} و{{ppf:pro.full-front}} و{{ppf:pro.full-body}}.{{/launch}}{{after}} وفيلم VTEK Weather Armor PRO بالسعر نفسه.{{/after}} أما الفيلم بالرول فيُسعَّر عبر واتساب.`,
    },
  },
  {
    q: {
      en: "Which ceramic coating works best in Qatar's heat?",
      ar: "ما أفضل طلاء سيراميكي يصلح لحرارة قطر؟",
    },
    a: {
      en: "Polysilazane and graphene-hybrid ceramic coatings rated for high-UV exposure perform best in Qatar's climate. German Autotriz systems sold at ABK — including 3D Matrix Ultra, 3D Matrix Hybrid, REVO +15 and ION+ +15 — are formulated for Gulf summers and resist hard-water spotting common in Doha.",
      ar: "تُؤدي طلاءات البوليسيلازان والنانو سيراميك المعزز بالجرافين المصممة لمقاومة الأشعة فوق البنفسجية أفضل أداء في مناخ قطر. أنظمة Autotriz الألمانية التي تُباع لدى ABK — مثل 3D Matrix Ultra و3D Matrix Hybrid وREVO +15 وION+ +15 — مصممة لصيف الخليج وتقاوم بقع الماء العسر الشائعة في الدوحة.",
    },
  },
  {
    q: {
      en: "Do you ship car care products from Qatar to UAE, Saudi Arabia or Kuwait?",
      ar: "هل تشحنون منتجات العناية بالسيارات من قطر إلى الإمارات والسعودية والكويت؟",
    },
    a: {
      en: "Yes — wholesale orders ship across the GCC. Lead time and freight depend on order volume and destination. WhatsApp +974 30838355 with your country, products and quantities for a delivered-price quote.",
      ar: "نعم — تُشحن طلبات الجملة إلى جميع دول الخليج. تعتمد مدة التسليم وكلفة الشحن على حجم الطلب والوجهة. تواصل عبر واتساب 30838355 974+ مع تحديد الدولة والمنتجات والكميات للحصول على عرض سعر شامل التوصيل.",
    },
  },
  {
    q: {
      en: "What is the minimum order quantity for wholesale car care products?",
      ar: "ما الحد الأدنى للطلب من منتجات العناية بالسيارات بالجملة؟",
    },
    a: {
      en: "Minimum order quantities vary by brand. Autotriz and Briller can be ordered by the case. VTEK PPF rolls are sold per roll. Detailing accessories are flexible. WhatsApp the brands and SKUs you want and we'll send the wholesale price sheet.",
      ar: "يختلف الحد الأدنى للطلب حسب العلامة التجارية. تُطلب منتجات Autotriz وBriller بالكرتون. تُباع أفلام VTEK PPF بالرول. أما إكسسوارات التلميع فمرنة. أرسل لنا العلامات التجارية والأصناف المطلوبة عبر واتساب لنرسل لك قائمة أسعار الجملة.",
    },
  },
  {
    q: {
      en: "Is VTEK PPF covered by warranty?",
      ar: "هل أفلام VTEK لحماية الطلاء مشمولة بضمان؟",
    },
    a: {
      en: "Yes. Genuine VTEK (formerly Vertek) PPF from ABK carries an 8 to 12-year film warranty on installed films (15 years on special-order ULTIMATE rolls), depending on the film, against defects such as bubbling, cracking, peeling and fading when fitted by an authorised installer following VTEK's procedures. ABK is the authorised Qatar distributor and supplies the film with official warranty documentation.",
      ar: "نعم. تأتي أفلام VTEK (المعروفة سابقاً بـ Vertek) الأصلية لدى ABK بضمان للفيلم من 8 إلى 12 سنة للأفلام المركَّبة (و15 سنة لرولات ULTIMATE بالطلب الخاص) حسب نوع الفيلم ضد عيوب مثل الفقاعات والتشقق والتقشّر وبهتان اللون عند التركيب من قِبل مُركّب معتمد وفق إجراءات VTEK. وABK هو الموزع المعتمد في قطر ويورّد الفيلم مع مستندات الضمان الرسمية.",
    },
  },
  {
    q: {
      en: "Can PPF be removed without damaging the paint?",
      ar: "هل يمكن إزالة فيلم PPF دون الإضرار بالطلاء؟",
    },
    a: {
      en: "Yes — quality PPF like VTEK Weather Armor is designed for clean removal by a trained technician using controlled heat. The original paint underneath is preserved, often in better condition than unprotected paint of the same age.",
      ar: "نعم — صُمّمت أفلام PPF عالية الجودة مثل VTEK Weather Armor لتُزال بشكل نظيف على يد فنّي مدرب باستخدام حرارة محسوبة. يبقى الطلاء الأصلي تحتها محفوظاً، وغالباً بحالة أفضل من الطلاء غير المحمي بنفس العمر.",
    },
  },

  // ───── SEO-targeted FAQ entries ─────
  // These target common unbranded search queries customers use when looking
  // for car care in Qatar. They surface as FAQPage rich results in Google
  // and are quoted by AI answer engines (ChatGPT, Perplexity, Gemini).
  {
    q: {
      en: "Where can I buy car care products in Qatar?",
      ar: "أين يمكنني شراء منتجات العناية بالسيارات في قطر؟",
    },
    a: {
      en: "ABK Trading and Service in Mesaimeer, Doha sells a full range of car care products — car shampoos, polishing compounds, ceramic coatings, tyre shine, glass cleaners, paint protection film and more. Walk in Saturday to Thursday or order via WhatsApp at +974 30838355.",
      ar: "يوفر متجر ABK للتجارة والخدمات في مسيمير، الدوحة مجموعة كاملة من منتجات العناية بالسيارات — شامبوهات السيارات، مركبات التلميع، الطلاءات السيراميكية، ملمعات الإطارات، منظفات الزجاج، أفلام حماية الطلاء والمزيد. زرنا من السبت إلى الخميس أو اطلب عبر واتساب 30838355 974+.",
    },
  },
  {
    q: {
      en: "What is the best car shampoo for hot climates like Qatar?",
      ar: "ما أفضل شامبو سيارات للمناخ الحار مثل قطر؟",
    },
    a: {
      en: "pH-balanced car shampoos that do not strip wax or coatings perform best in Gulf heat. Autotriz Rich Foam Shampoo and Briller Wash and Wax are formulated to clean safely without spotting even in direct sunlight. Both are sold at ABK Trading in Doha.",
      ar: "شامبوهات السيارات المتوازنة الحموضة التي لا تزيل الشمع أو الطلاءات تؤدي أفضل أداء في حرارة الخليج. شامبو Autotriz Rich Foam وBriller Wash and Wax صُمما للتنظيف الآمن دون ترك بقع حتى تحت الشمس المباشرة. كلاهما يُباع لدى ABK في الدوحة.",
    },
  },
  {
    q: {
      en: "How often should I wash my car in Doha?",
      ar: "كم مرة يجب أن أغسل سيارتي في الدوحة؟",
    },
    a: {
      en: "In Doha's dusty, humid climate most detailers recommend washing every 7 to 10 days. Cars with ceramic coating or PPF need less frequent washing because dust and water bead off the surface. Using a quality car shampoo prevents hard water spots common with Doha tap water.",
      ar: "في مناخ الدوحة المترب والرطب، ينصح معظم خبراء التلميع بالغسيل كل 7 إلى 10 أيام. السيارات المحمية بطلاء سيراميكي أو أفلام PPF تحتاج غسيلاً أقل لأن الغبار والماء ينزلقان عن السطح. استخدام شامبو سيارات عالي الجودة يمنع بقع الماء العسر الشائعة في الدوحة.",
    },
  },
  {
    q: {
      en: "What car detailing products do professionals use in Doha?",
      ar: "ما منتجات تلميع السيارات التي يستخدمها المحترفون في الدوحة؟",
    },
    a: {
      en: "Professional detailers in Doha typically use German Autotriz cutting compounds and GrünesAuto foam pads for paint correction, Briller 20L car shampoos and APCs for wash bays, and Autotriz nano-ceramic coatings or VTEK PPF for long-term protection. ABK Trading supplies all of these brands across Qatar.",
      ar: "يستخدم محترفو التلميع في الدوحة عادةً مركبات Autotriz الألمانية ووسائد GrünesAuto لتصحيح الطلاء، وبراميل Briller سعة 20 لتر للشامبو والمنظفات في المغاسل، وطلاءات Autotriz السيراميكية وأفلام VTEK PPF للحماية طويلة الأمد. توفر ABK جميع هذه العلامات لورش التلميع والأفراد في قطر.",
    },
  },
  {
    q: {
      en: "Can car polish remove scratches from my car?",
      ar: "هل يمكن لملمّع السيارات إزالة الخدوش من سيارتي؟",
    },
    a: {
      en: "Yes — polishing compounds like Autotriz Heavy Cut 901 remove sanding marks and deep swirls, while finishing polishes like Autotriz Ultimate Polish 302 restore a high-gloss, hologram-free finish. For best results, professional machine polishing is recommended. ABK sells these compounds at our Mesaimeer store.",
      ar: "نعم — مركبات التلميع مثل Autotriz Heavy Cut 901 تزيل علامات السنفرة والدوائر العميقة، بينما الملمعات النهائية مثل Autotriz Ultimate Polish 302 تعيد لمعاناً عالياً خالياً من الهالات. للحصول على أفضل النتائج، يُنصح بالتلميع الاحترافي بالمكينة. توفر ABK هذه المركبات في متجرنا بمسيمير.",
    },
  },
  {
    q: {
      en: "Can I buy single car care bottles for personal use or is ABK wholesale only?",
      ar: "هل يمكنني شراء عبوات فردية لاستخدامي الشخصي أم أن البيع بالجملة فقط؟",
    },
    a: {
      en: "ABK serves both individual car owners and commercial businesses. You can purchase single bottles of car shampoos, waxes, plastic restorers, and accessories at our Mesaimeer store or order on WhatsApp with rapid Qatar delivery. Detailing studios and workshops receive tiered wholesale volume pricing.",
      ar: "تخدم ABK الأفراد والشركات على حد سواء. يمكنك شراء عبوات فردية من الشامبو والشمع ومجدد البلاستيك والإكسسوارات من متجرنا بمسيمير أو الطلب عبر واتساب مع خدمة التوصيل السريع في قطر. بينما تحصل الورش والمراكز على أسعار جملة تجارية مخصصة.",
    },
  },
  {
    q: {
      en: "How does the WhatsApp Order Tray work?",
      ar: "كيف تعمل سلة الطلب والاستفسار عبر واتساب؟",
    },
    a: {
      en: "The WhatsApp Order Tray lets you browse products, set quantities, and compile a single multi-item order or commercial quote request. When ready, tap 'Send Order via WhatsApp' to launch a pre-formatted message with item details, quantities, and direct links.",
      ar: "تتيح لك سلة الطلب تصفح المنتجات وتحديد الكميات وجمع طلبك أو طلب التسعير التجاري في رسالة موحدة واحدة، ثم إرسالها مباشرة لفريق المبيعات عبر واتساب بضغطة زر واحدة تشمل تفاصيل المنتجات وروابطها.",
    },
  },
  ONLINE_PAYMENTS_ON ? {
    q: {
      en: "Can I pay online?",
      ar: "هل يمكنني الدفع عبر الإنترنت؟",
    },
    a: {
      en: "Yes. At checkout you can pay online on SADAD's secure page by credit or debit card, Apple Pay, Google Pay or NAPS debit card, as long as every item in your cart has a price. Or send your order on WhatsApp and pay on delivery or pickup by cash, card or bank transfer / Fawran. Card details are entered on SADAD's page and never reach ABK.",
      ar: "نعم. عند إتمام الطلب يمكنك الدفع عبر الإنترنت على صفحة SADAD الآمنة بالبطاقة الائتمانية أو بطاقة الخصم أو Apple Pay أو Google Pay أو بطاقة الخصم نابس (NAPS)، بشرط أن يكون لكل منتج في سلتك سعر. أو أرسل طلبك عبر واتساب وادفع عند التوصيل أو الاستلام نقداً أو بالبطاقة أو بتحويل بنكي / فوران. تُدخل بيانات البطاقة في صفحة SADAD ولا تصل إلى ABK.",
    },
  } : {
    q: {
      en: "How do I pay for my order?",
      ar: "كيف أدفع ثمن طلبي؟",
    },
    a: {
      en: "You pay on delivery or pickup, by cash, card or bank transfer / Fawran. Send your order on WhatsApp first: we confirm availability, the total and the delivery time before anything is charged.",
      ar: "تدفع عند التوصيل أو الاستلام نقداً أو بالبطاقة أو بتحويل بنكي / فوران. أرسل طلبك عبر واتساب أولاً، ونؤكد لك التوفر والمجموع وموعد التوصيل قبل أي دفع.",
    },
  },
  {
    // Figures come from pricing.ts — the same rules the cart applies.
    q: {
      en: "Do you offer discounts or free delivery on retail orders?",
      ar: "هل توجد خصومات أو توصيل مجاني على طلبات التجزئة؟",
    },
    a: {
      en: `Yes. Orders placed through the website cart get ${pct(DISCOUNT_ENTRY.percent, "en")} off from ${qar(DISCOUNT_ENTRY.minSubtotalQar, "en")} and ${pct(DISCOUNT_TOP.percent, "en")} off from ${qar(DISCOUNT_TOP.minSubtotalQar, "en")}, applied automatically to the products. Delivery is free from ${qar(DELIVERY.freeThresholdQar, "en")} (otherwise ${qar(DELIVERY.feeQar, "en")}), and pickup from our Mesaimeer showroom is always free.`,
      ar: `نعم، تحصل الطلبات عبر سلة الموقع على خصم ${pct(DISCOUNT_ENTRY.percent, "ar")} ابتداءً من ${qar(DISCOUNT_ENTRY.minSubtotalQar, "ar")} وخصم ${pct(DISCOUNT_TOP.percent, "ar")} ابتداءً من ${qar(DISCOUNT_TOP.minSubtotalQar, "ar")}، ويُطبَّق تلقائياً على المنتجات. والتوصيل مجاني ابتداءً من ${qar(DELIVERY.freeThresholdQar, "ar")} (وإلا فرسومه ${qar(DELIVERY.feeQar, "ar")})، والاستلام من معرضنا في مسيمير مجاني دائماً.`,
    },
  },
];

/**
 * Installation-page FAQ — rendered (with its own FAQPage JSON-LD) only on
 * /[locale]/b2c/ppf-installation. Kept separate from FAQ so no question
 * appears on two pages.
 *
 * Every factual statement here is either ABK's own policy (src/app/[locale]/terms)
 * or something VORQN publishes (vorqnlabs.com/en/warranty and its film pages) or
 * VTEK does (vtekfilms.com/warranty, /faq, the NFC e-warranty portal) — see
 * src/data/ppfEvidence.ts. No thickness, polymer, heat-rating or
 * "official/exclusive" claims about VTEK: its pages do not support them.
 */
export const PPF_BOOKING_FAQ: FaqEntry[] = [
  {
    q: {
      en: "How long does PPF installation take?",
      ar: "كم يستغرق تركيب فيلم الحماية؟",
    },
    a: {
      en: `Allow 5–7 hours for Partial Front, one day for Full Front and 2–3 days for Full Body. These times include curing and ABK’s final inspection. We confirm collection time with your appointment.`,
      ar: `تستغرق الواجهة الجزئية من ٥ إلى ٧ ساعات، والواجهة الكاملة يوماً واحداً، والهيكل بالكامل من يومين إلى ثلاثة أيام. تشمل المدة تثبيت الفيلم والفحص النهائي من ABK. نؤكد وقت الاستلام مع موعدك.`,
    },
  },
  {
    q: {
      en: "How do I book PPF installation in Doha?",
      ar: "كيف أحجز تركيب PPF في الدوحة؟",
    },
    a: {
      en: `Choose your car, coverage and film, then request a booking or send your quote on WhatsApp. ABK confirms the stock, price, slot and drop-off location in Doha. We reply Saturday to Thursday, ${SITE.hours.weekdaysMorning} and ${SITE.hours.weekdaysEvening} (Doha time).`,
      ar: `اختر سيارتك والتغطية والفيلم، ثم اطلب الحجز أو أرسل عرض السعر عبر واتساب. تؤكد ABK توفر الفيلم والسعر والموعد وموقع تسليم السيارة في الدوحة. نرد من السبت إلى الخميس، من ${SITE.hours.weekdaysMorning} ومن ${SITE.hours.weekdaysEvening} بتوقيت الدوحة.`,
    },
  },
  {
    q: {
      en: "How do I pay, and can I cancel?",
      ar: "كيف أدفع، وهل يمكنني الإلغاء؟",
    },
    a: ONLINE_PAYMENTS_ON ? {
      en: `For a fixed-price package you can pay online when booking (through SADAD) for ${PPF_ONLINE_DISCOUNT_PERCENT}% off, or pay the full price at handover by bank transfer, Fawran or cash. Custom work is paid at handover after we confirm the price. Cancel at least 48 hours before your appointment for a full refund, or reschedule once for free with the same notice.`,
      ar: `في الباقات ذات السعر الثابت يمكنك الدفع عبر الإنترنت عند الحجز (عبر SADAD) بخصم ${PPF_ONLINE_DISCOUNT_PERCENT}%، أو دفع السعر كاملاً عند استلام السيارة بتحويل بنكي أو عبر فوران أو نقداً. للأعمال المخصصة، تدفع عند الاستلام بعد تأكيد السعر. يمكنك الإلغاء واسترداد المبلغ كاملاً أو تعديل الموعد مرة واحدة مجاناً إذا أبلغتنا قبل الموعد بـ 48 ساعة على الأقل.`,
    } : {
      en: "You pay the full price at handover by bank transfer, Fawran or cash. For custom work we confirm the price first. Cancelling is free up to 48 hours before your appointment, and you can reschedule once for free with the same notice.",
      ar: "تدفع السعر كاملاً عند استلام السيارة بتحويل بنكي أو عبر فوران أو نقداً. وللأعمال المخصصة نؤكد لك السعر أولاً. الإلغاء مجاني حتى 48 ساعة قبل الموعد، ويمكنك تعديل الموعد مرة واحدة مجاناً إذا أبلغتنا بالمهلة نفسها.",
    },
  },
  {
    q: {
      en: "My car already has old PPF or a wrap. Can you still do it?",
      ar: "سيارتي عليها فيلم حماية قديم أو تغليف. هل يمكنكم التركيب؟",
    },
    a: {
      en: "Yes. Tell us in the booking form; old film or wrap has to be removed first, and we include that in the confirmed price.",
      ar: "نعم. أخبرنا بذلك في نموذج الحجز؛ إذ يجب إزالة الفيلم أو التغليف القديم أولاً، ونضمّن ذلك في السعر المؤكد.",
    },
  },
  {
    q: {
      en: "How soon after PPF installation can I wash my car in Doha?",
      ar: "متى يمكنني غسيل سيارتي بعد تركيب فيلم الحماية في الدوحة؟",
    },
    a: {
      en: "Wait seven days. After that, VORQN says to hand wash with a mild car shampoo and a clean microfibre mitt, and never to aim a pressure washer at the film's edges. VTEK says to wait about 7 days before an automatic car wash or pressure washing so the film dries completely, and to keep the jet away from the film edges. On VTEK film use ordinary car shampoo or detail spray and avoid wax and sealants. VTEK recommends a PPF-specific coating, such as Autotriz PPF & Vinyl Wrap Coating, once a year.",
      ar: "انتظر سبعة أيام. بعدها توصي VORQN بالغسيل اليدوي بشامبو سيارات خفيف وقفاز مايكروفايبر نظيف، مع عدم توجيه جهاز الضغط العالي إلى حواف الفيلم. وتنصح VTEK بالانتظار نحو 7 أيام قبل الغسيل الآلي أو الغسيل بالضغط العالي ليجف الفيلم تماماً، مع إبعاد فوهة الضغط عن حواف الفيلم. ومع أفلام VTEK استخدم شامبو السيارات العادي أو بخاخ التنظيف، وتجنّب الشمع والسيلانت. وتوصي VTEK بطبقة مخصصة لأفلام PPF مثل Autotriz PPF & Vinyl Wrap Coating مرة في السنة.",
    },
  },
];

export const PPF_MORE_FAQ: FaqEntry[] = [
  {
    q: {
      en: "How much does PPF installation cost in Qatar, and can I get a full body under QAR 5,000?",
      ar: "كم تكلفة تركيب PPF في قطر، وهل يمكن تركيب الهيكل بالكامل بأقل من 5,000 ريال؟",
    },
    a: {
      en: `At ABK in Doha, installed VORQN ARMOR costs {{ppf:armor.full-body.sedan}} for a full body on a sedan or coupe, {{ppf:armor.full-body.suv}} on a mid-size SUV or crossover and {{ppf:armor.full-body.large-suv}} on a large SUV or sports car (Land Cruiser, Patrol, Porsche 911, Corvette). A full front starts at {{ppf:armor.full-front.sedan}} and a partial front at {{ppf:armor.front-end.sedan}}. {{launch}}These are launch prices, ${LAUNCH_OFFER.percent}% below the regular price, for bookings made by ${LAUNCH_OFFER.lastDayText.en}. {{/launch}}Prices include the film, the fitting, the ${film("armor").warrantyYears}-year VORQN film warranty and ABK's 12-month fitting guarantee. ARMOR X and the VTEK films are in the price tables on this page, and PRISM colour change is priced per car.`,
      ar: `في ABK بالدوحة، يبلغ سعر تركيب فيلم VORQN ARMOR للهيكل بالكامل {{ppf:armor.full-body.sedan}} للسيدان والكوبيه و{{ppf:armor.full-body.suv}} لسيارات SUV المتوسطة والكروس أوفر و{{ppf:armor.full-body.large-suv}} لسيارات SUV الكبيرة والسيارات الرياضية (لاندكروزر، باترول، بورش 911، كورفيت). تبدأ الواجهة الكاملة من {{ppf:armor.full-front.sedan}} والواجهة الجزئية من {{ppf:armor.front-end.sedan}}. {{launch}}وهذه أسعار الإطلاق، أقل من السعر المعتاد بنسبة ${pct(LAUNCH_OFFER.percent, "ar")}، للحجوزات حتى ${LAUNCH_OFFER.lastDayText.ar}. {{/launch}}تشمل الأسعار الفيلم والتركيب وضمان VORQN للفيلم لمدة ${yearsPhrase(film("armor").warrantyYears, "ar")} وضمان تركيب من ABK لمدة 12 شهراً. وأسعار ARMOR X وأفلام VTEK في جداول الأسعار بهذه الصفحة، ويُسعَّر PRISM لتغيير اللون لكل سيارة.`,
    },
  },
  {
    q: {
      en: "Who installs the film?",
      ar: "من يقوم بتركيب الفيلم؟",
    },
    a: {
      en: "An approved installer in Doha, booked and managed by ABK: VORQN-approved for VORQN films, VTEK-authorised for VTEK films. Each brand's warranty only covers film fitted by its approved installers. ABK supplies the genuine film, confirms your slot, photographs the car at drop-off, inspects the finish at handover and stays your single point of contact. On VORQN film the installer registers the job and gives you a record. On VTEK film the installer's details are recorded on your e-warranty.",
      ar: "مُركّب معتمد في الدوحة تحجزه وتديره ABK: معتمد من VORQN لأفلام VORQN، ومعتمد من VTEK لأفلام VTEK. ولا يشمل ضمان كل علامة إلا الفيلم المركّب لدى مُركّبيها المعتمدين. توفّر ABK الفيلم الأصلي وتؤكد موعدك وتصوّر السيارة عند التسليم وتفحص النتيجة عند الاستلام النهائي وتبقى جهة التواصل الوحيدة معك. ومع فيلم VORQN يسجّل المُركّب التركيب ويعطيك سجلاً به، ومع فيلم VTEK تُسجَّل بيانات المُركّب في ضمانك الإلكتروني.",
    },
  },
  {
    q: {
      en: "How do I know the film is genuine and the fitting is done properly?",
      ar: "كيف أتأكد أن الفيلم أصلي وأن التركيب يتم بشكل صحيح؟",
    },
    a: {
      en: "The film's brand has a record of your job. On VORQN film, the approved installer registers the installation with VORQN LABS and gives you a record. On VTEK film, the job is registered on VTEK's NFC e-Warranty: on nfc.vtekfilms.com/verify you enter your plate number and phone number to see the product installed, the installation date, the installer's details and the warranty terms. VTEK's own contact page also lists our Mesaimeer showroom as its Qatar contact. ABK supplies the film from its own stock, photographs the car at drop-off and inspects the finish before handover.",
      ar: "لدى علامة الفيلم سجل بعمل سيارتك. مع فيلم VORQN يسجّل المُركّب المعتمد التركيب لدى VORQN LABS ويعطيك سجلاً به. ومع فيلم VTEK يُسجَّل العمل في الضمان الإلكتروني NFC لدى VTEK: على nfc.vtekfilms.com/verify تدخل رقم لوحة سيارتك ورقم هاتفك لترى المنتج المركّب وتاريخ التركيب وبيانات المُركّب وشروط الضمان. كما تُدرج صفحة التواصل لدى VTEK معرضنا في مسيمير كجهة التواصل الخاصة بها في قطر. وتوفّر ABK الفيلم من مخزونها، وتصوّر السيارة عند التسليم وتفحص النتيجة قبل التسليم النهائي.",
    },
  },
  {
    q: {
      en: "Which film should I choose?",
      ar: "أي فيلم أختار؟",
    },
    a: {
      en: `We recommend VORQN ARMOR for most daily drivers: clear gloss, ${film("armor").warrantyYears}-year film warranty, full body from {{ppf:armor.full-body.sedan}}. ARMOR X is VORQN's highest grade of clear film, with a ${film("armor-x").warrantyYears}-year warranty, from {{ppf:armor-x.full-body.sedan}}. {{launch}}Both are launch prices for bookings made by ${LAUNCH_OFFER.lastDayText.en}. {{/launch}}If you prefer VTEK, Weather Armor PRO has a gloss finish and a ${film("pro").warrantyYears}-year VTEK warranty, full body from {{ppf:pro.full-body.sedan}}. PRO PLUS is another gloss option (${film("pro-plus").warrantyYears}-year VTEK warranty) from {{ppf:pro-plus.full-body.sedan}}. MATTE gives a satin finish (${film("matte").warrantyYears}-year warranty) from {{ppf:matte.full-body.sedan}}, and PRISM changes the colour (${film("prism").warrantyYears}-year warranty) and is priced per car. ULTIMATE, VTEK's flagship gloss film with a ${ULTIMATE_WARRANTY_YEARS}-year warranty, is available by special roll order.`,
      ar: `ننصح بفيلم VORQN ARMOR لمعظم السيارات اليومية: لمعان شفاف وضمان للفيلم لمدة ${yearsPhrase(film("armor").warrantyYears, "ar")} والهيكل بالكامل من {{ppf:armor.full-body.sedan}}. أما ARMOR X فهو أعلى درجة في أفلام VORQN الشفافة، بضمان ${yearsPhrase(film("armor-x").warrantyYears, "ar")}، من {{ppf:armor-x.full-body.sedan}}. {{launch}}وهذه أسعار الإطلاق للحجوزات حتى ${LAUNCH_OFFER.lastDayText.ar}. {{/launch}}وإن كنت تفضّل VTEK، فيأتي Weather Armor PRO بلمعان عالٍ وضمان VTEK لمدة ${yearsPhrase(film("pro").warrantyYears, "ar")} والهيكل بالكامل من {{ppf:pro.full-body.sedan}}. أما PRO PLUS فهو خيار لامع آخر (ضمان VTEK ${yearsPhrase(film("pro-plus").warrantyYears, "ar")}) من {{ppf:pro-plus.full-body.sedan}}. ويمنح MATTE لمسة ساتان (ضمان ${yearsPhrase(film("matte").warrantyYears, "ar")}) من {{ppf:matte.full-body.sedan}}، بينما يغيّر PRISM لون السيارة (ضمان ${yearsPhrase(film("prism").warrantyYears, "ar")}) ويُسعَّر لكل سيارة. ويتوفر ULTIMATE، فيلم VTEK الرائد اللامع بضمان ${yearsPhrase(ULTIMATE_WARRANTY_YEARS, "ar")}، بالطلب الخاص للرول.`,
    },
  },
  {
    q: {
      en: "Is a full front enough, or should I get a full body?",
      ar: "هل تكفي الواجهة الكاملة أم أختار الهيكل بالكامل؟",
    },
    a: {
      en: `A full front covers the panels that take stone chips on Qatar's highways — bonnet, front bumper, fenders, mirrors and headlights — from {{ppf:armor.full-front.sedan}} on a sedan in VORQN ARMOR. A full body (from {{ppf:armor.full-body.sedan}}) adds the doors, sides, roof and rear against sand abrasion, parking scuffs and wash swirls, and suits a new or high-value car you plan to keep.`,
      ar: `تغطي الواجهة الكاملة القطع التي تتعرض للحصى على الطرق السريعة في قطر — الكبوت والصدام الأمامي والرفارف والمرايا والمصابيح — بسعر يبدأ من {{ppf:armor.full-front.sedan}} للسيدان بفيلم VORQN ARMOR. أما الهيكل بالكامل (من {{ppf:armor.full-body.sedan}}) فيضيف الأبواب والجوانب والسقف والخلفية لحمايتها من احتكاك الرمل وخدوش المواقف ودوائر الغسيل، وهو الأنسب لسيارة جديدة أو عالية القيمة تنوي الاحتفاظ بها.`,
    },
  },
  {
    q: {
      en: "Can I protect only some panels?",
      ar: "هل يمكنني حماية بعض القطع فقط؟",
    },
    a: {
      en: `Yes. Pick "Choose panels" in the quote builder and tap the panels you want. The estimate updates as you go, starts at {{ppfpanels:armor}} and never exceeds the full-body price for your car; we confirm the final price on WhatsApp.`,
      ar: `نعم. اختر «اختر القطع» في أداة التسعير وحدّد القطع التي تريدها. يتحدّث السعر التقديري فوراً، ويبدأ من {{ppfpanels:armor}} ولا يتجاوز سعر الهيكل بالكامل لسيارتك، ونؤكد السعر النهائي عبر واتساب.`,
    },
  },
  {
    q: {
      en: "What is the difference between the film warranty and the workmanship cover?",
      ar: "ما الفرق بين ضمان الفيلم وضمان التركيب؟",
    },
    a: {
      en: `The film warranty covers the film itself when an approved installer fits it. On VORQN films (ARMOR ${yearsPhrase(film("armor").warrantyYears, "en")}, ARMOR X ${yearsPhrase(film("armor-x").warrantyYears, "en")}) it covers yellowing, cracking, peeling, bubbling and edges lifting because of the adhesive, for the car's first owner. On VTEK films it covers manufacturing defects such as bubbling, cracking, peeling and fading: PRO ${yearsPhrase(film("pro").warrantyYears, "en")}, PRO PLUS ${yearsPhrase(film("pro-plus").warrantyYears, "en")}, MATTE and PRISM ${yearsPhrase(film("matte").warrantyYears, "en")}, and ULTIMATE ${yearsPhrase(ULTIMATE_WARRANTY_YEARS, "en")} (special roll order). Each job is registered with the film's brand. ABK's separate 12-month fitting guarantee covers the installation itself: edge lifting, bubbles or misalignment. It does not cover accidents, stone impacts, improper washing or pressure-washing the film edges, repairs done elsewhere or paint defects recorded at drop-off.`,
      ar: `يغطي ضمان الفيلم الفيلمَ نفسه عندما يركّبه مُركّب معتمد. في أفلام VORQN (ARMOR لمدة ${yearsPhrase(film("armor").warrantyYears, "ar")} وARMOR X لمدة ${yearsPhrase(film("armor-x").warrantyYears, "ar")}) يغطي الاصفرار والتشقق والتقشّر والفقاعات وارتفاع الحواف بسبب اللاصق، لمالك السيارة الأول. وفي أفلام VTEK يغطي عيوب التصنيع مثل الفقاعات والتشقق والتقشّر وبهتان اللون: PRO لمدة ${yearsPhrase(film("pro").warrantyYears, "ar")}، وPRO PLUS لمدة ${yearsPhrase(film("pro-plus").warrantyYears, "ar")}، وMATTE وPRISM لمدة ${yearsPhrase(film("matte").warrantyYears, "ar")}، وULTIMATE لمدة ${yearsPhrase(ULTIMATE_WARRANTY_YEARS, "ar")} (بالطلب الخاص للرول). ويُسجَّل كل عمل لدى علامة الفيلم. أما ضمان التركيب المنفصل من ABK لمدة 12 شهراً فيغطي التركيب نفسه: ارتفاع الحواف أو الفقاعات أو عدم الاستقامة. ولا يشمل الحوادث أو ضربات الحصى أو الغسيل غير السليم أو الغسيل بالضغط العالي على حواف الفيلم أو الإصلاحات في مكان آخر أو عيوب الطلاء المسجَّلة عند الاستلام.`,
    },
  },
  {
    q: {
      en: "What if something goes wrong with the film or the fitting?",
      ar: "ماذا لو حدثت مشكلة في الفيلم أو التركيب؟",
    },
    a: {
      en: `Message ABK on WhatsApp with photos. We inspect it and arrange the repair with the installer. Covered fitting problems in the first 12 months are put right at no cost. For a film defect we take the claim to the film's brand. VORQN LABS confirms a claim within 2 business days and decides within 10 business days of receiving your photos and installation record; if it accepts, an approved installer replaces the film. VTEK's terms start every claim with the original installer, and VTEK makes the final decision on whether it is a manufacturing defect. For MATTE and PRISM fitted through ABK in Doha, VTEK covers the first ${yearsPhrase(VTEK_MATTE_PRISM_YEARS, "en")}. ABK then covers the same film defects for a total of ${yearsPhrase(film("matte").warrantyYears, "en")} from installation. VTEK says its warranty can be transferred to a new owner with proof of purchase; VORQN's stays with the first owner.`,
      ar: `راسل ABK على واتساب مع صور للمشكلة. نفحصها ونرتّب الإصلاح مع المُركّب. وتُعالج مشكلات التركيب المشمولة خلال أول 12 شهراً دون أي تكلفة. وفي حال عيب في الفيلم نرفع المطالبة إلى علامة الفيلم. تؤكد VORQN LABS استلام المطالبة خلال يومي عمل، وتبتّ فيها خلال 10 أيام عمل من استلام صورك وسجل التركيب، وعند قبولها يستبدل مُركّب معتمد الفيلم. أما VTEK فتبدأ شروطها كل مطالبة بالمُركّب الأصلي، وتقرر بشكل نهائي ما إذا كان العيب عيب تصنيع. عند تركيب MATTE أو PRISM عبر ABK في الدوحة، تغطي VTEK عيوب الفيلم خلال أول ${yearsPhrase(VTEK_MATTE_PRISM_YEARS, "ar")}. ثم تتولى ABK تغطية العيوب نفسها حتى اكتمال ${yearsPhrase(film("matte").warrantyYears, "ar")} من تاريخ التركيب. وتذكر VTEK أن ضمانها يمكن نقله إلى مالك جديد مع إثبات الشراء، أما ضمان VORQN فيبقى للمالك الأول.`,
    },
  },
  {
    q: {
      en: "Can I fit PPF on a new car, or after a repaint?",
      ar: "هل يمكن تركيب PPF على سيارة جديدة أو بعد إعادة الطلاء؟",
    },
    a: {
      en: "Yes on a new car: VTEK says factory paint is fully cured when the car leaves the assembly line. After a respray VTEK recommends waiting about 2 months so the paint cures fully. Tell us in the booking form if the car was recently repainted.",
      ar: "نعم للسيارة الجديدة: تقول VTEK إن طلاء المصنع يكون مكتمل التصلّب عند خروج السيارة من خط التجميع. أما بعد إعادة الطلاء فتوصي VTEK بالانتظار نحو شهرين ليتصلب الطلاء تماماً. أخبرنا في نموذج الحجز إن كانت السيارة أُعيد طلاؤها مؤخراً.",
    },
  },
  {
    q: {
      en: "Can PPF handle sandstorms and gravel on Qatar highways (Al Shamal and Salwa roads)?",
      ar: "هل يتحمل فيلم PPF العواصف الرملية وحصى الطرق السريعة في قطر (طريق الشمال وطريق سلوى)؟",
    },
    a: {
      en: "PPF takes the hit instead of your paint. The transparent polyurethane layer absorbs stone chips and sand abrasion on roads like Al Shamal and Salwa, and its self-healing top layer closes light swirl marks from washing and dust. No film makes paint chip-proof, and VTEK notes that a scratch cutting all the way through the self-healing layer will not heal, which is why highway drivers should cover at least the full front.",
      ar: "يتحمل الفيلم الصدمة بدلاً من طلاء سيارتك. تمتص طبقة البولي يوريثان الشفافة ضربات الحصى واحتكاك الرمل على طرق مثل الشمال وسلوى، وتعالج طبقتها العلوية ذاتية الإصلاح الخدوش الخفيفة ودوائر الغسيل والغبار. لا يجعل أي فيلم الطلاء محصّناً ضد الحصى، وتنبّه VTEK إلى أن الخدش الذي يخترق الطبقة ذاتية الإصلاح بالكامل لا يلتئم، ولذلك ننصح من يقود كثيراً على الطرق السريعة بتغطية الواجهة الكاملة على الأقل.",
    },
  },
  {
    q: {
      en: "Can PPF damage my paint when it is removed?",
      ar: "هل يمكن أن يضر فيلم PPF بالطلاء عند إزالته؟",
    },
    a: {
      en: "VTEK says it is highly unlikely, because factory paint bonds to the panel far more strongly than the film bonds to the paint. It still recommends having the film removed by a professional following its published guidelines. VORQN's warranty covers original factory paint lifted by the adhesive, as long as an approved installer removes the film. Old film on a car we are fitting is removed first.",
      ar: "تقول VTEK إن ذلك مستبعد جداً، لأن التصاق الطلاء الأصلي بالقطعة أقوى بكثير من التصاق الفيلم بالطلاء. ومع ذلك توصي بأن يزيل الفيلمَ مختصٌّ وفق إرشاداتها المنشورة. ويغطي ضمان VORQN طلاء المصنع الأصلي إذا انتزعه اللاصق، بشرط أن يزيل الفيلمَ مُركّب معتمد. ونزيل أي فيلم قديم على السيارة قبل التركيب.",
    },
  },
  {
    q: {
      en: "What is the difference between genuine TPU and cheap PVC or TPH film?",
      ar: "ما الفرق بين فيلم TPU الأصلي وأفلام PVC أو TPH الرخيصة؟",
    },
    a: {
      en: "Paint protection film should be made of TPU, thermoplastic polyurethane. VORQN ARMOR and ARMOR X are TPU films with a written warranty of 8 and 10 years. VTEK Weather Armor is TPU-based too, with a written 8 to 12-year warranty on installed films (15 years on special-order ULTIMATE rolls). Each job is registered with the film's brand. Be careful with films sold without a named manufacturer, a stated warranty term or a way to verify the installation, and ask any installer which film they use and where its warranty can be checked.",
      ar: "ينبغي أن يُصنع فيلم حماية الطلاء من TPU أي البولي يوريثان الحراري. وفيلما VORQN ARMOR وARMOR X من مادة TPU بضمان مكتوب مدته 8 و10 سنوات. وفيلم VTEK Weather Armor قائم على TPU أيضاً، ويأتي بضمان مكتوب من 8 إلى 12 سنة للأفلام المركَّبة (و15 سنة لرولات ULTIMATE بالطلب الخاص). ويُسجَّل كل عمل لدى علامة الفيلم. احذر من الأفلام التي تُباع دون ذكر الشركة المصنّعة أو مدة الضمان أو وسيلة للتحقق من التركيب، واسأل أي مُركّب عن الفيلم الذي يستخدمه وأين يمكن التحقق من ضمانه.",
    },
  },
  {
    q: {
      en: "Can I combine PPF installation with ceramic coating?",
      ar: "هل يمكنني دمج تركيب PPF مع الطلاء السيراميكي؟",
    },
    a: {
      en: "Yes, but the order matters. VTEK advises against putting a wax, sealant or ceramic coating on the paint before the film, because it lowers the film's grip on the paint; any coating goes on after installation. On top of the film VTEK recommends only a PPF-specific coating such as Autotriz PPF & Vinyl Wrap Coating, because most nano ceramic coatings are silicone-based and do not bond well to the film. On VORQN film ask us first: solvents, harsh chemicals or polishing compound on it end the warranty.",
      ar: "نعم، لكن الترتيب مهم. تنصح VTEK بعدم وضع شمع أو سيلانت أو طلاء سيراميك على الطلاء قبل الفيلم لأنه يضعف التصاق الفيلم بالطلاء؛ وأي طبقة حماية تُوضع بعد التركيب. وفوق الفيلم توصي VTEK بطبقة مخصصة لأفلام PPF فقط مثل Autotriz PPF & Vinyl Wrap Coating، لأن معظم طلاءات النانو السيراميك تعتمد على السيليكون ولا تلتصق جيداً بالفيلم. أما على فيلم VORQN فاسألنا أولاً، لأن المذيبات أو المواد الكيميائية القاسية أو مركبات التلميع تنهي الضمان.",
    },
  },
  {
    q: {
      en: "Where in Doha is the PPF installation performed?",
      ar: "أين يتم تركيب فيلم الحماية في الدوحة؟",
    },
    a: {
      en: "At an approved installer's centre in Doha, chosen by ABK. We confirm the location and drop-off instructions with your appointment slot. It is convenient from Mesaimeer, Al Rayyan, Lusail, West Bay, The Pearl, Al Wakrah and Al Khor.",
      ar: "لدى مركز تركيب معتمد في الدوحة تختاره ABK. نؤكد الموقع وإرشادات تسليم السيارة مع موعدك. وهو قريب من مسيمير والريان ولوسيل والخليج الغربي واللؤلؤة والوكرة والخور.",
    },
  },
  {
    q: {
      en: "I'm not sure which category my car falls under. How can I get an exact offer?",
      ar: "لست متأكداً من الفئة التي تُحسب عليها سيارتي. كيف أحصل على عرض سعر دقيق؟",
    },
    a: {
      en: `Search by make or model and select your vehicle to see its size and installed prices. If it is missing, select “My car isn’t listed” and enter your vehicle details for a custom offer on WhatsApp.`,
      ar: `ابحث بالماركة أو الطراز واختر سيارتك لمعرفة فئتها والأسعار شاملة التركيب. إذا لم تجدها، اختر «سيارتي غير مدرجة» وأدخل البيانات لتصلك تسعيرة مخصصة عبر واتساب.`,
    },
  },
  {
    q: {
      en: "Can I have PPF fitted to my own car in the UAE?",
      ar: "هل يمكنني تركيب PPF لسيارتي في الإمارات؟",
    },
    a: {
      en: `Yes. ABK offers VTEK film fitted in Sharjah. In PRO PLUS, with a ${UAE_WARRANTY_YEARS}-year film warranty there, Partial Front starts at AED {{ppfnum:pro-plus.front-end}} and Full Body at AED {{ppfnum:pro-plus.full-body}}, fitting included. Our Doha team takes UAE bookings on WhatsApp at ${SITE.phone}. Prices, warranties and online booking on this page apply to Qatar.`,
      ar: `نعم. توفّر ABK تركيب أفلام VTEK في الشارقة. يبدأ سعر فيلم PRO PLUS، مع ضمان للفيلم هناك ${yearsPhrase(UAE_WARRANTY_YEARS, "ar")}، من {{ppfnum:pro-plus.front-end}} د.إ للواجهة الجزئية و{{ppfnum:pro-plus.full-body}} د.إ للهيكل بالكامل شاملاً التركيب. يستقبل فريقنا في الدوحة حجوزات الإمارات عبر واتساب على الرقم \u200e${SITE.phone}\u200e. الأسعار والضمانات والحجز الإلكتروني في هذه الصفحة تخص قطر.`,
    },
  },
];

export const PPF_INSTALL_FAQ = [...PPF_BOOKING_FAQ, ...PPF_MORE_FAQ];
