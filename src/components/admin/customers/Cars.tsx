"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "../icons";
import { ActionError, Button, Notice, Panel, Row, Rows, Sheet, toast, useAction } from "../ui";
import { CarFields } from "./CarFields";
import { carName, carNamed, noCar, typedCar, yearError, type SavedCar, type TypedCar } from "./car";

export function Cars({ customerId, cars, makes }: { customerId: number; cars: SavedCar[]; makes: string[] }) {
  const [editing, setEditing] = useState<SavedCar | "new" | null>(null);
  return (
    <Panel title="Cars" pad={false} action={<Button onClick={() => setEditing("new")} icon="plus">Add a car</Button>}>
      {cars.length === 0 && <p className="p-4 text-soft">No car saved. Add one to find them by plate.</p>}
      <Rows>
        {cars.map((c) => (
          <Row key={c.id} onClick={() => setEditing(c)} start={<Icon name="car" />} title={carName(c) || c.plate} sub={[carName(c) ? c.plate : "", c.colour].filter(Boolean).join(", ")} end={<Icon name="edit" size={20} />} />
        ))}
      </Rows>
      {editing && <CarSheet customerId={customerId} saved={editing === "new" ? null : editing} makes={makes} onClose={() => setEditing(null)} />}
    </Panel>
  );
}

function CarSheet({ customerId, saved, makes, onClose }: { customerId: number; saved: SavedCar | null; makes: string[]; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("customer.car");
  const before = saved ? typedCar(saved) : noCar;
  const [car, setCar] = useState<TypedCar>(before);
  const [problem, setProblem] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    // The server keeps the old value for an empty box, so say that instead of pretending it was removed.
    const emptied = saved && (Object.keys(car) as (keyof TypedCar)[]).some((k) => before[k] && !car[k].trim());
    const wrong = !carNamed(car) ? "Type the plate, or the make and model." : yearError(car.year) ?? (emptied ? "A saved detail cannot be left empty. Type the right value." : null);
    setProblem(wrong);
    if (wrong) return;
    const done = await save.run({ customerId, id: saved?.id, ...car });
    if (!done) return;
    toast("Car saved");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title={saved ? "Change this car" : "Add a car"} footer={<Button kind="main" size="lg" full type="submit" form="car" busy={save.busy}>Save car</Button>}>
      <form id="car" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <CarFields car={car} onChange={(c) => { setCar(c); setProblem(null); }} makes={makes} />
        {problem && <Notice tone="bad">{problem}</Notice>}
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
