/** Small, strict readers for everything a screen sends. A bad value is a plain-words AppError, never a crash. */

import { normaliseMobile } from "@/lib/payments/validate";

/** An error whose message is written for the owner and shown as it is. */
export class AppError extends Error {
  readonly code: string;
  readonly data?: Record<string, unknown>;
  constructor(message: string, code = "invalid", data?: Record<string, unknown>) {
    super(message);
    this.code = code;
    this.data = data;
  }
}

export type Input = Record<string, unknown>;

export function asObject(value: unknown): Input {
  if (typeof value !== "object" || value === null || Array.isArray(value)) throw new AppError("Something was missing. Please try again.");
  return value as Input;
}

export function text(value: unknown, label: string, max = 200): string {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) throw new AppError(`Please enter ${label}.`);
  if (s.length > max) throw new AppError(`${label[0].toUpperCase()}${label.slice(1)} is too long.`);
  return s;
}

export function optText(value: unknown, max = 200): string | null {
  if (typeof value !== "string") return null;
  const s = value.trim().slice(0, max);
  return s || null;
}

export function int(value: unknown, label: string, min = 0, max = 1_000_000_000): number {
  const n = typeof value === "number" ? value : typeof value === "string" && /^-?\d+$/.test(value.trim()) ? Number(value) : NaN;
  if (!Number.isSafeInteger(n) || n < min || n > max) throw new AppError(`Please check ${label}.`);
  return n;
}

export function optInt(value: unknown, label: string, min = 0, max = 1_000_000_000): number | null {
  return value === null || value === undefined || value === "" ? null : int(value, label, min, max);
}

export function bool(value: unknown): boolean {
  return value === true;
}

export function oneOf<T extends string>(value: unknown, options: readonly T[], label: string): T {
  if (typeof value !== "string" || !options.includes(value as T)) throw new AppError(`Please choose ${label}.`);
  return value as T;
}

export function list(value: unknown, label: string, max = 200): unknown[] {
  if (!Array.isArray(value)) throw new AppError(`Please check ${label}.`);
  if (value.length > max) throw new AppError(`Too many ${label}.`);
  return value;
}

/** YYYY-MM-DD, a real calendar date. */
export function date(value: unknown, label: string): string {
  const s = typeof value === "string" ? value : "";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new AppError(`Please choose ${label}.`);
  const d = new Date(`${s}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== s) throw new AppError(`Please check ${label}.`);
  return s;
}

export function optDate(value: unknown, label: string): string | null {
  return value === null || value === undefined || value === "" ? null : date(value, label);
}

/**
 * A mobile number as one international key: Qatar numbers become +974XXXXXXXX
 * (the same form the website stores), others need their country code.
 */
export function mobile(value: unknown): string {
  const number = normaliseMobile(typeof value === "string" ? value.replace(/[.-]/g, "") : "");
  if (number) return number;
  throw new AppError("That mobile number does not look right. Qatar numbers have 8 digits; add the country code for others.");
}

export function optMobile(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? mobile(value) : null;
}
