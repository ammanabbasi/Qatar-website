/** The delivery being typed. Kept on the phone so a refresh or a call does not lose it. */

import type { ItemRow } from "@/lib/admin/services/products";
import { newKey } from "../api";
import { parseAmount } from "../format";
import { parseCount, typedAmount } from "../ui";
import { cmOf } from "./words";

export type CostMode = "each" | "line";
export type DraftLine = { id: number; qty: number; cost: string; batch: string; shelf: string; loose: string };
export type Draft = {
  /** The save key, stored too: tapping Save again after a lost answer must not receive twice. */
  key: string;
  mode: CostMode;
  lines: DraftLine[];
  supplier: string;
  invoice: string;
  /** Empty means today. */
  day: string;
  paid: "all" | "part" | "none";
  part: string;
  method: "cash" | "card" | "bank";
};

const STORE = "abk-admin-receive";

export const emptyDraft = (): Draft => ({ key: newKey(), mode: "each", lines: [], supplier: "", invoice: "", day: "", paid: "all", part: "", method: "cash" });
export const newLine = (id: number): DraftLine => ({ id, qty: 1, cost: "", batch: "", shelf: "", loose: "" });

export function loadDraft(items: Map<number, ItemRow>, add: number | null): Draft {
  let draft = emptyDraft();
  try {
    const kept = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as Draft | null;
    if (kept && Array.isArray(kept.lines)) draft = { ...draft, ...kept };
  } catch {
    // Nothing kept, or the browser does not allow keeping: start empty.
  }
  // A delivery kept by an older copy of this page has no loose metres.
  draft.lines = draft.lines.filter((l) => items.has(l.id)).map((l) => ({ ...newLine(l.id), ...l }));
  if (add !== null && items.has(add) && !draft.lines.some((l) => l.id === add)) draft.lines = [...draft.lines, newLine(add)];
  return draft;
}

export function keepDraft(draft: Draft | null): void {
  try {
    if (draft && (draft.lines.length || draft.supplier || draft.invoice)) sessionStorage.setItem(STORE, JSON.stringify(draft));
    else sessionStorage.removeItem(STORE);
  } catch {
    // Private browsing: the form still works, it just is not kept.
  }
}

/** What the whole line cost, in dirhams; null until it is typed properly. */
export function lineCost(line: DraftLine, mode: CostMode): number | null {
  const typed = parseAmount(line.cost);
  return typed === null ? null : mode === "each" ? typed * line.qty : typed;
}

/** Changing between "each" and "whole line" keeps the money the same, or empties the box when it cannot. */
export function switchMode(draft: Draft, mode: CostMode): Draft {
  if (mode === draft.mode) return draft;
  const lines = draft.lines.map((l) => {
    const typed = parseAmount(l.cost);
    if (typed === null) return { ...l, cost: "" };
    if (mode === "line") return { ...l, cost: typedAmount(typed * l.qty) };
    return { ...l, cost: typed % l.qty === 0 ? typedAmount(typed / l.qty) : "" };
  });
  return { ...draft, mode, lines };
}

/** How much is paid now; null when "part" is not a usable amount. */
export function paidNow(draft: Draft, totalDh: number): number | null {
  if (totalDh === 0 || draft.paid === "none") return 0;
  if (draft.paid === "all") return totalDh;
  const part = parseAmount(draft.part);
  return part !== null && part > 0 && part < totalDh ? part : null;
}

export const shelfOf = (line: DraftLine) => (line.shelf.trim() === "" ? null : parseCount(line.shelf));
export const looseOf = (line: DraftLine) => (line.loose.trim() === "" ? null : cmOf(line.loose));
