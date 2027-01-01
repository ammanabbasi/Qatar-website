import type { CoverageKey, FilmKey } from "@/data/ppfInstall";
import { ONLINE_PAYMENTS_ON } from "@/lib/payments/switch";
import type { Shape } from "./selection";

type Text = {
  title: string; close: string; back: string; change: string;
  carTitle: string; carOr: string; carUnlistedNote: string;
  shapes: Record<Shape, string>;
  coverageTitle: string; coverage: Record<CoverageKey, { name: string; line: string }>;
  panelsTitle: string; selectAll: string; clear: string; added: string; removed: string; included: string;
  becomes: Record<"full-front" | "full-body", string>;
  filmTitle: string; recommended: string; finish: Record<FilmKey, string>; years: Record<number, string>; about: Record<FilmKey, string>; filmDetails: string; colours: string;
  factsTime: string; factsFilm: string; factsFitting: string; fittingMonths: string;
  time: Record<CoverageKey, string>;
  paint: string; paints: Record<string, string>;
  lift: string; lay: string; showCover: string; showFinish: string;
  views: Record<"front" | "side" | "rear" | "top", string>; turn: string;
  noteCar: (model: string) => string; showOn: string;
  noteMarked: string; noteFilm: Record<FilmKey, string>; notePartial: string;
  start3d: string; loading3d: string;
  covered: (part: string, coverage: string) => string; notCovered: (part: string, coverage: string) => string; choosePanels: string;
  from: string; ask: string; askHint: string; emptyHint: string; estimate: string; estimateHint: string; fixedHint: string;
  onlinePrice: (price: string) => string; rangeHint: string;
  book: string; request: string; chooseCar: string; whatsapp: string;
  detailsTitle: string; name: string; mobile: string; mobileHint: string; carField: string; carFieldHint: string;
  payTitle: string; payNow: string; payNowHint: string; payLater: string; payLaterHint: string; save: (price: string) => string;
  payLaterInstead: string; payNowInstead: string;
  payFixed: string; payEstimate: string; payAsk: string; email: string; emailOptional: string; consent: string; year: string; yearHint: string;
  more: string; date: string; dateHint: string; condition: string; conditions: string[]; notes: string; notesHint: string;
  submitPay: (price: string) => string; submitLater: string; submitAsk: string; sending: string; opening: string;
  terms: string[]; termsLink: string;
  problem: Record<"price_changed" | "offer_ended" | "invalid_fields", (price: string) => string>; viaWhatsApp: string;
  done: { saved: string; savedBody: string; failed: string; failedBody: string; noOnline: string; ref: string; covered: string; next: string; steps: string[]; again: string; send: string };
  priceLabel: string;
  errRequired: string; errMobile: string; errEmail: string; errConsent: string; errYear: string; errForm: string;
  repriced: (car: string) => string;
};

