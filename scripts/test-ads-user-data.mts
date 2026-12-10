/**
 * Unit tests for the enhanced-conversions user_data builder: only a valid
 * email and a mobile whose country is known go to the Google tag.
 *
 *   npm run test:payments
 */

import assert from "node:assert/strict";
import { test } from "node:test";

const { adsUserData } = await import("../src/lib/ads-user-data.ts");

test("Qatar mobile in local, +974, 00974 and Arabic-digit forms becomes E.164", () => {
  for (const m of ["3083 8355", "+974 3083 8355", "0097430838355", "٣٠٨٣٨٣٥٥", "(3083)-8355"]) {
    assert.deepEqual(adsUserData({ mobile: m }), { phone_number: "+97430838355" }, m);
  }
});

test("a number typed with another country code stays E.164", () => {
  assert.deepEqual(adsUserData({ mobile: "+966 50 123 4567" }), { phone_number: "+966501234567" });
  assert.deepEqual(adsUserData({ mobile: "00971501234567" }), { phone_number: "+971501234567" });
});

test("a local number that is not a Qatar mobile is dropped", () => {
  assert.equal(adsUserData({ mobile: "44441234" }), null);
  assert.equal(adsUserData({ mobile: "12345" }), null);
});

test("email is trimmed and lower-cased; an invalid one is dropped", () => {
  assert.deepEqual(adsUserData({ email: "  Name@Example.COM " }), { email: "name@example.com" });
  assert.equal(adsUserData({ email: "not-an-email" }), null);
});

test("both fields together; nothing usable gives null", () => {
  assert.deepEqual(adsUserData({ email: "a@b.qa", mobile: "55551234" }), {
    email: "a@b.qa",
    phone_number: "+97455551234",
  });
  assert.equal(adsUserData({}), null);
  assert.equal(adsUserData({ email: "", mobile: "" }), null);
});
