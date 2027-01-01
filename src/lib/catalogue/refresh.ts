/**
 * Brings website pages up to date after something changed in the admin, and
 * after a new release starts. Runs on the server that serves the pages.
 */

import { hiddenProductSlugs } from "./from-db";
import { getCatalogueNow } from "./index";

/** Pages rendered at the same time while refreshing: gentle enough to serve visitors meanwhile. */
const PARALLEL = 3;

function localOrigin(): string {
  return `http://127.0.0.1:${process.env.PORT?.trim() || "3000"}`;
}

/** Every page that shows products, or did, most looked-at first. */
export async function cataloguePages(): Promise<string[]> {
  const { products, source } = await getCatalogueNow();
  const hidden = source === "database" ? await hiddenProductSlugs().catch(() => []) : [];
  const { ARTICLES } = await import("@/data/articles");
  const { BRAND_LANDING_PAGES, CATEGORY_LANDING_PAGES } = await import("@/data/categoriesAndBrands");
  const paths = [
    "",
    "/b2c/products",
    ...products.map((p) => `/b2c/products/${p.slug}`),
    ...hidden.map((slug) => `/b2c/products/${slug}`),
    ...CATEGORY_LANDING_PAGES.map((c) => `/b2c/categories/${c.slug}`),
    ...BRAND_LANDING_PAGES.map((b) => `/b2c/brands/${b.slug}`),
    "/b2c/cart",
    "/b2c/ppf-installation",
    ...ARTICLES.map((a) => `/b2c/blog/${a.slug}`),
    "/b2c/blog",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/b2b/become-a-dealer",
    "/b2c/ppf-installation/uae",
  ];
  return [...paths.flatMap((p) => [`/en${p}`, `/ar${p}`]), "/llms.txt", "/llms-full.txt", "/sitemap.xml"];
}

/**
 * Visits each page once: a page marked stale answers with its old copy and
 * rebuilds itself behind it, so the next visitor gets the new one. `first`
 * goes ahead of the rest (the product just changed). `old` lists the pages
 * that answered with their old copy, `kept` those whose copy still counts as
 * fresh.
 */
export async function visitPages(paths: string[], first: string[] = []): Promise<{ failed: string[]; old: string[]; kept: string[] }> {
  const queue = [...new Set([...first, ...paths])];
  const failed: string[] = [];
  const old: string[] = [];
  const kept: string[] = [];
  const worker = async () => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      try {
        const res = await fetch(`${localOrigin()}${path}`, { redirect: "manual", signal: AbortSignal.timeout(20_000), headers: { "user-agent": "abk-page-refresh" } });
        await res.arrayBuffer();
        const copy = res.headers.get("x-nextjs-cache");
        if (res.status >= 500) failed.push(path);
        else if (copy === "STALE") old.push(path);
        else if (copy === "HIT") kept.push(path);
      } catch {
        failed.push(path);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return { failed, old, kept };
}

/**
 * After a start: visits every page until this server has made it again. A copy
 * over a minute old is remade by its first visit. A younger one still counts
 * as fresh, even one the release was built with, so that page is asked for
 * until it is a minute old. A page that fails gets one more try. `left` lists
 * the pages that were not new within `limit` milliseconds.
 */
export async function remakePages(paths: string[], limit: number): Promise<{ failed: string[]; left: string[] }> {
  const until = Date.now() + limit;
  const remade = new Set<string>();
  const failedOnce = new Set<string>();
  const failed: string[] = [];
  let left = paths;
  for (;;) {
    const round = await visitPages(left);
    for (const path of round.old) remade.add(path);
    left = [...round.old, ...round.kept.filter((path) => !remade.has(path))];
    for (const path of round.failed) {
      (failedOnce.has(path) ? failed : left).push(path);
      failedOnce.add(path);
    }
    if (!left.length || Date.now() > until) return { failed, left };
    await new Promise((resolve) => setTimeout(resolve, 1_000));
  }
}

type Shared = { running: Promise<void> | null; again: string[] | null };
const shared: Shared = ((globalThis as { __abkRefresh?: Shared }).__abkRefresh ??= { running: null, again: null });

/**
 * Refreshes every catalogue page in the background. Saves that arrive while it
 * runs are folded into one more round, so ten quick edits don't start ten.
 */
export function refreshWebsite(first: string[] = []): Promise<void> {
  if (shared.running) {
    shared.again = [...(shared.again ?? []), ...first];
    return shared.running;
  }
  shared.running = (async () => {
    let ahead: string[] | null = first;
    while (ahead) {
      shared.again = null;
      const { failed } = await visitPages(await cataloguePages(), ahead);
      if (failed.length) console.error(`[catalogue] ${failed.length} page(s) not refreshed yet: ${failed.slice(0, 5).join(", ")}`);
      ahead = shared.again;
    }
  })()
    .catch((err: unknown) => console.error(`[catalogue] refresh failed: ${err instanceof Error ? err.message : err}`))
    .finally(() => {
      shared.running = null;
    });
  return shared.running;
}
