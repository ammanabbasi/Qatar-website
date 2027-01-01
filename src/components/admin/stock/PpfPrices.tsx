"use client";

/** The installed PPF package prices, one film at a time. Only what changed is sent. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDh, parseAmount } from "../format";
import { ActionError, Body, Button, Choice, MoneyField, Notice, Panel, TillBar, toast, typedAmount, useAction } from "../ui";
import { useLeaveWarning } from "./useLeaveWarning";

type Price = { film: string; coverage: string; body: string; price_dh: number };
type Named = { key: string; name: string; note?: string };

const keyOf = (p: { film: string; coverage: string; body: string }) => `${p.film}/${p.coverage}/${p.body}`;

export function PpfPrices({ prices: loaded, films, coverages, bodies }: { prices: Price[]; films: Named[]; coverages: Named[]; bodies: Named[] }) {
  const router = useRouter();
  // Updated as soon as a save succeeds, so the old price never flashes back.
  const [prices, setPrices] = useState(loaded);
  const [film, setFilm] = useState(films[0]?.key ?? "");
  const [typed, setTyped] = useState<Record<string, string>>({});
  const save = useAction("ppf.prices");

  const valueOf = (p: Price) => typed[keyOf(p)] ?? typedAmount(p.price_dh);
  // Whole riyals, one riyal or more: what the server takes.
  const wrong = (text: string) => { const dh = parseAmount(text); return dh === null || dh < 100 || dh % 100 !== 0; };
  const bad = prices.filter((p) => wrong(valueOf(p)));
  const changed = prices.filter((p) => !wrong(valueOf(p)) && parseAmount(valueOf(p)) !== p.price_dh);

  useLeaveWarning(changed.length > 0 || bad.length > 0);

  const submit = async () => {
    if (bad.length > 0 || changed.length === 0) return;
    const sent = changed.map((p) => ({ film: p.film, coverage: p.coverage, body: p.body, priceDh: parseAmount(valueOf(p))! }));
    const done = await save.run({ prices: sent });
    if (!done) return;
    toast(done.changed === 1 ? "1 price saved" : `${done.changed} prices saved`);
    const now = new Map(sent.map((p) => [keyOf(p), p.priceDh]));
    setPrices((all) => all.map((p) => ({ ...p, price_dh: now.get(keyOf(p)) ?? p.price_dh })));
    setTyped({});
    router.refresh();
  };

  const chosen = films.find((f) => f.key === film);
  const filmName = chosen?.name ?? "";
  return (
    <Body>
      <p className="text-soft">The price of film and fitting together. The website shows a new price within a minute.</p>
      <Choice label="Film" value={film} onChange={setFilm} columns={3} options={films.map((f) => ({ value: f.key, label: f.name.replace("Weather Armor ", "") }))} />
      {chosen?.note && <p className="text-soft">{chosen.note}</p>}
      {coverages.map((c) => (
        <Panel key={c.key} title={`${c.name}, ${filmName.replace("Weather Armor ", "")}`}>
          <div className="grid gap-3 sm:grid-cols-3">
            {bodies.map((b) => {
              const p = prices.find((x) => x.film === film && x.coverage === c.key && x.body === b.key);
              if (!p) return null;
              const id = keyOf(p);
              const now = valueOf(p);
              return (
                <MoneyField key={id} label={b.name} value={now} onChange={(v) => { setTyped((t) => ({ ...t, [id]: v })); save.clear(); }}
                  error={wrong(now) && parseAmount(now) !== null ? "Whole riyals only" : now.trim() === "" ? "Type the price" : null}
                  hint={!wrong(now) && parseAmount(now) !== p.price_dh ? `Was ${formatDh(p.price_dh)}` : undefined} />
              );
            })}
          </div>
        </Panel>
      ))}
      {bad.length > 0 && <Notice tone="bad">Check the prices of {[...new Set(bad.map((p) => films.find((f) => f.key === p.film)?.name ?? p.film))].join(" and ")}.</Notice>}
      <ActionError error={save.error} />
      <TillBar label={changed.length === 0 ? "No changes" : changed.length === 1 ? "1 price changed" : `${changed.length} prices changed`}>
        <Button kind="main" size="lg" busy={save.busy} disabled={changed.length === 0 || bad.length > 0} onClick={submit}>Save prices</Button>
      </TillBar>
    </Body>
  );
}
