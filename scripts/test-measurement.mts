/**
 * Offline conversion checks. The Google tag stays a local event queue and
 * no order, message, analytics request or actual payment is sent.
 * node --import ./scripts/test-alias-hooks.mjs --test scripts/test-measurement.mts
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { attributionEventParams, captureSessionAttribution, readBookingAttribution } from "../src/lib/attribution.ts";
import { trackDealerEnquiry, trackPpfBooking, trackPurchase } from "../src/lib/analytics.ts";

function memory() {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, val: string) => { store.set(key, val); },
    clear: () => store.clear(),
  };
}

let click: (e: unknown) => void;
const location = { hostname: "abktradingservice.com", pathname: "/ar", search: "" };
const sessionStorage = memory();
const dataLayer: [string, string, Record<string, unknown>][] = [];
const page = {
  cookie: "",
  referrer: "",
  addEventListener(name: string, fn: typeof click) { if (name === "click") click = fn; },
  getElementById() { return null; },
  createElement() { return {}; },
  head: { appendChild() {} },
};
Object.assign(globalThis, {
  document: page,
  window: {
    location, sessionStorage, dataLayer, localStorage: memory(),
    addEventListener() {}, setTimeout(callback: () => void) { callback(); }, clearTimeout() {},
  },
});
await import("../src/instrumentation-client.ts");

function visit(referrer = "", search = "", cookie = "") {
  sessionStorage.clear();
  page.referrer = referrer;
  location.search = search;
  page.cookie = cookie;
  dataLayer.length = 0;
  return captureSessionAttribution();
}

function events(name: string) {
  return dataLayer.filter(([op, event]) => op === "event" && event === name).map(([, , params]) => params);
}

function tap(placement: string) {
  const anchor = {
    dataset: { placement, orderRef: "TEST" },
    classList: Object.assign([], { contains: () => false }),
    getAttribute: () => "https://wa.me/123?text=PRIVATE#PRIVATE",
  };
  click({ target: { closest: () => anchor } });
}

test("Copilot visits register, lookalike hostnames never count as AI citations", () => {
  for (const host of ["copilot.com", "copilot.microsoft.com", "copilot.cloud.microsoft"]) {
    const entry = visit("https://" + host + "/");
    assert.equal(entry.aiPlatform, "copilot");
    assert.equal(entry.trafficChannel, "ai_referral");
  }
  assert.equal(visit("https://notchatgpt.com/").trafficChannel, "referral");
  assert.equal(visit("https://perplexity.ai.example.org/").trafficChannel, "referral");
});

test("previous ad cookies cannot turn a new AI or organic visit into paid search", () => {
  const cookie = "_gcl_aw=GCL.1.historical";
  visit("https://www.google.com.qa/", "", cookie);
  assert.equal(attributionEventParams().traffic_channel, "organic_search");
  assert.equal(readBookingAttribution().utmMedium, "organic");
  visit("https://chatgpt.com/", "", cookie);
  assert.equal(attributionEventParams().traffic_channel, "ai_referral");
  assert.equal(visit("", "?gclid=current", cookie).trafficChannel, "paid_search");
  assert.equal(readBookingAttribution().gclid, "current");
  assert.equal(visit("", "", "_gcl_aw=%XX").trafficChannel, "direct");
  assert.equal(readBookingAttribution().gclid, "");
  visit("", "", cookie);
  assert.equal(readBookingAttribution().gclid, "historical");
  assert.equal(attributionEventParams().traffic_channel, "direct");
});

test("new tagged source replaces a previous campaign in the tab, including the click ID", () => {
  visit("", "?gclid=old&utm_source=google&utm_medium=cpc&utm_campaign=old");
  location.search = "?utm_source=chatgpt.com";
  const entry = captureSessionAttribution();
  assert.equal(entry.trafficChannel, "ai_referral");
  assert.equal(entry.gclid, "");
  assert.equal(entry.utmCampaign, "");
  location.search = "";
  assert.equal(readBookingAttribution().utmMedium, "ai_referral");
});

test("the named event and Ads payload exclude WhatsApp text and dealer free text", () => {
  visit();
  tap("cart");
  assert.equal(events("cart_whatsapp_order")[0].link_url, "https://wa.me/123");
  assert.equal(events("conversion")[0].transaction_id, "TEST");
  const dealer = {
    companyName: "PRIVATE", location: "PRIVATE", businessType: "Workshop",
    estimatedVolume: "10+", priorityBrands: ["VTEK"], locale: "ar",
  };
  trackDealerEnquiry(dealer);
  assert.equal(events("dealer_enquiry")[0].business_type, "Workshop");
  assert.ok(!JSON.stringify(dataLayer).includes("PRIVATE"));
});

test("only a saved PPF booking emits a GA4 booking request, even after a WhatsApp tap", async () => {
  visit();
  await trackPpfBooking({ ref: "TEST", priceQar: 3999, coverage: "full-body", film: "pro", body: "sedan" });
  tap("ppf_booking");
  assert.equal(events("ppf_booking_request").length, 1);
  assert.equal(events("conversion")[0].transaction_id, "TEST");
  visit();
  tap("ppf_booking");
  assert.equal(events("ppf_booking_request").length, 0);
  assert.equal(events("conversion")[0].transaction_id, "TEST");
  visit();
  tap("ppf_payment_fallback");
  assert.equal(events("ppf_booking_request").length, 0);
  assert.equal(events("ppf_whatsapp_handoff").length, 1);
  assert.equal(events("conversion")[0].transaction_id, "TEST");
});

test("a paid shop order reports shipping separately, once, with the same net Ads value", () => {
  visit();
  const order = {
    orderId: "test-shop", ref: "TEST", kind: "shop" as const, valueQar: 130, shippingQar: 10,
    items: [{ item_id: "example", item_name: "Example", item_brand: "Example", item_category: "wash", price: 60, quantity: 2 }],
  };
  trackPurchase(order);
  trackPurchase(order);
  assert.equal(events("purchase").length, 1);
  assert.equal(events("purchase")[0].value, 120);
  assert.equal(events("purchase")[0].shipping, 10);
  assert.equal(events("conversion")[0].value, 120);
  assert.equal(events("conversion").length, 1);
  visit();
  trackPurchase({
    ...order, orderId: "test-discount", valueQar: 540, shippingQar: 0,
    items: [{ ...order.items[0], quantity: 10 }],
  });
  const items = events("purchase")[0].items as { price: number; discount: number }[];
  assert.equal(items[0].price, 54);
  assert.equal(items[0].discount, 6);
});

test("half-riyal items reconcile with the paid total after a mixed 15% discount", () => {
  visit();
  const item = { item_id: "test", item_name: "Example", item_brand: "Example", item_category: "wash" };
  trackPurchase({
    orderId: "test-mixed", ref: "MIXED", kind: "shop", valueQar: 612, shippingQar: 0,
    items: [{ ...item, price: 700, quantity: 1 }, { ...item, item_id: "test-2", price: 2.5, quantity: 8 }],
  });
  const items = events("purchase")[0].items as { price: number; quantity: number }[];
  assert.equal(items[1].price, 2.125);
  assert.equal(items.reduce((sum, i) => sum + i.price * i.quantity, 0), 612);
});

test("Bing/Google organic UTMs and checkout events preserve locale across navigation", () => {
  for (const engine of ["bing", "google"]) {
    visit("", "?utm_source=" + engine + "&utm_medium=organic");
    location.search = "";
    assert.equal(attributionEventParams().traffic_channel, "organic_search");
    assert.equal(attributionEventParams().search_engine, engine);
    assert.equal(attributionEventParams().locale, "ar");
  }
  assert.equal(visit("", "?msclkid=current").trafficChannel, "paid_search");
});
