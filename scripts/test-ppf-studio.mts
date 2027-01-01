/** Run with npm run test:ppf */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  BODY_TYPES, CUSTOM_MINIMUM_QAR, DEFAULT_FILM, FILMS, LAUNCH_OFFER, LAUNCH_OFFER_ENDED_ON, LAUNCH_OFFER_ENDS_AT, PART_KEYS, PRESET_COVERAGES, PRESET_PARTS,
  filmName, filmOf, fromPrice, isLaunchPrice, launchOfferOn, panelsFromQar, presetPriceList, quotePpf, quotePpfRange,
  type BodyType, type FilmKey, type PartKey, type PpfPrices, type PresetCoverage,
} from "../src/data/ppfInstall.ts";
import { PPF_PRICE_SEED, type PpfPriceRow } from "../src/data/ppfPriceSeed.ts";
import { VTEK_MATTE_PRISM_YEARS } from "../src/data/ppfEvidence.ts";
import { UAE_DEFAULT_FILM, UAE_FILMS, UAE_FILM_KEYS, UAE_WARRANTY_YEARS, uaePriceList } from "../src/data/ppfUae.ts";
import { QATAR_CARS } from "../src/data/qatarCars.ts";
import { COPY } from "../src/components/ppf/studio/copy.ts";
import { MODELS, modelFor, modelsOf, ownModel, type Model } from "../src/components/ppf/studio/models.ts";
import {
  SHAPES, bodyOf, confirmedPrice, packageFor, panelsOf, partDelta, priceBody, readCar, settle, type Quote, type StudioCar,
} from "../src/components/ppf/studio/selection.ts";

const car = (shape: StudioCar["shape"]): StudioCar => ({ shape, make: "Test", model: "Car" });
const quote = (over: Partial<Quote>): Quote => ({ car: car("sedan"), coverage: "full-body", picked: new Set(), film: "pro", ...over });
const set = (...parts: PartKey[]) => new Set(parts);
/** The price list during the launch offer, and from the moment it ends. */
const DURING: PpfPrices = { rows: PPF_PRICE_SEED, launchOffer: true };
const P: PpfPrices = { rows: PPF_PRICE_SEED, launchOffer: false };
const TIMES = { during: DURING, after: P };
/** What a quote says about the regular price: only there while the film is on offer. */
const regular = (q: { priceQar: number | null; regularQar: number | null }) => (isLaunchPrice(q) ? { regular: q.regularQar! } : {});

test("every package price shown is the price list's own, for every body and film", () => {
  for (const prices of Object.values(TIMES)) for (const shape of SHAPES) for (const coverage of PRESET_COVERAGES) for (const { key: film } of FILMS) {
    const { price, parts, coverage: booked } = settle(prices, quote({ car: car(shape), coverage, film }));
    const list = quotePpf(prices, { body: priceBody(shape), coverage, parts: [], film });
    assert.equal(booked, coverage);
    assert.deepEqual(parts, panelsOf(shape).filter((p) => PRESET_PARTS[coverage].includes(p)));
    assert.deepEqual(price, list.priceQar === null ? { kind: "ask" } : { kind: list.isEstimate ? "estimate" : "fixed", qar: list.priceQar, ...regular(list) });
  }
});

test("the UAE sells VTEK without PRO: PRO PLUS with 10 years, at the Qatar figures, with no launch offer", () => {
  assert.deepEqual(UAE_FILM_KEYS, ["pro-plus", "matte", "prism"]);
  assert.ok(UAE_FILM_KEYS.every((key) => filmOf(key)!.brand === "VTEK"));
  assert.equal(UAE_DEFAULT_FILM, "pro-plus");
  assert.equal(UAE_WARRANTY_YEARS, 10);
  assert.equal(filmOf("pro-plus")!.warrantyYears, 12, "Qatar keeps its own term");
  assert.ok(UAE_FILMS.matte.warrantyYears === null && UAE_FILMS.prism.warrantyYears === null, "no UAE term given yet");
  for (const prices of Object.values(TIMES)) {
    const list = uaePriceList(prices);
    assert.equal(list.length, BODY_TYPES.length * PRESET_COVERAGES.length);
    for (const row of list) {
      assert.equal(row.film, "pro-plus");
      assert.equal(row.priceQar, PPF_PRICE_SEED.find((p) => p.film === "pro-plus" && p.coverage === row.coverage && p.body === row.body)!.priceQar);
      assert.equal(row.priceQar, row.regularQar);
    }
  }
});

