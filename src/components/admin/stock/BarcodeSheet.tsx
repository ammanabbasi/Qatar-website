"use client";

/** Scan or type a barcode for one item. */

import { useState } from "react";
import { ScanSheet } from "../Scanner";
import { ActionError, Button, Sheet, TextField, toast, useAction } from "../ui";

export function BarcodeSheet({ variantId, current, open, onClose, onSaved }: { variantId: number; current: string | null; open: boolean; onClose: () => void; onSaved: () => void }) {
  const [code, setCode] = useState(current ?? "");
  const [scan, setScan] = useState(false);
  const save = useAction("product.barcode");
  const removing = !code.trim() && current !== null;
  const submit = async () => {
    if (!code.trim() && !removing) return;
    if (!(await save.run({ variantId, barcode: code.trim() || null }))) return;
    toast(removing ? "Barcode removed" : "Barcode saved");
    onSaved();
  };
  return (
    <>
      <Sheet open={open} onClose={onClose} title="Save barcode"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!code.trim() && !removing} onClick={submit}>{removing ? "Remove barcode" : "Save barcode"}</Button>}>
        <Button icon="scan" size="lg" onClick={() => setScan(true)}>Scan with the camera</Button>
        <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
          <TextField label="Or type the barcode" value={code} onChange={(v) => { setCode(v); save.clear(); }} inputMode="numeric" enterKeyHint="done" maxLength={64} />
        </form>
        <ActionError error={save.error} />
      </Sheet>
      {/* Outside the sheet above: closing the camera must not close that one too. */}
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={(c) => { setScan(false); setCode(c); save.clear(); }} />
    </>
  );
}
