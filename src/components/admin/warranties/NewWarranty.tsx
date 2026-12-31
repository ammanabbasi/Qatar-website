"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { customerInput, CustomerPicker, type PickedCustomer } from "../CustomerPicker";
import { carNamed, yearError } from "../customers/car";
import { fullDay, mobileLabel, today } from "../format";
import { ActionError, Button, Choice, Notice, Panel, TextField, TillBar, toast, useAction, useSaveKey } from "../ui";
import { CarChoice, carChoice, noPickedCar, useCars, type PickedCar } from "./CarChoice";
import { endDay } from "./length";
import { LengthFields, monthsOf, noLength, type Length } from "./LengthFields";

export type FromSale = {
  id: number;
  no: string;
  day: string;
  customer: { id: number; name: string; mobile: string } | null;
  lines: { id: number; title: string; qty: number }[];
  warranties: { id: number; no: string; product: string }[];
  job: { carId: number | null; product: string; film: string; rollNo: string } | null;
};

export function NewWarranty({ sale, makes }: { sale: FromSale | null; makes: string[] }) {
  const router = useRouter();
  const save = useAction("warranty.save");
  const [key, renew] = useSaveKey();
  const only = sale?.lines.length === 1 ? sale.lines[0] : null;
  const [lineId, setLineId] = useState<string | null>(only ? String(only.id) : null);
  const [picked, setPicked] = useState<PickedCustomer | null>(null);
  const [picking, setPicking] = useState(false);
  const [car, setCar] = useState<PickedCar>(sale?.job?.carId ? { ...noPickedCar, choice: String(sale.job.carId) } : noPickedCar);
  const [f, setF] = useState({ product: sale?.job?.product ?? only?.title ?? "", film: sale?.job?.film ?? "", rollNo: sale?.job?.rollNo ?? "", covers: "", start: sale?.day ?? today(), note: "" });
  const [length, setLength] = useState<Length>(noLength);
  const [tried, setTried] = useState(false);
  const set = (field: keyof typeof f) => (value: string) => setF((old) => ({ ...old, [field]: value }));

  const customer = sale?.customer ?? picked;
  const cars = useCars(customer?.id ?? null);
  const months = monthsOf(length);
  const end = months !== null && f.start ? endDay(f.start, months) : null;

  const choice = carChoice(car, cars);
  const typedSomething = choice === "new" && Object.values(car.typed).some((v) => v.trim() !== "");
  const carWrong = !typedSomething ? null : !carNamed(car.typed) ? "Type the plate, or the make and model." : yearError(car.typed.year);

  const missing = [
    sale && !lineId ? "what was fitted" : "",
    !customer ? "the customer" : "",
    choice === "" ? "the car" : "",
    !f.product.trim() ? "the product" : "",
    !f.start ? "the fitting day" : "",
    months === null ? "how long it lasts" : "",
  ].filter(Boolean);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (missing.length > 0 || carWrong) return;
    const done = await save.run({
      key: key(),
      saleLineId: lineId === null ? null : Number(lineId),
      customer: sale?.customer ? null : customerInput(picked),
      car: choice === "new" ? (typedSomething ? car.typed : null) : choice === "none" ? null : { id: Number(choice) },
      product: f.product, film: f.film, rollNo: f.rollNo, covers: f.covers, startsOn: f.start, months, note: f.note,
    });
    if (!done) return;
    renew();
    toast("Warranty saved");
    router.push(`/admin/warranties/${done.id}`);
  }

  return (
    <>
      <form id="new-warranty" noValidate onSubmit={submit} className="flex flex-col gap-5">
        {sale && sale.warranties.length > 0 && (
          <Notice tone="gold" title="This sale already has a warranty">
            {sale.warranties.map((w) => <p key={w.id}><Link className="underline underline-offset-4" href={`/admin/warranties/${w.id}`}>{w.no}, {w.product}</Link></p>)}
          </Notice>
        )}

        {sale && (
          <Panel title={`Sale ${sale.no}, ${fullDay(sale.day)}`}>
            {sale.lines.length === 0 ? <p className="text-soft">Everything on this sale was returned.</p> : (
              <Choice label="What is the warranty for?" columns={sale.lines.length > 3 ? 2 : undefined} value={lineId}
                onChange={(id) => { setLineId(id); set("product")(sale.lines.find((l) => String(l.id) === id)?.title ?? ""); }}
                options={sale.lines.map((l) => ({ value: String(l.id), label: l.title, hint: l.qty > 1 ? `${l.qty} sold` : undefined }))} />
            )}
          </Panel>
        )}

        <Panel title="Customer">
          {customer ? (
            <div className="flex items-center justify-between gap-3">
              <p className="min-w-0 [overflow-wrap:anywhere]">
                <span className="block font-semibold">{customer.name || mobileLabel(customer.mobile)}</span>
                {customer.name && <span className="block text-soft">{mobileLabel(customer.mobile)}</span>}
              </p>
              {!sale?.customer && <Button onClick={() => setPicking(true)}>Change</Button>}
            </div>
          ) : <Button full icon="customers" onClick={() => setPicking(true)}>Choose the customer</Button>}
        </Panel>

        <Panel title="What was fitted">
          <div className="flex flex-col gap-4">
            <TextField label="Product" maxLength={160} value={f.product} onChange={set("product")} />
            <TextField label="Film or coating" optional maxLength={120} value={f.film} onChange={set("film")} />
            <TextField label="Roll or batch number" optional autoCapitalize="characters" maxLength={80} value={f.rollNo} onChange={set("rollNo")} />
            <TextField label="What does it cover?" optional hint="For example: full front, or the whole car." maxLength={300} value={f.covers} onChange={set("covers")} />
          </div>
        </Panel>

        <Panel title="Car">
          <CarChoice cars={cars} value={car} onChange={setCar} makes={makes} />
        </Panel>

        <Panel title="How long">
          <div className="flex flex-col gap-4">
            <TextField label="Fitted on" type="date" value={f.start} onChange={set("start")} />
            <LengthFields value={length} onChange={setLength} />
            {end && <p role="status" className="text-lg font-bold text-good">Valid until {fullDay(end)}</p>}
            <TextField label="Note" optional rows={2} maxLength={500} value={f.note} onChange={set("note")} />
          </div>
        </Panel>

        {!sale && <p className="text-soft">Was it on a receipt? <Link className="font-medium text-ink underline underline-offset-4" href="/admin/sales">Open the sale</Link> and add the warranty from there.</p>}
        {tried && missing.length > 0 && <Notice tone="bad">Still needed: {missing.join(", ")}.</Notice>}
        {tried && carWrong && <Notice tone="bad">{carWrong}</Notice>}
        <ActionError error={save.error} />

        <TillBar label={end ? "Valid until" : undefined} amount={end ? fullDay(end) : undefined}>
          <Button kind="main" size="lg" type="submit" form="new-warranty" busy={save.busy}>Save warranty</Button>
        </TillBar>
      </form>
      {/* Outside the form: the picker has a form of its own. */}
      <CustomerPicker open={picking} onClose={() => setPicking(false)} onPick={(c) => { setPicked(c); setCar(noPickedCar); }} />
    </>
  );
}