test("sports cars cost what large SUVs cost, and have no rear doors to pick", () => {
  assert.equal(priceBody("sports"), "large-suv");
  assert.ok(!panelsOf("sports").includes("rear-doors"));
  assert.equal(panelsOf("sports").length, PART_KEYS.length - 1);
  const all = settle(P, quote({ car: car("sports"), coverage: "custom", picked: new Set(panelsOf("sports")) }));
  assert.equal(all.coverage, "full-body");
  assert.deepEqual(all.price, settle(P, quote({ car: car("large-suv") })).price);
});

test("panels that add up to a package are booked as that package", () => {
  assert.equal(packageFor(PRESET_PARTS["full-front"]), "full-front");
  assert.equal(packageFor([...PRESET_PARTS["full-front"]].reverse()), "full-front");
  assert.equal(packageFor(PRESET_PARTS["full-front"].slice(1)), null);
  assert.equal(packageFor([...PRESET_PARTS["full-front"], "roof"]), null);
  assert.equal(packageFor(PART_KEYS), "full-body");
  assert.equal(packageFor(PRESET_PARTS["front-end"].slice(0, 1)), null, "Partial Front covers part panels, so whole panels never equal it");
  for (const { key: body } of BODY_TYPES) for (const { key: film } of FILMS) {
    const picked = settle(P, quote({ car: car(body), coverage: "custom", picked: new Set(PRESET_PARTS["full-front"]), film }));
    assert.deepEqual(picked, settle(P, quote({ car: car(body), coverage: "full-front", film })));
  }
});

test("other panel choices stay estimates from the price list; none means no price yet", () => {
  for (const shape of SHAPES) for (const part of panelsOf(shape)) {
    const { price, coverage, parts } = settle(P, quote({ car: car(shape), coverage: "custom", picked: set(part) }));
    const list = quotePpf(P, { body: priceBody(shape), coverage: "custom", parts: [part], film: "pro" });
    assert.equal(coverage, "custom");
    assert.deepEqual(parts, [part]);
    assert.deepEqual(price, { kind: "estimate", qar: list.priceQar });
    assert.ok(list.priceQar! >= CUSTOM_MINIMUM_QAR);
  }
  assert.deepEqual(settle(P, quote({ coverage: "custom" })).price, { kind: "empty" });
  // A rear door picked on another car doesn't follow the customer to a two-door one.
  assert.deepEqual(settle(P, quote({ car: car("sports"), coverage: "custom", picked: set("rear-doors") })).price, { kind: "empty" });
});

test("the price on each panel is exactly what tapping it changes", () => {
  const picked = set("bonnet", "roof", "front-bumper");
  for (const prices of Object.values(TIMES)) for (const film of ["pro", "armor", "armor-x"] as const) for (const part of PART_KEYS) {
    const base = quote({ car: car("suv"), coverage: "custom", picked, film });
    const on = picked.has(part), next = new Set(picked);
    if (on) next.delete(part); else next.add(part);
    const before = settle(prices, base).price, after = settle(prices, { ...base, picked: next }).price;
    assert.ok("qar" in before && "qar" in after);
    assert.equal(partDelta(prices, base, part), on ? before.qar - after.qar : after.qar - before.qar, part);
  }
});

