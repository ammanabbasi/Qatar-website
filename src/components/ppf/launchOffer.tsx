"use client";

/**
 * The moment the VORQN launch offer ends, in the browser. Pages are made on
 * the server and can sit open, or arrive as a copy made a minute earlier: here
 * the price changes at midnight in Doha all the same. The clock can only end
 * the offer, never start it, and the booking route has the last word.
 */

import { useEffect, useMemo, useSyncExternalStore, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LAUNCH_OFFER_ENDS_AT, launchOfferOn, type PpfPrices } from "@/data/ppfInstall";
import { formatQar } from "@/lib/pricing";

const HOUR = 60 * 60 * 1000;

/** Looks at the clock again every hour: a sleeping phone holds timers back, and none can be set further than 24 days ahead. */
function subscribe(changed: () => void) {
  let id = 0;
  const check = () => {
    window.clearTimeout(id);
    const left = LAUNCH_OFFER_ENDS_AT - Date.now();
    if (left > 0) id = window.setTimeout(check, Math.min(left, HOUR));
    else changed();
  };
  check();
  document.addEventListener("visibilitychange", check);
  return () => {
    window.clearTimeout(id);
    document.removeEventListener("visibilitychange", check);
  };
}

export const useLaunchOfferEnded = () => useSyncExternalStore(subscribe, () => !launchOfferOn(), () => false);

export function useTodaysPrices(prices: PpfPrices): PpfPrices {
  const ended = useLaunchOfferEnded();
  return useMemo(() => (prices.launchOffer && ended ? { ...prices, launchOffer: false } : prices), [prices, ended]);
}

/** Server-written content: `children` while the offer is on, `after` from the moment it ends. */
export function WhileOffer({ on, children, after = null }: { on: boolean; children: ReactNode; after?: ReactNode }) {
  const ended = useLaunchOfferEnded();
  return on && !ended ? children : after;
}

/** Fetches the page's text again once the offer is over. Twice, because the first request can still be answered with the old copy. */
export function RefreshAtOfferEnd({ on }: { on: boolean }) {
  const ended = useLaunchOfferEnded();
  const router = useRouter();
  useEffect(() => {
    if (!on || !ended) return;
    const ids = [1_000, 75_000].map((ms) => window.setTimeout(() => router.refresh(), ms));
    return () => ids.forEach((id) => window.clearTimeout(id));
  }, [on, ended, router]);
  return null;
}

/** A "from" price in server-written content: the launch price, then the regular one as soon as the offer ends. */
export function TodaysPrice({ price, locale }: { price: { priceQar: number; regularQar: number }; locale: "en" | "ar" }) {
  return formatQar(useLaunchOfferEnded() ? price.regularQar : price.priceQar, locale);
}
