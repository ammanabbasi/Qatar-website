/**
 * Builds WhatsApp deep-link URLs with audience + locale-specific pre-filled messages.
 * Phone number is the user-supplied ABK WhatsApp line: +974 30838355
 */

import {
  DELIVERY,
  formatNumber,
  formatPercent,
  formatQar,
  quoteDelivery,
  quoteDiscount,
  type Fulfilment,
} from "./pricing";

export const WHATSAPP_PHONE = "97430838355"; // no + or spaces per wa.me spec
export const CONTACT_EMAIL = "sales@abktradingservice.com";

export type Audience = "b2c" | "b2b";
export type WALocale = "en" | "ar";

export type WAContext = {
  audience: Audience;
  locale: WALocale;
  productName?: string;
  productPrice?: string;
  productUrl?: string;
  quantity?: number;
  notes?: string;
};

/** One line of the wholesale quote tray. */
export type QuoteTrayItem = {
  name: string;
  quantity: number;
  url: string;
};

export type QuoteTrayContext = {
  items: QuoteTrayItem[];
  locale: WALocale;
  companyName?: string;
  /** Full business address — required by the tray before it sends. */
  address?: string;
  notes?: string;
};

/** One line of the retail cart order. `unitPriceQar` is absent for price-on-request products. */
export type CartMessageLine = {
  name: string;
  qty: number;
  unitPriceQar?: number;
  /** Multi-size product priced "From QAR …" — staff confirm the size. */
  priceIsFrom?: boolean;
  /** Gone out of stock: listed in words, left out of every total. */
  outOfStock?: boolean;
};

export type CartMessageContext = {
  locale: WALocale;
  orderRef: string;
  lines: CartMessageLine[];
  fulfilment: Fulfilment;
  /** Localized area name (or the shopper's own text for "Other"). Delivery only. */
  areaLabel?: string;
  notes?: string;
  /**
   * Why the order comes by WhatsApp: the shopper chose it ("order", the
   * default); paying online could not start ("payFailed"), so the order comes
   * here instead; or an online payment's result is unknown ("payCheck"), so
   * staff check SADAD before taking it.
   */
  purpose?: "order" | "payFailed" | "payCheck";
  /** Details the shopper typed for paying online: the message carries them, so nothing is asked twice. */
  contact?: { name?: string; mobile?: string; address?: string };
};

export type DealerApplicationContext = {
  locale: WALocale;
  companyName: string;
  contactName: string;
  phone: string;
  businessType: string;
  location: string;
  /** Full business address (required by the form). */
  address?: string;
  estimatedVolume: string;
  priorityBrands: string[];
  notes?: string;
};

function encode(text: string) {
  return encodeURIComponent(text.trim());
}

export function buildWhatsAppMessage({
  audience,
  locale,
  productName,
  productPrice,
  productUrl,
  quantity,
  notes,
}: WAContext): string {
  const hasProduct = Boolean(productName);
  const priceTag = productPrice ? ` (${productPrice})` : "";
  const qtyStr = quantity && quantity > 1 ? ` [الكمية: ${quantity}]` : "";
  const qtyStrEn = quantity && quantity > 1 ? ` [Qty: ${quantity}]` : "";

  if (audience === "b2c") {
    if (locale === "ar") {
      if (!hasProduct) {
        return `السلام عليكم، أود الاستفسار عن منتجات العناية بالسيارات المتوفرة لدى ABK Trading & Service. شكراً.`;
      }
      return `السلام عليكم ABK،\nأود طلب المنتج التالي:\n• ${productName}${qtyStr}${priceTag}${
        productUrl ? `\nالرابط: ${productUrl}` : ""
      }${notes ? `\nملاحظات: ${notes}` : ""}\nأرجو تأكيد التوفر في متجر مسيمير وموعد الاستلام/التوصيل. شكراً لك!`;
    }

    if (!hasProduct) {
      return `Hi ABK, I'd like to inquire about your car care products.`;
    }
    return `Hi ABK,\nI would like to order the following product:\n• ${productName}${qtyStrEn}${priceTag}${
      productUrl ? `\nLink: ${productUrl}` : ""
    }${notes ? `\nNotes: ${notes}` : ""}\nPlease confirm availability at your Mesaimeer store and delivery options. Thank you!`;
  }

  // B2B Wholesale
  if (locale === "ar") {
    if (!hasProduct) {
      return `السلام عليكم ABK،\nنحن شركة/مركز عناية مهتمون بطلب تسعير جملة وتوريد تجاري من ABK Trading & Service.\nاسم الشركة: ____\nالنشاط: ____\nالكمية الشهرية المتوقعة: ____\nيرجى تزويدنا بقائمة أسعار الجملة المعتمدة. شكراً.`;
    }
    return `السلام عليكم ABK،\nنود طلب عرض أسعار جملة للمنتج التالي:\n• ${productName}${qtyStr}${
      productUrl ? `\nالرابط: ${productUrl}` : ""
    }\nاسم الشركة / المركز: ____\nالكمية المطلوبة (رولات/كراتين): ____${notes ? `\nملاحظات: ${notes}` : ""}\nيرجى تزويدنا بالأسعار التجارية وشروط التوريد. شكراً.`;
  }

  if (!hasProduct) {
    return `Hi ABK,\nWe are reaching out to discuss wholesale trade supply and dealer pricing.\nCompany Name: ____\nBusiness Type: ____\nEstimated Monthly Volume: ____\nPlease share your wholesale trade catalogue. Thank you.`;
  }
  return `Hi ABK,\nWe would like to request a wholesale trade quote for:\n• ${productName}${qtyStrEn}${
    productUrl ? `\nLink: ${productUrl}` : ""
  }\nCompany / Workshop: ____\nQuantity Required (Rolls / Cartons): ____${notes ? `\nNotes: ${notes}` : ""}\nPlease share commercial trade pricing and delivery terms. Thank you.`;
}

