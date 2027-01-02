/**
 * The admin's money and stock, tested against a real Postgres on this computer.
 *
 *   ADMIN_TEST_DATABASE_URL=postgres://user@127.0.0.1:5455/abk_test npm run test:admin
 *
 * Refuses any database that is not on this computer, and wipes the test one
 * first. Every person, price and cost below is made up.
 */

import assert from "node:assert/strict";
import { after, before, test } from "node:test";

const url = process.env.ADMIN_TEST_DATABASE_URL ?? "";
if (!/@?(127\.0\.0\.1|localhost)[:/]/.test(url) || !/test/.test(url)) {
  console.log("Skipped: set ADMIN_TEST_DATABASE_URL to a database on this computer whose name contains 'test'.");
  process.exit(0);
}
for (const k of ["VERCEL", "VERCEL_ENV", "RAILWAY_ENVIRONMENT_NAME", "RAILWAY_PROJECT_ID", "SMTP_PASS", "ADMIN_LINK_KEY", "ADMIN_RESET_PASSWORD"]) delete process.env[k];
process.env.DATABASE_URL = url;
process.env.ADMIN_FIRST_PASSWORD = "Ab1";

const { closeDb, db, tx } = await import("../src/lib/admin/db.ts");
const { makeCtx, addMonths, shopDay } = await import("../src/lib/admin/context.ts");
const { PRODUCTS } = await import("../src/data/products.ts");
const { COVERAGES, FILMS, filmName } = await import("../src/data/ppfInstall.ts");
const { PPF_PRICE_SEED } = await import("../src/data/ppfPriceSeed.ts");
const { readCatalogueFromDb } = await import("../src/lib/catalogue/from-db.ts");
const { CATEGORIES, CATEGORY_USES } = await import("../src/data/products.ts");
/** A category whose items are pieces, not film rolls. */
const CARE = CATEGORIES.find((c) => c !== "film" && CATEGORY_USES[c].length > 0)!;
const S = {
  products: await import("../src/lib/admin/services/products.ts"),
  stock: await import("../src/lib/admin/services/stock.ts"),
  sales: await import("../src/lib/admin/services/sales.ts"),
  returns: await import("../src/lib/admin/services/returns.ts"),
  customers: await import("../src/lib/admin/services/customers.ts"),
  leads: await import("../src/lib/admin/services/leads.ts"),
  online: await import("../src/lib/admin/services/online.ts"),
  orders: await import("../src/lib/admin/services/orders.ts"),
  jobs: await import("../src/lib/admin/services/jobs.ts"),
  money: await import("../src/lib/admin/services/money.ts"),
  reports: await import("../src/lib/admin/services/reports.ts"),
  suppliers: await import("../src/lib/admin/services/suppliers.ts"),
  warranties: await import("../src/lib/admin/services/warranties.ts"),
  campaigns: await import("../src/lib/admin/services/campaigns.ts"),
  today: await import("../src/lib/admin/services/today.ts"),
  check: await import("../src/lib/admin/services/check.ts"),
  settings: await import("../src/lib/admin/services/settings.ts"),
  exports: await import("../src/lib/admin/services/exports.ts"),
};
const { MIGRATIONS } = await import("../src/lib/admin/schema.ts");
const auth = await import("../src/lib/admin/auth.ts");
const { createOrder, applyPaymentResult } = await import("../src/lib/payments/orders.ts");

type Ctx = ReturnType<typeof makeCtx>;
let ownerId = 0;
let clock = Date.parse("2026-12-31T06:00:00Z"); // 9:00 in Doha
const ctx = (): Ctx => makeCtx({ id: ownerId, role: "owner", name: "Owner" }, new Date((clock += 60_000)));
let n = 0;
const key = () => `test-key-${++n}`;
const code = (c: string) => (e: unknown) => (e as { code?: string }).code === c;

async function item(slug: string) {
  const all = await S.products.listItems(ctx());
  const found = all.find((i) => i.slug === slug);
  assert.ok(found, `item ${slug}`);
  return found;
}
/** Makes an item of our own, so no test depends on a real price. */
async function newItem(name: string, priceDh: number | null, sizes: { sizeEn: string; priceDh: number | null }[] = []) {
  const { id } = await S.products.saveProduct(ctx(), {
    nameEn: name, nameAr: name, brand: "ABK", category: CARE, images: ["/products/test.webp"], onWebsite: true, sizes: sizes.length ? sizes : [{ priceDh }],
  });
  const p = await S.products.getProduct(ctx(), id);
  return { productId: id, slug: p!.slug, ids: p!.sizes.map((s) => s.id), slugs: p!.sizes.map((s) => s.slug) };
}
async function booksOk() {
  for (const c of await S.check.checkBooks(ctx())) assert.ok(c.ok, `${c.name}: ${c.detail}`);
}
const website = async (slug: string) => (await readCatalogueFromDb()).products.find((p) => p.slug === slug);

before(async () => {
  const { default: pg } = await import("pg");
  const wipe = new pg.Client({ connectionString: url });
  await wipe.connect();
  await wipe.query("DROP SCHEMA IF EXISTS abk_admin_dev CASCADE; DROP TABLE IF EXISTS public.abk_orders_dev");
  await wipe.end();
  assert.equal(await auth.setUpOwner(), "ready");
  ownerId = (await db.query<{ id: number }>("SELECT id FROM accounts WHERE role='owner'")).rows[0].id;
  assert.equal(await tx((c) => S.products.seedProducts(c)), true);
  assert.equal(await tx((c) => S.products.seedProducts(c)), false);
});
after(async () => {
  await booksOk();
  await closeDb();
});

test("the database gives the website exactly the products in the code", async () => {
  const live = await readCatalogueFromDb();
  assert.equal(live.products.length, PRODUCTS.length);
  for (const [i, p] of PRODUCTS.entries()) assert.deepEqual(live.products[i], p, p.slug);
  const sort = (rows: typeof live.ppfPrices) => [...rows].sort((a, b) => `${a.film}${a.coverage}${a.body}`.localeCompare(`${b.film}${b.coverage}${b.body}`));
  assert.deepEqual(sort(live.ppfPrices), sort([...PPF_PRICE_SEED]));
});

test("the VORQN step puts ARMOR and ARMOR X on sale, and leaves words changed in the admin alone", async () => {
  const step = MIGRATIONS.find((m) => m.id === 3)!.sql;
  const films = [...step.matchAll(/UPDATE products SET ([\s\S]*?)WHERE slug = '([\w-]+)'/g)];
  assert.deepEqual(films.map(([, , slug]) => slug), ["vorqn-armor-ppf", "vorqn-armor-x-ppf"]);
  const inCode = (slug: string) => PRODUCTS.find((p) => p.slug === slug)!;
  // Back to how the live shop has them: each replacement of the step, the other way round.
  for (const [, changes, slug] of films) {
    const replaced = [...changes.matchAll(/replace\((\w+)(?:::text)?, '([^']+)',\s*'([^']+)'\)/g)];
    assert.equal(replaced.length, 3, "English, Arabic and the material");
    for (const [, column, from, to] of replaced) {
      const { rows } = await db.query<{ was: string; now: string }>(
        `WITH old AS (SELECT id, ${column}::text AS v FROM products WHERE slug = $3)
         UPDATE products p SET ${column} = replace(old.v, $1, $2)${column === "extra" ? "::jsonb" : ""}, coming_soon = true, content_updated_on = DATE '2026-12-22'
         FROM old WHERE p.id = old.id RETURNING old.v AS was, p.${column}::text AS now`, [to, from, slug]);
      assert.notEqual(rows[0].now, rows[0].was, `${slug} ${column}: the new words are the ones in the code`);
    }
    const before = (await website(slug))!;
    assert.ok(before.comingSoon && /coming soon to ABK/.test(before.longDesc.en) && /قريبًا/.test(before.longDesc.ar), slug);
  }
  await db.query(step);
  for (const [, , slug] of films) assert.deepEqual(await website(slug), inCode(slug), slug);
  // Reworded by the owner: on sale all the same, in the owner's words.
  const slug = "vorqn-armor-ppf", { longDesc } = inCode(slug);
  await db.query("UPDATE products SET long_en = 'Our own words.', coming_soon = true WHERE slug = $1", [slug]);
  await db.query(step);
  const own = (await website(slug))!;
  assert.deepEqual([own.longDesc.en, own.longDesc.ar, own.comingSoon], ["Our own words.", longDesc.ar, undefined]);
  await db.query("UPDATE products SET long_en = $2 WHERE slug = $1", [slug, longDesc.en]);
  assert.deepEqual(await website(slug), inCode(slug));
});

test("the two price steps take the live shop's installed prices up 20%, then down 5% to whole hundreds: the ones in the code", async () => {
  const before: Record<string, number[][]> = {
    pro: [[899, 1049, 1199], [1599, 1899, 2199], [3999, 4799, 5499]],
    "pro-plus": [[1099, 1249, 1399], [1899, 2299, 2599], [4799, 5699, 6499]],
  };
  before.matte = before["pro-plus"];
  const coverages = ["front-end", "full-front", "full-body"], bodies = ["sedan", "suv", "large-suv"];
  for (const [film, table] of Object.entries(before)) for (const [i, coverage] of coverages.entries()) for (const [j, body] of bodies.entries()) {
    const { rowCount } = await db.query("UPDATE ppf_prices SET price_dh = $4 WHERE film = $1 AND coverage = $2 AND body = $3", [film, coverage, body, table[i][j] * 100]);
    assert.equal(rowCount, 1, `${film} ${coverage} ${body}`);
  }
  for (const id of [4, 5]) await db.query(MIGRATIONS.find((m) => m.id === id)!.sql);
  const now = (await readCatalogueFromDb()).ppfPrices;
  assert.equal(now.length, PPF_PRICE_SEED.length);
  for (const row of PPF_PRICE_SEED) {
    const live = now.find((r) => r.film === row.film && r.coverage === row.coverage && r.body === row.body)!;
    const was = before[row.film][coverages.indexOf(row.coverage)][bodies.indexOf(row.body)];
    assert.deepEqual([live.priceQar, Math.floor((Math.round(was * 1.2) * 95) / 10000) * 100], [row.priceQar, row.priceQar], `${row.film} ${row.coverage} ${row.body}`);
  }
});

test("the job form has every film we fit at one price each, VORQN first, whatever the day", async () => {
  const at = (iso: string) => S.products.listJobPrices(makeCtx({ id: ownerId, role: "owner", name: "Owner" }, new Date(iso)));
  const price = (list: Awaited<ReturnType<typeof at>>, film: string, coverage: string, body: string) => list.find((x) => x.film === film && x.coverage === coverage && x.body === body)!.price_dh;
  // Either side of what was once the end of a launch offer: nothing changes by itself any more.
  const lists = [await at("2027-01-02T09:00:00Z"), await at("2027-02-28T20:59:59Z"), await at("2027-02-28T21:00:00Z")];
  for (const list of lists) {
    assert.equal(list.length, 5 * 3 * 3);
    assert.deepEqual([...new Set(list.map((p) => p.film))], ["armor", "armor-x", "pro", "pro-plus", "matte"]);
    for (const p of list) assert.deepEqual(Object.keys(p).sort(), ["body", "coverage", "film", "price_dh"]);
    assert.equal(price(list, "pro", "full-body", "sedan"), 450000);
    assert.equal(price(list, "armor", "full-body", "sedan"), 360000);
    assert.equal(price(list, "armor", "front-end", "sedan"), 80000);
    assert.equal(price(list, "armor-x", "full-body", "large-suv"), 592000);
    assert.equal(price(list, "armor-x", "front-end", "large-suv"), 120000);
  }
  assert.deepEqual(lists[1], lists[0]);
  assert.deepEqual(lists[2], lists[0]);
});

