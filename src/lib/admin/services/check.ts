/**
 * Adds everything up a second way. The database already refuses entries that
 * do not balance; this proves it, on the Settings screen and in the tests.
 */

import { need, type Ctx } from "../context";
import { db } from "../db";

export type BookCheck = { name: string; ok: boolean; detail: string };

const CHECKS: { name: string; sql: string }[] = [
  { name: "Stock on hand equals its records", sql: "SELECT v.slug AS what FROM variants v LEFT JOIN stock_moves m ON m.variant_id = v.id GROUP BY v.id HAVING v.on_hand <> coalesce(sum(m.qty),0) OR v.stock_value_dh <> coalesce(sum(m.value_dh),0)" },
  { name: "Every stock record follows the one before", sql: "SELECT variant_id::text AS what FROM (SELECT variant_id, after_qty, sum(qty) OVER (PARTITION BY variant_id ORDER BY id) AS run FROM stock_moves) x WHERE after_qty <> run" },
  { name: "Every sale is paid to the dirham", sql: "SELECT s.no AS what FROM sales s LEFT JOIN payments p ON p.sale_id = s.id AND p.kind = 'sale' GROUP BY s.id HAVING s.total_dh <> coalesce(sum(p.amount_dh),0)" },
  { name: "Every receipt adds up", sql: "SELECT s.no AS what FROM sales s JOIN sale_lines l ON l.sale_id = s.id GROUP BY s.id HAVING s.total_dh <> sum(l.net_dh + l.tax_dh) + s.delivery_dh + s.delivery_tax_dh" },
  { name: "Every return was refunded to the dirham", sql: "SELECT r.no AS what FROM returns r LEFT JOIN payments p ON p.return_id = r.id AND p.kind = 'refund' GROUP BY r.id HAVING r.total_dh <> -coalesce(sum(p.amount_dh),0)" },
  { name: "Nothing was returned twice", sql: "SELECT l.id::text AS what FROM sale_lines l JOIN return_lines r ON r.sale_line_id = l.id GROUP BY l.id HAVING sum(r.qty) > l.qty OR sum(r.net_dh) > l.net_dh" },
  {
    name: "Cost of sold items equals the stock that left",
    sql: `SELECT l.id::text AS what FROM sale_lines l JOIN variants v ON v.id = l.variant_id JOIN stock_moves m ON m.sale_line_id = l.id AND m.reason = 'sale'
          WHERE l.cost_dh IS NOT NULL AND NOT EXISTS (SELECT 1 FROM stock_moves x WHERE x.variant_id = l.variant_id AND (x.after_qty < 0 OR x.reason = 'cost_set'))
          GROUP BY l.id HAVING l.cost_dh <> -sum(m.value_dh) AND sum(m.value_dh) <> 0 -- no value left with it: its cost was entered later`,
  },
  { name: "Returns never give back more cost than was sold", sql: "SELECT l.id::text AS what FROM sale_lines l JOIN return_lines r ON r.sale_line_id = l.id GROUP BY l.id HAVING coalesce(sum(r.cost_dh),0) > coalesce(l.cost_dh,0)" },
  { name: "Expenses equal the money paid for them", sql: "SELECT e.id::text AS what FROM expenses e LEFT JOIN payments p ON p.expense_id = e.id GROUP BY e.id HAVING coalesce(sum(p.amount_dh),0) <> CASE WHEN e.void_at IS NULL THEN -e.amount_dh ELSE 0 END" },
  { name: "Counted items are never below zero", sql: "SELECT slug AS what FROM variants WHERE counted_at IS NOT NULL AND on_hand < 0" },
];

export async function checkBooks(ctx: Ctx): Promise<BookCheck[]> {
  need(ctx, "settings");
  const out: BookCheck[] = [];
  for (const c of CHECKS) {
    const { rows } = await db.query<{ what: string }>(c.sql);
    out.push({ name: c.name, ok: rows.length === 0, detail: rows.length === 0 ? "" : rows.slice(0, 5).map((r) => r.what).join(", ") });
  }
  return out;
}
