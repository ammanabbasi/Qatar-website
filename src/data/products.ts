/**
 * Typed product catalogue for ABK Trading & Service.
 *
 * Add/remove products by editing this file. Schema intentionally mirrors a CMS
 * document shape so migration to Sanity (or similar) later is copy-paste.
 *
 * Image paths are relative to /public and optimized at runtime by Next.js Image.
 */

export type BrandKey =
  | "VTEK"
  | "Vertek"
  | "Autotriz"
  | "Briller"
  | "Grizzly"
  | "InstaFinish"
  | "Getsun"
  | "ABK"
  | "SmartCar"
  | "GrunesAuto"
  | "VORQN"
  | "Other";

// Ten flat categories, listed in CATEGORIES in process order (film first).
export type CategoryKey =
  | "film"
  | "shampoo"
  | "polish"
  | "ceramic"
  | "dressing"
  | "tyre"
  | "interior"
  | "cleaners"
  | "tools"
  | "fragrance";

// Task-based sub-filter inside a category. Keys are globally unique and never
// equal a category key; CATEGORY_USES says which uses belong to which category.
export type UseKey =
  | "ppf-film"
  | "window-tint"
  | "install-care"
  | "wash-wax"
  | "foam-wash"
  | "compound"
  | "pad"
  | "spray-wax"
  | "trim-dressing"
  | "restorer"
  | "wheel-cleaner"
  | "tyre-shine"
  | "applicator"
  | "interior-clean"
  | "glass-care"
  | "interior-protect"
  | "degrease"
  | "all-purpose"
  | "adhesive-remover"
  | "towel"
  | "sponge"
  | "sprayer";

export type PackKey = "retail" | "trade";

export type AudienceScope = "b2c" | "b2b" | "both";

export type LocalizedText = { en: string; ar: string };

/**
 * Live stock, from the admin. Absent until the item has had its first stock
 * count: the website then shows it exactly as before. Never a number.
 */
export type StockState = "in" | "out";

export type ProductVariant = {
  id: string;
  size: LocalizedText;
  priceQar: number;
  price: LocalizedText;
  originalPriceQar?: number;
  originalPrice?: LocalizedText;
  slug: string;
  badge?: LocalizedText;
  stock?: StockState;
};

export type Product = {
  slug: string;
  brand: BrandKey;
  category: CategoryKey;
  // Required on every product whose category has uses (see CATEGORY_USES),
  // omitted on the rest, and always one of that category's own uses.
  use?: UseKey;
  name: LocalizedText;
  shortDesc: LocalizedText;
  longDesc: LocalizedText;
  images: string[];
  specs?: Array<{ label: LocalizedText; value: LocalizedText }>;
  price?: LocalizedText;
  priceQar?: number;
  originalPrice?: LocalizedText;
  originalPriceQar?: number;
  audience: AudienceScope;
  featured?: boolean; // star products
  highlight?: "briller-color" | "vertek-premium"; // special visual treatment hints
  variants?: ProductVariant[];
  // Every pack volume in millilitres the listing states (a 4 L jug is 4000).
  // Drives the Pack facet via isTradePack(); omitted where no size is stated.
  volumesMl?: number[];
  // Tie-break inside a category + use group for the Recommended sort: lower
  // first, default 0, then catalogue order.
  rank?: number;
  // The brand's own page for this product, in each language, linked on the
  // product page as its official page (VORQN: vorqnlabs.com).
  officialUrl?: LocalizedText;
  // The quote panel's packaging line, in place of the category default (film:
  // "Master Roll: 1.52m × 15m"), for a product whose roll differs or whose
  // brand publishes no roll size.
  packaging?: LocalizedText;
  // Announced but not stocked yet (VORQN, owner 2026-12-11): the product page
  // says "Coming soon" in place of a stock line and price, and cards show it
  // in place of "Price on request".
  comingSoon?: boolean;
  // Available by special order. Keep the quote controls, omit showroom stock claims.
  specialOrder?: boolean;
  // For a product with sizes: "out" only when every size is out. Each size has its own.
  stock?: StockState;
  // ISO date (YYYY-MM-DD). Bump when product copy/images change so the sitemap
  // signals a real update to crawlers. Sites that lie with `lastmod=now` on
  // every URL get demoted by Google's freshness heuristic.
  updatedAt?: string;
};

// Initial product data publication date. Used as the fallback `updatedAt`
// when individual products don't set one. Bump per-product as catalogue
// entries are revised.
export const PRODUCT_DEFAULT_UPDATED_AT = "2026-04-22";

// Section 4 of the booking terms distinguishes the manufacturer's period from ABK's total.
const mattePrismWarranty = {
  en: "VTEK covers manufacturing defects for 5 years. For installations booked through ABK in Doha, ABK then covers the same defects until 8 years from the fitting date.",
  ar: "تغطي VTEK عيوب التصنيع لمدة ٥ سنوات. عند حجز التركيب عبر ABK في الدوحة، تتولى ABK بعدها تغطية العيوب نفسها حتى اكتمال ٨ سنوات من تاريخ التركيب.",
};

