import { useEffect, useId, useRef, useState, type FormEvent, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { AlertIcon, CheckIcon, ChevronIcon } from "@/components/ui/Icons";
import { ppfOnlinePriceQar } from "@/data/ppfInstall";
import { TERMS_PPF_PATH } from "@/data/ppfEvidence";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { LaunchTag } from "../LaunchTag";
import { isEmail, normaliseQatarMobile, toLatinDigits } from "@/lib/payments/validate";
import { formatQar } from "@/lib/pricing";
import { COPY } from "./copy";
import { carName, readCar, sameJob, type StudioPrice } from "./selection";
import { WhatsApp } from "./WhatsApp";
import type { StudioProps } from "./booking";
import styles from "./PpfStudio.module.css";

type FieldName = "name" | "mobile" | "car" | "email" | "year" | "consent";
const ORDER: FieldName[] = ["name", "mobile", "car", "email", "year", "consent"];

const inTwoDays = () => {
  const d = new Date();
  d.setDate(d.getDate() + 2);
  return d.toISOString().slice(0, 10);
};

/** The one form: who you are, how you pay, and anything else you want to add. */
export function Details({ locale, ppfPrices, quote, onQuote, contact: v, onContact, sending, problem, onSubmit, onInvalid, quoteHref, bookingHref, onWhatsApp, summary, price, priceText, canPayOnline, heading, onEdit, onSay }: {
  summary: string; price: StudioPrice; priceText: string; canPayOnline: boolean;
  heading: RefObject<HTMLHeadingElement | null>; onEdit: () => void; onSay: (text: string) => void;
} & Pick<StudioProps, "locale" | "ppfPrices" | "quote" | "onQuote" | "contact" | "onContact" | "sending" | "problem" | "onSubmit" | "onInvalid" | "quoteHref" | "bookingHref" | "onWhatsApp">) {
  const t = COPY[locale];
  const uid = useId();
  const form = useRef<HTMLFormElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  const car = quote.car!;
  // Chosen by type: ask for the car itself, and keep asking while this form is open.
  const [askCar] = useState(!carName(car));
  const [tried, setTried] = useState(false);
  const [left, setLeft] = useState<Partial<Record<FieldName, boolean>>>({});
  /** The typed car as last read, and when it last changed the price. */
  const [typed, setTyped] = useState({ text: "", message: "", movedAt: 0 });
  const [more, setMore] = useState(Boolean(v.date || v.notes || v.year || v.condition));

  const online = canPayOnline && v.payment === "online";
  const full = "qar" in price ? price.qar : undefined;
  const errors: Partial<Record<FieldName, string>> = {};
  if (v.name.trim().length < 2) errors.name = t.errRequired;
  if (!normaliseQatarMobile(v.mobile)) errors.mobile = v.mobile.trim() ? t.errMobile : t.errRequired;
  if (askCar && v.car.trim().length < 2) errors.car = t.errRequired;
  if (v.email.trim() ? !isEmail(v.email.trim()) : online) errors.email = v.email.trim() ? t.errEmail : t.errRequired;
  if (v.year && (Number(v.year) < 1990 || Number(v.year) > new Date().getFullYear() + 1)) errors.year = t.errYear;
  if (!v.consent) errors.consent = t.errConsent;
  const shown = (k: FieldName) => ((tried || left[k]) ? errors[k] : undefined);

  // Once per problem: scrolling on every render would pull the customer off the field they are fixing.
  useEffect(() => {
    if (problem) alert.current?.scrollIntoView({ block: "center" });
  }, [problem]);

  // A typed car can belong to another price class, or have other panels: say so, never charge it silently.
  function settleCar(at: number) {
    const { year: written, ...known } = readCar(v.car, locale);
    if (!askCar || !carName(known)) return { car, year: v.year, moved: false };
    const next = { ...known, shape: known.shape ?? car.shape };
    const moved = !sameJob(ppfPrices, quote, { ...quote, car: next });
    const message = moved ? t.repriced(carName(next)) : typed.message;
    if (moved) onSay(message);
    setTyped({ text: v.car, message, movedAt: moved ? at : typed.movedAt });
    onQuote({ car: next });
    // Whichever was typed last: the year beside the car's name, or the one in its own field.
    const year = written && v.car !== typed.text ? written : v.year;
    if (year !== v.year) onContact({ year });
    return { car: next, year, moved };
  }
  function submit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    setTried(true);
    // Enter in the car field gets here before the field is left.
    const settled = settleCar(e.timeStamp);
    const first = ORDER.find((k) => errors[k]);
    // Tapping this button leaves the car field first: a price that changed in that same tap hasn't been seen yet.
    const unseen = settled.moved || (typed.movedAt > 0 && e.timeStamp - typed.movedAt < 1000);
    if (!first && !unseen) return onSubmit(settled.car, settled.year);
    if (unseen) setTyped((was) => ({ ...was, movedAt: 0 }));
    if (first) {
      onInvalid(first);
      onSay(t.errForm);
      if (first === "year" || (first === "email" && !online)) setMore(true);
    }
    requestAnimationFrame(() => {
      const stop = form.current?.querySelector<HTMLElement>(`[name="${first ?? "car"}"]`);
      stop?.focus({ preventScroll: true });
      stop?.scrollIntoView({ block: "center" });
    });
  }
  // A phone's "next" key is Enter, which would submit a half-filled form.
  function onKeyDown(e: KeyboardEvent) {
    const at = e.target;
    if (e.key !== "Enter" || !(at instanceof HTMLInputElement) || !["next", "done"].includes(at.enterKeyHint)) return;
    if (!window.matchMedia("(pointer: coarse)").matches) return;
    e.preventDefault();
    const fields = [...form.current!.querySelectorAll<HTMLInputElement>("input[name=name], input[name=mobile], input[name=car], input[name=email]")];
    const next = at.enterKeyHint === "next" && fields[fields.indexOf(at) + 1];
    if (next) next.focus();
    else at.blur();
  }
  function switchPayment(e: MouseEvent) {
    // As in submit: a tap that also changed the price shows the new one first.
    if (typed.movedAt > 0 && e.timeStamp - typed.movedAt < 1000) {
      setTyped((was) => ({ ...was, movedAt: 0 }));
      form.current?.querySelector('[name="car"]')?.scrollIntoView({ block: "center" });
      return;
    }
    onContact({ payment: online ? "handover" : "online" });
    onSay(online ? `${t.payLater}: ${formatQar(full!, locale)}` : `${t.payNow}: ${formatQar(ppfOnlinePriceQar(full!), locale)}`);
  }
  const field = (k: Exclude<FieldName, "consent">, label: string, hint: string, props: InputHTMLAttributes<HTMLInputElement> & { required?: boolean }) => (
    <div className={styles.field} data-bad={Boolean(shown(k))}>
      <label htmlFor={`${uid}-${k}`}>{label}</label>
      <input
        id={`${uid}-${k}`} name={k} value={v[k]} onChange={(e) => onContact({ [k]: e.currentTarget.value })}
        aria-invalid={Boolean(shown(k))} aria-describedby={shown(k) || hint ? `${uid}-${k}-hint` : undefined}
        {...props}
        onBlur={(e) => { if (e.currentTarget.value) setLeft({ ...left, [k]: true }); props.onBlur?.(e); }}
      />
      {(shown(k) || hint) && <p id={`${uid}-${k}-hint`}>{shown(k) ?? hint}</p>}
    </div>
  );
  const email = (label: string) =>
    field("email", label, "", { type: "email", inputMode: "email", autoComplete: "email", dir: "ltr", maxLength: 120, required: online });

  return (
    <form ref={form} className={styles.form} noValidate onSubmit={submit} onKeyDown={onKeyDown}>
      <h1 ref={heading} tabIndex={-1}>{t.detailsTitle}</h1>
      <button type="button" className={styles.car} onClick={onEdit}>
        <span>
          <strong>{summary}</strong>
          <small><bdi>{carName(car) || t.shapes[car.shape!]}</bdi>{locale === "ar" ? "، " : ", "}{priceText}</small>
        </span>
        <em>{t.change}</em>
      </button>

      {field("name", t.name, "", { autoComplete: "name", enterKeyHint: "next", maxLength: 80, required: true })}
      {field("mobile", t.mobile, t.mobileHint, { type: "tel", inputMode: "tel", autoComplete: "tel", dir: "ltr", enterKeyHint: askCar || online ? "next" : "done", maxLength: 20, required: true })}
      {askCar && field("car", t.carField, typed.message || t.carFieldHint, { autoComplete: "off", dir: "auto", maxLength: 120, required: true, onBlur: (e) => settleCar(e.timeStamp) })}

      {canPayOnline && full !== undefined ? (
        <fieldset className={styles.pay}>
          <legend>{t.payTitle}</legend>
          {(["online", "handover"] as const).map((key) => (
            <label key={key}>
              <input type="radio" name={`${uid}-pay`} checked={v.payment === key} onChange={() => onContact({ payment: key })} />
              <span><strong>{key === "online" ? t.payNow : t.payLater}</strong><small>{key === "online" ? t.payNowHint : t.payLaterHint}</small></span>
              <span className={styles.amount}>
                <strong>{formatQar(key === "online" ? ppfOnlinePriceQar(full) : full, locale)}</strong>
                {key === "online" && <small>{t.save(formatQar(full - ppfOnlinePriceQar(full), locale))}</small>}
              </span>
            </label>
          ))}
        </fieldset>
      ) : <p className={styles.line}>{price.kind === "ask" ? t.payAsk : price.kind === "fixed" ? t.payFixed : t.payEstimate}</p>}
      {"regular" in price && price.regular && <p className={styles.line}><LaunchTag locale={locale} className="me-1" /> {OFFER_TEXT[locale].full(formatQar(price.regular, locale))}</p>}
      {online && email(t.email)}

      <details className={styles.more} open={more} onToggle={(e) => setMore(e.currentTarget.open)}>
        <summary>{t.more}<ChevronIcon className="size-4" /></summary>
        <div className={styles.field}>
          <label htmlFor={`${uid}-date`}>{t.date}</label>
          <input id={`${uid}-date`} type="date" min={inTwoDays()} value={v.date} aria-describedby={`${uid}-date-hint`} onChange={(e) => onContact({ date: e.currentTarget.value })} />
          <p id={`${uid}-date-hint`}>{t.dateHint}</p>
        </div>
        <div className={styles.field}>
          <label htmlFor={`${uid}-cond`}>{t.condition}</label>
          <select id={`${uid}-cond`} value={v.condition || t.conditions[0]} onChange={(e) => onContact({ condition: e.currentTarget.value })}>
            {t.conditions.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>
        {field("year", t.year, t.yearHint, { inputMode: "numeric", autoComplete: "off", dir: "ltr", maxLength: 4, onChange: (e) => onContact({ year: toLatinDigits(e.currentTarget.value).replace(/\D/g, "").slice(0, 4) }) })}
        {!online && email(t.emailOptional)}
        <div className={styles.field}>
          <label htmlFor={`${uid}-notes`}>{t.notes}</label>
          <textarea id={`${uid}-notes`} rows={2} maxLength={500} placeholder={t.notesHint} value={v.notes} onChange={(e) => onContact({ notes: e.currentTarget.value })} />
        </div>
      </details>

      {/* No URL-like name or label: browsers and password managers autofill those (it cost a real lead on another site). */}
      <div aria-hidden="true" className={styles.trap}>
        <label htmlFor="ppf-hp-leave-empty">Leave this field empty</label>
        <input id="ppf-hp-leave-empty" tabIndex={-1} autoComplete="off" value={v.website} onChange={(e) => onContact({ website: e.currentTarget.value })} />
      </div>

      <div className={styles.consent} data-bad={Boolean(shown("consent"))}>
        <label>
          <input
            type="checkbox" name="consent" checked={v.consent} required aria-invalid={Boolean(shown("consent"))}
            aria-describedby={shown("consent") ? `${uid}-consent-hint` : undefined} onChange={(e) => onContact({ consent: e.currentTarget.checked })}
          />
          <span>{t.consent}</span>
        </label>
        {shown("consent") && <p id={`${uid}-consent-hint`}>{t.errConsent}</p>}
      </div>
      <ul className={styles.terms}>
        {t.terms.map((line) => <li key={line}><CheckIcon className="size-4" />{line}</li>)}
        <li><a href={`/${locale}${TERMS_PPF_PATH}`} target="_blank" rel="noopener">{t.termsLink}</a></li>
      </ul>

      {problem && (
        <div role="alert" className={styles.problem} ref={alert}>
          <p><AlertIcon className="size-5" />{t.problem[problem.kind](priceText)}</p>
          {/* If the form can't take the booking (e.g. a stale page keeps hitting a price change), WhatsApp can. */}
          <WhatsApp href={bookingHref(problem.ref)} placement="ppf_booking_form_error" bookingRef={problem.ref} priceQar={full} onOpen={onWhatsApp} className={styles.wayOut}>
            {t.viaWhatsApp}
          </WhatsApp>
        </div>
      )}

      <div className={styles.submit}>
        <WhatsApp href={quoteHref} placement="ppf_quote_details" label={t.whatsapp} onOpen={onWhatsApp} className={styles.chat} />
        <button type="submit" className={styles.go} aria-disabled={sending}>
          {sending ? (online ? t.opening : t.sending)
            : online && full !== undefined ? t.submitPay(formatQar(ppfOnlinePriceQar(full), locale))
              : price.kind === "ask" ? t.submitAsk : t.submitLater}
        </button>
        {/* On a phone the payment choice has scrolled away by now, so the button above alone would read as "pay now or leave". */}
        {canPayOnline && full !== undefined && (
          <button type="button" className={styles.swap} disabled={sending} onClick={switchPayment}>
            {online ? t.payLaterInstead : t.payNowInstead}
            <small>{online ? formatQar(full, locale) : t.save(formatQar(full - ppfOnlinePriceQar(full), locale))}</small>
          </button>
        )}
      </div>
    </form>
  );
}
