/**
 * People who asked for something on the website: "Enquire & Reserve" on an
 * item that is out, and cart orders sent on WhatsApp. Saved before WhatsApp
 * opens, so nobody is lost if the message is never sent.
 */

import { DISCOUNT_TIERS } from "@/lib/pricing";
import { logActivity, need, websiteCtx, type Ctx } from "../context";
import { db, tx, type Db } from "../db";
import { AppError, asObject, int, list, mobile, oneOf, optText, text } from "../input";
import { siteDiscount } from "../money";
import { upsertCustomer } from "./customers";
import { websiteDeliveryFee } from "./sales";

const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
function newRef(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return `${prefix}-${Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("")}`;
}

export type CartLeadLine = { variantId: number; slug: string; name: string; nameAr: string; size: string; sizeAr: string; qty: number; unitDh: number | null; /** Sold out when it was sent: the website left it out of the order and its total. */ out?: true };
export type CartLeadDetail = { lines: CartLeadLine[]; discountDh: number; deliveryDh: number | null; fulfilment: "delivery" | "pickup" | null; area: string | null; address: string | null; notes: string | null };

// ── from the website (public) ────────────────────────────────────────────

/** The website already checked the form; this checks it again and saves it. */
export async function saveReservation(raw: unknown): Promise<{ ref: string }> {
  const input = asObject(raw);
  const slug = text(input.slug, "the item", 120);
  const qty = int(input.qty, "the quantity", 1, 99);
  const name = text(input.name, "your name", 80);
  const number = mobile(input.mobile);
  const language = input.locale === "ar" ? "ar" : "en";
  return tx(async (client) => {
    const { rows } = await client.query<{ id: number }>(
      // A product without a price is shown by its own address: its first size stands for it.
      `SELECT v.id FROM variants v JOIN products p ON p.id = v.product_id WHERE (v.slug = $1 OR p.slug = $1) AND NOT v.archived AND NOT p.archived AND p.on_website
       ORDER BY v.slug = $1 DESC, v.position, v.id LIMIT 1`, [slug]);
    if (!rows[0]) throw new AppError("That item was not found.", "unknown_item");
    const ctx = await websiteCtx(client);
    const customerId = await upsertCustomer(client, ctx, { mobile: number, name, language, source: "website" });
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`lead:${customerId}`]);
    // Asked again for the same item: still one place in the queue. Messaged before, it is out again, so they wait for the next message.
    const open = await client.query<{ id: number; ref: string }>(
      "SELECT id, ref FROM leads WHERE kind = 'reserve' AND customer_id = $1 AND variant_id = $2 AND status IN ('new','messaged') LIMIT 1", [customerId, rows[0].id]);
    if (open.rows[0]) {
      await client.query("UPDATE leads SET qty = $2, name = $3, language = $4, updated_at = $5, status = 'new', messaged_at = NULL WHERE id = $1", [open.rows[0].id, qty, name, language, ctx.now]);
      return { ref: open.rows[0].ref };
    }
    const ref = newRef("RES");
    await client.query(
      "INSERT INTO leads (kind, ref, customer_id, name, mobile, language, variant_id, qty, at, updated_at) VALUES ('reserve',$1,$2,$3,$4,$5,$6,$7,$8,$8)",
      [ref, customerId, name, number, language, rows[0].id, qty, ctx.now],
    );
    return { ref };
  });
}