test("a car we don't list gets the price list's range, never a firm price", () => {
  for (const prices of Object.values(TIMES)) for (const film of ["pro", "armor"] as const) for (const coverage of PRESET_COVERAGES) {
    const range = quotePpfRange(prices, { coverage, parts: [], film })!;
    const onOffer = prices.launchOffer && film === "armor";
    for (const unknown of [car(null), null]) {
      assert.deepEqual(settle(prices, quote({ car: unknown, coverage, film })).price,
        { kind: "range", min: range.minQar, max: range.maxQar, ...(onOffer ? { regular: range.regularMinQar } : {}) });
    }
  }
  assert.equal(bodyOf(car(null)), "custom");
  assert.equal(bodyOf(null), null);
});

test("a typed car brings its own price class, with a year set aside", () => {
  for (const entry of QATAR_CARS) for (const locale of ["en", "ar"] as const) {
    const read = readCar(`${entry.make[locale]} ${entry.model[locale]}`, locale);
    assert.equal(read.shape, entry.sports ? "sports" : entry.body, entry.id);
  }
  const camry = readCar("Toyota Camry 2022", "en");
  assert.deepEqual([camry.shape, camry.make, camry.model, camry.year], ["sedan", "Toyota", "Camry", "2022"]);
  assert.equal(readCar("٢٠٢٣ باترول", "ar").year, "2023");
  assert.equal(readCar("Porsche 911", "en").shape, "sports");
  assert.equal(readCar("Zorble X9", "en").shape, null);
  assert.equal(readCar("Zorble 1975", "en").year, undefined, "too old to be a year we accept");
});

test("three well-known cars stand for each shape, and every car gets one of its own shape", () => {
  for (const shape of SHAPES) assert.equal(modelsOf(shape).length, 3, shape);
  for (const entry of QATAR_CARS) {
    const c = readCar(`${entry.make.en} ${entry.model.en}`, "en"), model = modelFor(c);
    assert.equal(MODELS[model].shape, c.shape, entry.id);
    const own = (Object.keys(MODELS) as Model[]).find((m) => MODELS[m].id === entry.id);
    assert.equal(ownModel(c), own, entry.id);
    if (own) assert.equal(model, own);
  }
  assert.equal(modelFor(readCar("نيسان باترول", "ar")), "patrol");
  assert.equal(modelFor(readCar("BMW X3", "en")), "bmw-x5", "the same make before another one");
  assert.equal(modelFor(car("sports")), "porsche-911");
  assert.equal(modelFor(car(null)), "land-cruiser");
});

test("every car has its 3D file and every picture the page can ask for", () => {
  const pictures = JSON.parse(readFileSync("src/components/ppf/studio/pictures.json", "utf8"));
  assert.deepEqual(Object.keys(pictures).sort(), Object.keys(MODELS).sort());
  for (const model of Object.keys(MODELS)) {
    const names = ["thumb", ...PRESET_COVERAGES];
    for (const side of ["front", "rear"]) {
      names.push(side);
      for (const part of pictures[model][side]) for (const finish of ["marked", "gloss", "satin", "colour"]) names.push(`${side}-${finish}-${part}`);
    }
    assert.ok(existsSync(`public/ppf/3d/${model}.glb`), model);
    for (const name of names) assert.ok(existsSync(`public/ppf/3d/${model}/${name}.webp`), `${model}/${name}`);
  }
});

test("both languages carry the same wording", () => {
  const shape = (v: unknown): unknown =>
    typeof v === "function" ? "function" : Array.isArray(v) ? v.length : v && typeof v === "object"
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)).map(([k, x]) => [k, shape(x)])) : typeof v;
  assert.deepEqual(shape(COPY.ar), shape(COPY.en));
});

