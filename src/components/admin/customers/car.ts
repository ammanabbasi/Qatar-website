/** A car as typed, and the words for a saved one. */

export type SavedCar = { id: number; plate: string | null; make: string | null; model: string | null; year: number | null; colour: string | null };
export type TypedCar = { plate: string; make: string; model: string; year: string; colour: string };

export const noCar: TypedCar = { plate: "", make: "", model: "", year: "", colour: "" };

export const typedCar = (c: SavedCar): TypedCar => ({ plate: c.plate ?? "", make: c.make ?? "", model: c.model ?? "", year: c.year === null ? "" : String(c.year), colour: c.colour ?? "" });

export const carName = (c: Pick<SavedCar, "make" | "model" | "year">) => [c.make, c.model, c.year].filter(Boolean).join(" ");

/** The plate, or the make and model: what the server needs to tell one car from another. */
export const carNamed = (c: TypedCar) => Boolean(c.plate.trim() || c.make.trim() || c.model.trim());

export const yearError = (year: string) => (year === "" || (Number(year) >= 1950 && Number(year) <= 2100) ? null : "Type the year in full, like 2024.");
