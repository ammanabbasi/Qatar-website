/** A half-done cash count. Kept on the phone so serving a customer does not lose it. */

export type CloseDraft = {
  day: string;
  /** The save key, kept too: tapping Close the day again after a lost answer must not close it twice. */
  key: string | null;
  /** What the drawer should have held when the cash was last counted. */
  expectedDh: number;
  opening: string;
  counted: string;
  /** How many of each note and coin. */
  pieces: Record<number, string>;
  takeOut: string;
  note: string;
};

const STORE = "abk-admin-close";

export const emptyCloseDraft = (day: string, expectedDh: number): CloseDraft => ({ day, key: null, expectedDh, opening: "", counted: "", pieces: {}, takeOut: "", note: "" });

const hasCount = (d: CloseDraft) => d.counted !== "" || Object.values(d.pieces).some(Boolean);

/** `moved`: cash has moved since the count was made, or it was saved after all, so the count was dropped. */
export function loadCloseDraft(day: string, expectedDh: number): { draft: CloseDraft; moved: boolean } {
  const empty = emptyCloseDraft(day, expectedDh);
  try {
    const kept = JSON.parse(sessionStorage.getItem(STORE) ?? "null") as CloseDraft | null;
    if (kept?.day === day) {
      const draft = { ...empty, ...kept };
      if (draft.expectedDh === expectedDh || !hasCount(draft)) return { draft, moved: false };
      return { draft: { ...empty, opening: draft.opening }, moved: true };
    }
  } catch {
    // Nothing kept, or the browser does not allow keeping: start empty.
  }
  return { draft: empty, moved: false };
}

export function keepCloseDraft(draft: CloseDraft | null): void {
  try {
    if (draft && (hasCount(draft) || draft.opening || draft.takeOut || draft.note)) sessionStorage.setItem(STORE, JSON.stringify(draft));
    else sessionStorage.removeItem(STORE);
  } catch {
    // Private browsing: the form still works, it just is not kept.
  }
}
