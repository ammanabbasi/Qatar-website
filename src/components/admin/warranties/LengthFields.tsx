"use client";

import { Choice, CountField, parseCount } from "../ui";
import { QUICK_YEARS } from "./length";

export type Length = { pick: string | null; count: string; unit: "months" | "years" };
export const noLength: Length = { pick: null, count: "", unit: "months" };

/** The length in months, or null while none is chosen or it cannot be used. */
export function monthsOf(l: Length): number | null {
  if (l.pick === null) return null;
  if (l.pick !== "other") return Number(l.pick) * 12;
  const n = parseCount(l.count);
  const months = n === null ? 0 : l.unit === "years" ? n * 12 : n;
  return months >= 1 && months <= 600 ? months : null;
}

export function LengthFields({ value, onChange }: { value: Length; onChange: (value: Length) => void }) {
  return (
    <div className="flex flex-col gap-3">
      <Choice label="How long does it last?" columns={3} value={value.pick} onChange={(pick) => onChange({ ...value, pick })}
        options={[...QUICK_YEARS.map((y) => ({ value: String(y), label: y === 1 ? "1 year" : `${y} years` })), { value: "other", label: "Other" }]} />
      {value.pick === "other" && (
        <div className="grid grid-cols-2 items-end gap-3">
          <CountField label="How many?" value={value.count} onChange={(count) => onChange({ ...value, count })} error={value.count !== "" && monthsOf(value) === null ? "Too short or too long." : null} />
          <Choice label="Counted in" value={value.unit} onChange={(unit) => onChange({ ...value, unit })} options={[{ value: "months", label: "Months" }, { value: "years", label: "Years" }]} />
        </div>
      )}
    </div>
  );
}
