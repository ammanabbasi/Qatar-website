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
  pro: { "front-end": [899, 1049, 1199], "full-front": [1599, 1899, 2199], "full-body": [3999, 4799, 5499] },
  "pro-plus": { "front-end": [1099, 1249, 1399], "full-front": [1899, 2299, 2599], "full-body": [4799, 5699, 6499] },
  matte: { "front-end": [1099, 1249, 1399], "full-front": [1899, 2299, 2599], "full-body": [4799, 5699, 6499] },
};

const BODIES = ["sedan", "suv", "large-suv"] as const;

export const PPF_PRICE_SEED: PpfPriceRow[] = (Object.keys(TABLE) as PpfPriceRow["film"][]).flatMap((film) =>
  (Object.keys(TABLE[film]) as PpfPriceRow["coverage"][]).flatMap((coverage) =>
    BODIES.map((body, i) => ({ film, coverage, body, priceQar: TABLE[film][coverage][i] })),
  ),
);
