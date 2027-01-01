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
  pro: { "front-end": [1000, 1100, 1300], "full-front": [1800, 2100, 2500], "full-body": [4500, 5400, 6200] },
  "pro-plus": { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
  matte: { "front-end": [1200, 1400, 1500], "full-front": [2100, 2600, 2900], "full-body": [5400, 6400, 7400] },
};

const BODIES = ["sedan", "suv", "large-suv"] as const;

export const PPF_PRICE_SEED: PpfPriceRow[] = (Object.keys(TABLE) as PpfPriceRow["film"][]).flatMap((film) =>
  (Object.keys(TABLE[film]) as PpfPriceRow["coverage"][]).flatMap((coverage) =>
    BODIES.map((body, i) => ({ film, coverage, body, priceQar: TABLE[film][coverage][i] })),
  ),
);
