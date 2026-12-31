/**
 * Customer lists for campaigns: filters and export only, nothing is sent.
 * A list holds only people whose latest answer to marketing was yes; the
 * others are counted, never named.
 */

import { CATEGORIES } from "@/data/products";
import { addMonths, need, shopDay, type Ctx } from "../context";
import { db } from "../db";
import { asObject, bool, int, list, optInt, optText, type Input } from "../input";
import { SALE_OWNERS } from "./customers";

export type CampaignFilter = {
  category: string | null;
  variantIds: number[];
  /** Their last purchase of it was more than this many months ago … */
  olderThanMonths: number | null;
  /** … or within the last this many months. */
  withinMonths: number | null;
  minSpentDh: number | null;
  wholesale: boolean;
  carMake: string | null;
  language: "en" | "ar" | null;
  /** A warranty of theirs ends within this many months. */
  warrantyEndsMonths: number | null;
};

export function readFilter(raw: unknown): CampaignFilter {
  const i: Input = asObject(raw);
  return {
    category: typeof i.category === "string" && ([...CATEGORIES, "ppf"] as string[]).includes(i.category) ? i.category : null,
    variantIds: list(i.variantIds ?? [], "items", 50).map((v) => int(v, "the item", 1)),
    olderThanMonths: optInt(i.olderThanMonths, "the number of months", 1, 240),
    withinMonths: optInt(i.withinMonths, "the number of months", 1, 240),
    minSpentDh: optInt(i.minSpentDh, "the amount"),
    wholesale: bool(i.wholesale),
    carMake: optText(i.carMake, 60),
    language: i.language === "en" || i.language === "ar" ? i.language : null,
    warrantyEndsMonths: optInt(i.warrantyEndsMonths, "the number of months", 1, 240),
  };
}

export type CampaignPerson = { id: number; name: string; mobile: string; language: "en" | "ar"; last_bought: string | null; spent_dh: number; said_yes_on: string; said_yes_source: string };

export async function campaignList(ctx: Ctx, raw: unknown): Promise<{ people: CampaignPerson[]; withoutPermission: number }> {
  need(ctx, "campaigns");
  const f = readFilter(raw);
  const today = shopDay(ctx.now);
  // "Bought" counts what they kept: a line returned in full does not make someone a buyer.
  const { rows } = await db.query<CampaignPerson & { allowed: boolean | null }>(
    `WITH owned AS NOT MATERIALIZED ${SALE_OWNERS},
     bought AS (
       SELECT o.customer_id, max(s.day) AS last_bought
       FROM sale_lines l JOIN sales s ON s.id = l.sale_id JOIN owned o ON o.sale_id = s.id LEFT JOIN variants v ON v.id = l.variant_id LEFT JOIN products p ON p.id = v.product_id
       WHERE l.qty > coalesce((SELECT sum(r.qty) FROM return_lines r WHERE r.sale_line_id = l.id), 0)
         AND ($1::text IS NULL OR p.category = $1 OR ($1 = 'ppf' AND l.kind = 'ppf'))
         AND (cardinality($2::int[]) = 0 OR l.variant_id = ANY($2))
       GROUP BY o.customer_id)
     SELECT c.id, c.name, c.mobile, c.language, b.last_bought, m.allowed, m.answered_on AS said_yes_on, m.source AS said_yes_source,
       (coalesce((SELECT sum(s.total_dh) FROM sales s JOIN owned o ON o.sale_id = s.id WHERE o.customer_id = c.id),0) - coalesce((SELECT sum(r.total_dh) FROM returns r JOIN owned o ON o.sale_id = r.sale_id WHERE o.customer_id = c.id),0))::bigint AS spent_dh
     FROM customers c LEFT JOIN bought b ON b.customer_id = c.id
       LEFT JOIN LATERAL (SELECT allowed, answered_on, source FROM marketing_answers WHERE customer_id = c.id ORDER BY answered_on DESC, id DESC LIMIT 1) m ON true
     WHERE (NOT $3 OR b.customer_id IS NOT NULL)
       AND ($4::date IS NULL OR b.last_bought < $4) AND ($5::date IS NULL OR b.last_bought >= $5)
       AND (NOT $6 OR c.wholesale) AND ($7::text IS NULL OR EXISTS (SELECT 1 FROM cars k WHERE k.customer_id = c.id AND k.make ILIKE $7))
       AND ($8::text IS NULL OR c.language = $8)
       AND ($9::date IS NULL OR EXISTS (SELECT 1 FROM warranties w WHERE w.customer_id = c.id AND w.void_at IS NULL AND w.ends_on BETWEEN $10 AND $9))
     ORDER BY b.last_bought DESC NULLS LAST, c.id`,
    [
      f.category, f.variantIds, f.category !== null || f.variantIds.length > 0 || f.olderThanMonths !== null || f.withinMonths !== null,
      f.olderThanMonths === null ? null : addMonths(today, -f.olderThanMonths), f.withinMonths === null ? null : addMonths(today, -f.withinMonths),
      f.wholesale, f.carMake ? `%${f.carMake.replace(/[%_\\]/g, "\\$&")}%` : null, f.language, f.warrantyEndsMonths === null ? null : addMonths(today, f.warrantyEndsMonths), today,
    ],
  );
  const match = rows.filter((r) => f.minSpentDh === null || r.spent_dh >= f.minSpentDh);
  return {
    people: match.filter((r) => r.allowed === true).map((r): CampaignPerson => ({ id: r.id, name: r.name, mobile: r.mobile, language: r.language, last_bought: r.last_bought, spent_dh: r.spent_dh, said_yes_on: r.said_yes_on, said_yes_source: r.said_yes_source })),
    withoutPermission: match.filter((r) => r.allowed !== true).length,
  };
}