export function buildWhatsAppUrl(ctx: WAContext): string {
  const text = buildWhatsAppMessage(ctx);
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(text)}`;
}

/**
 * Retail cart order. Deliberately link-free: product URLs made up most of the
 * old tray message (a 12-item Arabic cart was a 5,791-char wa.me link, since
 * each Arabic letter percent-encodes to 6 characters) and staff know the
 * products by name. Totals count priced lines only and say so.
 */
export function buildCartWhatsAppMessage({
  locale,
  orderRef,
  lines,
  fulfilment,
  areaLabel,
  notes,
  purpose = "order",
  contact,
}: CartMessageContext): string {
  const ar = locale === "ar";
  let pricedSubtotal = 0;
  let pricedLines = 0;
  let fromPricedLines = 0;
  let unpricedLines = 0;
  for (const l of lines) {
    if (l.outOfStock) continue;
    if (l.unitPriceQar !== undefined) {
      pricedSubtotal += l.unitPriceQar * l.qty;
      pricedLines += 1;
      if (l.priceIsFrom) fromPricedLines += 1;
    } else {
      unpricedLines += 1;
    }
  }
  const quote = quoteDelivery(
    { pricedSubtotal, pricedLines, fromPricedLines, unpricedLines, units: 0 },
    fulfilment,
  );
  const discount = quoteDiscount({ pricedSubtotal });
  const qar = (n: number) => formatQar(n, locale);
  const num = (n: number) => formatNumber(n, locale);
  const threshold = qar(DELIVERY.freeThresholdQar);

  // Arabic lines that open with a digit or a Latin brand name would otherwise
  // be laid out left-to-right by WhatsApp; a leading RLM keeps them RTL.
  const rlm = ar ? "‏" : "";
  const items = lines.map((l, i) => {
    const price = l.outOfStock
      ? ar
        ? "غير متوفر حالياً، أرجو إبلاغي عند توفره"
        : "out of stock, please tell me when it's back"
      : l.unitPriceQar !== undefined
        ? `${l.priceIsFrom ? (ar ? "من " : "from ") : ""}${qar(l.unitPriceQar * l.qty)}`
        : ar
          ? "السعر عند الطلب"
          : "price on request";
    return `${rlm}${num(i + 1)}. ${l.name} × ${num(l.qty)} — ${price}`;
  });

  const summary: string[] = [];
  if (pricedLines > 0) {
    summary.push(
      ar
        ? `${pricedLines < lines.length ? `المجموع الفرعي للمنتجات المسعّرة (${num(pricedLines)})` : "المجموع الفرعي"}: ${qar(pricedSubtotal)}`
        : `Subtotal${pricedLines < lines.length ? ` (${pricedLines} priced item${pricedLines === 1 ? "" : "s"})` : ""}: ${qar(pricedSubtotal)}`,
    );
  }
  if (discount) {
    const pct = formatPercent(discount.percent, locale);
    const min = qar(discount.minSubtotalQar);
    summary.push(
      ar
        ? `خصم ${pct} (للطلبات بقيمة ${min} فأكثر): −${qar(discount.amountQar)}`
        : `Discount ${pct} (orders of ${min} or more): −${qar(discount.amountQar)}`,
    );
  }
  if (unpricedLines > 0) {
    summary.push(
      ar
        ? `منتجات بانتظار التسعير من فريقكم: ${num(unpricedLines)}`
        : `${unpricedLines} item${unpricedLines === 1 ? "" : "s"} to be priced by your team`,
    );
  }

  const area = areaLabel?.trim() || "—";
  // With every line out of stock there is nothing to deliver or charge for yet.
  const nothingAvailable = lines.length > 0 && pricedLines + unpricedLines === 0;
  switch (nothingAvailable ? null : quote.kind) {
    case "pickup":
      summary.push(ar ? "الاستلام: من معرض مسيمير" : "Pickup: Mesaimeer showroom");
      break;
    case "free":
      summary.push(
        ar
          ? `التوصيل إلى: ${area} — مجاني (طلب بقيمة ${threshold} فأكثر)`
          : `Delivery to: ${area} — free (order of ${threshold} or more)`,
      );
      break;
    case "fee":
      if (quote.kind !== "fee") break;
      summary.push(
        ar
          ? `التوصيل إلى: ${area} — ${qar(quote.feeQar)} (مجاني للطلبات بقيمة ${threshold} فأكثر)`
          : `Delivery to: ${area} — ${qar(quote.feeQar)} (free on orders of ${threshold} or more)`,
      );
      break;
    case "provisional":
      if (quote.kind !== "provisional") break;
      summary.push(
        ar
          ? `التوصيل إلى: ${area} — ${qar(quote.feeQar)}، أو مجاني إذا بلغ الطلب ${threshold} بعد التسعير`
          : `Delivery to: ${area} — ${qar(quote.feeQar)}, or free if the order reaches ${threshold} once priced`,
      );
      break;
  }

  // A firm total only exists when nothing is waiting to be priced or sized.
  if (unpricedLines === 0 && fromPricedLines === 0 && pricedLines > 0) {
    const fee = quote.kind === "fee" ? quote.feeQar : 0;
    const total = pricedSubtotal - (discount?.amountQar ?? 0) + fee;
    summary.push(
      ar
        ? `الإجمالي: ${qar(total)}${fee > 0 ? " شامل التوصيل" : ""}`
        : `Total: ${qar(total)}${fee > 0 ? " incl. delivery" : ""}`,
    );
  }

  const trimmedNotes = notes?.trim();
  if (trimmedNotes) summary.push(ar ? `ملاحظات: ${trimmedNotes}` : `Notes: ${trimmedNotes}`);

  // What the shopper typed for paying online, so staff needn't ask again.
  const name = contact?.name?.trim();
  const mobile = contact?.mobile?.trim();
  const address = fulfilment === "delivery" ? contact?.address?.trim() : undefined;
  if (name) summary.push(ar ? `الاسم: ${name}` : `Name: ${name}`);
  if (mobile) summary.push(ar ? `${rlm}الجوال: ${mobile}` : `Mobile: ${mobile}`);
  if (address) summary.push(ar ? `العنوان: ${address}` : `Address: ${address}`);

  const closing =
    purpose === "payCheck"
      ? ar
        ? "يرجى التحقق مما إذا كان الدفع قد وصل قبل أن أدفع مرة أخرى. شكراً لكم!"
        : "Please check whether my payment came through before I pay again. Thank you!"
      : fulfilment === "pickup"
        ? ar
          ? "يرجى تأكيد التوفر والمجموع وموعد الاستلام. شكراً لكم!"
          : "Please confirm availability, the total and when I can collect. Thank you!"
        : ar
          ? "يرجى تأكيد التوفر والمجموع وموعد التوصيل. شكراً لكم!"
          : "Please confirm availability, the total and the delivery time. Thank you!";

  const opening =
    purpose === "payFailed"
      ? ar
        ? "السلام عليكم ABK، حاولت الدفع عبر الإنترنت لكنه لم يتم، لذا أرسل طلبي هنا."
        : "Hi ABK, I tried to pay online but it didn't go through, so I'm sending my order here."
      : purpose === "payCheck"
        ? ar
          ? "السلام عليكم ABK، دفعت أو حاولت الدفع عبر الإنترنت لهذا الطلب ولست متأكداً من نجاح الدفع."
          : "Hi ABK, I paid or tried to pay online for this order and I'm not sure the payment went through."
        : ar
          ? "السلام عليكم ABK، أود تقديم طلب."
          : "Hi ABK, I'd like to place an order.";
  const header = ar ? `${opening}\nرقم الطلب: ${orderRef}` : `${opening}\nOrder ref: ${orderRef}`;

  return [header, items.join("\n"), summary.join("\n"), closing].join("\n\n");
}

export function buildCartWhatsAppUrl(ctx: CartMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildCartWhatsAppMessage(ctx))}`;
}