test("sign-in: hashed password, slow-down, sign out everywhere, change and reset", async () => {
  const from = { ip: "1.1.1.1", device: "Test" };
  const hash = (await db.query<{ password_hash: string }>("SELECT password_hash FROM accounts WHERE role='owner'")).rows[0].password_hash;
  assert.match(hash, /^scrypt\$/);
  assert.ok(!hash.includes("Ab1"));

  const now = new Date("2026-12-31T06:00:00Z");
  const good = await auth.signIn("ABKowner ", "Ab1", from, now);
  assert.ok(good.ok);
  const session = await auth.readSession(good.token, now);
  assert.equal(session?.accountId, ownerId);
  assert.equal((await db.query("SELECT 1 FROM sessions WHERE token_hash = $1", [good.token])).rows.length, 0, "the token itself is not stored");

  // Wrong passwords wait longer each time, are capped, and the right one works after the wait.
  const waits: number[] = [];
  let t = now.getTime();
  for (let i = 0; i < 16; i++) {
    const r = await auth.signIn("abkowner", "wrong", from, new Date(t));
    assert.ok(!r.ok);
    waits.push(r.waitSeconds);
    t += r.waitSeconds * 1000 + 1;
  }
  assert.deepEqual(waits.slice(0, 6), [0, 0, 0, 5, 10, 20].map((w, i) => (i < 3 ? 0 : w)));
  assert.equal(Math.max(...waits), 900);
  const early = await auth.signIn("abkowner", "wrong", from, new Date(t));
  assert.ok(!early.ok);
  assert.ok(!(await auth.signIn("abkowner", "Ab1", from, new Date(t + 1000))).ok, "even the right password waits");
  assert.ok((await auth.signIn("abkowner", "Ab1", from, new Date(t + 901_000))).ok, "never locked out for good");
  // Someone guessing from many addresses can hold the owner up for a minute at most.
  for (let i = 0; i < 20; i++) await auth.signIn("abkowner", "wrong", { ip: `2.2.2.${i}`, device: "x" }, new Date(t + 1_000_000 + i * 61_000));
  assert.ok((await auth.signIn("abkowner", "Ab1", from, new Date(t + 1_000_000 + 20 * 61_000))).ok);

  // The owner's own phone does not even wait that minute, and a made-up mark does not pass for one.
  const flood = new Date(t + 5_000_000);
  for (let i = 0; i < 20; i++) await auth.signIn("abkowner", "wrong", { ip: `4.4.4.${i}`, device: "x" }, flood);
  assert.ok(!(await auth.signIn("abkowner", "Ab1", { ip: "5.5.5.5", device: "x" }, flood)).ok);
  assert.ok(!(await auth.signIn("abkowner", "Ab1", { ip: "5.5.5.5", device: "x", known: "guess.guess" }, flood)).ok);
  assert.ok((await auth.signIn("abkowner", "Ab1", { ip: "5.5.5.5", device: "x", known: good.known }, flood)).ok);

  // Changing it: needs the old one, any length, and only this device stays signed in.
  const other = await auth.signIn("abkowner", "Ab1", from, new Date(t + 9_000_000));
  assert.ok(other.ok);
  await assert.rejects(auth.changePassword(ctx(), session!.id, { current: "nope", next: "x", again: "x" }), code("wrong_password"));
  await auth.changePassword(ctx(), session!.id, { current: "Ab1", next: "x", again: "x" });
  assert.ok(await auth.readSession(good.token, now));
  assert.equal(await auth.readSession(other.token, now), null);
  // A restart with the first password still in Railway does not bring it back.
  await auth.setUpOwner();
  assert.ok(!(await auth.signIn("abkowner", "Ab1", { ip: "3.3.3.3", device: "x" }, new Date(t + 9_100_000))).ok);
  assert.ok((await auth.signIn("abkowner", "x", { ip: "3.3.3.3", device: "x" }, new Date(t + 9_200_000))).ok);

  // Forgotten: the reset value works once, signs everyone out, and does not undo a later change.
  process.env.ADMIN_RESET_PASSWORD = "reset-1";
  await auth.setUpOwner();
  assert.equal(await auth.readSession(good.token, now), null);
  const again = await auth.signIn("abkowner", "reset-1", from, new Date(t + 9_300_000));
  assert.ok(again.ok);
  const s2 = await auth.readSession(again.token, now);
  await auth.changePassword(ctx(), s2!.id, { current: "reset-1", next: "mine", again: "mine" });
  await auth.setUpOwner();
  assert.ok((await auth.signIn("abkowner", "mine", from, new Date(t + 9_400_000))).ok);
  delete process.env.ADMIN_RESET_PASSWORD;

  await auth.endAllSessions(ctx());
  assert.equal(await auth.readSession(again.token, now), null);
});

test("a staff account sells but never sees or touches costs", async () => {
  const staff = () => makeCtx({ id: ownerId, role: "staff", name: "Staff" }, new Date((clock += 1000)));
  const a = await newItem("Staff item", 1000);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 5, packCostDh: 400 });
  const row = (await S.products.listItems(staff())).find((i) => i.id === a.ids[0])!;
  assert.equal(row.avg_cost_dh, null);
  assert.equal(row.value_dh, null);
  const sale = await S.sales.makeSale(staff(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 1000 }] });
  const view = await S.sales.getSale(staff(), sale.id);
  assert.equal(view!.profitDh, null);
  assert.ok(view!.lines.every((l) => l.cost_dh === null));
  await assert.rejects(S.sales.makeSale(staff(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1, unitDh: 1 }], payments: [{ method: "cash", amountDh: 1 }] }), code("not_allowed"));
  await assert.rejects(S.reports.figures(staff(), "2026-12-31", "2026-12-31"), code("not_allowed"));
  await assert.rejects(S.stock.setCost(staff(), { variantId: a.ids[0], packCostDh: 1 }), code("not_allowed"));
  await assert.rejects(S.returns.takeBack(staff(), { key: key(), saleId: sale.id, kind: "cancel", reason: "x" }), code("not_allowed"));
  assert.equal((await S.today.todayPage(staff())).figures, null);
  await S.returns.takeBack(ctx(), { key: key(), saleId: sale.id, kind: "cancel", reason: "test", refunds: [{ method: "cash", amountDh: 1000 }] });
});

test("average cost: value follows the goods to the last dirham", async () => {
  const a = await newItem("Average item", 250);
  const id = a.ids[0];
  await S.stock.countItem(ctx(), { variantId: id, qty: 0 });
  assert.equal((await website(a.slug))!.stock, "out");
  const d1 = await S.stock.receiveDelivery(ctx(), { key: "delivery-1", supplierName: "Test Supplier", lines: [{ variantId: id, qty: 3, costDh: 1000 }] });
  assert.equal((await website(a.slug))!.stock, "in");
  assert.equal((await S.stock.receiveDelivery(ctx(), { key: "delivery-1", supplierName: "Test Supplier", lines: [{ variantId: id, qty: 3, costDh: 1000 }] })).id, d1.id, "sent twice, saved once");
  const costs: number[] = [];
  for (let i = 0; i < 3; i++) {
    const s = await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: id, qty: 1 }], payments: [{ method: "cash", amountDh: 250 }] });
    costs.push((await S.sales.getSale(ctx(), s.id))!.lines[0].cost_dh!);
  }
  assert.deepEqual(costs, [333, 334, 333]);
  assert.equal(costs.reduce((x, y) => x + y), 1000);
  assert.equal((await website(a.slug))!.stock, "out");
  const sup = (await S.suppliers.listSuppliers(ctx())).find((s) => s.name === "Test Supplier")!;
  assert.equal(sup.owed_dh, 1000);
  await assert.rejects(S.suppliers.paySupplier(ctx(), { key: key(), supplierId: sup.id, amountDh: 1001, method: "bank" }), code("too_much"));
  await S.suppliers.paySupplier(ctx(), { key: key(), supplierId: sup.id, amountDh: 1000, method: "bank" });
  assert.equal((await S.suppliers.supplierPage(ctx(), sup.id))!.supplier.owed_dh, 0);
  // A later delivery at another price never touches the profit already made.
  await S.stock.receiveDelivery(ctx(), { key: key(), lines: [{ variantId: id, qty: 1, costDh: 9999 }], paidDh: 9999, method: "bank" });
  const page = await S.sales.listSales(ctx(), {});
  assert.equal((await S.sales.getSale(ctx(), page.find((s) => s.items.includes("Average item"))!.id))!.lines[0].cost_dh, 333);
});

test("a full shop day agrees to the dirham", async () => {
  clock = Date.parse("2027-01-04T05:00:00Z"); // its own day, away from the other tests
  const day = shopDay(new Date(clock));
  // Clear the drawer first: the day starts with a known float.
  const open = await S.money.dayCloseView(ctx());
  await S.money.closeDay(ctx(), { key: key(), countedDh: 20000, openingDh: 0, note: "start of test day", expectedDh: open.expectedDh });
  clock += 60_000;

  const wax = await newItem("Day wax", 4550);
  const cloth = await newItem("Day cloth", 250); // QAR 2.50
  await S.stock.countItem(ctx(), { variantId: wax.ids[0], qty: 0 });
  await S.stock.countItem(ctx(), { variantId: cloth.ids[0], qty: 10, packCostDh: 100 });
  // Receive stock, half paid now.
  await S.stock.receiveDelivery(ctx(), { key: key(), supplierName: "Day Supplier", invoiceNo: "77", lines: [{ variantId: wax.ids[0], qty: 5, costDh: 10000 }], paidDh: 4000, method: "cash" });

  // Sell, website offer applied: 3 wax + 4 cloth = 146.50.
  const basket = { channel: "walkin", lines: [{ variantId: wax.ids[0], qty: 3 }, { variantId: cloth.ids[0], qty: 4 }], discount: { type: "percent", value: 1000 } };
  const price = await S.sales.priceSale(ctx(), basket);
  assert.equal(price.subtotalDh, 14650);
  assert.equal(price.discountDh, 1465);
  assert.equal(price.totalDh, 13185);
  // Split payment: cash, card, and the rest wrong → nothing saved.
  await assert.rejects(S.sales.makeSale(ctx(), { ...basket, key: key(), payments: [{ method: "cash", amountDh: 5000 }] }), code("not_settled"));
  const k = key();
  const sale = await S.sales.makeSale(ctx(), {
    ...basket, key: k, customer: { mobile: "5555 0001", name: "Test Buyer" }, expectedTotalDh: 13185, cashGivenDh: 10000, payments: [{ method: "cash", amountDh: 5185 }, { method: "card", amountDh: 8000 }],
  });
  assert.equal(sale.changeDh, 4815);
  assert.equal((await S.sales.makeSale(ctx(), { ...basket, key: k, payments: [] })).id, sale.id, "a double tap is one sale");

  // Return one wax: exactly what was paid for it comes back.
  const view = (await S.sales.getSale(ctx(), sale.id))!;
  assert.equal(view.lines.reduce((a, l) => a + l.net_dh, 0), 13185);
  const line = view.lines[0];
  const one = Math.round(line.net_dh / 3);
  await assert.rejects(S.returns.takeBack(ctx(), { key: key(), kind: "return", saleId: sale.id, reason: "Did not like it", lines: [{ saleLineId: line.id, qty: 1, condition: "good" }], refunds: [{ method: "cash", amountDh: one + 1 }] }), code("refund_total"));
  await S.returns.takeBack(ctx(), { key: key(), kind: "return", saleId: sale.id, reason: "Did not like it", lines: [{ saleLineId: line.id, qty: 1, condition: "good" }], refunds: [{ method: "cash", amountDh: one }] });
  assert.equal((await item(wax.slug)).on_hand, 3);
  await assert.rejects(S.returns.takeBack(ctx(), { key: key(), kind: "return", saleId: sale.id, reason: "x", lines: [{ saleLineId: line.id, qty: 3, condition: "good" }], refunds: [] }), code("too_many"));

  // Exchange one cloth for one wax: the customer pays the difference.
  const clothLine = view.lines[1];
  const back = Math.round(clothLine.net_dh / 4);
  const swap = await S.returns.takeBack(ctx(), {
    key: key(), kind: "exchange", saleId: sale.id, reason: "Wrong item", lines: [{ saleLineId: clothLine.id, qty: 1, condition: "good" }],
    newSale: { channel: "walkin", lines: [{ variantId: wax.ids[0], qty: 1 }], expectedTotalDh: 4550, payments: [{ method: "card", amountDh: 4550 - back }] },
  });
  assert.ok(swap.sale);

  // Sell the last two, item goes out, reserve it, restock it.
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", lines: [{ variantId: wax.ids[0], qty: 2 }], deliveryDh: 2500, customer: { mobile: "+97455550002", name: "Second Buyer" }, payments: [{ method: "bank", amountDh: 11600, reference: "TT1" }] });
  assert.equal((await website(wax.slug))!.stock, "out");
  await assert.rejects(S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: wax.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 4550 }] }), code("not_enough"));
  const r1 = await S.leads.saveReservation({ slug: wax.slug, qty: 2, name: "Waiting One", mobile: "5555 0003", locale: "ar" });
  const r2 = await S.leads.saveReservation({ slug: wax.slug, qty: 1, name: "Waiting Two", mobile: "٥٥٥٥٠٠٠٤", locale: "en" });
  assert.equal((await S.leads.saveReservation({ slug: wax.slug, qty: 3, name: "Waiting One", mobile: "+974 5555 0003", locale: "ar" })).ref, r1.ref, "asked twice, one place in the queue");
  const restock = await S.stock.receiveDelivery(ctx(), { key: key(), supplierName: "day supplier", lines: [{ variantId: wax.ids[0], qty: 4, costDh: 9000 }] });
  assert.deepEqual(restock.waiting, wax.ids);
  const queue = await S.leads.waitingList(ctx(), wax.ids[0]);
  assert.deepEqual(queue.map((q) => [q.ref, q.qty, q.available]), [[r1.ref, 3, true], [r2.ref, 1, true]], "oldest first");
  await S.leads.setLeadStatus(ctx(), { id: queue[0].id, status: "messaged" });
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: queue[0].id, customer: { id: queue[0].customer_id }, lines: [{ variantId: wax.ids[0], qty: 3 }], payments: [{ method: "cash", amountDh: 13650 }] });
  assert.equal((await S.leads.waitingList(ctx(), wax.ids[0])).length, 1);

  // Damage one, spend some, put a sale on account and get part of it paid.
  await S.stock.writeOff(ctx(), { key: key(), variantId: cloth.ids[0], qty: 1, reason: "damaged", note: "Torn" });
  const spend = await S.money.addExpense(ctx(), { key: key(), category: "Delivery & fuel", amountDh: 1500, method: "cash" });
  const wrong = await S.money.addExpense(ctx(), { key: key(), category: "Other", amountDh: 700, method: "cash" });
  await S.money.cancelExpense(ctx(), { id: wrong.id, reason: "Entered twice" });
  assert.ok(spend.id);
  const trade = await S.customers.saveCustomer(ctx(), { mobile: "55550005", name: "Trade Buyer", wholesale: true, creditOn: true, creditLimitDh: 1000 });
  await assert.rejects(S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", customer: { id: trade.id }, lines: [{ variantId: cloth.ids[0], qty: 5 }], payments: [{ method: "account", amountDh: 1250 }] }), code("over_limit"));
  await S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", customer: { id: trade.id }, lines: [{ variantId: cloth.ids[0], qty: 5, unitDh: 200 }], payments: [{ method: "account", amountDh: 1000 }] });
  await assert.rejects(S.customers.receiveAccountPayment(ctx(), { key: key(), customerId: trade.id, amountDh: 1001, method: "cash" }), code("too_much"));
  assert.equal((await S.customers.receiveAccountPayment(ctx(), { key: key(), customerId: trade.id, amountDh: 600, method: "cash" })).owesDh, 400);

  // The report, worked out by hand.
  const oneCloth = back;
  const sales = 13185 - one + (4550 - oneCloth) + 11600 + 13650 + 1000;
  // Wax: 5 at 20.00; 3 sold, 1 back, 1 exchanged, 2 sold = 5 x 20.00; then 3 of 4 at 22.50. Cloth at 1.00: 4 - 1 + 5.
  const cost = 5 * 2000 + 3 * 2250 + 8 * 100;
  const f = await S.reports.figures(ctx(), day, day);
  assert.equal(f.sales_dh, sales);
  assert.equal(f.cost_dh, cost);
  assert.equal(f.gross_dh, sales - cost);
  assert.equal(f.lost_dh, 100);
  assert.equal(f.expenses_dh, 1500);
  assert.equal(f.cost_missing, 0);
  for (const rows of [await S.reports.byPeriod(ctx(), day, day, "day"), await S.reports.byPeriod(ctx(), day, day, "month"), await S.reports.byChannel(ctx(), day, day), await S.reports.byProduct(ctx(), day, day)]) {
    assert.equal(rows.reduce((a: number, r: { sales_dh: number }) => a + r.sales_dh, 0), sales);
    assert.equal(rows.reduce((a: number, r: { cost_dh: number }) => a + r.cost_dh, 0), cost);
  }

  // Close the day: the drawer holds what the records say.
  const cash = 20000 - 4000 + 5185 - one + 13650 - 1500 + 600;
  const close = await S.money.dayCloseView(ctx());
  assert.equal(close.expectedDh, cash);
  await assert.rejects(S.money.closeDay(ctx(), { key: key(), countedDh: cash - 500, expectedDh: cash }), code("needs_note"));
  assert.equal((await S.money.closeDay(ctx(), { key: key(), countedDh: cash - 500, takenOutDh: 10000, expectedDh: cash, note: "Gave wrong change" })).differenceDh, -500);
  assert.equal((await S.money.dayCloseView(ctx())).expectedDh, cash - 500 - 10000);
  const g = await S.reports.figures(ctx(), day, day);
  assert.equal(g.net_dh, sales - cost - 100 - 1500 + g.cash_diff_dh);

  // What is owed, both ways.
  const b = await S.reports.balances(ctx());
  assert.equal(b.customers_owe_dh, 400);
  assert.equal((await S.suppliers.listSuppliers(ctx())).find((s) => s.name === "Day Supplier")!.owed_dh, 6000 + 9000);
  await booksOk();
});

