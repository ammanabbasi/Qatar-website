/**
 * What each kind of account may do. Every action and every page names the
 * permission it needs and the server checks it (src/lib/admin/ops.ts), so
 * adding staff later means adding accounts, not rebuilding screens.
 *
 * A staff account sells and looks up customers; it never sees costs, profit
 * or reports. Costs are removed on the server, not hidden on the screen.
 */

export const PERMISSIONS = [
  "sell", // make sales and quotes, see prices and whether an item is in stock
  "returns", // take back goods and refund money
  "prices", // change a price or give a discount while selling
  "customers", // look up, add and edit customers and their cars
  "orders", // website orders, PPF bookings, reservations
  "stock.view", // stock on hand and history, without costs
  "stock.change", // receive, count, write off
  "products", // add and edit products and their website prices
  "costs", // what items cost, stock value and profit per sale
  "money", // expenses, reports, suppliers, day close, exports
  "warranties", // warranties and claims
  "campaigns", // customer lists and export
  "settings", // settings, activity log, backup, devices
] as const;

export type Permission = (typeof PERMISSIONS)[number];
export type Role = "owner" | "staff" | "system";

const STAFF: readonly Permission[] = ["sell", "customers", "orders", "stock.view", "warranties"];

export function allowed(role: Role, permission: Permission): boolean {
  if (role === "owner" || role === "system") return true;
  return role === "staff" && STAFF.includes(permission);
}