/** "Enquire & Reserve" for an out-of-stock product. */
export type ReserveMessageContext = {
  locale: WALocale;
  productName: string;
  size?: string;
  qty: number;
  name: string;
  mobile: string;
  /** Our saved request's reference; absent when saving failed. */
  ref?: string;
  productUrl: string;
};

export function buildReserveWhatsAppMessage({
  locale,
  productName,
  size,
  qty,
  name,
  mobile,
  ref,
  productUrl,
}: ReserveMessageContext): string {
  const ar = locale === "ar";
  const rlm = ar ? "‏" : "";
  return [
    ar ? "السلام عليكم ABK، أود حجز منتج غير متوفر حالياً." : "Hi ABK, I'd like to reserve a product that is out of stock.",
    ar ? `المنتج: ${productName}` : `Product: ${productName}`,
    size ? (ar ? `${rlm}الحجم: ${size}` : `Size: ${size}`) : null,
    ar ? `الكمية: ${formatNumber(qty, locale)}` : `Quantity: ${qty}`,
    ar ? `الاسم: ${name.trim()}` : `Name: ${name.trim()}`,
    ar ? `${rlm}الجوال: ${mobile}` : `Mobile: ${mobile}`,
    ref ? (ar ? `رقم المرجع: ${ref}` : `Ref: ${ref}`) : null,
    ar ? `الرابط: ${productUrl}` : `Link: ${productUrl}`,
    ar ? "أرجو إبلاغي عند توفره. شكراً لكم!" : "Please tell me when it arrives. Thank you!",
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildReserveWhatsAppUrl(ctx: ReserveMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildReserveWhatsAppMessage(ctx))}`;
}

/** "Ask on WhatsApp" for a product without a price. */
export type AskMessageContext = {
  locale: WALocale;
  /** What the page says instead of a price: on request, by special order, or coming soon. */
  about: "price" | "specialOrder" | "comingSoon";
  productName: string;
  /** Absent for a product that is not sold yet. */
  qty?: number;
  productUrl: string;
};

const ASK = {
  en: {
    price: "What is the price, and do you have it now? Thank you!",
    specialOrder: "What is the price, and how long does it take to arrive? Thank you!",
    comingSoon: "When will it be available, and what will it cost? Thank you!",
  },
  ar: {
    price: "كم السعر، وهل هو متوفر الآن؟ شكراً لكم!",
    specialOrder: "كم السعر، وكم يستغرق توريده؟ شكراً لكم!",
    comingSoon: "متى سيتوفر، وكم سيكون سعره؟ شكراً لكم!",
  },
};

export function buildAskWhatsAppMessage({ locale, about, productName, qty, productUrl }: AskMessageContext): string {
  const ar = locale === "ar";
  return [
    ar ? "السلام عليكم ABK، أود الاستفسار عن هذا المنتج." : "Hi ABK, I'd like to ask about this product.",
    ar ? `المنتج: ${productName}` : `Product: ${productName}`,
    qty === undefined ? null : ar ? `الكمية: ${formatNumber(qty, locale)}` : `Quantity: ${qty}`,
    ar ? `الرابط: ${productUrl}` : `Link: ${productUrl}`,
    ASK[locale][about],
  ]
    .filter((line) => line !== null)
    .join("\n");
}

export function buildAskWhatsAppUrl(ctx: AskMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildAskWhatsAppMessage(ctx))}`;
}

