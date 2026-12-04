"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { AlertIcon, CloseIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { updateQuoteDetails, useQuoteDetails } from "@/lib/cart";
import { trackWholesaleFormOpen } from "@/lib/analytics";
import {
  ADDRESS_MAX,
  COMPANY_MAX,
  ITEMS_MAX,
  WHOLESALE_FIELD_ORDER,
  WHOLESALE_UNITS,
  buildWholesaleWhatsAppUrl,
  parseWholesaleQuantity,
  validateWholesale,
  type QuantityMode,
  type WholesaleField,
  type WholesaleUnit,
} from "@/lib/wholesale";

export type WholesaleSubject = {
  /** As the buyer sees it, in the page's language. */
  name: string;
  /** Absolute page link, sent in the message. */
  url: string;
  /** Analytics product dimension. */
  slug?: string;
};

type Props = {
  /** The product (or brand) asked about. Absent for a general trade inquiry. */
  subject?: WholesaleSubject;
  /** Defaults to "number" for a product, "list" otherwise. */
  quantityMode?: QuantityMode;
  defaultUnit?: WholesaleUnit;
  /**
   * The product also sells at the shop price: the form points a few-units
   * buyer there. With `href`, a link; without, "add it to your cart".
   */
  retail?: { href?: string };
  /** Analytics: where the button sits (sent as `placement`). */
  placement: string;
  className?: string;
  /** Rendered inside the trigger button. */
  children: React.ReactNode;
};

/** Slightly longer than the 240ms exit animation: the fallback if animationend never comes. */
const CLOSE_FALLBACK_MS = 260;

const FIELD =
  "mt-1.5 rounded-xl bg-(--color-surface) px-3.5 text-footnote text-(--color-text) placeholder:text-(--color-text-subtle) focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-(--color-brand-deep)";
const FIELD_OK = "shadow-[0_0_0_1px_var(--color-border)]";
const FIELD_ERROR = "shadow-[0_0_0_2px_var(--color-danger)]";

/**
 * "Inquire for Wholesale" trigger + the short form it opens.
 *
 * The WhatsApp hand-off is the same as before; the form only makes the buyer
 * give their company, full address and the quantity first, and the message
 * opens with those answers in it. Company and address are remembered on the
 * device (shared with the wholesale quote tray), so a repeat buyer only types
 * the quantity.
 *
 * Like the cart checkout, the send control is a real wa.me <a> only while the
 * form is valid: the analytics listener counts anchor clicks in the capture
 * phase, so an incomplete form must not be an anchor at all or it would
 * report an inquiry that never happened.
 */
export function WholesaleInquiryButton({
  subject,
  quantityMode,
  defaultUnit = "cartons",
  retail,
  placement,
  className = "",
  children,
}: Props) {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const mode: QuantityMode = quantityMode ?? (subject ? "number" : "list");

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          setOpen(true);
          trackWholesaleFormOpen({ placement, product: subject?.slug });
        }}
        className={className}
      >
        {children}
      </button>
      {open
        ? createPortal(
            <WholesaleInquiryDialog
              subject={subject}
              mode={mode}
              defaultUnit={defaultUnit}
              retail={retail}
              placement={placement}
              onClosed={() => {
                setOpen(false);
                triggerRef.current?.focus({ preventScroll: true });
              }}
            />,
            document.body,
          )
        : null}
    </>
  );
}

