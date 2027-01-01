/**
 * Run with npm run test:payments.
 * With online payment switched off (src/lib/payments/switch.ts) nothing on the
 * site may offer it, in either language, whatever the server's settings say.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { CHANGES, withoutOnlinePayment } from "../src/i18n/without-online-payment.ts";
import { ONLINE_PAYMENTS_ON } from "../src/lib/payments/switch.ts";

const LOCALES = ["en", "ar"] as const;
const messages = (locale: string): Record<string, Record<string, string>> => JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));
/** Offers to pay online. What happened to earlier online payments may still be said. */
const OFFER = /SADAD|Apple Pay|Google Pay|NAPS|نابس|pay(ing)? online|online now|\b5% (off|online)|ادفع الآن|الدفع عبر الإنترنت|للدفع (الإلكتروني|إلكترونياً)/i;

test("each wording change fits its text exactly once and keeps its {figures}", () => {
  for (const locale of LOCALES) {
    const before = messages(locale), after = withoutOnlinePayment(before, locale);
    for (const [text, from] of CHANGES[locale]) {
      const [space, key] = text.split(".");
      const figures = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join();
      assert.equal(before[space][key].split(from).length - 1, 1, `${locale} ${text}: "${from}"`);
      assert.equal(figures(after[space][key]), figures(before[space][key]), `${locale} ${text}`);
    }
    assert.deepEqual(before, messages(locale), "the original texts are left alone");
  }
  const texts = (locale: "en" | "ar") => [...new Set(CHANGES[locale].map(([text]) => text))].sort();
  assert.deepEqual(texts("en"), texts("ar"), "both languages change the same texts");
});

test("without online payment no text names SADAD, and no page offers to pay online", () => {
  for (const locale of LOCALES) {
    const after = withoutOnlinePayment(messages(locale), locale);
    // Everything: these texts are in the page source even while the payment choice is hidden.
    for (const [space, texts] of Object.entries(after)) for (const [key, text] of Object.entries(texts)) {
      if (typeof text === "string") assert.doesNotMatch(text, /SADAD/i, `${locale} ${space}.${key}`);
    }
    const { Contact, Privacy, Terms, Cart, PpfInstall, Order } = after;
    const shown = { ...Contact, ...Privacy, ...Terms, howStep2: Cart.howStep2, howStep3: Cart.howStep3, cart: Cart.paymentCancelled, ppf: PpfInstall.paymentCancelled, failed: Order.failedBody };
    for (const [key, text] of Object.entries(shown)) if (typeof text === "string") assert.doesNotMatch(text, OFFER, `${locale} ${key}`);
  }
});

test("switched off: nothing is offered or started, but earlier payments can still be checked", { skip: ONLINE_PAYMENTS_ON }, async () => {
  // As on the live server, where the SADAD settings stay in place.
  Object.assign(process.env, { SADAD_MERCHANT_ID: "7326278", SADAD_SECRET_KEY: "not-the-real-key", PAYMENTS_PUBLIC: "1" });
  const { newPaymentConfig, paymentsVisibility, sadadConfig } = await import("../src/lib/payments/config.ts");
  assert.equal(paymentsVisibility(), "off");
  assert.equal(newPaymentConfig(), null);
  assert.equal(sadadConfig()?.merchantId, "7326278");

  const { FAQ, PPF_BOOKING_FAQ, PPF_MORE_FAQ } = await import("../src/data/faq.ts");
  const { ARTICLES } = await import("../src/data/articles.ts");
  const { COPY } = await import("../src/components/ppf/studio/copy.ts");
  const { EMPTY_CONTACT } = await import("../src/components/ppf/studio/booking.ts");
  const { buildLlms } = await import("../src/lib/llms.ts");
  const { PRODUCTS } = await import("../src/data/products.ts");
  const { PPF_PRICE_SEED } = await import("../src/data/ppfPriceSeed.ts");
  const llms = buildLlms({ products: PRODUCTS, ppfPrices: { rows: PPF_PRICE_SEED, launchOffer: true } });
  assert.equal(EMPTY_CONTACT.payment, "handover");
  const texts: Record<string, unknown> = {
    faq: FAQ, ppfFaq: [PPF_BOOKING_FAQ, PPF_MORE_FAQ], guides: ARTICLES,
    ...Object.fromEntries(LOCALES.map((l) => [`booked ${l}`, [COPY[l].payFixed, COPY[l].fixedHint, COPY[l].done.savedBody, COPY[l].done.steps]])),
    "llms.txt": llms.llmsTxt, "llms-full.txt": llms.llmsFullTxt,
  };
  for (const [what, text] of Object.entries(texts)) assert.doesNotMatch(JSON.stringify(text), OFFER, what);
});
