import {
  PART_KEYS, PRESET_PARTS, quotePpf, quotePpfRange,
  type BodyType, type CoverageKey, type FilmKey, type PartKey, type PpfPrices, type PresetCoverage, type VehicleBodySelection,
} from "@/data/ppfInstall";
import { matchQatarCar, resolveCarModelName, splitCarQuery, type QatarCarEntry } from "@/data/qatarCars";
import { toLatinDigits } from "@/lib/payments/validate";

type Locale = "en" | "ar";
/** What the customer sees on the stage. Sports cars share the large-SUV price. */
export type Shape = "sedan" | "suv" | "large-suv" | "sports";
export const SHAPES: Shape[] = ["sedan", "suv", "large-suv", "sports"];
/** `shape` is null for a car we don't list: it gets a price range and an offer on WhatsApp. */
export type StudioCar = { shape: Shape | null; make: string; model: string; /** Its entry in the vehicle list, if it has one. */ id?: string };
export type Quote = { car: StudioCar | null; coverage: CoverageKey; picked: ReadonlySet<PartKey>; film: FilmKey };

export const priceBody = (shape: Shape): BodyType => (shape === "sports" ? "large-suv" : shape);
export const bodyOf = (car: StudioCar | null): VehicleBodySelection | null =>
  car && (car.shape ? priceBody(car.shape) : "custom");
export const carName = (car: StudioCar | null) => (car ? `${car.make} ${car.model}`.trim() : "");

export function carFrom(entry: QatarCarEntry, typed: string, locale: Locale): StudioCar {
  return { id: entry.id, shape: entry.sports ? "sports" : entry.body, ...resolveCarModelName(entry, typed, locale) };
}
/** A car typed as text: a listed car brings its price class, and a year at either end is set aside. */
export function readCar(text: string, locale: Locale): StudioCar & { year?: string } {
  const typed = toLatinDigits(text).trim().replace(/\s+/g, " ");
  const known = matchQatarCar(typed);
  if (known) return carFrom(known, typed, locale);
  const dated = /^(.+) ((?:19|20)\d\d)$/.exec(typed) ?? /^((?:19|20)\d\d) (.+)$/.exec(typed);
  if (dated) {
    const [year, name] = /^\d{4}$/.test(dated[2]) ? [dated[2], dated[1]] : [dated[1], dated[2]];
    if (Number(year) >= 1990 && Number(year) <= new Date().getFullYear() + 1) return { ...readCar(name, locale), year };
  }
  return { shape: null, ...splitCarQuery(typed, locale) };
}

/** A two-door car has no rear doors to cover. */
export const panelsOf = (shape: Shape | null | undefined): PartKey[] =>
  shape === "sports" ? PART_KEYS.filter((p) => p !== "rear-doors") : PART_KEYS;

/**
 * Panels picked one by one that add up to a package are that package: same
 * film, same job, so the customer gets its fixed price and can pay online.
 */
export function packageFor(parts: readonly PartKey[], shape?: Shape | null): PresetCoverage | null {
  const panels = panelsOf(shape);
  for (const key of ["full-front", "full-body"] as const) {
    const wanted = PRESET_PARTS[key].filter((p) => panels.includes(p));
    if (parts.length === wanted.length && wanted.every((p) => parts.includes(p))) return key;
  }
  return null;
}

/** `regular`: what it costs without the launch offer. Only there while the film is on offer; for a range, its lower end. */
export type StudioPrice =
  | { kind: "fixed" | "estimate"; qar: number; regular?: number }
  | { kind: "range"; min: number; max: number; regular?: number }
  | { kind: "ask" }
  | { kind: "empty" };

const offer = (now: number, regular: number | null | undefined) => (regular && regular > now ? { regular } : {});

/** The job as it is booked. Every figure comes from quotePpf; this only decides how to talk about it. */
export function settle(prices: PpfPrices, { car, coverage, picked, film }: Quote): { coverage: CoverageKey; parts: PartKey[]; price: StudioPrice } {
  const panels = panelsOf(car?.shape);
  const own = panels.filter((p) => picked.has(p));
  const booked = coverage === "custom" ? packageFor(own, car?.shape) ?? "custom" : coverage;
  const parts = booked === "custom" ? own : panels.filter((p) => PRESET_PARTS[booked].includes(p));
  const price = ((): StudioPrice => {
    if (booked === "custom" && own.length === 0) return { kind: "empty" };
    if (!car?.shape) {
      const range = quotePpfRange(prices, { coverage: booked, parts, film });
      return range ? { kind: "range", min: range.minQar, max: range.maxQar, ...offer(range.minQar, range.regularMinQar) } : { kind: "ask" };
    }
    const { priceQar, regularQar, isEstimate } = quotePpf(prices, { body: priceBody(car.shape), coverage: booked, parts, film });
    return priceQar === null ? { kind: "ask" } : { kind: isEstimate ? "estimate" : "fixed", qar: priceQar, ...offer(priceQar, regularQar) };
  })();
  return { coverage: booked, parts, price };
}

/**
 * After a booking is saved the server's price, taken from the live list, is the
 * one shown, even if it changed while the form was being filled in. Undefined:
 * the reply carried no quote. A car we don't list keeps its range.
 */
export function confirmedPrice(price: StudioPrice, serverQar: number | null | undefined, serverRegularQar?: number | null): StudioPrice {
  if (serverQar === undefined || price.kind === "range" || price.kind === "empty") return price;
  if (serverQar === null) return { kind: "ask" };
  return { kind: price.kind === "estimate" ? "estimate" : "fixed", qar: serverQar, ...offer(serverQar, serverRegularQar) };
}

/** Whether two quotes are the same job at the same price, so nothing changes for the customer. */
export function sameJob(prices: PpfPrices, a: Quote, b: Quote): boolean {
  const job = (q: Quote) => {
    const { coverage, parts, price } = settle(prices, q);
    return JSON.stringify([bodyOf(q.car), coverage, coverage === "custom" ? parts : [], price]);
  };
  return job(a) === job(b);
}

/** What adding (or removing) one panel does to the price; 0 inside the minimum job. */
export function partDelta(prices: PpfPrices, quote: Quote, part: PartKey): number | null {
  if (!quote.car?.shape) return null;
  const without = new Set(quote.picked);
  without.delete(part);
  const a = settle(prices, { ...quote, coverage: "custom", picked: without }).price;
  const b = settle(prices, { ...quote, coverage: "custom", picked: new Set([...without, part]) }).price;
  return "qar" in b ? b.qar - ("qar" in a ? a.qar : 0) : null;
}
