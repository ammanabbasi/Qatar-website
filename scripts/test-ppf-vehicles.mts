/** Run with node --test scripts/test-ppf-vehicles.mts */
import assert from "node:assert/strict";
import { test } from "node:test";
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