export async function saveCartLead(raw: unknown): Promise<{ ref: string }> {
  const input = asObject(raw);
  const name = text(input.name, "your name", 80);
  const number = mobile(input.mobile);
  const language = input.locale === "ar" ? "ar" : "en";
  const ref = typeof input.ref === "string" && /^ABK-[2-9A-HJKMNP-Z]{4}$/.test(input.ref) ? input.ref : newRef("ABK");
  const wanted = list(input.lines, "items", 60).map(asObject).map((l) => ({ slug: text(l.slug, "the item", 120), qty: int(l.qty, "the quantity", 1, 999) }));
  if (wanted.length === 0) throw new AppError("The cart is empty.");
  return tx(async (client) => {
    const { rows } = await client.query<{ id: number; slug: string; name_en: string; name_ar: string; size_en: string; size_ar: string; price_dh: number | null; out: boolean }>(
      `SELECT v.id, v.slug, p.name_en, p.name_ar, v.size_en, v.size_ar, v.price_dh,
         (v.counted_at IS NOT NULL AND v.on_hand < v.pack_base AND NOT p.coming_soon AND NOT p.special_order) AS out FROM variants v JOIN products p ON p.id = v.product_id
       WHERE v.slug = ANY($1) AND NOT v.archived AND NOT p.archived`, [wanted.map((w) => w.slug)]);
    const bySlug = new Map(rows.map((r) => [r.slug, r]));
    const lines = wanted.flatMap((w): CartLeadLine[] => {
      const v = bySlug.get(w.slug);
      return v ? [{ variantId: v.id, slug: v.slug, name: v.name_en, nameAr: v.name_ar, size: v.size_en, sizeAr: v.size_ar, qty: w.qty, unitDh: v.price_dh, ...(v.out ? { out: true as const } : {}) }] : [];
    });
    if (lines.length === 0) throw new AppError("The cart is empty.");
    // The same rules the website's cart shows; an item priced on request has no total yet.
    const sold = lines.filter((l) => !l.out);
    const priced = sold.length > 0 && sold.every((l) => l.unitDh !== null);
    const goods = sold.reduce((a, l) => a + (l.unitDh ?? 0) * l.qty, 0);
    const offer = siteDiscount(goods, DISCOUNT_TIERS)?.amountDh ?? 0;
    const fulfilment = input.fulfilment === "delivery" || input.fulfilment === "pickup" ? input.fulfilment : null;
    const deliveryDh = fulfilment === "delivery" ? websiteDeliveryFee(goods) : fulfilment === "pickup" ? 0 : null;
    const detail: CartLeadDetail = {
      lines, discountDh: offer, deliveryDh, fulfilment, area: optText(input.areaOther, 80) ?? optText(input.area, 80), address: optText(input.address, 300), notes: optText(input.notes, 500),
    };
    const total = priced ? goods - offer + (deliveryDh ?? 0) : null;
    const ctx = await websiteCtx(client);
    const customerId = await upsertCustomer(client, ctx, { mobile: number, name, language, source: "website" });
    await client.query("SELECT pg_advisory_xact_lock(hashtext($1))", [`lead:${customerId}`]);
    // Going back and sending the same cart again updates it.
    const open = await client.query<{ id: number }>("SELECT id FROM leads WHERE kind = 'cart' AND ref = $1 AND customer_id = $2 AND status IN ('new','messaged') LIMIT 1", [ref, customerId]);
    if (open.rows[0]) {
      await client.query("UPDATE leads SET detail = $2, total_dh = $3, name = $4, updated_at = $5 WHERE id = $1", [open.rows[0].id, JSON.stringify(detail), total, name, ctx.now]);
    } else {
      await client.query(
        "INSERT INTO leads (kind, ref, customer_id, name, mobile, language, detail, total_dh, at, updated_at) VALUES ('cart',$1,$2,$3,$4,$5,$6,$7,$8,$8)",
        [ref, customerId, name, number, language, JSON.stringify(detail), total, ctx.now],
      );
    }
    return { ref };
  });
}

// ── in the admin ─────────────────────────────────────────────────────────

export type WaitingPerson = {
  id: number; ref: string; name: string; mobile: string; language: "en" | "ar"; customer_id: number; variant_id: number; qty: number; status: "new" | "messaged"; at: string; messaged_at: string | null;
  item: string; item_ar: string; size: string; size_ar: string; image: string | null; slug: string; price_dh: number | null;
  /** The item is on the shelf now. */
  available: boolean;
};

