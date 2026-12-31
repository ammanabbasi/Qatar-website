"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { normaliseMobile } from "@/lib/payments/validate";
import { formatDh, fullDay, latinDigits, parseAmount } from "../format";
import { ActionError, Button, Choice, Facts, Panel, Sheet, TextField, toast, Toggle, typedAmount, useAction } from "../ui";
import { CreditFields } from "./CreditFields";
import { saveInput, type EditableCustomer } from "./words";

export function Details({ customer: c, since, canCredit }: { customer: EditableCustomer; since: string; canCredit: boolean }) {
  const [editing, setEditing] = useState(false);
  return (
    <Panel title="Details" action={<Button icon="edit" onClick={() => setEditing(true)}>Change</Button>}>
      <Facts rows={[
        ["Name", c.name || "Not saved"],
        c.company ? ["Company", c.company] : null,
        c.email ? ["Email", c.email] : null,
        ["Language", c.language === "ar" ? "Arabic" : "English"],
        ["Wholesale", c.wholesale ? "Yes" : "No"],
        ["Pay later", c.credit_on ? `Up to ${formatDh(c.credit_limit_dh)}` : "Not allowed"],
        ["Customer since", fullDay(since)],
      ]} />
      {editing && <Edit customer={c} canCredit={canCredit} onClose={() => setEditing(false)} />}
    </Panel>
  );
}

function Edit({ customer: c, canCredit, onClose }: { customer: EditableCustomer; canCredit: boolean; onClose: () => void }) {
  const router = useRouter();
  const save = useAction("customer.save");
  const [f, setF] = useState({
    mobile: c.mobile, name: c.name, email: c.email ?? "", company: c.company ?? "", language: c.language, wholesale: c.wholesale,
    creditOn: c.credit_on, limit: c.credit_on ? typedAmount(c.credit_limit_dh) : "",
  });
  const [tried, setTried] = useState(false);
  const set = <K extends keyof typeof f>(key: K) => (value: (typeof f)[K]) => setF((old) => ({ ...old, [key]: value }));
  const mobile = normaliseMobile(f.mobile.replace(/[.-]/g, ""));
  const limit = parseAmount(f.limit);
  const badLimit = canCredit && f.creditOn && !(limit !== null && limit > 0);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTried(true);
    if (!mobile || badLimit) return;
    const done = await save.run({
      ...saveInput(c), mobile, name: f.name, email: f.email, company: f.company, language: f.language, wholesale: f.wholesale,
      ...(canCredit ? { creditOn: f.creditOn, creditLimitDh: f.creditOn ? limit : 0 } : {}),
    });
    if (!done) return;
    toast("Changes saved");
    onClose();
    router.refresh();
  }

  return (
    <Sheet open onClose={onClose} title="Change details" footer={<Button kind="main" size="lg" full type="submit" form="details" busy={save.busy}>Save changes</Button>}>
      <form id="details" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <TextField label="Mobile number" type="tel" inputMode="tel" value={f.mobile} onChange={(v) => set("mobile")(latinDigits(v))}
          hint="Changing the number keeps all their history." error={tried && !mobile ? "Type the full mobile number." : null} />
        <TextField label="Name" optional autoCapitalize="words" maxLength={120} value={f.name} onChange={set("name")} />
        <TextField label="Company" optional maxLength={120} value={f.company} onChange={set("company")} />
        <TextField label="Email" optional type="email" inputMode="email" maxLength={120} value={f.email} onChange={set("email")} />
        <Choice label="Language for messages" value={f.language} onChange={set("language")} options={[{ value: "en", label: "English" }, { value: "ar", label: "Arabic" }]} />
        <Toggle label="Wholesale customer" hint="A workshop or shop that buys to resell or use at work." checked={f.wholesale} onChange={set("wholesale")} />
        {canCredit && <CreditFields on={f.creditOn} onToggle={set("creditOn")} limit={f.limit} onLimit={set("limit")} error={tried && badLimit ? "Type the most they may owe." : null} />}
        <ActionError error={save.error} />
      </form>
    </Sheet>
  );
}
