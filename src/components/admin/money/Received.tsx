/** Money that really moved, by how it was paid. */

import { formatDh, METHOD } from "@/components/admin/format";
import type { ReceivedRow } from "@/lib/admin/services/reports";

export function Received({ rows }: { rows: ReceivedRow[] }) {
  if (rows.length === 0) return <p className="text-soft">No money received in this period.</p>;
  const sum = (pick: (r: ReceivedRow) => number) => rows.reduce((a, r) => a + pick(r), 0);
  return (
    <table className="w-full text-right text-sm tabular-nums sm:text-base">
      <caption className="sr-only">Money received and given back, by how it was paid</caption>
      <thead className="text-sm text-soft">
        <tr>
          <th scope="col" className="pb-1 text-left font-medium">How</th>
          <th scope="col" className="pb-1 pl-3 sm:pl-4 font-medium">Received</th>
          <th scope="col" className="pb-1 pl-3 sm:pl-4 font-medium">Given back</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {rows.map((r) => (
          <tr key={r.method}>
            <th scope="row" className="py-2 text-left font-medium">{METHOD[r.method] ?? r.method}</th>
            <td className="py-2 pl-3 sm:pl-4">{formatDh(r.in_dh)}</td>
            <td className="py-2 pl-3 sm:pl-4 text-soft">{formatDh(r.out_dh)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot className="border-t-2 border-ink font-bold">
        <tr>
          <th scope="row" className="pt-2 text-left">Total</th>
          <td className="pt-2 pl-3 sm:pl-4">{formatDh(sum((r) => r.in_dh))}</td>
          <td className="pt-2 pl-3 sm:pl-4">{formatDh(sum((r) => r.out_dh))}</td>
        </tr>
      </tfoot>
    </table>
  );
}