function WholesaleInquiryDialog({
  subject,
  mode,
  defaultUnit,
  retail,
  placement,
  onClosed,
}: {
  subject?: WholesaleSubject;
  mode: QuantityMode;
  defaultUnit: WholesaleUnit;
  retail?: { href?: string };
  placement: string;
  onClosed: () => void;
}) {
  const t = useTranslations("Wholesale");
  const locale = useLocale() === "ar" ? "ar" : "en";
  const saved = useQuoteDetails();
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState<WholesaleUnit>(defaultUnit);
  const [items, setItems] = useState("");
  const [touched, setTouched] = useState<Partial<Record<WholesaleField, boolean>>>({});
  const [attempted, setAttempted] = useState(false);
  const [closing, setClosing] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const sendRef = useRef<HTMLAnchorElement>(null);
  const companyRef = useRef<HTMLInputElement>(null);
  const addressRef = useRef<HTMLTextAreaElement>(null);
  const quantityRef = useRef<HTMLInputElement>(null);
  const itemsRef = useRef<HTMLTextAreaElement>(null);
  const closeTimer = useRef(0);
  const sentTimer = useRef(0);
  const titleId = useId();
  const introId = useId();
  const ids = {
    companyName: useId(),
    address: useId(),
    quantity: useId(),
    unit: useId(),
    items: useId(),
  };

  const fields = { companyName: saved.companyName, address: saved.address, quantity, items };
  const errors = validateWholesale(fields, mode);
  const valid = WHOLESALE_FIELD_ORDER.every((k) => !errors[k]);
  const showError = (k: WholesaleField) => Boolean(errors[k] && (touched[k] || attempted));
  const touch = (k: WholesaleField) => () => setTouched((s) => ({ ...s, [k]: true }));

  const finishClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = 0;
    dialogRef.current?.close();
  }, []);

  const requestClose = useCallback(() => {
    if (!dialogRef.current?.open || closeTimer.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      dialogRef.current.close();
      return;
    }
    setClosing(true);
    closeTimer.current = window.setTimeout(finishClose, CLOSE_FALLBACK_MS);
  }, [finishClose]);

  useEffect(() => {
    const d = dialogRef.current;
    if (d && !d.open) {
      d.showModal();
      titleRef.current?.focus();
    }
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev;
      window.clearTimeout(closeTimer.current);
      window.clearTimeout(sentTimer.current);
    };
  }, []);

  const quantityText =
    mode === "number"
      ? (() => {
          const n = parseWholesaleQuantity(quantity);
          return n === null ? "" : t(`unitCount.${unit}`, { count: n });
        })()
      : items;

  const whatsappUrl = valid
    ? buildWholesaleWhatsAppUrl({
        locale,
        subject: subject ? { name: subject.name, url: subject.url } : undefined,
        companyName: saved.companyName,
        address: saved.address,
        mode,
        quantityText,
      })
    : "";

  const onInvalidSend = () => {
    setAttempted(true);
    const first = WHOLESALE_FIELD_ORDER.find((k) => errors[k]);
    const target = { companyName: companyRef, address: addressRef, quantity: quantityRef, items: itemsRef };
    if (first) target[first].current?.focus();
  };

  // WhatsApp opens in a new tab / the app; the form closes behind it, keeping
  // company and address for the next inquiry.
  const onSent = () => {
    window.clearTimeout(sentTimer.current);
    sentTimer.current = window.setTimeout(requestClose, 400);
  };

  const plausible = `plausible-event-name=whatsapp_wholesale_click plausible-event-audience=b2b${
    subject?.slug ? ` plausible-event-product=${subject.slug}` : ""
  }`;

  const errorId = (k: WholesaleField) => `${ids[k as keyof typeof ids]}-error`;
  const fieldClass = (k: WholesaleField) => `${FIELD} ${showError(k) ? FIELD_ERROR : FIELD_OK}`;
  const describedBy = (k: WholesaleField, hintId?: string) =>
    [hintId, showError(k) ? errorId(k) : null].filter(Boolean).join(" ") || undefined;

  return (
    <dialog
      ref={dialogRef}
      className="wholesale-sheet"
      aria-labelledby={titleId}
      aria-describedby={introId}
      data-closing={closing ? "" : undefined}
      onCancel={(e) => {
        e.preventDefault();
        requestClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) requestClose();
      }}
      onAnimationEnd={(e) => {
        if (closing && e.target === dialogRef.current) finishClose();
      }}
      onClose={() => {
        window.clearTimeout(closeTimer.current);
        closeTimer.current = 0;
        onClosed();
      }}
    >
      <span
        aria-hidden
        className="mx-auto mt-2.5 block h-1 w-9 shrink-0 rounded-full bg-(--color-border) sm:hidden"
      />
      <div className="flex shrink-0 items-start justify-between gap-2 ps-5 pe-2 pt-2 sm:pt-4">
        <div className="min-w-0 pt-2">
          <h2
            ref={titleRef}
            id={titleId}
            tabIndex={-1}
            className="text-title-sm font-semibold text-(--color-text) outline-none"
          >
            {t("title")}
          </h2>
          {subject ? (
            <p className="mt-0.5 line-clamp-2 text-footnote font-medium text-(--color-text-muted)">
              {subject.name}
            </p>
          ) : null}
        </div>
        <button
          type="button"
          aria-label={t("close")}
          onClick={requestClose}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--color-text-muted) transition-colors hover:bg-(--color-fill)"
        >
          <CloseIcon className="h-5 w-5" />
        </button>
      </div>

      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) sendRef.current?.click();
          else onInvalidSend();
        }}
        className="flex min-h-0 flex-1 flex-col"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-5 pb-4 pt-2">
          <p id={introId} className="text-footnote text-(--color-text-muted)">
            {t("intro")}
          </p>

          <div>
            <label htmlFor={ids.companyName} className="text-footnote font-semibold text-(--color-text)">
              {t("companyLabel")} <span aria-hidden className="text-(--color-danger)">*</span>
            </label>
            <input
              ref={companyRef}
              id={ids.companyName}
              type="text"
              required
              aria-required
              aria-invalid={showError("companyName") || undefined}
              aria-describedby={describedBy("companyName")}
              maxLength={COMPANY_MAX}
              autoComplete="organization"
              value={saved.companyName}
              placeholder={t("companyPlaceholder")}
              onChange={(e) => updateQuoteDetails({ companyName: e.target.value })}
              onBlur={touch("companyName")}
              className={`${fieldClass("companyName")} h-12 w-full`}
            />
            {showError("companyName") ? (
              <p id={errorId("companyName")} className="mt-1.5 text-caption font-medium text-(--color-danger)">
                {t("companyError")}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor={ids.address} className="text-footnote font-semibold text-(--color-text)">
              {t("addressLabel")} <span aria-hidden className="text-(--color-danger)">*</span>
            </label>
            <textarea
              ref={addressRef}
              id={ids.address}
              rows={2}
              required
              aria-required
              aria-invalid={showError("address") || undefined}
              aria-describedby={describedBy("address")}
              maxLength={ADDRESS_MAX}
              autoComplete="street-address"
              value={saved.address}
              placeholder={t("addressPlaceholder")}
              onChange={(e) => updateQuoteDetails({ address: e.target.value })}
              onBlur={touch("address")}
              className={`${fieldClass("address")} w-full resize-y py-2.5`}
            />
            {showError("address") ? (
              <p id={errorId("address")} className="mt-1.5 text-caption font-medium text-(--color-danger)">
                {t("addressError")}
              </p>
            ) : null}
          </div>

          {mode === "number" ? (
            <div>
              <label htmlFor={ids.quantity} className="text-footnote font-semibold text-(--color-text)">
                {t("quantityLabel")} <span aria-hidden className="text-(--color-danger)">*</span>
              </label>
              <div className="flex gap-2">
                <input
                  ref={quantityRef}
                  id={ids.quantity}
                  type="text"
                  inputMode="numeric"
                  required
                  aria-required
                  aria-invalid={showError("quantity") || undefined}
                  aria-describedby={describedBy("quantity")}
                  maxLength={8}
                  autoComplete="off"
                  value={quantity}
                  placeholder={t("quantityPlaceholder")}
                  onChange={(e) => setQuantity(e.target.value)}
                  onBlur={touch("quantity")}
                  className={`${fieldClass("quantity")} ltr-nums h-12 w-0 min-w-0 flex-1`}
                />
                <label htmlFor={ids.unit} className="sr-only">
                  {t("unitLabel")}
                </label>
                <select
                  id={ids.unit}
                  value={unit}
                  onChange={(e) => setUnit(e.target.value as WholesaleUnit)}
                  className={`${FIELD} ${FIELD_OK} h-12 w-32 shrink-0 px-3 sm:w-36`}
                >
                  {WHOLESALE_UNITS.map((u) => (
                    <option key={u} value={u}>
                      {t(`unit.${u}`)}
                    </option>
                  ))}
                </select>
              </div>
              {showError("quantity") ? (
                <p id={errorId("quantity")} className="mt-1.5 text-caption font-medium text-(--color-danger)">
                  {t("quantityError")}
                </p>
              ) : null}
            </div>
          ) : (
            <div>
              <label htmlFor={ids.items} className="text-footnote font-semibold text-(--color-text)">
                {t("itemsLabel")} <span aria-hidden className="text-(--color-danger)">*</span>
              </label>
              <textarea
                ref={itemsRef}
                id={ids.items}
                rows={3}
                required
                aria-required
                aria-invalid={showError("items") || undefined}
                aria-describedby={describedBy("items")}
                maxLength={ITEMS_MAX}
                value={items}
                placeholder={t("itemsPlaceholder")}
                onChange={(e) => setItems(e.target.value)}
                onBlur={touch("items")}
                className={`${fieldClass("items")} w-full resize-y py-2.5`}
              />
              {showError("items") ? (
                <p id={errorId("items")} className="mt-1.5 text-caption font-medium text-(--color-danger)">
                  {t("itemsError")}
                </p>
              ) : null}
            </div>
          )}

          {retail ? (
            <p className="rounded-xl bg-(--color-fill) px-3.5 py-2.5 text-caption text-(--color-text-muted)">
              {t("retailHint")}{" "}
              {retail.href ? (
                <Link
                  href={retail.href}
                  onClick={requestClose}
                  className="font-semibold text-(--color-link) underline-offset-2 hover:underline"
                >
                  {t("retailLink")}
                </Link>
              ) : (
                t("retailCart")
              )}
            </p>
          ) : null}
        </div>

        <div className="flex shrink-0 flex-col gap-2 border-t border-(--color-border-soft) bg-(--color-surface) px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:pb-4">
          {attempted && !valid ? (
            <p
              role="alert"
              className="flex items-center gap-2 rounded-xl bg-(--color-danger)/10 px-3.5 py-2.5 text-caption font-medium text-(--color-danger)"
            >
              <AlertIcon className="h-4 w-4 shrink-0" />
              {t("fixErrors")}
            </p>
          ) : null}
          {valid ? (
            <>
              {/* Enter in a field submits: the form clicks this anchor. */}
              <button type="submit" hidden tabIndex={-1} />
              <a
                ref={sendRef}
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onSent}
                data-placement={placement}
                className={`${plausible} ${buttonClasses("primary", "lg")} w-full font-semibold`}
              >
                <WhatsAppIcon className="h-5 w-5" />
                {t("send")}
              </a>
            </>
          ) : (
            <button type="submit" className={`${buttonClasses("primary", "lg")} w-full font-semibold`}>
              <WhatsAppIcon className="h-5 w-5" />
              {t("send")}
            </button>
          )}
          <p className="text-center text-caption text-(--color-text-muted)">{t("sendHint")}</p>
        </div>
      </form>
    </dialog>
  );
}
