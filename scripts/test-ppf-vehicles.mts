/** Run with node --test scripts/test-ppf-vehicles.mts */
import assert from "node:assert/strict";
import { test } from "node:test";
import { quotePpf } from "../src/data/ppfInstall.ts";
import { PPF_PRICE_SEED } from "../src/data/ppfPriceSeed.ts";
import {
  matchQatarCar,
  matchFullQatarCar,
  QATAR_CARS,
  resolveCarModelName,
  searchQatarCars,
  splitCarQuery,
} from "../src/data/qatarCars.ts";

test("typed and tapped vehicle names select the same price tier in both languages", () => {
  for (const car of QATAR_CARS) {
    for (const locale of ["en", "ar"] as const) {
      const name = car.make[locale] + " " + car.model[locale];
      assert.equal(matchQatarCar(name), car, name);
      assert.equal(matchFullQatarCar(car.make[locale], car.model[locale]), car, name);
    }
  }
});

test("an exact model wins over longer variants, even when several options match", () => {
  for (const name of ["Land Cruiser", "toyota land-cruiser", "لاند كروزر", "تُويوتا لاند كروزر"]) {
    const options = searchQatarCars(name);
    assert.ok(options.length > 1);
    assert.equal(matchQatarCar(name, options)?.id, "toyota-land-cruiser");
  }
  for (const name of ["Patrol", "Nissan Patrol", "باترول", "نيسان باترول"]) {
    assert.equal(matchQatarCar(name)?.id, "nissan-patrol");
  }
  assert.equal(matchQatarCar("جيتور تي ٢")?.id, "jetour-t2");
  assert.equal(matchQatarCar("لاندكروزر")?.id, "toyota-land-cruiser");
});

test("a model name typed in full comes first and is selected, with or without its make", () => {
  for (const car of QATAR_CARS) for (const label of ["en", "ar"] as const) for (const name of models(car.model[label])) {
    for (const typed of [name, `${car.make[label]} ${name}`, `${car.make[label].split(/[ -]/)[0]} ${name}`]) {
      assert.equal(matchQatarCar(typed)?.id, car.id, typed);
      assert.equal(searchQatarCars(typed)[0].id, car.id, typed);
    }
  }
  // The Defender 90 and 110 cost different amounts, so this one has to be chosen.
  for (const typed of ["Land Rover Defender", "defender", "mercedes", "mercedes c"]) assert.equal(matchQatarCar(typed), null, typed);
});

test("shared prefixes, unknown cars and empty searches do not select a vehicle", () => {
  for (const query of ["Toyota", "نيسان", "Defender", "ديفندر", "Toyota Venza", "  "]) {
    assert.equal(matchQatarCar(query), null, query);
  }
  assert.deepEqual(splitCarQuery("Toyota"), { make: "Toyota", model: "" });
  assert.deepEqual(splitCarQuery("Toyota Venza"), { make: "Toyota", model: "Venza" });
});

test("slashes inside trim names survive booking prefill", () => {
  const lx = matchQatarCar("LX600");
  assert.ok(lx);
  for (const locale of ["en", "ar"] as const) {
    assert.equal(resolveCarModelName(lx, "LX600", locale).model, lx.model[locale]);
  }
});

test("booking edits only reprice a complete make and model", () => {
  assert.equal(matchFullQatarCar("تويوتا", "Land Cruiser")?.body, "large-suv");
  assert.equal(matchFullQatarCar("Toyota", "Land Cru"), null);
  assert.equal(matchFullQatarCar("Nissan", "Land Cruiser"), null);
  assert.equal(matchFullQatarCar("", "Land Cruiser"), null);
});

const PRICES = { rows: PPF_PRICE_SEED, launchOffer: true };
const LARGE_SUV_FULL_BODY = quotePpf(PRICES, { body: "large-suv", coverage: "full-body", parts: [], film: "pro" }).priceQar;

test("sports cars cost the same as a large SUV, however the car is entered", () => {
  for (const [make, model] of [
    ["Porsche", "911"], ["Porsche", "911 GT3 RS"], ["Porsche", "Carrera S"], ["Porsche", "718 Cayman"], ["بورش", "911"],
    ["Chevrolet", "Corvette"], ["Chevrolet", "Corvette Stingray"], ["شيفروليه", "كورفيت"], ["Chevrolet", "Camaro SS"],
    ["Ford", "Mustang GT"], ["Dodge", "Challenger Hellcat"], ["Nissan", "GTR"], ["Nissan", "GT-R Nismo"], ["Nissan", "370Z"],
    ["Toyota", "GR Supra"], ["Mercedes", "AMG GT"], ["Audi", "R8"], ["Lexus", "LC500"],
  ]) {
    const typed = matchFullQatarCar(make, model);
    assert.equal(typed?.sports, true, make + " " + model);
    assert.equal(quotePpf(PRICES, { body: typed!.body, coverage: "full-body", parts: [], film: "pro" }).priceQar, LARGE_SUV_FULL_BODY);
  }
  for (const query of ["911", "porsche 911", "cayman", "corvette", "c8", "كورفيت", "mustang", "GTR", "R8", "supra"]) {
    assert.equal(matchQatarCar(query)?.sports, true, query);
  }
  assert.deepEqual(splitCarQuery("Porsche Cayman"), { make: "Porsche", model: "Cayman" });
});