/** Wholesale quote tray — the original tray message plus the full business address. */
export function buildQuoteTrayWhatsAppMessage({
  items,
  locale,
  companyName,
  address,
  notes,
}: QuoteTrayContext): string {
  const addr = address?.trim().replace(/\s+/g, " ");
  if (items.length === 0) {
    return buildWhatsAppMessage({ audience: "b2b", locale });
  }

  if (locale === "ar") {
    const list = items
      .map(
        (item, idx) =>
          `${idx + 1}. ${item.name} — الكمية: ${item.quantity} (رول/كرتون)\n   الرابط: ${item.url}`,
      )
      .join("\n");
    return `السلام عليكم ABK للتجارة والخدمات،\nنود طلب عرض أسعار جملة تجاري للمنتجات التالية لمركزنا:\n\n${list}\n\nاسم الشركة / الورشة: ${
      companyName || "____"
    }${addr ? `\n‏العنوان الكامل: ${addr}` : ""}\nالكمية الكلية: ${items.reduce((s, i) => s + i.quantity, 0)} وحدة${
      notes ? `\nملاحظات إضافية: ${notes}` : ""
    }\nيرجى إرسال عرض الأسعار المعتمد وشروط التوريد وسرعة التجهيز من مستودع الدوحة. شكراً.`;
  }

  const list = items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} — Qty: ${item.quantity} (Rolls/Cartons)\n   Link: ${item.url}`,
    )
    .join("\n");
  return `Hi ABK Trading & Service,\nWe would like to request a wholesale trade quote for our business:\n\n${list}\n\nCompany / Workshop Name: ${
    companyName || "____"
  }${addr ? `\nFull address: ${addr}` : ""}\nTotal Units Requested: ${items.reduce((s, i) => s + i.quantity, 0)}${
    notes ? `\nAdditional requirements: ${notes}` : ""
  }\nPlease provide tiered wholesale trade pricing and dispatch timeframe from your Doha warehouse. Thank you!`;
}

export function buildQuoteTrayWhatsAppUrl(ctx: QuoteTrayContext): string {
  const text = buildQuoteTrayWhatsAppMessage(ctx);
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(text)}`;
}

