"use client";

import { useId } from "react";
import { CountField, TextField } from "../ui";
import { yearError, type TypedCar } from "./car";

export function CarFields({ car, onChange, makes }: { car: TypedCar; onChange: (car: TypedCar) => void; makes: string[] }) {
  const list = useId();
  const set = (key: keyof TypedCar) => (value: string) => onChange({ ...car, [key]: value });
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="col-span-2"><TextField label="Plate number" autoCapitalize="characters" maxLength={20} value={car.plate} onChange={set("plate")} /></div>
      <TextField label="Make" list={list} autoCapitalize="words" maxLength={60} value={car.make} onChange={set("make")} />
      <TextField label="Model" autoCapitalize="words" maxLength={60} value={car.model} onChange={set("model")} />
      <CountField label="Year" optional value={car.year} onChange={set("year")} error={car.year.length >= 4 ? yearError(car.year) : null} />
      <TextField label="Colour" optional maxLength={40} value={car.colour} onChange={set("colour")} />
      <datalist id={list}>{makes.map((m) => <option key={m} value={m} />)}</datalist>
    </div>
  );
}