test("sedans and SUVs that share a brand or name with a sports car keep their own price", () => {
  for (const [make, model, body] of [
    ["Porsche", "Panamera", "sedan"], ["Porsche", "Taycan Turbo S", "sedan"], ["Porsche", "Cayenne Turbo S", "suv"],
    ["Chevrolet", "Malibu", "sedan"], ["Ford", "Taurus", "sedan"], ["Ford", "Mustang Mach-E", "suv"],
    ["Dodge", "Charger Hellcat", "sedan"], ["Lexus", "LS", "sedan"], ["Mercedes-Benz", "C-Class", "sedan"],
    ["Audi", "A6", "sedan"], ["Toyota", "GR Corolla", "sedan"], ["Toyota", "Corolla Cross", "suv"],
    ["Toyota", "Land Cruiser GXR", "large-suv"], ["Land Rover", "Range Rover Velar", "suv"], ["Land Rover", "Range Rover Evoque", "suv"], ["Mercedes", "C200", "sedan"],
  ]) {
    assert.equal(matchFullQatarCar(make, model)?.body, body, make + " " + model);
  }
  // Not a listed model: leave the customer's choice alone.
  for (const [make, model] of [["Ford", "Focus ST"], ["Chevrolet", "Trax Premier"], ["Porsche", "9"]]) {
    assert.equal(matchFullQatarCar(make, model), null, make + " " + model);
  }
});

// Slashes inside brackets are trim notes, not separate models.
const models = (label: string) => label.split(/\/(?![^(]*\))/).map((s) => s.trim().replace(/\s*\([^)]*\)/g, ""));

test("every model keeps its own name in the booking, in both languages", () => {
  for (const car of QATAR_CARS) {
    const en = models(car.model.en);
    const ar = models(car.model.ar);
    assert.equal(ar.length, en.length, "English and Arabic lists differ: " + car.id);
    if (en.length === 1) continue;
    en.forEach((name, i) => {
      for (const typed of [name, ar[i], car.make.en + " " + name, car.make.ar + " " + ar[i], name.replace(/[- ]/g, "")]) {
        assert.equal(resolveCarModelName(car, typed, "en").model, name, typed);
        assert.equal(resolveCarModelName(car, typed, "ar").model, ar[i], typed);
      }
    });
    for (const name of car.also ?? []) {
      assert.equal(resolveCarModelName(car, car.make.en + " " + name.toLowerCase(), "ar").model, name);
    }
  }
});

test("the booked car is the one typed, never the first of its group", () => {
  for (const [typed, en, ar] of [
    ["BMW M4", "M4", "M4"], ["BMW M3", "M3", "M3"], ["BMW X2", "X2", "X2"], ["BMW 530i", "530i", "530i"], ["بي إم دبليو إكس 6", "X6", "X6"],
    ["Mazda CX-60", "CX-60", "CX-60"], ["mazda cx90", "CX-90", "CX-90"], ["mazda3", "Mazda 3", "مازدا 3"],
    ["Mercedes C200", "C200", "C200"], ["mercedes e300", "E300", "E300"], ["Changan UNI-T", "UNI-T", "يوني تي"],
    ["Cadillac XT5", "XT5", "XT5"], ["honda hrv", "HR-V", "HR-V"], ["Nissan GTR", "GT-R", "جي تي آر"],
    ["honda type r", "Civic Type R", "Civic Type R"], ["pana", "Panamera", "باناميرا"], ["GMC Yukon Denali", "Yukon", "يوكن"],
    ["Porsche GT3", "911", "911"], ["Kia Stinger", "Stinger", "ستينجر"],
  ]) {
    const car = matchQatarCar(typed) ?? searchQatarCars(typed)[0];
    assert.ok(car, typed);
    assert.equal(resolveCarModelName(car, typed, "en").model, en, typed);
    assert.equal(resolveCarModelName(car, typed, "ar").model, ar, typed);
  }
  // Only the make was typed before tapping the row: name the group instead of guessing.
  const taycan = QATAR_CARS.find((car) => car.id === "porsche-taycan")!;
  assert.equal(resolveCarModelName(taycan, "Porsche", "en").model, "Taycan / Panamera");
});
