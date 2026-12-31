"use client";

import { formatDh } from "@/components/admin/format";
import { Button, CountField, parseCount, Sheet, typedAmount } from "@/components/admin/ui";

/** Qatar's notes and coins, in dirhams. */
const PIECES: { dh: number; label: string }[] = [
  ...[500, 200, 100, 50, 10, 5, 1].map((riyals) => ({ dh: riyals * 100, label: `QAR ${riyals} notes` })),
  { dh: 50, label: "50 dirham coins" },
  { dh: 25, label: "25 dirham coins" },
];

type Props = { open: boolean; counts: Record<number, string>; onCounts: (counts: Record<number, string>) => void; onClose: () => void; onUse: (typed: string) => void };

export function CountHelper({ open, counts, onCounts, onClose, onUse }: Props) {
  const total = PIECES.reduce((a, p) => a + (parseCount(counts[p.dh] ?? "") ?? 0) * p.dh, 0);
  return (
    <Sheet open={open} onClose={onClose} title="Count notes and coins"
      footer={<Button kind="main" size="lg" full onClick={() => onUse(typedAmount(total))}>Use {formatDh(total)}</Button>}>
      <p className="text-soft">Type how many you have of each.</p>
      <div className="grid grid-cols-2 gap-3">
        {PIECES.map((p) => <CountField key={p.dh} label={p.label} value={counts[p.dh] ?? ""} onChange={(v) => onCounts({ ...counts, [p.dh]: v })} />)}
      </div>
      {total > 0 && <Button kind="quiet" onClick={() => onCounts({})}>Start again</Button>}
    </Sheet>
  );
}