const en: Text = {
  title: "Your PPF quote", close: "Close", back: "Back", change: "Change",
  carTitle: "What do you drive?", carOr: "Or choose a type",
  carUnlistedNote: "We'll confirm the exact price for this car on WhatsApp.",
  shapes: { sedan: "Sedan", suv: "Mid SUV", "large-suv": "Large SUV", sports: "Sports car" },
  coverageTitle: "Choose what to protect",
  coverage: {
    "front-end": { name: "Partial Front", line: "Bumper, lights, mirrors and the first 40 cm of the bonnet" },
    "full-front": { name: "Full Front", line: "The whole bonnet, bumper, front fenders, headlights and mirrors." },
    "full-body": { name: "Full Body", line: "Every painted panel, front to back." },
    custom: { name: "Choose panels", line: "Pick your own" },
  },
  panelsTitle: "Tap a panel here or on the car", selectAll: "Select all", clear: "Clear",
  added: "{part} added", removed: "{part} removed", included: "No extra cost",
  becomes: {
    "full-front": "Your panels make up the Full Front package, so you get its fixed price.",
    "full-body": "Your panels make up the Full Body package, so you get its fixed price.",
  },
  filmTitle: "Choose the film", recommended: "Recommended",
  finish: { armor: "Clear gloss", "armor-x": "Clear gloss", pro: "Clear gloss", "pro-plus": "Clear gloss", matte: "Satin, non-reflective", prism: "Changes the colour" },
  years: { 8: "8-year warranty", 10: "10-year warranty", 12: "12-year warranty" },
  about: {
    armor: "VORQN's clear film for everyday driving. Your paint keeps its own gloss and colour, and light swirl marks fade with warmth.",
    "armor-x": "VORQN's highest grade of clear film, with two more years of film warranty than ARMOR.",
    pro: "A clear film that keeps your paint colour visible. The top layer is self-healing; a scratch right through it won't heal.",
    "pro-plus": "The same clear gloss look as PRO, with two more years of film warranty.",
    matte: "Gives gloss paint a satin look, or protects factory matte paint.",
    prism: "Changes your car's colour and protects the paint under it. We price it for your car on WhatsApp.",
  },
  filmDetails: "Film details", colours: "Example colours",
  factsTime: "Fitting time", factsFilm: "Film warranty", factsFitting: "ABK fitting guarantee", fittingMonths: "12 months",
  time: { "front-end": "5–7 hours", "full-front": "1 day", "full-body": "2–3 days", custom: "1–3 days" },
  paint: "Your paint colour",
  paints: { white: "White", silver: "Silver", grey: "Grey", black: "Black", blue: "Blue", red: "Red", sand: "Sand", green: "Green" },
  lift: "Lift the film off", lay: "Put the film back", showCover: "Show coverage", showFinish: "Show film look",
  views: { front: "Front", side: "Side", rear: "Rear", top: "Top" }, turn: "Turn the car",
  noteCar: (m) => `Drawing of a ${m}, not your exact car.`, showOn: "See it on",
  noteMarked: "Gold panels are covered by film.",
  noteFilm: {
    armor: "Clear film. The gold line is its edge.",
    "armor-x": "Clear film. The gold line is its edge.",
    pro: "Clear film. The gold line is its edge.",
    "pro-plus": "Clear film. The gold line is its edge.",
    matte: "Satin film. The gold line is its edge.",
    prism: "Example colour. Ask us which PRISM colours we have.",
  },
  notePartial: "On Partial Front the film ends about 40 cm up the bonnet, leaving a visible line.",
  start3d: "Turn it in 3D", loading3d: "Loading the 3D car",
  covered: (p, c) => `${p}: covered by ${c}`, notCovered: (p, c) => `${p}: not in ${c}`, choosePanels: "Choose panels",
  from: "From {price}", ask: "On request", askHint: "Priced for your car", emptyHint: "Tap the panels you want covered",
  estimate: "About {price}", estimateHint: "Estimate, confirmed before fitting", fixedHint: "Fitted, all in",
  onlinePrice: (p) => `${p} if you pay online`, rangeHint: "Depends on your car",
  book: "Book", request: "Get a price", chooseCar: "Choose your car", whatsapp: "Send this quote on WhatsApp",
  priceLabel: "Price",
  detailsTitle: "Book your fitting", name: "Full name", mobile: "Mobile number", mobileHint: "Qatar mobile. We confirm on WhatsApp.",
  carField: "Your car", carFieldHint: "e.g. Toyota Land Cruiser 2024",
  payTitle: "How would you like to pay?", payNow: "Online now", payNowHint: "Card, Apple Pay, Google Pay or NAPS debit, secured by SADAD.",
  payLater: "At handover", payLaterHint: "Bank transfer, Fawran or cash when the job is done.", save: (p) => `You save ${p}`,
  payLaterInstead: "Pay at handover instead", payNowInstead: "Pay online instead",
  payFixed: "You pay at handover by bank transfer, Fawran or cash. Nothing to pay now.",
  payEstimate: "We confirm the exact price once we see the car. You pay at handover.",
  payAsk: "We price it for your car and send it on WhatsApp. Nothing to pay now.",
  email: "Email for your receipt", emailOptional: "Email (optional)", year: "Year of your car", yearHint: "e.g. 2024",
  consent: "I agree that ABK may share my name, number, car details and appointment with the partner centre that fits the film.",
  more: "Add a date, paint condition or note", date: "Preferred date", dateHint: "Subject to confirmation. Fridays closed.",
  condition: "Existing film or paintwork",
  conditions: ["Factory paint, no film", "Old PPF to remove", "Vinyl wrap to remove", "Recently repainted", "Not sure"],
  notes: "Anything we should know?", notesHint: "e.g. stone chips on the bonnet",
  submitPay: (p) => `Book and pay ${p}`, submitLater: "Book, pay at handover",
  submitAsk: "Send my request", sending: "Saving your request…", opening: "Opening secure payment…",
  terms: ["We confirm your slot on WhatsApp during business hours.","Free cancellation up to 48 hours before."], termsLink: "Booking and warranty terms",
  problem: {
    price_changed: (p) => `Our price has changed. New price: ${p}. Book again to confirm it.`,
    offer_ended: (p) => `The launch offer has ended. New price: ${p}. Book again to confirm it.`,
    invalid_fields: () => "Please check the highlighted fields.",
  }, viaWhatsApp: "Or send this booking on WhatsApp",
  done: {
    saved: "Request received.", savedBody: ONLINE_PAYMENTS_ON
      ? "We've saved your booking. Send it on WhatsApp now and we'll confirm your slot. If you chose to pay at handover, nothing is due until the job is done."
      : "We've saved your booking. Send it on WhatsApp now and we'll confirm your slot. Nothing is due until the job is done.",
    failed: "One more step.", failedBody: "Send your request on WhatsApp to finish booking — it already contains everything we need.",
    noOnline: "Online payment wasn't available, so we saved your booking as pay at handover.", ref: "Booking reference", covered: "Covered", next: "What happens next",
    steps: [
      "We check film stock and the partner centre's calendar, then confirm your slot and final price on WhatsApp.",
      ONLINE_PAYMENTS_ON
        ? "If you paid online, your booking is already paid. Otherwise you pay at handover by bank transfer, Fawran or cash. Full refund if you cancel up to 48 hours before."
        : "You pay at handover by bank transfer, Fawran or cash. Cancelling is free up to 48 hours before.",
      "Drop the car at the confirmed location; we inspect it at handover and register your film warranty.",
    ],
    again: "Start a new quote", send: "Send on WhatsApp",
  },
  errRequired: "Please fill this in.", errMobile: "Enter a Qatar mobile number, e.g. 3083 8355.", errEmail: "Enter a valid email address.",
  errConsent: "Please tick to continue.", errYear: "Enter a year like 2024, or leave it empty.", errForm: "Please check the highlighted fields.",
  repriced: (c) => `Price updated for ${c}.`,
};

