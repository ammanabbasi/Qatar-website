/**
 * After a release starts: tables, the first copy of the products, the owner
 * account, orders that arrived meanwhile, photos, and then every website page
 * once, so visitors never see the prices the release was built with.
 * /api/health waits for this, but not for long: a slow or missing database
 * must never keep the website down.
 */

import { cataloguePages, visitPages } from "@/lib/catalogue/refresh";
import { forgetCatalogue } from "@/lib/catalogue";
import { setUpOwner } from "./auth";
import { ready, tx } from "./db";
import { keepPhotosReady } from "./services/media";
import { syncWebsiteOrders } from "./services/online";
import { seedProducts } from "./services/products";

const GIVE_UP_MS = 120_000;
const RETRY_MS = 30_000;

type Boot = { started: number | null; done: boolean };
const boot: Boot = ((globalThis as { __abkBoot?: Boot }).__abkBoot ??= { started: null, done: false });

/** True once the pages are fresh, there is nothing to wait for, or waiting has gone on long enough. */
export function bootSettled(now = Date.now()): boolean {
  return boot.started === null || boot.done || now - boot.started > GIVE_UP_MS;
}

export function startAdmin(): void {
  if (boot.started !== null) return;
  boot.started = Date.now();
  void run(1);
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
    forgetCatalogue();
    const started = Date.now();
    const pages = await cataloguePages();
    // The first visit finds the page the release was built with and remakes it; the second makes sure it is done.
    await visitPages(pages);
    const { failed } = await visitPages(pages);
    boot.done = true;
    console.info(`[admin] ready: ${pages.length} pages refreshed in ${Math.round((Date.now() - started) / 1000)} s${failed.length ? `, ${failed.length} failed` : ""}`);
  } catch (err) {
    console.error(`[admin] start failed (try ${attempt}): ${err instanceof Error ? err.message : err}`);
    setTimeout(() => void run(attempt + 1), RETRY_MS).unref?.();
  }
}
