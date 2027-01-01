/** Products, sizes, prices and photos: what the website shows and what the Sell screen finds. */

import { launchOfferOn, presetPriceList } from "@/data/ppfInstall";
import { PPF_PRICE_SEED, type PpfPriceRow } from "@/data/ppfPriceSeed";
import { BRANDS, CATEGORIES, CATEGORY_USES, PRODUCTS, type CategoryKey, type Product } from "@/data/products";
import type { ProductExtra } from "@/lib/catalogue/from-db";
import { can, logActivity, need, shopDay, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, bool, int, list, oneOf, optInt, optText, text } from "../input";
import { dhToQar, formatDh, latinDigits, qarToDh } from "../money";
import { formatStock } from "./ledger";
import { getPrivate, getSetting, setPrivate } from "./settings";

/** VORQN is left out of the website's filter list, but the shop will stock it. */
export const ALL_BRANDS: string[] = [...new Set([...BRANDS, "VORQN"])];

/** One master roll of PPF is 15 m. Roll length can be changed per item before its first count. */
const PPF_ROLL_CM = 1500;
const TINT_ROLL_CM = 3000;

/** Copies the products in the code into the database, once. After that the admin is the source. */
export async function seedProducts(client: Db): Promise<boolean> {
  if (await getPrivate<boolean>(client, "productsSeeded")) return false;
  for (const [i, p] of PRODUCTS.entries()) await insertSeed(client, p, i);
  for (const r of PPF_PRICE_SEED) {
    await client.query("INSERT INTO ppf_prices (film, coverage, body, price_dh) VALUES ($1,$2,$3,$4) ON CONFLICT DO NOTHING", [r.film, r.coverage, r.body, qarToDh(r.priceQar)]);
  }
  await setPrivate(client, "productsSeeded", true);
  return true;
}

