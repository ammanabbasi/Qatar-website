"use client";

/** Which car it is fitted on: one already saved for the customer, a new one, or none. */

import { useEffect, useState } from "react";
import { call } from "../api";
import { CarFields } from "../customers/CarFields";
import { carName, noCar, type SavedCar, type TypedCar } from "../customers/car";
import { SelectField } from "../ui";

export type PickedCar = { choice: string | null; typed: TypedCar };
export const noPickedCar: PickedCar = { choice: null, typed: noCar };

/** The saved cars of a customer; empty for a new number. */
export function useCars(customerId: number | null): SavedCar[] {
  const [loaded, setLoaded] = useState<{ id: number; cars: SavedCar[] } | null>(null);
  useEffect(() => {
    if (customerId === null) return;
    let live = true;
    // Without the list a car can still be typed, and the server matches it by plate.
    call("customer.get", { id: customerId }).then((p) => { if (live && p) setLoaded({ id: customerId, cars: p.cars }); }, () => {});
    return () => { live = false; };
  }, [customerId]);
  return loaded?.id === customerId ? loaded.cars : [];
}

/** What is chosen when nothing was touched: the only car, a new one when there are none, and "" (still to choose) between several. */
export const carChoice = (value: PickedCar, cars: SavedCar[]) => value.choice ?? (cars.length === 1 ? String(cars[0].id) : cars.length === 0 ? "new" : "");

export function CarChoice({ cars, value, onChange, makes }: { cars: SavedCar[]; value: PickedCar; onChange: (value: PickedCar) => void; makes: string[] }) {
  const choice = carChoice(value, cars);
  return (
    <div className="flex flex-col gap-4">
      {cars.length > 0 && (
        <SelectField label="Which car?" value={choice} onChange={(next) => onChange({ ...value, choice: next })} options={[
          ...(choice === "" ? [{ value: "", label: "Choose the car" }] : []),
          { value: "none", label: "No car" },
          ...cars.map((c) => ({ value: String(c.id), label: [c.plate, carName(c)].filter(Boolean).join(", ") })),
          { value: "new", label: "Add another car" },
        ]} />
      )}
      {choice === "new" && <CarFields car={value.typed} onChange={(typed) => onChange({ ...value, typed })} makes={makes} />}
    </div>
  );
}