export const PRODUCTS: Product[] = [
  // ───── VTEK (formerly Vertek) — Paint Protection Film (STAR)
  {
    slug: "vtek-ppf-weather-armor-ultimate",
    specialOrder: true,
    brand: "VTEK",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VTEK PPF — Weather Armor ULTIMATE",
      ar: "VTEK — فيلم حماية الطلاء Weather Armor ULTIMATE",
    },
    shortDesc: {
      en: "VTEK's flagship gloss paint protection film: Polycarbonate Diol-based TPU, self-healing ultra-gloss finish and a 15-year VTEK warranty.",
      ar: "فيلم VTEK الرائد اللامع لحماية الطلاء: TPU قائم على البولي كربونات ديول، لمسة لامعة فائقة ذاتية الإصلاح وضمان VTEK لمدة 15 سنة.",
    },
    longDesc: {
      en: "VTEK® Weather Armor™ ULTIMATE is the top of VTEK's Weather Armor range. VTEK engineers it with Polycarbonate Diol-based (PCDL) TPU and describes exceptional clarity, superior stretchability and strong resistance to yellowing, chemical stains and impact damage, with a self-healing, ultra-gloss finish built for long-term durability in harsh climates. VTEK warrants it for 15 years against manufacturing defects such as bubbling, cracking, peeling and fading when it is professionally installed by an authorised installer, and each installation is registered on VTEK's NFC e-Warranty. In Qatar ABK supplies ULTIMATE by special roll order.",
      ar: "يأتي فيلم VTEK® Weather Armor™ ULTIMATE على رأس مجموعة Weather Armor من VTEK. تصنعه VTEK من TPU قائم على البولي كربونات ديول (PCDL)، وتصفه بنقاء استثنائي ومرونة فائقة في الشد ومقاومة قوية للاصفرار والبقع الكيميائية وأضرار الصدمات، مع لمسة لامعة فائقة ذاتية الإصلاح مصممة للمتانة الطويلة في المناخات القاسية. وتضمنه VTEK لمدة 15 سنة ضد عيوب التصنيع مثل الفقاعات والتشقق والتقشّر وبهتان اللون عند تركيبه باحتراف لدى مُركّب معتمد، ويُسجَّل كل تركيب في ضمان VTEK الإلكتروني NFC. وتوفّر ABK فيلم ULTIMATE في قطر بالطلب الخاص للرول.",
    },
    images: [
      "/products/vtek/vtek-weather-armor-ultimate-v2.webp",
    ],
    specs: [
      {
        label: { en: "Material", ar: "المادة" },
        value: { en: "Polycarbonate Diol-based (PCDL) TPU", ar: "TPU قائم على البولي كربونات ديول (PCDL)" },
      },
      {
        label: { en: "Finish", ar: "التشطيب" },
        value: { en: "Ultra-gloss", ar: "لمعان فائق" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "15-Year VTEK Warranty", ar: "ضمان VTEK لمدة ١٥ سنة" },
      },
      {
        label: { en: "Warranty registration", ar: "تسجيل الضمان" },
        value: { en: "VTEK NFC e-Warranty (check: nfc.vtekfilms.com/verify)", ar: "ضمان VTEK الإلكتروني NFC (التحقق: nfc.vtekfilms.com/verify)" },
      },
      {
        label: { en: "Availability", ar: "التوفر" },
        value: { en: "Special roll order", ar: "بالطلب الخاص للرول" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-12-14",
  },
  {
    slug: "vtek-ppf-weather-armor-pro",
    brand: "VTEK",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VTEK PPF — Weather Armor PRO",
      ar: "VTEK — فيلم حماية الطلاء Weather Armor PRO",
    },
    shortDesc: {
      en: "Proven performance paint protection film with robust scratch resistance, high optical gloss and 10-year warranty.",
      ar: "فيلم حماية طلاء عالي الأداء والموثوقية بمقاومة قوية للخدوش ولمعان بصري نقي وضمان 10 سنوات.",
    },
    longDesc: {
      en: "VTEK® Weather Armor™ PRO offers an excellent balance of protection, gloss, and flexibility. It provides robust resistance to scratches, stains, and weathering while maintaining outstanding optical transparency. Designed for professional installers seeking reliability and easy handling, PRO ensures long-lasting protection for both daily drivers and premium vehicles across Qatar. Backed by a 10-year warranty.",
      ar: "يوفر فيلم VTEK® Weather Armor™ PRO توازناً ممتازاً بين الحماية واللمعان والمرونة العالية. يمنح مقاومة قوية للخدوش والبقع والعوامل الجوية مع الحفاظ على شفافية بصرية نقية. صُمم لتسهيل عملية التركيب الاحترافي وضمان حماية موثوقة طويلة الأمد للسيارات اليومية والفاخرة في قطر، مع ضمان لمدة 10 سنوات.",
    },
    images: [
      "/products/vtek/vtek-weather-armor-pro.webp",
    ],
    specs: [
      {
        label: { en: "Material", ar: "المادة" },
        value: { en: "TPU (VTEK Weather Armor)", ar: "TPU (VTEK Weather Armor)" },
      },
      {
        label: { en: "Finish", ar: "التشطيب" },
        value: { en: "High optical clarity gloss", ar: "لمعان عالي الشفافية والنقاء" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "10-Year VTEK Warranty", ar: "ضمان VTEK لمدة ١٠ سنوات" },
      },
      {
        label: { en: "Warranty registration", ar: "تسجيل الضمان" },
        value: { en: "VTEK NFC e-Warranty (check: nfc.vtekfilms.com/verify)", ar: "ضمان VTEK الإلكتروني NFC (التحقق: nfc.vtekfilms.com/verify)" },
      },
      {
        label: { en: "Handling", ar: "التركيب" },
        value: { en: "Smooth installation with balanced flexibility", ar: "تركيب سلس بمرونة متوازنة ومطواعية عالية" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-10-20",
  },
  {
    slug: "vtek-ppf-weather-armor-pro-plus",
    brand: "VTEK",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VTEK PPF — Weather Armor PRO PLUS",
      ar: "VTEK — فيلم حماية الطلاء Weather Armor PRO PLUS",
    },
    shortDesc: {
      en: "Step-up gloss grade of VTEK's Weather Armor paint protection film, above PRO, with a 12-year VTEK warranty.",
      ar: "فئة اللمعان الأعلى من أفلام VTEK Weather Armor لحماية الطلاء، فوق PRO، مع ضمان VTEK لمدة ١٢ سنة.",
    },
    longDesc: {
      en: "VTEK® Weather Armor™ PRO PLUS is the step-up gloss grade above Weather Armor PRO, priced higher. Like every Weather Armor film it is a TPU paint protection film with a self-healing top layer, and it carries VTEK's 12-year warranty against manufacturing defects such as bubbling, cracking, peeling and fading when professionally installed by an authorised installer. Each installation is registered on VTEK's NFC e-Warranty. Ask ABK on WhatsApp what PRO PLUS adds for your car.",
      ar: "فيلم VTEK® Weather Armor™ PRO PLUS هو فئة اللمعان الأعلى من Weather Armor PRO وبسعر أعلى. ومثل كل أفلام Weather Armor فهو فيلم TPU لحماية الطلاء بطبقة علوية ذاتية الإصلاح، ويحمل ضمان VTEK لمدة ١٢ سنة ضد عيوب التصنيع مثل الفقاعات والتشقق والتقشّر وبهتان اللون عند تركيبه باحتراف لدى مُركّب معتمد. ويُسجَّل كل تركيب في ضمان VTEK الإلكتروني NFC. اسأل ABK عبر واتساب عمّا يضيفه PRO PLUS لسيارتك.",
    },
    images: [
      "/products/vtek/vtek-weather-armor-pro-plus.webp",
    ],
    specs: [
      {
        label: { en: "Material", ar: "المادة" },
        value: { en: "TPU (VTEK Weather Armor)", ar: "TPU (VTEK Weather Armor)" },
      },
      {
        label: { en: "Finish", ar: "التشطيب" },
        value: { en: "Gloss, step-up grade", ar: "لامع، فئة أعلى" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "12-Year VTEK Warranty", ar: "ضمان VTEK لمدة ١٢ سنة" },
      },
      {
        label: { en: "Warranty registration", ar: "تسجيل الضمان" },
        value: { en: "VTEK NFC e-Warranty (check: nfc.vtekfilms.com/verify)", ar: "ضمان VTEK الإلكتروني NFC (التحقق: nfc.vtekfilms.com/verify)" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-12-14",
  },
  {
    slug: "vtek-ppf-weather-armor-matte",
    brand: "VTEK",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VTEK PPF — Weather Armor MATTE",
      ar: "VTEK — فيلم حماية الطلاء Weather Armor MATTE (مطفي)",
    },
    shortDesc: {
      en: "Satin matte paint protection film with 8 years of film cover when you book installation through ABK in Doha.",
      ar: "فيلم حماية طلاء بلمسة ساتان مطفية مع ضمان للفيلم لمدة ٨ سنوات عند حجز التركيب عبر ABK في الدوحة.",
    },
    longDesc: {
      en: `For a bold, non-reflective look, VTEK® Weather Armor™ MATTE provides stealthy protection without sacrificing durability. VTEK describes its satin matte finish as resisting UV rays, road salt and grime, keeping the vehicle looking fresh with minimal upkeep. MATTE turns factory gloss paint into a satin finish, or protects factory matte paint, while guarding against stone chips and scratches. ${mattePrismWarranty.en}`,
      ar: `لإطلالة جريئة وغير عاكسة، يمنح فيلم VTEK® Weather Armor™ MATTE حماية خفية دون المساس بالمتانة. وتصف VTEK لمسته الساتان المطفية بأنها تقاوم الأشعة فوق البنفسجية وملح الطرق والأوساخ وتحافظ على مظهر السيارة بأقل قدر من العناية. يحوّل الطلاء اللامع إلى مظهر ساتان مطفي أو يحمي الطلاء المطفي الأصلي، مع حماية من الحصى والخدوش. ${mattePrismWarranty.ar}`,
    },
    images: [
      "/products/vtek/vtek-weather-armor-matte-v2.webp",
    ],
    specs: [
      {
        label: { en: "Finish", ar: "التشطيب" },
        value: { en: "Satin matte, non-reflective", ar: "ساتان مطفي غير عاكس" },
      },
      {
        label: { en: "Material", ar: "المادة" },
        value: { en: "TPU (VTEK Weather Armor)", ar: "TPU (VTEK Weather Armor)" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "5 years from VTEK, 8 years total with ABK installation in Doha", ar: "٥ سنوات من VTEK، وإجمالي ٨ سنوات عند التركيب عبر ABK في الدوحة" },
      },
      {
        label: { en: "Warranty registration", ar: "تسجيل الضمان" },
        value: { en: "VTEK NFC e-Warranty (check: nfc.vtekfilms.com/verify)", ar: "ضمان VTEK الإلكتروني NFC (التحقق: nfc.vtekfilms.com/verify)" },
      },
      {
        label: { en: "Maintenance", ar: "العناية" },
        value: { en: "Low maintenance, easy wash", ar: "صيانة سهلة وغسيل يسير" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-12-28",
  },
  {
    slug: "vtek-ppf-weather-armor-prism",
    brand: "VTEK",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VTEK PPF — Weather Armor PRISM (Color PPF)",
      ar: "VTEK — فيلم حماية الطلاء الملون Weather Armor PRISM",
    },
    shortDesc: {
      en: "Premium colored paint protection film combining dynamic restyling with rock chip defense and color stability.",
      ar: "فيلم حماية طلاء ملون يجمع بين تغيير لون السيارة الرياضي وحماية الطلاء الأصلية من الصدمات وثبات اللون.",
    },
    longDesc: {
      en: `VTEK® Weather Armor™ PRISM is a premium-grade coloured paint protection film. VTEK describes strong defence against scratches, chips and stains, advanced adhesive technology that stays in place in extreme weather, and flexible, conformable film that is easy to install. Choose a colour to restyle your vehicle while the factory paint stays protected underneath. ${mattePrismWarranty.en}`,
      ar: `فيلم VTEK® Weather Armor™ PRISM فيلم ملوّن عالي الجودة لحماية الطلاء. وتصفه VTEK بحماية قوية من الخدوش والحصى والبقع، وتقنية لاصقة متقدمة تبقى ثابتة في الظروف الجوية القاسية، وفيلم مرن سهل التشكيل والتركيب. اختر لوناً يغيّر مظهر سيارتك بينما يبقى طلاء المصنع محمياً تحته. ${mattePrismWarranty.ar}`,
    },
    images: [
      "/products/vtek/vtek-weather-armor-prism-v2.webp",
    ],
    specs: [
      {
        label: { en: "Material", ar: "المادة" },
        value: { en: "Colour TPU (VTEK Weather Armor)", ar: "TPU ملوّن (VTEK Weather Armor)" },
      },
      {
        label: { en: "Colors Available", ar: "الألوان المتوفرة" },
        value: { en: "Gloss Piano Black, Matte Black, Nardo Grey, Metallic Blue, Pearl White, Satin Metals", ar: "أسود بيانو لامع، أسود مطفي، رمادي ناردو، أزرق ميتاليك، أبيض لؤلؤي، معادن ساتان" },
      },
      {
        label: { en: "Adhesion", ar: "الالتصاق" },
        value: { en: "Advanced adhesive for extreme weather (VTEK)", ar: "مادة لاصقة متقدمة للظروف الجوية القاسية (VTEK)" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "5 years from VTEK, 8 years total with ABK installation in Doha", ar: "٥ سنوات من VTEK، وإجمالي ٨ سنوات عند التركيب عبر ABK في الدوحة" },
      },
      {
        label: { en: "Warranty registration", ar: "تسجيل الضمان" },
        value: { en: "VTEK NFC e-Warranty (check: nfc.vtekfilms.com/verify)", ar: "ضمان VTEK الإلكتروني NFC (التحقق: nfc.vtekfilms.com/verify)" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-12-28",
  },
  // ───── VTEK — Solar Armor Window Tints (STAR)
  {
    slug: "vtek-window-tints",
    brand: "VTEK",
    category: "film",
    use: "window-tint",
    name: {
      en: "VTEK Solar Armor VUE — Nano-Ceramic Window Tint",
      ar: "VTEK Solar Armor VUE — فيلم تظليل النوافذ نانو سيراميك",
    },
    shortDesc: {
      en: "High-definition clarity and thermal shielding with denser GRX®-infused nano-ceramic particles. Cuts burning solar heat while maintaining razor-sharp optical visibility. 10-year e-warranty.",
      ar: "توازن مثالي بين وضوح الرؤية عالي الدقة والعزل الحراري بجزيئات GRX® النانو سيراميكية الكثيفة. يقلل حرارة الشمس الشديدة مع رؤية نقية تماماً وضمان إلكتروني 10 سنوات.",
    },
    longDesc: {
      en: "The perfect balance of high-definition clarity and thermal shielding. Engineered with a higher density of GRX®-infused nano-ceramic particles, VUE targets the intense wavelengths of solar heat. It dramatically cuts down the burning sensation on your skin while maintaining a pristine, razor-sharp view from the inside looking out.\n\nKey Features:\n• Advanced GRX® Layer: Denser nano-particles for a major step up in heat relief.\n• Pristine Optical View: Eliminates the \"milky\" haze common in lower-tier tints.\n• Blinding Glare Defense: Drastically cuts down harsh sunlight and oncoming headlights.\n• Premium Style: Adds a sleek, factory-tinted aesthetic with enhanced cabin privacy.",
      ar: "التوازن المثالي بين الوضوح فائق الدقة والعزل الحراري الفائق. صُمم فيلم VUE بكثافة أعلى من جزيئات النانو سيراميك المشبعة بتقنية GRX® لاستهداف أطوال موجات الحرارة الشمسية الشديدة، مما يقلل الإحساس بحرارة الشمس على البشرة مع الحفاظ على رؤية نقية وحادة من الداخل.\n\nالمميزات الرئيسية:\n• طبقة GRX® المتقدمة: جزيئات نانوية أكثر كثافة لتخفيف حراري مضاعف.\n• رؤية بصرية نقية: تقضي على الغباش والضبابية الشائعة في أفلام التظليل العادية.\n• مقاومة الوهج الشديد: تقلل بشكل كبير من سطوع أشعة الشمس وأضواء السيارات المقابلة.\n• مظهر فاخر وأنيق: تمنح السيارة مظهراً أنيقاً يشبه تظليل المصنع مع تعزيز الخصوصية داخل المقصورة.",
    },
    images: [
      "/products/vtek/vtek-solar-armor-window-tint.webp",
      "/products/vtek/vtek-solar-armor-tints-lineup.webp",
    ],
    specs: [
      {
        label: { en: "Series", ar: "السلسلة" },
        value: { en: "VUE Series (Solar Armor)", ar: "سلسلة VUE (Solar Armor)" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Advanced GRX® Nano-Ceramic", ar: "تقنية النانو سيراميك GRX® المتقدمة" },
      },
      {
        label: { en: "Optical Clarity", ar: "الوضوح البصري" },
        value: { en: "High-Definition Clarity & Anti-Glare", ar: "وضوح فائق الدقة ومقاومة الوهج" },
      },
      {
        label: { en: "Fitting in Qatar", ar: "التركيب في قطر" },
        value: { en: "Rear side doors, with a Traffic Department permit", ar: "الأبواب الخلفية الجانبية بتصريح من إدارة المرور" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "10-Year e-Warranty", ar: "ضمان إلكتروني لمدة ١٠ سنوات" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-11-03",
  },
  {
    slug: "vtek-solar-armor-apex",
    brand: "VTEK",
    category: "film",
    use: "window-tint",
    name: {
      en: "VTEK Solar Armor APEX — Ultra Nano-Ceramic Window Tint",
      ar: "VTEK Solar Armor APEX — فيلم تظليل النوافذ الترا نانو سيراميك",
    },
    shortDesc: {
      en: "VTEK's flagship Solar Armor film: its highest concentration of GRX® nano-ceramic for maximum infrared heat rejection, metal-free for zero signal interference, with a 15-year VTEK e-warranty.",
      ar: "فيلم Solar Armor الرائد من VTEK: أعلى تركيز من نانو سيراميك GRX® لأقصى عزل للأشعة تحت الحمراء، خالٍ من المعادن فلا يشوّش على الإشارات، مع ضمان VTEK إلكتروني لمدة 15 سنة.",
    },
    longDesc: {
      en: "VTEK® Solar Armor™ APEX is the top film in VTEK's Solar Armor range (APEX, VUE, CORE). It layers VTEK's highest concentration of its proprietary GRX® nano-ceramic formula into a thermal barrier built to repel maximum infrared heat, so a car parked in the midday Doha sun stays cooler and the AC works less. It contains no dyes or metals, so GPS, phone signals and keyless entry are unaffected, and its scratch-resistant coat guards against peeling, bubbling and fading. VTEK describes the performance but publishes no heat-rejection percentage. Backed by VTEK's 15-year NFC e-warranty.",
      ar: "VTEK® Solar Armor™ APEX هو الفيلم الأعلى في سلسلة Solar Armor من VTEK (APEX وVUE وCORE). يجمع أعلى تركيز من تركيبة النانو سيراميك GRX® الخاصة بـ VTEK في طبقات تشكّل حاجزاً حرارياً لصد أقصى قدر من الأشعة تحت الحمراء، فتبقى السيارة المتوقفة تحت شمس الدوحة أبرد ويعمل المكيّف أقل. لا يحتوي على أصباغ أو معادن، فلا يؤثر على الملاحة أو إشارات الهاتف أو المفتاح الذكي، وطبقته المقاومة للخدش تحميه من التقشر والفقاعات والبهتان. تصف VTEK الأداء لكنها لا تنشر نسبة مئوية لعزل الحرارة. مدعوم بضمان VTEK الإلكتروني NFC لمدة 15 سنة.",
    },
    images: [
      "/products/vtek/vtek-solar-armor-apex.webp",
      "/products/vtek/vtek-solar-armor-tints-lineup.webp",
    ],
    specs: [
      {
        label: { en: "Series", ar: "السلسلة" },
        value: { en: "APEX Flagship Series (Solar Armor)", ar: "سلسلة APEX الرائدة (Solar Armor)" },
      },
      {
        label: { en: "Heat Rejection", ar: "العزل الحراري" },
        value: { en: "Maximum in the Solar Armor range (VTEK publishes no percentage)", ar: "الأعلى في سلسلة Solar Armor (لا تنشر VTEK نسبة مئوية)" },
      },
      {
        label: { en: "UV Defense", ar: "حماية الأشعة" },
        value: { en: "Blocks UV (VTEK publishes 99% for its entry CORE film)", ar: "يحجب الأشعة فوق البنفسجية (تنشر VTEK نسبة 99% لفيلم CORE الأساسي)" },
      },
      {
        label: { en: "Signal Friendly", ar: "الإشارات اللاسلكية" },
        value: { en: "100% Non-Metallic / Zero Signal Interference", ar: "غير معدني ١٠٠٪ / بدون أي تشويش على الإشارات" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "15-Year e-Warranty", ar: "ضمان إلكتروني لمدة ١٥ سنة" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-12-10",
  },
  {
    slug: "vtek-solar-armor-iconic",
    brand: "VTEK",
    category: "film",
    use: "window-tint",
    name: {
      en: "VTEK Solar Armor ICONIC — Carbon Ceramic Window Tint",
      ar: "VTEK Solar Armor ICONIC — فيلم تظليل النوافذ كربون سيراميك",
    },
    shortDesc: {
      en: "High-performance carbon-ceramic hybrid window film engineered for deep fade-resistant color, superior heat reduction, and 10-year e-warranty.",
      ar: "فيلم تظليل نوافذ هجين من الكربون والسيراميك عالي الأداء بلون عميق مقاوم للبهتان، عزل حراري متميز وضمان إلكتروني 10 سنوات.",
    },
    longDesc: {
      en: "VTEK® Solar Armor™ ICONIC combines advanced carbon particles with nano-ceramic technology to produce a rich, non-fading charcoal finish that never turns purple. Engineered to handle intense Gulf solar exposure, ICONIC provides substantial heat dissipation, glare minimization, and passenger privacy while maintaining pristine interior clarity. Backed by a 10-year e-warranty.",
      ar: "يجمع VTEK® Solar Armor™ ICONIC بين جزيئات الكربون المتقدمة وتقنية النانو سيراميك لمنح لون فحمي عميق وثابت لا يتغير لونه أبداً مع مرور السنين. صُمم لمقاومة أشعة الشمس الشديدة في الخليج مع توفير عزل حراري ممتاز وتخفيف للوهج وتعزيز الخصوصية مع وضوح الرؤية من الداخل. وهو مدعوم بضمان إلكتروني لمدة 10 سنوات.",
    },
    images: [
      "/products/vtek/vtek-solar-armor-iconic.webp",
      "/products/vtek/vtek-solar-armor-tints-lineup.webp",
    ],
    specs: [
      {
        label: { en: "Series", ar: "السلسلة" },
        value: { en: "ICONIC Hybrid Series (Solar Armor)", ar: "سلسلة ICONIC الهجينة (Solar Armor)" },
      },
      {
        label: { en: "Technology", ar: "التقنية" },
        value: { en: "Carbon-Ceramic Hybrid Matrix", ar: "مصفوفة هجينة من الكربون والسيراميك" },
      },
      {
        label: { en: "Color Stability", ar: "ثبات اللون" },
        value: { en: "Fade-Resistant Deep Charcoal / Never Turns Purple", ar: "لون فحمي فاخر مقاوم للبهتان ولا يتحول للبنفسجي" },
      },
      {
        label: { en: "Fitting in Qatar", ar: "التركيب في قطر" },
        value: { en: "Rear side doors, with a Traffic Department permit", ar: "الأبواب الخلفية الجانبية بتصريح من إدارة المرور" },
      },
      {
        label: { en: "Warranty", ar: "الضمان" },
        value: { en: "10-Year e-Warranty", ar: "ضمان إلكتروني لمدة ١٠ سنوات" },
      },
    ],
    audience: "both",
    featured: true,
    highlight: "vertek-premium",
    updatedAt: "2026-11-03",
  },

  // ───── VORQN LABS — Paint Protection Film & Nano Ceramic Window Tint
  // Quote-only. Names, specs and warranty terms are the ones vorqnlabs.com
  // publishes, linked per product (`officialUrl`). No manufacturing origin and
  // no "manufacturer"; COLOR has no published warranty term, so none is given.
  {
    slug: "vorqn-armor-ppf",
    brand: "VORQN",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VORQN LABS ARMOR — Clear Self-Healing PPF",
      ar: "VORQN LABS ARMOR — فيلم حماية طلاء شفاف ذاتي الإصلاح",
    },
    shortDesc: {
      en: "Clear, self-healing paint protection film for everyday driving, with an 8-year written warranty backed by VORQN LABS LLC.",
      ar: "فيلم حماية طلاء شفاف ذاتي الإصلاح للقيادة اليومية، بضمان مكتوب مدته 8 سنوات تلتزم به VORQN LABS LLC.",
    },
    longDesc: {
      en: "VORQN LABS ARMOR is a clear gloss paint protection film for daily drivers. It shields the paint against stone chips, scratches and stains while the paint keeps its own gloss and colour, and its self-healing top layer lets light swirl marks fade with warmth. It repels water and resists yellowing. VORQN LABS LLC issues and backs its 8-year written warranty for film fitted by an approved installer. ABK is an appointed VORQN distributor in Qatar. We supply ARMOR by the roll, or fitted to your car at a VORQN-approved partner centre in Doha for a fixed price.",
      ar: "فيلم VORQN LABS ARMOR فيلم شفاف لامع لحماية الطلاء لمن يقود يوميًا. يقي الطلاء من ضربات الحصى والخدوش والبقع مع احتفاظه بلمعانه ولونه الأصليين، وتتيح طبقته العلوية ذاتية الإصلاح تلاشي الخدوش السطحية الخفيفة مع الدفء. ويطرد المياه ويقاوم الاصفرار. وتصدر VORQN LABS LLC ضمانه المكتوب لمدة 8 سنوات وتلتزم به للفيلم الذي يركّبه مُركّب معتمد. وABK موزّع معتمد لـ VORQN في قطر. نوفر فيلم ARMOR بالرول، أو مع التركيب على سيارتك في مركز شريك معتمد من VORQN في الدوحة بسعر ثابت.",
    },
    images: ["/products/vorqn/vorqn-armor-box.webp"],
    specs: [
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Clear gloss", ar: "شفاف لامع" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "TPU", ar: "TPU" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" } },
      { label: { en: "Thickness", ar: "السماكة" }, value: { en: "7.5 mil (about 190.5 µm)", ar: "7.5 ميل (نحو 190.5 ميكرومتر)" } },
      { label: { en: "Elongation at break", ar: "الاستطالة عند القطع" }, value: { en: "At least 295%", ar: "لا تقل عن 295%" } },
      { label: { en: "Weathering test (QUV, 2,000 hours)", ar: "اختبار التجوية (QUV، 2,000 ساعة)" }, value: { en: "Delta under 1.5", ar: "قيمة دلتا أقل من 1.5" } },
      { label: { en: "Roll size", ar: "مقاس الرول" }, value: { en: "1.52 m × 15 m", ar: "1.52 م × 15 م" } },
      { label: { en: "Warranty", ar: "الضمان" }, value: { en: "8 years, non-transferable, backed by VORQN LABS LLC", ar: "8 سنوات، غير قابل للتحويل، تلتزم به VORQN LABS LLC" } },
    ],
    audience: "both",
    packaging: { en: "Master roll: 1.52 m × 15 m", ar: "رول رئيسي: 1.52 م × 15 م" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/paint-protection-film/armor",
      ar: "https://vorqnlabs.com/ar/products/paint-protection-film/armor",
    },
    updatedAt: "2027-01-01",
  },
  {
    slug: "vorqn-armor-x-ppf",
    brand: "VORQN",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VORQN LABS ARMOR\u00A0X — Flagship Clear PPF",
      ar: "VORQN LABS ARMOR\u00A0X — أرقى أفلام حماية الطلاء الشفافة",
    },
    shortDesc: {
      en: "VORQN's flagship clear paint protection film, with a self-healing top layer and a 10-year written warranty backed by VORQN LABS LLC.",
      ar: "أرقى أفلام VORQN الشفافة لحماية الطلاء، بطبقة علوية ذاتية الإصلاح وضمان مكتوب مدته 10 سنوات تلتزم به VORQN LABS LLC.",
    },
    longDesc: {
      en: "VORQN LABS ARMOR\u00A0X is the highest grade of VORQN's clear paint protection film. It shields the paint against stone chips, scratches and stains, its self-healing top layer lets light swirl marks fade with warmth, and it repels water and resists yellowing. It stretches further than ARMOR before it tears (at least 340%, against 295%) and carries a longer warranty: 10 years, issued and backed by VORQN LABS LLC for film fitted by an approved installer. ABK is an appointed VORQN distributor in Qatar. We supply ARMOR\u00A0X by the roll, or fitted to your car at a VORQN-approved partner centre in Doha for a fixed price.",
      ar: "فيلم VORQN LABS ARMOR\u00A0X هو أعلى درجة في أفلام VORQN الشفافة لحماية الطلاء. يقي الطلاء من ضربات الحصى والخدوش والبقع، وتتيح طبقته العلوية ذاتية الإصلاح تلاشي الخدوش السطحية الخفيفة مع الدفء، ويطرد المياه ويقاوم الاصفرار. ويتمدّد أكثر من ARMOR قبل أن يتمزّق (لا يقل عن 340% مقابل 295%) ويحمل ضمانًا أطول: 10 سنوات، تصدره VORQN LABS LLC وتلتزم به للفيلم الذي يركّبه مُركّب معتمد. وABK موزّع معتمد لـ VORQN في قطر. نوفر فيلم ARMOR\u00A0X بالرول، أو مع التركيب على سيارتك في مركز شريك معتمد من VORQN في الدوحة بسعر ثابت.",
    },
    images: ["/products/vorqn/vorqn-armor-x-box.webp"],
    specs: [
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Clear gloss", ar: "شفاف لامع" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "TPU", ar: "TPU" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Self-healing top layer", ar: "طبقة علوية ذاتية الإصلاح" } },
      { label: { en: "Thickness", ar: "السماكة" }, value: { en: "7.5 mil (about 190.5 µm)", ar: "7.5 ميل (نحو 190.5 ميكرومتر)" } },
      { label: { en: "Elongation at break", ar: "الاستطالة عند القطع" }, value: { en: "At least 340%", ar: "لا تقل عن 340%" } },
      { label: { en: "Weathering test (QUV, 2,000 hours)", ar: "اختبار التجوية (QUV، 2,000 ساعة)" }, value: { en: "Delta under 1.5", ar: "قيمة دلتا أقل من 1.5" } },
      { label: { en: "Roll size", ar: "مقاس الرول" }, value: { en: "1.52 m × 15 m", ar: "1.52 م × 15 م" } },
      { label: { en: "Warranty", ar: "الضمان" }, value: { en: "10 years, non-transferable, backed by VORQN LABS LLC", ar: "10 سنوات، غير قابل للتحويل، تلتزم به VORQN LABS LLC" } },
    ],
    audience: "both",
    packaging: { en: "Master roll: 1.52 m × 15 m", ar: "رول رئيسي: 1.52 م × 15 م" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/paint-protection-film/armor-x",
      ar: "https://vorqnlabs.com/ar/products/paint-protection-film/armor-x",
    },
    updatedAt: "2027-01-01",
  },
  {
    slug: "vorqn-matte-ppf",
    brand: "VORQN",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VORQN LABS MATTE — Matte PPF",
      ar: "VORQN LABS MATTE — فيلم حماية طلاء مطفي",
    },
    shortDesc: {
      en: "Matte paint protection film for factory matte paint, or to give gloss paint a matte look, with an 8-year written warranty.",
      ar: "فيلم حماية طلاء مطفي للطلاء المطفي الأصلي، أو لمنح الطلاء اللامع مظهرًا مطفيًا، بضمان مكتوب مدته 8 سنوات.",
    },
    longDesc: {
      en: "VORQN LABS MATTE is a matte-finish paint protection film. It protects paint that is already matte, or gives gloss paint a matte look, and shields it against stone chips, scratches and stains. VORQN LABS LLC issues and backs its 8-year written warranty for film fitted by an approved installer. MATTE is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha. Ask about it on WhatsApp.",
      ar: "فيلم VORQN LABS MATTE فيلم لحماية الطلاء بتشطيب مطفي. يحمي الطلاء المطفي أصلًا، أو يمنح الطلاء اللامع مظهرًا مطفيًا، ويقيه من ضربات الحصى والخدوش والبقع. وتصدر VORQN LABS LLC ضمانه المكتوب لمدة 8 سنوات وتلتزم به للفيلم الذي يركّبه مُركّب معتمد. ويتوفر فيلم MATTE قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة. اسأل عنه عبر واتساب.",
    },
    images: ["/products/vorqn/vorqn-matte-box.webp"],
    specs: [
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Matte", ar: "مطفي" } },
      { label: { en: "Use", ar: "الاستخدام" }, value: { en: "Matte paint, or a matte look on gloss paint", ar: "الطلاء المطفي، أو مظهر مطفي على الطلاء اللامع" } },
      { label: { en: "Warranty", ar: "الضمان" }, value: { en: "8 years, non-transferable, backed by VORQN LABS LLC", ar: "8 سنوات، غير قابل للتحويل، تلتزم به VORQN LABS LLC" } },
    ],
    audience: "both",
    packaging: { en: "Roll size on request", ar: "مقاس الرول عند الطلب" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/paint-protection-film/matte",
      ar: "https://vorqnlabs.com/ar/products/paint-protection-film/matte",
    },
    comingSoon: true,
    updatedAt: "2026-12-22",
  },
  {
    slug: "vorqn-color-ppf",
    brand: "VORQN",
    category: "film",
    use: "ppf-film",
    name: {
      en: "VORQN LABS COLOR — Colour-Change PPF",
      ar: "VORQN LABS COLOR — فيلم حماية طلاء لتغيير اللون",
    },
    shortDesc: {
      en: "Colour-change paint protection film: a new colour for the car without a repaint, while the original paint stays protected underneath.",
      ar: "فيلم حماية طلاء لتغيير اللون: لون جديد للسيارة دون إعادة طلائها، مع حماية الطلاء الأصلي تحته.",
    },
    longDesc: {
      en: "VORQN LABS COLOR is a colour-change paint protection film. It gives the car a new colour without a repaint, protects the original paint underneath and shields it against stone chips, scratches and stains. VORQN LABS does not publish a warranty term for COLOR, so ask ABK about it on WhatsApp. COLOR is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha.",
      ar: "فيلم VORQN LABS COLOR فيلم لحماية الطلاء وتغيير اللون. يمنح السيارة لونًا جديدًا دون إعادة طلائها، ويحمي الطلاء الأصلي تحته ويقيه من ضربات الحصى والخدوش والبقع. ولا تنشر VORQN LABS مدة ضمان لفيلم COLOR، فاسأل ABK عنها عبر واتساب. ويتوفر فيلم COLOR قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة.",
    },
    images: ["/products/vorqn/vorqn-color-box.webp"],
    specs: [
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Colour change", ar: "تغيير اللون" } },
      { label: { en: "Use", ar: "الاستخدام" }, value: { en: "A new colour without a repaint", ar: "لون جديد دون إعادة الطلاء" } },
    ],
    audience: "both",
    packaging: { en: "Roll size on request", ar: "مقاس الرول عند الطلب" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/paint-protection-film/color",
      ar: "https://vorqnlabs.com/ar/products/paint-protection-film/color",
    },
    comingSoon: true,
    updatedAt: "2026-12-22",
  },
  {
    slug: "vorqn-nano-window-tint",
    brand: "VORQN",
    category: "film",
    use: "window-tint",
    name: {
      en: "VORQN LABS NANO — Nano Ceramic Window Tint",
      ar: "VORQN LABS NANO — تظليل نوافذ نانو سيراميك",
    },
    shortDesc: {
      en: "Nano ceramic window tint in six shades: blocks 99% of UV and 95% of infrared, with an 8-year written warranty.",
      ar: "تظليل نوافذ نانو سيراميك بست درجات: يحجب 99% من الأشعة فوق البنفسجية و95% من الأشعة تحت الحمراء، بضمان مكتوب مدته 8 سنوات.",
    },
    longDesc: {
      en: "VORQN LABS NANO is a nano ceramic window tint for a cooler, more comfortable cabin. It blocks 99% of UV and 95% of infrared in every shade, and keeps out 55% to 92% of the sun's total energy depending on the shade, so the car need not go dark to stay cool. It comes in six shades, from very dark to light, and is designed not to interfere with phones, GPS or toll tags. VORQN LABS LLC issues and backs its 8-year written warranty for film fitted by an approved installer. In Qatar, tint film is allowed on the rear side doors with a Traffic Department permit. NANO is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha. Ask about it on WhatsApp.",
      ar: "تظليل VORQN LABS NANO تظليل نوافذ نانو سيراميك لمقصورة أبرد وأكثر راحة. يحجب 99% من الأشعة فوق البنفسجية و95% من الأشعة تحت الحمراء في كل الدرجات، ويحجب من 55% إلى 92% من إجمالي طاقة الشمس حسب الدرجة، فلا حاجة إلى تظليل داكن لتبقى السيارة باردة. ويتوفر بست درجات من الداكن جدًا إلى الفاتح، وصُمِّم بحيث لا يؤثر في الهاتف أو نظام تحديد المواقع أو أجهزة رسوم الطرق. وتصدر VORQN LABS LLC ضمانه المكتوب لمدة 8 سنوات وتلتزم به للفيلم الذي يركّبه مُركّب معتمد. وفي قطر يُسمح بفيلم التظليل على الأبواب الخلفية الجانبية بتصريح من إدارة المرور. ويتوفر تظليل NANO قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة. اسأل عنه عبر واتساب.",
    },
    images: ["/products/vorqn/vorqn-nano-box.webp"],
    specs: [
      { label: { en: "Construction", ar: "بنية الفيلم" }, value: { en: "Nano ceramic", ar: "نانو سيراميك" } },
      { label: { en: "TSER by shade (VLT)", ar: "TSER حسب الدرجة (VLT)" }, value: { en: "1% VLT: 92%; 5% VLT: 88%; 20% VLT: 70%; 35% VLT: 65%; 50% VLT: 60%; 70% VLT: 55%", ar: "نفاذية 1%: 92%؛ نفاذية 5%: 88%؛ نفاذية 20%: 70%؛ نفاذية 35%: 65%؛ نفاذية 50%: 60%؛ نفاذية 70%: 55%" } },
      { label: { en: "Infrared rejected (IRR)", ar: "حجب الأشعة تحت الحمراء" }, value: { en: "95%, every shade (reported value; IRR alone is not overall heat rejection)", ar: "95% في كل الدرجات (قيمة معلَنة؛ ولا يعبّر حجب الأشعة تحت الحمراء وحده عن إجمالي العزل الحراري)" } },
      { label: { en: "UV rejected (UVR)", ar: "حجب الأشعة فوق البنفسجية" }, value: { en: "99%, every shade", ar: "99% في كل الدرجات" } },
      { label: { en: "Total solar energy rejected (TSER)", ar: "إجمالي الطاقة الشمسية المحجوبة" }, value: { en: "55% to 92%, by shade (reported values)", ar: "من 55% إلى 92% حسب الدرجة (قيم معلَنة)" } },
      { label: { en: "Thickness", ar: "السماكة" }, value: { en: "2 mil (about 50.8 µm)", ar: "2 ميل (نحو 50.8 ميكرومتر)" } },
      { label: { en: "Roll size", ar: "مقاس الرول" }, value: { en: "1.52 m × 30 m", ar: "1.52 م × 30 م" } },
      { label: { en: "Fitting in Qatar", ar: "التركيب في قطر" }, value: { en: "Rear side doors, with a Traffic Department permit", ar: "الأبواب الخلفية الجانبية بتصريح من إدارة المرور" } },
      { label: { en: "Warranty", ar: "الضمان" }, value: { en: "8 years, non-transferable, backed by VORQN LABS LLC", ar: "8 سنوات، غير قابل للتحويل، تلتزم به VORQN LABS LLC" } },
    ],
    audience: "both",
    packaging: { en: "Master roll: 1.52 m × 30 m", ar: "رول رئيسي: 1.52 م × 30 م" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/window-film/nano",
      ar: "https://vorqnlabs.com/ar/products/window-film/nano",
    },
    comingSoon: true,
    updatedAt: "2026-12-22",
  },
  {
    slug: "vorqn-nano-x-window-tint",
    brand: "VORQN",
    category: "film",
    use: "window-tint",
    name: {
      en: "VORQN LABS NANO\u00A0X — Flagship Nano Ceramic Window Tint",
      ar: "VORQN LABS NANO\u00A0X — أرقى تظليل نوافذ نانو سيراميك",
    },
    shortDesc: {
      en: "VORQN's flagship nano ceramic window tint in seven shades: blocks 99% of UV and 99% of infrared, with a 10-year written warranty.",
      ar: "أرقى تظليل نانو سيراميك من VORQN بسبع درجات: يحجب 99% من الأشعة فوق البنفسجية و99% من الأشعة تحت الحمراء، بضمان مكتوب مدته 10 سنوات.",
    },
    longDesc: {
      en: "VORQN LABS NANO\u00A0X is the highest grade of VORQN's nano ceramic window tint. It blocks 99% of UV and 99% of infrared in every shade, and keeps out 55% to 85% of the sun's total energy depending on the shade. It comes in seven shades, from very dark to light, and is designed not to interfere with phones, GPS or toll tags. Its warranty is longer than NANO's: 10 years, issued and backed by VORQN LABS LLC for film fitted by an approved installer. In Qatar, tint film is allowed on the rear side doors with a Traffic Department permit. NANO\u00A0X is coming soon to ABK, an appointed VORQN distributor in Qatar, with fitting at a partner centre in Doha. Ask about it on WhatsApp.",
      ar: "تظليل VORQN LABS NANO\u00A0X هو أعلى درجة في تظليل النانو سيراميك من VORQN. يحجب 99% من الأشعة فوق البنفسجية و99% من الأشعة تحت الحمراء في كل الدرجات، ويحجب من 55% إلى 85% من إجمالي طاقة الشمس حسب الدرجة. ويتوفر بسبع درجات من الداكن جدًا إلى الفاتح، وصُمِّم بحيث لا يؤثر في الهاتف أو نظام تحديد المواقع أو أجهزة رسوم الطرق. وضمانه أطول من ضمان NANO، إذ تبلغ مدته 10 سنوات، وتصدره VORQN LABS LLC وتلتزم به للفيلم الذي يركّبه مُركّب معتمد. وفي قطر يُسمح بفيلم التظليل على الأبواب الخلفية الجانبية بتصريح من إدارة المرور. ويتوفر تظليل NANO\u00A0X قريبًا لدى ABK، وهي موزّع معتمد لـ VORQN في قطر، مع التركيب في مركز شريك في الدوحة. اسأل عنه عبر واتساب.",
    },
    images: ["/products/vorqn/vorqn-nano-x-box.webp"],
    specs: [
      { label: { en: "Construction", ar: "بنية الفيلم" }, value: { en: "Nano ceramic", ar: "نانو سيراميك" } },
      { label: { en: "TSER by shade (VLT)", ar: "TSER حسب الدرجة (VLT)" }, value: { en: "5% VLT: 85%; 15% VLT: 70%; 20% VLT: 68%; 35% VLT: 65%; 50% VLT: 60%; 60% VLT: 58%; 70% VLT: 55%", ar: "نفاذية 5%: 85%؛ نفاذية 15%: 70%؛ نفاذية 20%: 68%؛ نفاذية 35%: 65%؛ نفاذية 50%: 60%؛ نفاذية 60%: 58%؛ نفاذية 70%: 55%" } },
      { label: { en: "Infrared rejected (IRR)", ar: "حجب الأشعة تحت الحمراء" }, value: { en: "99%, every shade (reported value; IRR alone is not overall heat rejection)", ar: "99% في كل الدرجات (قيمة معلَنة؛ ولا يعبّر حجب الأشعة تحت الحمراء وحده عن إجمالي العزل الحراري)" } },
      { label: { en: "UV rejected (UVR)", ar: "حجب الأشعة فوق البنفسجية" }, value: { en: "99%, every shade", ar: "99% في كل الدرجات" } },
      { label: { en: "Total solar energy rejected (TSER)", ar: "إجمالي الطاقة الشمسية المحجوبة" }, value: { en: "55% to 85%, by shade (reported values)", ar: "من 55% إلى 85% حسب الدرجة (قيم معلَنة)" } },
      { label: { en: "Thickness", ar: "السماكة" }, value: { en: "2 mil (about 50.8 µm)", ar: "2 ميل (نحو 50.8 ميكرومتر)" } },
      { label: { en: "Roll size", ar: "مقاس الرول" }, value: { en: "1.52 m × 30 m", ar: "1.52 م × 30 م" } },
      { label: { en: "Fitting in Qatar", ar: "التركيب في قطر" }, value: { en: "Rear side doors, with a Traffic Department permit", ar: "الأبواب الخلفية الجانبية بتصريح من إدارة المرور" } },
      { label: { en: "Warranty", ar: "الضمان" }, value: { en: "10 years, non-transferable, backed by VORQN LABS LLC", ar: "10 سنوات، غير قابل للتحويل، تلتزم به VORQN LABS LLC" } },
    ],
    audience: "both",
    packaging: { en: "Master roll: 1.52 m × 30 m", ar: "رول رئيسي: 1.52 م × 30 م" },
    officialUrl: {
      en: "https://vorqnlabs.com/en/products/window-film/nano-x",
      ar: "https://vorqnlabs.com/ar/products/window-film/nano-x",
    },
    comingSoon: true,
    updatedAt: "2026-12-22",
  },

  // ───── Briller Car Care (STAR — line of colored car-wash products)
  {
    slug: "briller-wash-and-wax",
    brand: "Briller",
    category: "shampoo",
    use: "wash-wax",
    name: {
      en: "Briller Wash & Wax",
      ar: "Briller — شامبو وشمع",
    },
    shortDesc: {
      en: "Concentrated wash + wax car shampoo with All-in-One CA Tech™. High gloss, water-beading finish.",
      ar: "شامبو مركّز للغسيل والتشميع في خطوة واحدة بتقنية CA Tech™. لمعان عالي وطرد للماء.",
    },
    longDesc: {
      en: "Briller's All-in-One CA Tech™ formula cleans and waxes in a single wash. Produces thick, safe suds that lift dirt without scratching, then leaves a durable hydrophobic layer for a water-beading high-gloss finish. Available in 20L bulk in blue, red or green — ideal for car washes and detailing shops.",
      ar: "تركيبة Briller CA Tech™ تنظف وتشمع في غسلة واحدة. رغوة كثيفة وآمنة ترفع الأوساخ دون خدش، وتترك طبقة طاردة للماء تعطي لمعاناً عالياً. متوفر في عبوات 20 لتر بألوان أزرق وأحمر وأخضر — مثالي لمحطات الغسيل وورش التلميع.",
    },
    images: [
      "/products/briller/briller-wash-and-wax-blue-green.webp",
      "/products/briller/briller-wash-and-wax-red.webp",
      "/products/briller/briller-wash-and-wax-green.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 350 (Was QAR 400)", ar: "٣٥٠ ر.ق (سابقاً ٤٠٠ ر.ق)" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B505", ar: "B505" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:50", ar: "١:٥٠" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "With wax", ar: "مع شمع" } },
      { label: { en: "Colours", ar: "الألوان" }, value: { en: "Blue, Red & Green", ar: "أزرق وأحمر وأخضر" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 350", ar: "٣٥٠ ر.ق" },
    priceQar: 350,
    originalPrice: { en: "QAR 400", ar: "٤٠٠ ر.ق" },
    originalPriceQar: 400,
    audience: "both",
    featured: true,
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-10-09",
  },
  {
    slug: "briller-multipurpose-cleaner",
    brand: "Briller",
    category: "cleaners",
    use: "all-purpose",
    name: {
      en: "Briller Multipurpose Cleaner",
      ar: "Briller — منظف متعدد الأغراض",
    },
    shortDesc: {
      en: "Lemon-scented foaming cleaner, safe on leather, fabric, plastic and interiors. All-in-One CA Tech™.",
      ar: "منظف رغوي برائحة الليمون، آمن على الجلد والقماش والبلاستيك والمقصورة الداخلية. بتقنية CA Tech™.",
    },
    longDesc: {
      en: "Briller Multipurpose Cleaner lifts dirt from every interior surface — fabric, plastic, leather, carpet. Foaming action penetrates deep, elevates luxury feel with enhanced fabric softener results.",
      ar: "منظف Briller يرفع الأوساخ من جميع أسطح السيارة الداخلية — قماش، بلاستيك، جلد، موكيت. رغوة عميقة تنظف بفعالية مع ملمس فاخر.",
    },
    images: ["/products/briller/briller-multipurpose-cleaner-b502.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 350 (Was QAR 400)", ar: "٣٥٠ ر.ق (سابقاً ٤٠٠ ر.ق)" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B502", ar: "B502" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:5", ar: "١:٥" } },
      { label: { en: "Scent", ar: "الرائحة" }, value: { en: "Lemon", ar: "ليمون" } },
      { label: { en: "Safe on", ar: "آمن على" }, value: { en: "Leather · Fabric · Plastic · Interior", ar: "الجلد · القماش · البلاستيك · المقصورة الداخلية" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 350", ar: "٣٥٠ ر.ق" },
    priceQar: 350,
    originalPrice: { en: "QAR 400", ar: "٤٠٠ ر.ق" },
    originalPriceQar: 400,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-10-09",
  },
  {
    slug: "briller-quick-tyre-shine",
    brand: "Briller",
    category: "tyre",
    use: "tyre-shine",
    name: {
      en: "Briller Quick Tyre Shine",
      ar: "Briller — ملمع الإطارات السريع",
    },
    shortDesc: {
      en: "Aqua-based 20L commercial tyre shine (SKU B503) — deep, sling-free finish inside and out. Made in Canada.",
      ar: "ملمع إطارات مائي بعبوة ٢٠ لتر للورش والمغاسل (B503) — لمعان فائق دون تطاير. صُنع في كندا.",
    },
    longDesc: {
      en: "Briller Quick Tyre Shine (B503) is a Canadian-made, aqua-based tyre and rubber dressing supplied in a 20 L commercial drum for car washes, detailing studios, and fleet bays in Qatar. Formulated to bond evenly to clean, dry tyre sidewalls without greasy sling-off onto painted doors and fenders, leaving a rich, weather-resistant sheen.",
      ar: "ملمع الإطارات السريع Briller Quick Tyre Shine (رقم المنتج B503) تركيبة مائية كندية الصنع متوفرة ببرميل تجاري سعة ٢٠ لتر لمغاسل السيارات ومراكز التلميع في قطر. يلتصق بانتظام على جدران الإطارات النظيفة والجافة ليمنح لمعاناً غنياً ومقاوماً للعوامل الجوية دون تطاير دهني على هيكل السيارة.",
    },
    images: ["/products/briller/briller-quick-tyre-shine.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B503", ar: "B503" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Base", ar: "الأساس" }, value: { en: "Aqua-based, sling-free blend", ar: "تركيبة مائية بدون تطاير" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-11-16",
  },
  {
    slug: "briller-glass-cleaner",
    brand: "Briller",
    category: "interior",
    use: "glass-care",
    name: {
      en: "Briller Glass Cleaner",
      ar: "Briller — منظف الزجاج",
    },
    shortDesc: {
      en: "Ready-to-use 20L streak-free glass cleaner (SKU B504) with All-in-One CA Tech™. Made in Canada.",
      ar: "منظف زجاج جاهز للاستخدام بعبوة ٢٠ لتر بدون خطوط (B504) بتقنية CA Tech™. صُنع في كندا.",
    },
    longDesc: {
      en: "Briller Glass Cleaner (B504) is a professional ready-to-use automotive glass cleaner powered by Canadian All-in-One CA Tech™ in an economical 20 L workshop drum. Spray directly onto cool interior or exterior windshields, side windows, and mirrors and wipe with a clean microfibre towel to dissolve cabin haze, fingerprints, dust film, and insect residue without streaks.",
      ar: "منظف الزجاج الاحترافي Briller Glass Cleaner (رقم المنتج B504) تركيبة كندية بتقنية All-in-One CA Tech™ جاهزة للاستخدام المباشر بدون تخفيف في برميل اقتصادي سعة ٢٠ لتر. يزيل الضباب الدهني الداخلي وبصمات الأصابع وغبار الطرق وبقايا الحشرات عن الزجاج الأمامي والجانبي والمرايا بصفاء تام ودون ترك خطوط.",
    },
    images: ["/products/briller/briller-glass-cleaner-new.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 265", ar: "٢٦٥ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B504", ar: "B504" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "Direct (use as is)", ar: "مباشر (يُستخدم كما هو)" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 265", ar: "٢٦٥ ر.ق" },
    priceQar: 265,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-11-16",
  },
  {
    slug: "briller-heavy-duty-degreaser",
    brand: "Briller",
    category: "cleaners",
    use: "degrease",
    name: {
      en: "Briller Heavy Duty Degreaser",
      ar: "Briller — مزيل الشحوم عالي الفعالية",
    },
    shortDesc: {
      en: "Professional heavy-duty degreaser with All-in-One CA Tech™. Formulated for tough stains, heavy grease, engine oil and rust. 1:5 dilution ratio. For exterior use only. Made in Canada.",
      ar: "مزيل شحوم احترافي عالي الفعالية بتقنية CA Tech™. مصمم للبقع الصعبة والشحوم وزيوت المحركات والصدأ. نسبة تخفيف ١:٥. للاستخدام الخارجي فقط. صُنع في كندا.",
    },
    longDesc: {
      en: "Briller Heavy Duty Degreaser is an industrial-strength, Canadian-engineered degreaser powered by All-in-One CA Tech™. Formulated for commercial detail shops, car washes, and fleet maintenance facilities. Available in a 20 L bulk drum.\n\nEngineered specifically to dissolve and lift the toughest contaminants — including baked-on grease, engine oil buildup, heavy road grime, industrial stains, and rust residue. Highly concentrated formula dilutes 1:5 with water for maximum cleaning efficiency and cost savings.\n\nRecommended for exterior use only.",
      ar: "مزيل الشحوم فائق القوة Briller Heavy Duty Degreaser تركيبة كندية صناعية متطورة تعمل بتقنية All-in-One CA Tech™. مصمم لمراكز العناية بالسيارات والورش ومحطات الغسيل. متوفر ببرميل سعة ٢٠ لتر.\n\nمصمم خصيصاً لإذابة وإزالة أصعب الملوثات والترسبات — بما في ذلك الشحوم المستعصية، تراكمات زيوت المحركات، أوساخ الطريق الثقيلة، البقع الصناعية، وبقايا الصدأ. تركيبة مركزة تُخفف بنسبة ١:٥ مع الماء لأقصى كفاءة تنظيف وتوفير اقتصادي.\n\nيُنصح باستخدامه للأسطح الخارجية فقط.",
    },
    images: ["/products/briller/briller-heavy-duty-degreaser-b507.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 300", ar: "٣٠٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B507", ar: "B507" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:5 with water", ar: "١:٥ مع الماء" } },
      { label: { en: "Targets", ar: "الاستخدام" }, value: { en: "Tough stains · Grease · Engine oil · Rust", ar: "البقع الصعبة · الشحوم · زيت المحرك · الصدأ" } },
      { label: { en: "Recommended use", ar: "الاستخدام الموصى به" }, value: { en: "Exterior use only", ar: "للاستخدام الخارجي فقط" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "All-in-One CA Tech™", ar: "تقنية All-in-One CA Tech™" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 300", ar: "٣٠٠ ر.ق" },
    priceQar: 300,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-10-09",
  },

  {
    slug: "briller-alloy-rim-cleaner",
    brand: "Briller",
    category: "tyre",
    use: "wheel-cleaner",
    name: {
      en: "Briller Alloy Rim Cleaner",
      ar: "Briller — منظف الجنوط الألمنيوم",
    },
    shortDesc: {
      en: "Cleans well, safe on alloy rims and safe for chrome. All-in-One CA Tech™. 1:4 dilution. Made in Canada.",
      ar: "ينظف بفعالية، آمن على جنوط الألمنيوم وآمن على الكروم. بتقنية CA Tech™. نسبة تخفيف ١:٤. صُنع في كندا.",
    },
    longDesc: {
      en: "Briller Alloy Rim Cleaner is a Canadian-made wheel cleaner powered by All-in-One CA Tech™. It cleans well while staying safe on alloy rims and safe for chrome. Cool the wheels, spray the formula evenly, let it dwell for 30 seconds to 2 minutes without drying, agitate with a soft brush if needed, and rinse thoroughly with water. Dilutes 1:4 for economical bulk use. Available in 20 L — ideal for car washes and detailing shops.",
      ar: "منظف الجنوط Briller Alloy Rim Cleaner تركيبة كندية بتقنية All-in-One CA Tech™. ينظف بفعالية وهو آمن على جنوط الألمنيوم وآمن على الكروم. برّد الجنوط، رشّ المنتج بالتساوي، واتركه من ٣٠ ثانية إلى دقيقتين دون أن يجف، ثم افركه بفرشاة ناعمة عند الحاجة واشطفه جيداً بالماء. يُخفف بنسبة ١:٤ للاستخدام الاقتصادي. متوفر بعبوة ٢٠ لتر — مثالي لمحطات الغسيل وورش التلميع.",
    },
    images: ["/products/briller/briller-alloy-rim-cleaner.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 300 (Was QAR 350)", ar: "٣٠٠ ر.ق (سابقاً ٣٥٠ ر.ق)" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B506", ar: "B506" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:4", ar: "١:٤" } },
      { label: { en: "Safe on", ar: "آمن على" }, value: { en: "Alloy rims · Chrome", ar: "جنوط الألمنيوم · الكروم" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "All-in-One CA Tech™", ar: "تقنية All-in-One CA Tech™" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 300", ar: "٣٠٠ ر.ق" },
    priceQar: 300,
    originalPrice: { en: "QAR 350", ar: "٣٥٠ ر.ق" },
    originalPriceQar: 350,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-10-09",
  },

  // ───── Autotriz — Detailing Chemicals
  {
    slug: "autotriz-rich-foam-shampoo",
    brand: "Autotriz",
    category: "shampoo",
    use: "foam-wash",
    name: {
      en: "Autotriz Nano Rich Foam Shampoo",
      ar: "Autotriz — شامبو نانو رغوي غني",
    },
    shortDesc: {
      en: "Nano coating shampoo for PPF and coated cars — renews PPF top coat, pH-balanced thick foam with 1:80 dilution ratio in 20L bulk drum. Made in Germany.",
      ar: "شامبو نانو لأفلام الحماية والسيارات المطلية بالسيراميك — يجدد الطبقة العلوية للـ PPF، رغوة كثيفة متوازنة الحموضة بتخفيف ١:٨٠ ببرميل ٢٠ لتر. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "AUTOTRIZ Nano Rich Foam Shampoo is a German-engineered, professional nano-coating shampoo designed for PPF-wrapped and ceramic-coated vehicles. Formulated with advanced nano technology, it actively cleans while renewing and revitalizing the PPF top coat and hydrophobic ceramic layers.\n\nProduces thick, lubricating foam that safely lifts dirt and road grime without scratching or swirling. Features a highly economical 1:80 dilution ratio for foam cannons and wash buckets in high-volume detailing centers and car washes.",
      ar: "شامبو AUTOTRIZ نانو رغوي غني تركيبة ألمانية احترافية معززة بتقنية النانو ومخصصة للسيارات المحمية بأفلام PPF وطلاءات السيراميك. ينظف بعمق ويعمل على تجديد وإنعاش الطبقة العلوية لأفلام الحماية وطبقات الحماية الكارهة للماء.\n\nينتج رغوة كثيفة تزيل الأوساخ ورواسب الطريق بأمان تام ودون إحداث دوامات أو خدوش. نسبة تخفيف اقتصادية ١:٨٠ للاستخدام في مدافع الرغوة ودلاء الغسيل بمراكز التلميع ومحطات الغسيل.",
    },
    images: ["/products/autotriz/autotriz-rich-foam-shampoo-20l.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 450 (Was QAR 500)", ar: "٤٥٠ ر.ق (سابقاً ٥٠٠ ر.ق)" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "AT-CC-RFS-20", ar: "AT-CC-RFS-20" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Nano Coating & PPF Top Coat Renewer", ar: "تقنية النانو وتجديد طبقة الـ PPF" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:80 with water", ar: "١:٨٠ مع الماء" } },
      { label: { en: "Application", ar: "الاستخدام" }, value: { en: "Best for PPF & Ceramic Coated Cars", ar: "مثالي لسيارات أفلام الحماية والسيراميك" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 450", ar: "٤٥٠ ر.ق" },
    priceQar: 450,
    originalPrice: { en: "QAR 500", ar: "٥٠٠ ر.ق" },
    originalPriceQar: 500,
    audience: "both",
    volumesMl: [20000],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-extreme-cut-801",
    brand: "Autotriz",
    category: "polish",
    use: "compound",
    name: {
      en: "Autotriz Extreme Cut 801",
      ar: "Autotriz Extreme Cut 801 — مركّب قطع قوي",
    },
    shortDesc: {
      en: "Strong-cut compound, low dusting and beginner friendly. Silicone-free and body-shop safe. 1 L. Made in Germany.",
      ar: "مركّب قطع قوي، قليل الغبار وسهل الاستخدام للمبتدئين. خالٍ من السيليكون وآمن لورش الصبغ. ١ لتر. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "Autotriz Extreme Cut 801 uses super-micro abrasive technology for a really good cut. It is suitable for all types of paint and quickly removes scratches, paint defects and heavy swirls. Low dusting, silicone-free and body-shop safe, it is easy to use and beginner friendly. Made in Germany.",
      ar: "مركّب Autotriz Extreme Cut 801 بتقنية الكاشطات فائقة الدقة يعطي قطعاً ممتازاً. مناسب لجميع أنواع الطلاء ويزيل الخدوش وعيوب الطلاء والدوامات العميقة بسرعة. قليل الغبار، خالٍ من السيليكون وآمن لورش الصبغ، وسهل الاستخدام ومناسب للمبتدئين. صُنع في ألمانيا.",
    },
    images: ["/products/autotriz/autotriz-extreme-cut-801.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 130", ar: "١٣٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "801", ar: "801" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "1 L", ar: "١ لتر" } },
      { label: { en: "Cut Power", ar: "قوة القطع" }, value: { en: "Strong cut — fast removal of scratches, paint defects & heavy swirls", ar: "قطع قوي — إزالة سريعة للخدوش وعيوب الطلاء والدوامات العميقة" } },
      { label: { en: "Ease of Use", ar: "سهولة الاستخدام" }, value: { en: "Easy to use · Beginner friendly", ar: "سهل الاستخدام · مناسب للمبتدئين" } },
      { label: { en: "Formulation", ar: "التركيبة" }, value: { en: "Low Dusting, Silicone-Free, Body Shop Safe", ar: "قليل الغبار، خالٍ من السيليكون، آمن لورش الصبغ" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 130", ar: "١٣٠ ر.ق" },
    priceQar: 130,
    audience: "both",
    volumesMl: [1000],
    updatedAt: "2026-10-09",
  },
  {
    slug: "autotriz-heavy-cut-901",
    brand: "Autotriz",
    category: "polish",
    use: "compound",
    name: {
      en: "Autotriz Heavy Cut 901",
      ar: "Autotriz Heavy Cut 901 — مركّب قطع ثقيل",
    },
    shortDesc: {
      en: "Heavy-cut compound. Effectively removes P1500 sanding marks, restores high gloss, hologram-free.",
      ar: "مركّب قطع ثقيل. يُزيل علامات السنفرة P1500، يعيد اللمعان العالي، خالٍ من الهالات.",
    },
    longDesc: {
      en: "Recommended for use on finish paint. Effectively removes P1500 sanding marks. Restores a high gloss finish. Hologram-free — delivers a clean cut without compensation passes.",
      ar: "يُستخدم على الطلاء النهائي. يُزيل علامات السنفرة P1500 بفعالية. يعيد اللمعان العالي. خالٍ من الهالات.",
    },
    images: ["/products/autotriz/autotriz-heavy-cut-901.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 130", ar: "١٣٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "901", ar: "901" } },
      {
        label: { en: "Cut Power", ar: "قوة القطع" },
        value: { en: "High Cut (Removes P1500 Sanding Marks)", ar: "قطع عالي (إزالة سنفرة P1500)" },
      },
      {
        label: { en: "Finish", ar: "التشطيب" },
        value: { en: "High Gloss & Hologram-Free", ar: "لمعان عالي وخالٍ من الهالات" },
      },
      {
        label: { en: "Formulation", ar: "التركيبة" },
        value: { en: "Silicone-Free, No Fillers, Body Shop Safe", ar: "خالٍ من السيليكون وبدون حشوات، آمن لورش الصبغ" },
      },
      {
        label: { en: "Origin", ar: "المنشأ" },
        value: { en: "Made in Germany", ar: "صُنع في ألمانيا" },
      },
    ],
    price: { en: "QAR 130", ar: "١٣٠ ر.ق" },
    priceQar: 130,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-ultimate-polish-302",
    brand: "Autotriz",
    category: "polish",
    use: "compound",
    name: {
      en: "Autotriz Ultimate Polish 302",
      ar: "Autotriz Ultimate Polish 302 — ملمّع نهائي",
    },
    shortDesc: {
      en: "Finishing polish — deep rich wet look, excellent for dark paint, hologram-free, body-shop safe.",
      ar: "ملمّع نهائي — مظهر رطب غني، ممتاز للسيارات الداكنة، خالٍ من الهالات، آمن لورش السمكرة.",
    },
    longDesc: {
      en: "Made from finest polishing oils. Adds a deep, rich, wet look to paint. Excellent for dark-coloured cars. Incredible gloss, hologram-free finish. Body-shop safe.",
      ar: "مصنوع من أفضل زيوت التلميع. يضيف مظهراً رطباً غنياً للطلاء. ممتاز للسيارات الداكنة. لمعان مذهل، خالٍ من الهالات. آمن لورش السمكرة.",
    },
    images: ["/products/autotriz/autotriz-ultimate-polish-302.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 135", ar: "١٣٥ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "302", ar: "302" } },
      { label: { en: "Cut / Gloss", ar: "القطع واللمعان" }, value: { en: "Cut 2/10 · Gloss 10/10", ar: "قطع ٢/١٠ · لمعان ١٠/١٠" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Hologram-Free Mirror Finish", ar: "لمعان مرآة خالٍ من الهالات" } },
      { label: { en: "Safety", ar: "الأمان" }, value: { en: "Body Shop Safe", ar: "آمن لورش السمكرة" } },
    ],
    price: { en: "QAR 135", ar: "١٣٥ ر.ق" },
    priceQar: 135,
    audience: "both",
    rank: 1,
    updatedAt: "2026-10-05",
  },

  {
    slug: "autotriz-power-cut-701",
    brand: "Autotriz",
    category: "polish",
    use: "compound",
    name: {
      en: "Autotriz Power Cut 701 — 2-in-1 Polishing Compound",
      ar: "Autotriz Power Cut 701 — مركّب تلميع ٢ في ١",
    },
    shortDesc: {
      en: "2-in-1 polishing compound — heavy cutting performance with a brilliant high-gloss finish in 4L bulk jug. Made in Germany.",
      ar: "مركّب تلميع ٢ في ١ — أداء قطع قوي مع لمعان فائق بعبوة ٤ لتر. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "AUTOTRIZ Power Cut 701 is a premium 2-in-1 polishing compound engineered to deliver an extraordinary level of cutting performance while ensuring a superior gloss finish on automotive clear coats. Ideal for removing deep scratches, P1500–P2000 sanding marks, and heavy swirls in one efficient process. Body-shop safe, silicone-free formula. Works seamlessly with rotary and dual-action polishers.",
      ar: "AUTOTRIZ Power Cut 701 مركّب تلميع متطور ٢ في ١ مصمم لتقديم أداء قطع استثنائي مع ضمان لمعان فائق على الطلاء الشفاف للسيارات. مثالي لإزالة الخدوش العميقة وعلامات السنفرة والدوامات في خطوة فعالة. تركيبة آمنة لورش السمكرة وخالية من السيليكون. متوافق مع الملمعات الدوارة ومزدوجة الحركة.",
    },
    images: ["/products/autotriz/autotriz-power-cut-701-4l.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "AT-PC-701", ar: "AT-PC-701" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "4 L", ar: "٤ لتر" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "2-in-1 Cut & Polish Compound", ar: "مركّب ٢ في ١ قطع وتلميع" } },
      { label: { en: "Compatibility", ar: "التوافق" }, value: { en: "Rotary · Dual Action", ar: "روتاري · دوال أكشن" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    volumesMl: [4000],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-3d-matrix-ultra",
    brand: "Autotriz",
    category: "ceramic",
    name: {
      en: "Autotriz 3D Matrix Ultra — Ceramic Coating",
      ar: "Autotriz 3D Matrix Ultra — طلاء سيراميك",
    },
    shortDesc: {
      en: "Flagship 50 ml German 3D Matrix polysilazane ceramic coating — permanent bond, above 9H pencil hardness, and deep hydrophobic gloss.",
      ar: "طلاء السيراميك الألماني الرائد 3D Matrix Ultra بحجم ٥٠ مل — ترابط دائم وصلابة تفوق 9H ولمعان فائق طارد للماء.",
    },
    longDesc: {
      en: "Autotriz 3D Matrix Ultra (50 ml / 1.7 oz) is Autotriz Germany's flagship 3D Matrix organopolysilazane ceramic coating for automotive clearcoat. Once cured on properly corrected, decontaminated paint, it forms a permanent bond that resists strong chemicals, harsh detergents, weather and road grime. Its ultra-smooth hydrophobic surface repels water, dust, and stains to cut routine washing effort in Qatar's climate. Professional application recommended; stocked at our Mesaimeer showroom.",
      ar: "طلاء السيراميك Autotriz 3D Matrix Ultra (عبوة ٥٠ مل) هو الفئة الرائدة بتقنية مصفوفة البوليسيلازان ثلاثية الأبعاد من Autotriz الألمانية لحماية طلاء السيارات. يكوّن بعد التصلب رابطة جزيئية دائمة تقاوم المواد الكيميائية القوية والمنظفات القاسية والعوامل الجوية. يمنح سطحاً فائق النعومة وطارداً للماء والأتربة لتسهيل الغسيل الدوري في مناخ قطر. يُوصى بالتطبيق الاحترافي، ومتوفر في معرضنا بمسيمير.",
    },
    images: [
      "/products/autotriz/autotriz-3d-matrix-ultra.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "50 ml / 1.7 oz", ar: "٥٠ مل" } },
      { label: { en: "Chemistry", ar: "التركيبة" }, value: { en: "3D Matrix Polysilazane Ceramic", ar: "سيراميك بوليسيلازان ثلاثي الأبعاد" } },
      { label: { en: "Hardness", ar: "الصلابة" }, value: { en: "Above 9H pencil hardness (maker's data sheet)", ar: "أكثر من 9H (ورقة بيانات الشركة المصنّعة)" } },
{ label: { en: "Coverage", ar: "التغطية" }, value: { en: "About 2 sedans per 50 ml", ar: "نحو سيارتي سيدان لكل ٥٠ مل" } },
      { label: { en: "Applied by", ar: "التطبيق" }, value: { en: "Professional applicators", ar: "مطبّقون محترفون" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    volumesMl: [50],
    updatedAt: "2026-12-22",
  },
  {
    slug: "autotriz-3d-matrix-hybrid",
    brand: "Autotriz",
    category: "ceramic",
    name: {
      en: "Autotriz 3D Matrix Hybrid — Ceramic Coating",
      ar: "Autotriz 3D Matrix Hybrid — طلاء سيراميك بالجرافين",
    },
    shortDesc: {
      en: "Graphene-infused polysilazane 50 ml ceramic coating — engineered for enhanced bonding strength, durability, and reduced water-spot susceptibility.",
      ar: "طلاء سيراميك بوليسيلازان معزّز بالجرافين (٥٠ مل) — مصمم لقوة ترابط ومتانة أعلى وتقليل قابلية تكوّن بقع الماء.",
    },
    longDesc: {
      en: "Autotriz 3D Matrix Hybrid (50 ml / 1.7 oz) combines Graphene and Polysilazane inside a single 3D molecular matrix. Infusing graphene into the polysilazane structure strengthens surface bonding and durability while making the cured finish less susceptible to mineral water spots and thermal breakdown — a practical advantage against Doha's desalinated tap water and summer heat. Autotriz rates it above 9H pencil hardness. Professional application recommended.",
      ar: "يجمع طلاء Autotriz 3D Matrix Hybrid (عبوة ٥٠ مل) بين تقنيتَي الجرافين والبوليسيلازان ضمن بنية جزيئية واحدة؛ حيث يعزز دمج الجرافين في تركيبة البوليسيلازان قوة الالتصاق والمتانة ويجعل السطح أقل عرضة لتكوّن بقع الماء الكلسية والتفكك الحراري — وهي ميزة عملية في مواجهة ماء الدوحة المحلّى وحرارة الصيف، وتحدد Autotriz صلابته بأكثر من 9H. يُوصى بالتطبيق الاحترافي.",
    },
    images: [
      "/products/autotriz/autotriz-3d-matrix-hybrid.webp",
      "/products/autotriz/autotriz-3d-matrix-hybrid-box.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "50 ml / 1.7 oz", ar: "٥٠ مل" } },
      { label: { en: "Chemistry", ar: "التركيبة" }, value: { en: "Graphene-Infused Polysilazane", ar: "بوليسيلازان معزّز بالجرافين" } },
      { label: { en: "Key Advantage", ar: "الميزة الأساسية" }, value: { en: "Less prone to water spots; above 9H pencil hardness", ar: "أقل عرضة لبقع الماء؛ وصلابة تفوق 9H" } },
{ label: { en: "Coverage", ar: "التغطية" }, value: { en: "About 2 sedans per 50 ml", ar: "نحو سيارتي سيدان لكل ٥٠ مل" } },
      { label: { en: "Applied by", ar: "التطبيق" }, value: { en: "Professional applicators", ar: "مطبّقون محترفون" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    volumesMl: [50],
    updatedAt: "2026-12-22",
  },
  {
    slug: "autotriz-fabric-textile-coating",
    brand: "Autotriz",
    category: "interior",
    use: "interior-protect",
    name: {
      en: "Autotriz Fabric & Textile Coating",
      ar: "Autotriz — طلاء حماية الأقمشة والمفروشات",
    },
    shortDesc: {
      en: "Eco-friendly, VOC-compliant 300 ml nano fabric protector — odourless, breathable liquid & stain barrier for seats, carpets, mats and soft tops.",
      ar: "بخاخ حماية أقمشة صديق للبيئة بتقنية النانو (٣٠٠ مل) — عديم الرائحة ومسامي يحمي المقاعد والسجاد والأرضيات من السوائل والبقع.",
    },
    longDesc: {
      en: "Autotriz Fabric & Textile (300 ml / 10.1 oz) is an eco-friendly, non-toxic, and VOC-compliant nano fabric protector that shields interior textiles against permanent stains from spilled coffee, karak, soft drinks, and food. It dries transparent, breathable, and virtually odourless with zero harsh solvent smell, preserving the natural feel and softness of cloth seats, carpets, floor mats, trunk liners, headliners, and convertible soft tops.",
      ar: "بخاخ Autotriz Fabric & Textile (عبوة ٣٠٠ مل) واقٍ للأقمشة بتقنية النانو صديق للبيئة وغير سام ومتوافق مع معايير المركبات العضوية المتطايرة (VOC)، يحمي المفروشات من البقع الدائمة الناتجة عن انسكاب القهوة والمشروبات والطعام. يجف شفافاً ومسامياً وبدون رائحة مذيبات، مع الحفاظ التام على الملمس الطبيعي ونعومة المقاعد القماشية والسجاد والدعاسات وبطانة الصندوق والأسقف القماشية.",
    },
    images: [
      "/products/autotriz/autotriz-fabric-and-textile.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "300 ml / 10.1 oz", ar: "٣٠٠ مل" } },
      { label: { en: "Formula", ar: "التركيبة" }, value: { en: "Eco-friendly, non-toxic, VOC-compliant, odourless", ar: "صديق للبيئة، غير سام، عديم الرائحة" } },
      { label: { en: "Surfaces", ar: "الأسطح المناسبة" }, value: { en: "Fabric seats · Carpets · Mats · Headliners · Soft tops", ar: "المقاعد القماشية · السجاد · الدعاسات · بطانة السقف" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    volumesMl: [300],
    updatedAt: "2026-11-16",
  },
  {
    slug: "autotriz-ppf-gel",
    brand: "Autotriz",
    category: "film",
    use: "install-care",
    name: {
      en: "Autotriz PPF Gel — Installation Aid",
      ar: "Autotriz PPF Gel — مساعد تركيب أفلام الحماية والتظليل",
    },
    shortDesc: {
      en: "Professional PPF & window tint installation gel in 4L and 20L sizes. 1:1 dilution ratio, thick viscous formula — prevents dripping, leaves zero residue. Made in Germany.",
      ar: "جل احترافي لتركيب أفلام حماية الطلاء والتظليل بحجمين ٤ لتر و ٢٠ لتر. تخفيف ١:١، تركيبة كثيفة تمنع التقطير وسهلة التنظيف. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "AUTOTRIZ PPF Gel is a premium German-engineered installation aid designed for both paint protection film (PPF) and window tint applications. Available in 4 L (bottle) and 20 L (bulk drum) sizes. Engineered for a 1:1 dilution ratio with water, its thick viscous consistency allows smooth spraying without dripping off or evaporating quickly, ensuring optimal slip, tack, and precise film positioning. Easily cleans off with water with zero residue, even when fully dried.\n\nKey Highlights:\n• Sizes Available: 4 L bottle & 20 L bulk drum\n• Dilution: 1:1 with water\n• Dual Application: Suitable for both window tints & PPF installation\n• Origin: Made in Germany",
      ar: "جل AUTOTRIZ PPF مساعد تركيب ألماني متطور مخصص لتطبيقات أفلام حماية الطلاء (PPF) وتظليل النوافذ. متوفر بعبوة ٤ لتر وبرميل ٢٠ لتر لورش العمل ومراكز العناية. يُخفف بنسبة ١:١ مع الماء، وتمنحه تركيبته اللزجة الكثيفة ثباتاً على السطح دون تقطير أو جفاف سريع، مما يتيح انزلاقاً وتحكماً دقيقاً أثناء التثبيت مع تنظيف سهل وخالٍ من الرواسب.\n\nأبرز المواصفات:\n• الأحجام المتوفرة: عبوة ٤ لتر وبرميل ٢٠ لتر\n• نسبة التخفيف: ١:١ مع الماء\n• الاستخدام: مناسب لأفلام حماية الطلاء وتظليل النوافذ\n• المنشأ: صُنع في ألمانيا",
    },
    images: [
      "/products/autotriz/autotriz-ppf-gel-4l.webp",
      "/products/autotriz/autotriz-ppf-gel-20l.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "4 L: QAR 150 | 20 L: QAR 500", ar: "٤ لتر: ١٥٠ ر.ق | ٢٠ لتر: ٥٠٠ ر.ق" } },
      { label: { en: "Sizes", ar: "الأحجام" }, value: { en: "4 L (Bottle) · 20 L (Drum)", ar: "٤ لتر (عبوة) · ٢٠ لتر (برميل)" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:1 with water", ar: "١:١ مع الماء" } },
      { label: { en: "Application", ar: "الاستخدام" }, value: { en: "Suitable for tints & PPF application", ar: "مناسب لتركيب التظليل وأفلام الحماية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "From QAR 150", ar: "من ١٥٠ ر.ق" },
    priceQar: 150,
    variants: [
      {
        id: "4l",
        slug: "autotriz-ppf-gel",
        size: { en: "4 L", ar: "٤ لتر" },
        priceQar: 150,
        price: { en: "QAR 150", ar: "١٥٠ ر.ق" },
      },
      {
        id: "20l",
        slug: "autotriz-ppf-gel-20l",
        size: { en: "20 L", ar: "٢٠ لتر" },
        priceQar: 500,
        price: { en: "QAR 500", ar: "٥٠٠ ر.ق" },
        badge: { en: "Bulk Value", ar: "أفضل قيمة" },
      },
    ],
    audience: "both",
    volumesMl: [4000, 20000],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-hyper-wheel-cleaner",
    brand: "Autotriz",
    category: "tyre",
    use: "wheel-cleaner",
    name: {
      en: "Autotriz Hyper Wheel Cleaner",
      ar: "Autotriz Hyper Wheel Cleaner — منظف العجلات والجنوط",
    },
    shortDesc: {
      en: "Professional heavy-duty wheel cleaner in 20L bulk drum. Safe for chrome, clear-coated, and factory painted wheels. 1:1 dilution ratio. Made in Germany.",
      ar: "منظف عجلات احترافي عالي الفعالية ببرميل ٢٠ لتر. آمن على الكروم والجنوط المطلية والمحمية. نسبة تخفيف ١:١. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "AUTOTRIZ Hyper Wheel Cleaner is a professional-grade, German-engineered wheel cleaner formulated for detailing centers, workshops, and high-volume car washes. Available in a 20 L bulk drum.\n\nSafe and effective on clear-coated, factory painted, and chrome wheels. Quickly dissolves and lifts stubborn brake dust, road grime, and iron deposits with little to no scrubbing required. Features a non-caustic, body shop safe formula with built-in rust inhibitors. Concentrated formulation can be diluted 1:1 with water for economical daily use.\n\nKey Highlights:\n• Safe for Chrome, Clear-Coated & Painted Wheels\n• Dilution: 1:1 with water (Economical concentrate)\n• Volume: 20 L Bulk Drum (SKU: AT-CC-HWC-20)\n• Non-caustic, body shop safe formula with rust inhibitors\n• Origin: Made in Germany",
      ar: "منظف العجلات AUTOTRIZ Hyper Wheel Cleaner تركيبة ألمانية احترافية مصممة لمراكز العناية بالسيارات والورش ومحطات الغسيل. متوفر ببرميل اقتصادي سعة ٢٠ لتر.\n\nآمن وفعال على الكروم والجنوط المطلية والمحمية بطبقة شفافة. يذيب غبار الفرامل العنيد والأوساخ ورواسب الطريق بسرعة وبأقل مجهود فرك. تركيبة غير كاوية وآمنة لورش الطلاء تحتوي على مانع للصدأ. يُخفف بنسبة ١:١ مع الماء للاستخدام الاقتصادي اليومي.\n\nأبرز المواصفات:\n• آمن تماماً على الكروم والجنوط المطلية\n• نسبة التخفيف: ١:١ مع الماء (مركز اقتصادي)\n• الحجم: برميل ٢٠ لتر (SKU: AT-CC-HWC-20)\n• تركيبة غير كاوية مع مانع للصدأ\n• بلد المنشأ: صُنع في ألمانيا",
    },
    images: [
      "/products/autotriz/autotriz-hyper-wheel-cleaner-20l.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 400", ar: "٤٠٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L (Drum)", ar: "٢٠ لتر (برميل)" } },
      { label: { en: "Compatibility", ar: "التوافق" }, value: { en: "Safe for Chrome, Painted & Clear-Coated Wheels", ar: "آمن على الكروم والجنوط المطلية والمحمية" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:1 with water", ar: "١:١ مع الماء" } },
      { label: { en: "Formula", ar: "التركيبة" }, value: { en: "Non-caustic with rust inhibitors", ar: "غير كاوي مع مانع للصدأ" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 400", ar: "٤٠٠ ر.ق" },
    priceQar: 400,
    audience: "both",
    volumesMl: [20000],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-one-step-finish",
    brand: "Autotriz",
    category: "polish",
    use: "compound",
    name: {
      en: "Autotriz One Step Finish",
      ar: "Autotriz One Step Finish — ملمّع خطوة واحدة",
    },
    shortDesc: {
      en: "All-in-one polish — removes swirls and scratches while delivering a deep, glossy finish in a single step.",
      ar: "ملمّع شامل — يزيل الدوامات والخدوش ويمنح لمعاناً عميقاً ولامعاً في خطوة واحدة.",
    },
    longDesc: {
      en: "Autotriz One Step Finish removes light to moderate swirls, scratches, and surface defects. Delivers a deep, glossy finish in a single step. Combines cutting power with fine polishing for flawless results. Easy to apply and remove, suitable for all paint finishes. Works effectively by hand or with a machine polisher.",
      ar: "Autotriz One Step Finish يزيل الدوامات والخدوش الخفيفة إلى المتوسطة وعيوب السطح. يمنح لمعاناً عميقاً ولامعاً في خطوة واحدة. يجمع بين قوة القطع والتلميع الدقيق لنتائج خالية من العيوب. سهل التطبيق والإزالة، ومناسب لجميع أنواع الطلاء. يعمل بفعالية يدوياً أو بالمكينة.",
    },
    images: ["/products/autotriz/autotriz-one-step-finish-4l.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 265", ar: "٢٦٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "4 L", ar: "٤ لتر" } },
      { label: { en: "Step", ar: "الخطوة" }, value: { en: "Second step (one-step finish)", ar: "الخطوة الثانية (تلميع بخطوة واحدة)" } },
      { label: { en: "Compatibility", ar: "التوافق" }, value: { en: "Rotary · DA · Hand", ar: "روتاري · DA · يدوي" } },
    ],
    price: { en: "QAR 265", ar: "٢٦٥ ر.ق" },
    priceQar: 265,
    audience: "both",
    volumesMl: [4000],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-revo-ceramic-coating",
    brand: "Autotriz",
    category: "ceramic",
    name: {
      en: "Autotriz REVO +15 — Ceramic Coating",
      ar: "Autotriz REVO +15 — طلاء سيراميك",
    },
    shortDesc: {
      en: "Cutting-edge nano ceramic coating with next-level durability and stability. Made in Germany.",
      ar: "طلاء سيراميك نانو متطور بمتانة واستقرار من المستوى التالي. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "AUTOTRIZ REVO is a cutting-edge nano ceramic coating that amplifies the latest improvement in nano technology. Proven to stand out against the typical elements that deal harm to paintwork. It fills nanopores and establishes great molecular bonds to achieve next-level durability and stability. Autotriz lists it for consumer use: work on clean, decontaminated paint and follow the steps in the maker's guide.",
      ar: "AUTOTRIZ REVO طلاء سيراميك نانو متطور يستخدم أحدث التطورات في تقنية النانو. أثبت تفوقه في مواجهة العوامل النموذجية التي تضر بالطلاء. يملأ المسام النانوية ويُنشئ روابط جزيئية قوية لتحقيق متانة واستقرار من المستوى التالي. وتصنّفه Autotriz لاستخدام الأفراد: طبّقه على طلاء نظيف خالٍ من الملوثات واتبع خطوات دليل الشركة المصنّعة.",
    },
    images: [
      "/products/autotriz/autotriz-revo-ceramic-coating.webp",
      "/products/autotriz/autotriz-revo-ceramic-coating-box.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 250", ar: "٢٥٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "50 ml / 1.7 oz", ar: "٥٠ مل" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Nano ceramic coating", ar: "سيراميك نانو" } },
{ label: { en: "Hardness", ar: "الصلابة" }, value: { en: "9H pencil hardness (maker's data sheet)", ar: "9H (ورقة بيانات الشركة المصنّعة)" } },
      { label: { en: "Coverage", ar: "التغطية" }, value: { en: "About 2 sedans per 50 ml", ar: "نحو سيارتي سيدان لكل ٥٠ مل" } },
      { label: { en: "Applied by", ar: "التطبيق" }, value: { en: "Consumer use, following the maker's steps", ar: "استخدام الأفراد وفق خطوات الشركة المصنّعة" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 250", ar: "٢٥٠ ر.ق" },
    priceQar: 250,
    audience: "both",
    volumesMl: [50],
    updatedAt: "2026-12-22",
  },
  {
    slug: "autotriz-leather-and-vinyl",
    brand: "Autotriz",
    category: "interior",
    use: "interior-protect",
    name: {
      en: "Autotriz Leather & Vinyl — Ceramic Coating",
      ar: "Autotriz Leather & Vinyl — طلاء سيراميك للجلد والفينيل",
    },
    shortDesc: {
      en: "Ceramic coating for leather, synthetic leather, vinyl and plastic. Long-lasting barrier, non-oily finish.",
      ar: "طلاء سيراميك للجلد والجلد الصناعي والفينيل والبلاستيك. حاجز طويل الأمد، ملمس غير دهني.",
    },
    longDesc: {
      en: "Auto-triz Leather & Vinyl is suitable for all types of leather, synthetic leather/vinyl and plastic parts. It leaves a long-lasting barrier to protect the surface against permanent stains from dye of blue jeans, pen or marker. Unlike oil based or water-based leather dressings on the market that only leave a temporary dressing, Autotriz Leather & Vinyl preserves the natural feel of leather with its non-oily and non-slippery finish.",
      ar: "Autotriz Leather & Vinyl مناسب لجميع أنواع الجلد والجلد الصناعي والفينيل والأجزاء البلاستيكية. يترك حاجزاً طويل الأمد لحماية السطح من البقع الدائمة من صبغ الجينز والأقلام والماركر. على عكس ملمعات الجلد الزيتية أو المائية التي تترك طبقة مؤقتة فقط، يحافظ على الملمس الطبيعي للجلد بلمسة غير دهنية وغير زلقة.",
    },
    images: [
      "/products/autotriz/autotriz-leather-and-vinyl.webp",
      "/products/autotriz/autotriz-leather-and-vinyl-box.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 280", ar: "٢٨٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "50 ml / 1.7 oz", ar: "٥٠ مل" } },
      { label: { en: "Surfaces", ar: "الأسطح" }, value: { en: "Leather · Synthetic leather · Vinyl · Plastic", ar: "جلد · جلد صناعي · فينيل · بلاستيك" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Ceramic coating", ar: "طلاء سيراميك" } },
    ],
    price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
    priceQar: 280,
    audience: "both",
    volumesMl: [50],
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-ion-plus-ceramic-coating",
    brand: "Autotriz",
    category: "ceramic",
    name: {
      en: "Autotriz ION+ +15 — Ceramic Coating",
      ar: "Autotriz ION+ +15 — طلاء سيراميك",
    },
    shortDesc: {
      en: "Advanced nano ceramic coating with surface ionized technology. Supreme smoothness and slickness.",
      ar: "طلاء سيراميك نانو متقدم بتقنية التأين السطحي. نعومة وانزلاق فائقين.",
    },
    longDesc: {
      en: "AUTOTRIZ ION+ is a scientifically advanced nano ceramic coating with surface ionized technology that brings a high level of smoothness and slickness. Its surface ionized technology enkindles nano particles that are determined to bond perfectly on any surface such as paint, lacquer, and base coat. Autotriz lists it for consumer use: work on clean, decontaminated paint and follow the steps in the maker's guide.",
      ar: "AUTOTRIZ ION+ طلاء سيراميك نانو متقدم علمياً بتقنية التأين السطحي يمنح مستوى عالياً من النعومة والانزلاق. تقنية التأين السطحي تُنشّط جزيئات النانو التي ترتبط بإتقان على أي سطح مثل الطلاء والورنيش والطبقة الأساسية. وتصنّفه Autotriz لاستخدام الأفراد: طبّقه على طلاء نظيف خالٍ من الملوثات واتبع خطوات دليل الشركة المصنّعة.",
    },
    images: [
      "/products/autotriz/autotriz-ion-plus-ceramic-coating.webp",
      "/products/autotriz/autotriz-ion-plus-ceramic-coating-box.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 250", ar: "٢٥٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "50 ml / 1.7 oz", ar: "٥٠ مل" } },
      { label: { en: "Technology", ar: "التقنية" }, value: { en: "Surface ionized nano ceramic", ar: "سيراميك نانو بتأين سطحي" } },
{ label: { en: "Hardness", ar: "الصلابة" }, value: { en: "9H pencil hardness (maker's data sheet)", ar: "9H (ورقة بيانات الشركة المصنّعة)" } },
      { label: { en: "Coverage", ar: "التغطية" }, value: { en: "About 2 sedans per 50 ml", ar: "نحو سيارتي سيدان لكل ٥٠ مل" } },
      { label: { en: "Applied by", ar: "التطبيق" }, value: { en: "Consumer use, following the maker's steps", ar: "استخدام الأفراد وفق خطوات الشركة المصنّعة" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 250", ar: "٢٥٠ ر.ق" },
    priceQar: 250,
    audience: "both",
    volumesMl: [50],
    updatedAt: "2026-12-22",
  },
  {
    slug: "autotriz-spray-bottle",
    brand: "Autotriz",
    category: "tools",
    use: "sprayer",
    name: {
      en: "Premium Autotriz Spray Bottle (Empty)",
      ar: "Autotriz — بخاخ كيميائي احترافي (فارغ)",
    },
    shortDesc: {
      en: "Professional-grade chemical-resistant empty spray bottle. Heavy-duty adjustable trigger sprayer, dilution markings. Made in Germany.",
      ar: "بخاخ كيميائي احترافي فارغ مقاوم للمواد الكيميائية. رأس رشاش متين قابل للتعديل مع تدريج لتحديد نسب التخفيف. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "Premium German-engineered heavy-duty empty spray bottle designed specifically for automotive detailing chemicals, shampoos, wheel cleaners, degreasers, and surface preps. Features an industrial chemical-resistant adjustable trigger sprayer that transitions smoothly from a fine atomized mist to a powerful concentrated stream. High-density polyethylene (HDPE) bottle features printed dilution and volume fill guides with professional labeling space.\n\nKey Highlights:\n• Chemical-Resistant Construction: Safe for harsh detailing chemicals, wheel cleaners, and degreasers\n• Adjustable Spray Nozzle: Fine mist to concentrated stream\n• Dilution Markings: Accurate mixing ratios on bottle body\n• Ergonomic Trigger: Comfortable grip for extended detailing sessions\n• Origin: Made in Germany",
      ar: "بخاخ احترافي عالي المتانة فارغ بصناعة ألمانية متطورة، مصمم خصيصاً لتحمل المواد الكيميائية ومحاليل التلميع والشامبو ومنظفات العجلات ومزيلات الشحوم. يتميز برأس رشاش كيميائي متين قابل للتعديل يمنحك رذاذاً ناعماً فائق الانتشار أو تياراً مركزاً قوياً. عبوة مصنوعة من بلاستيك HDPE عالي الكثافة مع تدريج دقيق لنسب التخفيف ومساحة مخصصة لكتابة اسم المحلول.\n\nأبرز المواصفات:\n• مقاوم للمواد الكيميائية: يتحمل المنظفات القوية ومزيلات الشحوم وغسيل الجنوط\n• فوهة رش قابلة للتعديل: من الرذاذ الناعم إلى التيار المباشر\n• تدريج نسب التخفيف: خلط دقيق للمحاليل المركزة\n• مقبض رشاش مريح: مصمم للاستخدام المستمر في مراكز التلميع\n• بلد المنشأ: صُنع في ألمانيا",
    },
    images: ["/products/autotriz/autotriz-spray-bottle.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "Chemical-Resistant Empty Spray Bottle", ar: "بخاخ فارغ مقاوم للمواد الكيميائية" } },
      { label: { en: "Trigger", ar: "الرشاش" }, value: { en: "Adjustable Nozzle (Mist to Stream)", ar: "فوهة قابلة للتعديل (رذاذ إلى تيار مباشر)" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "High-Density Polyethylene (HDPE)", ar: "بولي إيثيلين عالي الكثافة (HDPE)" } },
      { label: { en: "Compatibility", ar: "التوافق" }, value: { en: "Suitable for all detailing chemicals", ar: "مناسب لجميع المواد والمحاليل الكيميائية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-foam-gun",
    brand: "Autotriz",
    category: "tools",
    use: "sprayer",
    name: {
      en: "Autotriz High-Pressure Foam Gun",
      ar: "Autotriz — مدفع رغوة عالي الضغط",
    },
    shortDesc: {
      en: "Heavy-duty high-pressure foam cannon with all-around stainless steel body. Produces ultra-thick clinging snow foam. Made in Germany.",
      ar: "مدفع رغوة احترافي عالي الضغط بهيكل صلب من الفولاذ المقاوم للصدأ بالكامل. يمنحك رغوة ثلجية كثيفة وملتصقة. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "The Autotriz High-Pressure Foam Gun is a professional-grade snow foam cannon engineered with a solid stainless steel internal body core and heavy-duty components for long-lasting commercial detailing performance.\n\nKey Highlights:\n• High-Pressure Compatibility: Handles extreme pressure washer psi for intense foaming\n• Ultra-Thick Clinging Snow Foam: Generates rich shaving-cream consistency foam that clings to paintwork to lift road grime before contact washing\n• Solid All-Steel Body: Heavy-duty stainless steel valve core resists chemical corrosion and wear\n• Precision Control: Top adjustable foam density dial and front fan spray nozzle angle adjustment\n• Wide-Base Anti-Tip Bottle: 1-liter bottle with molded wide rubber base prevents tipping on wet shop floors\n• Quick-Connect Fitting: Standard 1/4\" stainless steel quick-connect inlet for instant pressure washer attachment\n• Origin: Made in Germany",
      ar: "مدفع الرغوة عالي الضغط Autotriz Foam Gun أداة احترافية فائقة الجودة مصممة بهيكل داخلي من الفولاذ المقاوم للصدأ (Stainless Steel) ومكونات متينة لتحمل الاستخدام التجاري المكثف في مراكز العناية بالسيارات ومحطات الغسيل.\n\nأبرز المواصفات:\n• توافق مع الضغط العالي: يتحمل ضغط أجهزة الغسيل القوية لتوليد رغوة فائقة الكثافة\n• رغوة ثلجية كثيفة وثابتة: رغوة ثقيلة تلتصق بالطلاء لإذابة ورفع الأوساخ قبل الغسيل اليدوي\n• هيكل صلب من الفولاذ بالكامل: صمام فولاذي مقاوم للتآكل والمواد الكيميائية\n• تحكم دقيق بالرغوة: قرص علوي لضبط كثافة الرغوة وفوهة أمامية لتعديل زاوية الرش\n• قاعدة عريضة مانعة للانقلاب: قارورة سعة ١ لتر بقاعدة مطاطية عريضة تمنع السقوط على الأرضيات المبللة\n• وصلة سريعة (Quick Connect): وصلة استانلس ستيل مقاس ١/٤ بوصة للتركيب المباشر\n• بلد المنشأ: صُنع في ألمانيا",
    },
    images: [
      "/products/autotriz/autotriz-foam-gun.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 180", ar: "١٨٠ ر.ق" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "High-Pressure Snow Foam Cannon", ar: "مدفع رغوة ثلجية عالي الضغط" } },
      { label: { en: "Body Core", ar: "الهيكل الداخلي" }, value: { en: "All-Around Solid Stainless Steel", ar: "فولاذ مقاوم للصدأ صلب بالكامل" } },
      { label: { en: "Foam Density", ar: "كثافة الرغوة" }, value: { en: "Adjustable Ultra-Thick Clinging Foam", ar: "رغوة ثلجية كثيفة وملتصقة قابلة للتعديل" } },
      { label: { en: "Connection", ar: "الموصل" }, value: { en: "1/4\" Quick-Connect Stainless Steel", ar: "وصلة سريعة ١/٤ بوصة استانلس ستيل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 180", ar: "١٨٠ ر.ق" },
    priceQar: 180,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-wax-and-polish-bottle",
    brand: "Autotriz",
    category: "tools",
    use: "sprayer",
    name: {
      en: "Autotriz Wax & Polish Dispenser Bottle",
      ar: "Autotriz — عبوة توزيع البولش والشمع",
    },
    shortDesc: {
      en: "Professional detailing squeeze bottle for compounds, polishes and waxes. Precision pull-push dispensing spout with product identification checkboxes. Made in Germany.",
      ar: "عبوة ضغط احترافية لتوزيع وتعبئة مركبات التلميع والبولش والشمع. فوهة توزيع دقيقة مع مربعات تحديد نوع المنتج. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "The Autotriz Wax & Polish Dispenser Bottle is a dedicated auto detailing squeeze bottle engineered for professional paint correction and finishing workflows. Made from flexible, durable chemical-resistant polyethylene that allows precise dosage control onto polishing pads without drips or waste.\n\nKey Highlights:\n• Precision Dispensing Spout: Controlled application directly onto foam, wool, or microfiber polishing pads\n• Content Identification Grid: Pre-printed checkboxes for [ ] CUT, [ ] POLISH, and [ ] WAX plus custom labeling area for product name and dilution date\n• Leak-Proof Screw Cap: Heavy-duty ribbed cap seals tightly to prevent drying or clogging\n• Ergonomic Squeeze Body: Comfortable in-hand grip for fast panel-by-panel correction\n• Origin: Made in Germany (AUTOTRIZ Innovative Surface Creation)",
      ar: "عبوة توزيع البولش والشمع Autotriz Wax & Polish Dispenser Bottle عبوة ضغط مخصصة لمراكز التلميع والعناية بالطلاء المحترفة. مصنعة من بلاستيك مرن ومقاوم للمواد الكيميائية يتيح لك التحكم الدقيق بكمية المنتج على وسادات التلميع دون إهدار أو تقطير.\n\nأبرز المواصفات:\n• فوهة توزيع دقيقة: سكب دقيق ومتحكم به مباشرة على إسفنج ووسادات التلميع والصوف\n• خانات تحديد المحتوى: مربعات مطبوعة لاختيار نوع المحلول [ ] CUT و [ ] POLISH و [ ] WAX مع مساحة لكتابة اسم المنتج\n• غطاء لولبي محكم مانع للتسريب: غطاء مسنن متين يمنع جفاف أو انسداد فوهة المعجون\n• هيكل ضغط مريح: ملمس مرن ومريح أثناء تصحيح وتلميع ألواح السيارة\n• بلد المنشأ: صُنع في ألمانيا",
    },
    images: ["/products/autotriz/autotriz-wax-and-polish-bottle.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 12", ar: "١٢ ر.ق" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "Squeeze Dispenser Bottle", ar: "عبوة ضغط لتوزيع السوائل" } },
      { label: { en: "Spout", ar: "الفوهة" }, value: { en: "Precision Pull-Push Dispensing Tip", ar: "فوهة سحب ودفع دقيقة" } },
      { label: { en: "Checkboxes", ar: "خيارات التحديد" }, value: { en: "[ ] Cut · [ ] Polish · [ ] Wax", ar: "قطع · بولش وتلميع · شمع" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "Chemical-Resistant Polyethylene", ar: "بولي إيثيلين مقاوم للمواد الكيميائية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 12", ar: "١٢ ر.ق" },
    priceQar: 12,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "autotriz-ppf-refresh-1l",
    brand: "Autotriz",
    category: "film",
    use: "install-care",
    name: {
      en: "Autotriz PPF Refresh",
      ar: "Autotriz — ملمع ومجدد أفلام الحماية PPF",
    },
    shortDesc: {
      en: "Professional 1L PPF & vinyl film restoration polish. Refreshes top coat, eliminates minor scratches, fading, water spots and restores high-gloss clarity. Made in Germany.",
      ar: "ملمع ومجدد احترافي لأفلام حماية الطلاء (PPF) وتغليف الفينيل (١ لتر). يجدد الطبقة العلوية ويزيل الخدوش الدقيقة والبهتان وبقع الماء ويعيد اللمعان العالي. صُنع في ألمانيا.",
    },
    longDesc: {
      en: "Autotriz PPF Refresh (1L) is a specialized paint protection film polish and surface restorer engineered in Germany for all types of gloss PPF and vinyl wraps. Formulated with ultra-fine precision micro-abrasives and advanced polymer conditioners to safely revive, clarify, and protect transparent films in one easy step.\n\nKey Highlights:\n• PPF & Vinyl Safe: Specifically formulated for polyurethane (TPU) and vinyl wrap top coats without causing yellowing, cloudiness, or swelling\n• Restores Top Coat Clarity: Eliminates fine swirl marks, light scratches, oxidation, and weather fading\n• Removes Tough Contaminants: Dissolves stubborn water spots, mineral stains, bird droppings, and insect etchings\n• High-Gloss Finish: Leaves an ultra-slick, high-gloss protective barrier that enhances optical depth\n• Body Shop Safe: Silicon-free formulation suitable for professional detailing and wrap installation bays\n• Volume: 1 Liter (1000 ml) dispenser bottle\n• Origin: Made in Germany (Autotriz Worldwide, Saarbrücken, Germany)",
      ar: "مجدد وملمع أفلام الحماية Autotriz PPF Refresh (١ لتر) تركيبة ألمانية متطورة مخصصة لجميع أنواع أفلام حماية الطلاء الشفافة (PPF) وتغليف الفينيل. معزز بجزيئات مجهرية دقيقة ومكثفات بوليمرية متطورة لتجديد الطبقة العلوية وإعادة النقاء واللمعان الفائق في خطوة واحدة سهلة.\n\nأبرز المواصفات:\n• آمن ١٠٠٪ على PPF والفينيل: مصمم خصيصاً لأفلام البولي يوريثان (TPU) دون التسبب في الاصفرار أو التعتيم\n• تجديد الطبقة العلوية: يزيل الدوامات الدقيقة والخدوش الخفيفة وآثار البهتان الناتجة عن الشمس والعوامل الجوية\n• إزالة البقع الصعبة: ينظف ويزيل بقع الماء والتكلسات الكلسية وفضلات الطيور\n• لمعان فائق ونعومة حريرية: يمنح الفيلم ملمساً ناعماً ولمعاناً زجاجياً فائق النقاء\n• آمن لورش ومراكز العناية (Body Shop Safe): تركيبة احترافية خالية من الملوثات الضارة\n• الحجم: ١ لتر (١٠٠٠ مل)\n• بلد المنشأ: صُنع في ألمانيا",
    },
    images: [
      "/products/autotriz/autotriz-ppf-refresh-1l.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 130", ar: "١٣٠ ر.ق" } },
      { label: { en: "Volume", ar: "الحجم" }, value: { en: "1 Liter (1000 ml)", ar: "١ لتر (١٠٠٠ مل)" } },
      { label: { en: "Application", ar: "الاستخدام" }, value: { en: "Paint Protection Film (PPF) & Vinyl Wraps", ar: "أفلام حماية الطلاء (PPF) وتغليف الفينيل" } },
      { label: { en: "Function", ar: "الوظيفة" }, value: { en: "Refreshes Top Coat · Removes Scratches & Fading", ar: "تجديد الطبقة العلوية · إزالة الخدوش والبهتان" } },
      { label: { en: "Safety", ar: "الأمان" }, value: { en: "Body Shop Safe · Non-Yellowing", ar: "آمن للورش · غير مسبب للاصفرار" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 130", ar: "١٣٠ ر.ق" },
    priceQar: 130,
    audience: "both",
    volumesMl: [1000],
    updatedAt: "2026-10-06",
  },

  // ───── Insta Finish — USA
  {
    slug: "insta-finish-spray-wax",
    brand: "InstaFinish",
    category: "dressing",
    use: "spray-wax",
    name: {
      en: "Insta Finish Spray Wax",
      ar: "Insta Finish — شمع بخاخ Spray Wax",
    },
    shortDesc: {
      en: "High-gloss detail spray wax (473 ml). Use after car polish or car wash for an instant wet-shine look. Made in USA.",
      ar: "شمع بخاخ عالي اللمعان (٤٧٣ مل). يُستخدم بعد تلميع السيارة أو غسيلها لمظهر رطب فائق اللمعان. صُنع في أمريكا.",
    },
    longDesc: {
      en: "Insta Finish Spray Wax is a premium high-gloss detail spray engineered and manufactured in the USA. Designed for fast, effortless application right after car polish or a car wash, it enhances paint depth and leaves a radiant wet-shine look while providing an extra layer of slick surface protection. Direct spray and wipe.",
      ar: "شمع بخاخ Insta Finish هو بخاخ تلميع فائق الجودة مصنّع في الولايات المتحدة الأمريكية. صُمم للاستخدام السريع والسهل بعد تلميع السيارة أو بعد غسيلها، حيث يمنح طلاء السيارة عمقاً ولمعاناً رطباً ساحراً مع طبقة حماية ملساء تدوم طويلاً. استخدام مباشر وسهل بالرش والمسح.",
    },
    images: ["/products/instafinish/insta-finish-spray-wax.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 45", ar: "٤٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "16 fl oz (473 ml)", ar: "٤٧٣ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in USA", ar: "صُنع في الولايات المتحدة الأمريكية (USA)" } },
      { label: { en: "Usage", ar: "طريقة الاستخدام" }, value: { en: "Apply after car polish or car wash", ar: "يُستخدم بعد تلميع السيارة أو غسيلها" } },
      { label: { en: "Application", ar: "التطبيق" }, value: { en: "Direct spray and wipe with clean microfibre", ar: "رش مباشر ومسح بمنشفة مايكروفايبر نظيفة" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "High-Gloss / Wet-Shine Look", ar: "لمعان عالي / مظهر رطب براق" } },
    ],
    price: { en: "QAR 45", ar: "٤٥ ر.ق" },
    priceQar: 45,
    audience: "both",
    featured: true,
    volumesMl: [473],
    updatedAt: "2026-10-06",
  },
  {
    slug: "insta-finish-wash-and-wax",
    brand: "InstaFinish",
    category: "shampoo",
    use: "wash-wax",
    name: {
      en: "Insta Finish Wash & Wax",
      ar: "Insta Finish — شامبو وغسيل وشمع",
    },
    shortDesc: {
      en: "Super concentrated car shampoo (473 ml). Mix with 20 litres water. Leaves a protective coating on top of paint. Made in USA.",
      ar: "شامبو سيارات فائق التركيز (٤٧٣ مل). يُخلط مع ٢٠ لتراً من الماء ليترك طبقة حماية ولمعان على الطلاء. صُنع في أمريكا.",
    },
    longDesc: {
      en: "Insta Finish Wash N Wax is a super-concentrated exterior shampoo made in the USA. Formulated to mix effortlessly with 20 litres of water, it easily lifts heavy road film and dirt while depositing an authentic protective coating directly on top of the paintwork. Delivers water-beading performance and a durable high-gloss shine after every wash.",
      ar: "شامبو Insta Finish Wash N Wax هو منظف غسيل وشمع فائق التركيز مصنّع في الولايات المتحدة الأمريكية. يُخلط مع ٢٠ لتراً من الماء ليزيل أصعب الأوساخ وغبار الطرق بسهولة تامة، ويترك طبقة حماية ولمعان متينة على سطح الطلاء مع خاصية طرد الماء ولمعان عميق بعد كل غسلة.",
    },
    images: ["/products/instafinish/insta-finish-wash-and-wax.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 45", ar: "٤٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "16 fl oz (473 ml)", ar: "٤٧٣ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in USA", ar: "صُنع في الولايات المتحدة الأمريكية (USA)" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "Mix with 20 Litres of water", ar: "يُخلط مع ٢٠ لتراً من الماء" } },
      { label: { en: "Protection", ar: "الحماية" }, value: { en: "Leaves a protective coating on top of paint", ar: "يترك طبقة حماية عازلة على سطح الطلاء" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Durable High-Gloss & Water-Beading Shine", ar: "لمعان متين عالي البريق وطارد للماء" } },
    ],
    price: { en: "QAR 45", ar: "٤٥ ر.ق" },
    priceQar: 45,
    audience: "both",
    featured: true,
    volumesMl: [473],
    updatedAt: "2026-10-06",
  },
  {
    slug: "insta-finish-premium-blue-guard",
    brand: "InstaFinish",
    category: "dressing",
    use: "trim-dressing",
    name: {
      en: "Insta Finish Premium Blue Guard",
      ar: "Insta Finish — ملمّع الحماية الزرقاء Blue Guard (لمعان براق)",
    },
    shortDesc: {
      en: "Direct-use silicone polish (473 ml) for interior (leather, dashboard, steering wheel, plastic) & exterior trims. Glossy finish. Made in USA.",
      ar: "ملمّع سيليكون جاهز للاستخدام المباشر (٤٧٣ مل) للداخل (جلد، طبلون، مقود، بلاستيك) والخارج. يمنح لمعاناً براقاً (Glossy). صُنع في أمريكا.",
    },
    longDesc: {
      en: "Insta Finish Premium Blue Guard is a high-grade, ready-to-use silicone dressing formulated and manufactured in the USA. Designed for direct use without dilution, it revitalizes and conditions vehicle interiors — including leather seats, dashboard, steering wheel, and vinyl — as well as exterior plastics, bumpers, and rubber trims. Produces a durable, protective glossy finish that shields against sun fading and drying.",
      ar: "ملمّع Insta Finish Premium Blue Guard هو تركيبة سيليكون متطورة صُنعت في الولايات المتحدة للاستخدام المباشر دون الحاجة لتخفيف. يجدد ويحمي الأسطح الداخلية (الجلد، طبلون السيارة، المقود، والبلاستيك) بالإضافة إلى البلاستيكات والديكورات الخارجية ومصدات السيارة. يمنح مظهراً فائق اللمعان (Glossy) ويحمي الأسطح من الجفاف والتشقق وحرارة الشمس.",
    },
    images: ["/products/instafinish/insta-finish-premium-blue-guard.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 45", ar: "٤٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "16 fl oz (473 ml)", ar: "٤٧٣ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in USA", ar: "صُنع في الولايات المتحدة الأمريكية (USA)" } },
      { label: { en: "Usage", ar: "الاستخدام" }, value: { en: "Direct use (no dilution required)", ar: "استخدام مباشر (بدون تخفيف)" } },
      { label: { en: "Scope", ar: "مجال الاستخدام" }, value: { en: "Interior (leather, dashboard, steering wheel, plastic) & exterior plastics & trims", ar: "داخلي (جلد، طبلون، مقود، بلاستيك) وبلاستيكات وديكورات خارجية" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Glossy Finish", ar: "لمعان براق (Glossy)" } },
    ],
    price: { en: "QAR 45", ar: "٤٥ ر.ق" },
    priceQar: 45,
    audience: "both",
    featured: true,
    volumesMl: [473],
    updatedAt: "2026-09-21",
  },
  {
    slug: "insta-finish-premium-dress-all",
    brand: "InstaFinish",
    category: "dressing",
    use: "trim-dressing",
    name: {
      en: "Insta Finish Premium Dress All",
      ar: "Insta Finish — ملمّع شامل فاخر Dress All (مظهر مطفي أنيق)",
    },
    shortDesc: {
      en: "Direct-use dressing (473 ml) for interior (leather, dashboard, steering wheel, plastic) & exterior trims. Elegant matte finish. Made in USA.",
      ar: "ملمّع شامل جاهز للاستخدام المباشر (٤٧٣ مل) للداخل (جلد، طبلون، مقود، بلاستيك) وديكورات الخارج. يمنح مظهراً مطفياً طبيعياً وأنيقاً (Matte). صُنع في أمريكا.",
    },
    longDesc: {
      en: "Insta Finish Premium Dress All delivers a factory-fresh, sophisticated matte finish for drivers who prefer a clean, non-glare, non-greasy appearance. Formulated in the USA for direct application on interior surfaces (leather, dashboard, steering wheel, plastic) and exterior trim elements. Nourishes materials and provides long-lasting UV defense without artificial shine or greasy residue.",
      ar: "ملمّع Insta Finish Premium Dress All هو الخيار المثالي لمن يفضل المظهر الطبيعي غير اللامع بنعومة تامة. صُنع في الولايات المتحدة للاستخدام المباشر على الأسطح الداخلية (الجلد، لوحة القيادة، المقود، البلاستيك) والقطع الخارجية. يغذي المواد ويحميها من بهتان أشعة الشمس مع لمسة نهائية مطفية فاخرة (Matte) بدون أي ملمس زيتي أو دهني.",
    },
    images: ["/products/instafinish/insta-finish-premium-dress-all.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 45", ar: "٤٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "16 fl oz (473 ml)", ar: "٤٧٣ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in USA", ar: "صُنع في الولايات المتحدة الأمريكية (USA)" } },
      { label: { en: "Usage", ar: "الاستخدام" }, value: { en: "Direct use (no dilution required)", ar: "استخدام مباشر (بدون تخفيف)" } },
      { label: { en: "Scope", ar: "مجال الاستخدام" }, value: { en: "Interior (leather, dashboard, steering wheel, plastic) & exterior plastics & trims", ar: "داخلي (جلد، طبلون، مقود، بلاستيك) وبلاستيكات وديكورات خارجية" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Matte Finish (non-glare, non-greasy)", ar: "مظهر مطفي أنيق غير لامع وغير دهني (Matte)" } },
    ],
    price: { en: "QAR 45", ar: "٤٥ ر.ق" },
    priceQar: 45,
    audience: "both",
    featured: true,
    volumesMl: [473],
    updatedAt: "2026-09-21",
  },

  // ───── Getsun — China
  {
    slug: "getsun-tire-shine",
    brand: "Getsun",
    category: "tyre",
    use: "tyre-shine",
    name: {
      en: "Getsun Tyre Shine",
      ar: "Getsun — بخاخ ملمع الإطارات Tire Shine",
    },
    shortDesc: {
      en: "Aerosol tyre shine (500 ml). Leaves ultimate gloss on tyres lasting 7 to 8 hours. Made in China.",
      ar: "بخاخ ملمع إطارات (٥٠٠ مل). يمنح لمعاناً فائقاً يدوم من ٧ إلى ٨ ساعات. صُنع في الصين.",
    },
    longDesc: {
      en: "Getsun Tire Shine delivers an ultimate deep-wet gloss on car tyres with an easy aerosol application. Formulated to last 7 to 8 hours of road exposure. Recommended to apply directly onto clean tyres for maximum durability, UV protection, and a rich black finish without run-off or foaming.",
      ar: "بخاخ تلميع الإطارات Getsun Tire Shine يمنح إطارات سيارتك لمعاناً أسود فائقاً وعميقاً يدوم من ٧ إلى ٨ ساعات. يُنصح برشه على إطار نظيف للحصول على أفضل لمعان وثبات، وحماية من أشعة الشمس والتشقق بدون أي تسرّب أو رغوة فوضوية.",
    },
    images: ["/products/getsun/getsun-tire-shine.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "500 ml (17.6 fl oz)", ar: "٥٠٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in China", ar: "صُنع في الصين" } },
      { label: { en: "Durability", ar: "المتانة" }, value: { en: "Lasts 7 to 8 hours", ar: "يدوم من ٧ إلى ٨ ساعات" } },
      { label: { en: "Application", ar: "طريقة الاستخدام" }, value: { en: "Apply on clean tyre (recommended)", ar: "يُفضل التطبيق على إطار نظيف" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Ultimate High Gloss (no wiping, no run-off)", ar: "لمعان فائق (بدون مسح أو تسرّب)" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    featured: true,
    volumesMl: [500],
    updatedAt: "2026-10-06",
  },
  {
    slug: "getsun-multi-purpose-foam-cleaner",
    brand: "Getsun",
    category: "interior",
    use: "interior-clean",
    name: {
      en: "Getsun Foam Spray Interior Cleaner",
      ar: "Getsun — رغوة تنظيف وتطهير المقصورة الداخلية",
    },
    shortDesc: {
      en: "Multi-purpose interior cleaner (500 ml / 650 ml). Removes strong stains from seats, car plastics & carpets. Made in China.",
      ar: "منظّف داخلي رغوي متعدد الاستخدامات. يزيل أصعب البقع من المقاعد وبلاستيك السيارة والموكيت والسجاد. صُنع في الصين.",
    },
    longDesc: {
      en: "Getsun Foam Spray Interior Cleaner is a powerful active foam cleaner specially formulated to lift and dissolve stubborn stains from vehicle seats, dashboard plastics, door cards, and carpets. The integrated scrubber brush helps agitate the foam deeply into fabric textures, restoring an original clean appearance effortlessly.",
      ar: "رغوة تنظيف وتطهير مقصورة السيارة Getsun Foam Spray مصممة خصيصاً لإزالة وتفتيت أصعب البقع والأوساخ من مقاعد السيارة، والأسطح البلاستيكية، والأبواب، والسجاد والموكيت. الغطاء المزود بفرشاة مدمجة يتيح تغلغل الرغوة في عمق الأقمشة ليعيد للفرش مظهره النظيف والمنعش.",
    },
    images: ["/products/getsun/getsun-multi-purpose-foam-cleaner.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "500 ml / 650 ml (22 fl oz)", ar: "٥٠٠ مل / ٦٥٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in China", ar: "صُنع في الصين" } },
      { label: { en: "Surfaces", ar: "الأسطح المناسبة" }, value: { en: "Seats (leather & fabric), car plastics, carpets", ar: "المقاعد (جلد وقماش)، بلاستيك السيارة، السجاد" } },
      { label: { en: "Action", ar: "الفعالية" }, value: { en: "Removes strong stains & deep cleans", ar: "يزيل البقع المستعصية وتنظيف عميق" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    featured: true,
    volumesMl: [500, 650],
    updatedAt: "2026-09-21",
  },
  {
    slug: "getsun-foam-out-engine-degreaser",
    brand: "Getsun",
    category: "cleaners",
    use: "degrease",
    name: {
      en: "Getsun Engine Cleaner Foam Spray",
      ar: "Getsun Foam Out — رغوة تنظيف ومزيل شحوم المحرك",
    },
    shortDesc: {
      en: "Engine foam degreaser (500 ml / 650 ml). Removes dirty grease and oil, leaving a clean matte finish on engine plastics. Made in China.",
      ar: "رغوة منظّفة ومذيبة لشحوم المحرك. تزيل الزيوت والشحوم المستعصية وتمنح البلاستيك مظهراً مطفياً أنيقاً (Matte). صُنع في الصين.",
    },
    longDesc: {
      en: "Getsun Engine Cleaner Foam Spray (Foam Out) is a fast-acting degreaser formulated to dissolve thick grease, motor oil, and road grime from the engine bay. After spraying, let the foam penetrate, then simply wipe off with a clean microfibre cloth to leave engine plastics and hoses with an OEM matte finish.",
      ar: "رغوة تنظيف ومزيل شحوم المحرك Getsun Foam Out تعمل بقوة وسرعة على إذابة الشحوم والأوساخ والزيوت المتراكمة في مقصورة المحرك. بعد رش الرغوة وتركها لدقائق، امسح السطح بمنشفة مايكروفايبر نظيفة لتحصل على محرك نظيف مع مظهر مطفي طبيعي (Matte) للبلاستيك والخراطيم.",
    },
    images: ["/products/getsun/getsun-foam-out-engine-degreaser.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "500 ml / 650 ml (22 fl oz)", ar: "٥٠٠ مل / ٦٥٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in China", ar: "صُنع في الصين" } },
      { label: { en: "Action", ar: "الفعالية" }, value: { en: "Removes dirty grease, oil & grime", ar: "يزيل الشحوم والزيوت والأوساخ المستعصية" } },
      { label: { en: "Directions", ar: "طريقة الاستخدام" }, value: { en: "After spray, wipe off with clean microfibre", ar: "بعد الرش، امسح بمنشفة مايكروفايبر نظيفة" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Matte finish to engine plastic", ar: "مظهر مطفي أنيق لبلاستيك المحرك (Matte)" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    featured: true,
    volumesMl: [500, 650],
    updatedAt: "2026-10-06",
  },


  {
    slug: "briller-quick-dressing",
    brand: "Briller",
    category: "dressing",
    use: "trim-dressing",
    name: {
      en: "Briller Quick Dressing",
      ar: "Briller — ملمّع سريع",
    },
    shortDesc: {
      en: "Aqua-based, perfume-scented dressing for exterior plastic trims, leather, dashboard and interior trims. Satin finish. Ratio 1:1.",
      ar: "ملمّع مائي برائحة عطرية للديكورات البلاستيكية الخارجية والجلد والطبلون وديكورات المقصورة. لمسة ساتان. بنسبة تخفيف ١:١.",
    },
    longDesc: {
      en: "Briller Quick Dressing is an aqua-based dressing with a perfume scent for exterior plastic trims, leather, dashboard and interior trims. Leaves a satin finish, safe on plastic, rubber and vinyl. Dilutes 1:1 for economical bulk detailing work. Available in 20 L — ideal for car washes and detail shops.",
      ar: "Briller Quick Dressing ملمّع مائي برائحة عطرية للديكورات البلاستيكية الخارجية والجلد والطبلون وديكورات المقصورة. يترك لمسة ساتان، آمن على البلاستيك والمطاط والفينيل. يخفّف بنسبة ١:١ للاستخدام الاقتصادي. متوفر بعبوة 20 لتر — مثالي لمحطات الغسيل وورش التلميع.",
    },
    images: ["/products/briller/briller-quick-dressing-b501.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 450", ar: "٤٥٠ ر.ق" } },
      { label: { en: "SKU", ar: "رقم المنتج" }, value: { en: "B511", ar: "B511" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "20 L", ar: "٢٠ لتر" } },
      { label: { en: "Dilution", ar: "نسبة التخفيف" }, value: { en: "1:1", ar: "١:١" } },
      { label: { en: "Finish", ar: "اللمسة النهائية" }, value: { en: "Satin", ar: "ساتان" } },
      { label: { en: "Base", ar: "الأساس" }, value: { en: "Aqua-based · Perfume scent", ar: "مائي · رائحة عطرية" } },
      { label: { en: "Use on", ar: "الاستخدام" }, value: { en: "Exterior plastic trims · Leather · Dashboard · Interior trims", ar: "الديكورات البلاستيكية الخارجية · الجلد · الطبلون · ديكورات المقصورة" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Canada", ar: "صُنع في كندا" } },
    ],
    price: { en: "QAR 450", ar: "٤٥٠ ر.ق" },
    priceQar: 450,
    audience: "both",
    highlight: "briller-color",
    volumesMl: [20000],
    updatedAt: "2026-10-09",
  },

  // ───── ABK — in-house premium line
  {
    slug: "abk-rejuvenate-plastic-restorer",
    brand: "ABK",
    category: "dressing",
    use: "restorer",
    name: {
      en: "ABK Rejuvenate — Multi-Surface Plastic Restorer",
      ar: "ABK Rejuvenate — مجدد وملمّع البلاستيك والديكورات",
    },
    shortDesc: {
      en: "Multi-surface trim restorer with 6 months durable gloss on faded plastic trims. Made in France. 60 ml, 250 ml, 350 ml & 500 ml.",
      ar: "مجدد وملمّع البلاستيك والديكورات مع لمعان يدوم ٦ أشهر كاملة. صُنع في فرنسا. متوفر بأحجام ٦٠ مل، ٢٥٠ مل، ٣٥٠ مل و٥٠٠ مل.",
    },
    longDesc: {
      en: "Don't replace it... Rejuvenate it! ABK Rejuvenate Multi-Surface Plastic Restorer is our signature restorative formula engineered in France. It restores faded, sun-damaged exterior and interior plastic trims, rubber, and cladding back to deep OEM richness while delivering a resilient gloss barrier that lasts up to 6 months. Apply with a microfibre or sponge, allow to bond for 10–15 minutes, then wipe off with a new microfibre. Protect the surface for 6–7 hours during the healing period (driving not recommended).",
      ar: "لا تستبدلها... بل جدّدها! منتج ABK Rejuvenate هو التركيبة الحصرية المبتكرة في فرنسا لتجديد البلاستيك والأسطح المتضررة من شمس وحرارة قطر. يعيد الأجزاء البلاستيكية الباهتة والمصدات والديكورات إلى لونها الأصلي الغني مع لمعان وحماية تدوم ٦ أشهر. يُطبّق بمايكروفايبر أو إسفنجة، يُترك لمدة ١٠ إلى ١٥ دقيقة، ثم يُمسح بمايكروفايبر نظيفة. احمِ السطح لمدة ٦ إلى ٧ ساعات خلال فترة التماسك والتصلب (يُوصى بعدم قيادة السيارة خلالها).",
    },
    images: [
      "/products/abk/abk-rejuvenate-plastic-restorer.webp",
      "/products/abk/abk-rejuvenate-350ml.webp",
      "/products/abk/abk-rejuvenate-500ml.webp",
      "/products/abk/abk-rejuvenate-kit.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "60 ml: QAR 50 | 250 ml: QAR 180 | 350 ml: QAR 220 | 500 ml: QAR 280", ar: "٦٠ مل: ٥٠ ر.ق | ٢٥٠ مل: ١٨٠ ر.ق | ٣٥٠ مل: ٢٢٠ ر.ق | ٥٠٠ مل: ٢٨٠ ر.ق" } },
      { label: { en: "Sizes", ar: "الأحجام المتوفرة" }, value: { en: "60 ML, 250 ML, 350 ML & 500 ML", ar: "٦٠ مل، ٢٥٠ مل، ٣٥٠ مل و ٥٠٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in France", ar: "صُنع في فرنسا" } },
      { label: { en: "Includes", ar: "يشمل" }, value: { en: "2 sponges + 1 premium microfibre", ar: "إسفنجتان + قطعة مايكروفايبر فاخرة" } },
      { label: { en: "Durability", ar: "المتانة والفعالية" }, value: { en: "6 Months Gloss on Plastic Trims", ar: "لمعان وحماية تدوم حتى ٦ أشهر" } },
      { label: { en: "Application", ar: "طريقة التطبيق" }, value: { en: "Apply with microfibre or sponge, leave 10-15 mins, wipe with clean microfibre", ar: "تطبيق بمايكروفايبر أو إسفنجة، يُترك ١٠-١٥ دقيقة، يُمسح بمايكروفايبر نظيفة" } },
      { label: { en: "Curing / Healing", ar: "فترة التصلب والتماسك" }, value: { en: "Protect surface for 6 to 7 hours (do not drive during healing period)", ar: "حماية السطح لمدة ٦ إلى ٧ ساعات (يُوصى بعدم القيادة خلال هذه الفترة)" } },
    ],
    price: { en: "From QAR 50", ar: "من ٥٠ ر.ق" },
    priceQar: 50,
    variants: [
      {
        id: "60ml",
        slug: "abk-rejuvenate-plastic-restorer",
        size: { en: "60 ml", ar: "٦٠ مل" },
        priceQar: 50,
        price: { en: "QAR 50", ar: "٥٠ ر.ق" },
      },
      {
        id: "250ml",
        slug: "abk-rejuvenate-plastic-restorer-250ml",
        size: { en: "250 ml", ar: "٢٥٠ مل" },
        priceQar: 180,
        price: { en: "QAR 180", ar: "١٨٠ ر.ق" },
      },
      {
        id: "350ml",
        slug: "abk-rejuvenate-plastic-restorer-350ml",
        size: { en: "350 ml", ar: "٣٥٠ مل" },
        priceQar: 220,
        price: { en: "QAR 220", ar: "٢٢٠ ر.ق" },
      },
      {
        id: "500ml",
        slug: "abk-rejuvenate-plastic-restorer-500ml",
        size: { en: "500 ml", ar: "٥٠٠ مل" },
        priceQar: 280,
        price: { en: "QAR 280", ar: "٢٨٠ ر.ق" },
        badge: { en: "Best Value", ar: "أفضل قيمة" },
      },
    ],
    audience: "both",
    featured: true,
    volumesMl: [60, 250, 350, 500],
    updatedAt: "2026-10-09",
  },
  {
    slug: "abk-mashmom-home-fragrance",
    brand: "ABK",
    category: "fragrance",
    name: {
      en: "ABK Mashmom — Car & Home Fragrance",
      ar: "ABK مشموم — معطر السيارة والمنزل الفاخر",
    },
    shortDesc: {
      en: "Artisanal fruity fragrance spray (250 ml). Lasts up to 8 to 9 hours. Safe for skin, clothes, and seats. Made in Qatar.",
      ar: "بخاخ معطر برائحة فواكه فاخرة (٢٥٠ مل). يدوم من ٨ إلى ٩ ساعات. آمن على البشرة والملابس ومقاعد السيارة. صُنع في قطر.",
    },
    longDesc: {
      en: "ABK Mashmom Car & Home Fragrance is an artisanal Qatar-made fragrance spray featuring a rich, invigorating fruity aroma. Formulated to last up to 8 to 9 hours, it neutralises unwanted odours and creates a welcoming, premium ambiance. Certified safe for direct application on skin, clothing fabrics, and automotive seat upholstery (leather and cloth).",
      ar: "معطر ABK مشموم للسيارة والمنزل هو تركيبة عطرية راقية مصنّعة في قطر بنفحات فواكه فواحة ومنعشة تدوم من ٨ إلى ٩ ساعات. يزيل الروائح غير المرغوبة ويمنح مقصورة سيارتك أو غرفتك عبقاً يدوم طويلاً. يتميز بتركيبة آمنة تماماً على البشرة، الملابس، ومختلف مقاعد السيارات الجلدية والقماشية.",
    },
    images: [
      "/products/abk/abk-mashmom-home-fragrance.webp",
      "/products/abk/abk-fragrance-pair.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 30", ar: "٣٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "250 ml", ar: "٢٥٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Qatar", ar: "صُنع في قطر" } },
      { label: { en: "Scent Profile", ar: "الرائحة" }, value: { en: "Fruity Smell (Fresh & Uplifting)", ar: "رائحة فواكه منعشة وعطرية" } },
      { label: { en: "Durability", ar: "الثبات والدوام" }, value: { en: "Lasts up to 8 to 9 hours", ar: "يدوم من ٨ إلى ٩ ساعات" } },
      { label: { en: "Safety", ar: "الأمان" }, value: { en: "Safe for skin, clothes, and car seats", ar: "آمن على البشرة والملابس ومقاعد السيارة" } },
    ],
    price: { en: "QAR 30", ar: "٣٠ ر.ق" },
    priceQar: 30,
    audience: "both",
    featured: true,
    volumesMl: [250],
    updatedAt: "2026-09-21",
  },
  {
    slug: "abk-secret-home-fragrance",
    brand: "ABK",
    category: "fragrance",
    name: {
      en: "ABK Secret — Car & Home Fragrance",
      ar: "ABK Secret — معطر السيارة والمنزل",
    },
    shortDesc: {
      en: "Best-selling strong fresh fragrance spray (250 ml). Lasts up to 8 to 9 hours. Safe for skin, clothes, and seats. Made in Qatar.",
      ar: "المعطر الأكثر مبيعاً برائحة فواحة ومنعشة (٢٥٠ مل). يدوم من ٨ إلى ٩ ساعات. آمن على البشرة والملابس ومقاعد السيارة. صُنع في قطر.",
    },
    longDesc: {
      en: "ABK Secret Car & Home Fragrance is our #1 best-selling signature Qatar-crafted scent, engineered with a bold, sophisticated fresh bouquet. Delivers exceptional longevity lasting 8 to 9 hours, commanding any interior cabin with refined luxury. Tested and certified safe for contact with skin, fabrics, clothing, and all automotive interior seating.",
      ar: "معطر ABK Secret للسيارة والمنزل هو الخيار الأكثر مبيعاً والأول لدينا، صُنع في قطر بتركيبة عطرية فواحة منعشة وقوية تضفي فخامة استثنائية على مقصورة سيارتك. يدوم ثبات الرائحة من ٨ إلى ٩ ساعات. آمن تماماً على ملامسة البشرة، والملابس، ومقاعد السيارات الجلدية والقماشية دون ترك أي أثر.",
    },
    images: [
      "/products/abk/abk-secret-home-fragrance.webp",
      "/products/abk/abk-fragrance-pair.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 30", ar: "٣٠ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "250 ml", ar: "٢٥٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Qatar", ar: "صُنع في قطر" } },
      { label: { en: "Scent Profile", ar: "الرائحة" }, value: { en: "Strong Fresh Smell (Luxury Crisp)", ar: "عطر فواح وقوي منعش" } },
      { label: { en: "Durability", ar: "الثبات والدوام" }, value: { en: "Lasts up to 8 to 9 hours", ar: "يدوم من ٨ إلى ٩ ساعات" } },
      { label: { en: "Safety", ar: "الأمان" }, value: { en: "Safe for skin, clothes, and car seats", ar: "آمن على البشرة والملابس ومقاعد السيارة" } },
      { label: { en: "Distinction", ar: "الميزة" }, value: { en: "Best Seller", ar: "الأكثر مبيعاً" } },
    ],
    price: { en: "QAR 30", ar: "٣٠ ر.ق" },
    priceQar: 30,
    audience: "both",
    featured: true,
    volumesMl: [250],
    updatedAt: "2026-10-06",
  },

  // ───── Smart Car & Detainer
  {
    slug: "smart-car-tyre-foam",
    brand: "SmartCar",
    category: "tyre",
    use: "tyre-shine",
    name: {
      en: "Smart Car Tyre Foam",
      ar: "Smart Car — رغوة ملمع الإطارات السريعة",
    },
    shortDesc: {
      en: "Hands-free tyre cleaner & shine spray (500 ml / 650 ml). Lasts 7 to 8 hours with ultimate tyre gloss. Made in China.",
      ar: "رغوة تنظيف وتلميع الإطارات السريعة. تدوم من ٧ إلى ٨ ساعات مع لمعان فائق للإطار. صُنع في الصين.",
    },
    longDesc: {
      en: "Smart Car Tire Foam Spray cleans, shines, and protects tyres in one simple step. Formulated to last 7 to 8 hours, it leaves an ultimate deep gloss on rubber surfaces. Simply spray evenly onto a clean tyre and walk away — no wiping or brushing needed.",
      ar: "رغوة Smart Car Tyre Foam تجمع بين التنظيف والتلميع والحماية في خطوة واحدة سهلة وسريعة. تدوم الفعالية من ٧ إلى ٨ ساعات لتمنح الإطارات لمعاناً رائعاً. يُنصح بالتطبيق على إطار نظيف: رُش الرغوة بالتساوي واتركها دون الحاجة للمسح أو الفرك.",
    },
    images: ["/products/misc/smart-car-tyre-foam.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "500 ml / 650 ml", ar: "٥٠٠ مل / ٦٥٠ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in China", ar: "صُنع في الصين" } },
      { label: { en: "Durability", ar: "المتانة" }, value: { en: "Lasts 7 to 8 hours", ar: "يدوم من ٧ إلى ٨ ساعات" } },
      { label: { en: "Application", ar: "طريقة الاستخدام" }, value: { en: "Apply on clean tyre (recommended) — spray & walk away", ar: "يُفضل التطبيق على إطار نظيف — رُش واتركه" } },
      { label: { en: "Finish", ar: "التشطيب" }, value: { en: "Ultimate Gloss on Tires", ar: "لمعان فائق للإطارات" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    featured: true,
    volumesMl: [500, 650],
    updatedAt: "2026-10-06",
  },
  {
    slug: "detainer-sticker-remover",
    brand: "Other",
    category: "cleaners",
    use: "adhesive-remover",
    name: {
      en: "Detainer Sticker Remover",
      ar: "Detainer — بخاخ مزيل الملصقات والغراء",
    },
    shortDesc: {
      en: "Adhesive & sticker remover (450 ml / 473 ml). Removes all kinds of glue from car paint and tinting residue. Made in China.",
      ar: "بخاخ مزيل للملصقات والغراء (٤٥٠ مل / ٤٧٣ مل). يزيل جميع أنواع الصمغ وبقايا التظليل من طلاء السيارة والزجاج. صُنع في الصين.",
    },
    longDesc: {
      en: "Detainer Sticker Remover is a specialised adhesive dissolving spray manufactured in China. Specially engineered to safely remove all kinds of glue, tape residue, decals, stickers, and window tinting adhesive from car paint and glass surfaces without damaging the underlying finish.",
      ar: "بخاخ Detainer Sticker Remover هو تركيبة متخصصة مصنّعة في الصين لإزالة وتفكيك جميع أنواع الغراء والمواد اللاصقة وبقايا أفلام التظليل والملصقات من طلاء السيارة والزجاج بأمان وسهولة تامة دون الإضرار بالطلاء.",
    },
    images: ["/products/misc/detainer-sticker-remover.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 15", ar: "١٥ ر.ق" } },
      { label: { en: "Size", ar: "الحجم" }, value: { en: "450 ml / 473 ml", ar: "٤٥٠ مل / ٤٧٣ مل" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in China", ar: "صُنع في الصين" } },
      { label: { en: "Action", ar: "الفعالية" }, value: { en: "Removes all kinds of glue from car paint & tinting glue/residue", ar: "يزيل كافة أنواع الغراء وبقايا التظليل والملصقات" } },
      { label: { en: "Safe On", ar: "الأسطح الآمنة" }, value: { en: "Car paint, glass, chrome and metal trims", ar: "طلاء السيارات والزجاج والكروم والمعادن" } },
    ],
    price: { en: "QAR 15", ar: "١٥ ر.ق" },
    priceQar: 15,
    audience: "both",
    featured: true,
    volumesMl: [450, 473],
    updatedAt: "2026-10-06",
  },
  {
    slug: "fast-masking-tape",
    brand: "Other",
    category: "film",
    use: "install-care",
    name: {
      en: "Masking Tape — PPF / Paint Prep",
      ar: "شريط لاصق — لتركيب PPF والطلاء",
    },
    shortDesc: {
      en: "Clean-release yellow automotive masking tape (1\" and 2\") for PPF prep, machine polishing and trim protection.",
      ar: "شريط لاصق أصفر احترافي سهل الإزالة بدون بقايا (١ بوصة و٢ بوصة) للتلميع وتركيب PPF.",
    },
    longDesc: {
      en: "Clean-edge automotive yellow masking tape engineered for machine paint correction, PPF edge prep, and detailing work. Protects rubber window seals, textured black plastic trim, badges, and headlights against rotary or dual-action pad burn and compound splatter, then peels away cleanly with zero sticky adhesive residue. Available in 1-inch (24 mm) and 2-inch (48 mm) rolls.",
      ar: "شريط حماية أصفر مخصص للسيارات بحواف دقيقة لأعمال تصحيح الطلاء بالماكينة وتجهيز تركيب أفلام الحماية PPF والتلميع التفصيلي. يحمي ربلات النوافذ والبلاستيك الأسود والشعارات والمصابيح من احتكاك وسائد التلميع وبقايا الكومباوند، ويُنزع بنظافة تامة دون ترك أي أثر لاصق. متوفر بمقاس ١ بوصة (٢٤ ملم) و٢ بوصة (٤٨ ملم).",
    },
    images: ["/products/misc/fast-masking-tape.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "1 Inch (24 mm): QAR 2.5 | 2 Inch (48 mm): QAR 3.5", ar: "١ بوصة (٢٤ ملم): ٢٫٥ ر.ق | ٢ بوصة (٤٨ ملم): ٣٫٥ ر.ق" } },
      { label: { en: "Sizes", ar: "المقاسات" }, value: { en: "1 Inch (24 mm) · 2 Inch (48 mm)", ar: "١ بوصة (٢٤ ملم) · ٢ بوصة (٤٨ ملم)" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "Yellow Masking Tape", ar: "شريط لاصق أصفر" } },
      { label: { en: "Application", ar: "الاستخدام" }, value: { en: "PPF installation · paint prep · detailing", ar: "تركيب أفلام الحماية PPF وإعداد الطلاء والتلميع" } },
      { label: { en: "Adhesive", ar: "المادة اللاصقة" }, value: { en: "Clean peel, zero residue", ar: "إزالة نظيفة بدون بقايا" } },
    ],
    price: { en: "From QAR 2.5", ar: "من ٢٫٥ ر.ق" },
    priceQar: 2.5,
    variants: [
      {
        id: "1inch",
        slug: "fast-masking-tape",
        size: { en: "1 Inch (24 mm)", ar: "١ بوصة (٢٤ ملم)" },
        priceQar: 2.5,
        price: { en: "QAR 2.5", ar: "٢٫٥ ر.ق" },
      },
      {
        id: "2inch",
        slug: "fast-masking-tape-2inch",
        size: { en: "2 Inch (48 mm)", ar: "٢ بوصة (٤٨ ملم)" },
        priceQar: 3.5,
        price: { en: "QAR 3.5", ar: "٣٫٥ ر.ق" },
      },
    ],
    audience: "both",
    updatedAt: "2026-11-16",
  },
  {
    slug: "edgeless-microfiber-towel",
    brand: "GrunesAuto",
    category: "tools",
    use: "towel",
    name: {
      en: "GrünesAuto Edgeless Microfibre Towel (40×40 cm)",
      ar: "GrünesAuto — منشفة مايكروفايبر بدون حواف — ٤٠×٤٠ سم",
    },
    shortDesc: {
      en: "Ultra-plush edgeless microfibre towel (40×40 cm). Leaves zero marks or swirl marks. Ideal for polishing, ceramic coatings, drying & glass. Made in Germany.",
      ar: "منشفة مايكروفايبر فائقة النعومة بدون حواف (٤٠×٤٠ سم). لا تترك أي علامات أو دوامات. مثالية للتلميع وطلاء السيراميك والتجفيف وتنظيف الزجاج. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "Professional German-engineered edgeless microfibre car cleaning towel (40×40 cm). Designed with an ultra-plush, borderless laser-cut construction that guarantees zero swirl marks, scratches, or lint residue on sensitive clear coats, ceramic coatings, and delicate glass surfaces.\n\nMulti-Purpose Applications:\n• Polishing & Compound Residue Removal: Buffs off paste, liquid waxes, and polish without marring paint.\n• Ceramic Coating Leveling: Essential tool for spreading and buffing ceramic, graphene, and sealant coatings.\n• High-Absorption Drying: Absorbs water quickly without streaks.\n• Crystal-Clear Glass Cleaning: Wipes glass and mirrors lint-free.\n\nKey Highlights:\n• Size: 40 × 40 cm\n• Edgeless Laser-Cut Design: 100% scratch-free & swirl-free\n• Origin: Made in Germany (GrünesAuto)\n• Reusable & Machine Washable",
      ar: "منشفة تنظيف سيارات مايكروفايبر احترافية بدون حواف بصناعة ألمانية متطورة (٤٠×٤٠ سم). صُممت بحواف مقصوصة بالليزر بدون خياطة لتضمن حماية كاملة بنسبة ١٠٠٪ من الخدوش أو الدوامات أو بقايا الوبر على أسطح الطلاء الحساسة وطلاءات السيراميك والزجاج.\n\nاستخدامات متعددة:\n• إزالة بقايا التلميع والبولش: مسح الشموع والملمعات بنعومة فائقة.\n• مسح وتثبيت طلاء السيراميك: أداة أساسية لتوزيع ومسح طبقات السيراميك والجرافين.\n• تجفيف عالي الامتصاص: يمتص الماء بسرعة دون ترك خطوط.\n• تنظيف الزجاج: يمنح الزجاج والمرايا وضوحاً تاماً بدون وبر.\n\nأبرز المواصفات:\n• المقاس: ٤٠ × ٤٠ سم\n• تصميم بدون حواف (Edgeless): آمن ١٠٠٪ ضد الخدش والدوامات\n• بلد المنشأ: صُنع في ألمانيا (GrünesAuto)\n• قابلة للغسيل وإعادة الاستخدام لمرات عديدة",
    },
    images: [
      "/products/misc/edgeless-microfiber-towel.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 10", ar: "١٠ ر.ق" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "40 × 40 cm", ar: "٤٠ × ٤٠ سم" } },
      { label: { en: "Design", ar: "التصميم" }, value: { en: "Edgeless (Laser-Cut, Scratch-Free)", ar: "بدون حواف (قص ليزر آمن ضد الخدش)" } },
      { label: { en: "Applications", ar: "الاستخدامات" }, value: { en: "Polishing · Ceramic coating · Drying · Glass", ar: "التلميع · طلاء السيراميك · التجفيف · الزجاج" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "Leaves no marks or swirls · Ultra-absorbent", ar: "لا يترك علامات أو دوامات · فائق الامتصاص" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 10", ar: "١٠ ر.ق" },
    priceQar: 10,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "premium-microfiber-towel-60x40",
    brand: "Other",
    category: "tools",
    use: "towel",
    name: {
      en: "Premium Microfibre Towel (60×40 cm)",
      ar: "منشفة مايكروفايبر فاخرة — ٦٠×٤٠ سم",
    },
    shortDesc: {
      en: "Premium multi-purpose microfibre towel (60×40 cm). Specially crafted for car washing, crystal-clear glass, and interior detailing.",
      ar: "منشفة مايكروفايبر فاخرة متعددة الاستخدامات (٦٠×٤٠ سم). مخصصة لغسيل السيارات وتنظيف الزجاج والعناية بالمقصورة الداخلية.",
    },
    longDesc: {
      en: "Premium quality purple microfibre detailing towel (60×40 cm) with reinforced stitched edges for long-lasting durability. Ultra-soft and highly absorbent fibers safely capture dirt, dust, and moisture without scratching delicate paint or interior surfaces.\n\nKey Use Cases:\n• Car Washing & Exterior Detailing: Safely lifts road dirt with rich suds and protects against swirl marks.\n• Glass & Windshield Cleaning: Leaves a crystal-clear, streak-free, and lint-free finish.\n• Interior Leather & Trim Care: Perfect for wiping down dashboard, leather seats, vinyl, and console screens.\n\nKey Highlights:\n• Size: 60 × 40 cm\n• Premium stitched borders: Prevents fraying across hundreds of wash cycles\n• Multi-surface safe: Exterior, glass, and interior upholstery\n• Reusable & Machine Washable",
      ar: "منشفة مايكروفايبر بنفسجية فاخرة للعناية بالسيارات (٦٠×٤٠ سم) بحواف مخيطة ومدعمة لمتانة تدوم طويلاً. ألياف ناعمة وفائقة الامتصاص تلتقط الأوساخ والغبار والرطوبة بأمان دون خدش الطلاء أو الأسطح الداخلية.\n\nالاستخدامات الرئيسية:\n• غسيل السيارات والتنظيف الخارجي: رفع الأوساخ بأمان مع الرغوة وحماية الطلاء من الدوامات.\n• تنظيف الزجاج والواجهات: يمنح الزجاج والزجاج الأمامي نظافة ولمعاناً فائقاً بدون خطوط أو وبر.\n• العناية بالمقصورة الداخلية: مثالية لتنظيف الطبلون والمقاعد الجلدية والفينيل وشاشات الكونسول.\n\nأبرز المواصفات:\n• المقاس: ٦٠ × ٤٠ سم\n• حواف مدعمة بالخياطة: مقاومة للتلف مع الاستخدام والغسيل المتكرر\n• آمنة على جميع الأسطح: الطلاء الخارجي، الزجاج، والفرش الداخلي\n• قابلة للغسيل وإعادة الاستخدام لمرات عديدة",
    },
    images: [
      "/products/misc/premium-microfiber-towel-60x40.webp",
      "/products/misc/premium-microfiber-towel-60x40-folded.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 8", ar: "٨ ر.ق" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "60 × 40 cm", ar: "٦٠ × ٤٠ سم" } },
      { label: { en: "Color", ar: "اللون" }, value: { en: "Purple", ar: "بنفسجي" } },
      { label: { en: "Applications", ar: "الاستخدامات" }, value: { en: "Car washing · Glass · Interior detailing", ar: "غسيل السيارات · الزجاج · العناية بالداخلية" } },
      { label: { en: "Edge Type", ar: "نوع الحواف" }, value: { en: "Reinforced Stitched Border", ar: "حواف مخيطة ومدعمة" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "High absorption · Lint-free · Scratch-free", ar: "امتصاص عالي · خالية من الوبر · آمنة ضد الخدش" } },
    ],
    price: { en: "QAR 8", ar: "٨ ر.ق" },
    priceQar: 8,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "premium-chamois-leather-towel",
    brand: "Other",
    category: "tools",
    use: "towel",
    name: {
      en: "Premium Chamois & Leather Towel (64×43 cm)",
      ar: "منشفة شامواه وجلد فاخرة — ٦٤×٤٣ سم",
    },
    shortDesc: {
      en: "High-tech synthetic chamois leather drying towel (64×43 cm). 3D concave-convex design for resistance-free gliding. Leaves zero watermarks or dust.",
      ar: "منشفة تجفيف شامواه صناعية عالية التقنية (٦٤×٤٣ سم). تصميم ثلاثي الأبعاد مقعر ومحدب لانزلاق سلس وبدون مقاومة. لا تترك أي علامات مائية أو غبار.",
    },
    longDesc: {
      en: "Premium 3D Chamois & Synthetic Leather Drying Towel (64×43 cm) engineered with advanced high-tech PVA material and a specialized concave-convex texture for effortless, resistance-free cleaning and rapid drying.\n\nKey Highlights:\n• 3D Concave-Convex Texture: Eliminates surface friction and drag during drying\n• Streak-Free & Lint-Free: Leaves zero watermarks, lint, or dust on paintwork and glass\n• Rapid Water Absorption: Instantly soaks up standing water with exceptional capillary action\n• Protective Storage Tube: Comes in a reusable cylindrical hard case to keep the chamois moist, soft, and ready to use\n• Multi-Surface Use: Ideal for automotive paint, windshields, mirrors, marine vessels, and household surfaces",
      ar: "منشفة تجفيف شامواه وجلد صناعي ثلاثية الأبعاد فاخرة (٦٤×٤٣ سم) مصنعة من مواد PVA عالية التقنية مع سطح مقعر ومحدب يمنحك تجفيفاً فائق السرعة وانزلاقاً سلساً بدون مقاومة أو احتكاك.\n\nأبرز المواصفات:\n• تصميم ثلاثي الأبعاد مقعر ومحدب: يمنع الاحتكاك ومقاومة السحب أثناء تجفيف الأسطح\n• خالية تماماً من العلامات والوبر: لا تترك أي آثار ماء أو بقع أو وبر على الطلاء والزجاج\n• امتصاص فائق وسريع للمياه: قدرة عالية على سحب وتجفيف قطرات الماء والأسطح المبللة\n• أنبوب حفظ أسطواني واقٍ: تأتي في علبة أسطوانية مخصصة للحفاظ على ليونة ورطوبة الشامواه للاستخدام الفوري\n• متعددة الاستخدامات: مثالية لطلاء السيارات، الزجاج الأمامي، المرايا، القوارب، والأسطح المنزلية",
    },
    images: ["/products/misc/chamois-leather-towel-64x43.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 18", ar: "١٨ ر.ق" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "64 × 43 cm", ar: "٦٤ × ٤٣ سم" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "High-Tech Synthetic PVA Chamois", ar: "شامواه جلد صناعي PVA عالي التقنية" } },
      { label: { en: "Design", ar: "التصميم" }, value: { en: "3D Concave-Convex Resistance-Free", ar: "تصميم ثلاثي الأبعاد مقعر ومحدب مانع للمقاومة" } },
      { label: { en: "Packaging", ar: "التغليف" }, value: { en: "Reusable Storage Cylinder Tube", ar: "أنبوب أسطواني مخصص للحفظ" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "Zero watermarks · Super dust cleaning · Ultra-absorbent", ar: "بدون علامات مائية · إزالة فائقة للغبار · امتصاص فائق" } },
    ],
    price: { en: "QAR 18", ar: "١٨ ر.ق" },
    priceQar: 18,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "car-washing-sponge-large",
    brand: "Other",
    category: "tools",
    use: "sponge",
    name: {
      en: "Car Washing Sponge (Large Size)",
      ar: "إسفنجة غسيل سيارات كبيرة الحجم",
    },
    shortDesc: {
      en: "Extra-large high-density honeycomb car washing sponge. Ergonomic grip bone design holds massive suds and traps dirt safely.",
      ar: "إسفنجة غسيل سيارات كبيرة الحجم بكثافة عالية وتصميم خلايا النحل. مسكة مريحة تحتفظ برغوة وفيرة وتحمي الطلاء من الخدش.",
    },
    longDesc: {
      en: "Extra-large premium honeycomb foam car washing sponge engineered for fast, efficient, and scratch-free vehicle washing. Designed with an ergonomic contoured waist for a secure, fatigue-free hand grip when wet.\n\nKey Highlights:\n• High Suds Retention: Open-cell honeycomb structure absorbs and holds maximum shampoo water and rich foam\n• Paint-Safe Dirt Trapping: Traps and pulls abrasive dirt and grit into deep internal pores away from paint surface\n• Large Coverage Area: Jumbo sizing covers large panels, roofs, and hoods quickly\n• Extra Durable: High-elastic polyurethane foam resists tearing and deformation across heavy daily car wash use\n• Reusable & Easy to Rinse: Rinses clean effortlessly in wash buckets",
      ar: "إسفنجة غسيل سيارات كبيرة الحجم مصنعة من فوم عالي المرونة بخلايا مفتوحة لغسيل فائق السرعة وحماية كاملة لطلاء السيارة من الخدوش والدوامات. تتميز بتصميم مريح مع انحناءات جانبية لسهولة الإمساك بها والتحكم حتى مع الرغوة الكثيفة.\n\nأبرز المواصفات:\n• احتفاظ هائل بالرغوة: هيكل خلايا مسامية يمتص ويحتفظ بكمية وفيرة من شامبو الغسيل والرغوة\n• حماية الطلاء من الخدش: تسحب جزيئات الغبار والأوساخ إلى داخل المسام بعيداً عن احتكاك الطلاء\n• تغطية واسعة وسريعة: حجم كبير يغطي مساحات الأبواب والكبوت والأسطح بسرعة وسهولة\n• متانة عالية وعمر طويل: إسفنج بولي يوريثان عالي المرونة يقاوم التمزق والتآكل مع الاستخدام اليومي\n• سهلة الشطف وإعادة الاستخدام: تنظف بسرعة بمجرد شطفها بالماء",
    },
    images: [
      "/products/misc/car-washing-sponge-large.webp",
      "/products/misc/car-washing-sponge-large-side.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 10", ar: "١٠ ر.ق" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "Extra Large Jumbo Size", ar: "حجم كبير جداً (جامبو)" } },
      { label: { en: "Foam Structure", ar: "هيكل الإسفنج" }, value: { en: "High-Density Honeycomb Foam", ar: "فوم عالي الكثافة بخلايا مسامية" } },
      { label: { en: "Shape", ar: "الشكل" }, value: { en: "Ergonomic Easy-Grip Bone Design", ar: "تصميم مريح مع انحناء جانبي للمسكة" } },
      { label: { en: "Applications", ar: "الاستخدامات" }, value: { en: "Car washing · Trucks · SUVs · Commercial Fleets", ar: "غسيل السيارات · الشاحنات · مركبات الدفع الرباعي" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "High suds retention · Scratch-free · Tear resistant", ar: "احتفاظ عالي بالرغوة · آمن ضد الخدش · مقاوم للتمزق" } },
    ],
    price: { en: "QAR 10", ar: "١٠ ر.ق" },
    priceQar: 10,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "tire-polish-sponge",
    brand: "Other",
    category: "tyre",
    use: "applicator",
    name: {
      en: "Tyre Polish & Dressing Applicator Sponge",
      ar: "إسفنجة تلميع وتوزيع ملمع الإطارات",
    },
    shortDesc: {
      en: "Ergonomic contoured foam sponge for even application of tyre shine, dressings and gels without mess or sling.",
      ar: "إسفنجة فوم منحنية مصممة لتوزيع ملمعات وجل الإطارات بتساوٍ وبدون فوضى أو تلطيخ.",
    },
    longDesc: {
      en: "Ergonomically contoured high-density foam applicator sponge designed specifically for applying tire shine, tire gels, and protective dressings along curved rubber tire sidewalls.\n\nKey Highlights:\n• Curved Sidewall Contour: Conforms naturally to the curve of automotive tires for complete edge-to-edge coverage\n• Ergonomic Hourglass Grip: Keeps hands and fingertips clean and clear of tire dressings\n• Dense Micro-Cell Foam: Spreads tire dressings smoothly and evenly without absorbing excess product\n• Eliminates Dressing Sling: Ensures a uniform, non-greasy coat that stays on the rubber\n• Reusable & Easy to Clean: Washable with degreaser and water for long-term use",
      ar: "إسفنجة تطبيق فوم عالية الكثافة مصممة بانحناءات مخصصة لتوزيع وتطبيق ملمعات وجل وحماية الإطارات على جوانب الكفرات بسهولة ودقة.\n\nأبرز المواصفات:\n• انحناء متطابق مع جوانب الإطار: يتطابق مع منحنى الإطار ليضمن تغطية متساوية وكاملة من الحافة للحافة\n• مسكة مريحة بشكل ساعة رملية: تحافظ على نظافة اليدين والأصابع بعيداً عن مواد التلميع\n• فوم مسامي دقيق وعالي الكثافة: يوزع الملمع بنعومة دون امتصاص أو إهدار كميات زائدة\n• يمنع تطاير الملمع: يمنح الإطار طبقة متناسقة وغير زيتية تثبت على المطاط\n• قابلة للغسيل وإعادة الاستخدام: تنظف بسهولة بالماء ومزيل الشحوم للاستخدام المتكرر",
    },
    images: [
      "/products/misc/tire-polish-sponge.webp",
    ],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 8", ar: "٨ ر.ق" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "Contoured Tire Dressing Applicator", ar: "إسفنجة منحنية لتطبيق ملمع الإطارات" } },
      { label: { en: "Shape", ar: "الشكل" }, value: { en: "Curved Sidewall Profile & Hourglass Grip", ar: "تصميم مقعر لجوانب الإطار مع مسكة ساعة رملية" } },
      { label: { en: "Material", ar: "المادة" }, value: { en: "High-Density Micro-Cell Polyurethane Foam", ar: "فوم بولي يوريثان دقيق عالي الكثافة" } },
      { label: { en: "Applications", ar: "الاستخدامات" }, value: { en: "Tire Shines · Rubber Dressings · Trim Conditioners", ar: "ملمع الإطارات · معالجة المطاط · مرطبات البلاستيك" } },
      { label: { en: "Features", ar: "المميزات" }, value: { en: "Even coverage · Mess-free hand grip · Reusable", ar: "توزيع متساوٍ · مسكة نظيفة لليد · قابلة لإعادة الاستخدام" } },
    ],
    price: { en: "QAR 8", ar: "٨ ر.ق" },
    priceQar: 8,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "grunes-auto-pad-step2-da-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 2nd Step Dual Action Polishing Pad (6 Inch)",
      ar: "GrünesAuto — وسادة تلميع الخطوة الثانية لأجهزة DA (٦ إنش)",
    },
    shortDesc: {
      en: "Premium 6-inch Dual Action medium cut and polishing foam pad. True German engineering for swirl removal, paint leveling and high-gloss finishing. Made in Germany.",
      ar: "وسادة تلميع فوم احترافية ٦ إنش للخطوة الثانية لأجهزة التلميع المزدوج (DA). هندسة ألمانية لإزالة الدوامات وتنعيم الطلاء وإبراز اللمعان الفائق. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 2nd Step Dual Action Polishing Pad (6 Inch) is a professional German-manufactured medium-cut and polishing foam pad engineered specifically for Dual Action (DA) orbital polishers. Ideal for the second step of paint correction to eliminate moderate swirl marks, compounding haze, and holograms while restoring deep optical clarity.\n\nKey Highlights:\n• Step 2 Correction & Polishing: Perfect balance of cutting and finishing capability to refine paint surfaces after heavy cutting\n• 6-Inch Dual Action Fit: Sized for 5\" and 6\" DA backing plates with precision center cooling/alignment hole\n• Hook & Loop Backing: Heavy-duty Velcro backing withstands high RPM and orbital heat without delaminating\n• Open-Cell Foam Technology: Disperses heat evenly and prevents compound clogging for extended pad life\n• Origin: Made in Germany (GrünesAuto — True German Product)",
      ar: "وسادة تلميع الخطوة الثانية GrünesAuto 2nd Step DA Polishing Pad (٦ إنش) وسادة فوم ألمانية احترافية مخصصة لأجهزة التلميع المزدوج (Dual Action Polishers). مصممة خصيصاً للمرحلة الثانية من تصحيح الطلاء لإزالة الدوامات المتوسطة وآثار التلميع الخشن (Haze) والهولوجرام واستعادة نقاء ولمعان الطلاء العالي.\n\nأبرز المواصفات:\n• تصحيح وتلميع الخطوة الثانية: توازن مثالي بين القدرة على الإزالة وتنعيم السطح بعد مرحلة القص الأولي\n• مقاس ٦ إنش لأجهزة DA: متوافقة مع قواعد أجهزة التلميع مقاس ٥ و ٦ إنش مع فتحة تهوية ومحاذاة مركزية\n• ظهر فلكرو (Hook & Loop) قوي: تثبيت محكم يتحمل سرعات الدوران والحرارة العالية دون انفصال\n• تقنية الفوم ذو الخلايا المفتوحة: تشتيت فعال للحرارة ومنع تكتل المعجون لعمر افتراضي أطول\n• بلد المنشأ: صُنع في ألمانيا (GrünesAuto — منتج ألماني أصلي)",
    },
    images: ["/products/misc/grunes-auto-pad-step2-da-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 30", ar: "٣٠ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 2 — Medium Cut & Polish", ar: "الخطوة ٢ — قص وتلميع متوسط" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Dual Action (DA) & Orbital Polishers", ar: "أجهزة التلميع المزدوج (DA) والمدارية" } },
      { label: { en: "Backing", ar: "قاعدة التثبيت" }, value: { en: "Hook & Loop with Center Cooling Hole", ar: "فلكرو مع فتحة تبريد ومحاذاة مركزية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 30", ar: "٣٠ ر.ق" },
    priceQar: 30,
    audience: "both",
    rank: 1,
    updatedAt: "2026-10-06",
  },
  {
    slug: "grunes-auto-pad-step1-da-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 1st Step Dual Action Cutting Pad (6 Inch)",
      ar: "GrünesAuto — وسادة قص وتلميع خشن الخطوة الأولى لأجهزة DA (٦ إنش)",
    },
    shortDesc: {
      en: "Heavy-cut 6-inch Dual Action foam polishing pad. Engineered in Germany for fast defect removal, deep scratch correction and oxidation leveling. Made in Germany.",
      ar: "وسادة فوم احترافية ٦ إنش للقص وإزالة الخدوش العميقة (الخطوة الأولى) لأجهزة التلميع المزدوج (DA). هندسة ألمانية لإزالة العيوب والأكسدة بسرعة وأمان. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 1st Step Dual Action Cutting Pad (6 Inch) is a heavy-duty German-engineered cutting foam pad designed specifically for Dual Action (DA) orbital polishers. Engineered as the aggressive first step in multi-stage paint correction to rapidly level severe clear-coat defects, heavy swirls, sanding marks, water spots, and severe oxidation without scouring the paint.\n\nKey Highlights:\n• Step 1 Heavy Cut: High-density firm maroon foam provides powerful cutting power when paired with compounds\n• 6-Inch Dual Action Fit: Sized for 5\" and 6\" DA backing plates with precision center cooling/alignment hole\n• Hook & Loop Backing: Industrial-grade Velcro backing withstands high friction, heat, and lateral shear forces\n• Thermally Stable Open-Cell Foam: Retains firm cutting density across extended compounding passes without softening\n• Origin: Made in Germany (GrünesAuto — True German Product)",
      ar: "وسادة القص والتلميع الخشن الخطوة الأولى GrünesAuto 1st Step DA Cutting Pad (٦ إنش) وسادة فوم ألمانية فائقة المتانة مخصصة لأجهزة التلميع المزدوج (Dual Action Polishers). مصممة للمرحلة الأولى الأساسية في تصحيح الطلاء لإزالة الخدوش العميقة والدوامات الشديدة وعلامات الصنفرة والأكسدة بسرعة ودقة دون الإضرار بالطلاء الشفاف (Clear Coat).\n\nأبرز المواصفات:\n• قص وتصحيح مكثف (الخطوة ١): فوم مارون عالي الكثافة والصلابة يمنحك قوة قص هائلة عند دمجه مع مركبات التلميع الخشن\n• مقاس ٦ إنش لأجهزة DA: متوافقة مع قواعد أجهزة التلميع مقاس ٥ و ٦ إنش مع فتحة تهوية ومحاذاة مركزية\n• ظهر فلكرو (Hook & Loop) صناعي: مقاوم للحرارة العالية وقوى القص الجانبية أثناء العمل المتواصل\n• فوم ذو خلايا مفتوحة ومقاوم للحرارة: يحافظ على صلابته وكفاءته في القص دون أن يلين مع ارتفاع الحرارة\n• بلد المنشأ: صُنع في ألمانيا (GrünesAuto — منتج ألماني أصلي)",
    },
    images: ["/products/misc/grunes-auto-pad-step1-da-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 30", ar: "٣٠ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 1 — Heavy Cut & Defect Removal", ar: "الخطوة ١ — قص خشن وإزالة العيوب" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Dual Action (DA) & Orbital Polishers", ar: "أجهزة التلميع المزدوج (DA) والمدارية" } },
      { label: { en: "Backing", ar: "قاعدة التثبيت" }, value: { en: "Hook & Loop with Center Cooling Hole", ar: "فلكرو مع فتحة تبريد ومحاذاة مركزية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 30", ar: "٣٠ ر.ق" },
    priceQar: 30,
    audience: "both",
    updatedAt: "2026-10-06",
  },
  {
    slug: "grunes-auto-pad-step3-da-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 3rd Step Dual Action Finishing Pad (6 Inch)",
      ar: "GrünesAuto — وسادة الفينش النهائي، الخطوة 3 لأجهزة DA (٦ إنش)",
    },
    shortDesc: {
      en: "Ultra-soft 6-inch Dual Action finishing foam pad. Engineered in Germany for maximum gloss reflection, hologram elimination, and wax/sealant application. Made in Germany.",
      ar: "وسادة فوم فائقة النعومة ٦ إنش للخطوة الثالثة والفينش النهائي لأجهزة التلميع المزدوج (DA). هندسة ألمانية للمعان المرآة وإزالة الهولوجرام وتطبيق الشمع والسيلانت. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 3rd Step Dual Action Finishing Pad (6 Inch) is an ultra-fine, open-cell German finishing foam pad engineered specifically for Dual Action (DA) orbital polishers. Designed as the ultimate final step in paint correction and gloss enhancement to eliminate micro-marring, ultrafine holograms, and buffer trails while leaving an ultra-deep, mirror-like wet reflection.\n\nKey Highlights:\n• Step 3 Ultra-Gloss Finishing: Ultra-soft black foam creates zero cut and maximum gloss depth across all paint types\n• Wax & Sealant Application: Ideal for machine application of synthetic sealants, liquid carnauba waxes, and glaze coats\n• 6-Inch Dual Action Fit: Sized for 5\" and 6\" DA backing plates with precision center cooling/alignment hole\n• Hook & Loop Backing: Heavy-duty Velcro backing with reinforced bonding to prevent delamination during high-speed finishing\n• Origin: Made in Germany (GrünesAuto — True German Product)",
      ar: "وسادة التلميع النهائي والفينش الخطوة الثالثة GrünesAuto 3rd Step DA Finishing Pad (٦ إنش) وسادة فوم ألمانية فائقة النعومة ومصممة خصيصاً لأجهزة التلميع المزدوج (Dual Action Polishers). تمثل المرحلة النهائية الحاسمة في العناية بالطلاء لإبراز أقصى درجات اللمعان وعكس الضوء مثل المرآة، مع إزالة أدق آثار الهولوجرام والدوامات المجهرية.\n\nأبرز المواصفات:\n• لمعان وفينش فائق (الخطوة ٣): فوم أسود ناعم جداً بدون أي قوة كشط ليمنحك عمقاً زجاجياً رطباً في اللمعان\n• تطبيق الشمع والسيلانت: مثالية لتوزيع طبقات واكس الكارنوبا السائل والسيلانت ومثبتات اللمعان آلياً\n• مقاس ٦ إنش لأجهزة DA: متوافقة مع قواعد أجهزة التلميع مقاس ٥ و ٦ إنش مع فتحة تهوية ومحاذاة مركزية\n• ظهر فلكرو (Hook & Loop) متين: تثبيت عالي الجودة يتحمل السرعات العالية دون تفكك\n• بلد المنشأ: صُنع في ألمانيا (GrünesAuto — منتج ألماني أصلي)",
    },
    images: ["/products/misc/grunes-auto-pad-step3-da-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 30", ar: "٣٠ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 3 — Ultra-Fine Finishing & Waxing", ar: "الخطوة ٣ — فينش نهائي فائق وتطبيق واكس" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Dual Action (DA) & Orbital Polishers", ar: "أجهزة التلميع المزدوج (DA) والمدارية" } },
      { label: { en: "Backing", ar: "قاعدة التثبيت" }, value: { en: "Hook & Loop with Center Cooling Hole", ar: "فلكرو مع فتحة تبريد ومحاذاة مركزية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 30", ar: "٣٠ ر.ق" },
    priceQar: 30,
    audience: "both",
    rank: 2,
    updatedAt: "2026-10-06",
  },
  {
    slug: "grunes-auto-pad-step2-rotary-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 2nd Step Rotary Polishing Pad (6 Inch)",
      ar: "GrünesAuto — وسادة تلميع الخطوة الثانية لأجهزة الروتاري (٦ إنش)",
    },
    shortDesc: {
      en: "Professional 6-inch rotary medium cut and polishing foam pad. Engineered in Germany for high-speed swirl removal, paint leveling and brilliant gloss. Made in Germany.",
      ar: "وسادة تلميع فوم احترافية ٦ إنش للخطوة الثانية لأجهزة التلميع الدائري (الروتاري). هندسة ألمانية لإزالة الدوامات وتنعيم الطلاء واللمعان العالي. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 2nd Step Rotary Polishing Pad (6 Inch) is a professional German-engineered medium-cut polishing foam pad purpose-built for direct-drive Rotary polishers. Designed for fast, efficient second-step paint correction to eliminate buffer trails, medium swirls, and light compounding marks while building deep, high-gloss surface reflection.\n\nKey Highlights:\n• Step 2 Rotary Polishing: Medium-cut yellow foam balances defect correction and high-gloss finishing under rotary torque\n• Solid Rotary Hook & Loop Backing: Continuous solid Velcro backing engineered for direct-drive rotary backing plates (no center hole needed)\n• Beveled Edge Design: Tapered foam edge protects adjacent body panels and emblems from backing plate contact\n• Thermal Resistance: Dense open-cell foam structure dissipates rotary friction heat rapidly\n• Origin: Made in Germany (GrünesAuto — True German Product)",
      ar: "وسادة تلميع الخطوة الثانية لأجهزة الروتاري GrünesAuto 2nd Step Rotary Polishing Pad (٦ إنش) وسادة فوم ألمانية احترافية مخصصة لأجهزة التلميع الدائري المباشر (Rotary Polishers). صممت لتصحيح وتنعيم الطلاء في المرحلة الثانية بكفاءة عالية لإزالة آثار البولش الخشن والدوامات المتوسطة وإبراز اللمعان النقي.\n\nأبرز المواصفات:\n• تلميع وتصحيح المرحلة الثانية: فوم أصفر متوسط الصلابة يوازن بين إزالة العيوب وتوليد اللمعان تحت عزم الروتاري\n• ظهر فلكرو صلب مخصص للروتاري: قاعدة تثبيت كاملة مصممة لأطباق أجهزة الروتاري الدائرية (بدون فتحة مركزية)\n• حافة مائلة واقية: تصميم حواف مائلة يحمي أجزاء الهيكل والشعارات المجاورة من الاحتكاك المباشر\n• مقاومة عالية للحرارة: هيكل خلايا مفتوحة يشتت حرارة الاحتكاك الناتجة عن سرعة الروتاري العالية\n• بلد المنشأ: صُنع في ألمانيا (GrünesAuto — منتج ألماني أصلي)",
    },
    images: ["/products/misc/grunes-auto-pad-step2-rotary-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 28", ar: "٢٨ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 2 — Medium Cut & Rotary Polishing", ar: "الخطوة ٢ — قص وتلميع روتاري متوسط" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Direct-Drive Rotary Polishers", ar: "أجهزة التلميع الدائري (الروتاري)" } },
      { label: { en: "Backing", ar: "قاعدة التثبيت" }, value: { en: "Solid Hook & Loop (Velcro)", ar: "فلكرو كامل بدون فتحة مركزية" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 28", ar: "٢٨ ر.ق" },
    priceQar: 28,
    audience: "both",
    rank: 3,
    updatedAt: "2026-10-06",
  },
  {
    slug: "grunes-auto-pad-step1-rotary-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 1st Step Rotary Polishing Pad (6 Inch)",
      ar: "GrünesAuto — وسادة تلميع الخطوة الأولى لأجهزة الروتاري (٦ إنش)",
    },
    shortDesc: {
      en: "Professional 6-inch 1st-step rotary polishing pad for the first cutting pass. Made in Germany.",
      ar: "وسادة تلميع احترافية ٦ إنش للخطوة الأولى لأجهزة الروتاري، لمرحلة القص الأولى. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 1st Step Rotary Polishing Pad (6 Inch) is a professional German-made foam pad for direct-drive rotary polishers, intended for the first cutting step of a paint-correction process. Pair it with the 2nd and 3rd step rotary pads for a complete cut, polish and finish sequence.",
      ar: "وسادة الخطوة الأولى GrünesAuto 1st Step Rotary Polishing Pad (٦ إنش) وسادة فوم ألمانية احترافية لأجهزة التلميع الدائري المباشر، مخصصة لمرحلة القص الأولى في تصحيح الطلاء. استخدمها مع وسادتي الخطوة الثانية والثالثة لتسلسل كامل من القص والتلميع والتشطيب.",
    },
    images: ["/products/misc/grunes-auto-pad-step1-rotary-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 28", ar: "٢٨ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 1 — Heavy Cut & Rotary Polishing", ar: "الخطوة ١ — قص خشن وتلميع روتاري" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Direct-Drive Rotary Polishers", ar: "أجهزة التلميع الدائري (الروتاري)" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 28", ar: "٢٨ ر.ق" },
    priceQar: 28,
    audience: "both",
    rank: 4,
    updatedAt: "2026-10-09",
  },
  {
    slug: "grunes-auto-pad-step3-rotary-6in",
    brand: "GrunesAuto",
    category: "polish",
    use: "pad",
    name: {
      en: "GrünesAuto 3rd Step Rotary Polishing Pad (6 Inch)",
      ar: "GrünesAuto — وسادة تلميع الخطوة الثالثة لأجهزة الروتاري (٦ إنش)",
    },
    shortDesc: {
      en: "Professional 6-inch 3rd-step rotary polishing pad for the final finishing pass. Made in Germany.",
      ar: "وسادة تلميع احترافية ٦ إنش للخطوة الثالثة لأجهزة الروتاري، لمرحلة التشطيب النهائية. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The GrünesAuto 3rd Step Rotary Polishing Pad (6 Inch) is a professional German-made foam pad for direct-drive rotary polishers, intended for the final finishing step of a paint-correction process. Pair it with the 1st and 2nd step rotary pads for a complete cut, polish and finish sequence.",
      ar: "وسادة الخطوة الثالثة GrünesAuto 3rd Step Rotary Polishing Pad (٦ إنش) وسادة فوم ألمانية احترافية لأجهزة التلميع الدائري المباشر، مخصصة لمرحلة التشطيب النهائية في تصحيح الطلاء. استخدمها مع وسادتي الخطوة الأولى والثانية لتسلسل كامل من القص والتلميع والتشطيب.",
    },
    images: ["/products/misc/grunes-auto-pad-step3-rotary-6in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 28", ar: "٢٨ ر.ق" } },
      { label: { en: "Step / Grade", ar: "المرحلة / الدرجة" }, value: { en: "Step 3 — Finishing & Rotary Polishing", ar: "الخطوة ٣ — تشطيب وتلميع روتاري" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "6 Inch (150 mm)", ar: "٦ إنش (١٥٠ مم)" } },
      { label: { en: "Machine Type", ar: "نوع الجهاز" }, value: { en: "Direct-Drive Rotary Polishers", ar: "أجهزة التلميع الدائري (الروتاري)" } },
      { label: { en: "Origin", ar: "بلد المنشأ" }, value: { en: "Made in Germany (GrünesAuto)", ar: "صُنع في ألمانيا (GrünesAuto)" } },
    ],
    price: { en: "QAR 28", ar: "٢٨ ر.ق" },
    priceQar: 28,
    audience: "both",
    rank: 5,
    updatedAt: "2026-10-09",
  },
  {
    slug: "autotriz-wool-pad-8in",
    brand: "Autotriz",
    category: "polish",
    use: "pad",
    name: {
      en: "Autotriz 8 Inch Single-Sided Wool Pad",
      ar: "Autotriz — وسادة صوف أحادية الوجه (٨ إنش)",
    },
    shortDesc: {
      en: "Premium-quality 8-inch single-sided wool polishing pad. Made in Germany.",
      ar: "وسادة تلميع صوف أحادية الوجه ٨ إنش بجودة فاخرة. صُنعت في ألمانيا.",
    },
    longDesc: {
      en: "The Autotriz 8 Inch Single-Sided Wool Pad is a premium-quality wool polishing pad made in Germany, built for professional paint-correction and polishing work.",
      ar: "وسادة الصوف Autotriz أحادية الوجه (٨ إنش) وسادة تلميع من الصوف بجودة فاخرة، صُنعت في ألمانيا لأعمال تصحيح الطلاء والتلميع الاحترافية.",
    },
    images: ["/products/autotriz/autotriz-wool-pad-8in.webp"],
    specs: [
      { label: { en: "Price", ar: "السعر" }, value: { en: "QAR 40", ar: "٤٠ ر.ق" } },
      { label: { en: "Type", ar: "النوع" }, value: { en: "Single-sided wool pad", ar: "وسادة صوف أحادية الوجه" } },
      { label: { en: "Size", ar: "المقاس" }, value: { en: "8 Inch", ar: "٨ إنش" } },
      { label: { en: "Quality", ar: "الجودة" }, value: { en: "Premium", ar: "فاخرة" } },
      { label: { en: "Origin", ar: "المنشأ" }, value: { en: "Made in Germany", ar: "صُنع في ألمانيا" } },
    ],
    price: { en: "QAR 40", ar: "٤٠ ر.ق" },
    priceQar: 40,
    audience: "both",
    updatedAt: "2026-10-09",
  },
];

export const FEATURED_PRODUCTS = PRODUCTS.filter((p) => p.featured);

export const BRANDS: BrandKey[] = [
  "VTEK",
  "Vertek",
  "Autotriz",
  "Briller",
  "Grizzly",
  "InstaFinish",
  "Getsun",
  "ABK",
  "SmartCar",
  "GrunesAuto",
  "Other",
];

export const CATEGORIES: CategoryKey[] = [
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
];

/** Pack-size bands for the catalogue filter; see isTradePack(). */
export const PACKS: PackKey[] = ["retail", "trade"];

/**
 * Uses per category, in display order (also the Recommended-sort order).
 * Categories listed with none (ceramic, fragrance) have no Use filter.
 */
export const CATEGORY_USES: Record<CategoryKey, readonly UseKey[]> = {
  film: ["ppf-film", "window-tint", "install-care"],
  shampoo: ["wash-wax", "foam-wash"],
  polish: ["compound", "pad"],
  ceramic: [],
  dressing: ["spray-wax", "trim-dressing", "restorer"],
  tyre: ["wheel-cleaner", "tyre-shine", "applicator"],
  interior: ["interior-clean", "glass-care", "interior-protect"],
  cleaners: ["all-purpose", "degrease", "adhesive-remover"],
  tools: ["towel", "sponge", "sprayer"],
  fragrance: [],
};

/**
 * Old `?category=` values still live in ads, bookmarks and shared links. The
 * catalogue resolves them to the new category (+ use) and rewrites the address
 * bar; there is no HTTP redirect. Keys that are also a current category
 * (shampoo, polish, tyre, dressing, interior, fragrance, ceramic) are shadowed:
 * ProductGrid lets the current key win, so `?category=polish` means the whole
 * Polishing category and `polish` -> `compound` below is not applied.
 */
export const LEGACY_CATEGORY_ALIASES: Readonly<
  Record<string, { category: CategoryKey; use?: UseKey }>
> = {
  ppf: { category: "film", use: "ppf-film" },
  tint: { category: "film", use: "window-tint" },
  shampoo: { category: "shampoo" },
  polish: { category: "polish", use: "compound" },
  tyre: { category: "tyre" },
  glass: { category: "interior", use: "glass-care" },
  dressing: { category: "dressing" },
  wax: { category: "dressing", use: "spray-wax" },
  interior: { category: "interior" },
  degreaser: { category: "cleaners", use: "degrease" },
  "heavy-duty": { category: "cleaners", use: "adhesive-remover" },
  fragrance: { category: "fragrance" },
  accessories: { category: "polish", use: "pad" },
  ceramic: { category: "ceramic" },
};

/**
 * Extra bilingual search tokens, keyed by category key, use key or brand key
 * (the three namespaces never overlap). The catalogue search adds the tokens of
 * each product's brand, category and use to its searchable text, so shoppers
 * who type "wax", "كفرات" or "foam cannon" find the right shelf. 'فوطة' and
 * 'جنوط' are not evidenced in the repo's keyword research: native review.
 */
export const SEARCH_ALIASES: Readonly<Record<string, readonly string[]>> = {
  VTEK: ["فيتك"],
  Autotriz: ["اوتوتريز"],
  ceramic: ["coating", "كوتينج", "كوتنج", "nano"],
  tyre: ["tire", "wheel", "كفرات", "تواير", "جنوط"],
  fragrance: ["perfume", "air freshener", "scent", "معطر", "عطر"],
  "ppf-film": ["ppf"],
  "window-tint": ["heat rejection", "عازل حراري"],
  "wash-wax": ["wax", "واكس", "شمع"],
  "spray-wax": ["wax", "واكس", "شمع"],
  compound: ["compound", "كومباوند"],
  pad: ["pad", "pads"],
  "adhesive-remover": ["sticker remover", "glue remover", "adhesive", "ملصق", "غراء"],
  towel: ["towel", "cloth", "فوطة", "منشفة"],
  sprayer: ["foam cannon", "foam gun", "bottle", "مدفع رغوة"],
};

export function getProductBySlug(products: readonly Product[], slug: string): Product | undefined {
  return products.find(
    (p) => p.slug === slug || p.variants?.some((v) => v.slug === slug),
  );
}

/** The two films we recommend lead to each other first, and every other film leads to them. */
const RECOMMENDED_PAIR = ["vorqn-armor-ppf", "vorqn-armor-x-ppf"];

export function getRelatedProducts(
  products: readonly Product[],
  product: Product,
  audience: AudienceScope,
  limit = 4,
): Product[] {
  // Same category and use first, then same category, then same brand; never
  // recommend a product the current audience can't browse — clicking the
  // related card would 404 once the product detail page filters its own static
  // params by audience. Inside a tier the list starts after this product and
  // wraps round, so later products get links too; what can't be bought today
  // comes last.
  const tier = (p: Product) =>
    p.category === product.category
      ? p.use === product.use
        ? 0
        : 1
      : p.brand === product.brand
        ? 2
        : 3;
  const recommended = (p: Product) =>
    Number(RECOMMENDED_PAIR.includes(p.slug) && product.category === "film" && tier(p) === 0);
  const waiting = (p: Product) => Number(Boolean(p.comingSoon || p.specialOrder || p.stock === "out"));
  const own = products.findIndex((p) => p.slug === product.slug);
  const place = new Map(products.map((p, i) => [p.slug, (i - own + products.length) % products.length]));
  return products.filter(
    (p) =>
      p.slug !== product.slug &&
      (p.audience === "both" || p.audience === audience) &&
      tier(p) < 3,
  )
    .sort((a, b) =>
      recommended(b) - recommended(a) || tier(a) - tier(b) || waiting(a) - waiting(b) || place.get(a.slug)! - place.get(b.slug)!)
    .slice(0, limit);
}


// ───── Storefront helpers ─────────────────────────────────────────────────

/** Representative photo per category — drives the "Shop by category" shelf. */
export const CATEGORY_THUMBS: Record<CategoryKey, string> = {
  film: "/products/vtek/vtek-weather-armor-lineup-v3.webp",
  shampoo: "/products/autotriz/autotriz-rich-foam-shampoo-20l.webp",
  polish: "/products/autotriz/autotriz-ultimate-polish-302.webp",
  ceramic: "/products/autotriz/autotriz-ion-plus-ceramic-coating.webp",
  dressing: "/products/briller/briller-quick-dressing.webp",
  tyre: "/products/getsun/getsun-tire-shine.webp",
  interior: "/products/autotriz/autotriz-leather-and-vinyl.webp",
  cleaners: "/products/getsun/getsun-foam-out-engine-degreaser.webp",
  tools: "/products/misc/edgeless-microfiber-towel.webp",
  fragrance: "/products/abk/abk-fragrance-pair.webp",
};

/** Representative photo per brand — drives the "Brands we carry" shelf. */
export const BRAND_IMAGES: Record<BrandKey, string> = {
  VTEK: "/products/vtek/vtek-weather-armor-lineup-v3.webp",
  Vertek: "/products/vtek/vtek-weather-armor-lineup-v3.webp",
  Autotriz: "/products/autotriz/autotriz-3d-matrix-ultra.webp",
  Briller: "/products/briller/briller-wash-and-wax.webp",
  Grizzly: "/products/grizzly/grizzly-glossy-ppf-premium-plus.webp",
  InstaFinish: "/products/instafinish/insta-finish-spray-wax.webp",
  Getsun: "/products/getsun/getsun-foam-out-engine-degreaser.webp",
  ABK: "/products/abk/abk-fragrance-pair.webp",
  SmartCar: "/products/misc/smart-car-tyre-foam.webp",
  GrunesAuto: "/products/misc/grunes-auto-pad-step2-da-6in.webp",
  VORQN: "/products/vorqn/vorqn-armor-x-box.webp",
  Other: "/products/misc/fast-masking-tape.webp",
};

/**
 * Brands still stocked, sellable and filterable, but no longer advertised on
 * marketing surfaces (home BrandStrip, trust badges, B2B taglines, wholesale
 * meta descriptions, knowsAbout schema). Owner decision 2026-08-30: stop
 * promoting these while the remaining stock sells through. Deliberately NOT
 * applied inside getBrandsFor() -- that also drives the catalogue filter
 * chips, which must keep working for anyone browsing to these products.
 */
export const UNPROMOTED_BRANDS: readonly BrandKey[] = [];

function visibleTo(audience: AudienceScope) {
  return (p: Pick<Product, "audience">) => p.audience === "both" || p.audience === audience;
}

/** Categories that actually contain products for this audience, in display order. */
export function getCategoriesFor(
  products: readonly Pick<Product, "audience" | "category">[],
  audience: AudienceScope,
): CategoryKey[] {
  return CATEGORIES.filter((c) =>
    products.some((p) => p.category === c && visibleTo(audience)(p)),
  );
}

/** Brands that actually have products for this audience, in display order. */
export function getBrandsFor(
  products: readonly Pick<Product, "audience" | "brand">[],
  audience: AudienceScope,
): BrandKey[] {
  return BRANDS.filter((b) =>
    products.some((p) => p.brand === b && visibleTo(audience)(p)),
  );
}

/** Trade & bulk band: price-on-request items and any pack of 4 L or more. Retail is the complement. */
export function isTradePack(p: Pick<Product, "priceQar" | "volumesMl">): boolean {
  return p.priceQar === undefined || p.volumesMl?.some((v) => v >= 4000) === true;
}

/**
 * Products visible to this audience, grouped by category (CATEGORIES order),
 * then use (CATEGORY_USES order), then `rank`, then catalogue order.
 */
export function getProductsFor<T extends Pick<Product, "audience" | "category" | "use" | "rank">>(
  products: readonly T[],
  audience: AudienceScope,
): T[] {
  const useIndex = (p: T) => (p.use ? CATEGORY_USES[p.category].indexOf(p.use) : 0);
  // Array.prototype.sort is stable, so catalogue order breaks the remaining ties.
  return products.filter(visibleTo(audience)).sort(
    (a, b) =>
      CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) ||
      useIndex(a) - useIndex(b) ||
      (a.rank ?? 0) - (b.rank ?? 0),
  );
}

/**
 * Products for the home-page shelf: featured first, then one product from
 * each brand not yet represented so the shelf reads as a tour of the range,
 * topped up in catalogue order. Audience-scoped so no tile links to a page
 * the product detail route refuses to generate.
 */
export function getStoreShelfProducts(
  products: readonly Product[],
  audience: AudienceScope,
  limit = 8,
): Product[] {
  const visible = products.filter(visibleTo(audience));
  // When curating for B2C, consumer retail products with explicit pricing (InstaFinish, ABK Rejuvenate)
  // lead the shelf ahead of commercial PPF/tint rolls to showcase the consumer retail range.
  const featured = visible.filter((p) => p.featured);
  const priced = featured.filter((p) => p.price !== undefined);
  const sortedPriced = [
    ...priced.filter((p) => p.brand === "ABK"),
    ...priced.filter((p) => p.brand !== "ABK"),
  ];
  const picked: Product[] =
    audience === "b2c"
      ? [
          ...sortedPriced,
          ...featured.filter((p) => p.price === undefined),
        ]
      : featured;
  const seenBrands = new Set(picked.map((p) => p.brand));
  // Unpromoted brands are kept out of the brand tour and the top-up so the
  // home shelf stops advertising them -- they remain fully browsable in the
  // catalogue. An explicit `featured` flag still wins, so curation can
  // always override the exclusion.
  const promotable = visible.filter(
    (p) => p.featured || !UNPROMOTED_BRANDS.includes(p.brand),
  );
  for (const p of promotable) {
    if (picked.length >= limit) break;
    if (picked.includes(p) || seenBrands.has(p.brand)) continue;
    picked.push(p);
    seenBrands.add(p.brand);
  }
  for (const p of promotable) {
    if (picked.length >= limit) break;
    if (!picked.includes(p)) picked.push(p);
  }
  return picked.slice(0, limit);
}
