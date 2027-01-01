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
 * that answered with their old copy.
 */
export async function visitPages(paths: string[], first: string[] = []): Promise<{ visited: number; failed: string[]; old: string[] }> {
  const queue = [...new Set([...first, ...paths])];
  const failed: string[] = [];
  const old: string[] = [];
  let visited = 0;
  const worker = async () => {
    for (let path = queue.shift(); path !== undefined; path = queue.shift()) {
      try {
        const res = await fetch(`${localOrigin()}${path}`, { redirect: "manual", signal: AbortSignal.timeout(20_000), headers: { "user-agent": "abk-page-refresh" } });
        await res.arrayBuffer();
        if (res.status >= 500) failed.push(path);
        else visited++;
        if (res.headers.get("x-nextjs-cache") === "STALE") old.push(path);
      } catch {
        failed.push(path);
      }
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return { visited, failed, old };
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
