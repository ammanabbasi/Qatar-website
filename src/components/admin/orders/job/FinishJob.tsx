"use client";

/**
 * The end of a job: agree the final price and the warranty, then take payment.
 * Money already held for the customer pays first, so only the rest is asked for.
 */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "@/components/admin/format";
import { PaySheet, type Payment } from "@/components/admin/PaySheet";
import { ActionError, Button, Facts, MoneyField, Notice, Sheet, TillBar, toast, Toggle, typedAmount, useAction, useSaveKey } from "@/components/admin/ui";
import type { CustomerRow } from "@/lib/admin/services/customers";
import { mulDiv } from "@/lib/admin/money";
import { WarrantyFields } from "./WarrantyFields";
import { warrantyInput, warrantyProblem, type WarrantyDraft } from "./warranty";

export type FinishingJob = {
  id: number; title: string; priceDh: number | null; bookedFor: string | null; note: string | null;
  fitterId: number | null; feeDh: number | null;
};

export function FinishJob({ job, noFilm, customer, holdsDh, taxRateBp, taxName, showFee, warranty: startWarranty }: {
  job: FinishingJob;
  /** A film package with no film taken off the shelf for it. */
  noFilm: boolean;
  customer: Pick<CustomerRow, "credit_on" | "credit_limit_dh" | "owes_dh">;
  holdsDh: number; taxRateBp: number; taxName: string; showFee: boolean; warranty: WarrantyDraft;
}) {
  const router = useRouter();
  const save = useAction("job.save");
  const finish = useAction("job.finish");
  const [key, renew] = useSaveKey();
  const [step, setStep] = useState<"details" | "pay" | null>(null);
  const [price, setPrice] = useState("");
  const [fee, setFee] = useState("");
  const [useHeld, setUseHeld] = useState(true);
  const [warranty, setWarranty] = useState(startWarranty);

  const priceDh = parseAmount(price);
  const feeDh = parseAmount(fee);
  const askFee = showFee && job.fitterId !== null;
  const taxDh = priceDh === null ? 0 : mulDiv(priceDh, taxRateBp, 10_000);
  const totalDh = (priceDh ?? 0) + taxDh;
  const usedDh = useHeld ? Math.min(holdsDh, totalDh) : 0;
  const leftDh = totalDh - usedDh;
  const problem = priceDh === null ? "Enter the final price" : askFee && feeDh === null ? "Enter the fitter's fee, 0 if there is none" : warrantyProblem(warranty);

  const start = () => {
    save.clear();
    finish.clear();
    setPrice(typedAmount(job.priceDh));
    setFee(typedAmount(job.feeDh));
    setWarranty(startWarranty); // film recorded since the page opened is on it
    setStep("details");
  };

  const pay = async (payments: Payment[], cashGivenDh?: number) => {
    if (priceDh === null) return;
    // The job is finished at the price it holds, so a changed price or fee is saved first.
    if (priceDh !== job.priceDh || (askFee && feeDh !== job.feeDh)) {
      const saved = await save.run({ id: job.id, title: job.title, priceDh, bookedFor: job.bookedFor, note: job.note, fitterId: job.fitterId, fitterFeeDh: askFee ? feeDh : job.feeDh });
      if (!saved) return;
    }
    const account = usedDh + payments.filter((p) => p.method === "account").reduce((a, p) => a + p.amountDh, 0);
    const all: Payment[] = [...(account > 0 ? [{ method: "account" as const, amountDh: account }] : []), ...payments.filter((p) => p.method !== "account")];
    const done = await finish.run({ key: key(), jobId: job.id, payments: all, cashGivenDh, warranty: warrantyInput(warranty) });
    if (!done) return;
    renew();
    toast("Job finished");
    setStep(null);
    router.refresh();
  };

  return (
    <>
      {/* No amount beside it: on a phone the button needs the whole bar, and the price is at the top. */}
      <TillBar>
        <Button kind="main" size="lg" onClick={start}>Finish and take payment</Button>
      </TillBar>

      <Sheet open={step === "details"} onClose={() => setStep(null)} title="Finish job"
        footer={<Button kind="main" size="lg" full disabled={problem !== null} onClick={() => setStep("pay")}>{problem ? "Take payment" : leftDh === 0 ? "Check and finish" : `Take payment, ${formatDh(leftDh)}`}</Button>}>
        {noFilm && <Notice tone="gold">No film recorded for this job, so stock and profit will be wrong. Close this and tap Record film used.</Notice>}
        <MoneyField label="Final price" value={price} onChange={setPrice} />
        {askFee && <MoneyField label="Fitter's fee" hint="0 if there is none." value={fee} onChange={setFee} />}
        {holdsDh > 0 && <Toggle label="Use the money we hold" hint={`${formatDh(holdsDh)} paid in advance`} checked={useHeld} onChange={setUseHeld} />}
        {priceDh !== null && (taxDh > 0 || usedDh > 0) && (
          <Facts rows={[
            taxDh > 0 && [taxName, formatDh(taxDh)],
            taxDh > 0 && ["Total", formatDh(totalDh)],
            usedDh > 0 && ["From money held", `-${formatDh(usedDh)}`],
            usedDh > 0 && ["Left to pay", formatDh(leftDh), "strong"],
          ]} />
        )}
        <WarrantyFields value={warranty} onChange={setWarranty} />
        {problem && <Notice tone="gold">{problem}.</Notice>}
        <ActionError error={finish.error ?? save.error} />
      </Sheet>

      <PaySheet key={leftDh} open={step === "pay"} onClose={() => setStep("details")} totalDh={leftDh}
        customer={{ ...customer, owes_dh: customer.owes_dh + usedDh }} finish="Finish job" busy={save.busy || finish.busy} error={finish.error ?? save.error} onPay={pay} />
    </>
  );
}
