"use client";

/** The one button that moves a website order on, and the payment check. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ActionError, Button, LinkButton, Sheet, TextField, TillBar, toast, useAction } from "@/components/admin/ui";

export type OnlineNext =
  | { do: "ready" | "done" | "closed"; saleHref?: string }
  | { do: "fill"; variantId: number; item: string; saleHref: string }
  | { do: "restock"; variantId: number; item: string; saleHref: string }
  | { do: "check" }
  | { do: "customer"; href: string };

const STEPS = {
  ready: { button: "Mark as ready", toast: "Marked ready to go" },
  done: { button: "Mark as handed over", toast: "Marked handed over" },
  closed: { button: "Close this order", toast: "Order closed" },
} as const;

export function OnlineActions({ id, label, amount, next }: { id: string; label: string; amount: string; next: OnlineNext }) {
  const router = useRouter();
  const step = useAction("order.step");
  const fill = useAction("stock.fill");

  if (next.do === "check") return <CheckPayment id={id} label={label} amount={amount} />;

  const move = async (to: "ready" | "done" | "closed") => {
    if (!(await step.run({ id, step: to }))) return;
    toast(STEPS[to].toast);
    router.refresh();
  };
  const take = async (variantId: number) => {
    if (!(await fill.run({ variantId }))) return;
    toast("Taken from stock");
    router.refresh();
  };

  return (
    <>
      <div className="px-4 pt-5 lg:px-8"><ActionError error={step.error ?? fill.error} /></div>
      <TillBar label={label} amount={amount}>
        {next.do === "fill" ? <Button kind="main" size="lg" busy={fill.busy} onClick={() => take(next.variantId)}>Hand over from stock now</Button>
          : next.do === "restock" ? <LinkButton kind="main" size="lg" href={`/admin/stock/receive?item=${next.variantId}`}>Receive stock</LinkButton>
          : next.do === "customer" ? <LinkButton kind="main" size="lg" href={next.href}>Give the money back</LinkButton>
          : <Button kind="main" size="lg" busy={step.busy} onClick={() => move(next.do)}>{STEPS[next.do].button}</Button>}
      </TillBar>
    </>
  );
}

/** Closing without handing anything over, after the money was given back. */
export function CloseOrderButton({ id }: { id: string }) {
  const router = useRouter();
  const step = useAction("order.step");
  const close = async () => {
    if (!(await step.run({ id, step: "closed" }))) return;
    toast("Order closed");
    router.refresh();
  };
  return (
    <>
      <Button full busy={step.busy} onClick={close}>Money is given back, close this order</Button>
      <ActionError error={step.error} />
    </>
  );
}

function CheckPayment({ id, label, amount }: { id: string; label: string; amount: string }) {
  const router = useRouter();
  const save = useAction("order.checked");
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const confirm = async () => {
    if (!(await save.run({ id, note }))) return;
    toast("Payment marked as checked");
    setOpen(false);
    router.refresh();
  };
  return (
    <>
      <TillBar label={label} amount={amount}>
        <Button kind="main" size="lg" onClick={() => setOpen(true)}>I checked this</Button>
      </TillBar>
      <Sheet open={open} onClose={() => setOpen(false)} title="What did you find?"
        footer={<Button kind="main" size="lg" full busy={save.busy} disabled={!note.trim()} onClick={confirm}>Save, payment checked</Button>}>
        <TextField label="What SADAD shows" hint="For example: money arrived, sold at the counter. Or: extra payment refunded." rows={3} value={note} onChange={setNote} maxLength={500} />
        <ActionError error={save.error} />
      </Sheet>
    </>
  );
}
