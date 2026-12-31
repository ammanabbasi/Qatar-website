/** Run with npm run test:ppf */
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { test } from "node:test";
import {
  BODY_TYPES, CUSTOM_MINIMUM_QAR, FILMS, PART_KEYS, PRESET_COVERAGES, PRESET_PARTS, fromPrice, presetPriceList, quotePpf, quotePpfRange, type PartKey,
} from "../src/data/ppfInstall.ts";
import { PPF_PRICE_SEED, type PpfPriceRow } from "../src/data/ppfPriceSeed.ts";
import { VTEK_MATTE_PRISM_YEARS } from "../src/data/ppfEvidence.ts";
import { QATAR_CARS } from "../src/data/qatarCars.ts";
import { COPY } from "../src/components/ppf/studio/copy.ts";
import { MODELS, modelFor, modelsOf, ownModel, type Model } from "../src/components/ppf/studio/models.ts";
import {
  SHAPES, bodyOf, confirmedPrice, packageFor, panelsOf, partDelta, priceBody, readCar, settle, type Quote, type StudioCar,
} from "../src/components/ppf/studio/selection.ts";

const car = (shape: StudioCar["shape"]): StudioCar => ({ shape, make: "Test", model: "Car" });
const quote = (over: Partial<Quote>): Quote => ({ car: car("sedan"), coverage: "full-body", picked: new Set(), film: "pro", ...over });
const set = (...parts: PartKey[]) => new Set(parts);
const P = PPF_PRICE_SEED;