test("the last unit is never sold twice, however many try at once", async () => {
  const a = await newItem("Last one", 1000);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 1, packCostDh: 500 });
  const tries = await Promise.allSettled(
    Array.from({ length: 12 }, () => S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 1000 }] })),
  );
  assert.equal(tries.filter((t) => t.status === "fulfilled").length, 1);
  for (const t of tries) if (t.status === "rejected") assert.equal(t.reason.code, "not_enough");
  assert.equal((await item(a.slug)).on_hand, 0);
  // "It is in my hand": the count is corrected on record, then it sells.
  await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", foundItems: [a.ids[0]], lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 1000 }] });
  const history = await S.stock.itemHistory(ctx(), a.ids[0]);
  assert.deepEqual(history.map((h) => h.what), ["Sold", "Stock count", "Sold", "First count"]);
  assert.ok(history.every((h) => h.who === "Owner"));
});

test("a sale before the first count works and keeps the website as it is", async () => {
  const a = await newItem("Uncounted", 1000);
  assert.equal((await website(a.slug))!.stock, undefined);
  await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 2 }], payments: [{ method: "cash", amountDh: 2000 }] });
  assert.equal((await website(a.slug))!.stock, undefined);
  assert.ok((await S.products.listItems(ctx())).find((i) => i.id === a.ids[0])!.stock === null);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 7 });
  const now = await item(a.slug);
  assert.equal(now.on_hand, 7);
  assert.equal(now.cost_known, false);
  // The cost comes later and fills the sales that had none, once.
  const { filled } = await S.stock.setCost(ctx(), { variantId: a.ids[0], packCostDh: 300, fillSales: true });
  assert.equal(filled, 1);
  assert.equal((await item(a.slug)).value_dh, 2100);
});

function cartOrder(id: string, slug: string, qty: number, unitQar: number, createdAt = new Date(clock).toISOString()) {
  const line = { slug, name: { en: "Online item", ar: "Online item" }, qty, unitQar, lineQar: unitQar * qty };
  return {
    v: 1, id, ref: id.slice(0, 8), kind: "shop", createdAt, locale: "en", pay: "online", status: "awaiting_payment", totalQar: unitQar * qty + 25,
    customer: { name: "Online Buyer", mobile: "+97466660001", email: "t@example.com" }, notes: "", attribution: {}, events: [], flags: [], emails: {},
    shop: { fulfilment: "delivery", area: { en: "Test", ar: "Test" }, address: "x", subtotalQar: unitQar * qty, discount: null, deliveryFeeQar: 25, lines: [line] },
  } as unknown as Parameters<typeof createOrder>[0];
}
const paid = (orderId: string, amountQar: number, transactionNumber: string) => ({ orderId, outcome: "paid", transactionNumber, amountQar, sandbox: false, message: "ok" }) as unknown as Parameters<typeof applyPaymentResult>[0];

test("website orders: old ones are history, new ones take stock, none twice, none lost", async () => {
  clock = Date.parse("2026-12-30T08:00:00Z");
  const a = await newItem("Online item", 5000);
  const id = a.ids[0];
  await S.stock.countItem(ctx(), { variantId: id, qty: 1, packCostDh: 2000 });
  // From before the admin existed.
  const old = cartOrder("ABK-OLD2-AAAA", a.slug, 1, 50, "2026-10-01T08:00:00Z");
  await createOrder({ ...old, status: "paid", payment: { transactionNumber: "SD1", sandbox: false, paidAt: "2026-10-01T08:05:00Z", source: "callback" } } as typeof old);
  await S.online.syncWebsiteOrders();
  assert.equal((await item(a.slug)).on_hand, 1, "an old order takes no stock");
  await db.query("UPDATE settings SET value = to_jsonb('2026-12-01T00:00:00.000Z'::text) WHERE key = 'private:ordersFrom'");

  const first = cartOrder("ABK-NEW2-AAAA", a.slug, 1, 50);
  await createOrder(first);
  assert.equal((await S.online.syncWebsiteOrders()).saved, 0, "not paid, not a sale");
  await applyPaymentResult(paid(first.id, 75, "SD2"), "callback" as never);
  const runs = await Promise.all([S.online.syncWebsiteOrders(), S.online.syncWebsiteOrders(), S.online.syncWebsiteOrders()]);
  assert.equal(runs.reduce((x, r) => x + r.saved, 0), 1, "three at once, saved once");
  assert.equal((await item(a.slug)).on_hand, 0);
  assert.equal((await website(a.slug))!.stock, "out");

  // Paid after the last unit is gone: kept, alerted, and served first when stock arrives.
  const late = cartOrder("ABK-RATE-AAAA", a.slug, 1, 50);
  late.customer.mobile = "+97466660002";
  await createOrder(late);
  await applyPaymentResult(paid(late.id, 75, "SD3"), "callback" as never);
  await S.online.syncWebsiteOrders();
  assert.equal((await item(a.slug)).on_hand, 0);
  const today = await S.today.todayPage(ctx());
  assert.ok(today.alerts.some((x) => x.key === "short" && x.tone === "urgent"));
  assert.equal((await S.orders.getOnlineOrder(ctx(), late.id))!.status, "Paid, item missing");
  await S.stock.receiveDelivery(ctx(), { key: key(), lines: [{ variantId: id, qty: 2, costDh: 5000 }], paidDh: 5000, method: "bank" });
  assert.equal((await item(a.slug)).on_hand, 1, "one went to the waiting order");
  const lateSale = (await S.orders.getOnlineOrder(ctx(), late.id))!;
  assert.equal(lateSale.short, 0);
  assert.equal((await S.sales.getSale(ctx(), lateSale.saleId!))!.lines[0].cost_dh, 2500);

  // The same basket paid twice: the goods leave once and the money is the customer's.
  const second = cartOrder("ABK-NEW2-BBBB", a.slug, 1, 50);
  await createOrder({ ...second, status: "paid", payment: { transactionNumber: "SD4", sandbox: false, paidAt: new Date(clock).toISOString(), source: "webhook" } } as typeof second);
  await S.online.syncWebsiteOrders();
  assert.equal((await item(a.slug)).on_hand, 1);
  const buyer = (await S.customers.searchCustomers(ctx(), "66660001"))[0];
  assert.equal(buyer.owes_dh, -7500);
  const who = await db.query("SELECT 1 FROM customers WHERE mobile = '+97466660001'");
  assert.equal(who.rows.length, 1, "one record per mobile number");
  await S.customers.payBackAdvance(ctx(), { key: key(), customerId: buyer.id, amountDh: 7500, method: "sadad", reason: "Paid twice" });
  await booksOk();
});

test("costs that are entered late, and goods given back before they were known", async () => {
  clock = Date.parse("2027-03-01T08:00:00Z");
  const day = shopDay(new Date(clock));
  const cash = (amountDh: number) => [{ method: "cash", amountDh }];
  const sell = async (id: number, qty: number, amountDh: number, more = {}) => {
    const s = await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: id, qty }], payments: cash(amountDh), ...more });
    return (await S.sales.getSale(ctx(), s.id))!;
  };
  const giveBack = (sale: { id: number; lines: { id: number }[] }, qty: number, amountDh: number) =>
    S.returns.takeBack(ctx(), { key: key(), saleId: sale.id, kind: "return", reason: "test", lines: [{ saleLineId: sale.lines[0].id, qty, condition: "good" }], refunds: cash(amountDh) });
  const cost = async (id: number) => (await S.sales.getSale(ctx(), id))!.lines[0];

  // Sold before the first count, then a delivery: the shelf keeps its cost, the past sale gets the one typed.
  const a = await newItem("Late cost", 1000);
  const early = await sell(a.ids[0], 2, 2000);
  assert.equal(early.costMissing, true);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 0 });
  await S.stock.receiveDelivery(ctx(), { key: key(), lines: [{ variantId: a.ids[0], qty: 3, costDh: 300 }], paidDh: 300, method: "bank" });
  assert.equal((await item(a.slug)).no_cost_sales, 1);
  assert.equal((await S.stock.setCost(ctx(), { variantId: a.ids[0], packCostDh: 120, fillSales: true })).filled, 1);
  assert.equal((await cost(early.id)).cost_dh, 240);
  assert.equal((await item(a.slug)).value_dh, 300);
  assert.equal((await item(a.slug)).no_cost_sales, 0);
  await assert.rejects(S.stock.setCost(ctx(), { variantId: a.ids[0], packCostDh: 5, fillSales: true }), code("has_cost"));

  // One of three came back before anyone knew the cost: both records get their part.
  const b = await newItem("Back early", 1000);
  await S.stock.countItem(ctx(), { variantId: b.ids[0], qty: 5 });
  const three = await sell(b.ids[0], 3, 3000);
  await giveBack(three, 1, 1000);
  await S.stock.setCost(ctx(), { variantId: b.ids[0], packCostDh: 101, fillSales: true });
  assert.deepEqual([(await cost(three.id)).cost_dh, (await cost(three.id)).returned_cost_dh], [303, 101]);
  assert.equal((await S.sales.getSale(ctx(), three.id))!.profitDh, 2000 - 202);
  await giveBack(three, 2, 2000);
  assert.equal((await S.sales.getSale(ctx(), three.id))!.profitDh, 0);

  // Paid online for two with one on the shelf, then given back: only the unit that left carries cost.
  const c = await newItem("Short order", 5000);
  await S.stock.countItem(ctx(), { variantId: c.ids[0], qty: 1, packCostDh: 2000 });
  const order = cartOrder("ABK-SHRT-AAAA", c.slug, 2, 50);
  order.customer.mobile = "+97466660021";
  await createOrder(order);
  await applyPaymentResult(paid(order.id, 125, "SD21"), "callback" as never);
  await S.online.syncWebsiteOrders();
  const short = (await S.sales.getSale(ctx(), (await S.orders.getOnlineOrder(ctx(), order.id))!.saleId!))!;
  const prepare = async () => (await S.orders.listOrders(ctx(), { show: "open", kind: "online" })).some((r) => r.ref === order.ref);
  assert.equal(await prepare(), true);
  await giveBack(short, 2, 10000);
  assert.equal((await item(c.slug)).on_hand, 1);
  assert.equal((await item(c.slug)).value_dh, 2000);
  assert.deepEqual([(await cost(short.id)).cost_dh, (await cost(short.id)).returned_cost_dh], [2000, 2000]);
  // Nothing left to prepare, and the delivery fee can still be given back, once.
  assert.equal(await prepare(), false);
  assert.equal((await S.orders.getOnlineOrder(ctx(), order.id))!.status, "Refunded");
  const fee = () => S.returns.takeBack(ctx(), { key: key(), saleId: short.id, kind: "return", reason: "fee", lines: [], refundDelivery: true, refunds: [{ method: "bank", amountDh: 2500, reference: "TT9" }] });
  await fee();
  await assert.rejects(fee());
  assert.equal((await S.sales.getSale(ctx(), short.id))!.profitDh, 0);

  // Only the first sale stays: 20.00 sold at 2.40 cost. (The order is on the day it was paid, its return on this day.)
  const f = await S.reports.figures(ctx(), day, day);
  assert.deepEqual([f.sales_dh, f.cost_dh, f.cost_missing], [2000 - 12500, 240 - 2000, 0]);

  // A warranty ends with the goods it was given for.
  const buyer = await S.customers.saveCustomer(ctx(), { mobile: "66660022", name: "Warranty Buyer" });
  const covered = await sell(b.ids[0], 1, 1000, { customer: { id: buyer.id } });
  const w = await S.warranties.createWarranty(ctx(), { key: key(), saleId: covered.id, saleLineId: covered.lines[0].id, customer: { id: buyer.id }, product: "Back early", months: 12 });
  await giveBack(covered, 1, 1000);
  assert.equal((await S.warranties.warrantyPage(ctx(), w.id))!.state, "cancelled");
  await booksOk();
});

