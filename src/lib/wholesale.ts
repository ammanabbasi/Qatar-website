/**
 * Wholesale inquiry: the details a trade buyer must give before the WhatsApp
 * message opens (company, full address, quantity), and the message itself.
 *
 * Owner request 2026-12-04: buyers after a few units at the wholesale price
 * kept sending inquiries. Every "Inquire for Wholesale" button now opens a
 * short form first; the WhatsApp hand-off is unchanged, it just arrives with
 * these answers filled in so the trade desk can tell a real order at a glance.
 *
 * Pure functions only: the dialog, the quote tray and the unit tests share them.
 */

import { toLatinDigits } from "@/lib/payments/validate";
import { WHATSAPP_PHONE, type WALocale } from "@/lib/whatsapp";

export const WHOLESALE_UNITS = ["cartons", "rolls", "drums", "pieces"] as const;
export type WholesaleUnit = (typeof WHOLESALE_UNITS)[number];

export const COMPANY_MIN = 2;
export const COMPANY_MAX = 120;
/** "Doha, Qatar" is not a full address; "Building 12, Street 950, Zone 56" is. */
export const ADDRESS_MIN = 15;
export const ADDRESS_MAX = 200;
export const ITEMS_MAX = 300;
export const QUANTITY_MAX = 99_999;

/**
 * "number": one product, so a number plus a unit.
 * "list": no single product (a brand, or a general trade inquiry), so the
 * buyer lists products and quantities in their own words.
 */
export type QuantityMode = "number" | "list";

export type WholesaleFields = {
  companyName: string;
  address: string;
  /** Number mode: digits as typed (Arabic-Indic allowed). */
  quantity: string;
  /** List mode: products and quantities as typed. */
  items: string;
};

export type WholesaleField = keyof WholesaleFields;
export type WholesaleErrors = Partial<Record<WholesaleField, true>>;

/** First invalid field gets focus on a failed send: keep in DOM order. */
export const WHOLESALE_FIELD_ORDER: WholesaleField[] = ["companyName", "address", "quantity", "items"];

/** Film is sold by the roll; everything else defaults to cartons. */
export function defaultWholesaleUnit(category: string): WholesaleUnit {
  return category === "film" ? "rolls" : "cartons";
}

/** Whole number 1–99,999; spaces and thousands separators allowed, Arabic-Indic digits too. */
export function parseWholesaleQuantity(raw: string): number | null {
  const s = toLatinDigits(raw).replace(/[\s,٬]/g, "");
  if (!/^\d{1,6}$/.test(s)) return null;
  const n = Number(s);
  return n >= 1 && n <= QUANTITY_MAX ? n : null;
}

function squash(s: string): string {
  return s.trim().replace(/\s+/g, " ");
}

export function isCompanyName(raw: string): boolean {
  const s = squash(raw);
  return s.length >= COMPANY_MIN && s.length <= COMPANY_MAX;
}

/** At least two words and 15 characters: building / street / zone / city, not just a city. */
export function isFullAddress(raw: string): boolean {
  const s = squash(raw);
  return s.length >= ADDRESS_MIN && s.length <= ADDRESS_MAX && s.split(" ").length >= 2;
}

/** A product list must say how many: at least one number in it. */
export function isItemsList(raw: string): boolean {
  const s = squash(raw);
  return s.length >= 3 && s.length <= ITEMS_MAX && /\d/.test(toLatinDigits(s));
}

export function validateWholesale(f: WholesaleFields, mode: QuantityMode): WholesaleErrors {
  const errors: WholesaleErrors = {};
  if (!isCompanyName(f.companyName)) errors.companyName = true;
  if (!isFullAddress(f.address)) errors.address = true;
  if (mode === "number" && parseWholesaleQuantity(f.quantity) === null) errors.quantity = true;
  if (mode === "list" && !isItemsList(f.items)) errors.items = true;
  return errors;
}

export type WholesaleMessageContext = {
  locale: WALocale;
  /** The product (or brand) asked about, with its page link. Absent for a general trade inquiry. */
  subject?: { name: string; url: string };
  companyName: string;
  address: string;
  mode: QuantityMode;
  /** Already worded for the locale: "20 cartons" / the buyer's own product list. */
  quantityText: string;
};

export function buildWholesaleWhatsAppMessage(c: WholesaleMessageContext): string {
  const ar = c.locale === "ar";
  // Arabic lines that open with a Latin name or a digit would otherwise be
  // laid out left-to-right by WhatsApp; a leading RLM keeps them RTL.
  const rlm = ar ? "‏" : "";
  const company = squash(c.companyName);
  const address = squash(c.address);
  const quantity = squash(c.quantityText);

  const opening = ar
    ? c.subject
      ? ["السلام عليكم ABK،", "نود طلب عرض أسعار جملة لما يلي:", `${rlm}• ${c.subject.name}`, `الرابط: ${c.subject.url}`]
      : ["السلام عليكم ABK،", "نود مناقشة التوريد التجاري وأسعار الجملة."]
    : c.subject
      ? ["Hi ABK,", "We would like a wholesale trade quote for:", `• ${c.subject.name}`, `Link: ${c.subject.url}`]
      : ["Hi ABK,", "We would like to discuss wholesale trade supply and pricing."];

  const details = ar
    ? [
        `${rlm}اسم الشركة: ${company}`,
        `${rlm}العنوان الكامل: ${address}`,
        `${rlm}${c.mode === "number" ? "الكمية المطلوبة" : "المنتجات والكميات"}: ${quantity}`,
      ]
    : [
        `Company: ${company}`,
        `Full address: ${address}`,
        `${c.mode === "number" ? "Quantity required" : "Products and quantities"}: ${quantity}`,
      ];

  const closing = ar
    ? "يرجى تزويدنا بالأسعار التجارية وشروط التوريد. شكراً."
    : "Please share commercial trade pricing and delivery terms. Thank you.";

  return [...opening, "", ...details, "", closing].join("\n");
}

export function buildWholesaleWhatsAppUrl(c: WholesaleMessageContext): string {
  return `https://wa.me/${WHATSAPP_PHONE}?text=${encodeURIComponent(buildWholesaleWhatsAppMessage(c))}`;
}
