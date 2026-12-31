/** How the shop says where money came from. */

export const PAID_FROM: Record<string, string> = { cash: "Cash from the drawer", card: "Card", bank: "Bank transfer" };

export type PaidBy = "cash" | "card" | "bank";

export const PAID_BY: { value: PaidBy; label: string; hint?: string }[] = [
  { value: "cash", label: "Cash", hint: "From the drawer" },
  { value: "card", label: "Card" },
  { value: "bank", label: "Bank" },
];
