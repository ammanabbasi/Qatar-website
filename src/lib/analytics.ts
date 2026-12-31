import type { CartProduct } from "@/data/cartCatalogue";
import { CONVERSION_EVENT_NAMES, sendTo } from "@/lib/ads-conversions";
import { adsUserData } from "@/lib/ads-user-data";
import { attributionEventParams } from "@/lib/attribution";
import { WHATSAPP_PHONE } from "@/lib/whatsapp";

/**
 * GA4 ecommerce events for the retail cart.
 *
 * `gtag` only exists on the production host (see src/instrumentation-client.ts),
 * so on localhost and preview deployments every call here is a no-op — the
 * same gate that keeps test traffic out of Smart Bidding.
 *
 * The WhatsApp hand-off itself is NOT reported from here: the send button is a
 * real wa.me anchor and the delegated click listener in instrumentation-client
 * reports it as `whatsapp_enquiry` (+ the Ads conversion), reading the order
 * value from the anchor's data-* attributes.
 */

export type CartEventName =
  | "add_to_cart"
  | "remove_from_cart"
  | "view_cart"
  | "begin_checkout"
  | "add_payment_info";

export type GaItem = {
  item_id: string;
  /** English name, so reports don't split one product across two locales. */
  item_name: string;
  item_brand: string;
  item_category: string;
  price?: number;
  quantity: number;
};

type WindowWithGtag = Window & { gtag?: (...args: unknown[]) => void };

export function gaItem(product: CartProduct, quantity: number): GaItem {
  return {
    item_id: product.slug,
    item_name: product.name.en,
    item_brand: product.brand,
    item_category: product.category,
    ...(product.priceQar !== undefined ? { price: product.priceQar } : {}),
    quantity,
  };
}

export function trackCartEvent(name: CartEventName, items: GaItem[]) {
  if (typeof window === "undefined" || items.length === 0) return;
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag !== "function") return;
  const value = items.reduce((sum, i) => sum + (i.price ?? 0) * i.quantity, 0);
  gtag("event", name, { ...attributionEventParams(), currency: "QAR", value, items });
}

type WindowWithPlausible = Window & {
  plausible?: (event: string, opts?: { props?: Record<string, string> }) => void;
};

/**
 * Installed-PPF booking saved — reported once the server confirms the save,
 * not on click, because the saved record IS the lead (the customer may never
 * press send in WhatsApp). The booking reference doubles as the Ads
 * transaction_id, so a retry of the same booking is counted once.
 *
 * Same production-host gate as everything else here: `gtag` only exists on
 * the real domain.
 *
 * Resolves once gtag reports the Ads conversion handed off, or after 1.2 s
 * (tag blocked, not loaded yet) — so a caller about to leave the site, for
 * SADAD's payment page, can wait instead of cancelling the ping.
 */
export function trackPpfBooking(opts: {
  ref: string;
  priceQar: number | null;
  coverage: string;
  film: string;
  body: string;
}): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const attr = attributionEventParams();
  const params = {
    ...attr,
    booking_ref: opts.ref,
    coverage: opts.coverage,
    film: opts.film,
    body_type: opts.body,
    locale: window.location.pathname.split("/")[1] || "",
    ...(opts.priceQar !== null ? { value: opts.priceQar, currency: "QAR" } : {}),
  };
  (window as WindowWithPlausible).plausible?.("ppf_booking_request", {
    props: { ...attr, coverage: opts.coverage, film: opts.film, body_type: opts.body },
  });
  return new Promise<void>((resolve) => {
    const gtag = (window as WindowWithGtag).gtag;
    const target = sendTo("ppf_booking");
    if (typeof gtag !== "function") return resolve();
    gtag("event", CONVERSION_EVENT_NAMES.ppf_booking, params);
    if (!target) return resolve();
    const timer = window.setTimeout(resolve, 1200);
    gtag("event", "conversion", {
      send_to: target,
      ...params,
      transaction_id: opts.ref,
      event_timeout: 1000,
      event_callback: () => {
        window.clearTimeout(timer);
        resolve();
      },
    });
  });
}

