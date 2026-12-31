"use client";

/** One item in a delivery: how many, what they cost, and the two questions some items need. */

import type { ItemRow } from "@/lib/admin/services/products";
import { formatDh, itemLabel, latinDigits } from "../format";
import { Button, CountField, MoneyField, Panel, Stepper, TextField, Thumb } from "../ui";
import { lineCost, looseOf, type CostMode, type DraftLine } from "./receiveDraft";

export function ReceiveLine({ item, line, mode, tried, onChange, onRemove }: {
  item: ItemRow; line: DraftLine; mode: CostMode; tried: boolean; onChange: (line: DraftLine) => void; onRemove: () => void;
}) {
  const film = item.unit === "film";
  const total = lineCost(line, mode);
  const label = mode === "line" ? "Cost of all of them" : film ? "Cost of one roll" : "Cost of one";
  return (
    <Panel>
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <Thumb src={item.image} />
          <p className="min-w-0 flex-1 font-medium [overflow-wrap:anywhere]">{itemLabel(item)}</p>
          <Button kind="quiet" aria-label={`Remove ${itemLabel(item)}`} onClick={onRemove}>Remove</Button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-medium">{film ? "Rolls received" : "How many received"}</span>
          <Stepper label={`${film ? "rolls" : "pieces"} of ${itemLabel(item)}`} value={line.qty} onChange={(qty) => onChange({ ...line, qty })} />
        </div>
        <MoneyField label={label} value={line.cost} onChange={(cost) => onChange({ ...line, cost })}
          error={tried && line.cost.trim() === "" ? "Type what it cost, or 0 if it was free" : null}
          hint={total !== null && mode === "each" && line.qty > 1 ? `${line.qty} cost ${formatDh(total)}` : undefined} />
        {film && <TextField label="Batch number on the box" optional value={line.batch} onChange={(batch) => onChange({ ...line, batch })} maxLength={80} />}
        {!item.counted && (
          <CountField label={film ? "Full rolls already on the shelf before this delivery" : "Already on the shelf before this delivery"} optional
            hint="This item was never counted. Count only the old ones, or leave empty and count later." value={line.shelf} onChange={(shelf) => onChange({ ...line, shelf })} />
        )}
        {!item.counted && film && (
          <TextField label="Loose metres already on the shelf" optional value={line.loose} onChange={(v) => onChange({ ...line, loose: latinDigits(v) })} inputMode="decimal"
            error={line.loose.trim() !== "" && looseOf(line) === null ? "Type metres like 4 or 4.5" : null} />
        )}
      </div>
    </Panel>
  );
}
