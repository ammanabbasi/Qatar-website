import Link from "next/link";
import { Notice } from "@/components/admin/ui";
import type { SaleView } from "@/lib/admin/services/sales";

/** Paid online after the last one was gone: the customer is still waiting for it. */
export function ShortNotice({ lines }: { lines: SaleView["lines"] }) {
  const short = lines.filter((l) => l.short_open > 0);
  if (short.length === 0) return null;
  return (
    <Notice tone="bad" title="Not handed over yet: out of stock">
      {short.map((l) => (
        <p key={l.id}>
          {l.variant_id === null ? l.name_en : <Link href={`/admin/stock/${l.variant_id}`} className="inline-block py-2 font-medium underline underline-offset-4">{l.size_en ? `${l.name_en} (${l.size_en})` : l.name_en}</Link>}
        </p>
      ))}
    </Notice>
  );
}