test("goods that were never paid for: a refund comes off what they owe before any money goes back", async () => {
  const a = await newItem("On account item", 10000);
  const b = await newItem("Taken instead", 10000);
  for (const i of [a, b]) await S.stock.countItem(ctx(), { variantId: i.ids[0], qty: 50, packCostDh: 4000 });
  const c = await S.customers.saveCustomer(ctx(), { mobile: "+97455557001", name: "Trader", wholesale: true, creditOn: true, creditLimitDh: 100000 });
  const owes = async () => (await S.customers.customerPage(ctx(), c.id))!.customer.owes_dh;
  const sell = (payments: unknown[], qty = 5) => S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", customer: { id: c.id }, lines: [{ variantId: a.ids[0], qty }], payments });
  const line = async (id: number) => (await S.sales.getSale(ctx(), id))!.lines[0].id;
  const back = async (id: number, qty: number, refunds: unknown[]) =>
    S.returns.takeBack(ctx(), { key: key(), saleId: id, kind: "return", reason: "test", lines: [{ saleLineId: await line(id), qty, condition: "good" }], refunds });

  // All on account: no money may leave the drawer.
  const all = await sell([{ method: "account", amountDh: 50000 }]);
  assert.equal((await S.sales.getSale(ctx(), all.id))!.unpaidDh, 50000);
  await assert.rejects(back(all.id, 5, [{ method: "cash", amountDh: 50000 }]), code("owes_first"));
  await assert.rejects(S.returns.takeBack(ctx(), { key: key(), saleId: all.id, kind: "cancel", reason: "test", refunds: [{ method: "cash", amountDh: 50000 }] }), code("owes_first"));
  await back(all.id, 5, [{ method: "account", amountDh: 50000 }]);
  assert.equal(await owes(), 0);

  // 100 paid, 400 on account: of the 500, only 100 is money.
  const part = await sell([{ method: "cash", amountDh: 10000 }, { method: "account", amountDh: 40000 }]);
  await assert.rejects(back(part.id, 5, [{ method: "account", amountDh: 30000 }, { method: "cash", amountDh: 20000 }]), code("owes_first"));
  await back(part.id, 1, [{ method: "account", amountDh: 10000 }]);
  assert.equal(await owes(), 30000);
  await back(part.id, 4, [{ method: "account", amountDh: 30000 }, { method: "cash", amountDh: 10000 }]);
  assert.equal(await owes(), 0);

  // Paid since: the money may go back in cash.
  const later = await sell([{ method: "account", amountDh: 50000 }]);
  await S.customers.receiveAccountPayment(ctx(), { key: key(), customerId: c.id, amountDh: 50000, method: "bank" });
  await back(later.id, 5, [{ method: "cash", amountDh: 50000 }]);
  assert.equal(await owes(), 0);

  // Exchanged for something else: the debt stays with what they took instead.
  const first = await sell([{ method: "account", amountDh: 20000 }], 2);
  const swapping = {
    key: key(), saleId: first.id, kind: "exchange", reason: "test", lines: [{ saleLineId: await line(first.id), qty: 2, condition: "good" }], refunds: [],
    newSale: { channel: "wholesale", lines: [{ variantId: b.ids[0], qty: 2 }], expectedTotalDh: 20000, payments: [] },
  };
  const swap = await S.returns.takeBack(ctx(), swapping);
  const again = await S.returns.takeBack(ctx(), { ...swapping, newSale: { ...swapping.newSale, cashGivenDh: 5000 } });
  assert.deepEqual([again.id, again.sale!.id], [swap.id, swap.sale!.id], "another amount of cash in hand is not another exchange");
  assert.equal((await S.sales.getSale(ctx(), swap.sale!.id))!.unpaidDh, 20000);
  await assert.rejects(back(swap.sale!.id, 2, [{ method: "cash", amountDh: 20000 }]), code("owes_first"));
  await back(swap.sale!.id, 2, [{ method: "account", amountDh: 20000 }]);
  assert.equal(await owes(), 0);

  // A debt from another sale does not stop a refund of something they did pay for.
  await sell([{ method: "account", amountDh: 50000 }]);
  const cash = await sell([{ method: "cash", amountDh: 10000 }], 1);
  await back(cash.id, 1, [{ method: "cash", amountDh: 10000 }]);
  assert.equal(await owes(), 50000);
  await booksOk();
});

test("a second tap after a lost answer saves nothing twice, and never hides a change", async () => {
  const a = await newItem("Tapped twice", 1000);
  const id = a.ids[0];
  await S.stock.countItem(ctx(), { variantId: id, qty: 10, packCostDh: 400 });
  const left = async () => (await S.products.listItems(ctx())).find((i) => i.id === id)!.stock;

  const off = { key: key(), variantId: id, qty: 1, reason: "damaged", note: "Broken" };
  await S.stock.writeOff(ctx(), off);
  const before = await left();
  await S.stock.writeOff(ctx(), off);
  assert.equal(await left(), before, "taken off once");
  await assert.rejects(S.stock.writeOff(ctx(), { ...off, qty: 2 }), code("saved_before"));
  assert.equal(await left(), before);

  const spend = { key: key(), category: "Other", amountDh: 10000, method: "cash" };
  const one = await S.money.addExpense(ctx(), spend);
  assert.equal((await S.money.addExpense(ctx(), spend)).id, one.id);
  await assert.rejects(S.money.addExpense(ctx(), { ...spend, amountDh: 15000 }), code("saved_before"));

  // Two taps at the same moment.
  const move = { key: key(), kind: "cash_in", amountDh: 5000, note: "Change from the bank" };
  await Promise.all([S.money.moveCash(ctx(), move), S.money.moveCash(ctx(), move), S.money.moveCash(ctx(), move)]);
  assert.equal((await db.query("SELECT 1 FROM payments WHERE key = $1", [move.key])).rows.length, 1);

  const sale = { key: key(), channel: "walkin", lines: [{ variantId: id, qty: 1 }], payments: [{ method: "cash", amountDh: 1000 }], cashGivenDh: 1000 };
  const s1 = await S.sales.makeSale(ctx(), sale);
  const s2 = await S.sales.makeSale(ctx(), { ...sale, cashGivenDh: 5000 });
  assert.deepEqual([s2.id, s2.again, s2.changed], [s1.id, true, false], "only the note they handed over differs");
  const s3 = await S.sales.makeSale(ctx(), { ...sale, payments: [{ method: "card", amountDh: 1000 }] });
  assert.deepEqual([s3.id, s3.again, s3.changed], [s1.id, true, true], "paid another way: the screen says it was already saved");
  await booksOk();
});

test("a PPF job: booked online, film by the metre, partner's fee, warranty, profit", async () => {
  clock = Date.parse("2027-02-01T08:00:00Z");
  const day = shopDay(new Date(clock));
  const film = (await S.products.listItems(ctx())).find((i) => i.unit === "film" && i.pack_base === 1500)!;
  await S.stock.countItem(ctx(), { variantId: film.id, qty: 2, looseCm: 450, packCostDh: 150000 });
  assert.equal((await S.products.getItem(ctx(), film.id))!.stock, "2 rolls + 4.5 m");
  const booking = {
    ...cartOrder("PPF-AAAAA-AAAA", "x", 1, 1), kind: "ppf", ref: "PPF-AAAAA", pay: "handover", status: "booked", totalQar: 5000, shop: undefined,
    customer: { name: "Car Owner", mobile: "+97466660009", email: "" },
    ppf: { body: "sedan", bodyLabel: { en: "Sedan", ar: "x" }, coverage: "full", coverageLabel: { en: "Full body", ar: "x" }, film: "pro", filmLabel: { en: "VTEK PRO", ar: "x" }, finish: "gloss", parts: [], isEstimate: false, existingFilm: false, car: "Toyota Land Cruiser 2023", preferredDate: "", priceQar: 5000 },
  } as unknown as Parameters<typeof createOrder>[0];
  await createOrder(booking);
  await createOrder({ ...booking, id: "PPF-BBBBB-AAAA", ref: "PPF-BBBBB" });
  await S.online.syncWebsiteOrders();
  const { rows: jobs } = await db.query<{ id: number }>("SELECT j.id FROM jobs j JOIN customers c ON c.id = j.customer_id WHERE c.mobile = '+97466660009'");
  assert.equal(jobs.length, 1, "the same booking sent twice is one job");
  // The same person booking another car, or other parts, is another job.
  await createOrder({ ...booking, id: "PPF-CCCCC-AAAA", ref: "PPF-CCCCC", ppf: { ...booking.ppf!, car: "Nissan Patrol 2024" } } as typeof booking);
  await createOrder({ ...booking, id: "PPF-DDDDD-AAAA", ref: "PPF-DDDDD", ppf: { ...booking.ppf!, parts: [{ en: "Bonnet", ar: "x" }] } } as typeof booking);
  await S.online.syncWebsiteOrders();
  assert.equal((await db.query("SELECT 1 FROM jobs j JOIN customers c ON c.id = j.customer_id WHERE c.mobile = '+97466660009'")).rows.length, 3);
  const jobId = jobs[0].id;
  let job = (await S.jobs.jobPage(ctx(), jobId))!;
  assert.deepEqual([job.make, job.model, job.year, job.price_dh], ["Toyota", "Land Cruiser", 2023, 500000]);
  await S.jobs.saveJob(ctx(), { id: jobId, title: job.title, priceDh: 480000, bookedFor: day, fitterName: "Test Fitter", fitterFeeDh: 100000, car: { plate: "123456" } });
  // 10.8 m of film whose rolls cost 1,500.00 per 15 m = 1,080.00
  await S.jobs.useFilm(ctx(), { key: key(), jobId, variantId: film.id, lengthCm: 1000, rollNo: "ROLL-7" });
  await S.jobs.useFilm(ctx(), { key: key(), jobId, variantId: film.id, lengthCm: 500, rollNo: "ROLL-7" });
  job = (await S.jobs.jobPage(ctx(), jobId))!;
  await S.jobs.undoFilm(ctx(), { id: job.film[1].id });
  await S.jobs.useFilm(ctx(), { key: key(), jobId, variantId: film.id, lengthCm: 80, rollNo: "ROLL-7" });
  assert.equal((await S.products.getItem(ctx(), film.id))!.stock, "1 roll + 8.7 m");
  await S.customers.receiveAccountPayment(ctx(), { key: key(), customerId: job.customer_id, jobId, amountDh: 100000, method: "bank", advance: true });
  const finish = {
    key: "finish-job-1", jobId, payments: [{ method: "account", amountDh: 100000 }, { method: "card", amountDh: 380000 }],
    warranty: { product: "VTEK PRO", film: "VTEK PRO", rollNo: "ROLL-7", months: 60 },
  };
  const done = await S.jobs.finishJob(ctx(), finish);
  assert.equal((await S.jobs.finishJob(ctx(), finish)).saleId, done.saleId);
  await assert.rejects(S.jobs.finishJob(ctx(), { ...finish, payments: [{ method: "cash", amountDh: 480000 }] }), code("saved_before"));
  const sale = (await S.sales.getSale(ctx(), done.saleId))!;
  assert.equal(sale.lines[0].cost_dh, 108000 + 100000);
  assert.equal(sale.profitDh, 480000 - 208000);
  assert.equal((await S.suppliers.listSuppliers(ctx())).find((s) => s.name === "Test Fitter")!.owed_dh, 100000);
  const f = await S.reports.figures(ctx(), day, day);
  assert.deepEqual([f.sales_dh, f.cost_dh], [480000, 208000]);

  for (const q of ["6666 0009", "123456", "123 456", sale.no, "ROLL-7", "Car Owner"]) {
    const hit = await S.warranties.searchWarranties(ctx(), q);
    assert.ok(hit.some((w) => w.id === done.warrantyId && w.state === "valid"), q);
  }
  const w = (await S.warranties.warrantyPage(ctx(), done.warrantyId!))!;
  assert.equal(w.ends_on, addMonths(day, 60));
  const claim = await S.warranties.addClaim(ctx(), { key: key(), warrantyId: w.id, problem: "Edge lifting" });
  await S.warranties.closeClaim(ctx(), { id: claim.id, result: "repaired", note: "Fixed" });
  await assert.rejects(S.warranties.closeClaim(ctx(), { id: claim.id, result: "rejected" }));
  const later = makeCtx({ id: ownerId, role: "owner", name: "Owner" }, new Date("2032-02-02T08:00:00Z"));
  assert.equal((await S.warranties.warrantyPage(later, w.id))!.state, "ended");
  await S.warranties.cancelWarranty(ctx(), { id: w.id, reason: "Test" });
  assert.equal((await S.warranties.warrantyPage(ctx(), w.id))!.state, "cancelled");
  // Cancelled job: cut film is a loss, not a sale.
  const j2 = await S.jobs.saveJob(ctx(), { key: key(), title: "Front", priceDh: 100000, customer: { mobile: "66660010" } });
  await S.jobs.useFilm(ctx(), { key: key(), jobId: j2.id, variantId: film.id, lengthCm: 100 });
  await S.jobs.cancelJob(ctx(), { jobId: j2.id, reason: "No show", film: "wasted" });
  assert.equal((await S.reports.figures(ctx(), day, day)).lost_dh, 10000);
  await booksOk();
});

