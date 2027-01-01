/**
 * Unit tests for the WhatsApp fallbacks: whatever fails online (payment,
 * our server, the network, a crashed page), the message the customer sends
 * carries the whole order, so staff can still take it on WhatsApp.
 *
 *   npm run test:payments
 */

import assert from "node:assert/strict";
import { test } from "node:test";

const { buildCartWhatsAppMessage, buildOrderWhatsAppMessage, buildPaidOrderWhatsAppMessage, buildPpfBookingWhatsAppMessage, buildPpfCustomOfferWhatsAppMessage, buildUaePpfWhatsAppUrl, WHATSAPP_PHONE } = await import(
  "../src/lib/whatsapp.ts"
);
const { rescueWhatsAppMessage } = await import("../src/lib/whatsapp-rescue.ts");

test("UAE installation links book Sharjah in AED on the ABK line, with or without selections", () => {
  for (const locale of ["en", "ar"] as const) {
    const ar = locale === "ar";
    const enquiry = new URL(buildUaePpfWhatsAppUrl(locale));
    const details = {
      vehicle: "Patrol 2025 & NISMO +",
      coverage: ar ? "أجزاء محددة" : "Individual panels",
      panels: ar ? ["المرايا الجانبية", "السقف والأعمدة"] : ["Side mirrors", "Roof & pillars"],
      film: "VTEK Weather Armor MATTE",
      price: ar ? "١٬٣١٩ د.إ" : "AED 1,319",
    };
    const quote = new URL(buildUaePpfWhatsAppUrl(locale, details));
    for (const url of [enquiry, quote]) {
      assert.equal(url.origin + url.pathname, `https://wa.me/${WHATSAPP_PHONE}`);
      const message = url.searchParams.get("text")!;
      assert.match(message, ar ? /الشارقة، الإمارات.*\n[\s\S]*بالدرهم/ : /Sharjah, UAE.*\n[\s\S]*AED/);
      assert.doesNotMatch(message, /QAR|ر\.ق|الدوحة|Doha|SADAD|undefined/);
    }
    const message = quote.searchParams.get("text")!;
    for (const item of [details.vehicle, details.coverage, details.film, details.price, details.panels.join(ar ? "، " : ", ")]) {
      assert.ok(message.includes(item), item);
    }
  }
});

const cart = {
  locale: "en" as const,
  orderRef: "ABK-7K3M",
  lines: [{ name: "Getsun Tire Shine", qty: 2, unitPriceQar: 15 }],
  fulfilment: "delivery" as const,
  areaLabel: "Al Wakrah",
  notes: "Call on arrival",
};
const contact = { name: "Fatima Al-Kuwari", mobile: "3333 4444", address: "Building 12, Zone 90" };

test("cart order on WhatsApp: the normal message is unchanged", () => {
  const m = buildCartWhatsAppMessage(cart);
  assert.ok(m.startsWith("Hi ABK, I'd like to place an order.\nOrder ref: ABK-7K3M"));
  assert.ok(m.includes("1. Getsun Tire Shine × 2 — QAR 30"));
  assert.ok(!m.includes("Name:"), "no contact block unless the shopper typed one");
});

test("cart: paying online failed → the order and the typed details go on WhatsApp", () => {
  const m = buildCartWhatsAppMessage({ ...cart, purpose: "payFailed", contact });
  assert.ok(m.startsWith("Hi ABK, I tried to pay online but it didn't go through, so I'm sending my order here.\nOrder ref: ABK-7K3M"), m);
  for (const s of ["Getsun Tire Shine × 2", "Delivery to: Al Wakrah", "Notes: Call on arrival", "Name: Fatima Al-Kuwari", "Mobile: 3333 4444", "Address: Building 12, Zone 90"]) {
    assert.ok(m.includes(s), `has "${s}"`);
  }
  const pickup = buildCartWhatsAppMessage({ ...cart, fulfilment: "pickup", purpose: "payFailed", contact });
  assert.ok(!pickup.includes("Address:"), "no delivery address on a pickup order");
  const ar = buildCartWhatsAppMessage({ ...cart, locale: "ar", purpose: "payFailed", contact });
  assert.ok(ar.includes("حاولت الدفع عبر الإنترنت لكنه لم يتم") && ar.includes("الاسم: Fatima Al-Kuwari"), ar);
});

test("cart: a payment whose result is unknown → staff are asked to check before it is paid again", () => {
  const m = buildCartWhatsAppMessage({ ...cart, purpose: "payCheck", contact });
  assert.ok(m.includes("I'm not sure the payment went through"));
  assert.ok(m.endsWith("Please check whether my payment came through before I pay again. Thank you!"), m);
  assert.ok(m.includes("Getsun Tire Shine × 2"));
});

const shopOrder = {
  locale: "en" as const,
  kind: "shop" as const,
  ref: "ABK-7K3M",
  totalQar: 55,
  transactionNumber: "SD123",
  name: "Fatima Al-Kuwari",
  lines: [{ name: "Getsun Tire Shine", qty: 2 }],
  fulfilment: "delivery" as const,
  areaLabel: "Al Wakrah",
  address: "Building 12",
};

