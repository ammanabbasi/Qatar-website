/**
 * Books PPF fittings on the real page in a real browser, with every request to
 * the booking API answered here: no booking is saved and no payment is started.
 * Only the group "server" books for real, on that local server itself.
 *
 *   npm run build && npx next start -p 3418        (SADAD_MERCHANT_ID and PAYMENTS_PUBLIC=1 set for the build)
 *   node scripts/test-ppf-booking.mjs <path to playwright-core> http://localhost:3418 [group]
 *   HALF=1 or HALF=2 runs half the cars of the group "every", so two can run side by side.
 *   WORKERS=1 opens one page at a time in "every" and "sizes" (four and three without it).
 *
 * The groups, in the order they run:
 *   payment   the button that switches how to pay; switched off, that nothing offers to pay online
 *   booking   a full booking in both languages and both sizes, its WhatsApp message and what is counted
 *   choices   panels, unlisted cars, a film that is out of stock, cars typed late, missing answers
 *   entries   every way in (links, the price table, the film cards) and the browser's Back button
 *   keyboard  a phone with its keyboard up
 *   trouble   saving goes wrong: a changed price, refused answers, a film that ran out, no server, no connection
 *   access    keyboard use, reduced motion, no WebGL
 *   cars      the car on the stage
 *   every     every drawn car: each coverage and each film that can be booked, at the price list's price
 *   prices    the page itself: today's prices with nothing called an offer, and the films that are out of stock
 *   server    the local server's own answers: it prices each job itself and refuses a film that is out of stock
 *   look      gold panels, and the film's own look
 *   sizes     nothing cut off, too small to tap or too small to read
 *
 * The films come from src/data/ppfInstall.ts. While a brand is in OUT_OF_STOCK_BRANDS there (VTEK,
 * since 2027-01-01) its films must not be offered, a link to one opens the recommended film and the
 * server refuses it; with the list empty again they are booked and priced like the rest.
 *
 * While online payment is switched off (src/lib/payments/switch.ts) it checks that
 * nothing offers it, on that same build; switched on, that paying online works.
 *
 * Refuses to run against the live site.
 */
import { createRequire } from "node:module";

const [, , playwright, base, only] = process.argv;
if (!/^http:\/\/localhost:\d+$/.test(base ?? "")) throw new Error("Give a localhost address; never test bookings on the live site.");
const { chromium } = createRequire(import.meta.url)(playwright);
const { ONLINE_PAYMENTS_ON } = await import("../src/lib/payments/switch.ts");
// A server without a database prices from the list in the code.
const { BOOKABLE_FILMS, DEFAULT_FILM, FILMS, PART_KEYS, isBrandOut, ppfOnlinePriceQar, quotePpf } = await import("../src/data/ppfInstall.ts");
const { PPF_PRICE_SEED } = await import("../src/data/ppfPriceSeed.ts");
const quoteOf = (body, coverage, film = DEFAULT_FILM, parts = []) => quotePpf({ rows: PPF_PRICE_SEED }, { body, coverage, film, parts });
const cost = (...job) => quoteOf(...job).priceQar;
/** The films a customer can book today, and the ones that are out of stock in Qatar. */
const BOOKABLE = BOOKABLE_FILMS.map((f) => f.key), OUT_FILMS = FILMS.map((f) => f.key).filter((key) => !BOOKABLE.includes(key));
const VTEK_OUT = isBrandOut("VTEK");
if (!BOOKABLE.includes(DEFAULT_FILM)) throw new Error("The recommended film has to be one that can be booked.");
/** A link that names a film opens it; one that is out of stock opens the recommended film. */
const opens = (film) => (BOOKABLE.includes(film) ? film : DEFAULT_FILM);
/** Today's installed prices (owner, 2027-01-01): VORQN's normal prices. */
const TODAY = [["armor", "sedan", "front-end", 800], ["armor", "sedan", "full-front", 1440], ["armor", "sedan", "full-body", 3600], ["armor-x", "sedan", "full-body", 4320], ["armor-x", "suv", "full-body", 5120], ["armor-x", "large-suv", "full-body", 5920]];
/** Words of an offer: none may show anywhere. "You save" / "توفّر" is the 5% for paying online, so those two are left out. */
const OFFER_WORDS = /launch (price|offer)|الإطلاق|February 2027|فبراير|20% off|خصم ٢٠٪|(?<!you )save QAR|(?<![\u0600-\u06FF])وفّر|Regular price|السعر المعتاد/i;
/** What the page says of one film, and of VTEK's films, while they are out of stock. */
const OUT = { en: { film: "Temporarily out of stock in Qatar", films: "VTEK films are temporarily out of stock in Qatar." }, ar: { film: "غير متوفر مؤقتاً في قطر", films: "أفلام VTEK غير متوفرة مؤقتاً في قطر." } };
const workers = (most) => Array.from({ length: Math.min(most, Number(process.env.WORKERS) || most) });
const GPU = ["--use-angle=d3d11", "--enable-gpu", "--ignore-gpu-blocklist"];
const PAGE = "/b2c/ppf-installation";

let failed = 0, passed = 0;
const check = (good, what, detail = "") => {
  if (good) passed++; else { failed++; console.log("FAIL", what, "|", detail); }
};

const T = {
  en: { book: "Book", back: "Back", close: "Close", panel: "Front bumper", again: "Start a new quote" },
  ar: { book: "احجز", back: "رجوع", close: "إغلاق", panel: "الصدام الأمامي" },
};
const digits = (s) => Number(s.replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, ""));