export function buildDealerApplicationWhatsAppMessage(
  data: DealerApplicationContext,
): string {
  const brandsList = data.priorityBrands.length > 0 ? data.priorityBrands.join(", ") : "All Brands";
  const address = data.address?.trim().replace(/\s+/g, " ");

  if (data.locale === "ar") {
    return `السلام عليكم ABK للتجارة والخدمات،\nأود التقدم بطلب اعتماد موزع / حساب تجاري بالجملة لمركزنا في قطر والخليج:\n\n• اسم الشركة / المركز: ${data.companyName}\n• الشخص المسؤول: ${data.contactName}\n• رقم التواصل: ${data.phone}\n• نوع النشاط: ${data.businessType}\n• المدينة / الدولة: ${data.location}${address ? `\n• العنوان الكامل: ${address}` : ""}\n• الحجم الشهري المتوقع: ${data.estimatedVolume}\n• العلامات التجارية المطلوبة: ${brandsList}${
      data.notes ? `\n• تفاصيل إضافية: ${data.notes}` : ""
    }\n\nنرجو التواصل معنا لتزويدنا بأسعار الموزعين المعتمدة وتفعيل الحساب التجاري. شكراً لكم.`;
  }

  return `Hi ABK Trading & Service,\nI would like to apply for an Authorized Dealer / Wholesale Commercial Account:\n\n• Company / Center Name: ${data.companyName}\n• Contact Person: ${data.contactName}\n• Phone Number: ${data.phone}\n• Business Type: ${data.businessType}\n• Location / City: ${data.location}${address ? `\n• Full Address: ${address}` : ""}\n• Estimated Monthly Volume: ${data.estimatedVolume}\n• Brands of Interest: ${brandsList}${
    data.notes ? `\n• Additional Notes: ${data.notes}` : ""
  }\n\nPlease get in touch to discuss wholesale tier pricing, dealer terms, and account onboarding. Thank you!`;
}

export function buildDealerApplicationWhatsAppUrl(
  data: DealerApplicationContext,
): string {
  const text = buildDealerApplicationWhatsAppMessage(data);
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(text)}`;
}

export function buildMailto(subject: string, body?: string) {
  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  return `mailto:${CONTACT_EMAIL}?${params.toString()}`;
}

/** Installed-PPF booking — sent after the configurator saves (or fails to save) the request. */
export type PpfBookingMessageContext = {
  locale: WALocale;
  ref: string;
  vehicle: string;
  bodyType: string;
  coverage: string;
  /** Custom part list, already localized. Empty for presets. */
  parts: string[];
  film: string;
  /** Pre-formatted price ("QAR 2,200" / "Estimate: QAR 1,450"), or undefined for a per-car quote. */
  price?: string;
  /** The launch offer the price belongs to, already worded. */
  offer?: string;
  preferredDate?: string;
  name: string;
};

export function buildPpfBookingWhatsAppMessage(c: PpfBookingMessageContext): string {
  const ar = c.locale === "ar";
  const rlm = ar ? "‏" : "";
  const lines = ar
    ? [
        `السلام عليكم ABK، أود حجز تركيب فيلم حماية الطلاء.`,
        `رقم الحجز: ${c.ref}`,
        "",
        `${rlm}• السيارة: ${c.vehicle} (${c.bodyType})`,
        `${rlm}• التغطية: ${c.coverage}${c.parts.length ? ` — ${c.parts.join("، ")}` : ""}`,
        `${rlm}• الفيلم: ${c.film}`,
        `${rlm}• السعر: ${c.price ?? "يرجى تزويدي بعرض سعر"}`,
        ...(c.offer ? [`${rlm}• العرض: ${c.offer}`] : []),
        ...(c.preferredDate ? [`${rlm}• الموعد المفضل: ${c.preferredDate}`] : []),
        `${rlm}• الاسم: ${c.name}`,
        "",
        "يرجى تأكيد الموعد وتفاصيل الدفع. شكراً لكم!",
      ]
    : [
        `Hi ABK, I'd like to book a PPF installation.`,
        `Booking ref: ${c.ref}`,
        "",
        `• Car: ${c.vehicle} (${c.bodyType})`,
        `• Coverage: ${c.coverage}${c.parts.length ? ` — ${c.parts.join(", ")}` : ""}`,
        `• Film: ${c.film}`,
        `• Price: ${c.price ?? "please quote"}`,
        ...(c.offer ? [`• Offer: ${c.offer}`] : []),
        ...(c.preferredDate ? [`• Preferred date: ${c.preferredDate}`] : []),
        `• Name: ${c.name}`,
        "",
        "Please confirm the slot and payment details. Thank you!",
      ];
  return lines.join("\n");
}

