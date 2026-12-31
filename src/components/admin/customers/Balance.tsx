"use client";

/** What a customer owes, or what the shop holds for them, and the one button that settles it. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "../format";
import { ActionError, Button, Choice, MoneyField, Sheet, TextField, toast, typedAmount, useAction, useSaveKey } from "../ui";

type Method = "cash" | "card" | "bank" | "sadad";
const METHODS: { value: Method; label: string }[] = [{ value: "cash", label: "Cash" }, { value: "card", label: "Card" }, { value: "bank", label: "Bank transfer" }, { value: "sadad", label: "SADAD" }];

export function Balance({ customerId, owesDh, canTake, canGiveBack }: { customerId: number; owesDh: number; canTake: boolean; canGiveBack: boolean }) {
  const [open, setOpen] = useState<"take" | "give" | null>(null);
  if (owesDh === 0 && !open) return null;
  const owes = owesDh > 0;
  return (
    <>
      {owesDh !== 0 && (
        <div className={`flex flex-col items-start gap-1 rounded-panel p-4 ${owes ? "bg-bad-pale text-bad" : "bg-info-pale text-info"}`}>
          <p className="text-lg font-semibold">{owes ? "They owe you" : "You hold for them"}</p>
          <p className="text-4xl font-bold tabular-nums">{formatDh(Math.abs(owesDh))}</p>
          {(owes ? canTake : canGiveBack) && <Button className="mt-2" onClick={() => setOpen(owes ? "take" : "give")}>{owes ? "Take a payment" : "Give it back"}</Button>}
        </div>
      )}
      {open && <Settle kind={open} customerId={customerId} maxDh={Math.abs(owesDh)} onClose={() => setOpen(null)} />}
    </>
  );
}

function Settle({ kind, customerId, maxDh, onClose }: { kind: "take" | "give"; customerId: number; maxDh: number; onClose: () => void }) {
  const router = useRouter();
  const take = kind === "take";
  const pay = useAction("customer.pay");
  const back = useAction("customer.payback");
  const save = take ? pay : back;
  const [key, renew] = useSaveKey();
  const [amount, setAmount] = useState(() => typedAmount(maxDh));
  const [method, setMethod] = useState<Method>("cash");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [tried, setTried] = useState(false);
  const dh = parseAmount(amount);
  const amountError = dh !== null && dh > maxDh ? `${take ? "They owe" : "You hold"} ${formatDh(maxDh)}. Type that or less.` : tried && !dh ? "Type the amount." : null;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!dh || dh > maxDh || (!take && !reason.trim())) return;
    const input = { key: key(), customerId, amountDh: dh, method };
    const done = await save.run(take ? { ...input, reference: method === "bank" ? reference : "" } : { ...input, reason });
    if (!done) return;
    renew();
    toast(take ? "Payment saved" : "Money given back");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title={take ? "Take a payment" : "Give money back"}
      footer={<Button kind="main" size="lg" full type="submit" form="settle" busy={save.busy}>{take ? "Save payment" : "Give money back"}</Button>}>
      <form id="settle" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <MoneyField label={take ? "How much are they paying?" : "How much are you giving back?"} hint={take ? "Part of it is fine." : undefined} value={amount} onChange={setAmount} error={amountError} />
        <Choice label={take ? "How did they pay?" : "How are you paying it back?"} columns={2} value={method} onChange={setMethod} options={METHODS} />
        {take && method === "bank" && <TextField label="Transfer reference" optional maxLength={80} value={reference} onChange={setReference} />}
        {!take && <TextField label="Why are you giving it back?" maxLength={300} value={reason} onChange={setReason} error={tried && !reason.trim() ? "Write the reason." : null} />}
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
