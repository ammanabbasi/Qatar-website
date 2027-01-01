import type { PpfPrices } from "@/data/ppfInstall";
import type { Quote, StudioCar } from "./selection";

/** What the quote window and the page behind it share. */
export type Step = "build" | "details";
export type Contact = {
  name: string;
  mobile: string;
  /** Only asked when the customer picked a car type instead of a car. */
  car: string;
  year: string;
  email: string;
  date: string;
  condition: string;
  notes: string;
  consent: boolean;
  payment: "online" | "handover";
  /** Honeypot. */
  website: string;
};
export const EMPTY_CONTACT: Contact = {
  name: "", mobile: "", car: "", year: "", email: "", date: "", condition: "", notes: "", consent: false, payment: "handover", website: "",
};
/** A reply the customer can fix on the form, with a reference for the WhatsApp way out. */
export type Problem = { kind: "price_changed" | "offer_ended" | "invalid_fields"; ref: string };
export type BookingResult = {
  saved: boolean;
  ref: string;
  /** The customer chose to pay now, but online payment couldn't start: saved as pay at handover. */
  paymentUnavailable?: boolean;
  /** What the server booked it at; null for a job priced on WhatsApp. */
  priceQar?: number | null;
  /** The same without the launch offer. */
  regularQar?: number | null;
};
export type StudioProps = {
  locale: "en" | "ar";
  /** Today's installed-PPF prices. */
  ppfPrices: PpfPrices;
  /** False while the window is closed; everything the customer chose stays. */
  active: boolean;
  quote: Quote;
  onQuote: (patch: Partial<Quote>) => void;
  contact: Contact;
  onContact: (patch: Partial<Contact>) => void;
  step: Step;
  onStep: (step: Step) => void;
  onlinePayment: boolean;
  sending: boolean;
  problem: Problem | null;
  result: BookingResult | null;
  /** The car and its year come along: they may have been typed a moment ago. */
  onSubmit: (car: StudioCar, year: string) => void;
  onInvalid: (field: string) => void;
  onStartOver: () => void;
  onClose: () => void;
  /** WhatsApp messages carrying the quote, or the booking and its reference. */
  quoteHref: string;
  bookingHref: (ref: string) => string;
  onWhatsApp: (placement: string, ref?: string) => void;
};