export function buildPpfBookingWhatsAppUrl(ctx: PpfBookingMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildPpfBookingWhatsAppMessage(ctx))}`;
}

export type PpfCustomOfferMessageContext = {
  locale: WALocale;
  vehicle?: string;
  coverage?: string;
  parts?: string[];
  film?: string;
  warrantyYears?: number;
  fixedPrice?: string;
  priceRange?: string;
  /** The launch offer the price belongs to, already worded. */
  offer?: string;
};

/**
 * Quick WhatsApp handoff message from the PPF configurator:
 * - When `fixedPrice` is present (customer selected Sedan / Mid SUV / Large SUV),
 *   it sends the exact configured package, film warranty, and quoted QAR price
 *   to confirm the installation slot.
 * - When `fixedPrice` is absent (`body === "custom"`), it requests a tailored
 *   offer for their Make & Model with the guide price range.
 */
export function buildPpfCustomOfferWhatsAppMessage(c: PpfCustomOfferMessageContext): string {
  const ar = c.locale === "ar";
  const rlm = ar ? "‏" : "";
  const carText = c.vehicle?.trim() || (ar ? "يرجى تحديد نوع وطراز السيارة" : "please see my car details");
  const warrantyNote = c.warrantyYears
    ? ar
      ? ` (ضمان الفيلم ${formatNumber(c.warrantyYears, "ar")} ${c.warrantyYears >= 3 && c.warrantyYears <= 10 ? "سنوات" : "سنة"})`
      : ` (${c.warrantyYears}-year film warranty)`
    : "";

  if (c.fixedPrice) {
    if (ar) {
      const lines = [
        `السلام عليكم ABK، أود تأكيد عرض السعر وحجز تركيب فيلم حماية الطلاء (PPF):`,
        "",
        `${rlm}• السيارة: ${carText}`,
        ...(c.coverage
          ? [`${rlm}• التغطية: ${c.coverage}${c.parts?.length ? ` — ${c.parts.join("، ")}` : ""}`]
          : []),
        ...(c.film ? [`${rlm}• الفيلم: ${c.film}${warrantyNote}`] : []),
        `${rlm}• السعر شامل التركيب: ${c.fixedPrice} (شامل ضمان التركيب ١٢ شهراً من ABK)`,
        ...(c.offer ? [`${rlm}• العرض: ${c.offer}`] : []),
        "",
        "يرجى تأكيد أقرب موعد متاح وتفاصيل الدفع. شكراً لكم!",
      ];
      return lines.join("\n");
    }

    const lines = [
      `Hi ABK, I'd like to confirm this PPF installation quote and book a slot:`,
      "",
      `• Car: ${carText}`,
      ...(c.coverage
        ? [`• Coverage: ${c.coverage}${c.parts?.length ? ` — ${c.parts.join(", ")}` : ""}`]
        : []),
      ...(c.film ? [`• Film: ${c.film}${warrantyNote}`] : []),
      `• Quoted installed price: ${c.fixedPrice} (incl. 12-month ABK fitting guarantee)`,
      ...(c.offer ? [`• Offer: ${c.offer}`] : []),
      "",
      "Please confirm the earliest available installation slot and payment details. Thank you!",
    ];
    return lines.join("\n");
  }

  if (ar) {
    const lines = [
      `السلام عليكم ABK، أود الحصول على عرض سعر مخصص لتركيب فيلم حماية الطلاء (PPF) لسيارتي:`,
      "",
      `${rlm}• السيارة: ${carText}`,
      ...(c.coverage
        ? [`${rlm}• التغطية المطلوبة: ${c.coverage}${c.parts?.length ? ` — ${c.parts.join("، ")}` : ""}`]
        : []),
      ...(c.film ? [`${rlm}• الفيلم: ${c.film}${warrantyNote}`] : []),
      ...(c.priceRange ? [`${rlm}• النطاق السعري الاسترشادي: ${c.priceRange}`] : []),
      ...(c.priceRange && c.offer ? [`${rlm}• العرض: ${c.offer}`] : []),
      "",
      "يرجى إفادتي بالفئة المناسبة لسيارتي وتزويدي بالعرض النهائي. شكراً لكم!",
    ];
    return lines.join("\n");
  }

  const lines = [
    `Hi ABK, I'd like a custom PPF installation offer for my car:`,
    "",
    `• Car: ${carText}`,
    ...(c.coverage
      ? [`• Coverage: ${c.coverage}${c.parts?.length ? ` — ${c.parts.join(", ")}` : ""}`]
      : []),
    ...(c.film ? [`• Film: ${c.film}${warrantyNote}`] : []),
    ...(c.priceRange ? [`• Guide price range: ${c.priceRange}`] : []),
    ...(c.priceRange && c.offer ? [`• Offer: ${c.offer}`] : []),
    "",
    "Could you confirm which category my car falls under and send me a custom offer? Thank you!",
  ];
  return lines.join("\n");
}