async function visit(browser, { l = "en", phone = true, at = "", api, ready = true, ...options } = {}) {
  const context = await browser.newContext({
    viewport: phone ? { width: 390, height: 844 } : { width: 1440, height: 900 }, isMobile: phone, hasTouch: phone, ...options,
  });
  const p = await context.newPage();
  p.errors = []; p.bookings = []; p.paid = []; p.three = []; p.l = l;
  p.on("pageerror", (e) => p.errors.push(String(e)));
  p.on("console", (m) => { if (m.type() === "error" && !/ERR_FAILED|status of (409|422|503)|WebGL/.test(m.text())) p.errors.push(m.text()); });
  p.on("request", (r) => { if (/\/ppf\/3d\//.test(r.url())) p.three.push(r.url()); });
  await p.addInitScript(() => {
    window.events = [];
    window.gtag = (...a) => { window.events.push(a.filter((x) => typeof x !== "function")); a.at(-1)?.event_callback?.(); };
  });
  await p.route((u) => u.origin !== base, (r) => {
    if (r.request().url().startsWith("https://sadadqa.com/")) {
      p.paid.push(r.request().postData());
      return r.fulfill({ contentType: "text/html", body: "<h1>SADAD stand-in</h1>" });
    }
    return r.abort();
  });
  await p.route("**/api/**", async (r) => {
    const body = r.request().postDataJSON();
    p.bookings.push(body);
    const answer = api?.(body, p.bookings.length) ?? { json: { ok: true, ref: "PPF-TEST01", priceQar: 1, payment: "handover" } };
    return answer === "drop" ? r.abort() : r.fulfill(answer);
  });
  await p.goto(`${base}/${l}${PAGE}${at}`, { waitUntil: "load" });
  p.w = p.locator("dialog.ppf-sheet[open]");
  p.bar = async () => (await p.w.locator('[class*="_bar"] strong').innerText()).trim();
  p.go = () => p.w.locator('[class*="_bar"] button').click();
  // A forced tap doesn't wait for the card to stand still, so this does; a tap that misses says what it hit.
  p.tick = async (choice) => {
    await choice.scrollIntoViewIfNeeded();
    const spot = () => choice.evaluate((el) => { const r = el.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, hit = document.elementFromPoint(x, y); return `${Math.round(x)},${Math.round(y)} ${hit?.tagName} ${hit?.className ?? ""}`; });
    for (let n = 0, was = "", now = await spot(); n < 40 && was !== now; n++, was = now, now = await spot()) await p.waitForTimeout(40);
    await choice.check({ force: true }).catch(async (e) => { throw new Error(`${String(e).split("\n")[0]} There: ${await spot()}`); });
  };
  p.pick = (coverage) => p.tick(p.w.locator('input[name$="-coverage"]').nth(["front-end", "full-front", "full-body", "custom"].indexOf(coverage)));
  p.film = (film) => p.tick(p.w.locator(`[data-film="${film}"] input`));
  p.fill = async (o = {}) => {
    await p.w.locator("input[name=name]").fill(o.name ?? "Test Person");
    await p.w.locator("input[name=mobile]").fill(o.mobile ?? "3083 8355");
    if (o.car) await p.w.locator("input[name=car]").fill(o.car);
    if (o.pay && ONLINE_PAYMENTS_ON) await p.w.locator('[class*="_pay"] label').nth(o.pay === "online" ? 0 : 1).click();
    if (o.email && ONLINE_PAYMENTS_ON) await p.w.locator("input[name=email]").fill(o.email);
    await p.w.locator("input[name=consent]").check();
  };
  p.submit = () => p.w.locator("form button[type=submit]").click();
  p.events = (name) => p.evaluate((n) => window.events.filter((e) => e[1] === n).map((e) => e[2]), name);
  p.shut = () => p.w.waitFor({ state: "detached", timeout: 5000 }).catch(() => {});
  if (at.includes("#quote") && ready) await p.w.locator('[class*="_panel"]').waitFor({ timeout: 20000 });
  p.end = async (what) => { check(p.errors.length === 0, `${what}: no errors`, p.errors.slice(0, 3).join(" / ")); await context.close(); };
  return p;
}
const on3d = (p) => p.w.locator('canvas[data-ready="true"]').waitFor({ timeout: 25000 });

const groups = {
  // The button under the main one switches how to pay. It never books by itself.
  async payment(b) {
    if (!ONLINE_PAYMENTS_ON) for (const l of ["en", "ar"]) {
      const p = await visit(b, { l, at: "?pay=preview#quote" }), offer = /SADAD|online|Apple Pay|نابس|الإنترنت|إلكتروني/i;
      await p.w.locator('[data-shape="sedan"]').click(); let text = await p.w.innerText(); await p.go(); await p.w.locator("form").waitFor(); text += await p.w.innerText();
      check(!offer.test(text) && (await p.w.locator('[class*="_pay"], [class*="_swap"]').count()) === 0, `${l}: nothing offers to pay online`, text.match(offer)?.[0]);
      check((l === "en" ? /You pay at handover.*Book, pay at handover/s : /تدفع عند التسليم.*احجز وادفع عند التسليم/s).test(text), `${l}: the form says to pay at handover`, text);
      await p.fill({ car: "Toyota Camry" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); text = await p.w.innerText();
      check(p.bookings.length === 1 && p.bookings[0].payment === "handover" && p.bookings[0].expectedPriceQar === cost("sedan", "full-body") && !offer.test(text), `${l}: books as pay at handover, at the price shown`, JSON.stringify(p.bookings)); await p.end(`${l} without online payment`);
    }
    if (ONLINE_PAYMENTS_ON) for (const l of ["en", "ar"]) {
      const p = await visit(b, { l, at: "#quote" }); await p.w.locator('[data-shape="sedan"]').click(); await p.go();
      const swap = p.w.locator('[class*="_swap"]'), main = p.w.locator("form button[type=submit]"), online = p.w.locator('[class*="_pay"] input').first();
      const full = cost("sedan", "full-body"), paid = ppfOnlinePriceQar(full);
      check(!(await online.isChecked()) && digits(await swap.innerText()) === full - paid, `${l}: handover is preselected, paying online is offered with what it saves`, await swap.innerText());
      await swap.click();
      check((await online.isChecked()) && digits(await main.innerText()) === paid && digits(await swap.innerText()) === full && p.bookings.length === 0, `${l}: one tap switches to paying online and books nothing`, await swap.innerText());
      await swap.click(); check(!(await online.isChecked()), `${l}: another tap goes back to handover`);
      await p.fill({ car: "Toyota Camry" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
      check(p.bookings.length === 1 && p.bookings[0].payment === "handover" && p.bookings[0].expectedPriceQar === full, `${l}: then books as pay at handover, without an email`, JSON.stringify(p.bookings)); await p.end(`${l} payment switch`);
    }
    let p;
    // Tapped straight from the car field: a price that changes in the same tap has to be seen first.
    if (ONLINE_PAYMENTS_ON) {
    p = await visit(b, { at: "#quote" }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.w.locator("input[name=car]").fill("Nissan Patrol");
    const patrol = cost("large-suv", "full-body"), swap = p.w.locator('[class*="_swap"]'), online = p.w.locator('[class*="_pay"] input').first(), hint = p.w.locator('[id$="-car-hint"]');
    await swap.click(); await p.waitForTimeout(300);
    const box = await hint.boundingBox(), bar = await p.w.locator('[class*="_submit"]').boundingBox();
    check(!(await online.isChecked()) && digits(await swap.innerText()) === patrol - ppfOnlinePriceQar(patrol) && box.y + box.height <= bar.y, "a price that changes in the same tap is shown before switching", await swap.innerText());
    await swap.click(); check(await online.isChecked(), "and the next tap switches"); await p.end("switch after a typed car");
    }
    // Jobs without a fixed price are always paid at handover: nothing to switch.
    for (const at of [...(VTEK_OUT ? [] : ["?film=prism#quote"]), "#quote-custom", "?coverage=custom#quote"]) {
      p = await visit(b, { at });
      if (at === "#quote-custom") { await p.w.locator("input[type=search]").fill("Zorble X9"); await p.w.locator("input[type=search]").press("Enter"); } else await p.w.locator('[data-shape="sedan"]').click();
      if (at.includes("coverage=custom")) await p.w.getByRole("button", { name: T.en.panel }).click();
      await p.go(); await p.w.locator("form").waitFor(); check((await p.w.locator('[class*="_swap"]').count()) === 0, `${at}: no payment switch`); await p.end(at);
    }
    // The bar stays on top of the form, and never hides what needs fixing. A phone held sideways is too low for that: there the buttons wait at the end of the form.
    for (const viewport of [{ width: 320, height: 400 }, { width: 320, height: 568 }, { width: 740, height: 360 }]) {
      const size = `${viewport.width}x${viewport.height}`; p = await visit(b, { at: "#quote", viewport }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.w.locator("form").waitFor();
      const covered = await p.w.evaluate((d, waits) => { const s = d.querySelector('[class*="_scroll"]'), end = s.scrollHeight - s.clientHeight, out = [];
        const offScreen = (y, at) => { const box = s.getBoundingClientRect(); return waits && at < end && (y < box.top + 1 || y > box.bottom - 1); };
        for (let y = 0, last = false; !last; y += 25) { last = y >= end; y = Math.min(y, end); s.scrollTop = y; for (const e of d.querySelectorAll('[class*="_submit"] button')) { const r = e.getBoundingClientRect(); if ([0.1, 0.5, 0.9].some((h) => !offScreen(r.top + r.height * h, y) && !e.contains(document.elementFromPoint(r.left + r.width / 2, r.top + r.height * h)))) out.push(y); } } return out; }, viewport.width > viewport.height);
      check(covered.length === 0, `${size}: nothing covers the booking buttons`, covered.join());
      await p.fill({ car: "Toyota Camry", pay: "handover" }); await p.w.locator("input[name=consent]").uncheck(); await p.submit(); await p.waitForTimeout(400);
      const message = await p.w.locator('[id$="-consent-hint"]').boundingBox(), top = (await p.w.locator('[class*="_submit"]').boundingBox()).y;
      check(message.y + message.height <= top + 1, `${size}: "Please tick to continue" is above the bar`, `${Math.round(message.y + message.height)} / ${Math.round(top)}`); await p.end(size);
    }
  },

  // A full booking, start to finish, in both languages and both sizes.
  async booking(b) {
    for (const l of ["en", "ar"]) for (const phone of [true, false]) {
      const name = `${l} ${phone ? "phone" : "desktop"}`;
      let p;
      if (ONLINE_PAYMENTS_ON) {
      const full = cost("large-suv", "full-body"), paid = ppfOnlinePriceQar(full);
      p = await visit(b, { l, phone, at: "#quote", api: () => ({ json: { ok: true, ref: "PPF-ABC123", priceQar: paid, payment: "online", sadad: { action: "https://sadadqa.com/webpurchase", fields: [["ORDER_ID", "PPF-ABC123"]] } } }) });
      await p.w.locator("input[type=search]").fill(l === "en" ? "land cruiser" : "لاند كروزر");
      await p.w.locator("input[type=search]").press("Enter");
      check(digits(await p.bar()) === full, `${name}: Full Body on a Land Cruiser is ${full}`, await p.bar());
      await p.go(); await p.fill({ pay: "online", email: "test@example.com" });
      const label = await p.w.locator("form button[type=submit]").innerText();
      check(digits(label) === paid, `${name}: the button says what is charged`, label);
      await p.submit(); await p.getByText("SADAD stand-in").waitFor();
      const sent = p.bookings[0];
      check(p.bookings.length === 1 && sent.body === "large-suv" && sent.coverage === "full-body" && sent.film === "armor" && sent.payment === "online" && sent.expectedPriceQar === paid
        && sent.consent === true && sent.website === "" && sent.elapsedMs > 0 && sent.locale === l && sent.mobile === "3083 8355" && sent.parts.length === 0, `${name}: pay online sends the right booking`, JSON.stringify(sent));
      check(p.paid[0] === "ORDER_ID=PPF-ABC123", `${name}: goes on to SADAD`, String(p.paid));
      await p.end(`${name} online`);
      }

      const priceQar = cost("sedan", "full-front");
      p = await visit(b, { l, phone, at: "?coverage=full-front#quote", api: () => ({ json: { ok: true, ref: "PPF-HAND1", priceQar, payment: "handover" } }) });
      await p.w.locator('[data-shape="sedan"]').click(); await p.go();
      await p.fill({ car: "Toyota Camry 2022", pay: "handover" }); await p.submit();
      const send = p.w.locator('a[data-placement="ppf_booking"]'); await send.waitFor();
      const [make, model] = l === "en" ? ["Toyota", "Camry"] : ["تويوتا", "كامري"];
      check(p.bookings[0].make === make && p.bookings[0].model === model && p.bookings[0].year === 2022 && p.bookings[0].payment === "handover" && p.bookings[0].film === "armor" && p.bookings[0].expectedPriceQar === priceQar, `${name}: handover sends the car, its year, ARMOR and the price shown`, JSON.stringify(p.bookings[0]));
      const href = decodeURIComponent(await send.getAttribute("href"));
      check(href.startsWith("https://wa.me/97430838355") && href.includes("PPF-HAND1") && href.includes(`2022 ${make} ${model}`) && href.includes("VORQN ARMOR"), `${name}: WhatsApp message carries the booking`, href);
      const line = (label) => href.split("\n").find((x) => x.includes(`• ${label}: `)) ?? "";
      check(digits(line(l === "en" ? "Price" : "السعر")) === priceQar && !href.split("\n").some((x) => /• (Offer|العرض): /.test(x)) && !OFFER_WORDS.test(href), `${name}: and its price, with no offer beside it`, href);
      const receipt = await p.w.locator('[class*="_receipt"] div').last().innerText();
      check(digits(receipt.split("\n").find((x) => /[\d٠-٩]/.test(x)) ?? "") === priceQar && !OFFER_WORDS.test(await p.w.innerText()), `${name}: so does the confirmation`, receipt);
      check((await send.getAttribute("data-order-ref")) === "PPF-HAND1" && (await send.getAttribute("data-conversion-value")) === String(priceQar), `${name}: WhatsApp link carries its value`);
      const done = await p.events("ppf_booking_request");
      check(done.length === 1 && done[0].value === priceQar && done[0].booking_ref === "PPF-HAND1" && done[0].coverage === "full-front" && done[0].body_type === "sedan", `${name}: booking is counted once`, JSON.stringify(done));
      check((await p.events("ppf_quote_start")).length === 1 && (await p.events("ppf_quote_complete")).length >= 1, `${name}: quote start and complete are counted`);
      // Back leaves the finished booking; the page offers to view it again.
      await p.goBack(); await p.shut(); check((await p.w.count()) === 0, `${name}: Back closes a finished booking`);
      check(await p.getByRole("button", { name: /PPF-HAND1/ }).first().isVisible(), `${name}: the page still offers the booking`);
      await p.getByRole("button", { name: /PPF-HAND1/ }).first().click(); await p.w.locator('[class*="_again"]').click();
      check(await p.w.locator('input[name$="-coverage"]').first().count().then(Boolean) && (await p.w.locator("form").count()) === 0, `${name}: start over returns to the first screen`);
      await p.end(`${name} handover`);
    }
  },

  // Panels, unlisted cars, a film that is out of stock, and cars typed late.
  async choices(b) {
    let p = await visit(b, { at: "?coverage=custom#quote" }); await on3d(p);
    check(/From QAR/.test(await p.bar()), "custom link opens on panels", await p.bar());
    await p.w.locator('[data-shape="large-suv"]').click();
    check(await p.w.locator('[class*="_bar"] button').isDisabled(), "zero panels can't be booked");
    await p.waitForTimeout(700); await p.touchscreen.tap(150, 125); await p.waitForTimeout(300);
    const first = digits(await p.bar());
    check(/Bonnet added/.test(await p.w.locator('[class*="_bubble"]').innerText()) && first > 0, "tapping the bonnet on the car adds it", await p.bar());
    await p.touchscreen.tap(150, 125); await p.waitForTimeout(300); check(/From QAR/.test(await p.bar()), "tapping again removes it", await p.bar());
    for (const n of ["Front bumper", "Bonnet", "Front fenders", "Headlights", "Side mirrors"]) await p.w.getByRole("button", { name: n }).click();
    check(digits(await p.bar()) === cost("large-suv", "full-front"), "the five front panels cost the Full Front price", await p.bar());
    await p.go(); await p.fill({ car: "Patrol", pay: "handover" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
    check(p.bookings[0].coverage === "full-front" && p.bookings[0].parts.length === 0, "and are booked as Full Front", JSON.stringify(p.bookings[0])); await p.end("panels to package");

    p = await visit(b, { at: "?coverage=custom#quote" }); await p.w.locator('[data-shape="sports"]').click();
    check((await p.w.getByRole("button", { name: "Rear doors" }).count()) === 0, "a sports car has no rear doors to pick");
    for (const n of ["Roof", "Bonnet"]) await p.w.getByRole("button", { name: n }).click();
    check(/About QAR/.test(await p.bar()), "picked panels are an estimate", await p.bar()); await p.go();
    check((await p.w.locator('[class*="_pay"]').count()) === 0 && (await p.w.locator("form input[name=email]").isVisible()) === false, "an estimate can't be paid online");
    await p.fill({ car: "Porsche 911" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
    check(p.bookings[0].body === "large-suv" && p.bookings[0].coverage === "custom" && [...p.bookings[0].parts].sort().join() === "bonnet,roof" && p.bookings[0].payment === "handover", "an estimate is booked with its panels", JSON.stringify(p.bookings[0])); await p.end("estimate");

    p = await visit(b, { at: "#quote-custom" }); await p.w.locator("input[type=search]").fill("Zorble X9"); await p.w.locator("input[type=search]").press("Enter");
    check(/From QAR/.test(await p.bar()), "a car we don't list shows a price range", await p.bar()); await p.go(); await p.fill(); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
    check(p.bookings[0].body === "custom" && p.bookings[0].make + " " + p.bookings[0].model === "Zorble X9" && !("expectedPriceQar" in p.bookings[0]), "and is booked for a custom offer", JSON.stringify(p.bookings[0])); await p.end("unlisted car");

    // A film that is out of stock is not among the choices, and a link to it opens the recommended film. In stock, PRISM is priced per car.
    if (VTEK_OUT) for (const l of ["en", "ar"]) {
      p = await visit(b, { l, at: "?film=prism#quote" }); await p.w.locator('[data-shape="suv"]').click();
      const cards = await p.w.locator("[data-film]").evaluateAll((all) => all.map((c) => c.dataset.film)), brands = await p.w.locator("[data-films]").evaluateAll((all) => all.map((c) => c.dataset.films));
      check([...cards].sort().join() === [...BOOKABLE].sort().join() && brands.join() === "VORQN" && (await p.w.innerText()).includes(OUT[l].films), `${l}: the window offers VORQN's films only, and says VTEK is out of stock`, `${cards} / ${brands}`);
      check(await p.w.locator(`[data-film="${DEFAULT_FILM}"] input`).isChecked() && digits(await p.bar()) === cost("suv", "full-body") && !OFFER_WORDS.test(await p.w.innerText()), `${l}: a link to PRISM opens VORQN ARMOR at its own price`, await p.bar());
      await p.go(); await p.fill({ car: "Toyota RAV4" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
      check(p.bookings.length === 1 && p.bookings[0].film === DEFAULT_FILM && p.bookings[0].body === "suv" && p.bookings[0].payment === "handover" && p.bookings[0].expectedPriceQar === cost("suv", "full-body"), `${l}: and that is the film booked`, JSON.stringify(p.bookings[0])); await p.end(`${l} film out of stock`);
    } else {
      p = await visit(b, { at: "?film=prism#quote" }); await p.w.locator('[data-shape="suv"]').click();
      check((await p.w.locator('[data-film="prism"] input').isChecked()) && !/\d/.test(await p.bar()), "PRISM has no price", await p.bar());
      await p.go(); await p.fill({ car: "Kia Sportage" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
      check(p.bookings[0].film === "prism" && p.bookings[0].payment === "handover", "PRISM is sent as a request", JSON.stringify(p.bookings[0])); await p.end("prism");
    }

    // A sedan was chosen, but the car typed on the form is a large SUV: say so before anything is sent.
    const patrol = cost("large-suv", "full-body"), charged = ONLINE_PAYMENTS_ON ? ppfOnlinePriceQar(patrol) : patrol;
    p = await visit(b, { at: "#quote" }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.fill({ pay: "handover" });
    await p.w.locator("input[name=car]").fill("Nissan Patrol"); await p.w.locator("input[name=car]").press("Enter"); await p.waitForTimeout(300);
    check(p.bookings.length === 0 && digits(await p.w.locator('form [class*="_car"] small').innerText()) === patrol, "a typed car moves the price and stops to show it", await p.w.locator('form [class*="_car"] small').innerText());
    await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); check(p.bookings[0].body === "large-suv", "then books at the price shown", JSON.stringify(p.bookings[0])); await p.end("repriced");

    // The same, tapped straight from the car field: the new price still has to be seen first.
    p = await visit(b, { at: "#quote" }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.fill({ pay: "online", email: "a@example.com" });
    await p.w.locator("input[name=car]").fill("Nissan Patrol"); await p.submit(); await p.waitForTimeout(300);
    check(p.bookings.length === 0 && digits(await p.w.locator(ONLINE_PAYMENTS_ON ? "form button[type=submit]" : 'form button[class*="_car"] small').innerText()) === charged, "a price that changes in the same tap isn't charged unseen", JSON.stringify(p.bookings));
    await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); check(p.bookings.length === 1 && p.bookings[0].expectedPriceQar === charged, "and the second tap books it", JSON.stringify(p.bookings)); await p.end("repriced in one tap");

    // Sent with Enter from the car field: the year beside the name goes along, and the last one typed wins.
    p = await visit(b, { at: "#quote" }); await p.w.locator('[data-shape="large-suv"]').click(); await p.go(); await p.fill({ pay: "handover", car: "Land Cruiser 2022" });
    await p.w.locator("input[name=car]").fill("Toyota Land Cruiser 2024"); await p.w.locator("input[name=car]").press("Enter"); await p.w.locator('[class*="_done"]').waitFor();
    check(p.bookings[0].year === 2024 && p.bookings[0].model === "Land Cruiser", "Enter in the car field sends the year just typed", JSON.stringify(p.bookings[0])); await p.end("year typed last");

    // Panels picked for an SUV, then a two-door car: its missing doors are neither booked nor charged.
    p = await visit(b, { at: "?coverage=custom#quote" }); await p.w.locator('[data-shape="large-suv"]').click();
    for (const n of ["Roof", "Rear doors", "Front doors"]) await p.w.getByRole("button", { name: n }).click();
    const suv = digits(await p.bar()); await p.go(); await p.fill(); await p.w.locator("input[name=car]").fill("Porsche 911"); await p.w.locator("input[name=car]").press("Enter"); await p.waitForTimeout(300);
    const coupe = digits((await p.w.locator('form button[class*="_car"] small').innerText()).replace("911", ""));
    check(p.bookings.length === 0 && coupe < suv, "other panels for the typed car stop to show the price", `${suv} -> ${coupe}`);
    await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); check([...p.bookings[0].parts].sort().join() === "front-doors,roof", "and only panels that car has are booked", JSON.stringify(p.bookings[0])); await p.end("two-door car");

    // An unlisted car typed on the page replaces the one before it, also after a finished booking.
    p = await visit(b, { phone: false, reducedMotion: "reduce" }); const search = p.locator('input[type="search"]').first();
    await search.fill("camry"); await search.press("Enter"); await p.waitForTimeout(300); await search.fill("Zorble X9"); await search.press("Enter"); await p.w.locator('[class*="_panel"]').waitFor();
    check(/From QAR/.test(await p.bar()) && /Zorble X9/.test(await p.w.innerText()) && !/Camry/.test(await p.w.innerText()), "an unlisted car typed on the page is the one quoted", await p.bar());
    check((await p.events("ppf_quote_start")).at(-1)?.body_type === "custom", "and is counted as a custom car", JSON.stringify(await p.events("ppf_quote_start")));
    await p.go(); await p.fill(); await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); check(p.bookings[0].body === "custom" && p.bookings[0].model === "X9", "and booked", JSON.stringify(p.bookings[0]));
    await p.w.getByRole("button", { name: "Close" }).click(); await p.shut(); await search.fill("Quux Z1"); await search.press("Enter"); await p.w.locator('[class*="_panel"]').waitFor();
    check(/Quux Z1/.test(await p.w.innerText()) && /From QAR/.test(await p.bar()), "a new one after a finished booking starts a new quote", (await p.w.innerText()).slice(0, 200)); await p.end("typed on the page");

    // Missing answers.
    p = await visit(b, { at: "#quote" }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.submit(); await p.waitForTimeout(200);
    check(p.bookings.length === 0 && (await p.evaluate(() => document.activeElement?.getAttribute("name"))) === "name" && (await p.w.locator('[aria-invalid="true"]').count()) === 4, "an empty form points at the first missing answer", String(await p.w.locator('[aria-invalid="true"]').count()));
    check((await p.events("ppf_booking_attempt"))[0]?.outcome === "invalid", "and is tracked"); await p.end("empty form");
  },

  // Every way in, and the browser's Back button.
  async entries(b) {
    const cases = [
      ["#quote", "deep_link", 2, "armor"], ["?coverage=front-end#quote", "deep_link", 0, "armor"], ["?coverage=full-front#quote", "deep_link", 1, "armor"], ["?coverage=full-body#quote", "deep_link", 2, "armor"],
      ["?coverage=custom#quote", "deep_link", 3, "armor"], ["#quote-custom", "deep_link_custom", 2, "armor"], ["?film=nonsense&coverage=x#quote", "deep_link", 2, "armor"],
      // A link that names a film opens that film; one that is out of stock opens the recommended film.
      ...FILMS.map(({ key }) => [`?film=${key}#quote`, "deep_link", 2, opens(key)]), ["?film=pro&coverage=full-front#quote", "deep_link", 1, opens("pro")], ["?film=ultimate#quote", "deep_link", 2, opens("pro-plus")],
    ];
    for (const [at, entry, coverage, film] of cases) {
      const p = await visit(b, { at, reducedMotion: "reduce" }), [start] = await p.events("ppf_quote_start"), offered = await p.w.locator("[data-film]").evaluateAll((all) => all.map((c) => c.dataset.film));
      check(await p.w.locator('input[name$="-coverage"]').nth(coverage).isChecked() && await p.w.locator(`[data-film="${film}"] input`).isChecked() && start?.entry_point === entry && start?.film === film && start?.body_type === (entry === "deep_link_custom" ? "custom" : "unselected"), `${at} opens on the right choice`, JSON.stringify(start));
      check([...offered].sort().join() === [...BOOKABLE].sort().join(), `${at}: only films that can be booked are offered`, offered.join());
      await p.end(at);
    }
    let p = await visit(b, { phone: false, reducedMotion: "reduce" });
    check((await p.w.count()) === 0, "the page alone doesn't open the window");
    const entry = async (what, act, name) => {
      await act(); await p.w.locator('[class*="_panel"]').waitFor(); await p.evaluate(() => 0);
      if (name) check((await p.events("ppf_quote_start")).at(-1)?.entry_point === name, `${what} is tracked as ${name}`, JSON.stringify((await p.events("ppf_quote_start")).at(-1)));
      const url = p.url(); await p.keyboard.press("Escape"); await p.shut(); check((await p.w.count()) === 0 && p.url() === url, `${what}: Escape closes, address unchanged`);
    };
    await entry("package card", () => p.locator("#coverage button[aria-haspopup=dialog]").nth(1).click(), "hero_package");
    // A price in the table opens its car, package and film.
    const inTable = BOOKABLE.findLast((film) => cost("suv", "full-body", film) !== null), cell = p.locator(`a[data-ppf-body="suv"][data-ppf-coverage="full-body"][data-ppf-film="${inTable}"]`).first();
    await entry("price table", async () => { await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; })); await cell.click(); await p.w.locator('[class*="_panel"]').waitFor(); check(await p.w.locator(`[data-film="${inTable}"] input`).isChecked() && await p.w.locator('input[name$="-coverage"]').nth(2).isChecked(), `a price in the table opens its package and film (${inTable})`); }, "");
    for (const film of ["armor", "armor-x"]) {
      await p.locator(`#vorqn a[data-ppf-film="${film}"]`).click(); await p.w.locator('[class*="_panel"]').waitFor();
      check(await p.w.locator(`[data-film="${film}"] input`).isChecked(), `"Choose" on the ${film} card opens that film`); await p.keyboard.press("Escape"); await p.shut();
    }
    await p.locator("#coverage button[aria-haspopup=dialog]").nth(0).click(); await p.w.locator('[class*="_panel"]').waitFor();
    check(await p.w.locator('input[name$="-coverage"]').nth(0).isChecked() && /Mid SUV/.test(await p.w.locator('[class*="_block"]').first().innerText()), "the car chosen in the price table is kept");
    await p.go(); await p.w.locator("input[name=name]").fill("Kept"); await p.goBack(); await p.w.locator('input[name$="-coverage"]').first().waitFor({ state: "attached" });
    check((await p.w.count()) === 1 && (await p.w.locator("form").count()) === 0, "Back on the form returns to the choices"); await p.goBack(); await p.shut(); check((await p.w.count()) === 0, "Back again closes");
    await p.getByRole("button", { name: "Continue your quote" }).first().click(); await p.w.locator('[class*="_panel"]').waitFor(); await p.go();
    check((await p.w.locator("input[name=name]").inputValue()) === "Kept", "reopening keeps what was typed");
    await p.w.getByRole("button", { name: "Close" }).click(); await p.shut(); check((await p.w.count()) === 0 && (await p.evaluate(() => history.state?.ppfSheet)) === undefined, "Close on the form leaves nothing behind for Back");
    await p.locator('input[type="search"]').first().fill("camry"); await p.locator('input[type="search"]').first().press("Enter"); await p.waitForTimeout(300);
    check(/Camry/.test(await p.locator("#coverage").innerText()) && (await p.locator("#coverage").innerText()).includes(cost("sedan", "full-body").toLocaleString("en")), "searching on the page prices the packages");
    await p.end("entries");
    p = await visit(b, { at: "?payment=cancelled", reducedMotion: "reduce" }); check(await p.getByRole("status").filter({ hasText: /cancel/i }).first().waitFor({ timeout: 5000 }).then(() => true, () => false), "a cancelled payment is explained"); await p.end("cancelled payment");
  },

  // With the phone's keyboard up, about half the screen is left: what is being typed has to stay in it.
  async keyboard(b) {
    for (const [width, height, left] of [[390, 760, 420], [360, 640, 340]]) {
      const size = `${width}x${height}`, kb = (v) => { Object.defineProperty(window, "visualViewport", { value: Object.assign(new EventTarget(), { height: v, width: innerWidth, offsetTop: 0, offsetLeft: 0, scale: 1 }) }); };
      const list = (p, scope) => p.evaluate(([v, at]) => { const rows = [...document.querySelectorAll(at + " [role=option]")]; const box = rows[0].parentElement; const seen = rows.filter((r) => r.getBoundingClientRect().bottom <= v).length; box.scrollTop = 1e4; return { seen, last: Math.round(rows.at(-1).getBoundingClientRect().bottom), v }; }, [left, scope]);
      for (const l of ["en", "ar"]) {
        const p = await visit(b, { l, viewport: { width, height } }); await p.addInitScript(kb, left); await p.reload(); await p.waitForTimeout(400);
        const hero = p.locator('main input[type="search"]').first(); await hero.tap(); await hero.fill(l === "en" ? "toyota" : "تويوتا"); await p.waitForTimeout(900);
        let o = await list(p, "main"); check(o.seen >= (left > 400 ? 4 : 2) && o.last <= left, `${l} ${size}: the page's car suggestions stay above the keyboard`, JSON.stringify(o));
        await p.goto(`${base}/${l}${PAGE}#quote`); await p.reload(); await p.w.locator('[class*="_panel"]').waitFor();
        const car = p.w.locator('input[type="search"]'); await car.tap(); await car.fill(l === "en" ? "toyota" : "تويوتا"); await p.waitForTimeout(400);
        o = await list(p, "dialog"); check(o.seen >= (left > 400 ? 3 : 2) && o.last <= left, `${l} ${size}: the window's car suggestions stay above the keyboard`, JSON.stringify(o));
        await car.fill(""); await p.w.locator('[class*="popular"] button').nth(1).tap(); await p.waitForTimeout(700);
        check((await p.w.locator('input[type="search"]').count()) === 0 && digits(await p.bar()) === cost("large-suv", "full-body") && (await p.w.locator('[class*="_bay"]').boundingBox()).height > 200, `${l} ${size}: a tap beside the search lands, and the car comes back`, await p.bar());
        await p.w.locator('button[class*="_car"]').click(); await p.w.locator('[data-shape="sedan"]').click(); await p.go();
        await p.w.locator("input[name=name]").tap(); await p.waitForTimeout(200); const first = await p.w.locator("input[name=name]").boundingBox(); await p.keyboard.type("Test Person"); await p.keyboard.press("Enter");
        const now = await p.evaluate(() => ({ at: document.activeElement.name, bad: document.querySelectorAll('dialog [aria-invalid="true"]').length, bay: document.querySelector('dialog [class*="_bay"]').offsetHeight }));
        check(now.at === "mobile" && now.bad === 0 && first.y + first.height < left && now.bay < 80 && p.bookings.length === 0, `${l} ${size}: "next" goes to the next field without errors, and the form has room`, JSON.stringify({ ...now, first }));
        // Some browsers shrink the page itself for the keyboard; it must not turn into the sideways layout.
        await p.setViewportSize({ width, height: left }); await p.waitForTimeout(200);
        check((await p.w.locator('[class*="_panel"]').boundingBox()).width === width, `${l} ${size}: a page shortened by the keyboard keeps its layout`); await p.end(`${l} ${size} keyboard`);
      }
    }
  },

  // What happens when saving goes wrong.
  async trouble(b) {
    const start = async (api, o = {}) => { const p = await visit(b, { at: "#quote", api, reducedMotion: "reduce", ...o }); await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.fill({ car: "Toyota Camry", pay: "online", email: "a@example.com" }); await p.submit(); return p; };
    let p = await start((_, n) => (n === 1 ? { status: 409, json: { ok: false, error: "price_changed" } } : { json: { ok: true, ref: "PPF-2ND", priceQar: cost("sedan", "full-body"), payment: "handover", paymentUnavailable: true } }));
    await p.w.getByRole("alert").waitFor(); check((await p.w.locator("input[name=name]").inputValue()) === "Test Person" && await p.w.locator('a[data-placement="ppf_booking"]').isVisible(), "a changed price keeps the form and offers WhatsApp");
    const name = p.w.locator("input[name=name]"); await name.scrollIntoViewIfNeeded(); await name.focus(); await p.waitForTimeout(150);
    const top = (await name.boundingBox()).y; await p.keyboard.type(" Jr"); await p.waitForTimeout(150); check(Math.abs((await name.boundingBox()).y - top) < 2, "typing after an error doesn't move the form", `${top} -> ${(await name.boundingBox()).y}`);
    await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); check(p.bookings.length === 2 && /PPF-2ND/.test(await p.w.innerText()) && (await p.w.locator('[class*="_snap"]').count()) === 1, "trying again works, and says when paying online wasn't possible"); await p.end("price changed");
    p = await start(() => ({ status: 422, json: { ok: false, error: "invalid_fields" } })); await p.w.getByRole("alert").waitFor(); check((await p.w.locator("form").count()) === 1, "refused answers keep the form"); await p.end("invalid fields");
    p = await start(() => ({ status: 503, json: { ok: false, ref: "PPF-DOWN" } })); await p.w.locator('[data-saved="false"]').waitFor(); check(decodeURIComponent(await p.w.locator('a[data-placement="ppf_booking"]').getAttribute("href")).includes("PPF-DOWN") && (await p.events("ppf_booking_request")).length === 0, "a failed save is not called a booking"); await p.end("server down");
    // A page opened before a film ran out still asks for it: the server refuses, and the customer goes on to WhatsApp with the reference it gave.
    p = await start(() => ({ status: 409, json: { ok: false, error: "out_of_stock", ref: "PPF-OUT1" } })); await p.w.locator('[data-saved="false"]').waitFor(); const refusal = (await p.events("ppf_booking_attempt")).at(-1);
    check(decodeURIComponent(await p.w.locator('a[data-placement="ppf_booking"]').getAttribute("href")).includes("PPF-OUT1") && p.bookings.length === 1 && (await p.events("ppf_booking_request")).length === 0 && refusal?.outcome === "not_saved" && refusal?.field === "out_of_stock", "a film that ran out is not called a booking, and WhatsApp gets its reference", JSON.stringify(refusal)); await p.end("out of stock");
    p = await start(() => "drop"); await p.w.locator('[data-saved="false"]').waitFor(); check((await p.events("ppf_booking_attempt")).at(-1)?.outcome === "network_error", "a lost connection offers WhatsApp"); await p.end("offline");
    p = await start(async () => { await new Promise((r) => setTimeout(r, 700)); return { json: { ok: true, ref: "PPF-ONE", priceQar: 1, payment: "handover" } }; }).catch((e) => { throw e; });
    await p.submit().catch(() => {}); await p.w.locator('[class*="_done"]').waitFor(); check(p.bookings.length === 1, "a double tap books once", String(p.bookings.length)); await p.end("double tap");
    // Chrome calls a far-away server "3g" even on fast internet: that is still a 3D car, with its picture shown while it loads.
    for (const [type, saveData, want] of [["3g", false, "3d"], ["2g", false, "still"], ["4g", true, "still"]]) {
      const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); const s = await c.newPage();
      await s.addInitScript((v) => Object.defineProperty(navigator, "connection", { value: Object.assign(new EventTarget(), v) }), { effectiveType: type, saveData });
      await s.route((u) => u.origin !== base, (r) => r.abort()); await s.goto(`${base}/en${PAGE}#quote`); const w = s.locator("dialog.ppf-sheet[open]"); await w.locator('[data-shape="sedan"]').waitFor();
      const net = await c.newCDPSession(s); await net.send("Network.enable"); await net.send("Network.emulateNetworkConditions", { offline: false, latency: 450, downloadThroughput: 1.3e6 / 8, uploadThroughput: 1e6 / 8 });
      await w.locator('[data-shape="sedan"]').click(); const at = Date.now(), seen = () => Date.now() - at;
      if (want === "3d") {
        await s.waitForFunction(() => { const i = [...document.querySelectorAll('dialog.ppf-sheet[open] img[src*="/ppf/3d/"]')]; return i.length > 0 && i.every((x) => x.naturalWidth); }, null, { timeout: 20000 }).catch(() => {}); const picture = seen();
        const ready = await w.locator('canvas[data-ready="true"]').waitFor({ timeout: 30000 }).then(() => true, () => false); check(ready && picture < 8000, `connection "${type}": a picture at once, then the 3D car`, `${ready} picture ${picture} ms, 3D ${seen()} ms`);
      } else { await s.waitForTimeout(1500); check((await w.locator("canvas").count()) === 0 && await w.getByRole("button", { name: "Turn it in 3D" }).isVisible(), `connection "${type}"${saveData ? " with data saver" : ""}: pictures, and 3D on request`); }
      await c.close();
    }
    // The 3D file or the window's own code doesn't arrive.
    const context = await b.newContext({ viewport: { width: 390, height: 844 } }); const q = await context.newPage();
    await q.route((u) => u.origin !== base, (r) => r.abort()); await q.route("**/*.glb*", (r) => r.abort()); await q.goto(`${base}/en${PAGE}#quote`);
    await q.locator('dialog [class*="_picture"] img').first().waitFor({ timeout: 20000 }); await q.locator('dialog [data-shape="suv"]').click(); await q.locator('dialog [class*="_bar"] button').click();
    check(await q.locator("dialog input[name=name]").isVisible(), "no 3D file: pictures, and booking works"); await context.close();
  },

  // Keyboard, reduced motion, no WebGL, and nothing 3D before it is asked for.
  async access(b) {
    let p = await visit(b, { phone: false }); await p.waitForTimeout(2500); check(p.three.filter((u) => /\.glb/.test(u)).length === 0, "no 3D is downloaded until the window opens", p.three.join()); await p.end("lazy 3D");
    p = await visit(b, { phone: false, at: "#quote" }); await on3d(p);
    await p.w.locator("input[type=search]").focus(); await p.keyboard.type("camry"); await p.keyboard.press("Enter"); await p.waitForTimeout(250);
    let reached = false; const seen = [];
    for (let i = 0; i < 45 && !reached; i++) { await p.keyboard.press("Tab"); const t = await p.evaluate(() => (document.activeElement.innerText || document.activeElement.name || document.activeElement.getAttribute("aria-label") || document.activeElement.tagName).slice(0, 20)); seen.push(t); if (t === "Book") reached = true; }
    check(reached, "the keyboard reaches Book", seen.join(" > ")); await p.keyboard.press("Enter"); await p.w.locator("form").waitFor(); await p.waitForTimeout(100);
    check((await p.evaluate(() => document.activeElement.tagName)) === "H1", "focus moves to the form's heading");
    const names = await p.evaluate(() => [...document.querySelectorAll("dialog button, dialog a, dialog input:not([tabindex='-1']), dialog select, dialog textarea")].filter((e) => e.getClientRects().length && !(e.innerText || e.getAttribute("aria-label") || e.labels?.[0]?.textContent)).map((e) => e.outerHTML.slice(0, 90)));
    check(names.length === 0, "every control has a name", names.join(" | ")); await p.end("keyboard");
    p = await visit(b, { at: "#quote", reducedMotion: "reduce" }); await p.waitForTimeout(700);
    check((await p.w.locator("canvas").count()) === 0 && (await p.w.locator('[class*="_picture"] img').count()) > 1 && !p.three.some((u) => /\.glb/.test(u)), "reduced motion shows pictures, not 3D");
    await p.w.getByRole("button", { name: "Turn it in 3D" }).click(); await on3d(p); await p.end("reduced motion");
    const flat = await chromium.launch({ channel: "chrome", headless: true, args: ["--disable-gpu", "--disable-webgl", "--disable-webgl2", "--disable-3d-apis"] });
    p = await visit(flat, { at: "#quote" }); await p.waitForTimeout(500); check((await p.w.locator("canvas").count()) === 0, "no WebGL: pictures");
    for (const s of ["sedan", "suv", "large-suv", "sports"]) { await p.w.locator(`[data-shape="${s}"]`).click(); check((await p.w.locator('input[name$="-model"]').count()) === 3, `${s}: three cars to see it on`);
      for (const n of [0, 1, 2]) { await p.w.locator('input[name$="-model"]').nth(n).check({ force: true }); await p.waitForTimeout(100);
        const missing = await p.waitForFunction(() => { const all = [...document.querySelectorAll('dialog [class*="_picture"] img, dialog [class*="_models"] img')]; return all.length > 4 && all.every((i) => i.complete) && [all.filter((i) => !i.naturalWidth).map((i) => i.src)]; }, null, { timeout: 15000 }).then((h) => h.jsonValue(), () => [["pictures did not load"]]); check(missing[0].length === 0, `${s} ${n}: every picture exists`, missing[0].join()); }
       await p.w.locator('[class*="_block"] [class*="_car"]').first().click(); }
    await p.w.locator('[data-shape="sedan"]').click(); await p.go(); await p.fill({ car: "Camry", pay: "handover" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); await p.end("no WebGL"); await flat.close();
  },

  // The car on the stage: the customer's own when we have drawn it, else a choice of three. It never touches the price.
  async cars(b) {
    const p = await visit(b, { phone: false, at: "#quote" }); await on3d(p);
    const shown = () => p.w.locator('[class*="_note"]').innerText(), files = () => p.three.filter((u) => /\.glb/.test(u)).map((u) => u.match(/3d\/(.+)\.glb/)[1]);
    check(/Land Cruiser/.test(await shown()) && files().join() === "land-cruiser", "one car is loaded at the start", files().join());
    const type = async (name) => { if (await p.w.locator('button[class*="_car"]').count()) await p.w.locator('button[class*="_car"]').click(); await p.w.locator("input[type=search]").fill(name); await p.keyboard.press("Enter"); await p.waitForTimeout(200); };
    for (const [name, model, choices] of [["nissan patrol", "Nissan Patrol", 0], ["porsche 911", "Porsche 911", 0], ["rav4", "Toyota RAV4", 0], ["bmw x3", "BMW X5", 3], ["honda accord", "Toyota Camry", 3], ["dodge challenger", "Porsche 911", 3]]) {
      await type(name); check((await shown()).includes(`${model}, not your exact car`), `${name} is shown on a ${model}`, await shown());
      check((await p.w.locator('input[name$="-model"]').count()) === choices, `${name}: ${choices} cars to choose from`);
    }
    const price = await p.bar(); await p.w.locator('input[name$="-model"]').nth(2).check({ force: true }); await on3d(p);
    check(/Ford Mustang/.test(await shown()) && files().includes("mustang"), "choosing another car shows it", await shown());
    check((await p.bar()) === price && /Challenger/.test(await p.w.locator('button[class*="_car"]').innerText()), "the price and the customer's own car stay");
    await type("lexus es"); check(/Lexus ES/.test(await shown()), "their own car replaces the example"); await p.end("cars");
  },

  // Every drawn car, in both languages and both sizes: each coverage and each film that can be booked costs what the server's price list says, and both ways to pay book it.
  async every(b) {
    const front = ["front-bumper", "bonnet", "front-fenders", "headlights", "mirrors"], films = BOOKABLE;
    const cars = [
      ["Toyota Camry", "تويوتا كامري", "sedan", "camry"], ["Lexus ES", "لكزس ES", "sedan", "lexus-es"], ["Mercedes S-Class", "مرسيدس إس كلاس", "sedan", "s-class"],
      ["Toyota RAV4", "تويوتا راف فور", "suv", "rav4"], ["BMW X5", "بي إم دبليو X5", "suv", "bmw-x5"], ["Porsche Cayenne", "بورش كايين", "suv", "cayenne"],
      ["Toyota Land Cruiser", "تويوتا لاند كروزر", "large-suv", "land-cruiser"], ["Nissan Patrol", "نيسان باترول", "large-suv", "patrol"], ["Land Rover Defender", "لاند روفر ديفندر", "large-suv", "defender"],
      ["Porsche 911", "بورش 911", "large-suv", "porsche-911"], ["Chevrolet Corvette", "شيفروليه كورفيت", "large-suv", "corvette"], ["Ford Mustang", "فورد موستانج", "large-suv", "mustang"],
    ];
    const half = Number(process.env.HALF ?? 0);
    const jobs = cars.filter((_, i) => !half || i % 2 === half - 1).flatMap((car, i) => ["en", "ar"].flatMap((l) => [true, false].map((phone) => ({ car, i, l, phone }))));
    const one = async ({ car: [en, ar, body, file], i, l, phone }) => {
      const own = l === "en" ? en : ar, typed = file === "defender" ? `${own} 110` : own;
      const name = `${en} ${l} ${phone ? "phone" : "desktop"}`, online = ONLINE_PAYMENTS_ON && (i + (l === "ar") + phone) % 2 === 0;
      const p = await visit(b, { l, phone, at: "#quote", api: (o) => ({ json: o.payment === "online"
        ? { ok: true, ref: "PPF-EVERY1", priceQar: o.expectedPriceQar, payment: "online", sadad: { action: "https://sadadqa.com/webpurchase", fields: [["ORDER_ID", "PPF-EVERY1"]] } }
        : { ok: true, ref: "PPF-EVERY1", priceQar: 1, payment: "handover" } }) });
      await p.w.locator("input[type=search]").fill(typed); await p.w.locator("input[type=search]").press("Enter"); await on3d(p);
      check(p.three.some((u) => u.includes(`/${file}.glb`)) && (await p.w.locator('[class*="_note"]').innerText()).includes(own), `${name}: its own drawing`, await p.w.locator('[class*="_note"]').innerText());
      const shown = (await p.w.locator('button[class*="_car"]').innerText()).split("\n")[0].trim();
      // The bar and the film's own card show today's price, and nothing beside it calls it an offer.
      const wrong = [], price = async (sel, what) => {
        const priceQar = cost(body, sel.coverage, sel.film, sel.parts), shows = (text) => (priceQar === null ? !/\d|[٠-٩]/.test(text) : digits(text) === priceQar);
        const bar = await p.bar(), card = await p.w.locator(`[data-film="${sel.film}"] [class*="_price"]`).innerText(), said = await p.w.locator('[class*="_bar"] p, [data-film]').allInnerTexts();
        if (!shows(bar)) wrong.push(`${what}: ${bar}, not ${priceQar}`);
        if (!shows(card)) wrong.push(`${what}: its card says "${card}", not ${priceQar}`);
        if ((await p.w.locator('[class*="_regular"]').count()) > 0 || said.some((text) => OFFER_WORDS.test(text))) wrong.push(`${what}: an offer is shown: ${said.filter((text) => OFFER_WORDS.test(text)).join(" / ")}`);
      };
      for (const coverage of ["front-end", "full-front", "full-body"]) { await p.pick(coverage); for (const film of films) { await p.film(film); await price({ coverage, parts: [], film }, `${coverage} ${film}`); } }
      // Panels: the front of the car, picked one by one, is the package; one more is a job of its own.
      await p.pick("full-front"); await p.pick("custom"); for (const film of films) { await p.film(film); await price({ coverage: "full-front", parts: [], film }, `panels ${film}`); }
      await p.w.getByRole("button", { name: l === "en" ? "Roof" : "السقف" }).click();
      for (const film of films) { await p.film(film); await price({ coverage: "custom", parts: [...front, "roof"], film }, `panels and roof ${film}`); }
      check(wrong.length === 0, `${name}: ${films.length * 5} prices match the price list`, wrong.join(" | "));
      const coverage = ["front-end", "full-front", "full-body"][i % 3], film = films[(i + phone) % films.length], due = cost(body, coverage, film);
      await p.pick(coverage); await p.film(film); await p.go(); await p.fill({ pay: online ? "online" : "handover", email: online ? "test@example.com" : "" }); await p.submit();
      await (online ? p.getByText("SADAD stand-in") : p.w.locator('[class*="_done"]')).waitFor();
      const sent = p.bookings[0];
      check(p.bookings.length === 1 && sent.body === body && sent.coverage === coverage && sent.film === film && sent.payment === (online ? "online" : "handover") && sent.expectedPriceQar === (online ? ppfOnlinePriceQar(due) : due)
        && `${sent.make} ${sent.model}` === shown, `${name}: ${coverage} ${film} is booked, paid ${online ? "online" : "at handover"}`, JSON.stringify(sent));
      await p.end(name);
    };
    await Promise.all(workers(4).map(async () => { for (let next; (next = jobs.shift());) await one(next).catch((e) => check(false, `${next.car[0]} ${next.l} ${next.phone} stopped`, String(e).split("\n")[0])); }));
  },

  // The page itself: today's prices with nothing called an offer, and what it says of the films that are out of stock.
  async prices(b) {
    check(TODAY.every(([film, body, coverage, qar]) => cost(body, coverage, film) === qar), "the price list in the code has today's prices", TODAY.map(([film, body, coverage]) => cost(body, coverage, film)).join());
    check(!VTEK_OUT || (BOOKABLE.join() === "armor,armor-x" && ["pro", "pro-plus", "matte", "prism"].every((film) => OUT_FILMS.includes(film))), "while VTEK is out of stock, VORQN ARMOR and ARMOR X are the films to book", BOOKABLE.join());
    const brands = ["VORQN", "VTEK"].filter((brand) => !isBrandOut(brand)), priced = BOOKABLE.filter((film) => cost("sedan", "full-body", film) !== null);
    const amounts = (text) => text.split("\n").filter((x) => /QAR|ر\.ق/.test(x)).map(digits), times = (text, part) => text.split(part).length - 1;
    for (const l of ["en", "ar"]) for (const phone of [true, false]) {
      const name = `${l} ${phone ? "phone" : "desktop"}`, p = await visit(b, { l, phone, reducedMotion: "reduce" });
      const hero = await p.locator("main #quote").innerText();
      check(/VORQN ARMOR/.test(hero) && amounts(hero).join() === "3600" && !OFFER_WORDS.test(hero), `${name}: the page opens with VORQN ARMOR at today's price, 3,600 for a sedan`, hero);
      await p.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
      const shown = await p.locator("#prices table[data-brand]").evaluateAll((all) => all.map((t) => ({ brand: t.dataset.brand, caption: t.caption.innerText, cells: [...t.querySelectorAll("a[data-ppf-film]")].map((a) => ({ ...a.dataset, lines: a.innerText.split("\n").filter(Boolean), label: a.getAttribute("aria-label") })) })));
      const cells = shown.flatMap((t) => t.cells), wrong = cells.filter(({ ppfBody, ppfCoverage, ppfFilm, lines, label }) => {
        const want = String(cost(ppfBody, ppfCoverage, ppfFilm));
        return !priced.includes(ppfFilm) || lines.map(digits).join() !== want || label.split(" · ").slice(3).map(digits).join() !== want;
      });
      check(shown.map((t) => t.brand).join() === brands.join() && /Recommended|موصى به/.test(shown[0]?.caption ?? "") && shown.slice(1).every((t) => !/Recommended|موصى به/.test(t.caption)) && shown.every((t) => !OFFER_WORDS.test(t.caption)), `${name}: the price table lists ${brands.join(" and ")}, VORQN first and marked`, shown.map((t) => `${t.brand}: ${t.caption}`).join(" | "));
      check(cells.length === priced.length * 9 && (!VTEK_OUT || cells.length === 18) && wrong.length === 0, `${name}: the ${priced.length * 9} prices in the table match, one price each`, `${cells.length} prices ${JSON.stringify(wrong.slice(0, 3))}`);
      const list = await p.locator("#prices").innerText(), films = await p.locator("#films").innerText(), vorqn = await p.locator("#vorqn").innerText(), compared = p.locator("#vorqn table");
      check(list.includes(OUT[l].films) === VTEK_OUT && vorqn.includes(OUT[l].films) === VTEK_OUT && times(films, OUT[l].film) === OUT_FILMS.length, `${name}: ${VTEK_OUT ? "the price list and the VORQN section say VTEK is out of stock, and the film list marks each of its films" : "nothing is marked as out of stock"}`, films);
      const links = await p.locator("a[data-ppf-film]").evaluateAll((all) => all.map((a) => a.dataset.ppfFilm));
      check(links.length > 0 && links.every((film) => BOOKABLE.includes(film)), `${name}: no link on the page asks for a film that is out of stock`, [...new Set(links)].join());
      check(amounts(vorqn).slice(0, 2).join() === ["armor", "armor-x"].map((film) => cost("sedan", "full-body", film)).join() && !OFFER_WORDS.test(vorqn) && (VTEK_OUT ? (await compared.count()) === 0 : (await compared.innerText()).split("\n").some((x) => /8|٨/.test(x))), `${name}: the VORQN section shows its two films at today's prices${VTEK_OUT ? ", with no VTEK beside them" : ""}`, vorqn.slice(0, 300));
      const text = await p.evaluate(() => [document.title, ...[...document.querySelectorAll("meta[content]")].map((m) => m.content), ...[...document.scripts].filter((s) => s.type === "application/ld+json").map((s) => s.text), document.body.innerText].join("\n"));
      check(!OFFER_WORDS.test(text), `${name}: nothing on the page speaks of an offer`, text.split("\n").filter((x) => OFFER_WORDS.test(x)).slice(0, 3).join(" | ").slice(0, 400));
      await p.end(`prices ${name}`);
    }
  },

  // The local server's own answers: its price never comes from the page, and it books no film that is out of stock.
  async server() {
    let visitor = 0;
    const book = async (job) => {
      const r = await fetch(`${base}/api/ppf-booking`, { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": `10.9.${visitor >> 8}.${visitor++ & 255}` },
        body: JSON.stringify({ locale: "en", parts: [], name: "Test Person", mobile: "30838355", make: "Toyota", model: "Camry", consent: true, website: "", elapsedMs: 60_000, payment: "handover", ...job }) });
      return { status: r.status, ...(await r.json()) };
    };
    const wrong = [], bodies = ["sedan", "suv", "large-suv"], kinds = [["front-end", []], ["full-front", []], ["full-body", []], ...PART_KEYS.map((k) => ["custom", [k]])];
    let jobs = 0, refused = 0;
    for (const film of BOOKABLE) for (const body of bodies) for (const [coverage, parts] of kinds) {
      const want = cost(body, coverage, film, parts), what = `${film} ${body} ${coverage} ${parts}`; jobs++;
      const plain = await book({ film, body, coverage, parts });
      if (!plain.ok || plain.priceQar !== want || !/^PPF-/.test(plain.ref ?? "") || "regularQar" in plain) wrong.push(`${what}: ${JSON.stringify(plain)}`);
      if (want === null) continue;
      // A page that shows less than today's price: refused, with today's prices to show instead.
      const low = Math.floor(want * 0.8), late = await book({ film, body, coverage, parts, expectedPriceQar: low }); refused++;
      if (late.status !== 409 || late.error !== "price_changed" || late.priceQar !== want || !late.ppfPrices?.rows?.length || "launchOffer" in late.ppfPrices) wrong.push(`${what} expecting ${low}: ${JSON.stringify(late).slice(0, 200)}`);
      const same = await book({ film, body, coverage, parts, expectedPriceQar: want }); if (!same.ok || same.priceQar !== want) wrong.push(`${what} expecting ${want}: ${JSON.stringify(same).slice(0, 200)}`);
    }
    check(jobs === BOOKABLE.length * bodies.length * kinds.length && (!VTEK_OUT || jobs === 90) && wrong.length === 0, `the server prices all ${jobs} jobs itself, and refuses ${refused} that expect less`, wrong.slice(0, 3).join(" | "));
    // Today's prices, figure by figure: a page that shows them is booked at them.
    const off = [];
    for (const [film, body, coverage, qar] of TODAY) {
      const saved = await book({ film, body, coverage, expectedPriceQar: qar });
      if (saved.status !== 200 || !saved.ok || saved.priceQar !== qar || saved.payment !== "handover") off.push(`${film} ${body} ${coverage}: ${JSON.stringify(saved).slice(0, 120)}, not ${qar}`);
    }
    check(off.length === 0, "a VORQN booking is saved at today's prices: ARMOR 800 / 1,440 / 3,600 for a sedan, ARMOR X full body 4,320 / 5,120 / 5,920", off.join(" | "));
    // A film that is out of stock is refused whatever else is asked, with a reference the customer can send on WhatsApp: no price, no prices to show, no payment.
    // "ultimate" is the retired name that old links still send for PRO PLUS.
    const asked = [...OUT_FILMS, ...(OUT_FILMS.includes("pro-plus") ? ["ultimate"] : [])], kept = [];
    for (const film of asked) for (const job of [{ body: "sedan", coverage: "full-body" }, { body: "large-suv", coverage: "custom", parts: [PART_KEYS[0]] }, { body: "suv", coverage: "full-front", payment: "online", email: "test@example.com", expectedPriceQar: 1 }]) {
      const no = await book({ film, ...job });
      if (no.status !== 409 || no.ok !== false || no.error !== "out_of_stock" || !/^PPF-[0-9A-Z]+$/.test(no.ref ?? "") || ["priceQar", "ppfPrices", "sadad", "payment"].some((key) => key in no)) kept.push(`${film} ${job.coverage}: ${JSON.stringify(no).slice(0, 200)}`);
    }
    check((!VTEK_OUT || ["pro", "matte"].every((film) => asked.includes(film))) && kept.length === 0, `the server refuses every film that is out of stock (${asked.join(", ") || "none today"}), each with a reference for WhatsApp`, kept.join(" | "));
  },

  // What is covered shows in gold the moment it is chosen; choosing a film shows the film.
  async look(b) {
    for (const [phone, x, y] of [[true, 120, 138], [false, 330, 380]]) {
      const name = phone ? "phone" : "desktop", p = await visit(b, { phone, at: "#quote" }); await on3d(p);
      await p.w.locator('[data-shape="large-suv"]').click();
      const button = p.w.locator('[class*="_look"]'), note = () => p.w.locator('[class*="_note"]').innerText();
      // The bonnet's own colour, from the page as it is drawn: gold is far redder than it is blue.
      const gold = async () => { await p.waitForTimeout(1600); const png = (await p.screenshot({ clip: { x, y, width: 4, height: 4 } })).toString("base64"); const [r, , bl] = await p.evaluate(async (src) => { const i = new Image(); i.src = "data:image/png;base64," + src; await i.decode(); const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d"); g.drawImage(i, 0, 0); return [...g.getImageData(1, 1, 1, 1).data]; }, png); return r - bl > 60; };
      check(!(await gold()), `${name}: a car opens in its own paint`);
      await p.pick("full-front"); check(await gold() && /Gold/.test(await note()), `${name}: Full Front turns the bonnet gold`, await note());
      const [other, finish] = VTEK_OUT ? ["armor-x", /Clear film/] : ["matte", /Satin/];
      await p.w.locator(`[data-film="${other}"] input`).check({ force: true }); check(!(await gold()) && finish.test(await note()), `${name}: choosing a film shows the film`, await note());
      await button.click(); check(await gold(), `${name}: the button shows the coverage again`);
      await button.click(); check(!(await gold()), `${name}: and the film again`);
      await p.go(); await p.w.locator("form").waitFor(); if (!phone) check(await gold(), `${name}: the form keeps the covered panels in view`);
      await p.fill({ car: "Patrol", pay: "handover" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor();
      check(/Covered\s+Front bumper, Bonnet, Front fenders, Headlights, Side mirrors/.test(await p.w.locator('[class*="_receipt"]').innerText()), `${name}: the receipt lists the covered panels`, await p.w.locator('[class*="_receipt"]').innerText());
      await p.end(`look ${name}`);
    }
  },

  // Nothing cut off, too small to tap or too small to read.
  async sizes(b) {
    const probe = (p) => p.evaluate(() => {
      const out = [], root = document.querySelector("dialog.ppf-sheet"), shown = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== "hidden" && !e.closest(".sr-only,[aria-hidden=true]");
      if (document.documentElement.scrollWidth > innerWidth) out.push("page scrolls sideways");
      for (const e of root.querySelectorAll("button,summary,select,input:not([type=radio],[type=checkbox])")) {
        if (!shown(e)) continue; const r = e.getBoundingClientRect(), n = (e.innerText || e.getAttribute("aria-label") || e.name || e.type).slice(0, 24);
        if (r.height < 43.5) out.push(`small ${n} ${Math.round(r.height)}`); if (r.left < -1 || r.right > innerWidth + 1) out.push(`off screen ${n}`); if (e.tagName === "BUTTON" && e.scrollWidth > e.clientWidth + 2) out.push(`text cut ${n}`);
      }
      const walk = document.createTreeWalker(root, 4); let n;
      while ((n = walk.nextNode())) if (n.data.trim() && shown(n.parentElement) && parseFloat(getComputedStyle(n.parentElement).fontSize) < 12) out.push(`tiny text ${n.data.slice(0, 20)}`);
      for (const card of root.querySelectorAll('label[class*="_card"]')) { const box = card.getBoundingClientRect(); for (const s of card.querySelectorAll("span")) { const q = document.createRange(); q.selectNodeContents(s); const x = q.getBoundingClientRect(); if (x.width && shown(s) && (x.right > box.right - 2 || x.left < box.left + 2)) out.push(`past card ${s.innerText}`); } }
      const bar = root.querySelector('[class*="_bar"]');
      if (bar) { const boxes = [...bar.children].map((c) => { const q = document.createRange(); q.selectNodeContents(c); return c.tagName === "P" ? q.getBoundingClientRect() : c.getBoundingClientRect(); }); boxes.forEach((a, i) => boxes.slice(i + 1).forEach((c) => { if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push("price bar overlaps"); })); if (boxes.some((x) => x.bottom > innerHeight + 1)) out.push("bar off screen"); }
      const tops = [...root.querySelectorAll('[class*="_top"] > *')].filter(shown).map((e) => { const q = document.createRange(); q.selectNodeContents(e); return e.tagName === "P" ? q.getBoundingClientRect() : e.getBoundingClientRect(); }); tops.forEach((a, i) => tops.slice(i + 1).forEach((c) => { if (a.width && c.width && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) out.push("top row overlaps"); }));
      return out;
    });
    const all = [[320, 568], [360, 640], [430, 932], [844, 390], [768, 1024], [905, 680], [1024, 768], [1280, 720], [1920, 1080]].flatMap(([w, h]) => ["en", "ar"].map((l) => [w, h, l]));
    const work = async () => { for (let next; (next = all.shift());) {
      const [w, h, l] = next, p = await visit(b, { l, at: "?coverage=custom#quote", viewport: { width: w, height: h }, isMobile: w < 900, hasTouch: w < 900 });
      const found = []; await p.waitForTimeout(500); found.push(...await probe(p));
      await p.w.locator('[data-shape="large-suv"]').click(); await p.w.getByRole("button", { name: T[l].panel }).first().click(); await p.waitForTimeout(150); found.push(...await probe(p));
      await p.pick("full-body"); found.push(...await probe(p)); await p.go(); await p.w.locator("form").waitFor(); await p.waitForTimeout(150); await p.submit(); found.push(...await probe(p));
      await p.fill({ car: "Patrol", pay: "handover" }); await p.submit(); await p.w.locator('[class*="_done"]').waitFor(); found.push(...await probe(p));
      check(found.length === 0, `${w}x${h} ${l}`, [...new Set(found)].join(" | ")); await p.end(`${w}x${h} ${l}`);
    } };
    await Promise.all(workers(3).map(work));
  },
};

const browser = await chromium.launch({ channel: "chrome", headless: true, args: GPU });
for (const [name, run] of Object.entries(groups)) {
  if (only && only !== name) continue;
  const began = Date.now(), before = failed;
  try { await run(browser); } catch (e) { check(false, `${name} stopped`, String(e).split("\n").slice(0, 3).join(" ")); }
  console.log(`${name}: ${failed === before ? "ok" : "FAILED"} (${Math.round((Date.now() - began) / 1000)} s)`);
}
await browser.close();
console.log(`${passed} checks passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
