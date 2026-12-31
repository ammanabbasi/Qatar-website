"use client";

/** Simple questions in, the people who said yes out. Nothing is sent from here. */

import { useEffect, useRef, useState } from "react";
import type { CampaignFilter, CampaignPerson } from "@/lib/admin/services/campaigns";
import { formatDh, fullDay, itemLabel, mobileLabel } from "../format";
import { Icon } from "../icons";
import { ItemPicker } from "../ItemPicker";
import { ActionError, Button, Choice, CountField, Empty, LinkButton, MoneyField, Panel, Row, SelectField, TextField, TillBar, Toggle, useAction } from "../ui";
import { filterOf, monthsError, nothingAsked, type Asked } from "./filters";
import { FirstFew } from "./FirstFew";
import { customerName } from "./words";

const STARTS: { label: string; asked: Partial<Asked> }[] = [
  { label: "Bought ceramic coating over 12 months ago", asked: { category: "ceramic", older: "12" } },
  { label: "Warranty ends in the next 3 months", asked: { ending: "3" } },
  { label: "Spent over QAR 1,000", asked: { spent: "1000" } },
];

type Result = { filter: string; people: CampaignPerson[]; withoutPermission: number };

export function ListBuilder({ categories, makes }: { categories: { value: string; label: string }[]; makes: string[] }) {
  const find = useAction("campaign.list");
  const [asked, setAsked] = useState<Asked>(nothingAsked);
  const [result, setResult] = useState<Result | null>(null);
  const [picking, setPicking] = useState(false);
  const found = useRef<HTMLDivElement>(null);
  const set = <K extends keyof Asked>(key: K) => (value: Asked[K]) => setAsked((old) => ({ ...old, [key]: value }));
  const filter = filterOf(asked);
  const fresh = result !== null && filter !== null && result.filter === JSON.stringify(filter);

  async function show(wanted: CampaignFilter | null) {
    if (!wanted) return;
    const done = await find.run(wanted);
    if (done) setResult({ ...done, filter: JSON.stringify(wanted) });
  }
  // The answer is below a long form on a phone: bring it into view.
  useEffect(() => { if (result) found.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [result]);

  return (
    <>
      <Panel title="Quick start">
        <div className="flex flex-col gap-2">
          {STARTS.map((s) => (
            <Button key={s.label} full className="py-2" onClick={() => { const next = { ...nothingAsked, ...s.asked }; setAsked(next); void show(filterOf(next)); }}>{s.label}</Button>
          ))}
        </div>
      </Panel>

      <Panel title="Or choose who">
        <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); void show(filter); }}>
          <SelectField label="What did they buy?" value={asked.category} onChange={(category) => setAsked((a) => ({ ...a, category, items: [] }))}
            options={[{ value: "", label: asked.items.length ? "The items below" : "Anything" }, ...categories]} />
          {asked.items.length > 0 && (
            <ul className="flex flex-col gap-2">
              {asked.items.map((i) => (
                <li key={i.id} className="flex items-center gap-2 rounded-key bg-sunk py-1 pr-1 pl-3">
                  <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{i.label}</span>
                  <button type="button" aria-label={`Remove ${i.label}`} className="grid size-11 shrink-0 place-items-center rounded-key hover:bg-line" onClick={() => set("items")(asked.items.filter((x) => x.id !== i.id))}><Icon name="close" size={18} /></button>
                </li>
              ))}
            </ul>
          )}
          <div><Button icon="search" onClick={() => setPicking(true)}>Choose exact items</Button></div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CountField label="Last bought longer ago than" optional unit="months" value={asked.older} onChange={set("older")} error={monthsError(asked.older)} />
            <CountField label="Bought within the last" optional unit="months" value={asked.within} onChange={set("within")} error={monthsError(asked.within)} />
            <CountField label="Warranty ends within" optional unit="months" value={asked.ending} onChange={set("ending")} error={monthsError(asked.ending)} />
            <MoneyField label="Spent at least" optional value={asked.spent} onChange={set("spent")} />
          </div>
          <TextField label="Car make" optional list="list-makes" autoCapitalize="words" maxLength={60} value={asked.make} onChange={set("make")} />
          <datalist id="list-makes">{makes.map((m) => <option key={m} value={m} />)}</datalist>
          <Choice label="Their language" value={asked.language} onChange={set("language")} options={[{ value: "any", label: "Any" }, { value: "en", label: "English" }, { value: "ar", label: "Arabic" }]} />
          <Toggle label="Wholesale customers only" checked={asked.wholesale} onChange={set("wholesale")} />
          <button type="submit" className="sr-only" tabIndex={-1} aria-hidden>Show list</button>
        </form>
      </Panel>

      <ActionError error={find.error} />
      {result && (
        <div ref={found} className="flex scroll-mt-4 flex-col gap-3">
          <div role="status">
            <p className="text-2xl font-bold">{result.people.length} {result.people.length === 1 ? "person" : "people"} said yes</p>
            {result.withoutPermission > 0 && (
              <p className="text-soft">{result.withoutPermission === 1 ? "1 more person matches but has not said yes, so they are left out." : `${result.withoutPermission} more people match but have not said yes, so they are left out.`}</p>
            )}
            {!fresh && <p className="font-medium text-gold-ink">You changed the choices. Show the list again.</p>}
          </div>
          {result.people.length > 0 ? (
            <Panel pad={false}>
              <FirstFew show={30} rows={result.people.map((p) => (
                <Row key={p.id} href={`/admin/customers/${p.id}`} title={customerName(p)}
                  sub={[p.name ? mobileLabel(p.mobile) : "", p.last_bought ? `Last bought ${fullDay(p.last_bought)}` : "", `Spent ${formatDh(p.spent_dh)}`].filter(Boolean).join(", ")} />
              ))} />
            </Panel>
          ) : <Empty title="Nobody to contact" text="Try fewer choices, or ask customers if they want offers and save their answer." />}
        </div>
      )}

      <TillBar>
        {fresh && result.people.length > 0
          ? <LinkButton kind="main" size="lg" icon="down" href={`/api/admin/export/campaign?filter=${encodeURIComponent(result.filter)}`}>Download Excel</LinkButton>
          : <Button kind="main" size="lg" busy={find.busy} disabled={!filter} onClick={() => void show(filter)}>Show list</Button>}
      </TillBar>
      <ItemPicker open={picking} onClose={() => setPicking(false)} many title={asked.items.length ? `Items chosen: ${asked.items.length}` : "Which items?"}
        onPick={(i) => setAsked((a) => (a.items.some((x) => x.id === i.id) || a.items.length >= 50 ? a : { ...a, category: "", items: [...a.items, { id: i.id, label: itemLabel(i) }] }))} />
    </>
  );
}