export function buildPpfCustomOfferWhatsAppUrl(ctx: PpfCustomOfferMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildPpfCustomOfferWhatsAppMessage(ctx))}`;
}

/** UAE customers book the fitting in Sharjah at the AED price the page showed. No Doha price, booking reference or payment. */
export function buildUaePpfWhatsAppUrl(locale: WALocale, details: {
  vehicle?: string;
  coverage?: string;
  panels?: string[];
  film?: string;
  /** As shown on the page: "AED 3,119", or a range for a car we don't list. Left out when the job is priced per car. */
  price?: string;
} = {}) {
  const ar = locale === "ar";
  const lines = [
    ar
      ? "السلام عليكم، أود حجز تركيب فيلم حماية الطلاء VTEK في الشارقة، الإمارات."
      : "Hi ABK, I’d like to book VTEK PPF installation in Sharjah, UAE.",
  ];
  if (details.vehicle?.trim()) lines.push(`${ar ? "السيارة" : "Car"}: ${details.vehicle.trim()}`);
  if (details.coverage) lines.push(`${ar ? "التغطية" : "Coverage"}: ${details.coverage}`);
  if (details.panels?.length) lines.push(`${ar ? "الأجزاء" : "Panels"}: ${details.panels.join(ar ? "، " : ", ")}`);
  if (details.film) lines.push(`${ar ? "الفيلم" : "Film"}: ${details.film}`);
  if (details.price) lines.push(`${ar ? "السعر على الموقع شاملاً التركيب" : "Website price including fitting"}: ${details.price}`);
  lines.push(ar
    ? "هل يمكن تأكيد السعر بالدرهم وعنوان المركز والمواعيد المتاحة؟"
    : "Could you confirm the price in AED, the address and available dates?");
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(lines.join("\n"))}`;
}

