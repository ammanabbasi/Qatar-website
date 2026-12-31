"use client";

/** Film cut for this job. Recording it takes it off the shelf. */

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { formatDh, itemLabel, latinDigits } from "@/components/admin/format";
import { ItemPicker } from "@/components/admin/ItemPicker";
import { ActionError, Button, Panel, Row, Rows, Sheet, TextField, toast, useAction, useSaveKey } from "@/components/admin/ui";
import { foldItem } from "@/lib/admin/fold";
import type { ItemRow } from "@/lib/admin/services/products";
import { parseMetres } from "./metres";

export type UsedFilm = { id: number; name: string; length: string; roll_no: string | null; cost_dh: number | null };

const isFilm = (i: ItemRow) => i.unit === "film";
/** Without the words in brackets. Compared by its end, so that PRO is not PRO PLUS. */
const bare = (name: string) => foldItem(name).replace(/\s*\(.*$/, "");

/** `filmName` is the film of the job's package: it comes first in the list. */
export function FilmPanel({ jobId, film, filmName, mayChange }: { jobId: number; film: UsedFilm[]; filmName: string | null; mayChange: boolean }) {
  const router = useRouter();
  const [picking, setPicking] = useState(false);
  const [item, setItem] = useState<ItemRow | null>(null);
  const [typed, setTyped] = useState("");
  const [roll, setRoll] = useState("");
  const use = useAction("job.film");
  const undo = useAction("job.filmback");
  const [key, renew] = useSaveKey();
  const lengthCm = parseMetres(typed);
  const ofThisJob = useCallback((i: ItemRow) => filmName !== null && bare(i.name).endsWith(bare(filmName)), [filmName]);

  const close = () => {
    use.clear();
    setItem(null);
  };
  const record = async () => {
    if (!item || lengthCm === null) return;
    if (!(await use.run({ key: key(), jobId, variantId: item.id, lengthCm, rollNo: roll }))) return;
    renew();
    toast("Film used recorded");
    setTyped("");
    setRoll("");
    close();
    router.refresh();
  };
  const putBack = async (id: number) => {
    if (!(await undo.run({ id }))) return;
    toast("Film put back");
    router.refresh();
  };

  return (
    <Panel title="Film used" pad={false}>
      {film.length > 0 ? (
        <Rows>
          {film.map((f) => (
            <Row key={f.id} title={`${f.length} of ${f.name}`}
              sub={[f.roll_no ? `Roll ${f.roll_no}` : "", f.cost_dh === null ? "" : `Cost ${formatDh(f.cost_dh)}`].filter(Boolean).join(", ") || undefined}
              end={mayChange ? <Button size="sm" busy={undo.busy} onClick={() => putBack(f.id)}>Put back</Button> : undefined} />
          ))}
        </Rows>
      ) : (
        <p className="p-4 text-soft">{mayChange ? "Record the film as you cut it." : "No film recorded."}</p>
      )}
      {(mayChange || undo.error) && (
        <div className="flex flex-col gap-3 border-t border-line p-4">
          <ActionError error={undo.error} />
          {mayChange && <Button size="lg" full icon="plus" onClick={() => setPicking(true)}>Record film used</Button>}
        </div>
      )}
      <ItemPicker open={picking} onClose={() => setPicking(false)} title="Which film?" only={isFilm} first={ofThisJob} onPick={setItem} />
      <Sheet open={item !== null} onClose={close} title="Record film used"
        footer={<Button kind="main" size="lg" full busy={use.busy} disabled={lengthCm === null} onClick={record}>Record film used</Button>}>
        {item && (
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 [overflow-wrap:anywhere]">
              <span className="block font-semibold">{itemLabel(item)}</span>
              <span className="block text-sm text-soft">{item.counted ? `${item.stock} left` : "Not counted yet"}</span>
            </p>
            <Button size="sm" onClick={() => { close(); setPicking(true); }}>Change</Button>
          </div>
        )}
        <TextField label="How many metres?" inputMode="decimal" enterKeyHint="done" value={typed} onChange={(t) => setTyped(latinDigits(t))} error={typed.trim() && lengthCm === null ? "Type a length like 3 or 12.5" : null} />
        <TextField label="Roll or batch number" optional hint="Goes on the warranty." value={roll} onChange={setRoll} maxLength={80} />
        <ActionError error={use.error} />
      </Sheet>
    </Panel>
  );
}
