import type { Ctx } from "@/lib/admin/context";
import { getQuote, listQuotes } from "@/lib/admin/services/sales";

/**
 * customerPage() has no quotes. The quote list carries only the customer's
 * name (or mobile), so rows with that name are checked one by one by id.
 */
export async function quotesOf(ctx: Ctx, customer: { id: number; name: string; mobile: string }) {
  const label = customer.name || customer.mobile;
  const named = (await listQuotes(ctx)).filter((q) => q.customer === label);
  const full = await Promise.all(named.map((q) => getQuote(ctx, q.id)));
  return named.filter((_, i) => full[i]?.customer_id === customer.id);
}
