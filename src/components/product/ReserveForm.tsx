"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { CloseIcon } from "@/components/ui/Icons";
import type { LocalizedText } from "@/data/products";
import { trackReserveWhatsApp } from "@/lib/analytics";
import { MAX_QTY, MOBILE_MAX, NAME_MAX, makeOrderRef, updateCheckoutDetails, useCheckoutDetails } from "@/lib/cart";
import { SITE } from "@/lib/constants";
import { normaliseMobile } from "@/lib/payments/validate";
import { buildReserveWhatsAppUrl } from "@/lib/whatsapp";

export type ReserveSubject = {
  /** Product name in the page's language. */
  name: string;
  /** What can be reserved: the size being looked at, or every size when a card can't know which. */
  options: Array<{ slug: string; size?: string; url: string }>;
};

/** `only` narrows a multi-size product to the size the shopper is looking at. */
export function reserveSubject(
  product: { slug: string; name: LocalizedText; variants?: Array<{ id: string; slug: string; size: LocalizedText }> },
  locale: "en" | "ar",
  only?: string,
): ReserveSubject {
  const url = `${SITE.url}/${locale}/b2c/products/${product.slug}`;
  const sizes = product.variants?.map((v) => ({ slug: v.slug, size: v.size[locale], url: `${url}?size=${v.id}` }));
  const options = sizes?.filter((s) => !only || s.slug === only);
  return { name: product.name[locale], options: options?.length ? options : [{ slug: only ?? product.slug, url }] };
}

/** An "Enquire & Reserve" button with the form it opens. */
export function ReserveButton({
  subject,
  className = "",
  children,
}: {
  subject: ReserveSubject;
  className?: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={className}
      >
        {children}
      </button>
      {open ? (
        <ReserveForm
          subject={subject}
          onClosed={() => {
            setOpen(false);
            trigger.current?.focus({ preventScroll: true });
          }}
        />
      ) : null}
    </>
  );
}

type Field = "name" | "mobile" | "qty";

/** Past this the form stops waiting for our server and goes to WhatsApp. */
const SAVE_TIMEOUT_MS = 8000;
/** Slightly longer than the sheet's exit animation: the fallback if animationend never comes. */
const CLOSE_FALLBACK_MS = 260;

const FIELD =
  "h-12 w-full rounded-xl bg-(--color-surface) px-3.5 text-footnote text-(--color-text) placeholder:text-(--color-text-subtle) focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-(--color-brand-deep)";

/**
 * Name, mobile and quantity for an out-of-stock product. The request is saved
 * on our side and then WhatsApp opens with the message ready. Whatever the
 * server says (or doesn't), WhatsApp still opens; only a field the server
 * rejects keeps the shopper on the form.
 */