async function insertSeed(client: Db, p: Product, position: number): Promise<void> {
  const extra: ProductExtra = {
    ...(p.featured ? { featured: true } : {}),
    ...(p.highlight ? { highlight: p.highlight } : {}),
    ...(p.volumesMl ? { volumesMl: p.volumesMl } : {}),
    ...(p.rank !== undefined ? { rank: p.rank } : {}),
    ...(p.officialUrl ? { officialUrl: p.officialUrl } : {}),
    ...(p.packaging ? { packaging: p.packaging } : {}),
    ...(p.specs ? { specs: p.specs.filter((s) => s.label.en !== "Price") } : {}),
  };
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO products (slug, position, brand, category, use_key, name_en, name_ar, short_en, short_ar, long_en, long_ar, images, audience, coming_soon, special_order, extra, content_updated_on)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
    [
      p.slug, position, p.brand, p.category, p.use ?? null, p.name.en, p.name.ar, p.shortDesc.en, p.shortDesc.ar, p.longDesc.en, p.longDesc.ar,
      JSON.stringify(p.images), p.audience, p.comingSoon ?? false, p.specialOrder ?? false, JSON.stringify(extra), p.updatedAt ?? null,
    ],
  );
  const film = p.use === "ppf-film" || p.use === "window-tint";
  const sizes = p.variants ?? [
    { id: "one", slug: p.slug, size: { en: "", ar: "" }, priceQar: p.priceQar, originalPriceQar: p.originalPriceQar, badge: undefined },
  ];
  for (const [i, v] of sizes.entries()) {
    await client.query(
      `INSERT INTO variants (product_id, position, key, slug, size_en, size_ar, price_dh, original_price_dh, badge, unit, pack_base) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [
        rows[0].id, i, v.id, v.slug, v.size.en, v.size.ar, v.priceQar === undefined ? null : qarToDh(v.priceQar), v.originalPriceQar === undefined ? null : qarToDh(v.originalPriceQar),
        v.badge ? JSON.stringify(v.badge) : null, film ? "film" : "piece", film ? (p.use === "ppf-film" ? PPF_ROLL_CM : TINT_ROLL_CM) : 1,
      ],
    );
  }
}

// ── lists ────────────────────────────────────────────────────────────────

export type ItemRow = {
  id: number;
  product_id: number;
  name: string;
  name_ar: string;
  size: string;
  brand: string;
  category: string;
  image: string | null;
  price_dh: number | null;
  barcode: string | null;
  unit: "piece" | "film";
  pack_base: number;
  counted: boolean;
  /** Stock in words ("3", "2 rolls + 4.5 m"); null until counted. */
  stock: string | null;
  packs: number;
  on_hand: number;
  low: boolean;
  low_level: number | null;
  waiting: number;
  coming_soon: boolean;
  special_order: boolean;
  on_website: boolean;
  avg_cost_dh: number | null;
  value_dh: number | null;
  cost_known: boolean;
  /** Past sales and film cuts of it whose cost nobody has entered. */
  no_cost_sales: number;
  slug: string;
};

type ItemSql = Omit<ItemRow, "stock" | "packs" | "low" | "avg_cost_dh"> & { stock_value_dh: number; last_cost_dh: number | null };

const ANY_ITEM = `
  SELECT v.id, v.product_id, p.name_en AS name, p.name_ar, v.size_en AS size, p.brand, p.category, p.images->>0 AS image, v.price_dh, v.barcode, v.unit, v.pack_base,
    v.counted_at IS NOT NULL AS counted, v.on_hand, v.low_level, v.stock_value_dh, v.stock_value_dh AS value_dh, v.cost_known, v.last_cost_dh, v.slug,
    p.coming_soon, p.special_order, p.on_website,
    (SELECT count(*) FROM leads l WHERE l.variant_id = v.id AND l.kind = 'reserve' AND l.status = 'new')::int AS waiting,
    ((SELECT count(*) FROM sale_lines l WHERE l.variant_id = v.id AND l.kind = 'product' AND l.cost_dh IS NULL
        AND l.qty > coalesce((SELECT sum(r.qty) FROM return_lines r WHERE r.sale_line_id = l.id),0) AND NOT EXISTS (SELECT 1 FROM shortages h WHERE h.sale_line_id = l.id AND h.status = 'open'))
     + (SELECT count(*) FROM job_film f WHERE f.variant_id = v.id AND f.cost_dh IS NULL AND f.back_move_id IS NULL))::int AS no_cost_sales
  FROM variants v JOIN products p ON p.id = v.product_id`;

const ITEM = `${ANY_ITEM}
  WHERE NOT v.archived AND NOT p.archived`;

function toItem(ctx: Ctx, lowDefault: number) {
  const costs = can(ctx, "costs");
  return ({ stock_value_dh, last_cost_dh, ...r }: ItemSql): ItemRow => {
    const packs = Math.floor(r.on_hand / r.pack_base);
    return {
      ...r,
      stock: r.counted ? formatStock(r, r.on_hand) : null,
      packs,
      low: r.counted && packs <= (r.low_level ?? lowDefault),
      value_dh: costs ? stock_value_dh : null,
      no_cost_sales: costs ? r.no_cost_sales : 0,
      avg_cost_dh: costs ? (r.cost_known && r.on_hand > 0 ? Math.round((stock_value_dh * r.pack_base) / r.on_hand) : last_cost_dh) : null,
    };
  };
}

/** Everything the shop sells, for the Stock list and for searching on the Sell screen without waiting. */
export async function listItems(ctx: Ctx): Promise<ItemRow[]> {
  if (!can(ctx, "sell")) need(ctx, "stock.view");
  const low = await getSetting(db, "lowStock");
  const { rows } = await db.query<ItemSql>(`${ITEM} ORDER BY p.position, p.id, v.position, v.id`);
  return rows.map(toItem(ctx, low));
}

export async function getItem(ctx: Ctx, id: number): Promise<ItemRow | null> {
  need(ctx, "stock.view");
  const low = await getSetting(db, "lowStock");
  const { rows } = await db.query<ItemSql>(`${ITEM} AND v.id = $1`, [id]);
  return rows[0] ? toItem(ctx, low)(rows[0]) : null;
}

/** A removed size or a stopped product: only for reading its stock and history. */
export async function getRemovedItem(ctx: Ctx, id: number): Promise<ItemRow | null> {
  need(ctx, "stock.view");
  const low = await getSetting(db, "lowStock");
  const { rows } = await db.query<ItemSql>(`${ANY_ITEM} WHERE v.id = $1 AND (v.archived OR p.archived)`, [id]);
  return rows[0] ? toItem(ctx, low)(rows[0]) : null;
}

/** Products the shop stopped selling, so one can be sold again. */
export async function listStopped(ctx: Ctx): Promise<{ id: number; name: string; image: string | null }[]> {
  need(ctx, "products");
  const { rows } = await db.query<{ id: number; name: string; image: string | null }>("SELECT id, name_en AS name, images->>0 AS image FROM products WHERE archived ORDER BY name_en");
  return rows;
}

/**
 * The website's size picker needs a price on every size, and a cart line
 * without one would be taken for another size. So: a price on all, or on none
 * ("price on request").
 */
function samePricing(prices: (number | null)[], message: string): void {
  if (prices.some((p) => p === null) && prices.some((p) => p !== null)) throw new AppError(message, "mixed_prices");
}

/** Ties a scanned code to an item, so the next scan finds it. */
export async function saveBarcode(ctx: Ctx, raw: unknown) {
  need(ctx, "stock.change");
  const input = asObject(raw);
  const id = int(input.variantId, "the item", 1);
  const code = input.barcode === null || input.barcode === "" ? null : cleanBarcode(input.barcode);
  return tx(async (client) => {
    if (code) {
      const clash = await client.query<{ name: string }>("SELECT p.name_en AS name FROM variants v JOIN products p ON p.id = v.product_id WHERE v.barcode = $1 AND v.id <> $2", [code, id]);
      if (clash.rows[0]) throw new AppError(`That barcode already belongs to ${clash.rows[0].name}.`, "exists");
    }
    const { rowCount } = await client.query("UPDATE variants SET barcode = $2 WHERE id = $1", [id, code]);
    if (!rowCount) throw new AppError("That item was not found.", "unknown_item");
    return { ok: true };
  });
}

function cleanBarcode(value: unknown): string {
  const code = latinDigits(typeof value === "string" ? value : "").trim();
  if (!/^[\x21-\x7e]{3,64}$/.test(code)) throw new AppError("That barcode could not be read. Please scan it again.");
  return code;
}

// ── adding and editing ───────────────────────────────────────────────────

export async function getProduct(ctx: Ctx, id: number) {
  need(ctx, "products");
  const { rows } = await db.query<{
    id: number; slug: string; brand: string; category: CategoryKey; use_key: string | null; name_en: string; name_ar: string; short_en: string; short_ar: string; long_en: string; long_ar: string;
    images: string[]; coming_soon: boolean; special_order: boolean; on_website: boolean; archived: boolean; extra: ProductExtra;
  }>("SELECT id, slug, brand, category, use_key, name_en, name_ar, short_en, short_ar, long_en, long_ar, images, coming_soon, special_order, on_website, archived, extra FROM products WHERE id = $1", [id]);
  if (!rows[0]) return null;
  const sizes = await db.query<{
    id: number; key: string; slug: string; size_en: string; size_ar: string; price_dh: number | null; original_price_dh: number | null; barcode: string | null; unit: "piece" | "film"; pack_base: number;
    low_level: number | null; counted: boolean; on_hand: number; archived: boolean;
  }>(
    `SELECT id, key, slug, size_en, size_ar, price_dh, original_price_dh, barcode, unit, pack_base, low_level, counted_at IS NOT NULL AS counted, on_hand, archived
     FROM variants WHERE product_id = $1 ORDER BY archived, position, id`,
    [id],
  );
  return { ...rows[0], sizes: sizes.rows };
}
export type ProductView = NonNullable<Awaited<ReturnType<typeof getProduct>>>;

function slugify(name: string): string {
  return name.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80);
}

async function freeSlug(client: Db, wanted: string): Promise<string> {
  const base = slugify(wanted) || "item";
  for (let n = 1; ; n++) {
    const slug = n === 1 ? base : `${base}-${n}`;
    const { rows } = await client.query("SELECT 1 FROM products WHERE slug = $1 UNION ALL SELECT 1 FROM variants WHERE slug = $1", [slug]);
    if (!rows[0]) return slug;
  }
}

function photoPath(value: unknown): string {
  // Photos already on the site, or ones uploaded here. Never an outside address.
  if (typeof value !== "string" || !/^\/(products|media)\/[A-Za-z0-9/_. -]+\.(webp|jpg|jpeg|png|avif)$/i.test(value) || value.includes("..")) throw new AppError("A photo could not be saved. Please add it again.");
  return value;
}

/**
 * Adds or changes a product with its sizes. The web address never changes
 * once made (Google and customers have it), and a size with history is
 * hidden, not deleted.
 */
export async function saveProduct(ctx: Ctx, raw: unknown) {
  need(ctx, "products");
  const input = asObject(raw);
  const id = optInt(input.id, "the product", 1);
  const nameEn = text(input.nameEn, "the name", 160);
  const nameAr = optText(input.nameAr, 160) ?? nameEn;
  const category = oneOf(input.category, CATEGORIES, "a category");
  const uses = CATEGORY_USES[category] as readonly string[];
  const use = uses.length ? oneOf(input.use ?? uses[0], uses, "the type") : null;
  const brand = oneOf(input.brand, ALL_BRANDS, "a brand");
  const images = list(input.images ?? [], "photos", 12).map(photoPath);
  const onWebsite = bool(input.onWebsite);
  const comingSoon = bool(input.comingSoon);
  const specialOrder = bool(input.specialOrder);
  if (onWebsite && images.length === 0) throw new AppError("Add a photo before showing this product on the website.");
  const sizes = list(input.sizes, "sizes", 20).map(asObject);
  if (sizes.length === 0) throw new AppError("Add at least one size.");
  const film = use === "ppf-film" || use === "window-tint";

  return tx(async (client) => {
    let productId = id;
    let slug: string;
    if (productId === null) {
      // A second tap after a lost answer finds the first one instead of adding it twice.
      await client.query("SELECT pg_advisory_xact_lock(hashtext('new-product'))");
      const same = await client.query<{ id: number; archived: boolean }>("SELECT id, archived FROM products WHERE lower(name_en) = lower($1) LIMIT 1", [nameEn]);
      if (same.rows[0]) throw new AppError(`${nameEn} is already ${same.rows[0].archived ? "in your list of stopped products" : "in your products"}. Give this one another name, or open that one.`, "exists", { productId: same.rows[0].id });
      slug = await freeSlug(client, nameEn);
      const pos = await client.query<{ n: number }>("SELECT coalesce(max(position),0) + 1 AS n FROM products");
      const { rows } = await client.query<{ id: number }>(
        `INSERT INTO products (slug, position, brand, category, use_key, name_en, name_ar, content_updated_on) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
        [slug, pos.rows[0].n, brand, category, use, nameEn, nameAr, shopDay(ctx.now)],
      );
      productId = rows[0].id;
    } else {
      const { rows } = await client.query<{ slug: string }>("SELECT slug FROM products WHERE id = $1 FOR UPDATE", [productId]);
      if (!rows[0]) throw new AppError("That product was not found.");
      slug = rows[0].slug;
    }
    const wording = [nameEn, nameAr, optText(input.shortEn, 600) ?? "", optText(input.shortAr, 600) ?? "", optText(input.longEn, 8000) ?? "", optText(input.longAr, 8000) ?? "", JSON.stringify(images)];
    await client.query(
      `UPDATE products SET brand=$2, category=$3, use_key=$4, coming_soon=$5, special_order=$6, on_website=$7, archived=$8, updated_at=$9,
         content_updated_on = CASE WHEN (name_en, name_ar, short_en, short_ar, long_en, long_ar, images) IS DISTINCT FROM ($10::text,$11::text,$12::text,$13::text,$14::text,$15::text,$16::jsonb) THEN $17::date ELSE content_updated_on END,
         name_en=$10, name_ar=$11, short_en=$12, short_ar=$13, long_en=$14, long_ar=$15, images=$16::jsonb
       WHERE id = $1`,
      [productId, brand, category, use, comingSoon, specialOrder, onWebsite, bool(input.archived), ctx.now, ...wording, shopDay(ctx.now)],
    );

    const { rows: existing } = await client.query<{ id: number; slug: string; key: string; counted_at: Date | null; on_hand: number; pack_base: number; price_dh: number | null }>(
      "SELECT id, slug, key, counted_at, on_hand, pack_base, price_dh FROM variants WHERE product_id = $1 FOR UPDATE", [productId]);
    const kept = new Set<number>();
    const prices: string[] = [];
    if (onWebsite) samePricing(sizes.map((s) => optInt(s.priceDh, "the price", 1)), "Give every size a price, or leave them all empty. The website cannot show a mix.");
    for (const [i, s] of sizes.entries()) {
      const vid = optInt(s.id, "the size", 1);
      const sizeEn = sizes.length > 1 ? text(s.sizeEn, "a name for each size", 60) : (optText(s.sizeEn, 60) ?? "");
      const sizeAr = optText(s.sizeAr, 60) ?? sizeEn;
      const price = optInt(s.priceDh, "the price", 1);
      const was = optInt(s.originalPriceDh, "the old price");
      if (was !== null && (price === null || was <= price)) throw new AppError("The old price must be higher than the price now.");
      const barcode = s.barcode === null || s.barcode === undefined || s.barcode === "" ? null : cleanBarcode(s.barcode);
      if (barcode) {
        const clash = await client.query<{ name: string }>("SELECT p.name_en AS name FROM variants v JOIN products p ON p.id = v.product_id WHERE v.barcode = $1 AND v.id IS DISTINCT FROM $2", [barcode, vid]);
        if (clash.rows[0]) throw new AppError(`Barcode ${barcode} already belongs to ${clash.rows[0].name}.`, "exists");
      }
      const low = optInt(s.lowLevel, "the low-stock level", 0, 100_000);
      const rollCm = film ? (optInt(s.rollCm, "the roll length", 10, 100_000) ?? (use === "ppf-film" ? PPF_ROLL_CM : TINT_ROLL_CM)) : 1;
      if (vid !== null) {
        const old = existing.find((e) => e.id === vid);
        if (!old) throw new AppError("That size was not found.");
        if (rollCm !== old.pack_base) {
          const used = await client.query("SELECT 1 FROM stock_moves WHERE variant_id = $1 LIMIT 1", [vid]);
          if (used.rows[0]) throw new AppError("The roll length cannot change once the item has stock records.");
        }
        await client.query(
          `UPDATE variants SET position=$2, size_en=$3, size_ar=$4, price_dh=$5, original_price_dh=$6, barcode=$7, low_level=$8, unit=$9, pack_base=$10, archived=false WHERE id=$1`,
          [vid, i, sizeEn, sizeAr, price, was, barcode, low, film ? "film" : "piece", rollCm],
        );
        kept.add(vid);
        if (old.price_dh !== price) prices.push(`${sizeEn || nameEn}: ${old.price_dh === null ? "no price" : formatDh(old.price_dh)} → ${price === null ? "no price" : formatDh(price)}`);
      } else {
        const own = existing.length === 0 && i === 0 ? slug : await freeSlug(client, `${slug}-${sizeEn || i + 1}`);
        let key = slugify(sizeEn) || "one";
        while ((await client.query("SELECT 1 FROM variants WHERE product_id = $1 AND key = $2", [productId, key])).rows[0]) key += "-2";
        const { rows } = await client.query<{ id: number }>(
          `INSERT INTO variants (product_id, position, key, slug, size_en, size_ar, price_dh, original_price_dh, barcode, low_level, unit, pack_base) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
          [productId, i, key, own, sizeEn, sizeAr, price, was, barcode, low, film ? "film" : "piece", rollCm],
        );
        kept.add(rows[0].id);
      }
    }
    for (const e of existing) {
      if (kept.has(e.id)) continue;
      if (e.on_hand !== 0) throw new AppError("A size that still has stock cannot be removed. Count it to zero first.", "has_stock");
      if (e.slug === slug && kept.size > 0) throw new AppError("The first size carries the product's web address and cannot be removed. Rename it instead.");
      await client.query("UPDATE variants SET archived = true, barcode = NULL WHERE id = $1", [e.id]);
    }
    ctx.websiteChanged = true;
    await logActivity(client, ctx, id === null ? "Product added" : "Product changed", nameEn, prices.length ? { prices } : {});
    return { id: productId, slug };
  });
}

/** Changes one price from the item page, without opening the whole product. */
export async function setPrice(ctx: Ctx, raw: unknown) {
  need(ctx, "products");
  const input = asObject(raw);
  const id = int(input.variantId, "the item", 1);
  const price = optInt(input.priceDh, "the price", 1);
  return tx(async (client) => {
    const { rows } = await client.query<{ old: number | null; name: string; product_id: number }>(
      `UPDATE variants v SET price_dh = $2, original_price_dh = CASE WHEN v.original_price_dh > $2 THEN v.original_price_dh END
       FROM variants o JOIN products p ON p.id = o.product_id WHERE v.id = $1 AND o.id = v.id RETURNING o.price_dh AS old, p.name_en AS name, p.id AS product_id`,
      [id, price],
    );
    if (!rows[0]) throw new AppError("That item was not found.", "unknown_item");
    const all = await client.query<{ price_dh: number | null }>("SELECT v.price_dh FROM variants v JOIN products p ON p.id = v.product_id WHERE p.id = $1 AND p.on_website AND NOT v.archived", [rows[0].product_id]);
    samePricing(all.rows.map((r) => r.price_dh), "Every size needs a price, or none of them. Open “Edit product” to change them together.");
    ctx.websiteChanged = true;
    await logActivity(client, ctx, "Price changed", rows[0].name, { from: rows[0].old === null ? "no price" : formatDh(rows[0].old), to: price === null ? "no price" : formatDh(price) });
    return { ok: true };
  });
}

// ── installed PPF prices ─────────────────────────────────────────────────

export async function listPpfPrices(ctx: Ctx) {
  need(ctx, "products");
  const { rows } = await db.query<{ film: string; coverage: string; body: string; price_dh: number }>("SELECT film, coverage, body, price_dh FROM ppf_prices ORDER BY film, coverage, body");
  return rows;
}

/** What each package costs today in every film we fit, for the job form: VORQN shares VTEK's rows, less its launch offer. */
export async function listJobPrices(ctx: Ctx) {
  const rows = (await listPpfPrices(ctx)).map((r) => ({ ...r, priceQar: dhToQar(r.price_dh) }) as PpfPriceRow);
  return presetPriceList({ rows, launchOffer: launchOfferOn(ctx.now.getTime()) })
    .map(({ film, coverage, body, priceQar, regularQar }) => ({ film, coverage, body, price_dh: qarToDh(priceQar), regular_dh: qarToDh(regularQar) }));
}

export async function savePpfPrices(ctx: Ctx, raw: unknown) {
  need(ctx, "products");
  const rows = list(asObject(raw).prices, "prices", 100).map(asObject).map((r) => ({
    film: text(r.film, "the film", 20), coverage: text(r.coverage, "the coverage", 20), body: text(r.body, "the car size", 20), priceDh: int(r.priceDh, "the price", 100),
  }));
  return tx(async (client) => {
    const changed: string[] = [];
    for (const r of rows) {
      // Whole riyals: the website rounds the online discount on these to whole riyals.
      if (r.priceDh % 100 !== 0) throw new AppError("PPF prices are in whole riyals.");
      const res = await client.query("UPDATE ppf_prices SET price_dh = $4, updated_at = $5, updated_by = $6 WHERE film = $1 AND coverage = $2 AND body = $3 AND price_dh <> $4", [r.film, r.coverage, r.body, r.priceDh, ctx.now, ctx.accountId]);
      if (res.rowCount) changed.push(`${r.film} ${r.coverage} ${r.body}: ${formatDh(r.priceDh)}`);
    }
    if (changed.length) {
      ctx.websiteChanged = true;
      await logActivity(client, ctx, "PPF prices changed", null, { changed });
    }
    return { changed: changed.length };
  });
}
