/**
 * Unit tests for the wholesale inquiry gate: company, full address and the
 * quantity are required before the WhatsApp message opens, and the message
 * carries them.
 *
 *   npm run test:payments
 */

import assert from "node:assert/strict";
import { test } from "node:test";

const {
  buildWholesaleWhatsAppMessage,
  buildWholesaleWhatsAppUrl,
  defaultWholesaleUnit,
  isFullAddress,
  isItemsList,
  parseWholesaleQuantity,
  validateWholesale,
} = await import("../src/lib/wholesale.ts");
const { buildQuoteTrayWhatsAppMessage, buildDealerApplicationWhatsAppMessage } = await import(
  "../src/lib/whatsapp.ts"
);

const ok = {
  companyName: "Al Rayyan Detailing Studio",
  address: "Building 12, Street 950, Zone 56, Doha",
  quantity: "20",
  items: "",
};

test("wholesale: a complete product inquiry passes", () => {
  assert.deepEqual(validateWholesale(ok, "number"), {});
});

test("wholesale: company, full address and quantity are each required", () => {
  assert.deepEqual(validateWholesale({ ...ok, companyName: " " }, "number"), { companyName: true });
  assert.deepEqual(validateWholesale({ ...ok, address: "" }, "number"), { address: true });
  assert.deepEqual(validateWholesale({ ...ok, quantity: "" }, "number"), { quantity: true });
  assert.deepEqual(validateWholesale({ companyName: "", address: "", quantity: "", items: "" }, "number"), {
    companyName: true,
    address: true,
    quantity: true,
  });
});

test("wholesale: a city alone is not a full address", () => {
  for (const a of ["Doha", "Doha, Qatar", "Mesaimeer", "               ", "Industrialarea56"]) {
    assert.equal(isFullAddress(a), false, a);
  }
  for (const a of ["Building 12, Street 950, Zone 56, Doha", "Street 24, Industrial Area, Doha", "مبنى 12، شارع 950، منطقة 56، الدوحة"]) {
    assert.equal(isFullAddress(a), true, a);
  }
});

test("wholesale: quantity is a whole number from 1 to 99,999 (Arabic digits too)", () => {
  assert.equal(parseWholesaleQuantity("20"), 20);
  assert.equal(parseWholesaleQuantity(" 1,000 "), 1000);
  assert.equal(parseWholesaleQuantity("٢٠"), 20);
  assert.equal(parseWholesaleQuantity("۵۰"), 50);
  for (const q of ["", "0", "-3", "2.5", "a few", "20 cartons", "100000"]) {
    assert.equal(parseWholesaleQuantity(q), null, q);
  }
});

test("wholesale: a general inquiry must list products WITH quantities", () => {
  assert.deepEqual(validateWholesale({ ...ok, quantity: "", items: "20 cartons shampoo" }, "list"), {});
  assert.equal(isItemsList("some shampoo"), false);
  assert.equal(isItemsList("٥ رولات VTEK"), true);
  assert.deepEqual(validateWholesale({ ...ok, items: "shampoo please" }, "list"), { items: true });
});

test("wholesale: film defaults to rolls, everything else to cartons", () => {
  assert.equal(defaultWholesaleUnit("film"), "rolls");
  assert.equal(defaultWholesaleUnit("shampoo"), "cartons");
});

test("wholesale message (EN): product, link, company, address and quantity", () => {
  const m = buildWholesaleWhatsAppMessage({
    locale: "en",
    subject: { name: "Getsun Tire Shine", url: "https://abktradingservice.com/en/b2c/products/getsun-tire-shine" },
    companyName: "  Al Rayyan   Detailing ",
    address: "Building 12,\nStreet 950, Zone 56, Doha",
    mode: "number",
    quantityText: "20 cartons",
  });
  assert.equal(
    m,
    [
      "Hi ABK,",
      "We would like a wholesale trade quote for:",
      "• Getsun Tire Shine",
      "Link: https://abktradingservice.com/en/b2c/products/getsun-tire-shine",
      "",
      "Company: Al Rayyan Detailing",
      "Full address: Building 12, Street 950, Zone 56, Doha",
      "Quantity required: 20 cartons",
      "",
      "Please share commercial trade pricing and delivery terms. Thank you.",
    ].join("\n"),
  );
  assert.ok(!m.includes("____"), "no blanks left for the buyer to fill");
});

test("wholesale message (AR, general): RTL-safe lines and the product list", () => {
  const m = buildWholesaleWhatsAppMessage({
    locale: "ar",
    companyName: "مركز الريان",
    address: "مبنى 12، شارع 950، الدوحة",
    mode: "list",
    quantityText: "20 كرتون شامبو",
  });
  assert.ok(m.startsWith("السلام عليكم ABK،\nنود مناقشة التوريد التجاري وأسعار الجملة."), m);
  assert.ok(m.includes("‏اسم الشركة: مركز الريان"));
  assert.ok(m.includes("‏العنوان الكامل: مبنى 12، شارع 950، الدوحة"));
  assert.ok(m.includes("‏المنتجات والكميات: 20 كرتون شامبو"));
});

test("wholesale URL goes to the ABK WhatsApp line with the message encoded", () => {
  const url = buildWholesaleWhatsAppUrl({
    locale: "en",
    companyName: "X Co",
    address: "Building 1, Street 2, Doha",
    mode: "list",
    quantityText: "5 rolls",
  });
  assert.ok(url.startsWith("https://wa.me/97430838355?text="));
  assert.ok(decodeURIComponent(url.split("?text=")[1]).includes("Products and quantities: 5 rolls"));
});

test("quote tray message carries the full address", () => {
  const m = buildQuoteTrayWhatsAppMessage({
    items: [{ name: "VTEK PPF", quantity: 3, url: "https://x/y" }],
    locale: "en",
    companyName: "X Co",
    address: "Building 1,  Street 2, Doha",
  });
  assert.ok(m.includes("Company / Workshop Name: X Co\nFull address: Building 1, Street 2, Doha\nTotal Units Requested: 3"), m);
});

test("dealer application message carries the full address", () => {
  const base = {
    locale: "en" as const,
    companyName: "X Co",
    contactName: "Ali",
    phone: "33334444",
    businessType: "Detailing studio",
    location: "Doha, Qatar",
    estimatedVolume: "QAR 5k–20k",
    priorityBrands: [],
  };
  assert.ok(buildDealerApplicationWhatsAppMessage({ ...base, address: "Building 1, Street 2, Doha" }).includes(
    "• Location / City: Doha, Qatar\n• Full Address: Building 1, Street 2, Doha\n",
  ));
  assert.ok(
    buildDealerApplicationWhatsAppMessage({ ...base, locale: "ar", address: "مبنى 1، شارع 2" }).includes("• العنوان الكامل: مبنى 1، شارع 2"),
  );
});
