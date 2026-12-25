import { QATAR_CARS } from "@/data/qatarCars";
import type { Shape, StudioCar } from "./selection";

/**
 * Twelve well-known cars, three for each shape, drawn by us and without badges
 * (scripts/ppf-3d/<key>.mjs). `id` is the same car in the vehicle list. The
 * first of each shape stands in for every car that has no drawing of its own.
 */
export const MODELS = {
  camry: { shape: "sedan", id: "toyota-camry", en: "Toyota Camry", ar: "تويوتا كامري" },
  "lexus-es": { shape: "sedan", id: "lexus-es", en: "Lexus ES", ar: "لكزس ES" },
  "s-class": { shape: "sedan", id: "mb-s-class", en: "Mercedes S-Class", ar: "مرسيدس إس كلاس" },
  rav4: { shape: "suv", id: "toyota-rav4", en: "Toyota RAV4", ar: "تويوتا راف فور" },
  "bmw-x5": { shape: "suv", id: "bmw-x5", en: "BMW X5", ar: "بي إم دبليو X5" },
  cayenne: { shape: "suv", id: "porsche-cayenne", en: "Porsche Cayenne", ar: "بورش كايين" },
  "land-cruiser": { shape: "large-suv", id: "toyota-land-cruiser", en: "Toyota Land Cruiser", ar: "تويوتا لاند كروزر" },
  patrol: { shape: "large-suv", id: "nissan-patrol", en: "Nissan Patrol", ar: "نيسان باترول" },
  defender: { shape: "large-suv", id: "lr-defender", en: "Land Rover Defender", ar: "لاند روفر ديفندر" },
  "porsche-911": { shape: "sports", id: "porsche-911", en: "Porsche 911", ar: "بورش 911" },
  corvette: { shape: "sports", id: "chevy-corvette", en: "Chevrolet Corvette", ar: "شيفروليه كورفيت" },
  mustang: { shape: "sports", id: "ford-mustang", en: "Ford Mustang", ar: "فورد موستانج" },
} as const satisfies Record<string, { shape: Shape; id: string; en: string; ar: string }>;
export type Model = keyof typeof MODELS;

export const modelsOf = (shape: Shape) => (Object.keys(MODELS) as Model[]).filter((m) => MODELS[m].shape === shape);

/** The drawing of the customer's own model, if we have one. */
export const ownModel = (car: StudioCar | null | undefined) =>
  (Object.keys(MODELS) as Model[]).find((m) => car?.id === MODELS[m].id);

/** What to show for a car: its own drawing, else one of the same make, else the usual one for its shape. */
export function modelFor(car: StudioCar | null | undefined): Model {
  const own = ownModel(car);
  if (own) return own;
  const makeOf = (id?: string) => QATAR_CARS.find((entry) => entry.id === id)?.make.en;
  const choices = modelsOf(car?.shape ?? "large-suv"), make = makeOf(car?.id);
  return choices.find((m) => make && makeOf(MODELS[m].id) === make) ?? choices[0];
}
