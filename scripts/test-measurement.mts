/**
 * Offline conversion checks. The Google tag stays a local event queue and
 * no order, message, analytics request or actual payment is sent.
 * node --import ./scripts/test-alias-hooks.mjs --test scripts/test-measurement.mts
 */
import assert from "node:assert/strict";
import { test } from "node:test";
import { ADS_CONVERSION_ID, GA_MEASUREMENT_IDS } from "../src/lib/ads-conversions.ts";
import { attributionEventParams, captureSessionAttribution, readBookingAttribution } from "../src/lib/attribution.ts";
import { SITE } from "../src/lib/constants.ts";
import { setAdsUserData, trackDealerEnquiry, trackPpfBooking, trackPurchase, trackUaePpfQuote } from "../src/lib/analytics.ts";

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
  referrer: "https://chatgpt.com/",
  addEventListener(name: string, fn: typeof click) { if (name === "click") click = fn; },
  getElementById() { return null; },
  createElement() { return {}; },
  head: { appendChild() {} },
};
const fakeWindow: {
  location: typeof location;
  sessionStorage: typeof sessionStorage;
  dataLayer: typeof dataLayer;
  localStorage: ReturnType<typeof memory>;
  addEventListener: () => void;
  setTimeout: (callback: () => void) => void;
  clearTimeout: () => void;
  plausible?: ((...args: unknown[]) => void) & { q?: ArrayLike<unknown>[] };
} = {
  location, sessionStorage, dataLayer, localStorage: memory(),
  addEventListener() {}, setTimeout(callback: () => void) { callback(); }, clearTimeout() {},
};
Object.assign(globalThis, {
  document: page,
  window: fakeWindow,
});
await import("../src/instrumentation-client.ts");
const bootDataLayer = dataLayer.map((entry) => Array.from(entry));
const bootPlausibleQueue = (fakeWindow.plausible?.q ?? []).map((args) => Array.from(args));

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

test("UAE quote diagnostics keep referral attribution separate from payments and bookings", () => {
  visit("https://chatgpt.com/");
  trackUaePpfQuote("ppf_uae_quote_start");
  trackUaePpfQuote("ppf_uae_quote_handoff");
  assert.equal(events("ppf_uae_quote_start").length, 1);
  assert.equal(events("ppf_uae_quote_handoff")[0].traffic_channel, "ai_referral");
  assert.equal(events("conversion").length, 0);
  tap("ppf_uae_quote");
  assert.equal(events("whatsapp_enquiry").length, 1);
  assert.equal(events("ppf_booking_request").length, 0);
  assert.equal(events("purchase").length, 0);
  assert.equal(events("ppf_quote_complete").length, 0);
  assert.equal(JSON.stringify(dataLayer).includes("PRIVATE"), false);
});

test("a Google Maps tap is a GA4 event and never an Ads conversion", () => {
  visit("https://www.google.com/");
  const anchor = {
    dataset: {},
    classList: Object.assign([], { contains: () => false }),
    getAttribute: () => SITE.mapsUrl,
  };
  click({ target: { closest: () => anchor } });
  assert.equal(events("google_maps_click").length, 1);
  assert.equal(events("google_maps_click")[0].page_path, "/ar");
  assert.equal(events("conversion").length, 0);
});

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

test("bootstrap excludes retired GA4 ID and queues early ai_referral_visit for Plausible", () => {
  assert.ok(!GA_MEASUREMENT_IDS.includes("G-V73K5YVK5T"));
  assert.ok(GA_MEASUREMENT_IDS.includes("G-TYPKQ6L3SB"));
  const configuredIds = bootDataLayer
    .filter(([op]) => op === "config")
    .map(([, id]) => id);
  assert.ok(configuredIds.includes("G-TYPKQ6L3SB"));
  assert.ok(configuredIds.includes(ADS_CONVERSION_ID));
  assert.ok(!configuredIds.includes("G-V73K5YVK5T"));

  assert.equal(typeof fakeWindow.plausible, "function");
  assert.equal(bootPlausibleQueue.length, 1);
  assert.equal(bootPlausibleQueue[0][0], "ai_referral_visit");
  assert.deepEqual(
    (bootPlausibleQueue[0][1] as { props: Record<string, string> }).props,
    {
      traffic_channel: "ai_referral",
      ai_platform: "chatgpt",
      landing_page: "/ar",
      referrer_host: "chatgpt.com",
      locale: "ar",
    },
  );
});

test("enhanced conversions user_data is queued before paid shop purchase conversion", () => {
  visit();
  setAdsUserData({ email: "Buyer@Example.com" });
  trackPurchase({
    orderId: "test-ec-shop",
    ref: "EC-SHOP",
    kind: "shop",
    valueQar: 200,
    shippingQar: 0,
    items: [{ item_id: "wash", item_name: "Wash", item_brand: "Briller", item_category: "shampoo", price: 200, quantity: 1 }],
  });
  const setIdx = dataLayer.findIndex(([op, key]) => op === "set" && key === "user_data");
  const convIdx = dataLayer.findIndex(([op, event]) => op === "event" && event === "conversion");
  assert.ok(setIdx >= 0, "expected gtag('set', 'user_data', ...)");
  assert.ok(convIdx > setIdx, "expected user_data to precede Ads conversion");
  assert.deepEqual(dataLayer[setIdx][2], { email: "buyer@example.com" });
});
