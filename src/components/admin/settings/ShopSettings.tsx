"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { latinDigits } from "@/components/admin/format";
import { ActionError, Button, CountField, Facts, parseCount, Panel, Sheet, TextField, toast, useAction } from "@/components/admin/ui";
import type { Settings } from "@/lib/admin/services/settings";

/** 550 → "5.5". Whole-number arithmetic, so 5.1 never becomes 5.0999. */
const rateText = (bp: number) => `${Math.trunc(bp / 100)}${bp % 100 ? `.${String(bp % 100).padStart(2, "0").replace(/0$/, "")}` : ""}`;

/** "5.5" → 550, or null when it is not a rate from 0 to 50. */
function readRate(typed: string): number | null {
  const m = /^(\d{1,2})(?:\.(\d{0,2}))?$/.exec(latinDigits(typed).trim());
  if (!m) return null;
  const bp = Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0"));
  return bp <= 5000 ? bp : null;
}

function Form({ settings, onClose }: { settings: Settings; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("settings.save");
  const [rate, setRate] = useState(rateText(settings.taxRateBp));
  const [taxName, setTaxName] = useState(settings.taxName);
  const [low, setLow] = useState(String(settings.lowStock));
  const [note, setNote] = useState(settings.receiptNote);
  const [noteAr, setNoteAr] = useState(settings.receiptNoteAr);
  const taxRateBp = readRate(rate);
  const lowStock = parseCount(low);
  const badLow = lowStock === null || lowStock > 1000;

  async function submit() {
    if (taxRateBp === null || badLow) return;
    if (!(await save.run({ taxRateBp, taxName, lowStock, receiptNote: note, receiptNoteAr: noteAr }))) return;
    onClose();
    toast("Settings saved");
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title="Shop settings"
      footer={<Button kind="main" size="lg" full busy={save.busy} disabled={taxRateBp === null || badLow} onClick={submit}>Save settings</Button>}>
      <TextField label="Tax rate, percent" inputMode="decimal" value={rate} onChange={setRate} error={taxRateBp === null ? "Type a rate from 0 to 50, like 5 or 5.5" : null}
        hint="Leave at 0 until there is a tax to charge. It is added on top of the price." />
      <TextField label="Tax name" value={taxName} onChange={setTaxName} maxLength={40} hint="Shown on receipts when the rate is above 0." />
      <CountField label="Show an item as low at this many or fewer" value={low} onChange={setLow} error={badLow ? "Type a number from 0 to 1000" : null} />
      <TextField label="Note at the bottom of receipts, English" rows={2} value={note} onChange={setNote} maxLength={300} />
      <TextField label="Note at the bottom of receipts, Arabic" rows={2} dir="rtl" lang="ar" value={noteAr} onChange={setNoteAr} maxLength={300} />
      <ActionError error={save.error} />
    </Sheet>
  );
}

export function ShopSettings({ settings }: { settings: Settings }) {
  const [open, setOpen] = useState(false);
  return (
    <Panel title="Shop" action={<Button size="sm" icon="edit" onClick={() => setOpen(true)}>Change</Button>}>
      <Facts rows={[
        ["Tax", settings.taxRateBp === 0 ? "None" : `${settings.taxName} ${rateText(settings.taxRateBp)}%`],
        ["Low stock at", `${settings.lowStock} or fewer`],
      ]} />
      <p className="mt-3 text-sm text-soft">Note on receipts</p>
      <p className="[overflow-wrap:anywhere]">{settings.receiptNote || "None"}</p>
      {settings.receiptNoteAr && <p dir="rtl" lang="ar" className="[overflow-wrap:anywhere]">{settings.receiptNoteAr}</p>}
      {open && <Form settings={settings} onClose={() => setOpen(false)} />}
    </Panel>
  );
}
