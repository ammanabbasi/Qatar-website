"use client";

import { CountField, TextField, Toggle } from "@/components/admin/ui";
import type { WarrantyDraft } from "./warranty";

export function WarrantyFields({ value, onChange }: { value: WarrantyDraft; onChange: (value: WarrantyDraft) => void }) {
  const set = (change: Partial<WarrantyDraft>) => onChange({ ...value, ...change });
  return (
    <div className="flex flex-col gap-4 rounded-panel border border-line bg-panel p-4">
      <Toggle label="Give a warranty" checked={value.on} onChange={(on) => set({ on })} />
      {value.on && (
        <>
          <TextField label="Product" value={value.product} onChange={(product) => set({ product })} maxLength={160} />
          <TextField label="Film" optional value={value.film} onChange={(film) => set({ film })} maxLength={120} />
          <TextField label="Roll number" optional value={value.rollNo} onChange={(rollNo) => set({ rollNo })} maxLength={80} />
          <TextField label="What it covers" optional value={value.covers} onChange={(covers) => set({ covers })} maxLength={300} />
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Starts" type="date" value={value.startsOn} onChange={(startsOn) => set({ startsOn })} />
            <CountField label="Length" unit="years" value={value.years} onChange={(years) => set({ years })} />
          </div>
        </>
      )}
    </div>
  );
}
