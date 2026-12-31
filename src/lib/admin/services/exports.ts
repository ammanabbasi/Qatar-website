/** The Excel files. Every sheet reads the same records as the screens. */

import { can, need, type Ctx } from "../context";
import { db } from "../db";
import { AppError, date } from "../input";
import { makeXlsx, type Cell, type Sheet } from "../xlsx";
import { campaignList } from "./campaigns";
import { OWES, SALE_OWNERS } from "./customers";
import { balances, byChannel, byPeriod, byProduct, figures, received } from "./reports";
import { listSuppliers } from "./suppliers";

const money = (dh: number | null): Cell => (dh === null ? null : { dh });
const day = (d: string | null): Cell => (d === null ? null : { day: d });
const cols = (...c: [string, number?][]) => c.map(([title, width]) => ({ title, width }));

export const CHANNEL_NAMES: Record<string, string> = { walkin: "Walk-in", whatsapp: "WhatsApp", wholesale: "Wholesale", online: "Website", ppf: "PPF jobs" };
export const METHOD_NAMES: Record<string, string> = { cash: "Cash", card: "Card", bank: "Bank transfer", sadad: "SADAD", account: "On account", exchange: "Exchange" };

export async function exportFile(ctx: Ctx, name: string, query: URLSearchParams): Promise<{ filename: string; bytes: Buffer }> {
  const from = query.get("from") ?? "";
  const to = query.get("to") ?? "";
  if (name === "money") return { filename: `ABK-money-${date(from, "the start")}-to-${date(to, "the end")}.xlsx`, bytes: makeXlsx(await moneySheets(ctx, from, to)) };
  if (name === "stock") return { filename: "ABK-stock.xlsx", bytes: makeXlsx([await stockSheet(ctx)]) };
  if (name === "customers") return { filename: "ABK-customers.xlsx", bytes: makeXlsx([await customerSheet(ctx)]) };
  if (name === "campaign") {
    const { people } = await campaignList(ctx, JSON.parse(query.get("filter") ?? "{}"));
    return {
      filename: "ABK-campaign-list.xlsx",
      bytes: makeXlsx([{
        name: "Said yes to marketing", columns: cols(["Name", 26], ["Mobile", 18], ["Language", 10], ["Last bought", 12], ["Spent (QAR)", 14], ["Said yes on", 12], ["How they told us", 26]),
        rows: people.map((p) => [p.name, p.mobile, p.language === "ar" ? "Arabic" : "English", day(p.last_bought), money(p.spent_dh), day(p.said_yes_on), p.said_yes_source]),
      }]),
    };
  }
  throw new AppError("That file does not exist.");
}