test("order page: a failed payment's WhatsApp message IS the order", () => {
  const m = buildOrderWhatsAppMessage({ ...shopOrder, status: "failed", mobile: "+97433334444" });
  assert.ok(m.startsWith("Hi ABK, my online payment for order ABK-7K3M didn't go through. I'd still like the order:"), m);
  for (const s of ["• Getsun Tire Shine × 2", "Delivery to: Al Wakrah — Building 12", "Total: QAR 55", "Name: Fatima Al-Kuwari", "Mobile: +97433334444"]) {
    assert.ok(m.includes(s), `has "${s}"`);
  }
  assert.ok(m.endsWith("Please confirm the order and how I can pay. Thank you!"));
  const ppf = buildOrderWhatsAppMessage({
    locale: "en",
    kind: "ppf",
    ref: "PPF-AB2CD",
    totalQar: 899,
    name: "Fatima",
    ppfSummary: "2024 Toyota Camry · Front-end Essential · Weather Armor PRO",
    status: "failed",
  });
  assert.ok(ppf.includes("my online payment for PPF booking PPF-AB2CD didn't go through") && ppf.includes("Job: 2024 Toyota Camry"));
  assert.ok(ppf.includes("Total: QAR 899") && ppf.endsWith("Please confirm my slot; I'll pay at handover. Thank you!"));
  const ar = buildOrderWhatsAppMessage({ ...shopOrder, locale: "ar", status: "failed" });
  assert.ok(ar.includes("لم يتم الدفع الإلكتروني لطلبي ABK-7K3M"), ar);
});

test("order page: pending and review messages name the order, amount and SADAD reference", () => {
  const pending = buildOrderWhatsAppMessage({ ...shopOrder, status: "pending" });
  assert.ok(pending.startsWith("Hi ABK, my online payment for order ABK-7K3M (QAR 55, SADAD SD123) still shows as pending."), pending);
  assert.ok(pending.includes("• Getsun Tire Shine × 2") && pending.endsWith("Please let me know before I pay again. Thank you!"));
  const review = buildOrderWhatsAppMessage({ ...shopOrder, status: "review" });
  assert.ok(review.startsWith("Hi ABK, please check my online payment for order ABK-7K3M (QAR 55, SADAD SD123)."), review);
});

test("paid message unchanged: header, no mobile line", () => {
  const m = buildPaidOrderWhatsAppMessage({ ...shopOrder });
  assert.ok(m.startsWith("Hi ABK, I've just paid online for order ABK-7K3M (QAR 55, SADAD SD123)."), m);
  assert.ok(!m.includes("Mobile:") && !m.includes("Total:"));
  assert.ok(m.endsWith("Please confirm the delivery time. Thank you!"));
});

test("crashed page: the WhatsApp message carries the page and the stored cart", () => {
  const raw = JSON.stringify({ lines: [{ slug: "getsun-tire-shine", qty: 2 }, { slug: "bad", qty: 0 }, { qty: 1 }], ref: "ABK-7K3M", sentAt: null });
  const m = rescueWhatsAppMessage("en", "/en/b2c/cart", raw);
  assert.equal(
    m,
    [
      "Hi ABK, the website showed an error while I was ordering.",
      "Page: /en/b2c/cart",
      "Order ref: ABK-7K3M",
      "My cart:",
      "• getsun-tire-shine × 2",
      "Please help me complete my order. Thank you!",
    ].join("\n"),
  );
  const broken = rescueWhatsAppMessage("en", "/en/b2c/cart", "{not json");
  assert.ok(broken.startsWith("Hi ABK, the website showed an error") && broken.endsWith("Thank you!"), "unreadable cart: still a message");
  assert.ok(!rescueWhatsAppMessage("en", "/en", null).includes("My cart:"), "no cart: no cart block");
  assert.ok(rescueWhatsAppMessage("ar", "/ar/b2c/cart", raw).includes("سلتي:"));
});

test("reserve: the message carries the product, size, quantity, customer and reference in both languages", async () => {
  const { buildReserveWhatsAppMessage, buildReserveWhatsAppUrl } = await import("../src/lib/whatsapp.ts");
  const request = {
    productName: "Getsun Tire Shine",
    size: "500 ml",
    qty: 3,
    name: "Fatima Al-Kuwari",
    mobile: "+97433334444",
    ref: "R-12",
    productUrl: "https://abktradingservice.com/en/b2c/products/getsun-tire-shine?size=500ml",
  };
  const en = buildReserveWhatsAppMessage({ ...request, locale: "en" });
  for (const part of ["out of stock", "Product: Getsun Tire Shine", "Size: 500 ml", "Quantity: 3", "Fatima Al-Kuwari", "+97433334444", "Ref: R-12", request.productUrl]) {
    assert.ok(en.includes(part), part);
  }
  const ar = buildReserveWhatsAppMessage({ ...request, locale: "ar" });
  for (const part of ["غير متوفر", "الحجم: 500 ml", "الكمية: ٣", "Fatima Al-Kuwari", "+97433334444", "رقم المرجع: R-12", request.productUrl]) {
    assert.ok(ar.includes(part), part);
  }
  const unsaved = buildReserveWhatsAppMessage({ ...request, locale: "en", size: undefined, ref: undefined });
  assert.doesNotMatch(unsaved, /Ref:|Size:|undefined/);
  assert.equal(new URL(buildReserveWhatsAppUrl({ ...request, locale: "en" })).searchParams.get("text"), en);
});

