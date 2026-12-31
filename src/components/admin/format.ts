/** Words for numbers, days and names. The shop's clock is Qatar's wherever the phone is. */

import { foldItem } from "@/lib/admin/fold";
import { formatDh as plainDh } from "@/lib/admin/money";
export { formatAmount, latinDigits, parseAmount } from "@/lib/admin/money";

/** "QAR 12.50", never split over two lines. */
export const formatDh = (dh: number) => plainDh(dh).replace(" ", "\u00a0");

const QATAR = 3 * 60 * 60 * 1000;
export const today = (now = new Date()) => new Date(now.getTime() + QATAR).toISOString().slice(0, 10);

/** "2026-12-31" → "Today", "Yesterday" or "31 Dec" (with the year when it is not this one). */
export function dayLabel(day: string, now = new Date()): string {
  const t = today(now);
  if (day === t) return "Today";
  if (day === today(new Date(now.getTime() - 86_400_000))) return "Yesterday";
  return fullDay(day, day.slice(0, 4) !== t.slice(0, 4));
}
export function fullDay(day: string, year = true): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}), timeZone: "UTC" });
}
export function monthLabel(month: string): string {
  return new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
}
/** An ISO moment → "14:05" in Qatar. */
export function timeLabel(at: string | Date): string {
  return new Date(new Date(at).getTime() + QATAR).toISOString().slice(11, 16);
}
export function momentLabel(at: string | Date, now = new Date()): string {
  return `${dayLabel(today(new Date(at)), now)}, ${timeLabel(at)}`;
}

export const CHANNEL: Record<string, string> = { walkin: "Walk-in", whatsapp: "WhatsApp", wholesale: "Wholesale", online: "Website", ppf: "PPF job" };
export const METHOD: Record<string, string> = { cash: "Cash", card: "Card", bank: "Bank transfer", sadad: "SADAD", account: "On account", exchange: "Exchange" };

/** "+97455550001" → "5555 0001"; other countries keep their code. */
export function mobileLabel(mobile: string): string {
  const qatar = /^\+974(\d{4})(\d{4})$/.exec(mobile);
  return qatar ? `${qatar[1]} ${qatar[2]}` : mobile;
}
/** Opens WhatsApp on that person with the message written, ready for the owner to press send. */
export function whatsappTo(mobile: string, message: string): string {
  return `https://wa.me/${mobile.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;
}
export function itemLabel(i: { name: string; size?: string | null }): string {
  return i.size ? `${i.name} (${i.size})` : i.name;
}
/** Every typed word must appear somewhere in the item; a barcode matches whole. */
export function matches(words: string, ...fields: (string | null | undefined)[]): boolean {
  const all = foldItem(fields.filter(Boolean).join(" "));
  return foldItem(words).split(/\s+/).filter(Boolean).every((w) => all.includes(w));
}
