/** Words and small rules the customer screens share. */

import { fullDay, mobileLabel } from "../format";

export const customerName = (c: { name: string; mobile: string }) => c.name || mobileLabel(c.mobile);

export const SOURCES = ["In the shop", "WhatsApp", "Phone", "Website", "Other"] as const;
export type Source = (typeof SOURCES)[number];

const HOW: Record<string, string> = { "In the shop": "asked in the shop", WhatsApp: "on WhatsApp", Phone: "by phone", Website: "on the website", Other: "another way" };

/** "Said yes on 4 Jan 2027, asked in the shop". A source typed by hand is shown as typed. */
export const answerWords = (a: { allowed: boolean; answered_on: string; source: string }) =>
  `Said ${a.allowed ? "yes" : "no"} on ${fullDay(a.answered_on)}, ${HOW[a.source] ?? a.source}`;

export type EditableCustomer = {
  id: number;
  mobile: string;
  name: string;
  email: string | null;
  company: string | null;
  wholesale: boolean;
  language: "en" | "ar";
  note: string | null;
  credit_on: boolean;
  credit_limit_dh: number;
};

/** customer.save replaces every field, so a change to one sends the others as they are. */
export const saveInput = (c: EditableCustomer) => ({
  id: c.id,
  mobile: c.mobile,
  name: c.name,
  email: c.email,
  company: c.company,
  wholesale: c.wholesale,
  language: c.language,
  note: c.note,
  creditOn: c.credit_on,
  creditLimitDh: c.credit_limit_dh,
});