test("every package price shown is the price list's own, for every body and film", () => {
  for (const shape of SHAPES) for (const coverage of PRESET_COVERAGES) for (const { key: film } of FILMS) {
    const { price, parts, coverage: booked } = settle(P, quote({ car: car(shape), coverage, film }));
    const list = quotePpf(P, { body: priceBody(shape), coverage, parts: [], film });
    assert.equal(booked, coverage);
    assert.deepEqual(parts, panelsOf(shape).filter((p) => PRESET_PARTS[coverage].includes(p)));
    assert.deepEqual(price, list.priceQar === null ? { kind: "ask" } : { kind: list.isEstimate ? "estimate" : "fixed", qar: list.priceQar });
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
  for (const part of PART_KEYS) {
    const base = quote({ car: car("suv"), coverage: "custom", picked });
    const on = picked.has(part), next = new Set(picked);
    if (on) next.delete(part); else next.add(part);
    const before = settle(P, base).price, after = settle(P, { ...base, picked: next }).price;
    assert.ok("qar" in before && "qar" in after);
    assert.equal(partDelta(P, base, part), on ? before.qar - after.qar : after.qar - before.qar, part);
  }
});

test("a car we don't list gets the price list's range, never a firm price", () => {
  for (const coverage of PRESET_COVERAGES) {
    const range = quotePpfRange(P, { coverage, parts: [], film: "pro" })!;
    for (const unknown of [car(null), null]) {
      assert.deepEqual(settle(P, quote({ car: unknown, coverage })).price, { kind: "range", min: range.minQar, max: range.maxQar });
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
    for (const key of ["pro", "proPlus", "matte", "vtekMatte"]) assert.ok(body.includes(`{${key}}`), `${locale} ${key}`);
    const film = body.split("\n\n").find((p) => p.includes("{proPlus}"))!;
    assert.doesNotMatch(film, /[0-9٠-٩]/, `${locale}: no year typed by hand`);
  }
});

// ── the price list is data: these prove the figures follow it ──────────
const change = (film: PpfPriceRow["film"], coverage: PpfPriceRow["coverage"], body: PpfPriceRow["body"], priceQar: number) =>
  P.map((r) => (r.film === film && r.coverage === coverage && r.body === body ? { ...r, priceQar } : r));
const drop = (film: PpfPriceRow["film"], coverage: PpfPriceRow["coverage"], body?: PpfPriceRow["body"]) =>
  P.filter((r) => !(r.film === film && r.coverage === coverage && (!body || r.body === body)));
const fixed = { coverage: "front-end", body: "sedan", parts: [] as PartKey[], film: "pro" } as const;

test("the list in the code gives the figures the site has always shown", () => {
  const today = {
    pro: [899, 1049, 1199, 1599, 1899, 2199, 3999, 4799, 5499],
    "pro-plus": [1099, 1249, 1399, 1899, 2299, 2599, 4799, 5699, 6499],
    matte: [1099, 1249, 1399, 1899, 2299, 2599, 4799, 5699, 6499],
  };
  assert.deepEqual(presetPriceList(P).map((p) => [p.film, p.priceQar]), Object.entries(today).flatMap(([film, all]) => all.map((n) => [film, n])));
  assert.deepEqual(PRESET_COVERAGES.map((c) => fromPrice(P, c)), [899, 1599, 3999]);
  // Panels are a share of the PRO full body, with the minimum job and the film uplift on top.
  const panels = (film: "pro" | "matte", parts: PartKey[]) => quotePpf(P, { body: "sedan", coverage: "custom", parts, film }).priceQar;
  assert.deepEqual([panels("pro", ["roof"]), panels("pro", ["mirrors"]), panels("matte", ["roof"])], [500, 500, 600]);
});

test("changing a row changes the quote, the from-price and the price list", () => {
  const list = change("pro", "front-end", "sedan", 950);
  assert.equal(quotePpf(list, fixed).priceQar, 950);
  assert.equal(fromPrice(list, "front-end"), 950);
  assert.ok(presetPriceList(list).some((p) => p.film === "pro" && p.coverage === "front-end" && p.body === "sedan" && p.priceQar === 950));
  assert.deepEqual(settle(list, quote({ coverage: "front-end" })).price, { kind: "fixed", qar: 950 });
  const body = change("pro", "full-body", "sedan", 6000);
  assert.equal(quotePpf(body, { ...fixed, coverage: "custom", parts: ["roof"] }).priceQar, 600);
  assert.equal(quotePpfRange(body, { coverage: "full-body", parts: [], film: "pro" })!.minQar, 6000);
});

test("a missing row has no price anywhere, never NaN", () => {
  const list = drop("pro", "front-end", "sedan");
  assert.equal(quotePpf(list, fixed).priceQar, null);
  assert.equal(fromPrice(list, "front-end"), 1049);
  assert.equal(fromPrice(drop("pro", "front-end"), "front-end"), null);
  assert.equal(presetPriceList(list).length, presetPriceList(P).length - 1);
  assert.deepEqual(settle(list, quote({ coverage: "front-end" })).price, { kind: "ask" });
  assert.equal(quotePpfRange(list, { coverage: "front-end", parts: [], film: "pro" }), null);
  // Panels are worked out from the PRO full body: without it there is nothing to estimate.
  const noBody = drop("pro", "full-body", "sedan");
  assert.equal(quotePpf(noBody, { ...fixed, coverage: "custom", parts: ["roof"] }).priceQar, null);
  assert.equal(partDelta(noBody, quote({ coverage: "custom" }), "roof"), null);
  assert.equal(quotePpf([], { ...fixed, film: "matte" }).priceQar, null);
});

test("a saved booking shows the server's price", () => {
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, 950), { kind: "fixed", qar: 950 });
  assert.deepEqual(confirmedPrice({ kind: "estimate", qar: 500 }, 600), { kind: "estimate", qar: 600 });
  assert.deepEqual(confirmedPrice({ kind: "ask" }, 950), { kind: "fixed", qar: 950 });
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, null), { kind: "ask" });
  assert.deepEqual(confirmedPrice({ kind: "fixed", qar: 899 }, undefined), { kind: "fixed", qar: 899 });
  const range = { kind: "range", min: 899, max: 1199 } as const;
  assert.deepEqual(confirmedPrice(range, null), range);
});

test("the page texts give the same figures as before when filled from the list", () => {
  for (const locale of ["en", "ar"] as const) {
    const messages = JSON.parse(readFileSync(`messages/${locale}.json`, "utf8"));
    const n = (v: number) => new Intl.NumberFormat("en-US").format(v);
    const fill = (text: string) => text
      .replace("{front}", n(fromPrice(P, "front-end")!))
      .replace("{fullFront}", n(fromPrice(P, "full-front")!))
      .replace("{fullBody}", n(fromPrice(P, "full-body")!));
    const money = (v: string) => (locale === "en" ? `QAR ${v}` : `${v} ر.ق`);
    assert.ok(fill(messages.Meta.ppfInstallTitle).includes(money("3,999")), locale);
    for (const v of ["899", "1,599", "3,999"]) assert.ok(fill(messages.Meta.ppfInstallDescription).includes(money(v)), `${locale} ${v}`);
    for (const text of [messages.Meta.ppfInstallTitle, messages.Meta.ppfInstallDescription, messages.PpfInstall.subtitle]) {
      assert.doesNotMatch(text, /[0-9]{3}/, `${locale}: no price typed by hand`);
    }
  }
});