test("every film shows its warranty in both languages, and MATTE and PRISM show 8 years", () => {
  const arabic = (n: number) => String(n).replace(/\d/g, (d) => "٠١٢٣٤٥٦٧٨٩"[Number(d)]);
  const years = (copy: { years: object }, n: number) => (copy.years as Record<number, string>)[n] ?? "";
  for (const { key, warrantyYears } of FILMS) {
    assert.match(years(COPY.en, warrantyYears), new RegExp(`^${warrantyYears}-year`), key);
    assert.ok(years(COPY.ar, warrantyYears).includes(arabic(warrantyYears)), key);
    if (key === "matte" || key === "prism") assert.equal(warrantyYears, 8);
  }
  // The 8 years are ABK's word: VTEK's own chart says 5, so the label names no maker.
  for (const copy of [COPY.en, COPY.ar]) assert.doesNotMatch(copy.factsFilm, /VTEK/);
});

test("the booking terms take every film's years from the film list, in both languages", () => {
  const years = (key: string) => FILMS.find((f) => f.key === key)!.warrantyYears;
  assert.equal(years("matte"), years("prism"), "the terms give MATTE and PRISM one figure");
  assert.ok(VTEK_MATTE_PRISM_YEARS < years("matte"), "the terms say ABK covers the years after VTEK's");
  for (const locale of ["en", "ar"]) {
    const body: string = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8")).Terms.section4Body;
    for (const key of ["armor", "armorX", "pro", "proPlus", "matte", "vtekMatte", "launchOffer"]) assert.ok(body.includes(`{${key}}`), `${locale} ${key}`);
    const film = body.split("\n\n").filter((p) => /\{(armorX|proPlus)\}/.test(p));
    assert.equal(film.length, 2, `${locale}: one paragraph for VORQN and one for VTEK`);
    for (const p of film) assert.doesNotMatch(p, /[0-9٠-٩]/, `${locale}: no year typed by hand`);
  }
});

