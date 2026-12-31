/** Earlier counts, newest first. */

import { formatDh, momentLabel } from "@/components/admin/format";
import { Badge, Panel, Row, Rows } from "@/components/admin/ui";
import type { DayCloseView } from "@/lib/admin/services/money";

export function PastCloses({ counts }: { counts: DayCloseView["counts"] }) {
  if (counts.length === 0) return null;
  return (
    <Panel title="Earlier counts" pad={false}>
      <Rows>
        {counts.map((c) => (
          <Row key={c.id} title={momentLabel(c.at)}
            sub={[`Took out ${formatDh(c.taken_out_dh)}, left ${formatDh(c.left_dh)}`, c.note].filter(Boolean).join(". ")}
            end={formatDh(c.counted_dh)}
            endSub={c.difference_dh === 0 ? <Badge tone="good">Right</Badge>
              : <Badge tone={c.difference_dh < 0 ? "bad" : "gold"}>{formatDh(Math.abs(c.difference_dh))} {c.difference_dh < 0 ? "short" : "over"}</Badge>} />
        ))}
      </Rows>
    </Panel>
  );
}
