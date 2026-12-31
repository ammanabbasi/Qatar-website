"use client";

/** Marketing permission is only what the customer said, with the day and how. Every answer is kept. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { today } from "../format";
import { ActionError, Button, Choice, Panel, Sheet, TextField, toast, useAction } from "../ui";
import { answerWords, SOURCES, type Source } from "./words";

type Answer = { allowed: boolean; answered_on: string; source: string };

export function Marketing({ customerId, answers }: { customerId: number; answers: Answer[] }) {
  const [asking, setAsking] = useState<"yes" | "no" | null>(null);
  const [latest, ...earlier] = answers;
  return (
    <Panel title="Offers and news">
      <div className="flex flex-col gap-3">
        <div>
          <p className={`text-lg font-semibold ${!latest ? "text-soft" : latest.allowed ? "text-good" : "text-bad"}`}>{latest ? answerWords(latest) : "Not asked yet"}</p>
          <p className="text-sm text-soft">Buying something is not permission. Ask them first.</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setAsking("yes")}>They said yes</Button>
          <Button onClick={() => setAsking("no")}>They said no</Button>
        </div>
        {earlier.length > 0 && (
          <div className="border-t border-line pt-3 text-sm text-soft">
            <p className="font-medium text-ink">Before that</p>
            <ul>{earlier.map((a, i) => <li key={i}>{answerWords(a)}</li>)}</ul>
          </div>
        )}
      </div>
      {asking && <Ask customerId={customerId} allowed={asking === "yes"} onClose={() => setAsking(null)} />}
    </Panel>
  );
}

function Ask({ customerId, allowed, onClose }: { customerId: number; allowed: boolean; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("customer.marketing");
  const [day, setDay] = useState(() => today());
  const [source, setSource] = useState<Source>("In the shop");
  const [other, setOther] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const done = await save.run({ customerId, allowed, day, source: source === "Other" ? other.trim() || source : source });
    if (!done) return;
    toast("Answer saved");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title={allowed ? "They said yes to offers" : "They said no to offers"}
      footer={<Button kind="main" size="lg" full type="submit" form="answer" busy={save.busy}>Save answer</Button>}>
      <form id="answer" onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Which day?" type="date" required max={today()} value={day} onChange={setDay} />
        <Choice label="How did they tell you?" columns={2} value={source} onChange={setSource} options={SOURCES.map((s) => ({ value: s, label: s }))} />
        {source === "Other" && <TextField label="Where was it?" optional maxLength={120} value={other} onChange={setOther} />}
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
