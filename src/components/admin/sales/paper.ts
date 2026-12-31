/**
 * What goes on a receipt or a quote, and how it reads in English and Arabic.
 * Used by the printed page and by the WhatsApp message, so both say the same.
 */

import { SITE } from "@/lib/constants";
import { formatAmount, fullDay, timeLabel, today } from "@/components/admin/format";

export type Lang = "en" | "ar";

export type PaperLine = { nameEn: string; nameAr: string; sizeEn: string; sizeAr: string; qty: number; unitDh: number; lineDh: number; returnedQty: number };

export type Paper = {
  kind: "receipt" | "quote";
  no: string;
  at: string;
  customer: string;
  language: Lang;
  lines: PaperLine[];
  subtotalDh: number;
  discountDh: number;
  deliveryDh: number;
  taxDh: number;
  taxName: string;
  totalDh: number;
  paid: { method: string; amountDh: number }[];
  cashGivenDh: number | null;
  changeDh: number;
  returnedDh: number;
  state: "cancelled" | "returned" | null;
  validUntil: string | null;
  noteEn: string;
  noteAr: string;
};

const EN = {
  receipt: "Receipt", quote: "Quote", subtotal: "Subtotal", discount: "Discount", delivery: "Delivery", total: "Total", paid: "Paid by", given: "Cash given", change: "Change",
  returned: "Returned", cancelled: "Cancelled", returnedAll: "Returned in full", customer: "Customer", until: "Valid until",
  cash: "Cash", card: "Card", bank: "Bank transfer", sadad: "SADAD", account: "On account", exchange: "Exchange",
};
const AR: typeof EN = {
  receipt: "إيصال", quote: "عرض سعر", subtotal: "المجموع الفرعي", discount: "الخصم", delivery: "التوصيل", total: "الإجمالي", paid: "طريقة الدفع", given: "المبلغ المستلم", change: "الباقي",
  returned: "المرتجع", cancelled: "ملغاة", returnedAll: "مرتجعة بالكامل", customer: "العميل", until: "صالح حتى",
  cash: "نقداً", card: "بطاقة", bank: "تحويل بنكي", sadad: "SADAD", account: "على الحساب", exchange: "استبدال",
};

export const words = (lang: Lang) => (lang === "ar" ? AR : EN);
export const methodWord = (method: string, lang: Lang) => words(lang)[method as keyof typeof EN] ?? method;

const arabicDigits = (s: string) => s.replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]).replace(/,/g, "٬").replace(/\./g, "٫");

export const count = (n: number, lang: Lang) => (lang === "ar" ? arabicDigits(String(n)) : String(n));

export function money(dh: number, lang: Lang): string {
  const sign = dh < 0 ? "-" : "";
  const amount = formatAmount(Math.abs(dh));
  return lang === "ar" ? `${sign}${arabicDigits(amount)} ر.ق` : `${sign}QAR ${amount}`;
}

const AR_DAY = { day: "numeric", month: "long", year: "numeric" } as const;

export function day(isoDay: string, lang: Lang): string {
  return lang === "ar" ? new Date(`${isoDay}T00:00:00Z`).toLocaleDateString("ar-QA-u-ca-gregory-nu-arab", { ...AR_DAY, timeZone: "UTC" }) : fullDay(isoDay);
}

export function moment(at: string, lang: Lang): string {
  const sep = lang === "ar" ? "، " : ", ";
  const time = timeLabel(at);
  return `${day(today(new Date(at)), lang)}${sep}${lang === "ar" ? arabicDigits(time) : time}`;
}

export const itemName = (l: PaperLine, lang: Lang) => {
  const name = lang === "ar" ? l.nameAr || l.nameEn : l.nameEn;
  const size = lang === "ar" ? l.sizeAr || l.sizeEn : l.sizeEn;
  return size ? `${name} (${size})` : name;
};

export const PHONES = [SITE.phone, SITE.phoneSecondary, SITE.phoneLandline];

/** The Arabic name and address are the ones the website shows. */
export const shop = (lang: Lang) =>
  lang === "ar"
    ? { name: "ABK للتجارة والخدمات", address: "معرض رقم ٢، مبنى ٧٠، شارع ١٣٠٦، منطقة ٥٦، مسيمير، الدوحة، قطر" }
    : { name: SITE.name, address: SITE.address.full };

/** The totals, top to bottom. A subtotal only when something changes it. */
export function sums(p: Paper, lang: Lang): [string, string][] {
  const w = words(lang);
  const out: [string, string][] = [];
  if (p.discountDh || p.deliveryDh || p.taxDh) out.push([w.subtotal, money(p.subtotalDh, lang)]);
  if (p.discountDh) out.push([w.discount, money(-p.discountDh, lang)]);
  if (p.deliveryDh) out.push([w.delivery, money(p.deliveryDh, lang)]);
  if (p.taxDh) out.push([p.taxName, money(p.taxDh, lang)]);
  return out;
}

export function payments(p: Paper, lang: Lang): [string, string][] {
  const w = words(lang);
  // With one way of paying, its amount is the total just above: naming it is enough.
  const out: [string, string][] = p.paid.length === 1
    ? [[w.paid, methodWord(p.paid[0].method, lang)]]
    : p.paid.map((x) => [methodWord(x.method, lang), money(x.amountDh, lang)]);
  if (p.changeDh > 0 && p.cashGivenDh !== null) out.push([w.given, money(p.cashGivenDh, lang)], [w.change, money(p.changeDh, lang)]);
  return out;
}

export function stateWord(p: Paper, lang: Lang): string {
  return p.state === "cancelled" ? words(lang).cancelled : p.state === "returned" ? words(lang).returnedAll : "";
}

/** The WhatsApp text. No links: it stays short and reads the same on any phone. */
export function message(p: Paper, lang: Lang): string {
  const w = words(lang);
  // Arabic lines that open with a digit or a Latin name would be laid out left to right; a leading mark keeps them right to left.
  const mark = lang === "ar" ? "\u200F" : "";
  const block = (lines: (string | false)[]) => lines.filter(Boolean).map((l) => `${mark}${l}`).join("\n");
  const pair = ([k, v]: [string, string]) => `${k}: ${v}`;
  return [
    block([shop(lang).name, `${w[p.kind]} ${p.no}`, moment(p.at, lang), stateWord(p, lang)]),
    block(p.lines.map((l, i) => `${count(i + 1, lang)}. ${itemName(l, lang)} × ${count(l.qty, lang)}: ${money(l.lineDh, lang)}`)),
    block([
      ...sums(p, lang).map(pair),
      pair([w.total, money(p.totalDh, lang)]),
      ...payments(p, lang).map(pair),
      p.returnedDh > 0 && pair([w.returned, money(p.returnedDh, lang)]),
      p.validUntil !== null && pair([w.until, day(p.validUntil, lang)]),
    ]),
    block([(lang === "ar" ? p.noteAr : p.noteEn) ?? "", `${PHONES[0]}`]),
  ].filter(Boolean).join("\n\n");
}