const ar: Text = {
  title: "عرض سعر PPF", close: "إغلاق", back: "رجوع", change: "تغيير",
  carTitle: "ما سيارتك؟", carOr: "أو اختر الفئة",
  carUnlistedNote: "سنؤكد لك السعر النهائي لهذه السيارة عبر واتساب.",
  shapes: { sedan: "سيدان", suv: "SUV متوسطة", "large-suv": "SUV كبيرة", sports: "سيارة رياضية" },
  coverageTitle: "اختر ما تريد حمايته",
  coverage: {
    "front-end": { name: "الواجهة الجزئية", line: "الصدام والمصابيح والمرايا وأول ٤٠ سم من الكبوت" },
    "full-front": { name: "الواجهة الكاملة", line: "الكبوت بالكامل والصدام والرفارف الأمامية والمصابيح والمرايا." },
    "full-body": { name: "الهيكل بالكامل", line: "جميع الألواح المطلية من الأمام إلى الخلف." },
    custom: { name: "اختر القطع", line: "حسب اختيارك" },
  },
  panelsTitle: "اضغط على القطعة هنا أو على السيارة", selectAll: "تحديد الكل", clear: "مسح",
  added: "تمت إضافة {part}", removed: "تمت إزالة {part}", included: "بدون تكلفة إضافية",
  becomes: {
    "full-front": "القطع التي اخترتها هي باقة الواجهة الكاملة، لذلك تحصل على سعرها الثابت.",
    "full-body": "القطع التي اخترتها هي باقة الهيكل بالكامل، لذلك تحصل على سعرها الثابت.",
  },
  filmTitle: "اختر الفيلم", recommended: "موصى به",
  finish: { armor: "شفاف لامع", "armor-x": "شفاف لامع", pro: "شفاف لامع", "pro-plus": "شفاف لامع", matte: "ساتان غير لامع", prism: "يغيّر اللون" },
  years: { 8: "ضمان ٨ سنوات", 10: "ضمان ١٠ سنوات", 12: "ضمان ١٢ سنة" },
  about: {
    armor: "فيلم VORQN الشفاف للقيادة اليومية. يحتفظ طلاؤك بلمعانه ولونه الأصليين، وتتلاشى الخدوش السطحية الخفيفة مع الدفء.",
    "armor-x": "أعلى درجة في أفلام VORQN الشفافة، مع سنتين إضافيتين من ضمان الفيلم مقارنة بفيلم ARMOR.",
    pro: "فيلم شفاف يُبقي لون الطلاء ظاهراً، وطبقته العلوية ذاتية الإصلاح. الخدش الذي يخترقها لا يلتئم.",
    "pro-plus": "نفس مظهر PRO الشفاف اللامع، مع سنتين إضافيتين من ضمان الفيلم.",
    matte: "يمنح الطلاء اللامع مظهر الساتان، أو يحمي الطلاء المطفي الأصلي.",
    prism: "يغيّر لون سيارتك ويحمي الطلاء تحته. نسعّره لسيارتك عبر واتساب.",
  },
  filmDetails: "تفاصيل الفيلم", colours: "ألوان للتوضيح",
  factsTime: "مدة التركيب", factsFilm: "ضمان الفيلم", factsFitting: "ضمان ABK على التركيب", fittingMonths: "١٢ شهراً",
  time: { "front-end": "٥–٧ ساعات", "full-front": "يوم واحد", "full-body": "٢–٣ أيام", custom: "١–٣ أيام" },
  paint: "لون سيارتك",
  paints: { white: "أبيض", silver: "فضي", grey: "رمادي", black: "أسود", blue: "أزرق", red: "أحمر", sand: "رملي", green: "أخضر" },
  lift: "ارفع الفيلم عن السيارة", lay: "أعد الفيلم", showCover: "اعرض التغطية", showFinish: "اعرض شكل الفيلم",
  views: { front: "الأمام", side: "الجانب", rear: "الخلف", top: "الأعلى" }, turn: "أدر السيارة",
  noteCar: (m) => `رسم توضيحي: ${m}، وليس سيارتك نفسها.`, showOn: "شاهده على",
  noteMarked: "القطع الذهبية يغطيها الفيلم.",
  noteFilm: {
    armor: "فيلم شفاف، والخط الذهبي حافته.",
    "armor-x": "فيلم شفاف، والخط الذهبي حافته.",
    pro: "فيلم شفاف، والخط الذهبي حافته.",
    "pro-plus": "فيلم شفاف، والخط الذهبي حافته.",
    matte: "فيلم ساتان، والخط الذهبي حافته.",
    prism: "لون للتوضيح. اسألنا عن ألوان PRISM المتوفرة.",
  },
  notePartial: "في الواجهة الجزئية ينتهي الفيلم بعد ٤٠ سم تقريباً من الكبوت، وتبقى حافته ظاهرة.",
  start3d: "شاهدها ثلاثية الأبعاد", loading3d: "جارٍ تحميل السيارة ثلاثية الأبعاد",
  covered: (p, c) => `${p}: ضمن ${c}`, notCovered: (p, c) => `${p}: ليست ضمن ${c}`, choosePanels: "اختر القطع",
  from: "من {price}", ask: "حسب الطلب", askHint: "نسعّره لسيارتك", emptyHint: "اضغط على القطع التي تريد حمايتها",
  estimate: "نحو {price}", estimateHint: "سعر تقديري يُؤكَّد قبل التركيب", fixedHint: "شامل التركيب",
  onlinePrice: (p) => `${p} عند الدفع الآن`, rangeHint: "حسب سيارتك",
  book: "احجز", request: "اطلب السعر", chooseCar: "اختر سيارتك", whatsapp: "أرسل هذا العرض عبر واتساب",
  priceLabel: "السعر",
  detailsTitle: "احجز موعد التركيب", name: "الاسم الكامل", mobile: "رقم الجوال", mobileHint: "رقم جوال قطري. نؤكد معك عبر واتساب.",
  carField: "سيارتك", carFieldHint: "مثل: تويوتا لاند كروزر 2024",
  payTitle: "كيف تود الدفع؟", payNow: "الآن عبر الإنترنت", payNowHint: "بالبطاقة أو Apple Pay أو Google Pay أو بطاقة الخصم نابس، بحماية SADAD.",
  payLater: "عند التسليم", payLaterHint: "تحويل بنكي أو فوران أو نقداً عند انتهاء العمل.", save: (p) => `توفّر ${p}`,
  payLaterInstead: "أفضّل الدفع عند التسليم", payNowInstead: "أفضّل الدفع عبر الإنترنت",
  payFixed: "تدفع عند التسليم بتحويل بنكي أو فوران أو نقداً. لا تدفع شيئاً الآن.",
  payEstimate: "نؤكد السعر النهائي بعد معاينة السيارة، وتدفع عند التسليم.",
  payAsk: "نحدد السعر لسيارتك ونرسله عبر واتساب. لا تدفع شيئاً الآن.",
  email: "البريد الإلكتروني للإيصال", emailOptional: "البريد الإلكتروني (اختياري)", year: "سنة الصنع", yearHint: "مثل 2024",
  consent: "أوافق على أن تشارك ABK اسمي ورقمي وبيانات سيارتي وموعدي مع المركز الشريك الذي سيركّب الفيلم.",
  more: "إضافة موعد أو حالة الطلاء أو ملاحظة", date: "الموعد المفضل", dateHint: "بحسب التوفر. الجمعة عطلة.",
  condition: "الفيلم أو الطلاء الحالي",
  conditions: ["طلاء المصنع بدون فيلم", "فيلم حماية قديم يجب إزالته", "تغليف فينيل يجب إزالته", "أُعيد طلاؤها مؤخراً", "غير متأكد"],
  notes: "هل هناك ما يجب أن نعرفه؟", notesHint: "مثل: خدوش حصى على الكبوت",
  submitPay: (p) => `احجز وادفع ${p}`, submitLater: "احجز وادفع عند التسليم",
  submitAsk: "أرسل طلبي", sending: "جارٍ حفظ طلبك…", opening: "جارٍ فتح صفحة الدفع الآمن…",
  terms: ["نؤكد موعدك عبر واتساب خلال ساعات العمل.","إلغاء مجاني حتى ٤٨ ساعة قبل الموعد."], termsLink: "شروط الحجز والضمان",
  problem: {
    price_changed: (p) => `تغيّر السعر. السعر الجديد: ${p}. اضغط زر الحجز مرة أخرى للتأكيد.`,
    offer_ended: (p) => `انتهى عرض الإطلاق. السعر الجديد: ${p}. اضغط زر الحجز مرة أخرى للتأكيد.`,
    invalid_fields: () => "يرجى مراجعة الحقول المحددة.",
  }, viaWhatsApp: "أو أرسل هذا الحجز عبر واتساب",
  done: {
    saved: "تم استلام طلبك.", savedBody: ONLINE_PAYMENTS_ON
      ? "حفظنا طلب الحجز. أرسله الآن عبر واتساب وسنؤكد لك الموعد. وإذا اخترت الدفع عند التسليم فلا يُستحق أي مبلغ قبل انتهاء العمل."
      : "حفظنا طلب الحجز. أرسله الآن عبر واتساب وسنؤكد لك الموعد. ولا يُستحق أي مبلغ قبل انتهاء العمل.",
    failed: "خطوة أخيرة.", failedBody: "أرسل طلبك عبر واتساب لإتمام الحجز — فهو يتضمن كل ما نحتاجه.",
    noOnline: "لم يكن الدفع الإلكتروني متاحاً، لذا حفظنا حجزك على أن تدفع عند التسليم.", ref: "رقم الحجز", covered: "التغطية", next: "ماذا بعد؟",
    steps: [
      "نتحقق من توفر الفيلم وجدول المركز الشريك، ثم نؤكد موعدك والسعر النهائي عبر واتساب.",
      ONLINE_PAYMENTS_ON
        ? "إذا دفعت عبر الإنترنت فحجزك مدفوع بالفعل، وإلا فتدفع عند التسليم بتحويل بنكي أو فوران أو نقداً. استرداد كامل عند الإلغاء قبل 48 ساعة من الموعد."
        : "تدفع عند التسليم بتحويل بنكي أو فوران أو نقداً. والإلغاء مجاني حتى 48 ساعة قبل الموعد.",
      "تسلّم السيارة في الموقع المؤكد، ونفحصها عند التسليم ونسجّل ضمان الفيلم الخاص بك.",
    ],
    again: "ابدأ عرض سعر جديد", send: "أرسل عبر واتساب",
  },
  errRequired: "يرجى تعبئة هذا الحقل.", errMobile: "أدخل رقم جوال قطرياً، مثل 3083 8355.", errEmail: "أدخل بريداً إلكترونياً صحيحاً.",
  errConsent: "يرجى الموافقة للمتابعة.", errYear: "أدخل السنة مثل 2024، أو اترك الحقل فارغاً.", errForm: "يرجى مراجعة الحقول المحددة.",
  repriced: (c) => `تم تحديث السعر لسيارة ${c}.`,
};

export const COPY = { en, ar };
export type StudioCopy = Text;
