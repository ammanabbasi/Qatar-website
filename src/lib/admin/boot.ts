/**
 * After a release starts: tables, the first copy of the products, the owner
 * account, orders that arrived meanwhile, photos, and then every website page
 * once, so visitors never see the prices the release was built with.
 * /api/health waits for this, so a release that can't reach the database never
 * replaces the running one, whose pages are right. The website itself answers
 * from the start either way.
 */

import { LAUNCH_OFFER_ENDS_AT, launchOfferOn } from "@/data/ppfInstall";
import { cataloguePages, visitPages } from "@/lib/catalogue/refresh";
import { forgetCatalogue } from "@/lib/catalogue";
import { setUpOwner } from "./auth";
import { ready, tx } from "./db";
import { websiteNeedsRefresh } from "./publish";
import { keepPhotosReady, photosWork } from "./services/media";
import { syncWebsiteOrders } from "./services/online";
import { seedProducts } from "./services/products";

const GIVE_UP_MS = 120_000;
const RETRY_MS = 30_000;
const PAGES_MS = 60_000;

type Boot = { started: number | null; database: boolean; done: boolean };
const boot: Boot = ((globalThis as { __abkBoot?: Boot }).__abkBoot ??= { started: null, database: false, done: false });

/** True once the pages are fresh, or there is nothing to wait for. With the database ready, slow pages are not waited for longer than two minutes. */
export function bootSettled(now = Date.now()): boolean {
  return boot.started === null || boot.done || (boot.database && now - boot.started > GIVE_UP_MS);
}

export function startAdmin(): void {
  if (boot.started !== null) return;
  boot.started = Date.now();
  void run(1);
}

/** Pages are made ahead of time, so the ones showing the launch offer are made again the moment it ends. A timer can't wait months: it looks once an hour. */
function watchOfferEnd(): void {
  if (!launchOfferOn()) return;
  setTimeout(() => (launchOfferOn() ? watchOfferEnd() : websiteNeedsRefresh()), Math.min(LAUNCH_OFFER_ENDS_AT - Date.now() + 1_000, 60 * 60_000)).unref?.();
}

async function run(attempt: number): Promise<void> {
  try {
    await ready();
    const seeded = await tx(async (client) => {
      await client.query("SELECT pg_advisory_xact_lock(hashtext('seed'))");
      return seedProducts(client);
    });
    if (seeded) console.info("[admin] products copied into the database");
    if ((await setUpOwner()) === "no_password_yet") console.info("[admin] no owner account yet: set ADMIN_FIRST_PASSWORD");
    await syncWebsiteOrders();
    await keepPhotosReady();
    if (await photosWork()) console.info("[admin] photos can be saved");
    boot.database = true;
    forgetCatalogue();
    const started = Date.now();
    const pages = await cataloguePages();
    // The first visit finds the page the release was built with and remakes it behind it. All of them at once take a while: visit until none answers with its old copy.
    await visitPages(pages);
    const second = await visitPages(pages);
    let old = second.old;
    while (old.length && Date.now() - started < PAGES_MS) {
      await new Promise((r) => setTimeout(r, 500));
      old = (await visitPages(old)).old;
    }
    boot.done = true;
    watchOfferEnd();
    console.info(`[admin] ready: ${pages.length} pages refreshed in ${Math.round((Date.now() - started) / 1000)} s${second.failed.length ? `, ${second.failed.length} failed` : ""}${old.length ? `, ${old.length} not new yet` : ""}`);
  } catch (err) {
    console.error(`[admin] start failed (try ${attempt}): ${err instanceof Error ? err.message : err}`);
    setTimeout(() => void run(attempt + 1), RETRY_MS).unref?.();
  }
}
