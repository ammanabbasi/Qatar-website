import { CheckIcon } from "@/components/ui/Icons";
import { COPY } from "./copy";
import { WhatsApp } from "./WhatsApp";
import type { BookingResult, StudioProps } from "./booking";
import styles from "./PpfStudio.module.css";

export function Result({ locale, result, summary, car, covered, price, offer, priceQar, heading, bookingHref, onWhatsApp, onStartOver }: {
  result: BookingResult; summary: string; car: string; covered: string; price: string; offer?: string; priceQar?: number;
  heading: React.RefObject<HTMLHeadingElement | null>;
} & Pick<StudioProps, "locale" | "bookingHref" | "onWhatsApp" | "onStartOver">) {
  const t = COPY[locale].done;
  const { saved, ref } = result;
  return (
    <div className={styles.done}>
      <span className={styles.seal} data-saved={saved} aria-hidden="true">{saved ? <CheckIcon className="size-7" /> : "!"}</span>
      <h1 ref={heading} tabIndex={-1}>{saved ? t.saved : t.failed}</h1>
      <p role="status">{saved ? t.savedBody : t.failedBody}</p>
      {saved && result.paymentUnavailable && <p className={styles.snap}>{t.noOnline}</p>}
      <WhatsApp
        href={bookingHref(ref)} placement={saved ? "ppf_booking_confirmed" : "ppf_booking_not_saved"}
        bookingRef={ref} priceQar={priceQar} onOpen={onWhatsApp} className={styles.send}
      >
        {t.send}
      </WhatsApp>
      <dl className={styles.receipt}>
        <div><dt>{t.ref}</dt><dd dir="ltr">{ref}</dd></div>
        <div><dt><bdi>{car}</bdi></dt><dd>{summary}</dd></div>
        <div><dt>{t.covered}</dt><dd>{covered}</dd></div>
        <div><dt>{COPY[locale].priceLabel}</dt><dd>{price}{offer && <small>{offer}</small>}</dd></div>
      </dl>
      <h2>{t.next}</h2>
      <ol>{t.steps.map((s) => <li key={s}>{s}</li>)}</ol>
      <button type="button" className={styles.again} onClick={onStartOver}>{t.again}</button>
    </div>
  );
}
