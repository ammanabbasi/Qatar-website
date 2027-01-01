/** What the job form holds while it is being typed, and what is sent from it. Screens only. */

import type { PickedCustomer } from "@/components/admin/CustomerPicker";
import { parseAmount } from "@/components/admin/format";
import { parseCount } from "@/components/admin/ui";

export type SavedCar = { id: number; plate: string | null; make: string | null; model: string | null; year: number | null; colour: string | null };
/** Today's price, and the one without the launch offer. */
export type PpfPrice = { film: string; coverage: string; body: string; price_dh: number; regular_dh: number };

export type CarDraft = { carId: number | null; plate: string; make: string; model: string; year: string; colour: string };
export type Draft = CarDraft & {
  customer: PickedCustomer | null;
  film: string;
  coverage: string;
  body: string;
  title: string;
  price: string;
  day: string;
  fitter: string;
  fee: string;
  note: string;
};

export const carDraft = (car?: SavedCar): CarDraft => ({
  carId: car?.id ?? null, plate: car?.plate ?? "", make: car?.make ?? "", model: car?.model ?? "", year: car?.year ? String(car.year) : "", colour: car?.colour ?? "",
});

export const emptyDraft = (customer: PickedCustomer | null): Draft => ({
  ...carDraft(), customer, film: "", coverage: "", body: "", title: "", price: "", day: "", fitter: "", fee: "", note: "",
});

export const carTyped = (d: CarDraft) => [d.plate, d.make, d.model, d.year, d.colour].some((v) => v.trim() !== "");

/** The car to send: null keeps whatever the job already has. */
export function carInput(d: CarDraft) {
  if (d.carId === null && !carTyped(d)) return null;
  return { id: d.carId, plate: d.plate.trim(), make: d.make.trim(), model: d.model.trim(), year: parseCount(d.year), colour: d.colour.trim() };
}

const STORE = "abk-admin-new-job";

/** Whether anything was typed. A car picked from the saved ones does not count. */
export const jobTyped = (d: Draft) =>
  [d.film, d.coverage, d.body, d.title, d.price, d.day, d.fitter, d.fee, d.note].some((v) => v.trim() !== "") || (d.carId === null && carTyped(d));

/** The save key is kept too: tapping Save again after a lost answer must not book the job twice. */
type KeptJob = { draft: Draft; key: string };

/** The new job being typed, kept for this visit so that leaving the screen does not lose it. */
export function keptJob(): KeptJob | null {
  try {
    const kept = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as KeptJob | null;
    return kept && typeof kept.draft?.title === "string" ? { key: kept.key, draft: { ...emptyDraft(null), ...kept.draft } } : null;
  } catch {
    // Nothing kept, or the browser does not allow keeping.
    return null;
  }
}

export function keepJob(kept: KeptJob | null): void {
  try {
    if (kept) sessionStorage.setItem(STORE, JSON.stringify(kept));
    else sessionStorage.removeItem(STORE);
  } catch {
    // Private browsing: the form still works, it just is not kept.
  }
}

/** What still stops saving, in words; null when it can be saved. */
export function draftProblem(d: Draft): string | null {
  if (!d.customer) return "Choose the customer";
  if (!d.title.trim()) return "Say what is being done";
  if (d.price.trim() && parseAmount(d.price) === null) return "Check the price";
  if (d.fee.trim() && parseAmount(d.fee) === null) return "Check the fitter's fee";
  if ((parseAmount(d.fee) ?? 0) > 0 && !d.fitter.trim()) return "Write who the fitter is";
  return null;
}

/** The fields of job.save that the form owns (not the customer or the car). */
export const jobFields = (d: Draft) => ({
  title: d.title.trim(),
  priceDh: parseAmount(d.price),
  bookedFor: d.day || null,
  film: d.film || null,
  coverage: d.coverage || null,
  body: d.body || null,
  note: d.note,
  fitterName: d.fitter.trim(),
  fitterFeeDh: parseAmount(d.fee),
});
