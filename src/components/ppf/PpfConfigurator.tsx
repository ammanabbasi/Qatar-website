"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import swatches from "./PpfFilmChoice.module.css";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useHydrated } from "@/lib/cart";
import { Button, buttonClasses } from "@/components/ui/Button";
import { AlertIcon, CheckIcon, ChevronIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { PpfHero } from "./PpfHero";
import { PpfVehicleSearch } from "./PpfVehicleSearch";
import { PpfCoverage } from "./PpfCoverage";
import { CarDiagram } from "./CarDiagram";
import {
  BODY_TYPES,
  COVERAGES,
  CUSTOM_MINIMUM_QAR,
  FILMS,
  PARTS,
  PART_KEYS,
  PRESET_PARTS,
  isCoverage,
  isFilm,
  isVehicleBodySelection,
  makeBookingRef,
  quotePpf,
  quotePpfRange,
  type BodyType,
  type CoverageKey,
  type FilmKey,
  type PartKey,
  type VehicleBodySelection,
  PPF_ONLINE_DISCOUNT_PERCENT,
  ppfOnlinePriceQar,
} from "@/data/ppfInstall";
import {
  resolveCarModelName,
  matchQatarCar,
  matchFullQatarCar,
  splitCarQuery,
  type QatarCarEntry,
} from "@/data/qatarCars";
import { formatNumber, formatPercent, formatQar } from "@/lib/pricing";
import {
  buildPpfBookingWhatsAppUrl,
  buildPpfCustomOfferWhatsAppUrl,
  buildPpfEnquiryWhatsAppUrl,
} from "@/lib/whatsapp";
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
import { isEmail, normaliseQatarMobile, toLatinDigits } from "@/lib/payments/validate";

type L = "en" | "ar";
type PayChoice = "online" | "handover";

const noopSubscribe = () => () => {};
type Step = 0 | 1 | 2 | 3;
const STEP_KEYS = ["stepVehicle", "stepCoverage", "stepFilm", "stepDetails"] as const;
const QUICK_YEARS = ["2026", "2025", "2024", "2023"] as const;

type FieldKey = "make" | "model" | "year" | "name" | "mobile" | "email" | "preferredDate" | "consent";
type Form = {
  make: string;
  model: string;
  year: string;
  existingFilm: string;
  preferredDate: string;
  name: string;
  mobile: string;
  email: string;
  notes: string;
  consent: boolean;
  website: string; // honeypot
};

type Result = {
  saved: boolean;
  ref: string;
  /** The customer chose to pay now, but online payment couldn't start: saved as pay at handover. */
  paymentUnavailable?: boolean;
};

const EXISTING = ["existingNone", "existingPpf", "existingWrap", "existingRepaint", "existingUnsure"] as const;
const DURATION: Record<CoverageKey, string> = {
  "front-end": "durationFrontEnd",
  "full-front": "durationFullFront",
  "full-body": "durationFullBody",
  "custom": "durationCustom",
};
const FORM_FIELDS: FieldKey[] = ["make", "model", "year", "name", "mobile", "email", "consent"];
/** Matches the sheet-down / modal-out animations in globals.css. */
const CLOSE_MS = 260;

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function todayPlus(days: number) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

function BodyIcon({ body, className = "h-10 w-auto" }: { body: BodyType; className?: string }) {
  const d = {
    sedan: "M6 30 L14 30 Q16 24 22 24 Q28 24 30 30 L66 30 Q68 24 74 24 Q80 24 82 30 L92 30 L92 24 Q90 19 78 17 L62 9 Q56 6 44 6 L34 7 Q26 9 20 16 L10 18 Q6 20 6 24 Z",
    suv: "M6 30 L14 30 Q16 23 22 23 Q28 23 30 30 L66 30 Q68 23 74 23 Q80 23 82 30 L92 30 L92 20 Q91 15 84 14 L72 5 Q68 3 58 3 L28 3 Q22 3 18 8 L10 15 Q6 17 6 21 Z",
    "large-suv": "M4 30 L13 30 Q15 22 22 22 Q29 22 31 30 L65 30 Q67 22 74 22 Q81 22 83 30 L94 30 L94 16 Q93 12 88 11 L80 2 L26 2 Q20 2 17 6 L8 13 Q4 15 4 19 Z",
  }[body];
  return (
    <svg viewBox="0 0 98 36" aria-hidden className={className}>
      <path d={d} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="22" cy="30" r="4.5" fill="var(--color-surface)" stroke="currentColor" strokeWidth="1.6" />
      <circle cx="74" cy="30" r="4.5" fill="var(--color-surface)" stroke="currentColor" strokeWidth="1.6" />
    </svg>
  );
}

function CustomCarIcon({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" aria-hidden className={className} fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 18.5h20v-3.2c0-1.1-.7-2.1-1.8-2.4l-2.7-.8-2.1-3.3A2.4 2.4 0 0 0 15.4 7.7H9.8c-.9 0-1.7.5-2.1 1.2L5.8 12l-1 .4c-.5.2-.8.7-.8 1.3v4.8Z" />
      <circle cx="8.5" cy="18.5" r="2.2" fill="var(--color-surface)" />
      <circle cx="19.5" cy="18.5" r="2.2" fill="var(--color-surface)" />
      <path d="M21 4.5v3M19.5 6h3" stroke="var(--color-brand-deep)" strokeWidth="2" />
    </svg>
  );
}

function Field({
  id,
  label,
  required,
  optionalLabel,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  required?: boolean;
  optionalLabel?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-footnote font-semibold text-(--color-text)">
        {label}
        {required ? <span aria-hidden className="ms-0.5 text-(--color-danger)">*</span> : null}
        {optionalLabel ? (
          <span className="ms-1.5 font-normal text-(--color-text-subtle)">({optionalLabel})</span>
        ) : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-caption font-medium text-(--color-danger)">
          {error}
        </p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-caption text-(--color-text-muted)">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

const plainBorder = "border-(--color-border) focus-visible:border-(--color-brand-deep)";

const inputCls =
  "h-12 w-full rounded-xl border bg-(--color-surface) px-3.5 text-body text-(--color-text) transition-colors duration-150 placeholder:text-(--color-text-subtle) hover:border-(--color-text-subtle) focus-visible:outline-2 focus-visible:outline-offset-0 disabled:opacity-50";

const optionCls = (active: boolean) =>
  `relative flex w-full items-center gap-4 rounded-xl border bg-(--color-surface) p-4 text-start transition-[border-color,background-color,box-shadow,transform] duration-150 ease-soft active:scale-[0.985] ${
    active
      ? "border-(--color-brand) bg-(--color-brand)/[0.07] shadow-[inset_0_0_0_1px_var(--color-brand)]"
      : "border-(--color-border) hover:border-(--color-text-subtle)"
  }`;

/** Milliseconds since `start` on this device's own clock (called from the submit handler only). */
function msSince(start: number): number {
  return Date.now() - start;
}

/**
 * The comparison and quote sheet share vehicle and price state. The
 * four steps run in a native <dialog> — a full-height bottom sheet on phones
 * (drag the handle down, or press Back, to close) and a centred modal on
 * larger screens. Quote state lives here, outside the dialog, so closing and
 * reopening picks up exactly where the customer left off.
 */
export function PpfConfigurator({ payments = "off" }: { payments?: PaymentsVisibility }) {
  const t = useTranslations("PpfInstall");
  const locale = useLocale() as L;
  const qar = (n: number) => formatQar(n, locale);
  const hydrated = useHydrated();
  const onlineOffered = useOnlinePayments(payments);
  const [payment, setPayment] = useState<PayChoice>("online");
  // SADAD sends a customer who cancels on its page back here with ?payment=cancelled.
  const paymentCancelled = useSyncExternalStore(
    noopSubscribe,
    () => new URLSearchParams(window.location.search).get("payment") === "cancelled",
    () => false,
  );
  /**
   * A reply the customer can usually fix on this form (changed price, rejected
   * field), with a booking reference for the WhatsApp way out when they can't.
   */
  const [submitError, setSubmitError] = useState<{ message: string; ref: string } | null>(null);
  const submitErrorRef = useRef<HTMLDivElement>(null);

  const [open, setOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [step, setStep] = useState<Step>(0);
  const [dir, setDir] = useState<1 | -1>(1);
  const [body, setBody] = useState<VehicleBodySelection | null>(null);
  const [coverage, setCoverage] = useState<CoverageKey>("full-body");
  const [parts, setParts] = useState<Set<PartKey>>(new Set());
  const [film, setFilm] = useState<FilmKey>("pro");
  const [carQuery, setCarQuery] = useState("");
  const [customStepError, setCustomStepError] = useState(false);
  const [showPanels, setShowPanels] = useState(false);
  const [showOptionalDetails, setShowOptionalDetails] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [announce, setAnnounce] = useState("");
  const [form, setForm] = useState<Form>({
    make: "",
    model: "",
    year: "",
    existingFilm: "existingNone",
    preferredDate: "",
    name: "",
    mobile: "",
    email: "",
    notes: "",
    consent: false,
    website: "",
  });
  const [touched, setTouched] = useState<Partial<Record<FieldKey, boolean>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [sending, setSending] = useState(false);
  // The state above drives the spinner; this ref stops a second submit (Enter
  // in a field) in the moment before React re-renders with it.
  const sendingRef = useRef(false);
  const [result, setResult] = useState<Result | null>(null);
  const startedAt = useRef(0);
  const quoteStartTracked = useRef(false);
  const quoteCompleteTrackedKey = useRef("");
  const launcherRef = useRef<HTMLFieldSetElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const customMakeRef = useRef<HTMLInputElement>(null);
  const customPanelRef = useRef<HTMLDivElement>(null);
  const closeTimer = useRef(0);
  const drag = useRef<{ y: number; dy: number; t: number } | null>(null);

  useEffect(() => {
    startedAt.current = Date.now();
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
  const finishClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    const d = dialogRef.current;
    if (d) d.style.translate = "";
    setClosing(false);
    setOpen(false);
  }, []);

  const animateClose = useCallback(() => {
    if (closeTimer.current) return;
    setClosing(true);
    closeTimer.current = window.setTimeout(() => {
      closeTimer.current = 0;
      finishClose();
    }, prefersReducedMotion() ? 0 : CLOSE_MS);
  }, [finishClose]);

  const requestClose = useCallback(() => {
    if ((window.history.state as { ppfSheet?: boolean } | null)?.ppfSheet) window.history.back();
    else animateClose();
  }, [animateClose]);

  const clearVehicle = useCallback(() => {
    setForm((f) => ({ ...f, make: "", model: "", year: "", existingFilm: "existingNone" }));
    setCarQuery("");
    setCustomStepError(false);
  }, []);

  const openSheet = useCallback(
    (
      preset?: VehicleBodySelection,
      targetStep?: Step,
      presetCoverage?: CoverageKey,
      entryPoint = "hero_launcher",
      presetFilm?: FilmKey,
    ) => {
      const nextCoverage = presetCoverage ?? coverage;
      // A finish link can reopen a custom quote before any panels are picked.
      const initialStep = targetStep === 2 && nextCoverage === "custom" && !parts.size ? 1 : targetStep;
      if (!result) {
        if (presetFilm) setFilm(presetFilm);
        if (presetCoverage) {
          setCoverage(presetCoverage);
          setShowPanels(presetCoverage === "custom");
        }
        if (preset) {
          if (preset !== body && entryPoint !== "car_search_custom") clearVehicle();
          setBody(preset);
          setDir(1);
          setStep(initialStep ?? (preset === "custom" ? 0 : 1));
        } else if (targetStep !== undefined || presetFilm || presetCoverage) {
          setStep(body ? (initialStep ?? 1) : 0);
        }
      }
      if (!quoteStartTracked.current) {
        quoteStartTracked.current = true;
        trackPpfQuoteStart({
          body: preset ?? body ?? "unselected",
          coverage: nextCoverage,
          film: presetFilm ?? film,
          entryPoint,
        });
      }
      if (open) return;
      window.history.pushState({ ppfSheet: true }, "");
      setOpen(true);
    },
    [open, result, clearVehicle, coverage, body, film, parts.size],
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
    const onPop = () => animateClose();
    window.addEventListener("popstate", onPop);
    return () => {
      html.style.overflow = prev;
      window.removeEventListener("popstate", onPop);
    };
  }, [open, animateClose]);

  // Any "#quote" or "#quote-custom" link on the page opens the sheet;
  // links in the price table carry data-ppf-body / data-ppf-coverage / data-ppf-film.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href="#quote"], a[href="#quote-custom"]');
      if (!a) return;
      e.preventDefault();
      const href = a.getAttribute("href");
      const attrBody = a.getAttribute("data-ppf-body");
      const attrCov = a.getAttribute("data-ppf-coverage");
      let attrFilm = a.getAttribute("data-ppf-film");
      if (attrFilm === "ultimate") attrFilm = "pro-plus";
      const validCov = isCoverage(attrCov) ? attrCov : undefined;
      const validFilm = isFilm(attrFilm) ? attrFilm : undefined;
      if (href === "#quote-custom") {
        openSheet("custom", 0, validCov, "page_custom_link", validFilm);
      } else if (isVehicleBodySelection(attrBody)) {
        openSheet(attrBody, validFilm ? 2 : 1, validCov, "price_table_cell", validFilm);
      } else {
        openSheet(undefined, validFilm ? 2 : undefined, validCov, "page_anchor", validFilm);
      }
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [openSheet]);

  // Film pages pass a finish and the homepage passes a coverage choice.
  // Always confirm the customer's vehicle before showing a personalised price.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requestedCoverage = params.get("coverage");
    const linkedCoverage = isCoverage(requestedCoverage) ? requestedCoverage : undefined;
    let wanted = params.get("film");
    if (wanted === "ultimate") wanted = "pro-plus";
    const hash = window.location.hash;
    const deepLink = hash === "#quote" || hash === "#quote-custom";
    if (!isFilm(wanted) && !deepLink) return;
    const id = window.setTimeout(() => {
      const linkedFilm = isFilm(wanted) ? wanted : undefined;
      if (!deepLink && linkedFilm) setFilm(linkedFilm);
      // Auto-opened sheets (ad sitelinks, product pages) are tagged apart from
      // clicks, so ppf_quote_start counts can be read per intent.
      if (hash === "#quote-custom") openSheet("custom", 0, linkedCoverage, "deep_link_custom", linkedFilm);
      else if (deepLink) openSheet(undefined, 0, linkedCoverage, "deep_link", linkedFilm);
    }, 350);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // New step or result: back to the top of the sheet, focus its heading.
  const viewKey = `${step}|${result?.ref ?? ""}`;
  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: 0 });
    headingRef.current?.focus({ preventScroll: true });
  }, [viewKey, open]);

  // Scroll the Custom Offer panel into view smoothly when selected in Step 0
  useEffect(() => {
    if (open && step === 0 && body === "custom") {
      const id = window.setTimeout(() => {
        customPanelRef.current?.scrollIntoView({
          behavior: prefersReducedMotion() ? "auto" : "smooth",
          block: "nearest",
        });
      }, 80);
      return () => window.clearTimeout(id);
    }
  }, [open, step, body]);

  // ── drag the sheet down to dismiss (phones only) ─────────────────────────
  function onDragStart(e: ReactPointerEvent) {
    if (window.matchMedia("(min-width: 40rem)").matches) return;
    if ((e.target as HTMLElement).closest("button")) return;
    drag.current = { y: e.clientY, dy: 0, t: performance.now() };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onDragMove(e: ReactPointerEvent) {
    const g = drag.current;
    const d = dialogRef.current;
    if (!g || !d) return;
    g.dy = Math.max(0, e.clientY - g.y);
    d.style.transition = "none";
    d.style.translate = `0 ${g.dy}px`;
  }
  function onDragEnd() {
    const g = drag.current;
    const d = dialogRef.current;
    drag.current = null;
    if (!g || !d) return;
    const velocity = g.dy / Math.max(1, performance.now() - g.t);
    d.style.transition = "translate 240ms var(--ease-sheet)";
    if (g.dy > 120 || velocity > 0.6) {
      d.style.translate = "0 100%";
      if ((window.history.state as { ppfSheet?: boolean } | null)?.ppfSheet) {
        // Pop our history entry; the popstate close is skipped by the timer guard.
        closeTimer.current = window.setTimeout(() => {
          closeTimer.current = 0;
          finishClose();
        }, 240);
        window.history.back();
      } else {
        closeTimer.current = window.setTimeout(() => {
          closeTimer.current = 0;
          finishClose();
        }, 240);
      }
    } else {
      d.style.translate = "";
    }
  }

  // ── smart car search & custom offer helpers ─────────────────────────────
  const detectedFromCustomForm = useMemo(() => {
    const combined = `${form.make} ${form.model}`.trim();
    if (combined.length < 2) return null;
    return matchQatarCar(combined);
  }, [form.make, form.model]);

  function selectMatchedCar(entry: QatarCarEntry, overrideModel?: string) {
    const resolved = resolveCarModelName(entry, overrideModel ?? carQuery, locale);
    if (result) startOver();
    setForm((f) => ({
      ...f,
      ...resolved,
      ...(f.make === resolved.make && f.model === resolved.model ? {} : { year: "", existingFilm: "existingNone" }),
    }));
    setCarQuery("");
    setCustomStepError(false);
    setBody(entry.body);
    if (open) {
      setDir(1);
      setStep(1);
    } else {
      setStep(0);
      setCoverage("full-body");
      setFilm("pro");
      window.requestAnimationFrame(showComparison);
    }
  }

  function selectCustomFromQuery(raw: string) {
    const { make, model } = splitCarQuery(raw, locale);
    setForm((f) => ({ ...f, make, model, year: "", existingFilm: "existingNone" }));
    setCarQuery("");
    setCustomStepError(false);
    if (open) {
      setBody("custom");
      setDir(1);
      setStep(0);
    } else {
      openSheet("custom", 0, "full-body", "car_search_custom", "pro");
    }
  }

  // ── quote ───────────────────────────────────────────────────────────────
  const selectedParts: Set<PartKey> = useMemo(() => {
    if (coverage === "custom") return parts;
    return new Set(PRESET_PARTS[coverage]);
  }, [coverage, parts]);

  const quote = useMemo(
    () =>
      body
        ? quotePpf({ body, coverage, parts: [...parts], film })
        : { priceQar: null, isEstimate: false },
    [body, coverage, parts, film],
  );

  const quoteRange = useMemo(
    () =>
      body === "custom"
        ? quotePpfRange({ coverage, parts: [...parts], film })
        : null,
    [body, coverage, parts, film],
  );

  // Paying online needs a firm price: fixed packages only, never estimates.
  const fixedPrice = body !== null && body !== "custom" && quote.priceQar !== null && !quote.isEstimate;
  const payNow = onlineOffered && fixedPrice && payment === "online";
  // Paying online now takes 5% off (PPF_ONLINE_DISCOUNT_PERCENT); the server charges the same.
  const onlinePriceQar = quote.priceQar !== null ? ppfOnlinePriceQar(quote.priceQar) : null;
  const onlinePercent = formatPercent(PPF_ONLINE_DISCOUNT_PERCENT, locale);

  // Back from SADAD's page via the browser's back button restores the sheet
  // from the back/forward cache with the submit button still spinning.
  useEffect(() => {
    const onShow = (e: PageTransitionEvent) => {
      if (e.persisted) {
        sendingRef.current = false;
        setSending(false);
      }
    };
    window.addEventListener("pageshow", onShow);
    return () => window.removeEventListener("pageshow", onShow);
  }, []);

  const bodyInfo = BODY_TYPES.find((b) => b.key === body);
  const coverageInfo = COVERAGES.find((c) => c.key === coverage)!;
  const filmInfo = FILMS.find((f) => f.key === film)!;
  const partNames = coverage === "custom" ? PARTS.filter((p) => parts.has(p.key)).map((p) => p.name[locale]) : [];

  const shortCarName = [form.make.trim(), form.model.trim()].filter(Boolean).join(" ");
  const fullCarName = [form.year.trim(), form.make.trim(), form.model.trim()].filter(Boolean).join(" ");

  const canAdvance =
    (step === 0 && body !== null && (body !== "custom" || Boolean(shortCarName))) ||
    (step === 1 && (coverage !== "custom" || parts.size > 0)) ||
    (step === 2 && (coverage !== "custom" || parts.size > 0));

  const go = (next: Step) => {
    if (step === 0 && next > 0 && body === "custom" && !shortCarName) {
      setCustomStepError(true);
      customMakeRef.current?.focus();
      return;
    }
    setCustomStepError(false);
    setDir(next > step ? 1 : -1);
    setStep(next);
  };

  // ── validation (on blur, and everything on submit) ──
  const maxYear = new Date().getFullYear() + 1;
  function errorFor(k: FieldKey): string | undefined {
    const v = form;
    switch (k) {
      case "make":
        return v.make.trim().length < 1 && v.model.trim().length < 1 ? t("errRequired") : undefined;
      case "model":
        return v.model.trim().length < 1 && v.make.trim().length < 1 ? t("errRequired") : undefined;
      case "name":
        return v.name.trim().length < 2 ? t("errRequired") : undefined;
      case "year": {
        if (!v.year.trim()) return undefined;
        const y = Number(v.year);
        return !Number.isInteger(y) || y < 1990 || y > maxYear ? t("errYear", { max: maxYear }) : undefined;
      }
      case "mobile":
        // Same rule as the booking route, Arabic-keyboard digits included.
        return normaliseQatarMobile(v.mobile) ? undefined : t("errMobile");
      case "email":
        // SADAD emails the payment receipt, so paying now needs an address.
        if (payNow && !v.email.trim()) return t("emailRequiredForPay");
        // Same rule as the booking route (src/lib/payments/validate.ts).
        return v.email.trim() && !isEmail(v.email.trim()) ? t("errEmail") : undefined;
      case "preferredDate":
        return undefined;
      case "consent":
        return v.consent ? undefined : t("errConsent");
    }
  }
  const shownError = (k: FieldKey) => (touched[k] || submitted ? errorFor(k) : undefined);
  const set = <K extends keyof Form>(k: K, val: Form[K]) => setForm((f) => ({ ...f, [k]: val }));
  const blur = (k: FieldKey) => () => setTouched((s) => ({ ...s, [k]: true }));
  const aria = (k: FieldKey, hasHint = false) => {
    const err = shownError(k);
    // The visual asterisk is aria-hidden and the form is noValidate, so say it here.
    const required = (["make", "model", "name", "mobile", "consent"] as FieldKey[]).includes(k) || (k === "email" && payNow);
    return {
      "aria-required": required ? true : undefined,
      "aria-invalid": err ? true : undefined,
      "aria-describedby": err ? `ppf-${k}-error` : hasHint ? `ppf-${k}-hint` : undefined,
    };
  };
  const borderFor = (k: FieldKey) =>
    shownError(k)
      ? "border-(--color-danger) focus-visible:border-(--color-danger) focus-visible:outline-(--color-danger)"
      : plainBorder;

  // Tapping a panel (diagram or list) always lands in "Choose parts": from a
  // preset it seeds the selection with that preset's panels, then toggles.
  function togglePart(p: PartKey) {
    const next = new Set(selectedParts);
    const wasOn = next.has(p);
    if (wasOn) next.delete(p);
    else next.add(p);
    setCoverage("custom");
    setShowPanels(true);
    setParts(next);
    const name = PARTS.find((x) => x.key === p)?.name[locale] ?? p;
    setAnnounce(t(wasOn ? "partRemoved" : "partAdded", { part: name }));
  }

  function handleOptionKey(event: ReactKeyboardEvent<HTMLDivElement>) {
    if (!(event.target instanceof HTMLButtonElement) || event.target.getAttribute("role") !== "radio") return;
    const options = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    const index = options.indexOf(event.target);
    let next;
    switch (event.key) {
      case "ArrowDown": next = index + 1; break;
      case "ArrowUp": next = index - 1; break;
      case "ArrowRight": next = index + (locale === "ar" ? -1 : 1); break;
      case "ArrowLeft": next = index + (locale === "ar" ? 1 : -1); break;
      case "Home": next = 0; break;
      case "End": next = options.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const selected = options[(next + options.length) % options.length];
    selected.focus();
    selected.click();
  }

  function chooseCoverage(c: CoverageKey) {
    // "Choose parts" keeps whatever is lit, so the customer edits from there.
    if (c === "custom") setParts(new Set(selectedParts));
    setShowPanels(c === "custom");
    setCoverage(c);
  }

  function setAllParts(all: boolean) {
    setCoverage("custom");
    setShowPanels(true);
    setParts(all ? new Set(PART_KEYS) : new Set());
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    // A booking already on its way (or leaving for SADAD) must not go twice.
    if (sendingRef.current) return;
    setSubmitted(true);
    const paymentLabel = payNow ? "online" : "handover";
    const firstBad = FORM_FIELDS.find((k) => errorFor(k));
    if (firstBad) {
      trackPpfBookingAttempt({ outcome: "invalid", field: firstBad, payment: paymentLabel });
      if (firstBad === "email" || firstBad === "preferredDate") {
        setShowOptionalDetails(true);
      }
      window.setTimeout(() => {
        const el = document.getElementById(`ppf-${firstBad}`);
        el?.focus();
        el?.scrollIntoView({ block: "center", behavior: prefersReducedMotion() ? "auto" : "smooth" });
      }, 40);
      return;
    }
    if (!body) return;
    sendingRef.current = true;
    setSending(true);
    setSubmitError(null);
    // Before any conversion can fire: the saved booking below, or a WhatsApp
    // hand-off from the confirmation or error screen.
    setAdsUserData({ email: form.email, mobile: form.mobile });
    const payload = {
      body,
      coverage,
      parts: coverage === "custom" ? [...parts] : [],
      film,
      locale,
      ...form,
      existingFilm: t(form.existingFilm as (typeof EXISTING)[number]),
      year: form.year.trim() ? Number(form.year) : "",
      startedAt: startedAt.current,
      // Measured on this device's clock alone, so a phone set fast or slow still counts as a person.
      elapsedMs: msSince(startedAt.current),
      payment: payNow ? "online" : "handover",
      // The price this page shows; a deploy that changed it in between is caught server-side.
      ...(payNow ? { expectedPriceQar: onlinePriceQar } : {}),
      ...readBookingAttribution(),
    };
    let next: Result;
    let sadad: SadadFormPayload | null = null;
    let bookingConfirmed = false;
    try {
      const res = await fetch("/api/ppf-booking", {
        method: "POST",
        // Past the limit the booking screen falls back to WhatsApp (catch below).
        signal: orderRequestSignal(),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const out = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        ref?: string;
        priceQar?: number | null;
        error?: string;
        payment?: PayChoice;
        sadad?: SadadFormPayload;
        paymentUnavailable?: boolean;
      };
      // Fixable on this form: keep the customer's answers instead of failing the booking.
      if (out.error === "price_changed" || out.error === "invalid_fields") {
        trackPpfBookingAttempt({ outcome: out.error, payment: paymentLabel });
        sendingRef.current = false;
        setSending(false);
        setSubmitError({ message: out.error === "price_changed" ? t("priceChanged") : t("errForm"), ref: makeBookingRef() });
        window.setTimeout(() => submitErrorRef.current?.scrollIntoView({ block: "center" }), 40);
        return;
      }
      next = {
        saved: Boolean(out.ok),
        ref: out.ref ?? makeBookingRef(),
        paymentUnavailable: Boolean(out.paymentUnavailable),
      };
      if (out.ok && out.payment === "online" && out.sadad) sadad = out.sadad;
      // Real saves return the server quote (null for a custom offer).
      // The anti-spam acknowledgement deliberately has no quote.
      bookingConfirmed = next.saved && Boolean(out.ref) && out.priceQar !== undefined;
      if (bookingConfirmed || !next.saved) {
        trackPpfBookingAttempt({
          outcome: next.saved ? "saved" : "not_saved",
          ...(next.saved ? {} : { field: out.error ?? `http_${res.status}` }),
          payment: paymentLabel,
        });
      }
    } catch {
      next = { saved: false, ref: makeBookingRef() };
      trackPpfBookingAttempt({ outcome: "network_error", payment: paymentLabel });
    }
    if (bookingConfirmed) {
      const reported = trackPpfBooking({ ref: next.ref, priceQar: sadad ? onlinePriceQar : quote.priceQar, coverage, film, body });
      // Leaving for SADAD at once can cancel the Ads conversion ping: let it go out first (1.2 s at most).
      if (sadad) await reported;
    }
    if (sadad) {
      try {
        // The browser leaves for SADAD's payment page; the spinner stays until it does.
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

  function startOver() {
    setResult(null);
    setSubmitted(false);
    setTouched({});
    setDir(-1);
    setStep(0);
    startedAt.current = Date.now();
    quoteStartTracked.current = false;
    quoteCompleteTrackedKey.current = "";
  }

  // Track Funnel Stage 2 (Quote Completed) when customer reaches Step 3 with a configured quote
  useEffect(() => {
    if (!open || step !== 3 || !body || result) return;
    const key = `${body}|${coverage}|${film}|${quote.priceQar ?? "custom"}`;
    if (quoteCompleteTrackedKey.current === key) return;
    quoteCompleteTrackedKey.current = key;
    trackPpfQuoteComplete({
      body,
      coverage,
      film,
      priceQar: quote.priceQar,
      isEstimate: quote.isEstimate,
    });
  }, [open, step, body, coverage, film, quote.priceQar, quote.isEstimate, result]);

  // Before a vehicle is chosen, the footer shows the entry price for the active coverage preset.
  const entryPrice = quotePpf({
    body: "sedan", coverage, parts: [...parts], film,
  }).priceQar;

  const rangeText = quoteRange
    ? t("priceRange", { min: qar(quoteRange.minQar), max: qar(quoteRange.maxQar) })
    : undefined;

  const priceLabel = !body
    ? t("eyebrow")
    : body === "custom"
      ? coverage === "custom" && parts.size === 0
        ? t("summaryChooseParts")
        : quoteRange
          ? t("summaryCustomRange")
          : t("summaryCustomOffer")
      : quote.priceQar === null
        ? coverage === "custom" && parts.size === 0
          ? t("summaryChooseParts")
          : t("summaryQuote")
        : quote.isEstimate
          ? t("summaryEstimate")
          : t("summaryFixed");

  const priceText =
    quote.priceQar !== null
      ? qar(quote.priceQar)
      : !body
        ? entryPrice !== null ? t("priceFrom", { price: qar(entryPrice) }) : t("priceToQuote")
        : coverage === "custom" && parts.size === 0
          ? t("priceFrom", { price: qar(CUSTOM_MINIMUM_QAR) })
          : body === "custom" && rangeText
            ? rangeText
            : t("priceToQuote");

  const bodyLabel =
    body === "custom"
      ? t("customCarBadge")
      : bodyInfo?.name[locale] ?? "";

  const vehicleDisplay = shortCarName
    ? `${shortCarName} (${bodyLabel})`
    : bodyLabel;

  const recap = `${vehicleDisplay} · ${coverageInfo.name[locale]} · ${filmInfo.name[locale]}`;

  // The whole booking as a WhatsApp message: after a booking (saved or not), and
  // as the way out when this form can't take it.
  const bookingWhatsAppHref = (ref: string) =>
    buildPpfBookingWhatsAppUrl({
      locale,
      ref,
      vehicle: `${form.year} ${form.make} ${form.model}`.trim(),
      bodyType: bodyLabel,
      coverage: coverageInfo.name[locale],
      parts: partNames,
      film: filmInfo.name[locale],
      price:
        quote.priceQar !== null
          ? `${quote.isEstimate ? (locale === "ar" ? "تقديري " : "estimate ") : ""}${qar(quote.priceQar)}`
          : rangeText
            ? `${t("customCarBadge")} (${rangeText})`
            : undefined,
      preferredDate: form.preferredDate || undefined,
      name: form.name.trim(),
    });
  const whatsappHref = result ? bookingWhatsAppHref(result.ref) : "";

  const fastOfferWhatsAppHref = buildPpfCustomOfferWhatsAppUrl({
    locale,
    vehicle: fullCarName || carQuery.trim() || bodyLabel || undefined,
    coverage: coverageInfo.name[locale],
    parts: partNames,
    film: filmInfo.name[locale],
    warrantyYears: filmInfo.warrantyYears,
    fixedPrice:
      body && body !== "custom" && quote.priceQar !== null
        ? `${quote.isEstimate ? (locale === "ar" ? "تقديري " : "Est. ") : ""}${qar(quote.priceQar)}`
        : undefined,
    priceRange: body === "custom" ? rangeText : undefined,
  });

  const startedQuote = body !== null && step > 0 && !result;

  // Vehicle selection on the page compares all three packages. Inside the
  // dialog it continues the current quote, preserving coverage and film.
  function showComparison() {
    const section = document.getElementById("coverage");
    section?.focus({ preventScroll: true });
    section?.scrollIntoView({ behavior: prefersReducedMotion() ? "instant" : "smooth" });
  }

  function browseSize(size: BodyType) {
    if (result) startOver();
    if (size !== body) clearVehicle();
    setBody(size);
    setStep(0);
    setCoverage("full-body");
    setFilm("pro");
  }

  const launcher = (
    // On a cold load the server-rendered search can be visible before its
    // handlers attach. Never accept a query or price selection in that gap.
    <fieldset
      ref={launcherRef}
      aria-labelledby="ppf-title"
      disabled={!hydrated}
      aria-busy={!hydrated}
      className="min-w-0 [&_:disabled]:cursor-progress"
    >
      <PpfHero locale={locale} body={body} vehicle={shortCarName}>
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
          onSelect={selectMatchedCar}
          onCustom={selectCustomFromQuery}
          onBrowse={showComparison}
        />
        {result || startedQuote ? (
          <button
            type="button"
            className="mt-2 inline-flex min-h-11 items-center gap-2 text-footnote font-semibold text-(--color-brand) hover:underline"
            onClick={() => openSheet(undefined, undefined, undefined, "hero_resume")}
          >
            {result ? t("launchViewBooking", { ref: result.ref }) : t("launchResume")}
            <ChevronIcon className="size-4 rtl:-scale-x-100" />
          </button>
        ) : null}
      </PpfHero>
      <div id="packages" className="scroll-mt-14">
        <PpfCoverage
          locale={locale}
          body={body}
          vehicle={shortCarName}
          sports={body === "large-suv" && matchFullQatarCar(form.make, form.model)?.sports === true}
          onBodyChange={browseSize}
          onChoose={(key) => openSheet(body ?? "sedan", 2, key, "hero_package", "pro")}
          onCustom={() => {
            if (coverage !== "custom") setParts(new Set());
            setShowPanels(true);
            openSheet(body ?? "sedan", 1, "custom", "hero_panels", "pro");
          }}
          onUnknown={() => openSheet("custom", 0, "full-body", "hero_custom_row", "pro")}
        />
      </div>
    </fieldset>
  );

  // ── steps ───────────────────────────────────────────────────────────────
  const heading = (text: string) => (
    <h3 ref={headingRef} tabIndex={-1} className="text-title-sm font-semibold outline-none sm:text-title">
      {text}
    </h3>
  );

  const stepBody = (() => {
    if (step === 0) {
      const customActive = body === "custom";
      const detectedCat = detectedFromCustomForm
        ? BODY_TYPES.find((b) => b.key === detectedFromCustomForm.body)
        : null;
      const detectedFromPrice = detectedFromCustomForm
        ? quotePpf({ body: detectedFromCustomForm.body, coverage, parts: [...parts], film }).priceQar
        : null;

      return (
        <>
          {heading(t("bodyTitle"))}

          <div className="mt-3">
            <PpfVehicleSearch
              variant="sheet"
              locale={locale}
              query={carQuery}
              onQueryChange={setCarQuery}
              onSelect={selectMatchedCar}
              onCustom={selectCustomFromQuery}
              onBrowse={() => document.getElementById("ppf-body-types")?.querySelector("button")?.focus()}
            />
          </div>

          <div id="ppf-body-types" role="group" aria-label={t("bodyTitle")} className="mt-4 grid gap-2.5 sm:grid-cols-3 sm:gap-3">
            {BODY_TYPES.map((b) => {
              const active = body === b.key;
              const packagePrice = quotePpf({ body: b.key, coverage, parts: [...parts], film }).priceQar;
              return (
                <button
                  key={b.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    if (b.key !== body) clearVehicle();
                    setBody(b.key);
                    go(1);
                  }}
                  className={`${optionCls(active)} py-3.5 sm:flex-col sm:items-start sm:gap-3 sm:p-5`}
                >
                  <span className="flex h-11 w-16 shrink-0 items-center justify-center text-(--color-text-muted) rtl:-scale-x-100 sm:h-14 sm:w-full sm:justify-start sm:rtl:justify-end">
                    <BodyIcon body={b.key} className="h-8 w-auto sm:h-11" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-1.5">
                      <span className="text-body font-semibold leading-tight">{b.name[locale]}</span>
                      {active && shortCarName ? (
                        <span className="rounded-pill bg-(--color-brand)/20 px-2 py-0.5 text-caption font-semibold text-(--color-ink)">
                          {shortCarName}
                        </span>
                      ) : null}
                    </span>
                    <span className="mt-0.5 block text-caption text-(--color-text-muted)">{b.examples[locale]}</span>
                    {packagePrice !== null && (
                      <span className="mt-1.5 block text-footnote font-semibold tabular-nums">
                        {coverageInfo.name[locale]} · {qar(packagePrice)}
                      </span>
                    )}
                  </span>
                  <ChevronIcon className="h-3.5 w-3.5 shrink-0 text-(--color-text-subtle) rtl:-scale-x-100 sm:hidden" />
                </button>
              );
            })}
          </div>

          {/* 4th option card: Not sure of your car type? Enter Make & Model for a Custom Offer */}
          <div className="mt-2.5 sm:mt-3">
            <button
              type="button"
              aria-pressed={customActive}
              onClick={() => {
                if (!customActive) clearVehicle();
                setBody("custom");
                setCustomStepError(false);
              }}
              className={`${optionCls(customActive)} py-3.5`}
            >
              <span className="flex h-11 w-14 shrink-0 items-center justify-center rounded-xl bg-(--color-brand)/15 text-(--color-brand-deep)">
                <CustomCarIcon className="h-7 w-7" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-footnote font-semibold leading-tight sm:text-body">{t("customCarOptionTitle")}</span>
                <span className="mt-0.5 block text-caption text-(--color-text-muted)">
                  {t("customCarOptionSub")}
                </span>
              </span>
              <span className="hidden shrink-0 rounded-pill bg-(--color-brand)/15 sm:inline-flex px-3 py-1 text-caption font-semibold text-(--color-ink)">
                {t("customCarBadge")}
              </span>
            </button>

            {customActive ? (
              <div
                ref={customPanelRef}
                className="ppf-step-in mt-3 rounded-tile border border-(--color-border) bg-(--color-surface) p-4 sm:p-5"
              >
                <p className="text-footnote font-semibold text-(--color-text)">
                  {t("customCarPanelTitle")}
                </p>
                <p className="mt-1 text-caption text-(--color-text-muted)">
                  {t("customCarPanelDesc")}
                </p>

                <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
                  <Field id="ppf-step0-make" label={t("make")} required>
                    <input
                      ref={customMakeRef}
                      id="ppf-step0-make"
                      autoComplete="off"
                      placeholder={t("makePlaceholder")}
                      value={form.make}
                      onChange={(e) => {
                        set("make", e.target.value);
                        if (e.target.value.trim()) setCustomStepError(false);
                      }}
                      maxLength={60}
                      className={`${inputCls} ${customStepError && !shortCarName ? "border-(--color-danger)" : plainBorder}`}
                    />
                  </Field>
                  <Field id="ppf-step0-model" label={t("model")} required>
                    <input
                      id="ppf-step0-model"
                      autoComplete="off"
                      placeholder={t("modelPlaceholder")}
                      value={form.model}
                      onChange={(e) => {
                        set("model", e.target.value);
                        if (e.target.value.trim()) setCustomStepError(false);
                      }}
                      maxLength={60}
                      className={`${inputCls} ${customStepError && !shortCarName ? "border-(--color-danger)" : plainBorder}`}
                    />
                  </Field>
                  <div className="col-span-2 sm:col-span-1">
                    <Field id="ppf-step0-year" label={t("year")} optionalLabel={t("optional")}>
                      <div className="flex items-center gap-2">
                        <input
                          id="ppf-step0-year"
                          inputMode="numeric"
                          placeholder={t("yearPlaceholder")}
                          value={form.year}
                          onChange={(e) => set("year", toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, 4))}
                          className={`${inputCls} ltr-nums w-24 shrink-0 sm:w-full ${plainBorder}`}
                        />
                        <div className="hide-scrollbar flex items-center gap-1 overflow-x-auto sm:hidden">
                          {QUICK_YEARS.map((yr) => (
                            <button
                              key={yr}
                              type="button"
                              onClick={() => set("year", yr)}
                              className={`ltr-nums h-9 shrink-0 rounded-lg border px-2.5 text-caption font-semibold transition-colors ${
                                form.year === yr
                                  ? "border-(--color-brand) bg-(--color-brand)/20 text-(--color-ink)"
                                  : "border-(--color-border-soft) bg-(--color-bg) text-(--color-text-muted)"
                              }`}
                            >
                              {yr}
                            </button>
                          ))}
                        </div>
                      </div>
                    </Field>
                  </div>
                </div>

                {customStepError && !shortCarName ? (
                  <p role="alert" className="mt-2.5 text-caption font-medium text-(--color-danger)">
                    {t("customCarErrMakeOrModel")}
                  </p>
                ) : null}

                {/* If their typed Make + Model matches a known Qatar car, offer 1-tap instant fixed pricing */}
                {detectedFromCustomForm && detectedCat && detectedFromPrice !== null ? (
                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-brand)/40 bg-(--color-brand)/[0.08] px-3.5 py-2.5">
                    <p className="text-caption font-medium text-(--color-text)">
                      {t("customCarAutoDetected", {
                        car: `${detectedFromCustomForm.make[locale]} ${detectedFromCustomForm.model[locale]}`,
                        category: detectedCat.name[locale],
                        price: `${coverageInfo.name[locale]} · ${qar(detectedFromPrice)}`,
                      })}
                    </p>
                    <button
                      type="button"
                      onClick={() => selectMatchedCar(detectedFromCustomForm, `${form.make} ${form.model}`)}
                      className="rounded-pill bg-(--color-brand) px-3.5 py-1.5 text-caption font-semibold text-(--color-ink) transition-colors hover:bg-(--color-brand-hover)"
                    >
                      {t("customCarUseDetected", { category: detectedCat.name[locale] })}
                    </button>
                  </div>
                ) : null}

                <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 border-t border-(--color-border-soft) pt-3.5">
                  <p className="text-caption text-(--color-text-muted)">
                    {t("customOfferFastBar")}
                  </p>
                  <a
                    href={fastOfferWhatsAppHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    data-placement="ppf_custom_offer_fast"
                    onClick={() =>
                      trackPpfWhatsAppHandoff({
                        body: body ?? "custom",
                        coverage,
                        film,
                        priceQar: quote.priceQar,
                        placement: "ppf_custom_offer_fast",
                      })
                    }
                    className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("secondary", "sm")}`}
                  >
                    <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                    {t("customCarWhatsAppFast")}
                  </a>
                </div>
              </div>
            ) : null}
          </div>
        </>
      );
    }

    if (step === 1 && body) {
      const total = PARTS.length;
      const panelsOpen = showPanels;
      return (
        <>
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-(--color-border-soft) bg-(--color-surface) px-3.5 py-1">
            <span className="min-w-0 wrap-anywhere text-footnote font-medium text-(--color-text)">
              <bdi>{shortCarName || bodyLabel}</bdi> · {filmInfo.name[locale]}
            </span>
            <button
              type="button"
              onClick={() => go(0)}
              className="text-link min-h-10 shrink-0 text-footnote font-semibold"
            >
              {t("recapChange")}
            </button>
          </div>

          {heading(t("coverageTitle"))}
          <p className="mt-1 text-footnote text-(--color-text-muted)">{t("coverageTap")}</p>
          {/* Spoken confirmation of each tap on the diagram or the list. */}
          <p role="status" aria-live="polite" className="sr-only">
            {announce}
          </p>

          <div className="mt-3.5 grid grid-cols-[min(34vw,8.25rem)_minmax(0,1fr)] items-start gap-x-2.5 gap-y-3.5 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] sm:gap-x-6">
            {/* The diagram is the centrepiece: always tappable, beside the packages on phones too. */}
            <div className="rounded-tile border border-(--color-border-soft) bg-(--color-surface) p-1.5 shadow-tile sm:row-span-3 sm:p-2">
              <p className="text-center text-[11px] text-(--color-text-muted)">{t("front")}</p>
              <div className="my-0.5">
                <CarDiagram
                  selected={selectedParts}
                  frontEdge={coverage === "front-end"}
                  onTogglePart={togglePart}
                  label={t("diagramLabel")}
                  className="h-auto w-full max-w-[11rem]"
                />
              </div>
              <p className="text-center text-[11px] text-(--color-text-muted)">{t("rear")}</p>
            </div>

            <div role="radiogroup" onKeyDown={handleOptionKey} aria-label={t("packagesTitle")} className="grid gap-2">
              {COVERAGES.map((c) => {
                const active = coverage === c.key;
                const p =
                  c.key === "custom"
                    ? null
                    : body === "custom"
                      ? null
                      : quotePpf({ body, coverage: c.key, parts: [], film }).priceQar;
                const r =
                  c.key !== "custom" && body === "custom"
                    ? quotePpfRange({ coverage: c.key, parts: [], film })
                    : null;
                return (
                  <button
                    key={c.key}
                    type="button"
                    role="radio"
                    tabIndex={active ? 0 : -1}
                    aria-checked={active}
                    onClick={() => chooseCoverage(c.key)}
                    className={`${optionCls(active)} min-h-14 gap-2 px-3 py-2.5`}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-center justify-between gap-1">
                        <span className="text-footnote font-semibold leading-tight">{c.name[locale]}</span>
                        {active && <CheckIcon className="size-4 text-(--color-brand-deep)" />}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center justify-between gap-1 text-caption tabular-nums text-(--color-text-muted)">
                        <span className="font-semibold text-(--color-text)">
                          {p !== null
                            ? qar(p)
                            : r !== null
                              ? t("priceRange", { min: qar(r.minQar), max: qar(r.maxQar) })
                              : c.key === "custom" ? t("packageCustomSub") : t("filmQuote")}
                        </span>
                        <span className="text-caption text-(--color-text-muted)">
                          {t(DURATION[c.key] as "durationFrontEnd")}
                        </span>
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            <p key={coverage} className="ppf-step-in col-span-2 rounded-xl bg-(--color-surface) px-3.5 py-2.5 text-caption text-(--color-text-muted) sm:col-span-1 sm:col-start-2">
              {coverageInfo.desc[locale]}
              {coverage === "front-end" ? ` ${t("frontEndNote")}` : ""}{" "}
              <span className="font-medium text-(--color-text)">
                {t("summaryDuration", { duration: t(DURATION[coverageInfo.key] as "durationFrontEnd") })}
              </span>
            </p>

            <div role="group" aria-labelledby="ppf-parts-label" className="col-span-2 sm:col-span-1 sm:col-start-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  id="ppf-parts-label"
                  aria-expanded={panelsOpen}
                  onClick={() => setShowPanels((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-footnote font-semibold text-(--color-link)"
                >
                  <span>
                    {panelsOpen
                      ? t("hidePanelsBtn")
                      : t("customizePanelsBtn", {
                          count: formatNumber(selectedParts.size, locale),
                          total: formatNumber(total, locale),
                        })}
                  </span>
                  <ChevronIcon className={`h-3.5 w-3.5 transition-transform ${panelsOpen ? "-rotate-90" : "rotate-90"}`} />
                </button>
                {panelsOpen ? (
                  <div className="flex gap-1.5">
                    <Button size="sm" variant="secondary" onClick={() => setAllParts(true)} disabled={selectedParts.size === total}>
                      {t("partsSelectAll")}
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setAllParts(false)} disabled={selectedParts.size === 0}>
                      {t("partsClear")}
                    </Button>
                  </div>
                ) : null}
              </div>

              {panelsOpen ? (
                <div className="ppf-step-in mt-2.5 flex flex-wrap gap-1.5 sm:gap-2">
                  {PARTS.map((p) => {
                    const on = selectedParts.has(p.key);
                    return (
                      <button
                        key={p.key}
                        type="button"
                        aria-pressed={on}
                        onClick={() => togglePart(p.key)}
                        className={`inline-flex h-10 items-center gap-1.5 rounded-pill border px-3 text-caption font-medium transition-[background-color,border-color,color,transform] duration-150 ease-soft active:scale-95 sm:h-11 sm:px-3.5 sm:text-footnote ${
                          on
                            ? "border-(--color-brand) bg-(--color-brand) text-(--color-ink)"
                            : "border-(--color-border) bg-(--color-surface) text-(--color-text) hover:border-(--color-text-subtle)"
                        }`}
                      >
                        {on ? <CheckIcon className="h-3.5 w-3.5" /> : null}
                        {p.name[locale]}
                      </button>
                    );
                  })}
                </div>
              ) : null}
            </div>
          </div>

          {body === "custom" ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-border-soft) bg-(--color-surface) px-4 py-3">
              <p className="text-caption text-(--color-text-muted)">
                {t("customOfferFastBar")}
              </p>
              <a
                href={fastOfferWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                data-placement="ppf_custom_offer_step1"
                onClick={() =>
                  trackPpfWhatsAppHandoff({
                    body,
                    coverage,
                    film,
                    priceQar: quote.priceQar,
                    placement: "ppf_custom_offer_step1",
                  })
                }
                className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("secondary", "sm")}`}
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                {t("customOfferFastCta")}
              </a>
            </div>
          ) : null}
        </>
      );
    }

    if (step === 2 && body)
      return (
        <>
          <div className="mb-3 flex items-center justify-between gap-2 rounded-xl border border-(--color-border-soft) bg-(--color-surface) px-3.5 py-1">
            <span className="min-w-0 wrap-anywhere text-footnote font-medium text-(--color-text)">
              <bdi>{shortCarName || bodyLabel}</bdi> · {coverageInfo.name[locale]}
            </span>
            <button
              type="button"
              onClick={() => go(1)}
              className="text-link min-h-10 shrink-0 text-footnote font-semibold"
            >
              {t("recapChange")}
            </button>
          </div>

          {heading(t("filmTitle"))}
          <p className="mt-1.5 text-footnote text-(--color-text-muted)">
            {t("summaryDuration", { duration: t(DURATION[coverage] as "durationFrontEnd") })}
            {" · "}{locale === "ar" ? "نماذج التشطيب للتوضيح فقط" : "Finish samples are illustrative"}
          </p>
          <div role="radiogroup" onKeyDown={handleOptionKey} aria-label={t("filmTitle")} className="mt-4 grid gap-3 sm:grid-cols-2">
            {FILMS.map((f) => {
              const active = film === f.key;
              const p = quotePpf({ body, coverage, parts: [...parts], film: f.key }).priceQar;
              const baseP = quotePpf({ body, coverage, parts: [...parts], film: "pro" }).priceQar;
              const fRange =
                body === "custom"
                  ? quotePpfRange({ coverage, parts: [...parts], film: f.key })
                  : null;
              return (
                <div
                  key={f.key}
                  className={`flex flex-col justify-between rounded-xl border bg-(--color-surface) p-3.5 transition-[border-color,background-color,box-shadow] duration-150 sm:p-4 ${
                    active
                      ? "border-(--color-brand) bg-(--color-brand)/[0.07] shadow-[inset_0_0_0_1px_var(--color-brand)]"
                      : "border-(--color-border) hover:border-(--color-text-subtle)"
                  }`}
                >
                  <button
                    type="button"
                    role="radio"
                    tabIndex={active ? 0 : -1}
                    aria-checked={active}
                    onClick={() => setFilm(f.key)}
                    className="flex w-full items-start gap-3.5 text-start"
                  >
                    <span
                      aria-hidden
                      className={`${swatches.sample} shrink-0 ${swatches[f.key === "pro" || f.key === "pro-plus" ? "gloss" : f.key]}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex flex-wrap items-baseline justify-between gap-1">
                        <span className="text-footnote font-semibold sm:text-body">{f.name[locale]}</span>
                        <span className="text-footnote font-bold tabular-nums text-(--color-brand-deep)">
                          {f.uplift === null
                            ? t("filmQuote")
                            : p !== null
                              ? qar(p)
                              : fRange !== null
                                ? t("priceRange", { min: qar(fRange.minQar), max: qar(fRange.maxQar) })
                                : ""}
                        </span>
                      </span>
                      {p !== null && baseP !== null && f.uplift !== null ? (
                        <span className="mt-0.5 block text-caption font-medium text-(--color-text-muted)">
                          {f.uplift === 0 ? t("filmIncluded") : t("filmExtra", { amount: qar(p - baseP) })}
                        </span>
                      ) : null}
                      <span className="mt-1 block text-caption text-(--color-text-muted)">{f.desc[locale]}</span>
                    </span>
                  </button>

                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-(--color-border-soft) pt-2.5 text-caption">
                    <span className="font-medium text-(--color-text-muted)">
                      {t("filmWarranty", { years: f.warrantyYears, yearsText: formatNumber(f.warrantyYears, locale) })}
                    </span>
                    <Link
                      href={`/b2c/products/${f.productSlug}`}
                      target="_blank"
                      className="text-link shrink-0 font-medium"
                    >
                      {t("filmDetails")} ›
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          {body === "custom" ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--color-border-soft) bg-(--color-surface) px-4 py-3">
              <p className="text-caption text-(--color-text-muted)">
                {t("customOfferFastBar")}
              </p>
              <a
                href={fastOfferWhatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                data-placement="ppf_custom_offer_step2"
                onClick={() =>
                  trackPpfWhatsAppHandoff({
                    body,
                    coverage,
                    film,
                    priceQar: quote.priceQar,
                    placement: "ppf_custom_offer_step2",
                  })
                }
                className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("secondary", "sm")}`}
              >
                <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
                {t("customOfferFastCta")}
              </a>
            </div>
          ) : null}
        </>
      );

    if (step === 3) {
      // Paying now moves email out of "optional details" into the main fields.
      const hasOptionalValues = Boolean(
        form.preferredDate ||
          (!payNow && form.email.trim()) ||
          form.notes.trim() ||
          form.existingFilm !== "existingNone" ||
          (!payNow && shownError("email")) ||
          shownError("preferredDate"),
      );
      // A size-only quote can become a known vehicle on this last step.
      // Keep the recap, payment amount and WhatsApp text on the same tier.
      function editCar(field: "make" | "model", value: string) {
        set(field, value);
        if (!body || body === "custom") return;
        const next = { ...form, [field]: value };
        const match = matchFullQatarCar(next.make, next.model);
        if (match && match.body !== body) setBody(match.body);
      }
      const emailField = (
        <Field
          id="ppf-email"
          label={t("email")}
          required={payNow}
          optionalLabel={payNow ? undefined : t("optional")}
          hint={payNow ? t("emailRequiredForPay") : undefined}
          error={shownError("email")}
        >
          <input id="ppf-email" type="email" autoComplete="email" value={form.email} onChange={(e) => set("email", e.target.value)} onBlur={blur("email")} maxLength={120} className={`${inputCls} ltr-nums ${borderFor("email")}`} {...aria("email", payNow)} />
        </Field>
      );
      const optionalOpen = showOptionalDetails || hasOptionalValues;

      return (
        <form id="ppf-form" noValidate onSubmit={onSubmit}>
          {heading(t("detailsTitle"))}
          <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-(--color-border-soft) bg-(--color-surface) py-1.5 ps-3.5 pe-2">
            <p className="min-w-0 wrap-anywhere text-footnote font-medium text-(--color-text)">{recap}</p>
            <button
              type="button"
              onClick={() => go(0)}
              className="text-link min-h-10 shrink-0 px-2 text-footnote font-semibold"
            >
              {t("recapChange")}
            </button>
          </div>

          {/* 1-tap WhatsApp quote handoff available for all customers */}
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-(--color-brand)/35 bg-(--color-brand)/[0.07] px-3.5 py-2.5">
            <p className="text-caption font-medium text-(--color-text)">
              {body === "custom" ? t("customOfferFastBar") : t("directWhatsAppBar")}
            </p>
            <a
              href={fastOfferWhatsAppHref}
              target="_blank"
              rel="noopener noreferrer"
              data-placement="ppf_custom_offer_step3"
              onClick={() =>
                trackPpfWhatsAppHandoff({
                  body: body ?? "unselected",
                  coverage,
                  film,
                  priceQar: quote.priceQar,
                  placement: "ppf_custom_offer_step3",
                })
              }
              className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("secondary", "sm")}`}
            >
              <WhatsAppIcon className="h-4 w-4 text-[#25D366]" />
              {body === "custom" ? t("customOfferFastCta") : t("directWhatsAppCta")}
            </a>
          </div>

          {/* Decision-point credentials, warranty & booking terms summary */}
          <div className="mt-3 rounded-xl border border-(--color-border-soft) bg-(--color-surface) p-3.5 text-caption text-(--color-text-muted)">
            <div className="grid gap-2 sm:grid-cols-2">
              <div className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--color-brand-deep)" />
                <span>
                  <strong className="font-semibold text-(--color-text)">
                    {locale === "ar" ? "الضمان والاعتماد: " : "Dual written warranty: "}
                  </strong>
                  {locale === "ar"
                    ? `ضمان VTEK الإلكتروني لمدة ${formatNumber(filmInfo.warrantyYears, "ar")} ${filmInfo.warrantyYears >= 3 && filmInfo.warrantyYears <= 10 ? "سنوات" : "سنة"} + ضمان تركيب ١٢ شهراً من ABK.`
                    : `${filmInfo.warrantyYears}-year VTEK NFC e-Warranty + 12-month ABK fitting guarantee.`}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <CheckIcon className="mt-0.5 h-3.5 w-3.5 shrink-0 text-(--color-brand-deep)" />
                <span>
                  <strong className="font-semibold text-(--color-text)">
                    {locale === "ar" ? "شروط الحجز والدفع: " : "Booking & cancellation: "}
                  </strong>
                  {locale === "ar"
                    ? `تأكيد الموعد عبر واتساب خلال ساعات العمل · ${onlineOffered && fixedPrice ? `ادفع الآن إلكترونياً (خصم ${onlinePercent}) أو عند التسليم` : "الدفع عند التسليم"} · إلغاء مجاني حتى ٤٨ ساعة قبل الموعد.`
                    : `Slot confirmed on WhatsApp during business hours · ${onlineOffered && fixedPrice ? `Pay now online (${onlinePercent} off) or at handover` : "Pay at handover"} · Free cancellation up to 48h prior.`}
                </span>
              </div>
            </div>
          </div>

          {submitted && FORM_FIELDS.some((k) => errorFor(k)) ? (
            <p role="alert" className="mt-4 flex items-center gap-2 rounded-xl bg-(--color-danger)/8 px-4 py-3 text-footnote font-medium text-(--color-danger)">
              <AlertIcon className="h-4 w-4 shrink-0" />
              {t("errForm")}
            </p>
          ) : null}
          {submitError ? (
            <div ref={submitErrorRef} role="alert" className="mt-4 flex flex-col gap-2 rounded-xl bg-(--color-danger)/8 px-4 py-3">
              <p className="flex items-start gap-2 text-footnote font-medium text-(--color-danger)">
                <AlertIcon className="mt-px h-4 w-4 shrink-0" />
                {submitError.message}
              </p>
              {/* If the form can't take the booking (e.g. a stale page keeps hitting a price change), WhatsApp can. */}
              <a
                href={bookingWhatsAppHref(submitError.ref)}
                target="_blank"
                rel="noopener noreferrer"
                data-order-ref={submitError.ref}
                data-placement="ppf_booking"
                data-conversion-value={quote.priceQar ?? undefined}
                data-conversion-currency="QAR"
                onClick={() =>
                  trackPpfWhatsAppHandoff({
                    body: body ?? "unselected",
                    coverage,
                    film,
                    priceQar: quote.priceQar,
                    placement: "ppf_booking_form_error",
                    ref: submitError.ref,
                  })
                }
                className="plausible-event-name=whatsapp_click plausible-event-audience=b2c inline-flex items-center gap-1.5 self-start text-footnote font-semibold text-(--color-link) hover:underline"
              >
                <WhatsAppIcon className="h-4 w-4" />
                {t("bookOnWhatsAppInstead")}
              </a>
            </div>
          ) : null}

          <div role="group" aria-labelledby="ppf-group-car" className="mt-5 grid grid-cols-2 gap-x-3 gap-y-3.5 sm:gap-x-4">
            <p id="ppf-group-car" className="col-span-2 text-footnote font-semibold">
              {t("groupCar")}
            </p>
            <Field id="ppf-make" label={t("make")} required error={shownError("make")}>
              <input id="ppf-make" autoComplete="off" placeholder={t("makePlaceholder")} value={form.make} onChange={(e) => editCar("make", e.target.value)} onBlur={blur("make")} maxLength={60} className={`${inputCls} ${borderFor("make")}`} {...aria("make")} />
            </Field>
            <Field id="ppf-model" label={t("model")} required error={shownError("model")}>
              <input id="ppf-model" autoComplete="off" placeholder={t("modelPlaceholder")} value={form.model} onChange={(e) => editCar("model", e.target.value)} onBlur={blur("model")} maxLength={60} className={`${inputCls} ${borderFor("model")}`} {...aria("model")} />
            </Field>
            {bodyInfo && (
              <p className="col-span-2 text-footnote text-(--color-text-muted)" role="status">
                {locale === "ar" ? "السعر لفئة " : "Price based on "}{bodyInfo.name[locale]}
              </p>
            )}
            <div className="col-span-2">
              <Field id="ppf-year" label={t("year")} optionalLabel={t("optional")} error={shownError("year")}>
                <div className="flex items-center gap-2">
                  <input id="ppf-year" inputMode="numeric" placeholder={t("yearPlaceholder")} value={form.year} onChange={(e) => set("year", toLatinDigits(e.target.value).replace(/\D/g, "").slice(0, 4))} onBlur={blur("year")} className={`${inputCls} ltr-nums w-28 shrink-0 sm:w-40 ${borderFor("year")}`} {...aria("year")} />
                  <div className="hide-scrollbar flex items-center gap-1.5 overflow-x-auto">
                    {QUICK_YEARS.map((yr) => (
                      <button
                        key={yr}
                        type="button"
                        onClick={() => set("year", yr)}
                        className={`ltr-nums h-10 shrink-0 rounded-xl border px-3 text-caption font-semibold transition-colors ${
                          form.year === yr
                            ? "border-(--color-brand) bg-(--color-brand)/20 text-(--color-ink)"
                            : "border-(--color-border-soft) bg-(--color-surface) text-(--color-text-muted) hover:border-(--color-text-subtle)"
                        }`}
                      >
                        {yr}
                      </button>
                    ))}
                  </div>
                </div>
              </Field>
            </div>
          </div>

          <div role="group" aria-labelledby="ppf-group-details" className="mt-5 grid gap-3.5 sm:grid-cols-2 sm:gap-x-4">
            <p id="ppf-group-details" className="text-footnote font-semibold sm:col-span-2">
              {t("groupDetails")}
            </p>
            <Field id="ppf-name" label={t("name")} required error={shownError("name")}>
              <input id="ppf-name" autoComplete="name" value={form.name} onChange={(e) => set("name", e.target.value)} onBlur={blur("name")} maxLength={80} className={`${inputCls} ${borderFor("name")}`} {...aria("name")} />
            </Field>
            <Field id="ppf-mobile" label={t("mobile")} required hint={t("mobileHint")} error={shownError("mobile")}>
              <input id="ppf-mobile" type="tel" autoComplete="tel" inputMode="tel" placeholder="5555 1234" value={form.mobile} onChange={(e) => set("mobile", e.target.value)} onBlur={blur("mobile")} maxLength={20} className={`${inputCls} ltr-nums ${borderFor("mobile")}`} {...aria("mobile", true)} />
            </Field>
            {/* Before the email: paying now is what makes the email required. */}
            {onlineOffered ? (
              <fieldset className="sm:col-span-2">
                <legend className="mb-2 text-footnote font-semibold">{t("payChoiceTitle")}</legend>
                {fixedPrice ? (
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {(
                      [
                        {
                          value: "online",
                          label: t("payNow", { percent: onlinePercent }),
                          hint: t("payNowHint", { price: qar(onlinePriceQar ?? 0), full: qar(quote.priceQar ?? 0) }),
                        },
                        { value: "handover", label: t("payLater"), hint: t("payLaterHint", { full: qar(quote.priceQar ?? 0) }) },
                      ] as const
                    ).map((option) => (
                      <label
                        key={option.value}
                        className="relative flex cursor-pointer flex-col gap-0.5 rounded-xl border border-(--color-border-soft) bg-(--color-surface) p-3.5 transition-colors hover:border-(--color-text-subtle) has-[:checked]:border-(--color-brand-deep) has-[:checked]:bg-(--color-brand)/8 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-(--color-brand-deep)"
                      >
                        <input
                          type="radio"
                          name="ppf-payment"
                          value={option.value}
                          checked={payment === option.value}
                          onChange={() => setPayment(option.value)}
                          className="sr-only"
                        />
                        <span className="text-footnote font-semibold text-(--color-text)">{option.label}</span>
                        <span className="text-caption text-(--color-text-muted)">{option.hint}</span>
                      </label>
                    ))}
                  </div>
                ) : (
                  <p className="rounded-xl border border-(--color-border-soft) bg-(--color-surface) p-3.5 text-caption text-(--color-text-muted)">
                    {t("payOnlyFixed")}
                  </p>
                )}
              </fieldset>
            ) : null}
            {payNow ? <div className="sm:col-span-2">{emailField}</div> : null}

            {/* Progressive disclosure for optional details so mobile users see a clean 1-screen form */}
            <div className="sm:col-span-2">
              <button
                type="button"
                onClick={() => setShowOptionalDetails((v) => !v)}
                className="flex w-full items-center justify-between gap-2 rounded-xl border border-(--color-border-soft) bg-(--color-surface) px-3.5 py-2.5 text-start text-caption font-semibold text-(--color-link) transition-colors hover:bg-(--color-fill)/40"
              >
                <span>{t("optionalDetailsToggle")}</span>
                <ChevronIcon className={`h-3.5 w-3.5 shrink-0 transition-transform ${optionalOpen ? "-rotate-90" : "rotate-90"}`} />
              </button>

              {optionalOpen ? (
                <div className="ppf-step-in mt-3 grid gap-3.5 rounded-tile border border-(--color-border-soft) bg-(--color-surface) p-3.5 sm:grid-cols-2 sm:gap-x-4 sm:p-4">
                  <Field id="ppf-preferredDate" label={t("preferredDate")} optionalLabel={t("optional")} hint={t("preferredDateHint")}>
                    <input id="ppf-preferredDate" type="date" min={todayPlus(2)} value={form.preferredDate} onChange={(e) => set("preferredDate", e.target.value)} className={`${inputCls} ${plainBorder}`} aria-describedby="ppf-preferredDate-hint" />
                  </Field>
                  <Field id="ppf-existing" label={t("existingFilm")}>
                    <select id="ppf-existing" value={form.existingFilm} onChange={(e) => set("existingFilm", e.target.value)} className={`${inputCls} ${plainBorder}`}>
                      {EXISTING.map((k) => (
                        <option key={k} value={k}>
                          {t(k)}
                        </option>
                      ))}
                    </select>
                  </Field>
                  {!payNow ? <div className="sm:col-span-2">{emailField}</div> : null}
                  <div className="sm:col-span-2">
                    <Field id="ppf-notes" label={t("notes")} optionalLabel={t("optional")}>
                      <textarea id="ppf-notes" rows={2} maxLength={500} value={form.notes} onChange={(e) => set("notes", e.target.value)} placeholder={t("notesPlaceholder")} className={`${inputCls} h-auto py-2.5 ${plainBorder}`} />
                    </Field>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Honeypot — hidden from people and assistive tech, irresistible to bots. */}
            <div aria-hidden className="absolute -start-[9999px] h-px w-px overflow-hidden">
              {/* No URL-like name or label: browsers and password managers autofill those (it cost a real lead on another site). */}
              <label htmlFor="ppf-hp-leave-empty">Leave this field empty</label>
              <input id="ppf-hp-leave-empty" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-(--color-border-soft) bg-(--color-surface) p-3.5 text-footnote text-(--color-text) sm:p-4">
                <input
                  id="ppf-consent"
                  type="checkbox"
                  checked={form.consent}
                  onChange={(e) => set("consent", e.target.checked)}
                  onBlur={blur("consent")}
                  className="mt-0.5 h-5 w-5 shrink-0 accent-(--color-brand-deep)"
                  {...aria("consent")}
                />
                <span>
                  {t("consent")}
                  <span aria-hidden className="ms-0.5 text-(--color-danger)">*</span>
                </span>
              </label>
              {shownError("consent") ? (
                <p id="ppf-consent-error" className="mt-1.5 ps-1 text-caption font-medium text-(--color-danger)">
                  {shownError("consent")}
                </p>
              ) : null}
            </div>
          </div>
        </form>
      );
    }
    return null;
  })();

  const resultView = result ? (
    <div className="mx-auto max-w-xl py-2 text-center sm:py-6">
      <div className="relative mx-auto h-20 w-20">
        <svg viewBox="0 0 80 80" aria-hidden className="relative h-20 w-20">
          <circle cx="40" cy="40" r="36" fill={result.saved ? "var(--color-brand)" : "var(--color-fill)"} opacity={result.saved ? 0.15 : 1} />
          <circle cx="40" cy="40" r="36" fill="none" stroke={result.saved ? "var(--color-brand-deep)" : "var(--color-text-subtle)"} strokeWidth="3" className="ppf-draw" style={{ ["--len" as string]: 227 }} transform="rotate(-90 40 40)" />
          {result.saved ? (
            <path d="M25 41 L35 51 L56 30" fill="none" stroke="var(--color-brand-deep)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="ppf-draw" style={{ ["--len" as string]: 46, animationDelay: "350ms" }} />
          ) : (
            <path d="M40 24 V44 M40 54 V56" fill="none" stroke="var(--color-text)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="ppf-draw" style={{ ["--len" as string]: 34, animationDelay: "350ms" }} />
          )}
        </svg>
      </div>
      <h3 ref={headingRef} tabIndex={-1} className="ppf-step-in mt-5 text-title font-semibold outline-none">
        {result.saved ? t("successTitle") : t("failTitle")}
      </h3>
      <p className="ppf-step-in mt-2 text-body text-(--color-text-muted)" role="status">
        {result.saved ? t("successBody") : t("failBody")}
      </p>
      {result.saved && result.paymentUnavailable ? (
        <p className="ppf-step-in mt-3 rounded-xl bg-(--color-fill) px-4 py-3 text-footnote text-(--color-text)">
          {t("payUnavailable")}
        </p>
      ) : null}
      <div className="ppf-step-in mt-6 rounded-tile border border-(--color-border-soft) bg-(--color-surface) p-5 shadow-tile">
        <p className="text-footnote text-(--color-text-muted)">{t("refLabel")}</p>
        <p className="ltr-nums mt-1 font-mono text-title font-semibold tracking-wider text-(--color-text)">{result.ref}</p>
        <p className="mt-2 text-footnote text-(--color-text-muted)">
          {recap}
          {quote.priceQar !== null ? ` · ${qar(quote.priceQar)}` : rangeText ? ` · ${rangeText}` : ""}
        </p>
      </div>
      <ol className="mt-7 flex flex-col gap-3 text-start">
        <li className="text-body font-semibold">{t("nextTitle")}</li>
        {(["next1", "next2", "next3"] as const).map((k, i) => (
          <li key={k} className="flex gap-3 text-footnote text-(--color-text-muted)">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-(--color-fill) text-caption font-semibold text-(--color-text)">
              {i + 1}
            </span>
            <span className="pt-0.5">{t(k)}</span>
          </li>
        ))}
      </ol>
      <Button variant="secondary" size="sm" className="mt-7" onClick={startOver}>
        {t("startOver")}
      </Button>
    </div>
  ) : null;

  // ── sheet ───────────────────────────────────────────────────────────────
  const sheet = (
    <dialog
      ref={dialogRef}
      className="ppf-sheet"
      aria-labelledby="ppf-sheet-title"
      data-closing={closing ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
    >
      {open ? (
        <div className="flex h-full flex-col">
          {/* Header: drag handle (phones), title, progress, close */}
          <div
            className="touch-none select-none border-b border-(--color-border-soft) bg-(--color-surface) px-4 pb-3 pt-2 sm:px-8 sm:pt-6"
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            onPointerCancel={onDragEnd}
          >
            <div aria-hidden className="mx-auto mb-2 h-1.5 w-10 rounded-pill bg-(--color-fill) sm:hidden" />
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-2">
                {step > 0 && !result ? (
                  <button
                    type="button"
                    onClick={() => go((step - 1) as Step)}
                    aria-label={t("back")}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-(--color-fill) focus-visible:outline-2 focus-visible:outline-(--color-brand-deep)"
                  >
                    <ChevronIcon className="h-4 w-4 rotate-180 rtl:rotate-0" />
                  </button>
                ) : null}
                <p id="ppf-sheet-title" className="truncate text-body font-semibold">
                  {t("sheetTitle")}
                </p>
              </div>
              <button
                type="button"
                onClick={requestClose}
                aria-label={t("close")}
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-(--color-fill) transition-colors hover:bg-(--color-fill-hover) focus-visible:outline-2 focus-visible:outline-(--color-brand-deep)"
              >
                <svg viewBox="0 0 16 16" aria-hidden className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                  <path d="M4 4l8 8M12 4l-8 8" />
                </svg>
              </button>
            </div>
            {!result ? (
              <ol className="mt-3 grid grid-cols-4 gap-1.5" aria-label={t("stepOf", { current: step + 1, total: 4 })}>
                {STEP_KEYS.map((k, i) => {
                  const done = i < step;
                  const current = i === step;
                  return (
                    <li key={k}>
                      <button
                        type="button"
                        disabled={!done}
                        onClick={() => go(i as Step)}
                        aria-current={current ? "step" : undefined}
                        className="group -my-1.5 flex w-full flex-col gap-1.5 py-1.5 text-start disabled:cursor-default"
                      >
                        <span className="relative h-1 w-full overflow-hidden rounded-pill bg-(--color-fill)">
                          <span
                            className={`absolute inset-0 origin-left rounded-pill bg-(--color-brand) transition-transform duration-500 ease-(--ease-sheet) rtl:origin-right ${
                              done || current ? "scale-x-100" : "scale-x-0"
                            }`}
                          />
                        </span>
                        <span
                          className={`truncate text-caption font-semibold transition-colors ${
                            current ? "text-(--color-text)" : done ? "text-(--color-link) group-hover:underline" : "text-(--color-text-subtle)"
                          }`}
                        >
                          {t(k)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            ) : null}
          </div>

          {/* Body: the step */}
          <div className="flex min-h-0 flex-1">
            <div ref={scrollRef} className="min-w-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-8 sm:py-7">
              <div key={result ? `r-${result.ref}` : step} className={result ? "ppf-step-in" : dir === 1 ? "ppf-slide-fwd" : "ppf-slide-back"}>
                {result ? resultView : stepBody}
              </div>
            </div>
          </div>

          {/* Footer: live price + primary action, always in thumb reach */}
          {result ? (
            <div className="border-t border-(--color-border-soft) bg-(--color-surface) px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 sm:px-8">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                data-order-ref={result.ref}
                data-placement="ppf_booking"
                data-conversion-value={quote.priceQar ?? undefined}
                data-conversion-currency="QAR"
                onClick={() =>
                  trackPpfWhatsAppHandoff({
                    body: body ?? "unselected",
                    coverage,
                    film,
                    priceQar: quote.priceQar,
                    placement: result.saved ? "ppf_booking_confirmed" : "ppf_booking_not_saved",
                    ref: result.ref,
                  })
                }
                className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c w-full ${buttonClasses("primary", "lg")}`}
              >
                <WhatsAppIcon className="h-5 w-5" />
                {t("sendWhatsApp")}
              </a>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2.5 border-t border-(--color-border-soft) bg-(--color-surface) px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-2.5 sm:gap-3 sm:px-8 sm:pt-3 max-sm:[&>button]:px-4 max-sm:[&>button]:text-footnote">
              <div className="min-w-0 flex-1">
                <p className="text-caption text-(--color-text-muted)">{priceLabel}</p>
                <p className="text-body font-bold leading-tight tabular-nums sm:text-title-sm" aria-live="polite" aria-atomic="true">
                  <span key={priceText} className="ppf-price">{priceText}</span>
                </p>
                {body ? <p className="hidden wrap-anywhere text-caption text-(--color-text-muted) sm:block">{recap}</p> : null}
              </div>
              {step > 0 ? (
                <button
                  key="back"
                  type="button"
                  onClick={() => go((step - 1) as Step)}
                  className="hidden h-12 items-center rounded-pill px-4 text-body font-medium text-(--color-text-muted) transition-colors duration-150 hover:text-(--color-text) sm:inline-flex"
                >
                  {t("back")}
                </button>
              ) : null}
              {/* Distinct keys: reusing one DOM button and flipping it to
                  type="submit" mid-click would submit the empty form the
                  moment "Continue" reaches the details step. */}
              {step === 0 && !body ? null : step < 3 ? (
                <Button key="next" size="lg" onClick={() => go((step + 1) as Step)} disabled={!canAdvance}>
                  {t("next")}
                  <ChevronIcon className="h-3.5 w-3.5 rtl:-scale-x-100" />
                </Button>
              ) : (
                <Button key="submit" type="submit" form="ppf-form" size="lg" loading={sending}>
                  {sending
                    ? payNow
                      ? t("payOpening")
                      : t("submitting")
                    : payNow
                      ? t("submitPay", { price: qar(onlinePriceQar ?? 0) })
                      : t("submit")}
                </Button>
              )}
              {/* On phones the payment choice is further down the form, so this
                  button alone would read as "pay now or leave". */}
              {step === 3 && onlineOffered && fixedPrice && !sending ? (
                <div className="basis-full text-center">
                  <button
                    type="button"
                    onClick={() => setPayment(payNow ? "handover" : "online")}
                    className="text-link min-h-9 px-3 text-footnote font-semibold"
                  >
                    {payNow ? t("payLaterInstead") : t("payNowInstead", { percent: onlinePercent })}
                  </button>
                </div>
              ) : null}
            </div>
          )}
        </div>
      ) : null}
    </dialog>
  );

  // Keep help and the quote action in one reachable bar below the comparison.
  const stickyMobileBar = showStickyBar && !open ? (
    <div className="cart-sticky fixed inset-x-0 bottom-0 z-30 border-t border-(--color-border-soft) bg-white/95 px-4 pt-2.5 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden">
      <div className="mx-auto flex max-w-xl items-center gap-3">
        <a
          href={startedQuote ? fastOfferWhatsAppHref : buildPpfEnquiryWhatsAppUrl(locale)}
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
          onClick={() => openSheet(undefined, undefined, undefined, "sticky_quote")}
          className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-lg bg-(--color-brand) px-2 py-2 text-footnote font-semibold text-(--color-ink)"
        >
          {result ? t("launchViewBooking", { ref: result.ref }) : startedQuote ? t("launchResume") : t("stickyCtaQuote")}
          <ChevronIcon className="size-3.5 shrink-0 rtl:-scale-x-100" />
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div className="scroll-mt-24">
      {launcher}
      {sheet}
      {stickyMobileBar}
    </div>
  );
}
