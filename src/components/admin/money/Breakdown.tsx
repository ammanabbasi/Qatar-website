/** A table on a computer; on a phone each line is a row showing the last column, the one that matters. */

import Link from "next/link";
import { Badge, Empty, Panel, Row, Rows } from "@/components/admin/ui";

export type BreakRow = { key: string; title: string; href?: string; sub: string; cells: string[]; noCost?: boolean };
export type BreakTable = { first: string; head: string[]; rows: BreakRow[]; total: string[] };

const noCostBadge = <Badge tone="gold">Cost missing</Badge>;

export function Breakdown({ first, head, rows, total }: BreakTable) {
  if (rows.length === 0) return <Empty title="Nothing in this period" text="Sales and expenses show here as you record them." />;
  const last = head.length - 1;
  return (
    <>
      <Panel pad={false} className="lg:hidden">
        <Rows>
          {rows.map((r) => (
            <Row key={r.key} href={r.href} title={r.title} sub={<>{r.sub}{r.noCost && <span className="block">{noCostBadge}</span>}</>} end={r.cells[last]} endSub={head[last].toLowerCase()} />
          ))}
          <Row title="Total" end={total[last]} endSub={head[last].toLowerCase()} />
        </Rows>
      </Panel>
      <Panel pad={false} className="hidden lg:block">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-sm tabular-nums">
            <caption className="sr-only">By {first.toLowerCase()}</caption>
            <thead className="border-b border-line align-bottom text-soft">
              <tr>
                <th scope="col" className="px-3 py-2 text-left font-medium">{first}</th>
                {head.map((h) => <th key={h} scope="col" className="px-2 py-2 font-medium last:pr-3">{h}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.key} className="hover:bg-ground">
                  <th scope="row" className="px-3 py-1 text-left font-medium [overflow-wrap:anywhere]">
                    {r.href ? <Link href={r.href} className="inline-flex min-h-11 items-center underline underline-offset-4">{r.title}</Link> : <span className="inline-flex min-h-11 items-center">{r.title}</span>}
                    {r.noCost && <span className="block pb-1">{noCostBadge}</span>}
                  </th>
                  {r.cells.map((c, i) => <td key={head[i]} className="px-2 py-1 whitespace-nowrap last:pr-3 last:font-semibold">{c}</td>)}
                </tr>
              ))}
            </tbody>
            <tfoot className="border-t-2 border-ink font-bold">
              <tr>
                <th scope="row" className="px-3 py-3 text-left">Total</th>
                {total.map((c, i) => <td key={head[i]} className="px-2 py-3 whitespace-nowrap last:pr-3">{c}</td>)}
              </tr>
            </tfoot>
          </table>
        </div>
      </Panel>
    </>
  );
}
