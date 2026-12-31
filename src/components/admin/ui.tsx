"use client";

/**
 * The parts every admin screen is built from. The rule behind them: one main
 * action per screen, always the gold button in the dark bar at the bottom,
 * under the thumb. Nothing else is gold.
 */

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { call, CallError, newKey, spentKeys, type Json } from "./api";
import { BackLink } from "./BackLink";
import { formatAmount, latinDigits, parseAmount } from "./format";
import { Icon, type IconName } from "./icons";
import type { OpName, OpResult } from "@/lib/admin/ops";

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ── page ────────────────────────────────────────────────────────────────────

/** Page heading. `back` is where the arrow goes unless you came from a list; `children` are small buttons on the right. */
export function PageHead({ title, back, sub, children }: { title: string; back?: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="no-print flex items-start gap-2 px-4 pt-5 pb-4 lg:px-8 lg:pt-8">
      {back && <BackLink href={back} />}
      <div className={cx("min-w-0 flex-1", back ? "pt-1" : "pt-0.5")}>
        <h1 className="text-2xl leading-9 font-bold tracking-tight text-balance">{title}</h1>
        {sub && <div className="mt-0.5 text-soft">{sub}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2">{children}</div>}
    </header>
  );
}

/** Page content with the right margins. `wide` for tables and two-column screens. */
export function Body({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return <div className={cx("flex flex-col gap-5 px-4 lg:px-8", wide ? "max-w-6xl" : "max-w-3xl")}>{children}</div>;
}

/** A white block. `title` names it; rows inside use <Rows>. */
export function Panel({ title, action, children, pad = true, className }: { title?: string; action?: React.ReactNode; children: React.ReactNode; pad?: boolean; className?: string }) {
  return (
    <section className={className}>
      {(title || action) && (
        <div className="mb-2 flex min-h-8 items-center justify-between gap-3">
          {title && <h2 className="text-base font-semibold">{title}</h2>}
          {action}
        </div>
      )}
      <div className={cx("overflow-hidden rounded-panel border border-line bg-panel", pad && "p-4")}>{children}</div>
    </section>
  );
}

/** A list with lines between its rows. Put it in <Panel pad={false}>. */
export function Rows({ children }: { children: React.ReactNode }) {
  return <ul className="divide-y divide-line">{children}</ul>;
}

/** One row: a link, a button, or plain. Left picture or icon, main words, then a value on the right. */
export function Row({ href, onClick, start, title, sub, end, endSub, strike, disabled }: {
  href?: string; onClick?: () => void; start?: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; end?: React.ReactNode; endSub?: React.ReactNode; strike?: boolean; disabled?: boolean;
}) {
  const body = (
    <>
      {start}
      <span className="min-w-0 flex-1">
        <span className={cx("block font-medium [overflow-wrap:anywhere]", strike && "text-soft line-through")}>{title}</span>
        {sub && <span className="block text-sm text-soft [overflow-wrap:anywhere]">{sub}</span>}
      </span>
      {(end || endSub) && (
        <span className="shrink-0 text-right">
          {end && <span className="block font-semibold tabular-nums">{end}</span>}
          {endSub && <span className="block text-sm text-soft">{endSub}</span>}
        </span>
      )}
    </>
  );
  const look = "flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left";
  const press = "hover:bg-ground active:bg-sunk focus-visible:-outline-offset-4";
  return (
    <li>
      {href ? <Link href={href} className={cx(look, press)}>{body}</Link>
        : onClick ? <button type="button" onClick={onClick} disabled={disabled} className={cx(look, press, "disabled:opacity-50")}>{body}</button>
        : <div className={look}>{body}</div>}
    </li>
  );
}

/** Two columns of names and values (a receipt's totals, a customer's details). */
export function Facts({ rows }: { rows: ([React.ReactNode, React.ReactNode] | [React.ReactNode, React.ReactNode, "strong"] | null | false)[] }) {
  return (
    <dl className="flex flex-col gap-1.5">
      {rows.map((r, i) => r && (
        <div key={i} className={cx("flex items-baseline justify-between gap-4", r[2] && "text-lg font-bold")}>
          <dt className={r[2] ? "" : "text-soft"}>{r[0]}</dt>
          <dd className="text-right tabular-nums [overflow-wrap:anywhere]">{r[1]}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * Small facts in one line: name, plate, number. Each keeps its own reading
 * direction, so an Arabic name does not move the numbers beside it.
 */
export function Parts({ list }: { list: (string | null | undefined | false)[] }) {
  return list.filter((x): x is string => Boolean(x)).map((x, i) => (
    <Fragment key={i}>{i > 0 && ", "}<bdi lang={/[\u0600-\u06ff]/.test(x) ? "ar" : undefined}>{x}</bdi></Fragment>
  ));
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-start gap-3 rounded-panel border border-dashed border-line px-4 py-6">
      <div>
        <p className="font-semibold">{title}</p>
        {text && <p className="text-soft">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export type Tone = "good" | "bad" | "gold" | "info" | "plain";
const TONES: Record<Tone, string> = { good: "bg-good-pale text-good", bad: "bg-bad-pale text-bad", gold: "bg-gold-pale text-gold-ink", info: "bg-info-pale text-info", plain: "bg-sunk text-ink" };

/** `wrap`: for long words in a narrow card, which would otherwise push the page wider than the phone. */
export function Badge({ tone = "plain", wrap, children }: { tone?: Tone; wrap?: boolean; children: React.ReactNode }) {
  return <span className={cx("inline-block rounded-md px-2 py-0.5 text-sm font-semibold", !wrap && "whitespace-nowrap", TONES[tone])}>{children}</span>;
}

/** A message that stays on the page. `tone="bad"` is read out at once. */
export function Notice({ tone = "info", title, children }: { tone?: Tone; title?: string; children?: React.ReactNode }) {
  return (
    <div role={tone === "bad" ? "alert" : "status"} className={cx("rounded-key px-4 py-3", TONES[tone])}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div>{children}</div>}
    </div>
  );
}

// ── buttons ─────────────────────────────────────────────────────────────────

export type ButtonKind = "main" | "plain" | "quiet" | "danger" | "dark";
const KINDS: Record<ButtonKind, string> = {
  main: "bg-gold text-ink hover:bg-gold-press active:bg-gold-press",
  plain: "border border-line bg-panel text-ink hover:bg-ground active:bg-sunk",
  quiet: "text-ink underline decoration-[#aab2bd] underline-offset-4 hover:decoration-ink",
  danger: "border border-bad/30 bg-panel text-bad hover:bg-bad-pale",
  dark: "bg-till text-white hover:bg-till-soft",
};
const buttonLook = (kind: ButtonKind, size: "md" | "lg" | "sm", full?: boolean) =>
  cx("inline-flex items-center justify-center gap-2 rounded-key py-2 text-center font-semibold select-none disabled:cursor-not-allowed disabled:opacity-45", KINDS[kind],
    size === "lg" ? "min-h-14 px-6 text-lg" : size === "sm" ? "min-h-11 px-3 text-sm" : "min-h-12 px-4", full && "w-full");

type ButtonBase = { kind?: ButtonKind; size?: "md" | "lg" | "sm"; full?: boolean; icon?: IconName; children: React.ReactNode };

export function Button({ kind = "plain", size = "md", full, icon, busy, children, className, disabled, ...rest }: ButtonBase & { busy?: boolean } & React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} disabled={disabled || busy} aria-busy={busy || undefined} className={cx(buttonLook(kind, size, full), className)}>
      {icon && <Icon name={icon} size={20} />}
      {busy ? "Saving…" : children}
    </button>
  );
}

export function LinkButton({ kind = "plain", size = "md", full, icon, children, href, className, ...rest }: ButtonBase & { href: string } & Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const look = cx(buttonLook(kind, size, full), className);
  const inside = <>{icon && <Icon name={icon} size={20} />}{children}</>;
  return /^(https?:|\/api\/|tel:|mailto:)/.test(href)
    ? <a {...rest} href={href} className={look} {...(href.startsWith("http") ? { target: "_blank", rel: "noreferrer" } : {})}>{inside}</a>
    : <Link {...rest} href={href} className={look}>{inside}</Link>;
}

/** The till: a dark bar at the bottom holding the one main button, with the amount beside it when there is one. */
export function TillBar({ label, amount, children }: { label?: React.ReactNode; amount?: React.ReactNode; children: React.ReactNode }) {
  return (
    <>
      <div aria-hidden className="h-24 print:hidden" />
      <div className="no-print fixed inset-x-0 bottom-[calc(var(--tabs)+var(--safe))] z-20 border-b border-white/10 bg-till px-4 py-3 text-white lg:left-56 lg:border-0 lg:px-8">
        <div className="flex max-w-6xl items-center gap-4">
          {(label || amount) && (
            <div className="min-w-fit flex-1">
              {label && <div className="line-clamp-2 max-w-[44vw] text-sm leading-snug text-white/70 sm:max-w-none">{label}</div>}
              {amount && <div className="text-2xl leading-8 whitespace-nowrap font-bold tabular-nums" aria-live="polite">{amount}</div>}
            </div>
          )}
          <div className={cx("flex min-w-0 items-center gap-2", !(label || amount) && "w-full [&>*]:flex-1 lg:ml-auto lg:w-auto lg:[&>*]:flex-none lg:[&>*]:min-w-56")}>{children}</div>
        </div>
      </div>
    </>
  );
}

// ── fields ──────────────────────────────────────────────────────────────────

const INPUT = "block min-h-12 w-full rounded-key border border-[#b9c0ca] bg-panel px-3.5 py-2.5 text-ink placeholder:text-[#767e8a] focus:border-info focus:outline-2 focus:outline-info/40 disabled:bg-sunk aria-[invalid=true]:border-bad";

/** A labelled field. Give it the input as a function so label, hint and error stay tied to it. */
export function Field({ label, hint, error, optional, children }: {
  label: React.ReactNode; hint?: React.ReactNode; error?: string | null; optional?: boolean; children: (a: { id: string; "aria-describedby"?: string; "aria-invalid"?: true; className: string }) => React.ReactNode;
}) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}{optional && <span className="font-normal text-soft"> (optional)</span>}
      </label>
      {children({ id, ...(note ? { "aria-describedby": `${id}-n` } : {}), ...(error ? { "aria-invalid": true as const } : {}), className: INPUT })}
      {note && <p id={`${id}-n`} className={cx("mt-1.5 text-sm", error ? "font-medium text-bad" : "text-soft")}>{note}</p>}
    </div>
  );
}

/** The field a sheet puts the cursor in. A sheet opens after its fields appear, so React's own autoFocus comes too early there. */
const cursor = (first: boolean | undefined) => (first ? { "data-first-field": "" } : {});
/** Typing replaces the amount that is there, instead of adding digits to it. */
const selectAll = (e: React.FocusEvent<HTMLInputElement>) => e.target.select();

type Text = { label: React.ReactNode; hint?: React.ReactNode; error?: string | null; optional?: boolean; value: string; onChange: (value: string) => void };

export function TextField({ label, hint, error, optional, value, onChange, rows, ...rest }: Text & { rows?: number } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(a) => rows
        ? <textarea {...a} rows={rows} value={value} onChange={(e) => onChange(e.target.value)} dir={rest.dir} lang={rest.lang} placeholder={rest.placeholder} maxLength={rest.maxLength} />
        : <input {...a} {...cursor(rest.autoFocus)} autoComplete="off" {...rest} value={value} onChange={(e) => onChange(e.target.value)} />}
    </Field>
  );
}

/** An amount in QAR, kept as typed. Read it with parseAmount(value): dirhams, or null when it is not an amount. */
export function MoneyField({ label, hint, error, optional, value, onChange, ...rest }: Text & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  const bad = value.trim() !== "" && parseAmount(value) === null;
  return (
    <Field label={label} hint={hint} error={error ?? (bad ? "Type an amount like 45 or 2.50" : null)} optional={optional}>
      {(a) => (
        <div className="relative">
          <span aria-hidden className="pointer-events-none absolute inset-y-0 left-3.5 flex items-center text-soft">QAR</span>
          <input autoComplete="off" {...cursor(rest.autoFocus)} onFocus={selectAll} {...rest} {...a} inputMode="decimal" enterKeyHint="done" className={cx(a.className, "pl-14 text-lg font-semibold tabular-nums")} value={value} onChange={(e) => onChange(latinDigits(e.target.value))} />
        </div>
      )}
    </Field>
  );
}

/** A whole number, kept as typed. Read it with parseCount(value). */
export function CountField({ label, hint, error, optional, value, onChange, unit, ...rest }: Text & { unit?: string } & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange">) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(a) => (
        <div className="relative">
          <input autoComplete="off" {...cursor(rest.autoFocus)} onFocus={selectAll} {...rest} {...a} inputMode="numeric" enterKeyHint="done" className={cx(a.className, "text-lg font-semibold tabular-nums", unit && "pr-16")} value={value} onChange={(e) => onChange(latinDigits(e.target.value).replace(/[^\d]/g, "").slice(0, 7))} />
          {unit && <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center text-soft">{unit}</span>}
        </div>
      )}
    </Field>
  );
}
export function parseCount(typed: string): number | null {
  return /^\d{1,7}$/.test(typed.trim()) ? Number(typed) : null;
}
/** Dirhams → what goes in a MoneyField ("45", "2.50"), empty for null. */
export const typedAmount = (dh: number | null | undefined) => (dh === null || dh === undefined ? "" : formatAmount(dh).replace(/,/g, ""));