async function moneySheets(ctx: Ctx, from: string, to: string): Promise<Sheet[]> {
  need(ctx, "money");
  const [f, days, months, channels, products, paid, b, suppliers, sales, expenses, counts, owing] = await Promise.all([
    figures(ctx, from, to), byPeriod(ctx, from, to, "day"), byPeriod(ctx, from, to, "month"), byChannel(ctx, from, to), byProduct(ctx, from, to), received(ctx, from, to), balances(ctx), listSuppliers(ctx),
    db.query<{ no: string; day: string; channel: string; customer: string | null; mobile: string | null; subtotal_dh: number; discount_dh: number; delivery_dh: number; tax_dh: number; total_dh: number; cost_dh: number | null; methods: string | null; returned_dh: number; who: string }>(
      `SELECT s.no, s.day, s.channel, c.name AS customer, c.mobile, s.subtotal_dh, s.discount_dh, s.delivery_dh, s.tax_dh, s.total_dh, a.display_name AS who,
         (SELECT CASE WHEN bool_or(cost_dh IS NULL) THEN NULL ELSE sum(cost_dh)::bigint END FROM sale_lines WHERE sale_id = s.id) AS cost_dh,
         (SELECT string_agg(method || ' ' || trim(to_char(amount_dh / 100.0, 'FM999999990.00')), ', ' ORDER BY id) FROM payments WHERE sale_id = s.id AND kind = 'sale') AS methods,
         (SELECT coalesce(sum(total_dh),0)::bigint FROM returns WHERE sale_id = s.id) AS returned_dh
       FROM sales s JOIN accounts a ON a.id = s.created_by LEFT JOIN customers c ON c.id = s.customer_id WHERE s.day BETWEEN $1 AND $2 ORDER BY s.id`, [from, to]),
    db.query<{ day: string; category: string; amount_dh: number; method: string; paid_to: string | null; note: string | null; void_reason: string | null }>("SELECT day, category, amount_dh, method, paid_to, note, void_reason FROM expenses WHERE day BETWEEN $1 AND $2 ORDER BY day, id", [from, to]),
    db.query<{ day: string; expected_dh: number; counted_dh: number; difference_dh: number; taken_out_dh: number; note: string | null }>("SELECT day, expected_dh, counted_dh, difference_dh, taken_out_dh, note FROM cash_counts WHERE day BETWEEN $1 AND $2 ORDER BY id", [from, to]),
    db.query<{ name: string; mobile: string; owes_dh: number }>(`SELECT * FROM (SELECT c.name, c.mobile, ${OWES} AS owes_dh FROM customers c) x WHERE owes_dh <> 0 ORDER BY owes_dh DESC`),
  ]);
  const period = (rows: typeof days, title: string): Sheet => ({
    name: `By ${title.toLowerCase()}`, columns: cols([title, 12], ["Sales", 14], ["Cost of goods", 14], ["Gross profit", 14], ["Stock lost", 12], ["Expenses", 12], ["Cash over/short", 14], ["Net profit", 14]),
    rows: rows.map((r) => [title === "Day" ? day(r.period) : r.period, money(r.sales_dh), money(r.cost_dh), money(r.gross_dh), money(r.lost_dh), money(r.expenses_dh), money(r.cash_diff_dh), money(r.net_dh)]),
  });
  return [
    {
      name: "Summary", columns: cols(["", 34], ["QAR", 16]),
      rows: [
        ["From", day(from)], ["To", day(to)],
        ["Sales (after discount and returns, with delivery)", money(f.sales_dh)], ["Cost of goods", money(f.cost_dh)], ["Gross profit", money(f.gross_dh)], ["Damaged, used and missing stock", money(f.lost_dh)], ["Expenses", money(f.expenses_dh)],
        ["Cash over (or short) at day close", money(f.cash_diff_dh)], ["Net profit", money(f.net_dh)], ["", null],
        ["Discounts given", money(f.discount_dh)], ["Returned goods and delivery", money(f.returns_dh)], ["Tax collected", money(f.tax_dh)], ["Number of sales", f.sale_count], ["Number of returns", f.return_count],
        ["Sale lines with no cost entered", f.cost_missing], ["", null], ["Today: customers owe me", money(b.customers_owe_dh)], ["Today: I hold for customers", money(b.held_dh)], ["Today: I owe suppliers", money(b.suppliers_owed_dh)], ["Today: stock at cost", money(b.stock_value_dh)],
      ],
    },
    period(days, "Day"), period(months, "Month"),
    { name: "By type of sale", columns: cols(["Type of sale", 16], ["Sales made", 12], ["Sales", 14], ["Cost of goods", 14], ["Gross profit", 14]), rows: channels.map((c) => [CHANNEL_NAMES[c.channel] ?? c.channel, c.sale_count, money(c.sales_dh), money(c.cost_dh), money(c.gross_dh)]) },
    { name: "By product", columns: cols(["Product", 46], ["Quantity", 10], ["Sales", 14], ["Cost of goods", 14], ["Gross profit", 14], ["Cost missing", 12]), rows: products.map((p) => [p.item, p.qty, money(p.sales_dh), money(p.cost_dh), money(p.gross_dh), p.cost_missing ? "Yes" : ""]) },
    { name: "Money received", columns: cols(["How", 18], ["Received", 14], ["Given back", 14], ["Left", 14]), rows: paid.map((p) => [METHOD_NAMES[p.method] ?? p.method, money(p.in_dh), money(p.out_dh), money(p.in_dh - p.out_dh)]) },
    {
      name: "Sales", columns: cols(["Receipt", 10], ["Day", 12], ["Type of sale", 14], ["Customer", 24], ["Mobile", 16], ["Goods", 12], ["Discount", 12], ["Delivery", 12], ["Tax", 10], ["Total", 12], ["Cost", 12], ["Paid by", 30], ["Returned", 12], ["Saved by", 14]),
      rows: sales.rows.map((s) => [s.no, day(s.day), CHANNEL_NAMES[s.channel] ?? s.channel, s.customer, s.mobile, money(s.subtotal_dh), money(s.discount_dh), money(s.delivery_dh), money(s.tax_dh), money(s.total_dh), can(ctx, "costs") ? money(s.cost_dh) : null, s.methods, money(s.returned_dh), s.who]),
    },
    { name: "Expenses", columns: cols(["Day", 12], ["For", 20], ["Amount", 12], ["Paid by", 14], ["Paid to", 22], ["Note", 34], ["Cancelled because", 24]), rows: expenses.rows.map((e) => [day(e.day), e.category, money(e.amount_dh), METHOD_NAMES[e.method], e.paid_to, e.note, e.void_reason]) },
    { name: "Day close", columns: cols(["Day", 12], ["Expected", 12], ["Counted", 12], ["Over/short", 12], ["Taken out", 12], ["Note", 34]), rows: counts.rows.map((c) => [day(c.day), money(c.expected_dh), money(c.counted_dh), money(c.difference_dh), money(c.taken_out_dh), c.note]) },
    { name: "Customers owe", columns: cols(["Customer", 26], ["Mobile", 18], ["Owes (minus = I hold)", 20]), rows: owing.rows.map((c) => [c.name, c.mobile, money(c.owes_dh)]) },
    { name: "I owe suppliers", columns: cols(["Supplier", 26], ["Owed", 14]), rows: suppliers.filter((s) => s.owed_dh !== 0).map((s) => [s.name, money(s.owed_dh)]) },
  ];
}