test("a booking kept from 1 January 2027, made at the launch price of that day, keeps its price and its record in the admin", async () => {
  clock = Date.parse("2027-02-28T19:00:00Z"); // 22:00 on the last day
  const film = filmName("armor"), coverage = COVERAGES.find((c) => c.key === "full-body")!;
  const booked = {
    ...cartOrder("PPF-VVVVV-AAAA", "x", 1, 1), kind: "ppf", ref: "PPF-VVVVV", pay: "handover", status: "booked", totalQar: 3199, shop: undefined,
    customer: { name: "Armor Owner", mobile: "+97466660055", email: "" },
    ppf: { body: "sedan", bodyLabel: { en: "Sedan", ar: "سيدان" }, coverage: coverage.key, coverageLabel: coverage.name, film: "armor", filmLabel: film, parts: [], isEstimate: false, existingFilm: "", car: "Toyota Camry 2026",
      preferredDate: "2027-03-10", priceQar: 3199, regularPriceQar: 3999, launchOfferPercent: 20 },
  } as unknown as Parameters<typeof createOrder>[0];
  await createOrder(booked);
  await S.online.syncWebsiteOrders();
  clock = Date.parse("2027-03-10T08:00:00Z");
  const { rows: [{ id: jobId }] } = await db.query<{ id: number }>("SELECT j.id FROM jobs j JOIN customers c ON c.id = j.customer_id WHERE c.mobile = '+97466660055'");
  const job = (await S.jobs.jobPage(ctx(), jobId))!;
  assert.deepEqual([job.price_dh, job.title, job.filmName], [319900, `Full Body · ${film.en}`, "VORQN ARMOR"]);
  assert.equal(job.filmProductId, (await db.query<{ id: number }>("SELECT id FROM products WHERE slug = 'vorqn-armor-ppf'")).rows[0].id, "recording the film used offers ARMOR first");
  assert.deepEqual((await S.orders.getOnlineOrder(ctx(), booked.id))!.launchOffer, { percent: 20, regularDh: 399900 });
  const done = await S.jobs.finishJob(ctx(), { key: key(), jobId, payments: [{ method: "cash", amountDh: 319900 }], warranty: { product: "VORQN ARMOR", film: "VORQN ARMOR", months: 96 } });
  const sale = (await S.sales.getSale(ctx(), done.saleId))!;
  assert.equal(sale.total_dh, 319900);
  assert.equal(sale.lines[0].name_ar, `PPF: ${coverage.name.ar}، ${film.ar}`, "the Arabic receipt names the film in Arabic");
  assert.equal((await S.warranties.warrantyPage(ctx(), done.warrantyId!))!.ends_on, addMonths(shopDay(new Date(clock)), 96));
  await booksOk();
});

function ppfOrder(id: string, mobile: string, createdAt: string, more: Record<string, unknown> = {}, ppf: Record<string, unknown> = {}) {
  const coverage = COVERAGES[0], film = FILMS[0];
  return {
    ...cartOrder(id, "x", 1, 1, createdAt), kind: "ppf", ref: id.slice(0, 9), pay: "handover", status: "booked", totalQar: 5000, shop: undefined, customer: { name: "Booked Before", mobile, email: "" },
    ppf: { body: "sedan", bodyLabel: { en: "Sedan", ar: "سيدان" }, coverage: coverage.key, coverageLabel: coverage.name, film: film.key, filmLabel: film.name, finish: "gloss", parts: [], isEstimate: false, existingFilm: "", car: "Lexus LX 2025", preferredDate: "", priceQar: 5000, ...ppf },
    ...more,
  } as unknown as Parameters<typeof createOrder>[0];
}
const paidOnline = (transactionNumber: string, paidAt: string) => ({ pay: "online", status: "paid", payment: { transactionNumber, sandbox: false, paidAt, source: "callback" } });

test("PPF bookings from before the admin: old ones are history, recent ones close with one tap", async () => {
  clock = Date.parse("2027-04-05T08:00:00Z"); // the admin started on 2026-12-01, see "website orders"
  await createOrder(ppfOrder("PPF-EEEEE-AAAA", "+97466670001", "2026-10-05T08:00:00Z"));
  await createOrder(ppfOrder("PPF-FFFFF-AAAA", "+97466670002", "2026-10-06T08:00:00Z", paidOnline("OLD1", "2026-10-06T08:10:00Z")));
  await createOrder(ppfOrder("PPF-GGGGG-AAAA", "+97466670003", "2026-11-20T08:00:00Z", paidOnline("OLD2", "2026-11-20T08:10:00Z")));
  await createOrder(ppfOrder("PPF-HHHHH-AAAA", "+97466670004", "2026-11-25T08:00:00Z"));
  await createOrder(ppfOrder("PPF-JJJJJ-AAAA", "+97466670005", "2026-10-10T08:00:00Z", {}, { preferredDate: "2027-05-15" }));
  await createOrder(ppfOrder("PPF-KKKKK-AAAA", "+97466670006", new Date(clock).toISOString()));
  const before = (await S.today.todayPage(ctx())).alerts.find((a) => a.key === "jobs")!.count;
  assert.deepEqual(await S.online.syncWebsiteOrders(), { saved: 0, failed: [], websiteChanged: false }, "Today brought them in");
  const job = async (order: string) => (await S.jobs.jobPage(ctx(), (await db.query<{ id: number }>("SELECT id FROM jobs WHERE online_order_id = $1", [order])).rows[0].id))!;
  const [unpaid, paidOld, recent, recentUnpaid, later, fresh] = await Promise.all(["PPF-EEEEE-AAAA", "PPF-FFFFF-AAAA", "PPF-GGGGG-AAAA", "PPF-HHHHH-AAAA", "PPF-JJJJJ-AAAA", "PPF-KKKKK-AAAA"].map(job));
  assert.deepEqual([unpaid, paidOld, recent, recentUnpaid, later, fresh].map((j) => j.status), ["cancelled", "done", "booked", "booked", "booked", "booked"]);
  assert.deepEqual([paidOld.holdsDh, recent.holdsDh], [0, 500000], "money for work long done is not money held");
  const old = (await S.sales.getSale(ctx(), paidOld.sale_id!))!;
  assert.deepEqual([old.total_dh, old.day], [500000, "2026-10-06"]);
  assert.equal((await S.reports.figures(ctx(), "2026-10-06", "2026-10-06")).sales_dh, 500000);
  assert.deepEqual([recent, recentUnpaid, later, fresh].map((j) => j.maybeDone), [true, true, true, false]);

  await S.jobs.closeOldJob(ctx(), { jobId: recent.id });
  await S.jobs.closeOldJob(ctx(), { jobId: recent.id });
  const closed = await job("PPF-GGGGG-AAAA");
  assert.deepEqual([closed.status, closed.holdsDh], ["done", 0]);
  assert.equal((await S.sales.getSale(ctx(), closed.sale_id!))!.day, "2026-11-20", "on the day it was paid");
  await S.jobs.closeOldJob(ctx(), { jobId: recentUnpaid.id });
  assert.deepEqual([(await job("PPF-HHHHH-AAAA")).status, (await job("PPF-HHHHH-AAAA")).sale_id], ["done", null]);
  await assert.rejects(S.jobs.closeOldJob(ctx(), { jobId: fresh.id }), /normal way/);
  await assert.rejects(S.jobs.closeOldJob(makeCtx({ id: ownerId, role: "staff", name: "Staff" }, new Date(clock)), { jobId: later.id }), code("not_allowed"));
  // Paid a second time for a job that is long done: one sale, and the extra money is seen.
  await createOrder(ppfOrder("PPF-PPPPP-AAAA", "+97466670002", "2026-10-06T09:00:00Z", paidOnline("OLD3", "2026-10-06T09:10:00Z")));
  await S.online.syncWebsiteOrders();
  await S.online.syncWebsiteOrders();
  assert.equal((await S.reports.figures(ctx(), "2026-10-06", "2026-10-06")).sales_dh, 500000);
  assert.equal((await S.customers.searchCustomers(ctx(), "66670002"))[0].owes_dh, -500000);
  const again = async () => (await S.orders.listOrders(ctx(), { show: "open", kind: "online" })).find((o) => o.key === "o:PPF-PPPPP-AAAA")?.status;
  assert.equal(await again(), "Paid twice");

  // Their online money was given back before the job was closed: there is nothing to make that sale from.
  await createOrder(ppfOrder("PPF-QQQQQ-AAAA", "+97466670007", "2026-11-21T08:00:00Z", paidOnline("OLD4", "2026-11-21T08:10:00Z")));
  await S.online.syncWebsiteOrders();
  const given = await job("PPF-QQQQQ-AAAA");
  await S.customers.payBackAdvance(ctx(), { key: key(), customerId: given.customer_id, amountDh: 500000, method: "bank", reason: "Changed their mind" });
  await assert.rejects(S.jobs.closeOldJob(ctx(), { jobId: given.id }), /no longer holds/);
  await S.jobs.cancelJob(ctx(), { jobId: given.id, reason: "Money given back" });

  // Finished on their account, then the same booking is paid online: the debt is settled and nothing is extra.
  const today = () => new Date(clock).toISOString();
  await createOrder(ppfOrder("PPF-RRRRR-AAAA", "+97466670008", today()));
  await S.online.syncWebsiteOrders();
  const onAccount = await job("PPF-RRRRR-AAAA");
  await S.customers.saveCustomer(ctx(), { id: onAccount.customer_id, mobile: "+97466670008", name: "Booked Before", creditOn: true, creditLimitDh: 900000 });
  const { saleId: accountSale } = await S.jobs.finishJob(ctx(), { key: key(), jobId: onAccount.id, payments: [{ method: "account", amountDh: 500000 }] });
  await createOrder(ppfOrder("PPF-SSSSS-AAAA", "+97466670008", today(), paidOnline("NEW1", today())));
  await S.online.syncWebsiteOrders();
  const jobsOf = async (id: number) => (await db.query("SELECT 1 FROM jobs WHERE customer_id = $1", [id])).rows.length;
  assert.equal(await jobsOf(onAccount.customer_id), 1);
  assert.equal((await S.customers.searchCustomers(ctx(), "66670008"))[0].owes_dh, 0);
  assert.equal((await S.orders.listOrders(ctx(), { show: "open", kind: "online" })).find((o) => o.key === "o:PPF-SSSSS-AAAA"), undefined);
  // That job was refunded, and they book and pay the same again: that is new work.
  const jobSaleLine = (await S.sales.getSale(ctx(), accountSale))!.lines[0].id;
  await S.returns.takeBack(ctx(), { key: key(), saleId: accountSale, kind: "return", reason: "Film lifted", lines: [{ saleLineId: jobSaleLine, qty: 1 }], refunds: [{ method: "bank", amountDh: 500000 }] });
  await createOrder(ppfOrder("PPF-TTTTT-AAAA", "+97466670008", today(), paidOnline("NEW2", today())));
  await S.online.syncWebsiteOrders();
  assert.equal(await jobsOf(onAccount.customer_id), 2);
  await S.jobs.cancelJob(ctx(), { jobId: (await job("PPF-TTTTT-AAAA")).id, reason: "Test" });

  // Money taken since: it is a job of today.
  await S.customers.receiveAccountPayment(ctx(), { key: key(), customerId: later.customer_id, jobId: later.id, amountDh: 10000, method: "cash", advance: true });
  await assert.rejects(S.jobs.closeOldJob(ctx(), { jobId: later.id }), /normal way/);
  assert.equal((await S.today.todayPage(ctx())).alerts.find((a) => a.key === "jobs")!.count, before - 2);

  // A fee needs someone it is owed to; the receipt has its own Arabic words.
  await assert.rejects(S.jobs.saveJob(ctx(), { id: fresh.id, title: fresh.title, priceDh: 500000, bookedFor: null, fitterName: "", fitterFeeDh: 30000 }), code("needs_fitter"));
  const { saleId } = await S.jobs.finishJob(ctx(), { key: key(), jobId: fresh.id, payments: [{ method: "cash", amountDh: 500000 }] });
  const { rows: [words] } = await db.query<{ name_ar: string }>("SELECT name_ar FROM sale_lines WHERE sale_id = $1", [saleId]);
  assert.ok(words.name_ar.includes(FILMS[0].name.ar) && /[\u0600-\u06ff]/.test(words.name_ar), words.name_ar);
  await booksOk();
});

