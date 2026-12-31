"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, Choice, Sheet, TextField, TillBar, Toggle, toast, useAction } from "@/components/admin/ui";
import type { SupplierRow } from "@/lib/admin/services/suppliers";

function SupplierSheet({ supplier, open, onClose }: { supplier: SupplierRow | null; open: boolean; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("supplier.save");
  const [name, setName] = useState(supplier?.name ?? "");
  const [kind, setKind] = useState<SupplierRow["kind"]>(supplier?.kind ?? "supplier");
  const [mobile, setMobile] = useState(supplier?.mobile ?? "");
  const [note, setNote] = useState(supplier?.note ?? "");
  const [archived, setArchived] = useState(supplier?.archived ?? false);

  async function submit() {
    if (!name.trim()) return;
    const done = await save.run({ id: supplier?.id, name, kind, mobile, note, archived });
    if (!done) return;
    onClose();
    toast("Supplier saved");
    if (supplier) router.refresh();
    else router.push(`/admin/money/suppliers/${done.id}`);
  }

  return (
    <Sheet open={open} onClose={onClose} title={supplier ? "Change details" : "Add a supplier"}
      footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!name.trim()} onClick={submit}>Save supplier</Button>}>
      <TextField label="Name" value={name} onChange={setName} maxLength={120} autoFocus={!supplier} />
      <Choice label="What are they?" columns={2} value={kind} onChange={setKind}
        options={[{ value: "supplier", label: "Supplier", hint: "You buy stock" }, { value: "fitter", label: "Fitting partner", hint: "They fit film" }]} />
      <TextField label="Mobile" optional type="tel" value={mobile} onChange={setMobile} maxLength={40} />
      <TextField label="Note" optional rows={2} value={note} onChange={setNote} maxLength={500} />
      {supplier && <Toggle label="Hide from the list" hint="For someone you no longer use. Their records stay." checked={archived} onChange={setArchived} />}
      <ActionError error={save.error} />
    </Sheet>
  );
}

export function AddSupplier() {
  const [open, setOpen] = useState(false);
  // A new form after each use, so the last supplier is not typed in already.
  const [form, setForm] = useState(0);
  return (
    <>
      <TillBar>
        <Button kind="main" size="lg" icon="plus" onClick={() => setOpen(true)}>Add supplier</Button>
      </TillBar>
      <SupplierSheet key={form} supplier={null} open={open} onClose={() => { setOpen(false); setForm((n) => n + 1); }} />
    </>
  );
}

export function EditSupplier({ supplier }: { supplier: SupplierRow }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(0);
  return (
    <>
      <Button size="sm" icon="edit" onClick={() => setOpen(true)}>Change</Button>
      <SupplierSheet key={form} supplier={supplier} open={open} onClose={() => { setOpen(false); setForm((n) => n + 1); }} />
    </>
  );
}