/**
 * Google Ads enhanced conversions (owner approved 2026-12-10). Hands the
 * customer's own email and mobile, from a lead form they are submitting, to
 * the Google tag, which hashes them (SHA-256) in the browser and attaches them
 * to the next Ads conversion on this page so Google can match it to the ad
 * click across devices. Sends nothing by itself. Disclosed in Privacy (b).
 */
export function setAdsUserData(opts: { email?: string; mobile?: string }) {
  if (typeof window === "undefined") return;
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag !== "function") return;
  const data = adsUserData(opts);
  if (data) gtag("set", "user_data", data);
}

/**
 * Every press of the PPF booking button and how it ended, so a booking that
 * never arrives can be traced to the field or the error that stopped it.
 * No personal data: only the outcome and, for a form error, the field name.
 */
export type PpfBookingAttemptOutcome =
  | "invalid"
  | "price_changed"
  | "invalid_fields"
  | "saved"
  | "not_saved"
  | "network_error";

export function trackPpfBookingAttempt(opts: { outcome: PpfBookingAttemptOutcome; field?: string; payment: string }) {
  if (typeof window === "undefined") return;
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag !== "function") return;
  gtag("event", "ppf_booking_attempt", {
    ...attributionEventParams(),
    outcome: opts.outcome,
    ...(opts.field ? { field: opts.field } : {}),
    payment: opts.payment,
    locale: window.location.pathname.split("/")[1] || "",
  });
}

/** UAE diagnostics only. Neither action confirms a sent message or a booking.
 * The existing delegated listener owns the WhatsApp click and Ads conversion.
 * Never pass draft text, car details or the destination URL to these events. */
export function trackUaePpfQuote(event: "ppf_uae_quote_start" | "ppf_uae_quote_handoff") {
  if (typeof window === "undefined") return;
  (window as WindowWithGtag).gtag?.("event", event, {
    ...attributionEventParams(),
    locale: window.location.pathname.split("/")[1],
    page_path: window.location.pathname,
  });
}

/**
 * Funnel Stage 1 — Quote started (user opens the PPF quote sheet or selects a
 * vehicle / package). Tracked separately from confirmed bookings (`ppf_booking_request`).
 */
export function trackPpfQuoteStart(opts: {
  body: string;
  coverage: string;
  film: string;
  entryPoint?: string;
}) {
  if (typeof window === "undefined") return;
  const attr = attributionEventParams();
  const locale = window.location.pathname.split("/")[1] || "";
  const params = {
    ...attr,
    body_type: opts.body,
    coverage: opts.coverage,
    film: opts.film,
    entry_point: opts.entryPoint ?? "hero_launcher",
    locale,
  };
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    gtag("event", "ppf_quote_start", params);
  }
  (window as WindowWithPlausible).plausible?.("ppf_quote_start", {
    props: {
      ...attr,
      body_type: opts.body,
      coverage: opts.coverage,
      film: opts.film,
      entry_point: opts.entryPoint ?? "hero_launcher",
    },
  });
}

/**
 * Funnel Stage 2 — Quote completed (user reaches Step 3 with a configured
 * vehicle, coverage, film, and calculated price). Tracked separately from
 * WhatsApp clicks and confirmed booking requests.
 */
export function trackPpfQuoteComplete(opts: {
  body: string;
  coverage: string;
  film: string;
  priceQar: number | null;
  isEstimate: boolean;
}) {
  if (typeof window === "undefined") return;
  const attr = attributionEventParams();
  const locale = window.location.pathname.split("/")[1] || "";
  const params = {
    ...attr,
    body_type: opts.body,
    coverage: opts.coverage,
    film: opts.film,
    quote_type: opts.isEstimate ? "estimate" : "fixed",
    locale,
    ...(opts.priceQar !== null ? { value: opts.priceQar, currency: "QAR" } : {}),
  };
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    gtag("event", "ppf_quote_complete", params);
  }
  (window as WindowWithPlausible).plausible?.("ppf_quote_complete", {
    props: {
      ...attr,
      body_type: opts.body,
      coverage: opts.coverage,
      film: opts.film,
      price_qar: opts.priceQar !== null ? String(opts.priceQar) : "custom",
    },
  });
}