test("money that came in twice is seen, and one basket is never sold twice", async () => {
  clock = Date.parse("2027-04-20T08:00:00Z");
  const now = () => new Date(clock).toISOString();
  const alert = async (k: string) => (await S.today.todayPage(ctx())).alerts.find((a) => a.key === k)?.count ?? 0;
  const listed = async (id: string) => (await S.orders.listOrders(ctx(), { show: "open", kind: "online" })).find((o) => o.key === `o:${id}`)?.status;
  const a = await newItem("Bought twice", 5000);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 20, packCostDh: 2000 });
  const left = async () => (await item(a.slug)).on_hand;

  // SADAD charged one order twice.
  const [review, twice] = [await alert("review"), await alert("twice")];
  const once = cartOrder("ABK-DBRE-AAAA", a.slug, 1, 50);
  await createOrder(once);
  await applyPaymentResult(paid(once.id, 75, "TW1"), "callback" as never);
  await applyPaymentResult(paid(once.id, 75, "TW2"), "webhook" as never);
  assert.equal(await alert("review"), review + 1);
  assert.equal(await listed(once.id), "Paid twice");
  await db.query("UPDATE order_notes SET note = 'Paid twice, see S-1.' WHERE order_id = $1", [once.id]);
  await S.orders.markPaymentChecked(ctx(), { id: once.id, note: "Refunded TW2 in SADAD" });
  assert.equal((await S.orders.getOnlineOrder(ctx(), once.id))!.note, "Paid twice, see S-1. Refunded TW2 in SADAD", "the mark stays");
  await db.query("UPDATE order_notes SET note = NULL WHERE order_id = $1", [once.id]);
  assert.equal(await alert("review"), review);
  assert.equal(await listed(once.id), "Paid, to prepare");

  // One PPF booking sent twice and paid both times.
  await createOrder(ppfOrder("PPF-MMMMM-AAAA", "+97466680001", now(), paidOnline("TW3", now())));
  await createOrder(ppfOrder("PPF-NNNNN-AAAA", "+97466680001", now(), paidOnline("TW4", now())));
  await S.online.syncWebsiteOrders();
  assert.equal(await alert("twice"), twice + 1);
  assert.equal(await listed("PPF-NNNNN-AAAA"), "Paid twice");
  const both = (await S.customers.searchCustomers(ctx(), "66680001"))[0];
  assert.equal(both.owes_dh, -1000000);
  await S.orders.setOrderStep(ctx(), { id: "PPF-NNNNN-AAAA", step: "closed" });
  assert.equal(await alert("twice"), twice);

  // Sent on WhatsApp, then paid online: the request is done.
  const send = (ref: string, mobile: string) => S.leads.saveCartLead({ ref, name: "Two Ways", mobile, locale: "en", fulfilment: "delivery", lines: [{ slug: a.slug, qty: 1 }] });
  const pay = async (ref: string, mobile: string, transaction: string) => {
    const o = cartOrder(`${ref}-AAAA`, a.slug, 1, 50);
    o.customer.mobile = mobile;
    await createOrder({ ...o, ...paidOnline(transaction, now()) } as typeof o);
    await S.online.syncWebsiteOrders();
    return o.id;
  };
  const lead = async (ref: string) => (await db.query<{ id: number; status: string; sale_id: number | null }>("SELECT id, status, sale_id FROM leads WHERE ref = $1", [ref])).rows[0];
  await send("ABK-WA22", "+97466680002");
  let stock = await left();
  const first = await pay("ABK-WA22", "+97466680002", "TW5");
  assert.deepEqual([(await lead("ABK-WA22")).status, (await lead("ABK-WA22")).sale_id], ["sold", (await S.orders.getOnlineOrder(ctx(), first))!.saleId]);
  assert.equal(await left(), stock - 1);

  // Sold at the counter from its message first, then paid online too: the goods leave once.
  await send("ABK-WA33", "+97466680003");
  stock = await left();
  const buyer = (await S.customers.searchCustomers(ctx(), "66680003"))[0];
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA33")).id, customer: { id: buyer.id }, lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 5000 }] });
  const second = await pay("ABK-WA33", "+97466680003", "TW6");
  assert.equal(await left(), stock - 1);
  assert.equal(await listed(second), "Paid twice");
  assert.equal((await S.customers.searchCustomers(ctx(), "66680003"))[0].owes_dh, -7500);

  // One of two came back since: it is still the same basket.
  await S.leads.saveCartLead({ ref: "ABK-WA55", name: "Two Ways", mobile: "+97466680006", locale: "en", fulfilment: "delivery", lines: [{ slug: a.slug, qty: 2 }] });
  const partly = (await S.customers.searchCustomers(ctx(), "66680006"))[0];
  const kept = await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA55")).id, customer: { id: partly.id }, lines: [{ variantId: a.ids[0], qty: 2 }], payments: [{ method: "cash", amountDh: 10000 }] });
  const keptLine = (await S.sales.getSale(ctx(), kept.id))!.lines[0].id;
  await S.returns.takeBack(ctx(), { key: key(), saleId: kept.id, kind: "return", reason: "One too many", lines: [{ saleLineId: keptLine, qty: 1, condition: "good" }], refunds: [{ method: "cash", amountDh: 5000 }] });
  stock = await left();
  const two = cartOrder("ABK-WA55-AAAA", a.slug, 2, 50);
  two.customer.mobile = "+97466680006";
  await createOrder({ ...two, ...paidOnline("TW8", now()) } as typeof two);
  await S.online.syncWebsiteOrders();
  assert.equal(await left(), stock);
  assert.equal(await listed(two.id), "Paid twice");

  // Sold from its message, then the cart was changed and paid online: that is another order, and the owner is told.
  await send("ABK-WA66", "+97466680007");
  const changed = (await S.customers.searchCustomers(ctx(), "66680007"))[0];
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA66")).id, customer: { id: changed.id }, lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 5000 }] });
  stock = await left();
  const more = cartOrder("ABK-WA66-AAAA", a.slug, 3, 50);
  more.customer.mobile = "+97466680007";
  await createOrder({ ...more, ...paidOnline("TW9", now()) } as typeof more);
  await S.online.syncWebsiteOrders();
  assert.equal(await left(), stock - 3, "kept as an order of its own");
  assert.equal(await listed(more.id), "Paid, to prepare");
  assert.match((await S.orders.getOnlineOrder(ctx(), more.id))!.note ?? "", /same cart you sold as S-/);

  // Something typed in by hand on top (fitting, a gift) does not make it another basket.
  await send("ABK-WA88", "+97466680009");
  const extra = (await S.customers.searchCustomers(ctx(), "66680009"))[0];
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA88")).id, customer: { id: extra.id }, lines: [{ variantId: a.ids[0], qty: 1 }, { name: "Fitting", qty: 1, unitDh: 1000, costDh: 0 }], payments: [{ method: "cash", amountDh: 6000 }] });
  stock = await left();
  assert.equal(await listed(await pay("ABK-WA88", "+97466680009", "TW11")), "Paid twice");
  assert.equal(await left(), stock);

  // They owe for something else: a real second payment is still seen.
  await send("ABK-WA77", "+97466680008");
  const debtor = (await S.customers.searchCustomers(ctx(), "66680008"))[0];
  await S.customers.saveCustomer(ctx(), { id: debtor.id, mobile: debtor.mobile, name: debtor.name, creditOn: true, creditLimitDh: 100000 });
  await S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", customer: { id: debtor.id }, lines: [{ name: "Other work", qty: 1, unitDh: 50000, costDh: 0 }], payments: [{ method: "account", amountDh: 50000 }] });
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA77")).id, customer: { id: debtor.id }, lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 5000 }] });
  const paidAgain = await pay("ABK-WA77", "+97466680008", "TW10");
  assert.equal(await listed(paidAgain), "Paid twice");

  // The same, but it was still on their account: the payment settles it.
  await send("ABK-WA44", "+97466680004");
  const owing = (await S.customers.searchCustomers(ctx(), "66680004"))[0];
  await S.customers.saveCustomer(ctx(), { id: owing.id, mobile: owing.mobile, name: owing.name, creditOn: true, creditLimitDh: 100000 });
  await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", leadId: (await lead("ABK-WA44")).id, customer: { id: owing.id }, lines: [{ variantId: a.ids[0], qty: 1 }], deliveryDh: 2500, payments: [{ method: "account", amountDh: 7500 }] });
  const third = await pay("ABK-WA44", "+97466680004", "TW7");
  assert.equal((await S.customers.searchCustomers(ctx(), "66680004"))[0].owes_dh, 0);
  assert.equal(await listed(third), undefined, "nothing left to do");

  // Told once that it is back, sold out again, asked again: they wait for the next message.
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 0 });
  const ask = () => S.leads.saveReservation({ slug: a.slug, name: "Asks Again", mobile: "+97466680005", qty: 1, locale: "en" });
  const { ref } = await ask();
  await S.leads.setLeadStatus(ctx(), { id: (await lead(ref)).id, status: "messaged" });
  assert.equal((await ask()).ref, ref, "still one place in the queue");
  assert.deepEqual((await S.leads.waitingList(ctx(), a.ids[0])).map((w) => [w.status, w.messaged_at]), [["new", null]]);
  await booksOk();
});

test("costs typed later for things not in the list, and an item found while a paid order waits for it", async () => {
  clock = Date.parse("2027-05-03T08:00:00Z");
  const staff = makeCtx({ id: ownerId, role: "staff", name: "Staff" }, new Date(clock));
  const custom = async (more = {}) => {
    const { id } = await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ name: "Polish", qty: 2, unitDh: 10000, ...more }], payments: [{ method: "cash", amountDh: 20000 }] });
    return (await S.sales.getSale(ctx(), id))!;
  };
  assert.equal((await custom({ costDh: 0 })).lines[0].cost_dh, 0, "it cost nothing is an answer");
  const open = await custom();
  assert.deepEqual([open.lines[0].cost_dh, open.profitDh], [null, null]);
  await S.returns.takeBack(ctx(), { key: key(), saleId: open.id, kind: "return", reason: "One was not needed", lines: [{ saleLineId: open.lines[0].id, qty: 1, state: "resell" }], refunds: [{ method: "cash", amountDh: 10000 }] });
  const lineId = open.lines[0].id;
  const today = shopDay(new Date(clock));
  assert.deepEqual(await S.reports.typedWithoutCost(ctx(), today, today), { n: 1, sale_id: open.id }, "Money points at the sale");
  await assert.rejects(S.sales.setSaleLineCost(staff, { lineId, costDh: 3000 }), code("not_allowed"));
  await S.sales.setSaleLineCost(ctx(), { lineId, costDh: 3000 });
  await assert.rejects(S.sales.setSaleLineCost(ctx(), { lineId, costDh: 9000 }), code("has_cost"));
  assert.equal((await S.reports.typedWithoutCost(ctx(), today, today)).n, 0);
  assert.equal((await S.sales.getSale(ctx(), open.id))!.lines[0].cost_dh, 3000);
  await booksOk();

  // The last one went to a paid order. One more in the hand is that order's, not the next customer's.
  const a = await newItem("Waited for", 5000);
  const left = async () => (await item(a.slug)).on_hand;
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 0, packCostDh: 2000 });
  const order = cartOrder("ABK-KEEP-AAAA", a.slug, 1, 50);
  await createOrder({ ...order, ...paidOnline("KEEP1", new Date(clock).toISOString()) } as typeof order);
  await S.online.syncWebsiteOrders();
  const waiting = (await S.orders.getOnlineOrder(ctx(), order.id))!;
  const sell = { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 5000 }], foundItems: [a.ids[0]] };
  const moves = async () => (await S.stock.itemHistory(ctx(), a.ids[0])).length;
  const had = await moves();
  await assert.rejects(S.sales.makeSale(ctx(), sell), (e: unknown) => code("kept_for_order")(e) && (e as Error).message.includes((waiting as { saleNo?: string }).saleNo ?? "S-"));
  assert.equal(await moves(), had, "nothing was saved");
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 2 });
  assert.equal(await left(), 1, "one went to the order");
  await S.sales.makeSale(ctx(), sell);
  assert.equal(await left(), 0);
  await booksOk();
});

