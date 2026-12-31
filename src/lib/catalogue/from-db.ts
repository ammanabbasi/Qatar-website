/** Turns the admin's product tables into the `Product` shape the website has always used. */

import { db } from "@/lib/admin/db";
import { dhToQar } from "@/lib/admin/money";
import { formatQar } from "@/lib/pricing";
import { PRICES_UPDATED_AT } from "@/data/ppfInstall";
import type { PpfPriceRow } from "@/data/ppfPriceSeed";
import type { BrandKey, CategoryKey, LocalizedText, Product, ProductVariant, StockState, UseKey } from "@/data/products";
import type { Catalogue } from "./index";

/** The parts of a product that have no column of their own. */
export type ProductExtra = Pick<Product, "featured" | "highlight" | "volumesMl" | "rank" | "officialUrl" | "packaging"> & {
  /** Without the "Price" row, which is written from the real price below. */
  specs?: NonNullable<Product["specs"]>;
};

type ProductRow = {
  id: number; slug: string; brand: string; category: string; use_key: string | null;
  name_en: string; name_ar: string; short_en: string; short_ar: string; long_en: string; long_ar: string;
  images: string[]; audience: Product["audience"]; coming_soon: boolean; special_order: boolean; extra: ProductExtra; content_updated_on: string | null;
};
type VariantRow = {
  product_id: number; key: string; slug: string; size_en: string; size_ar: string; price_dh: number | null; original_price_dh: number | null; badge: LocalizedText | null;
  // Only ever a yes or no: the count itself never leaves the admin.
  counted: boolean; available: boolean;
};

const PRICE_LABEL: LocalizedText = { en: "Price", ar: "السعر" };

function priceText(dh: number): LocalizedText {
  return { en: formatQar(dhToQar(dh), "en"), ar: formatQar(dhToQar(dh), "ar") };
}

function stockState(v: VariantRow): { stock?: StockState } {
  return v.counted ? { stock: v.available ? "in" : "out" } : {};
}

export function toProduct(p: ProductRow, variants: VariantRow[]): Product {
  const { specs = [], ...extra } = p.extra;
  const product: Product = {
    slug: p.slug,
    brand: p.brand as BrandKey,
    category: p.category as CategoryKey,
    ...(p.use_key ? { use: p.use_key as UseKey } : {}),
    name: { en: p.name_en, ar: p.name_ar },
    shortDesc: { en: p.short_en, ar: p.short_ar },
    longDesc: { en: p.long_en, ar: p.long_ar },
    images: p.images,
    audience: p.audience,
    ...(p.coming_soon ? { comingSoon: true } : {}),
    ...(p.special_order ? { specialOrder: true } : {}),
    ...(p.content_updated_on ? { updatedAt: p.content_updated_on } : {}),
    ...extra,
  };
  const priced = variants.filter((v) => v.price_dh !== null);
  // The website's size picker needs a price on every size. One priced size out of several stays a size, so its own
  // price, stock and link (cart lines carry the size's slug) are never taken for another size's.
  if (priced.length > 1 || (priced.length === 1 && priced[0].slug !== p.slug)) {
    product.variants = priced.map((v): ProductVariant => ({
      id: v.key,
      slug: v.slug,
      size: { en: v.size_en, ar: v.size_ar },
      priceQar: dhToQar(v.price_dh!),
      price: priceText(v.price_dh!),
      ...(v.original_price_dh !== null ? { originalPriceQar: dhToQar(v.original_price_dh), originalPrice: priceText(v.original_price_dh) } : {}),
      ...(v.badge ? { badge: v.badge } : {}),
      ...stockState(v),
    }));
    const from = priceText(Math.min(...priced.map((v) => v.price_dh!)));
    product.priceQar = Math.min(...product.variants.map((v) => v.priceQar));
    product.price = priced.length === 1 ? from : { en: `From ${from.en}`, ar: `من ${from.ar}` };
    product.specs = [
      {
        label: PRICE_LABEL,
        value: {
          en: product.variants.map((v) => `${v.size.en}: ${v.price.en}`).join(" | "),
          ar: product.variants.map((v) => `${v.size.ar}: ${v.price.ar}`).join(" | "),
        },
      },
      ...specs,
    ];
    // The product as a whole is out only when every size is.
    if (product.variants.every((v) => v.stock === "out")) product.stock = "out";
    else if (product.variants.some((v) => v.stock === "in")) product.stock = "in";
    return product;
  }
  const only = priced[0] ?? variants[0];
  if (only?.price_dh != null) {
    const now = priceText(only.price_dh);
    const was = only.original_price_dh !== null ? priceText(only.original_price_dh) : null;
    product.priceQar = dhToQar(only.price_dh);
    product.price = now;
    if (was) {
      product.originalPriceQar = dhToQar(only.original_price_dh!);
      product.originalPrice = was;
    }
    product.specs = [
      { label: PRICE_LABEL, value: was ? { en: `${now.en} (Was ${was.en})`, ar: `${now.ar} (سابقاً ${was.ar})` } : now },
      ...specs,
    ];
  } else if (specs.length) product.specs = specs;
  // Several sizes, none with a price: out only when every size is.
  const marks = (priced.length ? [only] : variants).map((v) => stockState(v).stock);
  if (marks.some((m) => m === "in")) product.stock = "in";
  else if (marks.length > 0 && marks.every((m) => m === "out")) product.stock = "out";
  return product;
}

