/**
 * The live catalogue: products, sizes, prices, photos and "in or out of
 * stock", managed in the admin and read by every website page.
 *
 *   const { products } = await getCatalogue();
 *
 * How a change reaches the website within a minute without a deploy:
 *  - every page that reads the catalogue is static and carries the "catalogue"
 *    tag plus a 60-second refresh;
 *  - saving in the admin marks the tag stale and visits the pages
 *    (src/lib/catalogue/refresh.ts), so the next visitor gets the new page.
 *
 * What happens when the database is down: getCatalogue throws, Next.js keeps
 * serving each page's last good copy, and WhatsApp ordering carries on. At
 * build time there is no database at all, so pages are first built from
 * src/data/products.ts and refreshed from the database before the new release
 * takes traffic (src/instrumentation.ts).
 *
 * Server only. Never put a stock number in here: "in" or "out" is all the
 * public may see.
 */

import { unstable_cache } from "next/cache";
import { LAUNCH_OFFER_ENDED_ON, PRICES_UPDATED_AT, launchOfferOn, type PpfPrices } from "@/data/ppfInstall";
import { PPF_PRICE_SEED } from "@/data/ppfPriceSeed";
import { PRODUCTS, type Product } from "@/data/products";
import { readCatalogueFromDb } from "./from-db";

export type Catalogue = {
  products: Product[];
  /** Installed PPF prices: VTEK's rows, which VORQN follows, and whether the VORQN launch offer is on right now. */
  ppfPrices: PpfPrices;
  /** The day one of them last changed, YYYY-MM-DD: "Prices updated …" on the website. */
  ppfPricesUpdated: string;
  /** "database" once the admin is the source; "code" at build time and without a database. */
  source: "database" | "code";
};

export const CATALOGUE_TAG = "catalogue";
const REFRESH_SECONDS = 60;
/** One database read serves every page rendered in this window. */
const MEMO_MS = 2_000;

/** What is read; the launch offer is asked again each time it is handed out, so no copy can outlive the offer. */
export type Stored = Omit<Catalogue, "ppfPrices"> & { ppfPrices: PpfPrices["rows"] };
const today = (c: Stored): Catalogue => {
  const launchOffer = launchOfferOn();
  return {
    ...c,
    ppfPrices: { rows: c.ppfPrices, launchOffer },
    ppfPricesUpdated: launchOffer || c.ppfPricesUpdated > LAUNCH_OFFER_ENDED_ON ? c.ppfPricesUpdated : LAUNCH_OFFER_ENDED_ON,
  };
};

const FROM_CODE: Stored = { products: PRODUCTS, ppfPrices: PPF_PRICE_SEED, ppfPricesUpdated: PRICES_UPDATED_AT, source: "code" };

type Memo = { at: number; value: Promise<Stored> } | null;
type Shared = { memo: Memo; last: Stored | null };
const shared: Shared = ((globalThis as { __abkCatalogue?: Shared }).__abkCatalogue ??= { memo: null, last: null });

/** The database is the source at runtime; the build and a fresh clone without one use the code. */
function usesDatabase(): boolean {
  return process.env.NEXT_PHASE !== "phase-production-build" && Boolean(process.env.DATABASE_URL?.trim());
}

/**
 * Ties the page being rendered to the "catalogue" tag and the 60-second
 * refresh. Only the tag matters: the data itself is read fresh, so a page is
 * never rebuilt from an older cached copy.
 */
const tagThisPage = unstable_cache(async () => true, ["catalogue-tag"], { tags: [CATALOGUE_TAG], revalidate: REFRESH_SECONDS });

function read(): Promise<Stored> {
  const now = Date.now();
  if (shared.memo && now - shared.memo.at < MEMO_MS) return shared.memo.value;
  const value = readCatalogueFromDb().then((c) => {
    shared.last = c;
    return c;
  });
  shared.memo = { at: now, value };
  value.catch(() => {
    if (shared.memo?.value === value) shared.memo = null; // try again on the next page
  });
  return value;
}

/** For pages and layouts. Throws when the database is down, which keeps the last good page up. */
export async function getCatalogue(): Promise<Catalogue> {
  await tagThisPage().catch(() => undefined); // outside a page (tests, scripts) there is nothing to tag
  return today(usesDatabase() ? await read() : FROM_CODE);
}

/**
 * For routes that answer a customer directly (checkout, saved cart orders,
 * the order page): never throws, falls back to the last catalogue read, then
 * to the one in the code.
 */
export async function getCatalogueNow(): Promise<Catalogue> {
  if (!usesDatabase()) return today(FROM_CODE);
  try {
    return today(await read());
  } catch (err) {
    console.error(`[catalogue] database not reachable, using the last copy: ${err instanceof Error ? err.message : err}`);
    return today(shared.last ?? FROM_CODE);
  }
}

/** After a save: the next read goes to the database. */
export function forgetCatalogue(): void {
  shared.memo = null;
}