test("ask: an item without a price asks the right question, in both languages", async () => {
  const { buildAskWhatsAppMessage, buildAskWhatsAppUrl } = await import("../src/lib/whatsapp.ts");
  const ask = { productName: "VTEK Solar Armor & VUE", productUrl: "https://abktradingservice.com/en/b2c/products/vtek-vue" };
  const en = (["price", "specialOrder", "comingSoon"] as const).map((about) => buildAskWhatsAppMessage({ ...ask, locale: "en", about, qty: about === "comingSoon" ? undefined : 2 }));
  const ar = (["price", "specialOrder", "comingSoon"] as const).map((about) => buildAskWhatsAppMessage({ ...ask, locale: "ar", about, qty: about === "comingSoon" ? undefined : 2 }));
  for (const text of [...en, ...ar]) {
    assert.ok(text.includes(ask.productName) && text.includes(ask.productUrl), text);
    assert.doesNotMatch(text, /undefined|order the following|أود طلب/);
  }
  assert.ok(en[0].includes("Quantity: 2") && en[0].includes("do you have it now?"));
  assert.ok(en[1].includes("how long does it take"));
  assert.ok(en[2].includes("When will it be available") && !en[2].includes("Quantity"));
  assert.ok(ar[0].includes("الكمية: ٢") && ar[1].includes("توريده") && ar[2].includes("متى سيتوفر") && !ar[2].includes("الكمية"));
  const url = new URL(buildAskWhatsAppUrl({ ...ask, locale: "en", about: "price", qty: 2 }));
  assert.equal(url.origin + url.pathname, `https://wa.me/${WHATSAPP_PHONE}`);
  assert.equal(url.searchParams.get("text"), en[0]);
});

test("cart: an out-of-stock line is marked in words and left out of the totals", () => {
  const lines = [...cart.lines, { name: "Sold Out Wax", qty: 1, unitPriceQar: 500, outOfStock: true }];
  const en = buildCartWhatsAppMessage({ ...cart, lines });
  assert.ok(en.includes("2. Sold Out Wax × 1 — out of stock"));
  assert.ok(en.includes("Subtotal (1 priced item): QAR 30"));
  assert.ok(en.includes("Total: QAR 55"));
  assert.doesNotMatch(en, /Discount|QAR 500/);
  assert.ok(buildCartWhatsAppMessage({ ...cart, locale: "ar", lines }).includes("غير متوفر حالياً"));
  const none = buildCartWhatsAppMessage({ ...cart, lines: [lines[1]] });
  assert.doesNotMatch(none, /Delivery to|Total:/);
});

test("PPF booking on WhatsApp: the launch price comes with the regular one, and no offer is mentioned without it", () => {
  const booking = { locale: "en" as const, ref: "PPF-AB2CD", vehicle: "2026 Toyota Camry", bodyType: "Sedan / Coupe", coverage: "Full Body", parts: [], film: "VORQN ARMOR", price: "QAR 3,199", name: "Fatima" };
  const offer = "Launch price when you book by 28 February 2027. Regular price QAR 3,999.";
  const during = buildPpfBookingWhatsAppMessage({ ...booking, offer });
  assert.ok(during.includes("• Film: VORQN ARMOR\n• Price: QAR 3,199\n• Offer: " + offer), during);
  assert.doesNotMatch(buildPpfBookingWhatsAppMessage(booking), /offer|undefined/i);
  const ar = buildPpfBookingWhatsAppMessage({ ...booking, locale: "ar", offer: "سعر الإطلاق" });
  assert.ok(ar.includes("• العرض: سعر الإطلاق"), ar);
  for (const locale of ["en", "ar"] as const) for (const price of [{ fixedPrice: "QAR 3,199" }, { priceRange: "QAR 3,199–4,399" }]) {
    const quote = { locale, vehicle: "Toyota Camry", coverage: "Full Body", film: "VORQN ARMOR", warrantyYears: 8, ...price };
    assert.ok(buildPpfCustomOfferWhatsAppMessage({ ...quote, offer }).includes(offer), `${locale} ${JSON.stringify(price)}`);
    assert.doesNotMatch(buildPpfCustomOfferWhatsAppMessage(quote), /Offer:|العرض:|undefined/, `${locale} ${JSON.stringify(price)}`);
  }
});
