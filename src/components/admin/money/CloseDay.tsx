"use client";

/**
 * The evening cash count. The owner counts first and only then sees what
 * should be there, so the count is what is in the drawer, not what was expected.
 */

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { formatDh, momentLabel, parseAmount, timeLabel } from "@/components/admin/format";
import { ActionError, Body, Button, MoneyField, Notice, Panel, TextField, TillBar, toast, useAction, useSaveKey } from "@/components/admin/ui";
import type { DayCloseView } from "@/lib/admin/services/money";
import type { Figures, ReceivedRow } from "@/lib/admin/services/reports";
import { Closed, type ClosedDay } from "./Closed";
import { emptyCloseDraft, keepCloseDraft, loadCloseDraft, type CloseDraft } from "./closeDraft";
import { CountHelper } from "./CountHelper";
import { Expected } from "./Expected";

const differenceWords = (dh: number) => (dh === 0 ? "The drawer is right" : `${formatDh(Math.abs(dh))} ${dh < 0 ? "short" : "over"}`);

type Props = { view: DayCloseView; day: Figures; paid: ReceivedRow[]; children: React.ReactNode };

const never = () => () => {};

/** The kept count lives on the phone, so the form is drawn there and not on the server. */
export function CloseDay(props: Props) {
  const onPhone = useSyncExternalStore(never, () => true, () => false);
  return onPhone ? <Form {...props} /> : <Body><p className="text-soft" role="status">Loading…</p></Body>;
}

/** `children` sit under the count and above the bar, so the bar's spacer stays at the foot of the page. */
function Form({ view, day, paid, children }: Props) {
  const router = useRouter();
  const save = useAction("cash.close");
  const [kept] = useState(() => loadCloseDraft(view.day, view.expectedDh));
  const [key, renew] = useSaveKey(kept.draft.key);
  const [draft, setDraft] = useState<CloseDraft>(kept.draft);
  const { opening, counted, takeOut, note } = draft;
  const set = (part: Partial<CloseDraft>) => setDraft((d) => ({ ...d, ...part, ...("counted" in part || "pieces" in part ? { day: view.day, expectedDh: view.expectedDh } : {}) }));
  useEffect(() => keepCloseDraft({ ...draft, key: key() }), [draft, key]);
  const [peek, setPeek] = useState(false);
  const [counting, setCounting] = useState(false);
  const [done, setDone] = useState<ClosedDay | null>(null);

  // A sale was made while counting: fetch the new figures, keep what was typed.
  useEffect(() => { if (save.error?.code === "changed") router.refresh(); }, [save.error, router]);

  const openingDh = view.started ? 0 : parseAmount(opening);
  const countedDh = parseAmount(counted);
  const takenDh = takeOut.trim() === "" ? 0 : parseAmount(takeOut);
  const expected = openingDh === null ? null : view.expectedDh + openingDh;
  const difference = countedDh === null || expected === null ? null : countedDh - expected;
  const tooMuch = countedDh !== null && takenDh !== null && takenDh > countedDh;
  const left = countedDh === null || takenDh === null || tooMuch ? null : countedDh - takenDh;
  const needsNote = difference !== null && difference !== 0;
  const ready = difference !== null && left !== null && (!needsNote || note.trim() !== "");
  const last = view.counts[0];

  async function close() {
    if (countedDh === null || takenDh === null || difference === null || !ready) return;
    const result = await save.run({ key: key(), countedDh, takenOutDh: takenDh, note: needsNote ? note : "", expectedDh: view.expectedDh, openingDh: view.started ? undefined : openingDh });
    if (!result) return;
    renew();
    keepCloseDraft(null); // at once: the screen may already have been left
    // The day's figures as they were when it was closed: after midnight the page moves on to the new day.
    setDone({ differenceDh: result.differenceDh, countedDh, takenDh, day, paid, title: view.day === view.today ? "Today" : "Yesterday" });
    setDraft(emptyCloseDraft(view.day, view.expectedDh)); setPeek(false);
    toast("Day closed");
    window.scrollTo({ top: 0 });
    router.refresh();
  }

  if (done) {
    return (
      <>
        <Closed result={done} words={differenceWords(done.differenceDh)} onAgain={() => setDone(null)} />
        {children}
      </>
    );
  }

  return (
    <>
      {last && view.lastDay === view.today && <Notice tone="info">You already closed today at {timeLabel(last.at)}. Count again if cash moved since.</Notice>}
      {kept.moved && counted === "" && <Notice tone="gold">Cash moved since you started counting. Count again.</Notice>}
      <Panel title="Count the cash">
        <div className="flex flex-col items-start gap-4">
          {!view.started && (
            <div className="w-full">
              <MoneyField label="Cash in the drawer before your first sale here" hint="Asked only this once. Type 0 if it was empty." value={opening} onChange={(v) => set({ opening: v })} />
            </div>
          )}
          <div className="w-full">
            <MoneyField label="Cash in the drawer now" value={counted} onChange={(v) => set({ counted: v })} />
          </div>
          <Button onClick={() => setCounting(true)}>Count notes and coins</Button>
          {countedDh === null && !peek && <Button kind="quiet" onClick={() => setPeek(true)}>Show what should be there</Button>}
        </div>
      </Panel>

      {difference !== null && (
        <div aria-live="polite">
          <Notice tone={difference === 0 ? "good" : difference < 0 ? "bad" : "gold"} title={differenceWords(difference)} />
        </div>
      )}
      {needsNote && <TextField label={difference < 0 ? "Why is it short?" : "Why is it over?"} hint="A few words, needed to close." value={note} onChange={(v) => set({ note: v })} maxLength={500} />}

      {(countedDh !== null || peek) && (
        <Panel title={last ? `Since the last count: ${momentLabel(last.at)}` : "What should be there"}>
          <Expected view={view} openingDh={openingDh} />
        </Panel>
      )}

      {countedDh !== null && (
        <Panel>
          <MoneyField label="How much are you taking out?" optional value={takeOut} onChange={(v) => set({ takeOut: v })}
            error={tooMuch ? "That is more than you counted" : null} hint={left === null ? undefined : `${formatDh(left)} stays for tomorrow`} />
        </Panel>
      )}

      <ActionError error={save.error} />
      {children}
      <TillBar label={left === null ? undefined : "Stays for tomorrow"} amount={left === null ? undefined : formatDh(left)}>
        <Button kind="main" size="lg" busy={save.busy} disabled={!ready} onClick={close}>Close the day</Button>
      </TillBar>
      <CountHelper open={counting} counts={draft.pieces} onCounts={(pieces) => set({ pieces })} onClose={() => setCounting(false)} onUse={(typed) => { set({ counted: typed }); setCounting(false); }} />
    </>
  );
}
