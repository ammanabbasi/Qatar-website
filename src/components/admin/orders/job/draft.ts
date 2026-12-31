/** What the job form holds while it is being typed, and what is sent from it. Screens only. */

import type { PickedCustomer } from "@/components/admin/CustomerPicker";
import { parseAmount } from "@/components/admin/format";
import { parseCount } from "@/components/admin/ui";

export type SavedCar = { id: number; plate: string | null; make: string | null; model: string | null; year: number | null; colour: string | null };
export type PpfPrice = { film: string; coverage: string; body: string; price_dh: number };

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