/** Everyone waiting for an item, oldest first; items that are back in stock come first. */
export async function waitingList(ctx: Ctx, variantId: number | null = null): Promise<WaitingPerson[]> {
  need(ctx, "orders");
  const { rows } = await db.query<Omit<WaitingPerson, "at" | "messaged_at"> & { at: Date; messaged_at: Date | null }>(
    `SELECT l.id, l.ref, l.name, l.mobile, l.language, l.customer_id, l.variant_id, l.qty, l.status, l.at, l.messaged_at,
       p.name_en AS item, p.name_ar AS item_ar, v.size_en AS size, v.size_ar, p.images->>0 AS image, v.slug, v.price_dh,
       (v.counted_at IS NOT NULL AND v.on_hand >= v.pack_base) AS available
     FROM leads l JOIN variants v ON v.id = l.variant_id JOIN products p ON p.id = v.product_id
     WHERE l.kind = 'reserve' AND l.status IN ('new','messaged') AND ($1::int IS NULL OR l.variant_id = $1)
     ORDER BY available DESC, min(l.at) OVER (PARTITION BY l.variant_id), l.variant_id, l.at`,
    [variantId],
  );
  return rows.map((r) => ({ ...r, at: r.at.toISOString(), messaged_at: r.messaged_at?.toISOString() ?? null }));
}

export async function getLead(ctx: Ctx, id: number) {
  need(ctx, "orders");
  const { rows } = await db.query<{
    id: number; kind: "reserve" | "cart"; ref: string; customer_id: number; name: string; mobile: string; language: "en" | "ar"; variant_id: number | null; qty: number | null; detail: Partial<CartLeadDetail>;
    total_dh: number | null; status: "new" | "messaged" | "sold" | "closed"; messaged_at: Date | null; sale_id: number | null; closed_reason: string | null; note: string | null; at: Date;
    item: string | null; item_ar: string | null; size: string | null; size_ar: string | null; sale_no: string | null;
  }>(
    `SELECT l.id, l.kind, l.ref, l.customer_id, l.name, l.mobile, l.language, l.variant_id, l.qty, l.detail, l.total_dh, l.status, l.messaged_at, l.sale_id, l.closed_reason, l.note, l.at,
       p.name_en AS item, p.name_ar AS item_ar, v.size_en AS size, v.size_ar, s.no AS sale_no
     FROM leads l LEFT JOIN variants v ON v.id = l.variant_id LEFT JOIN products p ON p.id = v.product_id LEFT JOIN sales s ON s.id = l.sale_id WHERE l.id = $1`,
    [id],
  );
  return rows[0] ? { ...rows[0], at: rows[0].at.toISOString(), messaged_at: rows[0].messaged_at?.toISOString() ?? null } : null;
}

/** Tapped "Message on WhatsApp", closed without a sale, or opened again. */
export async function setLeadStatus(ctx: Ctx, raw: unknown) {
  need(ctx, "orders");
  const input = asObject(raw);
  const id = int(input.id, "the enquiry", 1);
  const status = oneOf(input.status, ["new", "messaged", "closed"] as const, "the status");
  const reason = optText(input.reason, 200);
  return tx(async (client: Db) => {
    const { rows } = await client.query<{ ref: string }>(
      `UPDATE leads SET status = $2, messaged_at = CASE WHEN $2 = 'messaged' THEN $3 ELSE messaged_at END, closed_reason = CASE WHEN $2 = 'closed' THEN $4 END, updated_at = $3
       WHERE id = $1 AND status <> 'sold' RETURNING ref`,
      [id, status, ctx.now, reason],
    );
    if (!rows[0]) throw new AppError("This one was already turned into a sale.", "already_sold");
    if (status === "closed") await logActivity(client, ctx, "Enquiry closed", rows[0].ref, reason ? { reason } : {});
    return { ok: true };
  });
}