export function SelectField({ label, hint, error, optional, value, onChange, options, disabled }: Text & { options: (string | { value: string; label: string })[]; disabled?: boolean }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional}>
      {(a) => (
        <select {...a} value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          {options.map((o) => (typeof o === "string" ? { value: o, label: o } : o)).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      )}
    </Field>
  );
}

/** Big buttons to pick one of a few. */
export function Choice<T extends string>({ label, value, onChange, options, columns }: { label: string; value: T | null; onChange: (value: T) => void; options: { value: T; label: React.ReactNode; hint?: string; disabled?: boolean }[]; columns?: 2 | 3 | 4 }) {
  const name = useId();
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className={cx("grid gap-2", columns === 2 ? "grid-cols-2" : columns === 3 ? "grid-cols-3" : columns === 4 ? "grid-cols-2 sm:grid-cols-4" : "auto-cols-fr grid-flow-col")}>
        {options.map((o) => (
          <label key={o.value} className={cx("flex min-h-12 cursor-pointer flex-col items-center justify-center rounded-key border px-2 py-2 text-center font-medium has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-info",
            value === o.value ? "border-ink bg-ink text-white" : "border-line bg-panel hover:bg-ground", o.disabled && "cursor-not-allowed opacity-45")}>
            <input type="radio" name={name} className="sr-only" checked={value === o.value} disabled={o.disabled} onChange={() => onChange(o.value)} />
            {o.label}
            {o.hint && <span className={cx("text-sm font-normal", value === o.value ? "text-white/75" : "text-soft")}>{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, hint, checked, onChange, disabled }: { label: React.ReactNode; hint?: React.ReactNode; checked: boolean; onChange: (on: boolean) => void; disabled?: boolean }) {
  return (
    <label className={cx("flex min-h-12 cursor-pointer items-center justify-between gap-4", disabled && "cursor-not-allowed opacity-50")}>
      <span className="min-w-0">
        <span className="block font-medium">{label}</span>
        {hint && <span className="block text-sm text-soft">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden className="relative h-8 w-14 shrink-0 rounded-full bg-[#aab2bd] transition-colors peer-checked:bg-good peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-info after:absolute after:top-1 after:left-1 after:size-6 after:rounded-full after:bg-white after:transition-transform peer-checked:after:translate-x-6" />
    </label>
  );
}

/** − 2 +  with the number also typeable. */
export function Stepper({ label, value, onChange, min = 1, max = 9999 }: { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number }) {
  const [typed, setTyped] = useState<string | null>(null);
  const set = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  const key = "grid size-11 place-items-center rounded-key border border-line bg-panel hover:bg-ground active:bg-sunk disabled:opacity-40";
  return (
    <div role="group" aria-label={label} className="flex shrink-0 items-center gap-1">
      <button type="button" className={key} aria-label={`One less ${label}`} disabled={value <= min} onClick={() => set(value - 1)}><Icon name="minus" size={20} /></button>
      <input aria-label={label} inputMode="numeric" enterKeyHint="done" className="h-11 w-12 rounded-key text-center text-lg font-bold tabular-nums" value={typed ?? String(value)}
        onFocus={(e) => e.target.select()} onChange={(e) => { const t = latinDigits(e.target.value).replace(/\D/g, "").slice(0, 4); setTyped(t); if (t !== "" && Number(t) >= min) set(Number(t)); }}
        onBlur={() => setTyped(null)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />
      <button type="button" className={key} aria-label={`One more ${label}`} disabled={value >= max} onClick={() => set(value + 1)}><Icon name="plus" size={20} /></button>
    </div>
  );
}

/** The search box used on every list. `onScan` adds the camera button. */
export function SearchBox({ value, onChange, placeholder, onEnter, onScan, autoFocus, label = "Search" }: { value: string; onChange: (value: string) => void; placeholder: string; onEnter?: () => void; onScan?: () => void; autoFocus?: boolean; label?: string }) {
  return (
    <div className="flex gap-2">
      <div className="relative min-w-0 flex-1">
        <Icon name="search" size={20} className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-soft" />
        <input type="search" aria-label={label} autoComplete="off" autoCorrect="off" spellCheck={false} {...cursor(autoFocus)} autoFocus={autoFocus} enterKeyHint="search" placeholder={placeholder} value={value}
          onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); onEnter?.(); } }} className={cx(INPUT, "pr-12 pl-11")} />
        {value && <button type="button" aria-label="Clear search" onClick={() => onChange("")} className="absolute top-1/2 right-0.5 grid size-11 -translate-y-1/2 place-items-center rounded-key text-soft"><Icon name="close" size={18} /></button>}
      </div>
      {onScan && <button type="button" aria-label="Scan a barcode" onClick={onScan} className="grid size-12 shrink-0 place-items-center rounded-key border border-[#b9c0ca] bg-panel hover:bg-ground"><Icon name="scan" /></button>}
    </div>
  );
}

/** Links that switch what a page shows (each is an address, so Back works). */
export function Tabs({ label, items, active }: { label: string; items: { href: string; label: string; count?: number }[]; active: string }) {
  const bar = useRef<HTMLElement>(null);
  useEffect(() => {
    // On a phone the chosen one may be off to the side: bring it into view, without moving the page.
    const nav = bar.current;
    const on = nav?.querySelector<HTMLElement>("[aria-current]");
    if (nav && on) nav.scrollLeft = on.offsetLeft - nav.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }, [active]);
  return (
    <nav ref={bar} aria-label={label} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
      {items.map((t) => (
        <Link key={t.href} href={t.href} scroll={false} aria-current={t.href === active ? "page" : undefined}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-key border border-line bg-panel px-4 font-medium whitespace-nowrap hover:bg-ground aria-[current]:border-ink aria-[current]:bg-ink aria-[current]:text-white">
          {t.label}{t.count ? <span className="tabular-nums opacity-75">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}

/** A product picture, or a plain square when there is none. */
export function Thumb({ src, size = 48 }: { src: string | null; size?: number }) {
  return src
    ? <Image src={src} alt="" width={size * 2} height={size * 2} sizes={`${size}px`} style={{ width: size, height: size }} className="shrink-0 rounded-lg border border-line bg-white object-contain" />
    : <span aria-hidden style={{ width: size, height: size }} className="grid shrink-0 place-items-center rounded-lg bg-sunk text-soft"><Icon name="stock" size={Math.round(size / 2)} /></span>;
}

// ── sheets ──────────────────────────────────────────────────────────────────

/** A sheet from the bottom on a phone, a box in the middle on a computer. `footer` keeps the main button in reach. */
export function Sheet({ open, onClose, title, children, footer, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) {
  const box = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = box.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      d.querySelector<HTMLElement>("[data-first-field]")?.focus();
    }
    if (!open && d.open) d.close();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    document.documentElement.style.overflow = "hidden";
    return () => { document.documentElement.style.overflow = ""; };
  }, [open]);
  return (
    <dialog ref={box} aria-labelledby={id} onCancel={(e) => { if (e.target !== e.currentTarget) return; e.preventDefault(); onClose(); }} onClose={(e) => { if (e.target === e.currentTarget && open) onClose(); /* not when a sheet inside this one closes */ }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className={cx("fixed inset-x-0 top-auto bottom-0 m-0 max-h-[92dvh] w-full max-w-none flex-col overflow-hidden rounded-t-2xl bg-ground p-0 backdrop:bg-black/45 open:flex open:animate-[sheet-up_.18s_ease-out] sm:inset-0 sm:m-auto sm:h-fit sm:max-h-[88dvh] sm:rounded-2xl", wide ? "sm:max-w-3xl" : "sm:max-w-lg")}>
      {open && (
        <>
          <div className="flex shrink-0 items-center justify-between gap-3 px-4 pt-3 pb-2">
            <h2 id={id} className="text-xl font-bold">{title}</h2>
            <button type="button" aria-label="Close" onClick={onClose} className="-mr-2 grid size-11 place-items-center rounded-full hover:bg-sunk"><Icon name="close" /></button>
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain px-4 pt-1 pb-5">{children}</div>
          {footer && <div className="shrink-0 bg-till px-4 pt-3 pb-[calc(12px+var(--safe))] sm:pb-3">{footer}</div>}
        </>
      )}
    </dialog>
  );
}

// ── saving ──────────────────────────────────────────────────────────────────

/** A save key for one form: the same until `renew()`, so tapping twice saves once. Renew it only after a success. */
export function useSaveKey(kept: string | null = null): [key: () => string, renew: () => void] {
  const ref = useRef<string | null>(kept);
  const key = useCallback(() => {
    if (ref.current === null || spentKeys.has(ref.current)) ref.current = newKey();
    return ref.current;
  }, []);
  const renew = useCallback(() => { ref.current = null; }, []);
  return [key, renew];
}

/**
 * One action with its busy state and its error in plain words:
 *   const save = useAction("expense.save");
 *   const done = await save.run({ … });   // null when it failed; save.error says why
 */
export function useAction<K extends OpName>(op: K) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<CallError | null>(null);
  const running = useRef(false);
  const run = useCallback(async (input: unknown = {}): Promise<Json<OpResult<K>> | null> => {
    if (running.current) return null;
    running.current = true;
    setBusy(true);
    setError(null);
    try {
      return await call(op, input);
    } catch (err) {
      setError(err instanceof CallError ? err : new CallError("That did not work. Please refresh the page and try again.", "unknown"));
      if (err instanceof CallError && err.code === "saved_before") router.refresh(); // show what that first tap saved
      return null;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [op, router]);
  return { run, busy, error, clear: useCallback(() => setError(null), []) };
}

/** After a refused save in a long form: the first field with a problem comes into view with the cursor in it, or else the message. */
export function showFirstError(root: ParentNode | null = document): void {
  // The next frame: the fields are marked wrong by then.
  requestAnimationFrame(() => {
    const field = root?.querySelector<HTMLElement>('[aria-invalid="true"]');
    (field ?? root?.querySelector('[role="alert"]'))?.scrollIntoView({ block: "center" });
    field?.focus({ preventScroll: true });
  });
}

/** Why it was not saved. It brings itself into view: in a long form it would sit below the part you see. */
export function ActionError({ error }: { error: { message: string } | null | undefined }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (error) box.current?.scrollIntoView({ block: "nearest" });
  }, [error]);
  return error ? <div ref={box} className="scroll-my-4 scroll-mb-48"><Notice tone="bad">{error.message}</Notice></div> : null;
}

// ── short messages ──────────────────────────────────────────────────────────

type Toast = { id: number; text: string };
let toasts: Toast[] = [];
let nextToast = 1;
const listeners = new Set<() => void>();
const tell = () => listeners.forEach((l) => l());
const NONE: Toast[] = [];

/** "Saved", "Stock received": what just happened, gone after a few seconds. Errors use <ActionError> instead. */
export function toast(text: string): void {
  const id = nextToast++;
  toasts = [...toasts.slice(-1), { id, text }];
  tell();
  setTimeout(() => { toasts = toasts.filter((t) => t.id !== id); tell(); }, 3500);
}

export function Toasts() {
  const list = useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => toasts, () => NONE);
  const box = useRef<HTMLDivElement>(null);
  // An open sheet covers the whole page. Shown again as a popover, the message lies on top of it.
  useEffect(() => {
    const el = box.current;
    if (!el || !("showPopover" in el)) return;
    if (el.matches(":popover-open")) el.hidePopover();
    if (list.length > 0) el.showPopover();
  }, [list]);
  return (
    <div ref={box} popover="manual" role="status" aria-live="polite" className="no-print pointer-events-none fixed inset-x-0 top-3 bottom-auto z-50 m-0 flex w-full flex-col items-center gap-2 overflow-visible border-0 bg-transparent px-4 py-0">
      {list.map((t) => (
        <p key={t.id} className="flex animate-[sheet-up_.18s_ease-out] items-center gap-2 rounded-key bg-good px-4 py-2.5 font-semibold text-white shadow-lg"><Icon name="check" size={20} />{t.text}</p>
      ))}
    </div>
  );
}
