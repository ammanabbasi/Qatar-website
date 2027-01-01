import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatQar } from "@/lib/pricing";

/**
 * The VORQN launch discount, in its own red so it is the first thing seen next
 * to a price. Callers show these only while the offer is on.
 */
type Props = { locale: "en" | "ar"; className?: string };

/** "20% off", beside a launch price. */
export function LaunchTag({ locale, large = false, className = "" }: Props & { large?: boolean }) {
  return (
    <span className={`inline-block bg-(--color-offer) font-bold whitespace-nowrap text-white ${large ? "rounded-lg px-3 py-1 text-body-lg" : "rounded-md px-1.5 py-0.5 text-caption"} ${className}`}>
      {OFFER_TEXT[locale].off}
    </span>
  );
}

/** What the launch price takes off the regular one, in riyals. */
export function LaunchSaving({ locale, price, dark = false }: Props & { price: { priceQar: number | null; regularQar: number | null }; dark?: boolean }) {
  return (
    <span className={`inline-block rounded-md px-2 py-0.5 text-footnote font-bold whitespace-nowrap ${dark ? "bg-white text-(--color-offer)" : "bg-(--color-offer)/10 text-(--color-offer)"}`}>
      {OFFER_TEXT[locale].save(formatQar(price.regularQar! - price.priceQar!, locale))}
    </span>
  );
}

/** The offer on its own line: how much, on what and until when. */
export function LaunchBanner({ locale, large = false, className = "" }: Props & { large?: boolean }) {
  const { off, name, until } = OFFER_TEXT[locale];
  return (
    <p className={`flex w-fit max-w-full items-center gap-2.5 rounded-xl bg-(--color-offer) px-3.5 py-2.5 text-white ${large ? "sm:gap-4 sm:px-5 sm:py-3.5" : ""} ${className}`}>
      <strong className={`text-title leading-none font-bold whitespace-nowrap ${large ? "sm:text-headline sm:leading-none" : ""}`}>{off}</strong>
      <span className={`border-s border-white/45 ps-2.5 text-footnote leading-snug ${large ? "sm:ps-4 sm:text-body sm:leading-snug" : ""}`}>
        <b className="block font-semibold">{name}</b> {until}
      </span>
    </p>
  );
}
