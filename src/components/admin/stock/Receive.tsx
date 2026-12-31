"use client";

/** One delivery with many items: what came, what it cost, who from, what was paid. */

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import type { ItemRow } from "@/lib/admin/services/products";
import { formatDh, itemLabel, today } from "../format";
import { byBarcode, ItemPicker } from "../ItemPicker";
import { ScanSheet, useKeyboardScanner } from "../Scanner";
import { ActionError, Body, Button, Choice, Empty, MoneyField, Notice, Panel, showFirstError, TextField, TillBar, toast, useAction } from "../ui";
import { ReceiveDone, type Received } from "./ReceiveDone";
import { ReceiveLine } from "./ReceiveLine";
import { emptyDraft, keepDraft, lineCost, loadDraft, looseOf, newLine, paidNow, shelfOf, switchMode, type Draft, type DraftLine } from "./receiveDraft";

type Props = { items: ItemRow[]; suppliers: string[]; add: number | null; canOrders: boolean };

const never = () => () => {};

/** The kept delivery lives on the phone, so the form is drawn there and not on the server. */
export function Receive(props: Props) {
  const onPhone = useSyncExternalStore(never, () => true, () => false);
  return onPhone ? <Form {...props} /> : <Body><p className="text-soft" role="status">Loading…</p></Body>;
}

