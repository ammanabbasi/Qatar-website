"use client";

/** The questions for a job, used to book a new one and to change one. */

import { useEffect, useEffectEvent, useId, useState } from "react";
import { call } from "@/components/admin/api";
import { CustomerPicker } from "@/components/admin/CustomerPicker";
import { formatDh, mobileLabel, parseAmount } from "@/components/admin/format";
import { Button, CountField, MoneyField, Panel, SelectField, TextField, typedAmount } from "@/components/admin/ui";
import { BODY_TYPES, COVERAGES, FILMS, PRESET_COVERAGES, filmName } from "@/data/ppfInstall";
import { carDraft, carTyped, type Draft, type PpfPrice, type SavedCar } from "./draft";

export type JobFieldsProps = {
  draft: Draft;
  set: (change: Partial<Draft>) => void;
  prices: PpfPrice[];
  fitters: string[];
  showFitter: boolean;
  /** A job's customer cannot be changed once it is booked. */
  pickCustomer?: boolean;
};

const coverages = COVERAGES.filter((c) => (PRESET_COVERAGES as string[]).includes(c.key));

export function JobFields({ draft, set, prices, fitters, showFitter, pickCustomer }: JobFieldsProps) {
  const [picking, setPicking] = useState(false);
  const [saved, setSaved] = useState<{ of: number; cars: SavedCar[] } | null>(null);
  const list = useId();
  const customerId = draft.customer?.id ?? null;
  const cars = saved && saved.of === customerId ? saved.cars : [];

  // On a new job an only car is filled in, unless car details were already typed.
  const loaded = useEffectEvent((of: number, found: SavedCar[]) => {
    setSaved({ of, cars: found });
    if (pickCustomer && found.length === 1 && draft.carId === null && !carTyped(draft)) set(carDraft(found[0]));
  });

  useEffect(() => {
    if (customerId === null) return;
    let live = true;
    // Without the list the car can still be typed, so a failure needs no message.
    call("customer.get", { id: customerId }).then((c) => live && c && loaded(customerId, c.cars), () => {});
    return () => { live = false; };
  }, [customerId]);

  const listedFor = (d: Draft) => prices.find((p) => p.film === d.film && p.coverage === d.coverage && p.body === d.body);
  const today = listedFor(draft);
  const atLaunchPrice = today !== undefined && today.price_dh < today.regular_dh && parseAmount(draft.price) === today.price_dh;

  /** A package fills in the words and the price; both can still be changed. */
  const pick = (change: Partial<Draft>) => {
    const next = { ...draft, ...change };
    const film = FILMS.find((f) => f.key === next.film);
    const coverage = coverages.find((c) => c.key === next.coverage);
    if (film && coverage) {
      change.title = `${coverage.name.en}, ${filmName(film.key).en}`;
      const listed = listedFor(next);
      if (next.body) change.price = listed ? typedAmount(listed.price_dh) : "";
    }
    set(change);
  };

  return (
    <>
      {pickCustomer && (
        <Panel title="Customer">
          {draft.customer ? (
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 [overflow-wrap:anywhere]">
                <span className="block font-semibold">{draft.customer.name || mobileLabel(draft.customer.mobile)}</span>
                {draft.customer.name && <span className="block text-sm text-soft">{mobileLabel(draft.customer.mobile)}</span>}
              </p>
              <Button size="sm" onClick={() => setPicking(true)}>Change</Button>
            </div>
          ) : (
            <Button size="lg" full icon="customers" onClick={() => setPicking(true)}>Choose the customer</Button>
          )}
          <CustomerPicker open={picking} onClose={() => setPicking(false)} onPick={(customer) => set({ customer, ...(customerId === null || customer.id === customerId ? {} : carDraft()) })} />
        </Panel>
      )}

      <Panel title="The job">
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectField label="PPF film" value={draft.film} onChange={(film) => pick({ film })} options={[{ value: "", label: "No package" }, ...FILMS.map((f) => ({ value: f.key, label: filmName(f.key).en }))]} />
            <SelectField label="Coverage" value={draft.coverage} onChange={(coverage) => pick({ coverage })} options={[{ value: "", label: "Choose" }, ...coverages.map((c) => ({ value: c.key, label: c.name.en }))]} />
            <SelectField label="Car size" value={draft.body} onChange={(body) => pick({ body })} options={[{ value: "", label: "Choose" }, ...BODY_TYPES.map((b) => ({ value: b.key, label: b.name.en }))]} />
          </div>
          <TextField label="What is being done?" hint="The package fills this in, or type your own." value={draft.title} onChange={(title) => set({ title })} maxLength={200} />
          <MoneyField label="Price" optional hint={atLaunchPrice ? `Launch price. Regular price ${formatDh(today.regular_dh)}.` : undefined} value={draft.price} onChange={(price) => set({ price })} />
          <TextField label="Day booked" optional type="date" value={draft.day} onChange={(day) => set({ day })} />
        </div>
      </Panel>

      <Panel title="Car">
        <div className="flex flex-col gap-4">
          {cars.length > 0 && (
            <SelectField label="Their cars" value={draft.carId === null ? "" : String(draft.carId)}
              onChange={(value) => set(carDraft(cars.find((c) => String(c.id) === value)))}
              options={[{ value: "", label: "Another car" }, ...cars.map((c) => ({ value: String(c.id), label: [c.plate, c.make, c.model, c.year].filter(Boolean).join(" ") || "Car" }))]} />
          )}
          <div className="grid grid-cols-2 gap-3">
            <TextField label="Plate" value={draft.plate} onChange={(plate) => set({ plate })} maxLength={20} autoCapitalize="characters" />
            <TextField label="Colour" value={draft.colour} onChange={(colour) => set({ colour })} maxLength={40} />
            <TextField label="Make" value={draft.make} onChange={(make) => set({ make })} maxLength={60} autoCapitalize="words" />
            <TextField label="Model" value={draft.model} onChange={(model) => set({ model })} maxLength={60} autoCapitalize="words" />
            <CountField label="Year" value={draft.year} onChange={(year) => set({ year })} maxLength={4} />
          </div>
        </div>
      </Panel>

      <Panel title={showFitter ? "Fitter and note" : "Note"}>
        <div className="flex flex-col gap-4">
          {showFitter && (
            <>
              <TextField label="Fitter" optional hint="The partner centre or person doing the work." value={draft.fitter} onChange={(fitter) => set({ fitter })} maxLength={120} list={list} />
              <datalist id={list}>{fitters.map((f) => <option key={f} value={f} />)}</datalist>
              <MoneyField label="Fitter's fee" optional value={draft.fee} onChange={(fee) => set({ fee })} />
            </>
          )}
          <TextField label="Note" optional rows={2} value={draft.note} onChange={(note) => set({ note })} maxLength={1000} />
        </div>
      </Panel>
    </>
  );
}