// ── VORQN and its launch offer ─────────────────────────────────────────
/** The owner's list of 2027-01-01, in whole hundreds: sedan, mid SUV, large SUV or sports car. */
const PRICE_TABLE: Record<"during" | "after", Record<Exclude<FilmKey, "prism">, Record<PresetCoverage, number[]>>> = {
  during: {
    armor: { "front-end": [800, 880, 1040], "full-front": [1440, 1680, 2000], "full-body": [3600, 4320, 4960] },
    "armor-x": { "front-end": [960, 1120, 1200], "full-front": [1680, 2080, 2320], "full-body": [4320, 5120, 5920] },
    pro: { "front-end": [1000, 1100, 1300], "full-front": [1800, 2100, 2500], "full-body": [4500, 5400, 6200] },
    "pro-plus": { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
    matte: { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
  },
  after: {
    armor: { "front-end": [1000, 1100, 1300], "full-front": [1800, 2100, 2500], "full-body": [4500, 5400, 6200] },
    "armor-x": { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
    pro: { "front-end": [1000, 1100, 1300], "full-front": [1800, 2100, 2500], "full-body": [4500, 5400, 6200] },
    "pro-plus": { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
    matte: { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
  },
};
const BODIES: BodyType[] = ["sedan", "suv", "large-suv"];

test("every film, car size and package costs what the owner's list says, during the offer and after it", () => {
  let checked = 0;
  for (const when of ["during", "after"] as const) for (const [film, table] of Object.entries(PRICE_TABLE[when])) for (const coverage of PRESET_COVERAGES) for (const [i, body] of BODIES.entries()) {
    const q = quotePpf(TIMES[when], { body, coverage, parts: [], film: film as FilmKey });
    const label = `${when} ${film} ${coverage} ${body}`;
    assert.equal(q.priceQar, table[coverage][i], label);
    assert.equal(q.regularQar, PRICE_TABLE.after[film as "armor"][coverage][i], label);
    assert.equal(q.isEstimate, false, label);
    assert.equal(isLaunchPrice(q), when === "during" && film.startsWith("armor"), label);
    checked++;
  }
  assert.equal(checked, 90);
  for (const prices of Object.values(TIMES)) for (const coverage of PRESET_COVERAGES) for (const body of BODIES) {
    assert.deepEqual(quotePpf(prices, { body, coverage, parts: [], film: "prism" }), { priceQar: null, regularQar: null, isEstimate: false });
  }
});

test("single panels and any mix of them: VORQN costs what its VTEK film does, less 20% during the offer", () => {
  const mixes: PartKey[][] = [...PART_KEYS.map((p) => [p]), ...PART_KEYS.map((_, i) => PART_KEYS.slice(0, i + 1)), ...PART_KEYS.map((_, i) => PART_KEYS.slice(i))];
  for (const body of BODIES) for (const parts of mixes) for (const [film, vtek] of [["armor", "pro"], ["armor-x", "pro-plus"]] as const) {
    const label = `${film} ${body} ${parts.join("+")}`;
    const at = (prices: PpfPrices, f: FilmKey) => quotePpf(prices, { body, coverage: "custom", parts, film: f });
    const vtekQar = at(P, vtek).priceQar!;
    assert.deepEqual(at(DURING, vtek), at(P, vtek), `${label}: VTEK gets no discount`);
    assert.deepEqual(at(P, film), { priceQar: vtekQar, regularQar: vtekQar, isEstimate: true }, label);
    assert.deepEqual(at(DURING, film), { priceQar: Math.floor(vtekQar * 0.8 + 1e-9), regularQar: vtekQar, isEstimate: true }, label);
    assert.ok(Number.isInteger(at(DURING, film).priceQar), label);
  }
  assert.deepEqual((["armor", "armor-x", "pro", "pro-plus"] as const).map((f) => panelsFromQar(DURING, f)), [400, 480, 500, 600]);
  assert.deepEqual((["armor", "armor-x"] as const).map((f) => panelsFromQar(P, f)), [500, 600]);
});

test("the offer ends by itself at midnight in Doha after its last day", () => {
  const doha = (s: string) => Date.parse(`${s}+03:00`);
  assert.equal(LAUNCH_OFFER.percent, 20);
  assert.equal(LAUNCH_OFFER_ENDS_AT, doha("2027-03-01T00:00:00"));
  assert.equal(LAUNCH_OFFER_ENDED_ON, "2027-03-01");
  assert.ok(launchOfferOn(doha("2026-12-31T12:00:00")));
  assert.ok(launchOfferOn(doha("2027-02-28T23:59:59")));
  assert.ok(!launchOfferOn(doha("2027-03-01T00:00:00")));
  assert.ok(!launchOfferOn(doha("2030-01-01T00:00:00")));
});

test("the last day reads the same in every spelling of it", () => {
  const day = new Date(`${LAUNCH_OFFER.lastDay}T12:00:00Z`);
  const text = (locale: string) => new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Qatar" }).format(day);
  assert.equal(LAUNCH_OFFER.lastDayText.en, text("en-GB"));
  assert.equal(LAUNCH_OFFER.lastDayPlain.en, text("en-GB"));
  assert.equal(LAUNCH_OFFER.lastDayText.ar, text("ar-QA-u-nu-arab"));
  assert.equal(LAUNCH_OFFER.lastDayPlain.ar, text("ar-QA-u-nu-latn"));
});

test("VORQN comes first and ARMOR is the film a quote starts with", () => {
  assert.deepEqual(FILMS.map((f) => f.key), ["armor", "armor-x", "pro", "pro-plus", "matte", "prism"]);
  assert.deepEqual(FILMS.filter((f) => f.brand === "VORQN").map((f) => f.key), ["armor", "armor-x"]);
  assert.equal(DEFAULT_FILM, "armor");
  assert.deepEqual(FILMS.map((f) => f.warrantyYears), [8, 10, 10, 12, 8, 8]);
  assert.equal(filmName("armor").en, "VORQN ARMOR");
  assert.equal(filmName("pro").en, "VTEK Weather Armor PRO");
  assert.equal(filmOf("nope"), undefined);
});

// ── the price list is data: these prove the figures follow it ──────────
const listed = (rows: PpfPriceRow[]): PpfPrices => ({ rows, launchOffer: false });
const change = (film: PpfPriceRow["film"], coverage: PpfPriceRow["coverage"], body: PpfPriceRow["body"], priceQar: number) =>
  listed(PPF_PRICE_SEED.map((r) => (r.film === film && r.coverage === coverage && r.body === body ? { ...r, priceQar } : r)));
const drop = (film: PpfPriceRow["film"], coverage: PpfPriceRow["coverage"], body?: PpfPriceRow["body"]) =>
  listed(PPF_PRICE_SEED.filter((r) => !(r.film === film && r.coverage === coverage && (!body || r.body === body))));
const fixed = { coverage: "front-end", body: "sedan", parts: [] as PartKey[], film: "pro" } as const;

test("the price list gives every fixed price once, VORQN first", () => {
  for (const when of ["during", "after"] as const) {
    const rows = Object.entries(PRICE_TABLE[when]).flatMap(([film, table]) => PRESET_COVERAGES.flatMap((c) => table[c].map((n) => [film, n])));
    assert.deepEqual(presetPriceList(TIMES[when]).map((p) => [p.film, p.priceQar]), rows, when);
  }
  const from = (prices: PpfPrices, film?: FilmKey) => PRESET_COVERAGES.map((c) => fromPrice(prices, c, film)!.priceQar);
  assert.deepEqual(from(DURING), [800, 1440, 3600]);
  assert.deepEqual(PRESET_COVERAGES.map((c) => fromPrice(DURING, c)!.regularQar), [1000, 1800, 4500]);
  assert.deepEqual(from(P), [1000, 1800, 4500]);
  for (const prices of Object.values(TIMES)) assert.deepEqual(from(prices, "pro"), [1000, 1800, 4500]);
  // Panels are a share of the PRO full body, with the minimum job and the film uplift on top.
  const panels = (film: "pro" | "matte", parts: PartKey[]) => quotePpf(P, { body: "sedan", coverage: "custom", parts, film }).priceQar;
  assert.deepEqual([panels("pro", ["roof"]), panels("pro", ["mirrors"]), panels("matte", ["roof"])], [500, 500, 600]);
  // Every choice of panels is a whole hundred before the offer.
  for (const { key: body } of BODY_TYPES) for (const film of ["armor", "armor-x", "pro", "pro-plus", "matte"] as const) for (let m = 1; m < 2 ** PART_KEYS.length; m++) {
    const { priceQar, regularQar } = quotePpf(DURING, { body, coverage: "custom", parts: PART_KEYS.filter((_, i) => m & (1 << i)), film });
    if (regularQar! % 100 || regularQar! < CUSTOM_MINIMUM_QAR || priceQar !== (film.startsWith("armor") ? (regularQar! * 8) / 10 : regularQar)) assert.fail(`${body} ${film} ${m}: ${priceQar} of ${regularQar}`);
  }
});

test("changing a row changes the quote, the from-price and the price list", () => {
  const list = change("pro", "front-end", "sedan", 950);
  assert.equal(quotePpf(list, fixed).priceQar, 950);
  assert.equal(fromPrice(list, "front-end", "pro")!.priceQar, 950);
  // VORQN follows the row of the film it is priced as, with the offer on top.
  assert.equal(quotePpf(list, { ...fixed, film: "armor" }).priceQar, 950);
  assert.equal(quotePpf({ ...list, launchOffer: true }, { ...fixed, film: "armor" }).priceQar, 760);
  assert.ok(presetPriceList(list).some((p) => p.film === "pro" && p.coverage === "front-end" && p.body === "sedan" && p.priceQar === 950));
  assert.deepEqual(settle(list, quote({ coverage: "front-end" })).price, { kind: "fixed", qar: 950 });
  const body = change("pro", "full-body", "sedan", 6000);
  assert.equal(quotePpf(body, { ...fixed, coverage: "custom", parts: ["roof"] }).priceQar, 600);
  assert.equal(quotePpfRange(body, { coverage: "full-body", parts: [], film: "pro" })!.minQar, 6000);
});

test("a missing row has no price anywhere, never NaN", () => {
  const list = drop("pro", "front-end", "sedan");
  assert.equal(quotePpf(list, fixed).priceQar, null);
  assert.deepEqual(quotePpf({ ...list, launchOffer: true }, { ...fixed, film: "armor" }), { priceQar: null, regularQar: null, isEstimate: false });
  assert.equal(fromPrice(list, "front-end")!.priceQar, 1100);
  assert.equal(fromPrice(drop("pro", "front-end"), "front-end"), null);
  assert.equal(presetPriceList(list).length, presetPriceList(P).length - 2, "PRO's row and ARMOR's");
  assert.deepEqual(settle(list, quote({ coverage: "front-end" })).price, { kind: "ask" });
  assert.equal(quotePpfRange(list, { coverage: "front-end", parts: [], film: "pro" }), null);
  // Panels are worked out from the PRO full body: without it there is nothing to estimate.
  const noBody = drop("pro", "full-body", "sedan");
  assert.equal(quotePpf(noBody, { ...fixed, coverage: "custom", parts: ["roof"] }).priceQar, null);
  assert.equal(partDelta(noBody, quote({ coverage: "custom" }), "roof"), null);
  assert.equal(quotePpf(listed([]), { ...fixed, film: "matte" }).priceQar, null);
  assert.equal(panelsFromQar(noBody), null);
});

test("a saved booking shows the server's price", () => {
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, 950), { kind: "fixed", qar: 950 });
  assert.deepEqual(confirmedPrice({ kind: "estimate", qar: 500 }, 600), { kind: "estimate", qar: 600 });
  assert.deepEqual(confirmedPrice({ kind: "ask" }, 950), { kind: "fixed", qar: 950 });
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, null), { kind: "ask" });
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, undefined), { kind: "fixed", qar: 899 });
  // The offer ended while the form was open: the regular price stands alone. While it is on, both are shown.
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 3199, regular: 3999 }, 3999, 3999), { kind: "fixed", qar: 3999 });
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 3199, regular: 3999 }, 3199, 3999), { kind: "fixed", qar: 3199, regular: 3999 });
  const range = { kind: "range", min: 899, max: 1199 } as const;
  assert.deepEqual(confirmedPrice(range, null), range);
});

