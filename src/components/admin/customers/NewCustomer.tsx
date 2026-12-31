"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { normaliseMobile } from "@/lib/payments/validate";
import { latinDigits, parseAmount } from "../format";
import { ActionError, Button, Choice, Panel, TextField, TillBar, Toggle, toast, useAction } from "../ui";
import { CreditFields } from "./CreditFields";

export function NewCustomer({ canCredit }: { canCredit: boolean }) {
  const router = useRouter();
  const save = useAction("customer.save");
  const [f, setF] = useState({ mobile: "", name: "", email: "", company: "", note: "", language: "en" as "en" | "ar", wholesale: false, creditOn: false, limit: "" });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof f>(key: K) => (value: (typeof f)[K]) => setF((old) => ({ ...old, [key]: value }));
  const mobile = normaliseMobile(f.mobile.replace(/[.-]/g, ""));
  const limit = parseAmount(f.limit);
  const badLimit = f.creditOn && !(limit !== null && limit > 0);

  // A number that is already saved is that customer: go to them.
  useEffect(() => {
    if (save.error?.code !== "exists") return;
    const id = (save.error.data as { id?: number } | undefined)?.id;
    if (!id) return;
    toast("That number is already saved");
    router.push(`/admin/customers/${id}`);
  }, [save.error, router]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!mobile || badLimit) return;
    const done = await save.run({
      mobile, name: f.name, email: f.email, company: f.company, note: f.note, language: f.language, wholesale: f.wholesale,
      creditOn: f.creditOn, creditLimitDh: f.creditOn ? limit : 0,
    });
    if (!done) return;
    toast("Customer saved");
    router.push(`/admin/customers/${done.id}`);
  }

  return (
    <form id="new-customer" noValidate onSubmit={submit} className="flex flex-col gap-5">
      <Panel>
        <div className="flex flex-col gap-4">
          <TextField label="Mobile number" type="tel" inputMode="tel" autoFocus value={f.mobile} onChange={(v) => set("mobile")(latinDigits(v))}
            hint="8 digits in Qatar. Add the country code for other countries." error={tried && !mobile ? "Type the full mobile number." : null} />
          <TextField label="Name" optional autoCapitalize="words" maxLength={120} value={f.name} onChange={set("name")} />
        </div>
      </Panel>
      <details className="rounded-panel border border-line bg-panel">
        <summary className="flex min-h-14 items-center px-4 font-semibold">More</summary>
        <div className="flex flex-col gap-4 px-4 pb-4">
          <TextField label="Company" optional maxLength={120} value={f.company} onChange={set("company")} />
          <TextField label="Email" optional type="email" inputMode="email" maxLength={120} value={f.email} onChange={set("email")} />
          <Choice label="Language for messages" value={f.language} onChange={set("language")} options={[{ value: "en", label: "English" }, { value: "ar", label: "Arabic" }]} />
          <Toggle label="Wholesale customer" hint="A workshop or shop that buys to resell or use at work." checked={f.wholesale} onChange={set("wholesale")} />
          {canCredit && <CreditFields on={f.creditOn} onToggle={set("creditOn")} limit={f.limit} onLimit={set("limit")} error={tried && badLimit ? "Type the most they may owe." : null} />}
          <TextField label="Note" optional rows={3} maxLength={1000} value={f.note} onChange={set("note")} />
        </div>
      </details>
      {save.error?.code !== "exists" && <ActionError error={save.error} />}
      <TillBar><Button kind="main" size="lg" type="submit" form="new-customer" busy={save.busy}>Save customer</Button></TillBar>
    </form>
  );
}
