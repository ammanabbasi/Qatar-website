"use client";

/** Claims on one warranty. The gold button logs a new one; an open one is closed with a result. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Json } from "../api";
import { fullDay } from "../format";
import type { WarrantyView } from "@/lib/admin/services/warranties";
import type { WarrantyState } from "@/lib/admin/warranty-state";
import { ActionError, Badge, Button, Choice, Notice, Panel, Sheet, TextField, TillBar, toast, useAction, useSaveKey, type Tone } from "../ui";

type Claim = Json<WarrantyView["claims"][number]>;
type Result = Exclude<Claim["result"], "open">;

const RESULT: Record<Claim["result"], [Tone, string]> = {
  open: ["gold", "Open"], approved: ["good", "Approved"], repaired: ["good", "Repaired"], replaced: ["good", "Replaced"], rejected: ["bad", "Rejected"],
};
const NOT_COVERED: Record<Exclude<WarrantyState, "valid">, string> = {
  ended: "This warranty has ended.", cancelled: "This warranty was cancelled.", not_started: "This warranty has not started yet.",
};

export function Claims({ warrantyId, state, claims, results, children }: { warrantyId: number; state: WarrantyState; claims: Claim[]; results: readonly Result[]; children?: React.ReactNode }) {
  const [adding, setAdding] = useState(false);
  const [closing, setClosing] = useState<Claim | null>(null);
  return (
    <>
      <Panel title="Claims" pad={false}>
        {claims.length === 0 && <p className="p-4 text-soft">No claims.</p>}
        <ul className="divide-y divide-line">
          {claims.map((c) => (
            <li key={c.id} className="flex flex-col items-start gap-2 p-4">
              <div className="flex w-full items-center justify-between gap-3">
                <p className="text-sm text-soft">{c.no}, {fullDay(c.day)}</p>
                <Badge tone={RESULT[c.result][0]}>{RESULT[c.result][1]}</Badge>
              </div>
              <p className="whitespace-pre-line [overflow-wrap:anywhere]">{c.problem}</p>
              {!c.was_valid && <p className="text-sm font-medium text-bad">The warranty was not valid on that day.</p>}
              {c.result_note && <p className="text-soft [overflow-wrap:anywhere]">{c.result_note}</p>}
              {c.result === "open" && <Button onClick={() => setClosing(c)}>Close with result</Button>}
            </li>
          ))}
        </ul>
      </Panel>
      {children}
      {/* Last in the column: it leaves room under the page for the bar. */}
      <TillBar><Button kind="main" size="lg" onClick={() => setAdding(true)}>Log a claim</Button></TillBar>
      {adding && <NewClaim warrantyId={warrantyId} state={state} onClose={() => setAdding(false)} />}
      {closing && <CloseClaim claim={closing} results={results} onClose={() => setClosing(null)} />}
    </>
  );
}

function NewClaim({ warrantyId, state, onClose }: { warrantyId: number; state: WarrantyState; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("claim.save");
  const [key, renew] = useSaveKey();
  const [problem, setProblem] = useState("");
  const [tried, setTried] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!problem.trim()) return;
    const done = await save.run({ key: key(), warrantyId, problem });
    if (!done) return;
    renew();
    toast("Claim saved");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title="Log a claim" footer={<Button kind="main" size="lg" full type="submit" form="claim" busy={save.busy}>Save claim</Button>}>
      <form id="claim" noValidate onSubmit={submit} className="flex flex-col gap-4">
        {state !== "valid" && <Notice tone="bad" title={NOT_COVERED[state]}>You can still save the claim. It will show the warranty was not valid.</Notice>}
        <TextField label="What is wrong?" rows={4} maxLength={1000} value={problem} onChange={setProblem} error={tried && !problem.trim() ? "Write what is wrong." : null} />
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}

function CloseClaim({ claim, results, onClose }: { claim: Claim; results: readonly Result[]; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("claim.close");
  const [result, setResult] = useState<Result | null>(null);
  const [note, setNote] = useState("");
  const [tried, setTried] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!result) return;
    const done = await save.run({ id: claim.id, result, note });
    if (!done) return;
    toast("Claim closed");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title={`Close claim ${claim.no}`} footer={<Button kind="main" size="lg" full type="submit" form="close-claim" busy={save.busy}>Close claim</Button>}>
      <form id="close-claim" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <Choice label="What was the result?" columns={2} value={result} onChange={setResult} options={results.map((r) => ({ value: r, label: RESULT[r][1] }))} />
        {tried && !result && <Notice tone="bad">Choose the result.</Notice>}
        <TextField label="Note" optional rows={3} maxLength={1000} value={note} onChange={setNote} />
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