/** Products taken off the website: their pages have to be visited too, or the old page (price and buy button) waits there for one more visitor. */
export async function hiddenProductSlugs(): Promise<string[]> {
  const { rows } = await db.query<{ slug: string }>("SELECT slug FROM products WHERE archived OR NOT on_website ORDER BY id");
  return rows.map((r) => r.slug);
}

export async function readCatalogueFromDb(): Promise<Catalogue> {
  const [products, variants, ppf] = await Promise.all([
    db.query<ProductRow>(
      `SELECT id, slug, brand, category, use_key, name_en, name_ar, short_en, short_ar, long_en, long_ar, images, audience, coming_soon, special_order, extra, content_updated_on
       FROM products WHERE on_website AND NOT archived ORDER BY position, id`,
    ),
    db.query<VariantRow>(
      `SELECT v.product_id, v.key, v.slug, v.size_en, v.size_ar, v.price_dh, v.original_price_dh, v.badge, v.counted_at IS NOT NULL AS counted, v.on_hand >= v.pack_base AS available
       FROM variants v JOIN products p ON p.id = v.product_id WHERE p.on_website AND NOT p.archived AND NOT v.archived ORDER BY v.product_id, v.position, v.id`,
    ),
    // The first list, filled from the code, was saved by nobody: it keeps the date it has in the code.
    db.query<{ film: string; coverage: string; body: string; price_dh: number; changed: string | null }>(
      "SELECT film, coverage, body, price_dh, CASE WHEN updated_by IS NOT NULL THEN to_char(updated_at, 'YYYY-MM-DD') END AS changed FROM ppf_prices",
    ),
  ]);
  if (products.rows.length === 0) throw new Error("the product list in the database is empty");
  const sizes = new Map<number, VariantRow[]>();
  for (const v of variants.rows) sizes.set(v.product_id, [...(sizes.get(v.product_id) ?? []), v]);
  return {
    products: products.rows.map((p) => toProduct(p, sizes.get(p.id) ?? [])),
    ppfPrices: ppf.rows.map((r) => ({ film: r.film, coverage: r.coverage, body: r.body, priceQar: dhToQar(r.price_dh) }) as PpfPriceRow),
    ppfPricesUpdated: [PRICES_UPDATED_AT, ...ppf.rows.flatMap((r) => r.changed ?? [])].sort().at(-1)!,
    source: "database",
  };
}