/**
 * Funnel Stage 3 — WhatsApp quote handoff clicked inside the PPF configurator
 * (fast quote handoff or post-booking WhatsApp send). Tracked as a distinct
 * funnel event (`ppf_whatsapp_handoff`) so we can separate quote handoff clicks
 * from saved booking requests (`ppf_booking_request`).
 */
export function trackPpfWhatsAppHandoff(opts: {
  body: string;
  coverage: string;
  film: string;
  priceQar: number | null;
  placement: string;
  ref?: string;
}) {
  if (typeof window === "undefined") return;
  const attr = attributionEventParams();
  const locale = window.location.pathname.split("/")[1] || "";
  const params = {
    ...attr,
    body_type: opts.body,
    coverage: opts.coverage,
    film: opts.film,
    placement: opts.placement,
    ...(opts.ref ? { booking_ref: opts.ref } : {}),
    locale,
    ...(opts.priceQar !== null ? { value: opts.priceQar, currency: "QAR" } : {}),
  };
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    gtag("event", "ppf_whatsapp_handoff", params);
  }
  (window as WindowWithPlausible).plausible?.("ppf_whatsapp_handoff", {
    props: {
      ...attr,
      body_type: opts.body,
      coverage: opts.coverage,
      film: opts.film,
      placement: opts.placement,
    },
  });
}


/**
 * Online payment confirmed by SADAD — GA4's standard `purchase`, sent from
 * the order page once per order (the order id is the transaction_id, so a
 * reload never counts twice). Same production-host gate as everything else
 * here, so sandbox tests on localhost report nothing.
 *
 * A paid SHOP order also reports the Ads cart-order conversion that a
 * WhatsApp cart order reports, with the same value basis (items, without
 * delivery) and the cart reference as transaction_id — so Smart Bidding keeps
 * seeing cart orders now that most are paid online, and a cart both paid and
 * sent on WhatsApp counts once. A PPF booking was already counted when it was
 * booked, so its payment adds no second conversion.
 */
export function trackPurchase(opts: {
  orderId: string;
  ref: string;
  kind: "shop" | "ppf";
  valueQar: number;
  shippingQar: number;
  items: GaItem[];
}) {
  if (typeof window === "undefined") return;
  const key = `abk_purchase_${opts.orderId}`;
  try {
    if (window.localStorage.getItem(key)) return;
    window.localStorage.setItem(key, "1");
  } catch {
    // Storage blocked: GA4 still dedupes on transaction_id.
  }
  const attr = attributionEventParams();
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    // GA4 purchase value excludes shipping. Allocate the actual shop
    // discount across the catalogue prices, leaving paid PPF items alone.
    const value = Math.round((opts.valueQar - opts.shippingQar) * 100) / 100;
    const subtotal = opts.items.reduce((sum, item) => sum + (item.price ?? 0) * item.quantity, 0);
    const items = opts.kind === "shop" && subtotal > value
      ? opts.items.map((item) => {
          const unit = item.price ?? 0;
          // Keep fractional dirhams per unit (e.g. 2.50 less 15% is
          // 2.125), then round only the order total to two places.
          const price = Number(((unit * value) / subtotal).toFixed(6));
          return { ...item, price, discount: Number((unit - price).toFixed(6)) };
        })
      : opts.items;
    gtag("event", "purchase", {
      ...attr,
      transaction_id: opts.orderId,
      value,
      shipping: opts.shippingQar,
      currency: "QAR",
      order_kind: opts.kind,
      items,
    });
    const target = opts.kind === "shop" ? sendTo("cart_order") : null;
    if (target) {
      gtag("event", "conversion", {
        send_to: target,
        ...attr,
        value,
        currency: "QAR",
        transaction_id: opts.ref,
        placement: "online_payment",
      });
    }
  }
  (window as WindowWithPlausible).plausible?.("purchase", {
    props: { ...attr, order_kind: opts.kind },
  });
}