test("warranties, cars, marketing answers and the late count find the right person and day", async () => {
  clock = Date.parse("2027-05-10T08:00:00Z");
  // A warranty written later for a job knows its car, film and job.
  const { id: jobId } = await S.jobs.saveJob(ctx(), { key: key(), title: "Bonnet", priceDh: 90000, customer: { mobile: "66690001", name: "Late Warranty" }, car: { plate: "778899", make: "Kia", model: "K8", year: 2025 } });
  const job = async () => (await S.jobs.jobPage(ctx(), jobId))!;
  const { saleId } = await S.jobs.finishJob(ctx(), { key: key(), jobId, payments: [{ method: "cash", amountDh: 90000 }] });
  const jobLine = (await S.sales.getSale(ctx(), saleId))!.lines[0].id;
  const w = await S.warranties.createWarranty(ctx(), { key: key(), saleLineId: jobLine, product: "PPF", months: 60 });
  assert.ok((await job()).warranties.some((x: { id: number }) => x.id === w.id));
  const found = (await S.warranties.searchWarranties(ctx(), (await job()).no)).find((x) => x.id === w.id);
  assert.ok(found, "found by the job number");
  assert.ok((await S.warranties.searchWarranties(ctx(), "778899")).some((x) => x.id === w.id), "and by the plate");
  const noCar = await S.warranties.createWarranty(ctx(), { key: key(), saleLineId: jobLine, product: "PPF", months: 60, car: null });
  assert.ok(!(await S.warranties.searchWarranties(ctx(), "778899")).some((x) => x.id === noCar.id), "\"No car\" is kept");

  // Sold without a customer, then a warranty names them: it is their purchase, and stops being so if it is cancelled.
  const a = await newItem("Named later", 20000);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 5, packCostDh: 8000 });
  const sale = await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "card", amountDh: 20000 }] });
  const line = (await S.sales.getSale(ctx(), sale.id))!.lines[0].id;
  const named = await S.warranties.createWarranty(ctx(), { key: key(), saleLineId: line, customer: { mobile: "66690002", name: "Named Later" }, product: "Coating", months: 12 });
  const them = (await S.customers.searchCustomers(ctx(), "66690002"))[0];
  assert.ok(them.last_day);
  const page = async () => (await S.customers.customerPage(ctx(), them.id))!;
  assert.deepEqual((await page()).timeline.filter((x) => x.what === "sale").map((x) => x.no), [sale.no]);
  assert.equal(them.owes_dh, 0);
  assert.ok((await S.sales.listSales(ctx(), { q: "66690002" })).some((x) => x.id === sale.id));
  // The answer that counts is the latest by its date, not by when it was typed in.
  const list = async () => (await S.campaigns.campaignList(ctx(), { variantIds: a.ids })).people.find((p) => p.id === them.id);
  await S.customers.saveMarketingAnswer(ctx(), { customerId: them.id, allowed: true, day: "2027-05-08", source: "In the shop" });
  assert.equal((await list())?.spent_dh, 20000);
  await S.customers.saveMarketingAnswer(ctx(), { customerId: them.id, allowed: false, day: "2027-05-09", source: "Phone" });
  await S.customers.saveMarketingAnswer(ctx(), { customerId: them.id, allowed: true, day: "2027-05-01", source: "In the shop" });
  assert.equal(await list(), undefined);
  assert.equal((await page()).marketing.latest?.allowed, false);
  await S.customers.saveMarketingAnswer(ctx(), { customerId: them.id, allowed: true, day: "2027-05-10", source: "In the shop" });
  assert.ok(await list());
  await S.warranties.cancelWarranty(ctx(), { id: named.id, reason: "Wrong person" });
  assert.equal(await list(), undefined);
  assert.equal((await page()).timeline.filter((x) => x.what === "sale").length, 0);

  // Two cars of the same model, one without a plate yet.
  await S.customers.saveCar(ctx(), { customerId: them.id, plate: "12345", make: "Toyota", model: "Camry", year: 2022 });
  await S.customers.saveCar(ctx(), { customerId: them.id, make: "Toyota", model: "Camry", year: 2022 });
  assert.deepEqual((await page()).cars.map((c) => c.plate).sort(), ["12345", null].sort());

  // Counted after midnight, with no cash moved since: it is last evening's count.
  await S.sales.makeSale(ctx(), { key: key(), channel: "walkin", lines: [{ variantId: a.ids[0], qty: 1 }], payments: [{ method: "cash", amountDh: 20000 }] });
  const nights = async (time: string) => {
    clock = Date.parse(time);
    const view = await S.money.dayCloseView(ctx());
    const { differenceDh } = await S.money.closeDay(ctx(), { key: key(), countedDh: view.expectedDh, expectedDh: view.expectedDh });
    assert.equal(differenceDh, 0);
    const after = await S.money.dayCloseView(ctx());
    assert.equal(after.counts[0].day, view.day);
    return [view.today, view.day];
  };
  assert.deepEqual(await nights("2027-05-10T21:30:00Z"), ["2027-05-11", "2027-05-10"]);
  assert.deepEqual(await nights("2027-05-10T21:40:00Z"), ["2027-05-11", "2027-05-11"], "a second one is the new day's");
  assert.deepEqual(await nights("2027-05-12T02:30:00Z"), ["2027-05-12", "2027-05-12"], "from 05:00 it is today");
  clock = Date.parse("2027-05-12T21:30:00Z");
  await S.money.moveCash(ctx(), { key: key(), kind: "cash_in", amountDh: 100, note: "Change" });
  assert.deepEqual(await nights("2027-05-12T21:35:00Z"), ["2027-05-13", "2027-05-13"], "cash already moved today");
  await booksOk();
});

test("film on the shelf before its first delivery, and items that are no longer sold", async () => {
  clock = Date.parse("2027-05-20T08:00:00Z");
  const film = (await S.products.listItems(ctx())).filter((i) => i.unit === "film" && i.pack_base === 1500 && !i.counted);
  assert.ok(film.length >= 2, "two rolls that were never counted");
  const get = async (id: number) => (await S.products.getItem(ctx(), id))!;
  const receive = (id: number, more = {}) => S.stock.receiveDelivery(ctx(), { key: key(), lines: [{ variantId: id, qty: 1, costDh: 150000, ...more }], supplierName: "Film Supplier", paidDh: 150000, method: "bank" });
  await receive(film[0].id, { shelfBefore: 2, shelfLooseCm: 450 });
  assert.equal((await get(film[0].id)).stock, "3 rolls + 4.5 m");
  await receive(film[0].id, { shelfLooseCm: 450 });
  assert.equal((await get(film[0].id)).stock, "4 rolls + 4.5 m", "counted already: only the delivery");
  await receive(film[1].id, { shelfLooseCm: 300 });
  assert.equal((await get(film[1].id)).stock, "1 roll + 3 m");

  const a = await newItem("Stopped", 4000);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 0, packCostDh: 1000 });
  assert.equal(await S.products.getRemovedItem(ctx(), a.ids[0]), null, "still sold");
  await db.query("UPDATE products SET archived = true WHERE id = $1", [a.productId]);
  assert.equal(await S.products.getItem(ctx(), a.ids[0]), null);
  assert.equal((await S.products.getRemovedItem(ctx(), a.ids[0]))?.id, a.ids[0]);
  assert.ok((await S.stock.itemHistory(ctx(), a.ids[0])).length > 0);
  await booksOk();
});

test("searching finds people and items however they are typed", async () => {
  const { matches } = await import("@/components/admin/format");
  for (const [typed, name] of [["microfiber", "Premium Microfibre Towel"], ["tire shine", "Briller Quick Tyre Shine"], ["20l", "PPF Gel (20 L)"], ["20 L", "PPF Gel (20L)"], ["grunes", "GrünesAuto Pad"], ["GRÜNES pad", "GrünesAuto Pad"], ["شامبو", "شامبو السيارة"], ["tyr", "Briller Quick Tyre Shine"], ["tyre", "Quick Tire Shine"], ["colou", "Colour Film"], ["microfibr", "Microfibre Towel"]])
    assert.ok(matches(typed, name), `${typed} finds ${name}`);
  for (const [typed, name] of [["glas clener", "Briller Glass Cleaner"], ["5l", "PPF Gel (20 L)"], ["towel wax", "Premium Microfibre Towel"]]) assert.ok(!matches(typed, name), `${typed} does not find ${name}`);

  const { id } = await S.customers.saveCustomer(ctx(), { mobile: "66690077", name: "أحمد نورة", company: "شركة الأمانة", language: "ar" });
  await S.customers.saveCar(ctx(), { customerId: id, plate: "53 52-80", make: "Toyota" });
  for (const q of ["احمد", "أحمد", "نوره", "نورة", "الامانه", "535280", "535 280", "53-5280", "٥٣٥٢٨٠", "66690077", "6669 0077", "٦٦٦٩٠٠٧٧"])
    assert.ok((await S.customers.searchCustomers(ctx(), q)).some((c) => c.id === id), `"${q}" finds them`);
  for (const q of ["%", "_", "\\", "---"]) assert.ok(!(await S.customers.searchCustomers(ctx(), q)).some((c) => c.id === id), `"${q}" is not everybody`);
});

test("orders: what needs the owner is first, people only waiting are last", async () => {
  const row = (ref: string, over: object) => ({ key: ref, ref, kind: "online", href: "", name: "", mobile: "", title: "", amountDh: null, at: "2026-12-01T00:00:00.000Z", status: "To prepare", tone: "new", open: true, ...over }) as Parameters<typeof S.orders.sortOrders>[0][number];
  const refs = (rows: ReturnType<typeof S.orders.sortOrders>) => rows.map((r) => r.ref).join(" ");
  const rows = [
    row("waits", { kind: "reserve", status: "Waiting", at: "2026-12-09T00:00:00.000Z" }), row("older", { at: "2026-12-02T00:00:00.000Z" }), row("newer", { at: "2026-12-05T00:00:00.000Z" }),
    row("urgent", { tone: "warn", at: "2026-12-01T00:00:00.000Z" }), row("back", { kind: "reserve", status: "In stock again", at: "2026-12-03T00:00:00.000Z" }),
  ];
  assert.equal(refs(S.orders.sortOrders(rows, "open", "all")), "urgent newer back older waits");
  assert.equal(refs(S.orders.sortOrders(rows, "all", "all")), "waits newer back older urgent");
  const jobs = [row("none", { kind: "ppf", at: "2026-12-09T00:00:00.000Z" }), row("later", { kind: "ppf", day: "2026-12-20" }), row("soon", { kind: "ppf", day: "2026-12-12" })];
  assert.equal(refs(S.orders.sortOrders(jobs, "open", "ppf")), "soon later none");
});

test("agreeing the day on the phone changes the day and nothing else", async () => {
  const booked = await S.jobs.saveJob(ctx(), { key: key(), customer: { mobile: "66690088", name: "Agree Day" }, car: { plate: "889911", make: "Nissan" }, title: "Full front", film: "pro", coverage: "full-front", body: "suv", priceDh: 350000, note: "Black car" });
  const before = await S.jobs.jobPage(ctx(), booked.id);
  await S.jobs.setJobDay(ctx(), { id: booked.id, day: "2027-02-03" });
  await assert.rejects(S.jobs.setJobDay(ctx(), { id: booked.id, day: "" }));
  const after = await S.jobs.jobPage(ctx(), booked.id);
  assert.equal(after!.booked_for, "2027-02-03");
  const rest = (x: NonNullable<typeof after>) => JSON.parse(JSON.stringify({ ...x, booked_for: null, updated_at: null }));
  assert.deepEqual(rest(after!), rest(before!));
});

test("messages in Arabic have Arabic money, days and names", async () => {
  const M = await import("@/components/admin/orders/messages");
  const item = M.waitingItem({ language: "ar", item: "Glass Cleaner", item_ar: "منظف زجاج", size: "500 ml", size_ar: "500 مل" });
  const waiting = M.itemWaitingMessage({ language: "ar", name: "نورة", item, qty: 2, priceDh: 4500, available: true });
  const cart = M.cartMessage({ language: "ar", name: "نورة", ref: "W-1", lines: ["2 × منظف زجاج"], totalDh: 83300 });
  const job = M.jobMessage({ language: "ar", name: "نورة", title: "Full front", titleAr: "الواجهة كاملة", status: "booked", day: "2027-02-03" });
  for (const text of [waiting, cart, job]) assert.doesNotMatch(text, /QAR|Glass|Full front|Feb/, text);
  assert.match(waiting, /منظف زجاج/);
  assert.match(job, /الواجهة كاملة/);
  assert.match(M.cartMessage({ language: "en", name: "", ref: "W-1", lines: ["2 × Glass Cleaner"], totalDh: 83300 }), /QAR/);
});

