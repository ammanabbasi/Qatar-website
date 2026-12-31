/** Turns one line of the activity log into a sentence the owner can read. */

import { CHANNEL, fullDay, METHOD, mobileLabel } from "@/components/admin/format";

export type Entry = { id: number; at: string; who: string; action: string; subject: string | null; detail: Record<string, unknown> };

const STEP: Record<string, string> = { new: "to prepare", ready: "ready", done: "handed over", closed: "closed" };

export function sentence({ action, subject, detail }: Omit<Entry, "id" | "at" | "who">): string {
  // A customer without a name is listed by mobile.
  const s = mobileLabel(subject ?? "");
  const d = (key: string) => (typeof detail[key] === "string" || typeof detail[key] === "number" ? String(detail[key]) : "");
  const list = (key: string) => (Array.isArray(detail[key]) ? (detail[key] as unknown[]).map(String).join(", ") : "");
  const by = d("method") ? `, ${(METHOD[d("method")] ?? d("method")).toLowerCase()}` : "";
  /** Adds a reason or note only when there is one. */
  const and = (text: string) => (text ? `. ${text}` : "");

  switch (action) {
    case "Sale": return `Sale ${s}, ${d("total")}${d("channel") ? `, ${CHANNEL[d("channel")] ?? d("channel")}` : ""}`;
    case "Quote": return `Quote ${s}, ${d("total")}`;
    case "Return": return `Return ${s} on sale ${d("sale")}, ${d("refund")}${and(list("items"))}${and(d("reason"))}`;
    case "Exchange": return `Exchange ${s} on sale ${d("sale")}${and(list("items"))}${and(d("reason"))}`;
    case "Sale cancelled": return `Cancelled sale ${d("sale")}, ${d("refund")}${and(d("reason"))}`;
    case "Expense": return `Expense: ${s}, ${d("amount")}${by}`;
    case "Expense cancelled": return `Cancelled an expense: ${s}, ${d("amount")}${and(d("reason"))}`;
    case "Supplier paid": return `Paid ${s} ${d("amount")}${by}`;
    case "Day closed": return `Closed the day ${/^\d{4}-\d{2}-\d{2}$/.test(s) ? fullDay(s) : s}. Counted ${d("counted")}, difference ${d("difference")}`;
    case "Cash put in": return `Put ${d("amount")} into the drawer${and(d("why"))}`;
    case "Cash taken out": return `Took ${d("amount")} out of the drawer${and(d("why"))}`;
    case "Account payment": return `${s} paid ${d("amount")} towards what they owe${by}`;
    case "Paid in advance": return `${s} paid ${d("amount")} in advance${by}`;
    case "Advance paid back": return `Gave ${s} back ${d("amount")}${by}${and(d("reason"))}`;
    case "Customer added": return `Added customer ${s}${d("credit") ? `, may owe up to ${d("credit")}` : ""}`;
    case "Customer changed": return `Changed customer ${s}${d("credit") ? `, may owe up to ${d("credit")}` : ""}`;
    case "Product added": return `Added product ${s}${and(list("prices"))}`;
    case "Product changed": return `Changed product ${s}${and(list("prices"))}`;
    case "Price changed": return `Price of ${s} changed from ${d("from")} to ${d("to")}`;
    case "PPF prices changed": return `Changed PPF prices${and(list("changed"))}`;
    case "Stock received": return `Received stock ${s}, ${d("total")}`;
    case "First count": return `Counted ${s} for the first time: ${d("counted")}`;
    case "Stock count": return `Counted ${s}: ${d("counted")}, difference ${d("difference")}`;
    case "Damaged stock": return `Damaged: ${d("quantity")} of ${s}${and(d("note"))}`;
    case "Used in the shop": return `Used in the shop: ${d("quantity")} of ${s}${and(d("note"))}`;
    case "Cost entered": return `Entered the cost of ${s}: ${d("cost")}`;
    case "Stock set aside for a paid order": return `Set aside ${d("item")} for paid order ${s}`;
    case "Paid order is short of stock": return `Paid order ${s} is short of stock${and(list("items"))}`;
    case "Order status": return `Website order marked ${STEP[d("step")] ?? d("step")}`;
    case "Payment checked": return `Checked a website payment${and(d("note"))}`;
    case "Paid online": return `Paid on the website: order ${s}, ${d("amount")}`;
    case "Enquiry closed": return `Took ${s} off the list${and(d("reason"))}`;
    case "PPF booking from the website": return `New PPF booking ${s} from the website`;
    case "PPF job": return `Saved PPF job ${s}, ${d("title")}`;
    case "Film used": return `Film used on ${s}: ${d("length")} of ${d("film")}`;
    case "PPF job finished": return `Finished PPF job ${s}, ${d("price")}`;
    case "PPF job cancelled": return `Cancelled PPF job ${s}${and(d("reason"))}`;
    case "Warranty": return `Warranty ${s} made${d("until") ? `, until ${fullDay(d("until"))}` : ""}`;
    case "Warranty cancelled": return `Cancelled warranty ${s}${and(d("reason"))}`;
    case "Claim": return `Claim ${s} on warranty ${d("warranty")}`;
    case "Claim closed": return `Claim ${s} closed: ${d("result")}`;
    case "Settings changed": return "Changed the shop settings";
    case "Backup downloaded": return "Downloaded a backup";
    case "Password changed": return "Changed the password";
    case "Password reset from Railway": return "Password reset from Railway";
    case "Signed out everywhere": return "Signed out on every device";
    case "New private link": return "Made a new private link";
    case "Owner account made": return "Owner account made";
    // Something newer than this list still shows, in the server's own words.
    default: return s ? `${action}: ${s}` : action;
  }
}