async function stockSheet(ctx: Ctx): Promise<Sheet> {
  need(ctx, "costs");
  const { rows } = await db.query<{ name: string; size: string; brand: string; barcode: string | null; counted: boolean; on_hand: number; unit: string; pack_base: number; price_dh: number | null; value_dh: number; cost_known: boolean }>(
    `SELECT p.name_en AS name, v.size_en AS size, p.brand, v.barcode, v.counted_at IS NOT NULL AS counted, v.on_hand, v.unit, v.pack_base, v.price_dh, v.stock_value_dh AS value_dh, v.cost_known
     FROM variants v JOIN products p ON p.id = v.product_id WHERE NOT v.archived AND NOT p.archived ORDER BY p.position, v.position`);
  return {
    name: "Stock", columns: cols(["Product", 46], ["Size", 14], ["Brand", 12], ["Barcode", 18], ["Counted", 10], ["On hand", 10], ["Unit", 10], ["Price", 12], ["Stock at cost", 14]),
    rows: rows.map((r) => [r.name, r.size, r.brand, r.barcode, r.counted ? "Yes" : "Not yet", r.unit === "film" ? r.on_hand / 100 : r.on_hand, r.unit === "film" ? "metres" : "pieces", money(r.price_dh), r.cost_known ? money(r.value_dh) : null]),
  };
}

async function customerSheet(ctx: Ctx): Promise<Sheet> {
  need(ctx, "campaigns");
  const { rows } = await db.query<{ name: string; mobile: string; email: string | null; company: string | null; language: string; cars: string | null; spent_dh: number; last_day: string | null; owes_dh: number; allowed: boolean | null }>(
    `WITH owned AS NOT MATERIALIZED ${SALE_OWNERS}
     SELECT c.name, c.mobile, c.email, c.company, c.language, (SELECT string_agg(concat_ws(' ', plate, make, model, year), '; ') FROM cars WHERE customer_id = c.id) AS cars,
       (coalesce((SELECT sum(s.total_dh) FROM sales s JOIN owned o ON o.sale_id = s.id WHERE o.customer_id = c.id),0) - coalesce((SELECT sum(r.total_dh) FROM returns r JOIN owned o ON o.sale_id = r.sale_id WHERE o.customer_id = c.id),0))::bigint AS spent_dh,
       (SELECT max(s.day) FROM sales s JOIN owned o ON o.sale_id = s.id WHERE o.customer_id = c.id) AS last_day, ${OWES} AS owes_dh, (SELECT allowed FROM marketing_answers WHERE customer_id = c.id ORDER BY answered_on DESC, id DESC LIMIT 1) AS allowed
     FROM customers c ORDER BY c.id`);
  return {
    name: "Customers", columns: cols(["Name", 26], ["Mobile", 18], ["Email", 26], ["Company", 22], ["Language", 10], ["Cars", 34], ["Spent", 12], ["Last bought", 12], ["Owes", 12], ["Marketing", 14]),
    rows: rows.map((r) => [r.name, r.mobile, r.email, r.company, r.language === "ar" ? "Arabic" : "English", r.cars, money(r.spent_dh), day(r.last_day), money(r.owes_dh), r.allowed === null ? "Not asked" : r.allowed ? "Yes" : "No"]),
  };
}
