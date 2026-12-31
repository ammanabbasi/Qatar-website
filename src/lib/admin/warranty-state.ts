/** Whether a warranty covers the car today: one rule for the customer page, the warranty pages and new claims. */

export type WarrantyState = "valid" | "ended" | "cancelled" | "not_started";

export function warrantyState(w: { void_at: Date | null; starts_on: string; ends_on: string }, today: string): WarrantyState {
  if (w.void_at) return "cancelled";
  if (w.ends_on < today) return "ended"; // the last day itself is still covered
  return w.starts_on > today ? "not_started" : "valid";
}