function Form({ items, suppliers, add, canOrders }: Props) {
  const router = useRouter();
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const [draft, setDraft] = useState<Draft>(() => loadDraft(byId, add));
  const [picking, setPicking] = useState(false);
  const [scan, setScan] = useState(false);
  const [missing, setMissing] = useState<string | null>(null);
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState<Received | null>(null);
  const save = useAction("stock.receive");

  useEffect(() => { if (!done) keepDraft(draft); }, [draft, done]);
  // The item from the address is in the list now; a refresh must not bring back a removed one.
  useEffect(() => { if (add !== null) window.history.replaceState(null, "", "/admin/stock/receive"); }, [add]);

  const set = (part: Partial<Draft>) => { setDraft((d) => ({ ...d, ...part })); save.clear(); };
  const setLine = (line: DraftLine) => set({ lines: draft.lines.map((l) => (l.id === line.id ? line : l)) });
  const pick = (item: ItemRow) => {
    const qty = (draft.lines.find((l) => l.id === item.id)?.qty ?? 0) + 1;
    setDraft((d) => ({ ...d, lines: d.lines.some((l) => l.id === item.id) ? d.lines.map((l) => (l.id === item.id ? { ...l, qty: l.qty + 1 } : l)) : [...d.lines, newLine(item.id)] }));
    setMissing(null);
    save.clear();
    toast(`Added ${itemLabel(item)} (${qty})`);
  };
  const code = (value: string) => {
    setScan(false);
    const hit = byBarcode(items, value);
    if (!hit) return setMissing(value);
    pick(hit);
  };
  useKeyboardScanner(code, !done && !picking && !scan);

  const costs = draft.lines.map((l) => lineCost(l, draft.mode));
  const total = costs.reduce<number>((a, c) => a + (c ?? 0), 0);
  const paid = paidNow(draft, total);
  const owes = paid !== null && paid < total;
  const day = draft.day || today();
  const problem = costs.includes(null) ? "Type what each item cost."
    : draft.lines.some((l) => (l.shelf.trim() !== "" && shelfOf(l) === null) || (l.loose.trim() !== "" && looseOf(l) === null)) ? "Check what was already on the shelf."
    : day > today() ? "The delivery date is in the future."
    : paid === null ? "Type how much you paid now. It must be less than the total."
    : owes && !draft.supplier.trim() ? "Type the supplier's name, so the shop knows who is owed."
    : null;

  const submit = async () => {
    setTried(true);
    if (problem || paid === null) return showFirstError();
    const result = await save.run({
      key: draft.key,
      day,
      supplierName: draft.supplier.trim(),
      invoiceNo: draft.invoice.trim(),
      paidDh: paid,
      ...(paid > 0 ? { method: draft.method } : {}),
      lines: draft.lines.map((l, i) => ({
        variantId: l.id,
        qty: l.qty,
        costDh: costs[i],
        ...(byId.get(l.id)!.unit === "film" ? { batchNo: l.batch.trim() } : {}),
        ...(byId.get(l.id)!.counted ? {} : { shelfBefore: shelfOf(l), ...(byId.get(l.id)!.unit === "film" ? { shelfLooseCm: looseOf(l) } : {}) }),
      })),
    });
    if (!result) return;
    keepDraft(null);
    setDone({
      no: result.no,
      again: result.again,
      totalDh: total,
      paidDh: paid,
      waiting: result.waiting.reduce((a, id) => a + (byId.get(id)?.waiting ?? 0), 0) || result.waiting.length,
      lines: draft.lines.map((l) => {
        const item = byId.get(l.id)!;
        return { id: l.id, name: itemLabel(item), came: item.unit === "film" ? `+${l.qty} roll${l.qty === 1 ? "" : "s"}` : `+${l.qty}` };
      }),
    });
    toast("Stock received");
    window.scrollTo(0, 0);
    router.refresh();
  };

  const startOver = () => {
    keepDraft(null);
    setDraft(emptyDraft());
    setTried(false);
    setDone(null);
    save.clear();
  };

  if (done) return <ReceiveDone done={done} canOrders={canOrders} onAnother={startOver} />;

  const count = draft.lines.length;
  return (
    <Body>
      <div className="flex flex-wrap gap-2">
        <Button icon="plus" size="lg" className="flex-1" onClick={() => setPicking(true)}>Add items</Button>
        <Button icon="scan" size="lg" onClick={() => setScan(true)}>Scan</Button>
      </div>
      {missing && <Notice tone="gold">No item has the barcode {missing}. Tap “Add items” and find it by name.</Notice>}

      {count === 0 ? <Empty title="Nothing added yet" text="Add each item that came in this delivery." /> : (
        <>
          <Choice label="I will type the cost" value={draft.mode} onChange={(mode) => { setDraft((d) => switchMode(d, mode)); save.clear(); }}
            options={[{ value: "each", label: "Of one" }, { value: "line", label: "Of the whole line" }]} />
          {draft.lines.map((l) => (
            <ReceiveLine key={l.id} item={byId.get(l.id)!} line={l} mode={draft.mode} tried={tried} onChange={setLine} onRemove={() => set({ lines: draft.lines.filter((x) => x.id !== l.id) })} />
          ))}

          <Panel title="Who it came from">
            <div className="flex flex-col gap-4">
              <TextField label="Supplier" optional={!owes} list="suppliers" value={draft.supplier} onChange={(supplier) => set({ supplier })} maxLength={120}
                error={tried && owes && !draft.supplier.trim() ? "Needed when it is not fully paid" : null} />
              <datalist id="suppliers">{suppliers.map((s) => <option key={s} value={s} />)}</datalist>
              <TextField label="Invoice number" optional value={draft.invoice} onChange={(invoice) => set({ invoice })} maxLength={80} />
              <TextField label="Day it arrived" type="date" max={today()} value={day} onChange={(d) => set({ day: d === today() ? "" : d })} />
            </div>
          </Panel>

          {total > 0 && (
            <Panel title="Payment">
              <div className="flex flex-col gap-4">
                <Choice label="Paid now?" value={draft.paid} onChange={(v) => set({ paid: v })} columns={3}
                  options={[{ value: "all", label: "All of it" }, { value: "part", label: "Part" }, { value: "none", label: "Not yet" }]} />
                {draft.paid === "part" && <MoneyField label="Paid now" value={draft.part} onChange={(part) => set({ part })} />}
                {draft.paid !== "none" && (
                  <Choice label="How?" value={draft.method} onChange={(method) => set({ method })} columns={3}
                    options={[{ value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "bank", label: "Bank" }]} />
                )}
                {owes && <p className="font-medium">You will owe {formatDh(total - paid)}.</p>}
              </div>
            </Panel>
          )}

          {tried && problem && <Notice tone="bad">{problem}</Notice>}
          <ActionError error={save.error} />
          <div><Button kind="quiet" onClick={() => { if (window.confirm("Clear everything typed for this delivery?")) startOver(); }}>Clear this delivery</Button></div>
        </>
      )}

      <ItemPicker open={picking} onClose={() => setPicking(false)} onPick={pick} many title={count ? `Add items (${count} added)` : "Add items"} />
      <ScanSheet open={scan} onClose={() => setScan(false)} onCode={code} />
      <TillBar label="Delivery total" amount={formatDh(total)}>
        <Button kind="main" size="lg" busy={save.busy} disabled={count === 0} onClick={submit}>Receive stock</Button>
      </TillBar>
    </Body>
  );
}
