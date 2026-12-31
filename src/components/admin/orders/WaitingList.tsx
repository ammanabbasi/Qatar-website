"use client";

/**
 * People waiting for items, grouped by item. The bar at the bottom always
 * holds the next person to message, so working through the list is one tap each.
 */

import Link from "next/link";
import { useState } from "react";
import { dayLabel, itemLabel, mobileLabel, today, whatsappTo } from "@/components/admin/format";
import { ActionError, Badge, Body, Button, LinkButton, Panel, Rows, Thumb, TillBar } from "@/components/admin/ui";
import type { WaitingPerson } from "@/lib/admin/services/leads";
import type { ItemRow } from "@/lib/admin/services/products";
import { CloseRequest } from "./CloseRequest";
import { itemWaitingMessage } from "./messages";
import { useMarkMessaged } from "./useMarkMessaged";
import { stockWords } from "./words";

const link = (p: WaitingPerson) =>
  whatsappTo(p.mobile, itemWaitingMessage({
    language: p.language, name: p.name, qty: p.qty, priceDh: p.price_dh, available: p.available,
    item: itemLabel({ name: p.language === "ar" ? p.item_ar : p.item, size: p.language === "ar" ? p.size_ar : p.size }),
  }));

export function WaitingList({ people, items }: { people: WaitingPerson[]; items: ItemRow[] }) {
  const [closing, setClosing] = useState<WaitingPerson | null>(null);
  const messaged = useMarkMessaged();
  // "Messaged" means they were told it is here, so only an available item is marked.
  const tap = (p: WaitingPerson) => (p.available ? () => void messaged.mark(p.id) : undefined);

  const groups = new Map<number, WaitingPerson[]>();
  for (const p of people) groups.set(p.variant_id, [...(groups.get(p.variant_id) ?? []), p]);
  const next = people.find((p) => p.available && p.status === "new");

  return (
    <>
      <Body>
        <ActionError error={messaged.error} />
        {[...groups.values()].map((group) => {
          const first = group[0];
          const stock = stockWords(items.find((i) => i.id === first.variant_id), 1);
          return (
            <Panel key={first.variant_id} pad={false}>
              <Link href={`/admin/stock/${first.variant_id}`} className="flex items-center gap-3 border-b border-line bg-ground px-4 py-3">
                <Thumb src={first.image} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold [overflow-wrap:anywhere]">{itemLabel({ name: first.item, size: first.size })}</h2>
                  <Badge tone={stock.tone}>{stock.text}</Badge>
                </div>
              </Link>
              <Rows>
                {group.map((p) => (
                  <li key={p.id} className="flex flex-col gap-3 px-4 py-3 md:flex-row md:items-center">
                    <div className="min-w-0 flex-1">
                      <Link href={`/admin/orders/request/${p.id}`} className="font-semibold underline-offset-4 [overflow-wrap:anywhere] hover:underline">{p.name || mobileLabel(p.mobile)}</Link>
                      <p className="text-sm text-soft">{mobileLabel(p.mobile)}</p>
                      <p className="text-sm text-soft">Wants {p.qty}, asked {dayLabel(today(new Date(p.at))).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}</p>
                      {p.status === "messaged" && <Badge tone="info">Messaged{p.messaged_at ? ` ${dayLabel(today(new Date(p.messaged_at))).replace(/^(Today|Yesterday)$/, (d) => d.toLowerCase())}` : ""}</Badge>}
                    </div>
                    <div className="flex gap-2 [&>:first-child]:flex-1 md:[&>:first-child]:flex-none">
                      <LinkButton href={link(p)} icon="whatsapp" onClick={tap(p)}>WhatsApp</LinkButton>
                      <LinkButton href={`/admin/sell?lead=${p.id}`}>Sell</LinkButton>
                      <Button kind="quiet" className="px-3" onClick={() => setClosing(p)}>Close</Button>
                    </div>
                  </li>
                ))}
              </Rows>
            </Panel>
          );
        })}
      </Body>
      {next && (
        <TillBar label="Next to message" amount={<span className="text-lg">{next.name || mobileLabel(next.mobile)}</span>}>
          <LinkButton kind="main" size="lg" icon="whatsapp" href={link(next)} onClick={tap(next)}>WhatsApp</LinkButton>
        </TillBar>
      )}
      <CloseRequest id={closing?.id ?? null} name={closing ? closing.name || mobileLabel(closing.mobile) : ""} onClose={() => setClosing(null)} />
    </>
  );
}