/**
 * Wholesale dealer application submitted on /[locale]/b2b/dealer-application.
 * Reports `dealer_enquiry` to GA4, the primary Google Ads conversion action
 * (`ABK — Wholesale Dealer Application`), and Plausible.
 */
export function trackDealerEnquiry(opts: {
  businessType: string;
  estimatedVolume: string;
  priorityBrands: string[];
  locale: string;
}) {
  if (typeof window === "undefined") return;
  const attr = attributionEventParams();
  const params = {
    ...attr,
    business_type: opts.businessType,
    estimated_volume: opts.estimatedVolume,
    brands: opts.priorityBrands.join(", ").slice(0, 120),
    audience: "b2b",
    locale: opts.locale,
    value: 200,
    currency: "QAR",
  };
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    gtag("event", CONVERSION_EVENT_NAMES.dealer_enquiry, params);
    const target = sendTo("dealer_enquiry");
    if (target) {
      gtag("event", "conversion", {
        send_to: target,
        ...params,
      });
    }
  }
  (window as WindowWithPlausible).plausible?.("dealer_enquiry", {
    props: {
      ...attr,
      business_type: opts.businessType,
      estimated_volume: opts.estimatedVolume,
      locale: opts.locale,
    },
  });
}


/**
 * The reserve form opens WhatsApp itself (no anchor click for the delegated
 * listener to see), so it reports the same WhatsApp enquiry here. The same
 * transaction id goes on the form's "Open WhatsApp" link, so a tap on it
 * after this is counted once by Ads. Never pass the name or mobile.
 *
 * Resolves once gtag reports the conversion handed off, or after 1.2 s.
 */
export function trackReserveWhatsApp(opts: { product: string; transactionId: string }): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  const locale = window.location.pathname.split("/")[1] || "";
  (window as WindowWithPlausible).plausible?.("whatsapp_click", {
    props: { audience: "b2c", product: opts.product },
  });
  return new Promise<void>((resolve) => {
    const gtag = (window as WindowWithGtag).gtag;
    if (typeof gtag !== "function") return resolve();
    const params = {
      ...attributionEventParams(),
      link_url: `https://wa.me/${WHATSAPP_PHONE}`,
      page_path: window.location.pathname,
      placement: "reserve",
      order_ref: opts.transactionId,
      audience: "b2c",
      product: opts.product,
      ...(locale === "en" || locale === "ar" ? { locale } : {}),
    };
    gtag("event", CONVERSION_EVENT_NAMES.whatsapp, params);
    const target = sendTo("whatsapp");
    if (!target) return resolve();
    const timer = window.setTimeout(resolve, 1200);
    gtag("event", "conversion", {
      send_to: target,
      ...params,
      transaction_id: opts.transactionId,
      event_timeout: 1000,
      event_callback: () => {
        window.clearTimeout(timer);
        resolve();
      },
    });
  });
}

/**
 * A wholesale inquiry form was opened. The send itself is the wa.me anchor
 * in the form, reported by the delegated listener in instrumentation-client
 * (`whatsapp_enquiry` + the Ads conversion), so opens vs sends shows how many
 * buyers stop at the company / address / quantity questions.
 */
export function trackWholesaleFormOpen(opts: { placement: string; product?: string }) {
  if (typeof window === "undefined") return;
  const locale = window.location.pathname.split("/")[1] || "";
  const props: Record<string, string> = {
    placement: opts.placement,
    audience: "b2b",
    ...(opts.product ? { product: opts.product } : {}),
    ...(locale === "en" || locale === "ar" ? { locale } : {}),
  };
  const gtag = (window as WindowWithGtag).gtag;
  if (typeof gtag === "function") {
    gtag("event", "wholesale_form_open", { ...attributionEventParams(), ...props, page_path: window.location.pathname });
  }
  (window as WindowWithPlausible).plausible?.("wholesale_form_open", { props });
}