export function ReserveForm({ subject, onClosed }: { subject: ReserveSubject; onClosed: () => void }) {
  const t = useTranslations("Cart");
  const tp = useTranslations("Products");
  const locale = useLocale() === "ar" ? "ar" : "en";
  // Name and mobile are remembered with the cart's checkout details.
  const saved = useCheckoutDetails();
  const [choice, setChoice] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [errors, setErrors] = useState<Partial<Record<Field, boolean>>>({});
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState<{ url: string; ref?: string; transactionId: string } | null>(null);
  const [closing, setClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const mobileRef = useRef<HTMLInputElement>(null);
  const websiteRef = useRef<HTMLInputElement>(null);
  const busy = useRef(false);
  const dismissed = useRef(false);
  const closeTimer = useRef(0);
  const titleId = useId();
  const nameId = useId();
  const mobileId = useId();
  const sizeId = useId();
  const option = subject.options[choice] ?? subject.options[0];
  const fullName = option.size ? `${subject.name} (${option.size})` : subject.name;

  useEffect(() => {
    dismissed.current = false;
    const d = dialogRef.current;
    if (d && !d.open) {
      d.showModal();
      titleRef.current?.focus();
    }
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      dismissed.current = true;
      html.style.overflow = prev;
      window.clearTimeout(closeTimer.current);
    };
  }, []);

  useEffect(() => {
    if (done) linkRef.current?.focus();
  }, [done]);

  const requestClose = () => {
    dismissed.current = true;
    const d = dialogRef.current;
    if (!d?.open || closeTimer.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.close();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(() => d.close(), CLOSE_FALLBACK_MS);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy.current) return;
    const name = saved.name.trim();
    const mobile = normaliseMobile(saved.mobile);
    const invalid = { name: name.length < 2, mobile: !mobile };
    setErrors(invalid);
    if (invalid.name || !mobile) {
      (invalid.name ? nameRef : mobileRef).current?.focus();
      return;
    }
    busy.current = true;
    setSending(true);
    let ref: string | undefined;
    const abort = new AbortController();
    const timer = window.setTimeout(() => abort.abort(), SAVE_TIMEOUT_MS);
    try {
      const res = await fetch("/api/reserve", {
        method: "POST",
        signal: abort.signal,
        keepalive: true,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: option.slug,
          qty: quantity,
          name,
          mobile,
          locale,
          website: websiteRef.current?.value ?? "",
        }),
      });
      const out = (await res.json().catch(() => null)) as { ok?: boolean; ref?: string; fields?: string[] } | null;
      const rejected = res.status === 422 ? (out?.fields ?? []) : [];
      if (rejected.some((f) => f === "name" || f === "mobile" || f === "qty")) {
        setErrors({ name: rejected.includes("name"), mobile: rejected.includes("mobile"), qty: rejected.includes("qty") });
        busy.current = false;
        setSending(false);
        return;
      }
      if (res.ok && out?.ok && typeof out.ref === "string") ref = out.ref;
    } catch {
      // Network failure or timeout: WhatsApp carries the request on its own.
    } finally {
      window.clearTimeout(timer);
    }
    if (dismissed.current) return;
    const url = buildReserveWhatsAppUrl({
      locale,
      productName: subject.name,
      size: option.size,
      qty: quantity,
      name,
      mobile,
      ref,
      productUrl: option.url,
    });
    const transactionId = ref ?? makeOrderRef();
    await trackReserveWhatsApp({ product: option.slug, transactionId });
    setDone({ url, ref, transactionId });
    setSending(false);
    busy.current = false;
    window.location.assign(url);
  };

  const textField = (
    key: "name" | "mobile",
    id: string,
    ref: typeof nameRef,
    props: { label: string; error: string; max: number; type?: string; autoComplete: string; placeholder?: string; dir?: "ltr" },
  ) => (
    <div>
      <label htmlFor={id} className="text-footnote font-semibold text-(--color-text)">
        {props.label} <span aria-hidden className="text-(--color-danger)">*</span>
      </label>
      <input
        ref={ref}
        id={id}
        type={props.type ?? "text"}
        dir={props.dir}
        required
        maxLength={props.max}
        autoComplete={props.autoComplete}
        placeholder={props.placeholder}
        value={saved[key]}
        aria-invalid={errors[key] || undefined}
        aria-describedby={errors[key] ? `${id}-error` : undefined}
        onChange={(e) => {
          updateCheckoutDetails({ [key]: e.target.value });
          setErrors((s) => ({ ...s, [key]: false }));
        }}
        className={`${FIELD} mt-1.5 ${props.dir === "ltr" ? "rtl:text-right" : ""} ${
          errors[key] ? "shadow-[0_0_0_2px_var(--color-danger)]" : "shadow-[0_0_0_1px_var(--color-border)]"
        }`}
      />
      {errors[key] ? (
        <p id={`${id}-error`} className="mt-1.5 text-caption font-medium text-(--color-danger)">
          {props.error}
        </p>
      ) : null}
    </div>
  );

  return createPortal(
    <dialog
      ref={dialogRef}
      className="wholesale-sheet text-start"
      aria-labelledby={titleId}
      data-closing={closing ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      onAnimationEnd={(e) => {
        if (closing && e.target === dialogRef.current) dialogRef.current?.close();
      }}
      onClose={(e) => {
        e.stopPropagation();
        dismissed.current = true;
        onClosed();
      }}
    >
      <span aria-hidden className="mx-auto mt-2.5 block h-1 w-9 shrink-0 rounded-full bg-(--color-border) sm:hidden" />
      <div className="flex shrink-0 items-start justify-between gap-2 ps-5 pe-2 pt-2 sm:pt-4">
        <div className="min-w-0 pt-2">
          <h2 ref={titleRef} id={titleId} tabIndex={-1} className="text-title-sm font-semibold text-(--color-text) outline-none">
            {tp("enquireReserve")}
          </h2>
          <p className="mt-0.5 line-clamp-2 text-footnote font-medium text-(--color-text-muted)">{fullName}</p>
        </div>
        <button
          type="button"
          aria-label={t("reserveClose")}
          onClick={requestClose}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--color-text-muted) transition-colors hover:bg-(--color-fill)"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>

      {done ? (
        <div role="status" className="flex flex-col gap-3 px-5 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
          <p className="text-body font-semibold text-(--color-text)">{t("reserveDoneTitle")}</p>
          <p className="text-footnote text-(--color-text-muted)">{t("reserveDoneBody")}</p>
          {done.ref ? (
            <p className="text-footnote text-(--color-text)">{t("reserveRef", { ref: done.ref })}</p>
          ) : null}
          <a
            ref={linkRef}
            href={done.url}
            target="_blank"
            rel="noopener noreferrer"
            data-placement="reserve"
            data-order-ref={done.transactionId}
            className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c plausible-event-product=${option.slug} ${buttonClasses("primary", "lg")} w-full font-semibold`}
          >
            <WhatsAppIcon className="h-5 w-5" />
            {t("reserveOpenWhatsApp")}
          </a>
        </div>
      ) : (
        <form noValidate onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">
            <p className="text-footnote text-(--color-text-muted)">{t("reserveIntro")}</p>
            {subject.options.length > 1 ? (
              <div>
                <label htmlFor={sizeId} className="text-footnote font-semibold text-(--color-text)">
                  {tp("size")}
                </label>
                <select
                  id={sizeId}
                  value={choice}
                  onChange={(e) => setChoice(Number(e.target.value))}
                  className={`${FIELD} mt-1.5 shadow-[0_0_0_1px_var(--color-border)]`}
                >
                  {subject.options.map((o, i) => (
                    <option key={o.slug} value={i}>
                      {o.size}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            {textField("name", nameId, nameRef, {
              label: t("nameLabel"),
              error: t("nameError"),
              max: NAME_MAX,
              autoComplete: "name",
            })}
            {textField("mobile", mobileId, mobileRef, {
              label: t("mobileLabel"),
              error: t("mobileErrorAny"),
              max: MOBILE_MAX,
              type: "tel",
              autoComplete: "tel",
              placeholder: t("mobilePlaceholder"),
              dir: "ltr",
            })}
            <div className="flex items-center justify-between gap-3">
              <span className="text-footnote font-semibold text-(--color-text)">{tp("quantity")}</span>
              <QuantityStepper value={quantity} onChange={setQuantity} name={fullName} max={MAX_QTY.b2c} />
            </div>
            {/* Honeypot: people never see or reach it. */}
            <input
              ref={websiteRef}
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              aria-hidden
              className="pointer-events-none absolute h-px w-px opacity-0"
            />
          </div>
          <div className="flex shrink-0 flex-col gap-2 border-t border-(--color-border-soft) px-5 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <button type="submit" aria-busy={sending || undefined} disabled={sending} className={`${buttonClasses("primary", "lg")} w-full font-semibold`}>
              <WhatsAppIcon className="h-5 w-5" />
              {sending ? t("reserveSending") : t("reserveSubmit")}
            </button>
            <p className="text-center text-caption text-(--color-text-muted)">{t("reserveNote")}</p>
          </div>
        </form>
      )}
    </dialog>,
    document.body,
  );
}
