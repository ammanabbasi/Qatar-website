/**
 * Installed VTEK PPF prices the website starts from. Once the admin is in use
 * the live prices are in its database (src/lib/catalogue) and this table only
 * serves the build, a fresh clone and tests. Selling prices only: this repo is
 * public, so costs, installer fees and margins must never be added here.
 */

export type PpfPriceRow = {
  film: "pro" | "pro-plus" | "matte";
  coverage: "front-end" | "full-front" | "full-body";
  body: "sedan" | "suv" | "large-suv";
  priceQar: number;
};

const TABLE: Record<PpfPriceRow["film"], Record<PpfPriceRow["coverage"], [sedan: number, suv: number, largeSuv: number]>> = {
  pro: { "front-end": [1079, 1259, 1439], "full-front": [1919, 2279, 2639], "full-body": [4799, 5759, 6599] },
  "pro-plus": { "front-end": [1319, 1499, 1679], "full-front": [2279, 2759, 3119], "full-body": [5759, 6839, 7799] },
  matte: { "front-end": [1319, 1499, 1679], "full-front": [2279, 2759, 3119], "full-body": [5759, 6839, 7799] },
};

const BODIES = ["sedan", "suv", "large-suv"] as const;

export const PPF_PRICE_SEED: PpfPriceRow[] = (Object.keys(TABLE) as PpfPriceRow["film"][]).flatMap((film) =>
  (Object.keys(TABLE[film]) as PpfPriceRow["coverage"][]).flatMap((coverage) =>
    BODIES.map((body, i) => ({ film, coverage, body, priceQar: TABLE[film][coverage][i] })),
  ),
);
