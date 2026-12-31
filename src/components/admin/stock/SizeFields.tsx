"use client";

/** The fields that belong to one size. A one-size product uses them without the size names. */

import { latinDigits } from "../format";
import { Button, CountField, MoneyField, TextField } from "../ui";
import type { SizeDraft } from "./productDraft";

type Props = { size: SizeDraft; onChange: (size: SizeDraft) => void };

export function PriceField({ size, onChange, film }: Props & { film: boolean }) {
  return <MoneyField label={film ? "Price of one roll" : "Price"} optional value={size.price} onChange={(price) => onChange({ ...size, price })} />;
}

/** Old price, barcode, low-stock level and roll length: needed now and then. */
export function ExtraFields({ size, onChange, film, onScan }: Props & { film: boolean; onScan: () => void }) {
  return (
    <>
      <MoneyField label="Old price" optional hint="Shown crossed out on the website. Must be higher than the price." value={size.was} onChange={(was) => onChange({ ...size, was })} />
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField label="Barcode" optional value={size.barcode} onChange={(barcode) => onChange({ ...size, barcode })} inputMode="numeric" maxLength={64} />
        </div>
        <Button icon="scan" onClick={onScan}>Scan</Button>
      </div>
      <CountField label={film ? "Low when this many rolls are left" : "Low when this many are left"} optional hint="Empty means the shop's usual level." value={size.low} onChange={(low) => onChange({ ...size, low })} />
      {film && (
        <TextField label="Metres on one roll" optional disabled={size.rollLocked} hint={size.rollLocked ? "Cannot change once it has stock." : "Empty means a standard roll."}
          value={size.roll} onChange={(roll) => onChange({ ...size, roll: latinDigits(roll) })} inputMode="decimal" />
      )}
    </>
  );
}
