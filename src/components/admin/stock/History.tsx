"use client";

/** Every change to one item's stock, newest first. */

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { StockHistoryRow } from "@/lib/admin/services/stock";
import { momentLabel } from "../format";
import { ActionError, Button, Panel, Row, Rows, useAction } from "../ui";

const PAGE = 100; // what the server sends at a time

export function History({ variantId, first, gone }: { variantId: number; first: StockHistoryRow[]; gone?: boolean }) {
  const router = useRouter();
  const [older, setOlder] = useState<StockHistoryRow[]>([]);
  const [more, setMore] = useState(first.length === PAGE);
  const [lookingUp, setLookingUp] = useState(false);
  const load = useAction("stock.history");
  const find = useAction("sell.list");
  const rows = [...first, ...older];

  const showOlder = async () => {
    const next = await load.run({ variantId, before: rows[rows.length - 1].id });
    if (!next) return;
    setOlder((o) => [...o, ...next]);
    setMore(next.length === PAGE);
  };
  // The record holds the receipt number; the sale's page needs its own address.
  const openSale = async (no: string) => {
    setLookingUp(true);
    const found = await find.run({ q: no });
    const sale = found?.find((s) => s.no === no);
    // The search returns the newest matches only; an old one is found from the sales list.
    if (found) router.push(sale ? `/admin/sales/${sale.id}` : "/admin/sales");
    setLookingUp(false);
  };

  return (
    <Panel title="History" pad={false}>
      {rows.length === 0 ? <p className="p-4 text-soft">{gone ? "Nothing ever happened to this item." : "Nothing has happened to this item yet. Count it or receive stock."}</p> : (
        <Rows>
          {rows.map((r) => {
            const sale = r.ref?.startsWith("S-") ? r.ref : null;
            return (
              <Row key={r.id} onClick={sale ? () => void openSale(sale) : undefined} disabled={lookingUp}
                title={r.what}
                sub={
                  <>
                    <span className="block">{momentLabel(r.at)} by {r.who}</span>
                    {r.note && r.note !== r.ref && <span className="block">{r.note}</span>}
                    {r.ref && <span className={sale ? "block font-medium text-info underline" : "block"}>{r.ref}</span>}
                  </>
                }
                end={r.change === "0" ? "No change" : r.change}
                endSub={`Left: ${r.after}`} />
            );
          })}
        </Rows>
      )}
      {(more || load.error || find.error) && (
        <div className="flex flex-col gap-3 border-t border-line p-4">
          <ActionError error={load.error ?? find.error} />
          {more && <Button busy={load.busy} onClick={showOlder}>Show older</Button>}
        </div>
      )}
    </Panel>
  );
}