test("marketing lists hold only people who said yes", async () => {
  clock = Date.parse("2028-03-01T08:00:00Z");
  const buyer = (await S.customers.searchCustomers(ctx(), "55550001"))[0];
  const filter = { category: CARE, olderThanMonths: 12 };
  let list = await S.campaigns.campaignList(ctx(), filter);
  assert.equal(list.people.length, 0);
  assert.ok(list.withoutPermission > 0);
  await S.customers.saveMarketingAnswer(ctx(), { customerId: buyer.id, allowed: true, source: "Asked in the shop" });
  list = await S.campaigns.campaignList(ctx(), filter);
  assert.deepEqual(list.people.map((p) => p.mobile), ["+97455550001"]);
  await S.customers.saveMarketingAnswer(ctx(), { customerId: buyer.id, allowed: false, source: "WhatsApp" });
  assert.equal((await S.campaigns.campaignList(ctx(), filter)).people.length, 0, "the latest answer counts");
});

test("saved records cannot be changed, even by a mistake in the code", async () => {
  for (const sql of [
    "UPDATE sales SET total_dh = 1", "DELETE FROM sales", "UPDATE sale_lines SET net_dh = 0", "UPDATE stock_moves SET qty = 0", "DELETE FROM stock_moves", "UPDATE payments SET amount_dh = 1", "DELETE FROM payments",
    "UPDATE sale_lines SET cost_dh = cost_dh + 1 WHERE cost_dh IS NOT NULL", "UPDATE variants SET on_hand = on_hand + 1", "UPDATE variants SET stock_value_dh = stock_value_dh + 1 WHERE on_hand > 0", "DELETE FROM returns",
  ]) await assert.rejects(tx((c) => c.query(sql)), sql);
});

test("tax: added on top, split over the lines, given back with a return", async () => {
  await S.settings.saveSettings(ctx(), { taxRateBp: 500 });
  const a = await newItem("Taxed", 333);
  await S.stock.countItem(ctx(), { variantId: a.ids[0], qty: 5, packCostDh: 100 });
  const s = await S.sales.makeSale(ctx(), { key: key(), channel: "whatsapp", deliveryDh: 2500, lines: [{ variantId: a.ids[0], qty: 3 }], payments: [{ method: "card", amountDh: 999 + 50 + 2500 + 125 }] });
  const v = (await S.sales.getSale(ctx(), s.id))!;
  assert.equal(v.tax_dh, 175);
  const done = await S.returns.takeBack(ctx(), { key: key(), kind: "cancel", saleId: s.id, reason: "Mistake", refunds: [{ method: "card", amountDh: v.total_dh }] });
  assert.equal(done.totalDh, v.total_dh);
  await S.settings.saveSettings(ctx(), { taxRateBp: 0 });
});

test("products: prices, sizes and photos reach the website; the address never changes", async () => {
  const p = await newItem("Sized Wax", null, [{ sizeEn: "500 ml", priceDh: 2000 }, { sizeEn: "1 L", priceDh: 3500 }]);
  let live = (await website(p.slug))!;
  assert.equal(live.price!.en, "From QAR 20");
  assert.equal(live.variants!.length, 2);
  await S.stock.countItem(ctx(), { variantId: p.ids[0], qty: 0 });
  live = (await website(p.slug))!;
  assert.equal(live.stock, undefined, "one size out, the other not counted: the product is not out");
  assert.equal(live.variants![0].stock, "out");
  assert.deepEqual(Object.keys(live.variants![0]).filter((k) => !["id", "slug", "size", "priceQar", "price", "stock"].includes(k)), [], "no numbers or costs leave the admin");
  const c = ctx();
  await S.products.setPrice(c, { variantId: p.ids[1], priceDh: 250 });
  assert.ok(c.websiteChanged);
  live = (await website(p.slug))!;
  assert.equal(live.price!.en, "From QAR 2.5");
  await S.products.saveProduct(ctx(), { id: p.productId, nameEn: "Renamed Wax", brand: "ABK", category: CARE, images: ["/products/test.webp"], onWebsite: false, sizes: [{ id: p.ids[0], sizeEn: "500 ml", priceDh: 2000 }, { id: p.ids[1], sizeEn: "1 L", priceDh: 250 }] });
  assert.equal(await website(p.slug), undefined);
  assert.equal((await S.products.getProduct(ctx(), p.productId))!.slug, p.slug);
  await assert.rejects(S.products.saveProduct(ctx(), { nameEn: "Bad", brand: "ABK", category: CARE, images: ["https://example.com/a.jpg"], onWebsite: true, sizes: [{ priceDh: 1 }] }));
  await S.products.saveBarcode(ctx(), { variantId: p.ids[0], barcode: "6291041500213" });
  await assert.rejects(S.products.saveBarcode(ctx(), { variantId: p.ids[1], barcode: "6291041500213" }), code("exists"));
});

test("sizes are all priced or none, and a product is never added twice", async () => {
  await assert.rejects(newItem("Mixed", null, [{ sizeEn: "S", priceDh: 100 }, { sizeEn: "L", priceDh: null }]), code("mixed_prices"));
  const two = await newItem("Two sizes", null, [{ sizeEn: "S", priceDh: 100 }, { sizeEn: "L", priceDh: 200 }]);
  await assert.rejects(S.products.setPrice(ctx(), { variantId: two.ids[0], priceDh: null }), code("mixed_prices"));
  await assert.rejects(S.products.setPrice(ctx(), { variantId: two.ids[0], priceDh: 0 }));
  await assert.rejects(newItem("two sizes", 100), code("exists"));
  // Several sizes with no price: out only when every size is.
  const none = await newItem("On request", null, [{ sizeEn: "S", priceDh: null }, { sizeEn: "L", priceDh: null }]);
  await S.stock.countItem(ctx(), { variantId: none.ids[0], qty: 0 });
  assert.equal((await website(none.slug))!.stock, undefined);
  await S.stock.countItem(ctx(), { variantId: none.ids[1], qty: 1 });
  assert.equal((await website(none.slug))!.stock, "in");
  await S.stock.countItem(ctx(), { variantId: none.ids[1], qty: 0 });
  assert.equal((await website(none.slug))!.stock, "out");
});

test("quotes, WhatsApp cart orders and Excel files", async () => {
  clock = Date.parse("2027-01-04T15:00:00Z");
  const a = await newItem("Quoted", 12000);
  const q = await S.sales.saveQuote(ctx(), { key: key(), channel: "wholesale", customer: { mobile: "55550008", name: "Quote Buyer" }, lines: [{ variantId: a.ids[0], qty: 2, unitDh: 10000 }] });
  const quote = (await S.sales.getQuote(ctx(), q.id))!;
  assert.equal(quote.total_dh, 20000);
  await S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", quoteId: q.id, customer: { id: quote.customer_id }, lines: quote.content.lines, payments: [{ method: "bank", amountDh: 20000 }] });
  await assert.rejects(S.sales.makeSale(ctx(), { key: key(), channel: "wholesale", quoteId: q.id, lines: quote.content.lines, payments: [{ method: "bank", amountDh: 20000 }] }), code("already_sold"));

  const cart = { ref: "ABK-2345", name: "Cart Person", mobile: "+971501234567", locale: "en", fulfilment: "delivery", area: "test", lines: [{ slug: a.slug, qty: 1 }] };
  const lead = await S.leads.saveCartLead(cart);
  assert.equal(lead.ref, "ABK-2345");
  await S.leads.saveCartLead({ ...cart, lines: [{ slug: a.slug, qty: 2 }] });
  const rows = (await S.orders.listOrders(ctx(), { show: "open", kind: "whatsapp" })).filter((r) => r.ref === "ABK-2345");
  assert.equal(rows.length, 1);
  assert.match(rows[0].title, /^2 × /);
  // A sold-out line stays visible but is not in the order's total.
  const gone = await newItem("Sold out", 9900);
  await S.stock.countItem(ctx(), { variantId: gone.ids[0], qty: 0 });
  const mixed = await S.leads.saveCartLead({ ...cart, ref: "ABK-2346", mobile: "+97455550031", lines: [{ slug: a.slug, qty: 1 }, { slug: gone.slug, qty: 1 }] });
  const saved = (await db.query<{ detail: { lines: { out?: true }[]; totalDh?: number | null } }>("SELECT detail FROM leads WHERE ref = $1", [mixed.ref])).rows[0].detail;
  assert.deepEqual(saved.lines.map((l) => l.out ?? false), [false, true]);
  assert.ok(!JSON.stringify(saved).includes("219"), "the sold-out item is not in the total");
  const file = await S.exports.exportFile(ctx(), "money", new URLSearchParams({ from: "2026-12-01", to: "2027-02-28" }));
  assert.equal(file.bytes.subarray(0, 2).toString(), "PK");
  for (const name of ["stock", "customers", "campaign"]) assert.ok((await S.exports.exportFile(ctx(), name, new URLSearchParams())).bytes.length > 500);
});

test("after a start every page is asked for until this server has made it again", async () => {
  const { createServer } = await import("node:http");
  const { remakePages } = await import("../src/lib/catalogue/refresh.ts");
  // What Next.js answers, visit by visit. "young": a copy less than a minute old still counts as fresh, though this server didn't make it.
  const answers: Record<string, string[]> = { "/old": ["STALE", "STALE", "HIT"], "/young": ["HIT", "HIT", "STALE", "HIT"], "/new": ["MISS"], "/hiccup": ["500", "STALE", "HIT"], "/broken": ["500", "500"] };
  const visits: Record<string, number> = {};
  const server = createServer((req, res) => {
    const answer = answers[req.url!]?.[visits[req.url!] ?? 0] ?? "asked too often";
    visits[req.url!] = (visits[req.url!] ?? 0) + 1;
    res.writeHead(answer === "500" ? 500 : 200, answer === "500" ? {} : { "x-nextjs-cache": answer }).end("page");
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = process.env.PORT;
  process.env.PORT = String((server.address() as { port: number }).port);
  try {
    assert.deepEqual(await remakePages(Object.keys(answers), 30_000), { failed: ["/broken"], left: [] });
    for (const [page, all] of Object.entries(answers)) assert.equal(visits[page], all.length, page);
    // A page that never turns new doesn't hold up the start for ever.
    answers["/stuck"] = Array(20).fill("STALE");
    assert.deepEqual(await remakePages(["/stuck"], 1_500), { failed: [], left: ["/stuck"] });
  } finally {
    if (port === undefined) delete process.env.PORT;
    else process.env.PORT = port;
    server.close();
  }
});

test("a backup restores into an empty database, row for row", async () => {
  const { makeBackup } = await import("../src/lib/admin/backup.ts");
  const { restoreBackup } = await import("../src/lib/admin/restore.ts");
  const file = await makeBackup(ctx());
  const { default: pg } = await import("pg");
  const c = new pg.Client({ connectionString: url });
  await c.connect();
  try {
    await c.query("DROP SCHEMA IF EXISTS abk_admin_restored CASCADE; DROP TABLE IF EXISTS public.abk_orders_restored");
    await c.query("BEGIN");
    const { counts } = await restoreBackup(c, file, "abk_admin_restored", "public.abk_orders_restored");
    await c.query("COMMIT");
    assert.ok(counts.sales > 5 && counts.stock_moves > 20 && counts.website_orders >= 4);
    const sum = async (table: string) => (await c.query(`SELECT count(*)::int AS n, md5(coalesce(string_agg(x::text, '|' ORDER BY x::text), '')) AS h FROM (SELECT row_to_json(t) AS x FROM ${table} t) y`)).rows[0];
    for (const t of Object.keys(counts)) {
      // The backup writes its own line in the activity log after the copy was taken.
      const from = t === "website_orders" ? "public.abk_orders_dev" : t === "activity" ? "(SELECT * FROM abk_admin_dev.activity WHERE action <> 'Backup downloaded')" : `abk_admin_dev.${t}`;
      const to = t === "website_orders" ? "public.abk_orders_restored" : `abk_admin_restored.${t}`;
      assert.deepEqual(await sum(to), await sum(from), t);
    }
    // The restored copy works: new records get new numbers, and saved ones still cannot be changed.
    await c.query("SET search_path = abk_admin_restored");
    await c.query("INSERT INTO suppliers (name, created_by) SELECT 'After restore', id FROM accounts WHERE role = 'owner'");
    await assert.rejects(c.query("UPDATE sales SET total_dh = 1"));
    await assert.rejects(restoreBackup(c, file, "abk_admin_restored", "public.abk_orders_restored"), /already exists/);
    await assert.rejects(restoreBackup(c, file.subarray(0, file.length - 200), "abk_admin_other", "public.abk_orders_other"));
  } finally {
    await c.end();
  }
});
