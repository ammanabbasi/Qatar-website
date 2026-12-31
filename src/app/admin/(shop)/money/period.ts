/** The period and the view the Money screen shows, read from the address. */

import { periodFor } from "@/lib/admin/services/reports";

export const PRESETS = [
  { name: "today", label: "Today" },
  { name: "month", label: "This month" },
  { name: "last_month", label: "Last month" },
  { name: "year", label: "This year" },
] as const;

export const VIEWS = [
  { name: "day", label: "By day" },
  { name: "month", label: "By month" },
  { name: "product", label: "By product" },
  { name: "channel", label: "By type of sale" },
] as const;

export type View = (typeof VIEWS)[number]["name"];
export type Query = Record<string, string | string[] | undefined>;
export type Period = { from: string; to: string; preset: (typeof PRESETS)[number]["name"] | "own"; query: string };

function isDay(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function pickPeriod(q: Query, now: Date): Period {
  if (isDay(q.from) && isDay(q.to)) {
    // Dates chosen the wrong way round still mean the days between them.
    const [from, to] = [q.from, q.to].sort();
    return { from, to, preset: "own", query: `from=${from}&to=${to}` };
  }
  const preset = PRESETS.find((p) => p.name === q.period)?.name ?? "month";
  return { ...periodFor(preset, now), preset, query: `period=${preset}` };
}

export function pickView(q: Query, period: Period): View {
  return VIEWS.find((v) => v.name === q.view)?.name ?? (period.preset === "year" ? "month" : "day");
}