/** Floating bubble on the installation page — an installation enquiry, not a generic "car care products" one. */
export function buildPpfEnquiryWhatsAppUrl(locale: WALocale): string {
  const text =
    locale === "ar"
      ? "السلام عليكم ABK، أود الاستفسار عن تركيب فيلم حماية الطلاء (PPF) لسيارتي."
      : "Hi ABK, I'd like to ask about getting paint protection film (PPF) installed on my car.";
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(text)}`;
}


/** After an online payment: the customer's own copy of the order, sent to ABK on WhatsApp. */
export type PaidOrderMessageContext = {
  locale: WALocale;
  kind: "shop" | "ppf";
  ref: string;
  totalQar: number;
  transactionNumber?: string;
  name: string;
  lines?: { name: string; qty: number }[];
  fulfilment?: Fulfilment;
  areaLabel?: string;
  address?: string;
  /** "2024 Toyota Camry · Full Front · VORQN ARMOR" */
  ppfSummary?: string;
};

/**
 * Where an online order stands when the customer writes: paid (their copy of
 * the order), or a payment that failed, is still pending or is being checked.
 * Every one carries the whole order, so staff can take it on WhatsApp even if
 * our own records or emails failed.
 */
export type OrderMessageStatus = "paid" | "failed" | "pending" | "review";

export type OrderMessageContext = PaidOrderMessageContext & { status: OrderMessageStatus; mobile?: string };

export function buildOrderWhatsAppMessage(c: OrderMessageContext): string {
  const ar = c.locale === "ar";
  const rlm = ar ? "‏" : "";
  const qar = (n: number) => formatQar(n, c.locale);
  const num = (n: number) => formatNumber(n, c.locale);
  const amount = `${qar(c.totalQar)}${c.transactionNumber ? `, SADAD ${c.transactionNumber}` : ""}`;
  const what = c.kind === "ppf" ? (ar ? `حجز التركيب ${c.ref}` : `PPF booking ${c.ref}`) : ar ? `طلبي ${c.ref}` : `order ${c.ref}`;
  const header = {
    paid: ar
      ? `السلام عليكم ABK، دفعت للتو ${what} عبر الإنترنت (${amount}).`
      : `Hi ABK, I've just paid online for ${what} (${amount}).`,
    failed: ar
      ? `السلام عليكم ABK، لم يتم الدفع الإلكتروني ل${what}، وما زلت أرغب فيه:`
      : `Hi ABK, my online payment for ${what} didn't go through. I'd still like ${c.kind === "ppf" ? "the booking" : "the order"}:`,
    pending: ar
      ? `السلام عليكم ABK، الدفع الإلكتروني ل${what} (${amount}) ما زال قيد المعالجة.`
      : `Hi ABK, my online payment for ${what} (${amount}) still shows as pending.`,
    review: ar
      ? `السلام عليكم ABK، يرجى التحقق من الدفع الإلكتروني ل${what} (${amount}).`
      : `Hi ABK, please check my online payment for ${what} (${amount}).`,
  }[c.status];

  const body: string[] = [];
  for (const l of c.lines ?? []) body.push(`${rlm}• ${l.name} × ${num(l.qty)}`);
  if (c.ppfSummary) body.push(ar ? `العمل: ${c.ppfSummary}` : `Job: ${c.ppfSummary}`);
  if (c.kind === "shop") {
    if (c.fulfilment === "pickup") {
      body.push(ar ? "الاستلام: من معرض مسيمير" : "Pickup: Mesaimeer showroom");
    } else {
      const where = [c.areaLabel, c.address].filter(Boolean).join(" — ");
      body.push(ar ? `التوصيل إلى: ${where}` : `Delivery to: ${where}`);
    }
  }
  // Not paid: the amount to settle (for a PPF job paid at handover, the full price).
  if (c.status === "failed") body.push(ar ? `الإجمالي: ${qar(c.totalQar)}` : `Total: ${qar(c.totalQar)}`);
  body.push(ar ? `الاسم: ${c.name}` : `Name: ${c.name}`);
  if (c.mobile && c.status !== "paid") body.push(ar ? `${rlm}الجوال: ${c.mobile}` : `Mobile: ${c.mobile}`);

  const closing =
    c.status === "failed"
      ? c.kind === "ppf"
        ? ar
          ? "يرجى تأكيد موعدي، وسأدفع عند التسليم. شكراً لكم!"
          : "Please confirm my slot; I'll pay at handover. Thank you!"
        : ar
          ? "يرجى تأكيد الطلب وطريقة الدفع. شكراً لكم!"
          : "Please confirm the order and how I can pay. Thank you!"
      : c.status !== "paid"
        ? ar
          ? "يرجى إبلاغي قبل أن أدفع مرة أخرى. شكراً لكم!"
          : "Please let me know before I pay again. Thank you!"
        : c.kind === "ppf"
          ? ar
            ? "يرجى تأكيد موعد التركيب. شكراً لكم!"
            : "Please confirm my installation slot. Thank you!"
          : c.fulfilment === "pickup"
            ? ar
              ? "يرجى إبلاغي عندما يصبح الطلب جاهزاً للاستلام. شكراً لكم!"
              : "Please let me know when it's ready to collect. Thank you!"
            : ar
              ? "يرجى تأكيد موعد التوصيل. شكراً لكم!"
              : "Please confirm the delivery time. Thank you!";

  return [header, body.join("\n"), closing].join("\n\n");
}

export function buildOrderWhatsAppUrl(ctx: OrderMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(buildOrderWhatsAppMessage(ctx))}`;
}

export function buildPaidOrderWhatsAppMessage(c: PaidOrderMessageContext): string {
  return buildOrderWhatsAppMessage({ ...c, status: "paid" });
}

export function buildPaidOrderWhatsAppUrl(ctx: PaidOrderMessageContext): string {
  return buildOrderWhatsAppUrl({ ...ctx, status: "paid" });
}

/** A question about an online payment: still pending, failed, or one we couldn't match. */
export function buildPaymentHelpWhatsAppUrl(c: {
  locale: WALocale;
  ref?: string;
  transactionNumber?: string;
}): string {
  const ar = c.locale === "ar";
  const lines = [
    ar ? "السلام عليكم ABK، لدي استفسار بخصوص الدفع الإلكتروني." : "Hi ABK, I have a question about my online payment.",
  ];
  if (c.ref) lines.push(ar ? `رقم الطلب: ${c.ref}` : `Order ref: ${c.ref}`);
  if (c.transactionNumber) lines.push(ar ? `مرجع SADAD: ${c.transactionNumber}` : `SADAD reference: ${c.transactionNumber}`);
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encode(lines.join("\n"))}`;
}