test("Google's title and description show today's prices, during the offer and after it", () => {
  const n = (v: number) => new Intl.NumberFormat("en-US").format(v);
  for (const locale of ["en", "ar"] as const) for (const [when, [front, fullFront, fullBody]] of [["during", ["800", "1,440", "3,600"]], ["after", ["1,000", "1,800", "4,500"]]] as const) {
    const { Meta } = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));
    const from = (c: PresetCoverage) => n(fromPrice(TIMES[when], c)!.priceQar);
    const fill = (text: string) => text.replace("{lastDay}", LAUNCH_OFFER.lastDayPlain[locale])
      .replace("{front}", from("front-end")).replace("{fullFront}", from("full-front")).replace("{fullBody}", from("full-body"));
    const money = (v: string) => (locale === "en" ? `QAR ${v}` : `${v} ر.ق`);
    const description: string = when === "during" ? Meta.ppfInstallDescriptionLaunch : Meta.ppfInstallDescription;
    assert.ok(fill(Meta.ppfInstallTitle).includes(money(fullBody)), `${locale} ${when}`);
    for (const v of [front, fullFront, fullBody]) assert.ok(fill(description).includes(money(v)), `${locale} ${when} ${v}`);
    assert.equal(description.includes("{lastDay}"), when === "during", `${locale} ${when}: the end date shows only while the offer is on`);
    assert.ok(fill(description).length <= 158, `${locale} ${when}: ${fill(description).length} characters`);
    for (const text of [Meta.ppfInstallTitle, description]) assert.doesNotMatch(text, /[0-9]{3}/, `${locale}: no price typed by hand`);
  }
});
