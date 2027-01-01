"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ComponentType } from "react";
import { useLocale, useTranslations } from "next-intl";
import { AlertIcon, ChevronIcon, CloseIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { useHydrated } from "@/lib/cart";
import { PpfHero } from "./PpfHero";
import { PpfVehicleSearch } from "./PpfVehicleSearch";
import { PpfCoverage } from "./PpfCoverage";
import { modelFor } from "./studio/models";
import {
  BODY_TYPES,
  COVERAGES,
  DEFAULT_FILM,
  PARTS,
  filmName,
  filmOf,
  isCoverage,
  isFilm,
  isVehicleBodySelection,
  makeBookingRef,
  ppfOnlinePriceQar,
  type BodyType,
  type CoverageKey,
  type FilmKey,
  type PpfPrices,
  type VehicleBodySelection,
} from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { formatQar } from "@/lib/pricing";
import { buildPpfBookingWhatsAppUrl, buildPpfCustomOfferWhatsAppUrl, buildPpfEnquiryWhatsAppUrl } from "@/lib/whatsapp";
import {
  setAdsUserData,
  trackPpfBooking,
  trackPpfBookingAttempt,
  trackPpfQuoteComplete,
  trackPpfQuoteStart,
  trackPpfWhatsAppHandoff,
} from "@/lib/analytics";
import { readBookingAttribution } from "@/lib/attribution";
import type { PaymentsVisibility } from "@/lib/payments/config";
import { orderRequestSignal, submitToSadad, useOnlinePayments, type SadadFormPayload } from "@/lib/payments/client";
import { EMPTY_CONTACT, type BookingResult, type Contact, type Problem, type Step, type StudioProps } from "./studio/booking";
import { bodyOf, carFrom, carName, confirmedPrice, readCar, settle, type Quote, type StudioCar } from "./studio/selection";
import { useTodaysPrices } from "./launchOffer";

type L = "en" | "ar";
type Opening = {
  /** A car typed on the page that we don't list. It starts a new quote. */
  car?: StudioCar;
  /** A size from the page, or "custom" for a car the customer can't find. */
  body?: VehicleBodySelection;
  coverage?: CoverageKey;
  film?: FilmKey;
  /** Start with no panels picked. */
  fresh?: boolean;
};

const noopSubscribe = () => () => {};
/** Matches the modal-out animation in globals.css. */
const CLOSE_MS = 260;
const FRESH: Quote = { car: null, coverage: "full-body", picked: new Set(), film: DEFAULT_FILM };

/** The quote window is its own download; the 3D car inside it is another. */
const loadStudio = () => import("./studio/PpfStudio").then((m) => m.PpfStudio);

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** Where the browser's Back button stands: outside the window, or on one of its two screens. */
const sheetEntry = () => (window.history.state as { ppfSheet?: Step } | null)?.ppfSheet;

/**
 * The page's own controls (car search, package comparison, sticky bar) and the
 * quote window they open. What the customer chose lives here, outside the
 * window, so closing and reopening picks up exactly where they left off.
 */
export function PpfConfigurator({ ppfPrices: pagePrices, payments = "off" }: { ppfPrices: PpfPrices; payments?: PaymentsVisibility }) {
  const t = useTranslations("PpfInstall");
  const locale = useLocale() as L;
  const qar = (n: number) => formatQar(n, locale);
  const hydrated = useHydrated();
  const onlineOffered = useOnlinePayments(payments);
  /** The booking route's own prices, once it has said that this page's are out of date. */
  const [newerPrices, setNewerPrices] = useState<PpfPrices | null>(null);
  const ppfPrices = useTodaysPrices(newerPrices ?? pagePrices);
  // SADAD sends a customer who cancels on its page back here with ?payment=cancelled.
  const paymentCancelled = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("payment") === "cancelled",
    () => false,
  );

  const [quote, setQuote] = useState<Quote>(FRESH);
  const [contact, setContact] = useState<Contact>(EMPTY_CONTACT);
  const [open, setOpen] = useState(false);
  const [opened, setOpened] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<Step>("build");
  const [carQuery, setCarQuery] = useState("");
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [result, setResult] = useState<BookingResult | null>(null);
  const [Studio, setStudio] = useState<ComponentType<StudioProps> | null>(null);
  const [studioFailed, setStudioFailed] = useState(false);
  // The state above drives the button; this ref stops a second submit in the
  // moment before React re-renders with it.
  const sendingRef = useRef(false);
  const startedAt = useRef(0);
  const quoteStartTracked = useRef(false);
  const quoteCompleteTrackedKey = useRef("");
  const launcherRef = useRef<HTMLFieldSetElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeTimer = useRef(0);

  const { car, film } = quote;
  const { coverage, parts, price: quoted } = settle(ppfPrices, quote);
  // A saved booking shows the price the server booked it at.
  const price = confirmedPrice(quoted, result?.priceQar, result?.regularQar);
  const body = bodyOf(car);
  const priceQar = "qar" in price ? price.qar : null;

  // The launch offer can end while the form is being filled in: the new price must not go unnoticed.
  const [offerSeen, setOfferSeen] = useState(ppfPrices.launchOffer);
  if (offerSeen !== ppfPrices.launchOffer) {
    setOfferSeen(ppfPrices.launchOffer);
    if (open && step === "details" && !result && !sending && !problem && filmOf(film)?.brand === "VORQN") setProblem({ kind: "offer_ended", ref: makeBookingRef() });
  }

  useEffect(() => {
    startedAt.current = Date.now();
  }, []);

  // ── the window's code ───────────────────────────────────────────────────
  const fetchStudio = useCallback(() => {
    setStudioFailed(false);
    loadStudio().then((component) => setStudio(() => component), () => setStudioFailed(true));
  }, []);
  // Fetched once the page has settled, so the first tap opens at once.
  useEffect(() => {
    const fetch = () => void loadStudio().catch(() => {});
    const idle = () => {
      if ("requestIdleCallback" in window) window.requestIdleCallback(fetch, { timeout: 4000 });
      else setTimeout(fetch, 1500);
    };
    if (document.readyState === "complete") idle();
    else window.addEventListener("load", idle, { once: true });
    return () => window.removeEventListener("load", idle);
  }, []);

  // The sticky actions appear only after the last comparison control scrolls away.
  useEffect(() => {
    const el = launcherRef.current;
    if (!el) return;
    let frame = 0;
    const check = () => {
      frame = 0;
      setShowStickyBar(el.getBoundingClientRect().bottom < 0);
    };
    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(check);
    };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    schedule();
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  useEffect(() => {
    const active = showStickyBar && !open;
    if (active) document.documentElement.dataset.stickyCta = "on";
    else delete document.documentElement.dataset.stickyCta;
    return () => {
      delete document.documentElement.dataset.stickyCta;
    };
  }, [showStickyBar, open]);

  // ── open / close ────────────────────────────────────────────────────────
  const animateClose = useCallback(() => {
    if (closeTimer.current) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = 0;
      setClosing(false);
      setOpen(false);
    }, reducedMotion() ? 0 : CLOSE_MS);
  }, []);

  const requestClose = useCallback(() => {
    const at = sheetEntry();
    if (at) window.history.go(at === "details" ? -2 : -1);
    else animateClose();
  }, [animateClose]);

  const goTo = useCallback((next: Step) => {
    if (next === "details") {
      window.history.pushState({ ppfSheet: "details" }, "");
      setStep("details");
    } else if (sheetEntry() === "details") window.history.back();
    else setStep("build");
  }, []);

  const openSheet = useCallback(
    (entryPoint: string, preset?: Opening) => {
      const next: Quote = { ...quote };
      if (preset && (!result || preset.car)) {
        if (preset.car) next.car = preset.car;
        else if (preset.body === "custom") {
          // "My car isn't listed": ask for it, unless they already typed one.
          if (quote.car?.shape) next.car = null;
        } else if (preset.body && preset.body !== body) next.car = { shape: preset.body, make: "", model: "" };
        if (preset.coverage) next.coverage = preset.coverage;
        if (preset.film) next.film = preset.film;
        if (preset.fresh && quote.coverage !== "custom") next.picked = new Set();
        setQuote(next);
        setStep("build");
      }
      if (!quoteStartTracked.current) {
        quoteStartTracked.current = true;
        trackPpfQuoteStart({ body: preset?.body === "custom" ? "custom" : bodyOf(next.car) ?? "unselected", coverage: next.coverage, film: next.film, entryPoint });
      }
      if (open) return;
      if (!Studio) fetchStudio();
      window.history.pushState({ ppfSheet: "build" }, "");
      if (step === "details" && !preset && !result) window.history.pushState({ ppfSheet: "details" }, "");
      setOpen(true);
      setOpened(true);
    },
    [quote, result, body, open, step, Studio, fetchStudio],
  );

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    const onPop = () => {
      const at = sheetEntry();
      if (!at) animateClose();
      // A finished booking has no form to go back to.
      else if (result) window.history.back();
      else setStep(at);
    };
    window.addEventListener("popstate", onPop);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("popstate", onPop);
    };
  }, [open, result, animateClose]);

  // Any "#quote" or "#quote-custom" link on the page opens the window;
  // links in the price table carry data-ppf-body / data-ppf-coverage / data-ppf-film.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#quote"], a[href="#quote-custom"]');
      if (!a) return;
      e.preventDefault();
      const attrBody = a.getAttribute("data-ppf-body");
      const attrCoverage = a.getAttribute("data-ppf-coverage");
      const wanted = a.getAttribute("data-ppf-film");
      const attrFilm = wanted === "ultimate" ? "pro-plus" : wanted;
      const preset: Opening = {
        coverage: isCoverage(attrCoverage) ? attrCoverage : undefined,
        film: isFilm(attrFilm) ? attrFilm : undefined,
      };
      if (a.getAttribute("href") === "#quote-custom") openSheet("page_custom_link", { ...preset, body: "custom" });
      else if (isVehicleBodySelection(attrBody)) openSheet("price_table_cell", { ...preset, body: attrBody });
      else openSheet("page_anchor", preset.coverage || preset.film ? preset : undefined);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [openSheet]);

  // Film pages pass a finish and the homepage passes a coverage choice.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get("coverage");
    const wanted = params.get("film") === "ultimate" ? "pro-plus" : params.get("film");
    const preset: Opening = {
      coverage: isCoverage(requested) ? requested : undefined,
      film: isFilm(wanted) ? wanted : undefined,
    };
    const hash = window.location.hash;
    const deepLink = hash === "#quote" || hash === "#quote-custom";
    if (!preset.film && !deepLink) return;
    const id = window.setTimeout(() => {
      // Auto-opened quotes (ad sitelinks, product pages) are tagged apart from
      // clicks, so ppf_quote_start counts can be read per intent.
      if (hash === "#quote-custom") openSheet("deep_link_custom", { ...preset, body: "custom" });
      else if (deepLink) openSheet("deep_link", preset);
      else setQuote((q) => ({ ...q, film: preset.film! }));
    }, 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Back from SADAD's page via the browser's back button restores this page
  // from the back/forward cache with the submit button still busy.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (!e.persisted) return;
      sendingRef.current = false;
      setSending(false);
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  // Funnel stage 2: the customer reached the form with a configured quote.
  useEffect(() => {
    if (!open || step !== "details" || !body || result) return;
    const key = `${body}|${coverage}|${film}|${priceQar ?? "custom"}`;
    if (quoteCompleteTrackedKey.current === key) return;
    quoteCompleteTrackedKey.current = key;
    trackPpfQuoteComplete({ body, coverage, film, priceQar, isEstimate: price.kind === "estimate" });
  }, [open, step, body, coverage, film, priceQar, price.kind, result]);

  // ── the page's own choices ──────────────────────────────────────────────
  function startOver() {
    setResult(null);
    setProblem(null);
    setStep("build");
    startedAt.current = Date.now();
    quoteStartTracked.current = false;
    quoteCompleteTrackedKey.current = "";
    setOpened(open);
    // The finished form's history entry must not sit behind a fresh quote.
    if (sheetEntry() === "details") window.history.back();
  }
  // Choosing a car on the page compares all three packages for it.
  function compareFor(next: StudioCar) {
    if (result) startOver();
    setQuote((q) => ({ ...q, car: next, coverage: "full-body", film: DEFAULT_FILM }));
  }
  function showComparison() {
    const section = document.getElementById("coverage");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ behavior: reducedMotion() ? "instant" : "smooth" });
  }

  // ── WhatsApp ────────────────────────────────────────────────────────────
  const names = {
    coverage: COVERAGES.find((c) => c.key === coverage)!.name[locale],
    film: filmName(film)[locale],
    parts: coverage === "custom" ? PARTS.filter((p) => parts.includes(p.key)).map((p) => p.name[locale]) : [],
    body: body === "custom" ? t("customCarBadge") : BODY_TYPES.find((b) => b.key === body)?.name[locale] ?? "",
  };
  // Staff see from the message itself that it is the launch price, and what the job costs without it.
  const offer = "regular" in price && price.regular ? OFFER_TEXT[locale].then(`${price.kind === "range" ? `${t("from")} ` : ""}${qar(price.regular)}`) : undefined;
  const range = price.kind === "range" ? t("priceRange", { min: qar(price.min), max: qar(price.max) }) : undefined;
  const firmPrice = priceQar === null ? undefined : `${price.kind === "estimate" ? (locale === "ar" ? "تقديري " : "Est. ") : ""}${qar(priceQar)}`;
  const vehicle = [contact.year, carName(car)].filter(Boolean).join(" ");
  const quoteHref = buildPpfCustomOfferWhatsAppUrl({
    locale,
    vehicle: vehicle || names.body || undefined,
    coverage: names.coverage,
    parts: names.parts,
    film: names.film,
    warrantyYears: filmOf(film)!.warrantyYears,
    fixedPrice: firmPrice,
    priceRange: body === "custom" ? range : undefined,
    offer,
  });
  const bookingHref = (ref: string) =>
    buildPpfBookingWhatsAppUrl({
      locale,
      ref,
      vehicle,
      bodyType: names.body,
      coverage: names.coverage,
      parts: names.parts,
      film: names.film,
      price: firmPrice ?? (range && `${t("customCarBadge")} (${range})`),
      offer,
      preferredDate: contact.date || undefined,
      name: contact.name.trim(),
    });
  const onWhatsApp = (placement: string, ref?: string) =>
    trackPpfWhatsAppHandoff({ body: body ?? "unselected", coverage, film, priceQar, placement, ...(ref && { ref }) });

  // ── booking ─────────────────────────────────────────────────────────────
  // Paying online needs a firm price: fixed packages only, never estimates.
  const payNow = onlineOffered && price.kind === "fixed" && contact.payment === "online";

  async function submit(booked: StudioCar, year: string) {
    // A booking already on its way (or leaving for SADAD) must not go twice.
    if (sendingRef.current || !body) return;
    sendingRef.current = true;
    setSending(true);
    setProblem(null);
    const payment = payNow ? "online" : "handover";
    // Paying online now takes 5% off (PPF_ONLINE_DISCOUNT_PERCENT); the server charges the same.
    const charged = payNow && priceQar !== null ? ppfOnlinePriceQar(priceQar) : priceQar;
    // Before any conversion can fire: the saved booking below, or a WhatsApp
    // hand-off from the confirmation or error screen.
    setAdsUserData({ email: contact.email, mobile: contact.mobile });
    let next: BookingResult;
    let sadad: SadadFormPayload | null = null;
    let confirmed = false;
    try {
      const res = await fetch("/api/ppf-booking", {
        method: "POST",
        // Past the limit the booking screen falls back to WhatsApp (catch below).
        signal: orderRequestSignal(),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          body,
          coverage,
          parts: coverage === "custom" ? parts : [],
          film,
          locale,
          make: booked.make,
          model: booked.model,
          year: year ? Number(year) : "",
          existingFilm: contact.condition || t("existingNone"),
          preferredDate: contact.date,
          name: contact.name.trim(),
          mobile: contact.mobile,
          email: contact.email.trim(),
          notes: contact.notes,
          consent: contact.consent,
          website: contact.website,
          startedAt: startedAt.current,
          // Measured on this device's clock alone, so a phone set fast or slow still counts as a person.
          elapsedMs: Date.now() - startedAt.current,
          payment,
          // The price this page shows; a change in between, or the end of the launch offer, is caught server-side.
          ...(charged !== null && { expectedPriceQar: charged }),
          ...readBookingAttribution(),
        }),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean; ref?: string; priceQar?: number | null; regularQar?: number | null; error?: string; ppfPrices?: PpfPrices;
        payment?: "online" | "handover"; sadad?: SadadFormPayload; paymentUnavailable?: boolean;
      };
      // Fixable on this form: keep the customer's answers instead of failing the booking.
      if (out.error === "price_changed" || out.error === "invalid_fields") {
        trackPpfBookingAttempt({ outcome: out.error, payment });
        sendingRef.current = false;
        setSending(false);
        if (out.ppfPrices) {
          setNewerPrices(out.ppfPrices);
          setOfferSeen(out.ppfPrices.launchOffer);
        }
        // The server's clock is the one that counts, so it can end the offer before this device does.
        const offerEnded = ppfPrices.launchOffer && out.ppfPrices?.launchOffer === false;
        setProblem({ kind: offerEnded ? "offer_ended" : out.error, ref: makeBookingRef() });
        return;
      }
      next = { saved: Boolean(out.ok), ref: out.ref ?? makeBookingRef(), paymentUnavailable: Boolean(out.paymentUnavailable) };
      if (out.ok && out.payment === "online" && out.sadad) sadad = out.sadad;
      // Real saves return the server quote (null for a custom offer).
      // The anti-spam acknowledgement deliberately has no quote.
      confirmed = next.saved && Boolean(out.ref) && out.priceQar !== undefined;
      if (confirmed) Object.assign(next, { priceQar: out.priceQar, regularQar: out.regularQar });
      if (confirmed || !next.saved) {
        trackPpfBookingAttempt({
          outcome: next.saved ? "saved" : "not_saved",
          ...(!next.saved && { field: out.error ?? `http_${res.status}` }),
          payment,
        });
      }
    } catch {
      next = { saved: false, ref: makeBookingRef() };
      trackPpfBookingAttempt({ outcome: "network_error", payment });
    }
    if (confirmed) {
      const reported = trackPpfBooking({ ref: next.ref, priceQar: sadad ? charged : next.priceQar ?? null, coverage, film, body });
      // Leaving for SADAD at once can cancel the Ads conversion ping: let it go out first (1.2 s at most).
      if (sadad) await reported;
    }
    if (sadad) {
      try {
        // The browser leaves for SADAD's payment page; the button stays busy until it does.
        submitToSadad(sadad);
        return;
      } catch {
        next = { ...next, paymentUnavailable: true };
      }
    }
    sendingRef.current = false;
    setSending(false);
    setResult(next);
  }

  // ── page ────────────────────────────────────────────────────────────────
  const started = car !== null && opened && !result;
  const resumeLabel = result ? t("launchViewBooking", { ref: result.ref }) : t("launchResume");

  return (
    <div className="scroll-mt-24">
      {/* On a cold load the server-rendered search can be visible before its
          handlers attach. Never accept a query or price selection in that gap. */}
      <fieldset
        ref={launcherRef}
        aria-labelledby="ppf-title"
        disabled={!hydrated}
        aria-busy={!hydrated}
        className="min-w-0 [&_:disabled]:cursor-progress"
      >
        <PpfHero locale={locale} ppfPrices={ppfPrices} body={body} vehicle={carName(car)}>
          {paymentCancelled ? (
            <p role="status" className="mb-4 flex items-start gap-2 rounded-xl bg-white/10 p-3 text-footnote">
              <AlertIcon className="mt-0.5 h-4 w-4 shrink-0 text-(--color-brand)" />
              {t("paymentCancelled")}
            </p>
          ) : null}
          <PpfVehicleSearch
            variant="hero"
            locale={locale}
            query={carQuery}
            onQueryChange={setCarQuery}
            onSelect={(entry, typed) => {
              compareFor(carFrom(entry, typed ?? carQuery, locale));
              setCarQuery("");
              window.requestAnimationFrame(showComparison);
            }}
            onCustom={(raw) => {
              setCarQuery("");
              if (result) startOver();
              openSheet("car_search_custom", { car: readCar(raw, locale), coverage: "full-body", film: DEFAULT_FILM });
            }}
            onBrowse={showComparison}
          />
          {result || started ? (
            <button
              type="button"
              className="mt-2 inline-flex min-h-11 items-center gap-2 text-footnote font-semibold text-(--color-brand) hover:underline"
              onClick={() => openSheet("hero_resume")}
            >
              {resumeLabel}
              <ChevronIcon className="size-4 rtl:-scale-x-100" />
            </button>
          ) : null}
        </PpfHero>
        <div id="packages" className="scroll-mt-14">
          <PpfCoverage
            locale={locale}
            ppfPrices={ppfPrices}
            body={body}
            vehicle={carName(car)}
            model={modelFor(car ?? { shape: "sedan", make: "", model: "" })}
            onBodyChange={(size: BodyType) => compareFor({ shape: size, make: "", model: "" })}
            onChoose={(key) => openSheet("hero_package", { coverage: key, film: DEFAULT_FILM })}
            onCustom={() => openSheet("hero_panels", { coverage: "custom", film: DEFAULT_FILM, fresh: true })}
            onUnknown={() => openSheet("hero_custom_row", { body: "custom", coverage: "full-body", film: DEFAULT_FILM })}
          />
        </div>
      </fieldset>

      <dialog
        ref={dialogRef}
        className="ppf-sheet"
        aria-label={t("sheetTitle")}
        data-closing={closing ? "" : undefined}
        onCancel={(e) => {
          e.preventDefault();
          requestClose();
        }}
      >
        {Studio ? (
          <Studio
            locale={locale} ppfPrices={ppfPrices} active={open} quote={quote} onQuote={(patch) => setQuote((q) => ({ ...q, ...patch }))}
            contact={contact} onContact={(patch) => setContact((c) => ({ ...c, ...patch }))}
            step={step} onStep={goTo} onlinePayment={onlineOffered}
            sending={sending} problem={problem} result={result}
            onSubmit={submit} onInvalid={(field) => trackPpfBookingAttempt({ outcome: "invalid", field, payment: payNow ? "online" : "handover" })}
            onStartOver={startOver} onClose={requestClose}
            quoteHref={quoteHref} bookingHref={bookingHref} onWhatsApp={onWhatsApp}
          />
        ) : open ? (
          <div className="flex h-full flex-col bg-[#1c1f23] text-white">
            <button type="button" onClick={requestClose} aria-label={t("close")} className="m-2 grid size-11 self-end place-items-center rounded-full bg-black/35">
              <CloseIcon className="size-5" />
            </button>
            {studioFailed ? (
              <div role="alert" className="m-auto flex max-w-sm flex-col items-center gap-4 p-6 text-center">
                <p>{t("windowFailed")}</p>
                <button type="button" onClick={fetchStudio} className={buttonClasses("primary", "lg")}>{t("tryAgain")}</button>
                <a href={quoteHref} target="_blank" rel="noopener noreferrer" data-placement="ppf_quote_build" onClick={() => onWhatsApp("ppf_quote_build")} className="plausible-event-name=whatsapp_click plausible-event-audience=b2c inline-flex min-h-11 items-center gap-2 font-semibold underline">
                  <WhatsAppIcon className="size-5" />
                  {t("heroWhatsApp")}
                </a>
              </div>
            ) : <p role="status" className="m-auto pb-24 text-footnote text-white/75">{t("opening")}</p>}
          </div>
        ) : null}
      </dialog>

      {/* Keep help and the quote action in one reachable bar below the comparison. */}
      {showStickyBar && !open ? (
        <div className="cart-sticky fixed inset-x-0 bottom-0 z-30 border-t border-(--color-border-soft) bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
          <div className="mx-auto flex max-w-xl items-center gap-3">
            <a
              href={started ? quoteHref : buildPpfEnquiryWhatsAppUrl(locale)}
              target="_blank"
              rel="noopener noreferrer"
              data-placement="ppf_sticky"
              className="plausible-event-name=whatsapp_click plausible-event-audience=b2c inline-flex min-h-11 items-center gap-1.5 px-1 text-footnote font-semibold"
            >
              <WhatsAppIcon className="size-5 text-[#11783d]" />
              {locale === "ar" ? "واتساب" : "WhatsApp"}
            </a>
            <button
              type="button"
              onClick={() => openSheet("sticky_quote")}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-(--color-brand) px-2 py-2 text-footnote font-semibold text-(--color-ink)"
            >
              {result || started ? resumeLabel : t("stickyCtaQuote")}
              <ChevronIcon className="size-3.5 shrink-0 rtl:-scale-x-100" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
