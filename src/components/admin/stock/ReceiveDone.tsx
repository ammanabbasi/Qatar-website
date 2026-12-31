/** What just arrived, and who has been waiting for it. */

import { formatDh } from "../format";
import { Body, Button, Facts, LinkButton, Notice, Panel, Row, Rows, TillBar } from "../ui";

export type Received = {
  no: string; again: boolean; totalDh: number; paidDh: number; waiting: number;
  lines: { id: number; name: string; came: string }[];
};

export function ReceiveDone({ done, canOrders, onAnother }: { done: Received; canOrders: boolean; onAnother: () => void }) {
  const tell = done.waiting > 0 && canOrders;
  return (
    <Body>
      {done.again ? (
        <Notice tone="gold" title={`This delivery was already saved as ${done.no}`}>
          It was received the first time. If you changed something since, open the items and check them.
        </Notice>
      ) : (
        <>
          <Notice tone="good" title={`Delivery ${done.no} is on the shelf`} />
          {done.waiting > 0 && <Notice tone="gold" title={done.waiting === 1 ? "1 person is waiting for something in it" : `${done.waiting} people are waiting for something in it`}>Tell them it is back.</Notice>}
          <Panel pad={false}>
            <Rows>{done.lines.map((l) => <Row key={l.id} href={`/admin/stock/${l.id}`} title={l.name} end={l.came} />)}</Rows>
          </Panel>
          <Panel>
            <Facts rows={[
              ["Delivery total", formatDh(done.totalDh), "strong"],
              ["Paid now", formatDh(done.paidDh)],
              done.totalDh > done.paidDh && ["Still owed", formatDh(done.totalDh - done.paidDh)],
            ]} />
          </Panel>
        </>
      )}
      <div className="flex flex-wrap gap-2">
        <Button onClick={onAnother}>Receive another delivery</Button>
        {tell && <LinkButton href="/admin/stock">Back to stock</LinkButton>}
      </div>
      <TillBar>
        {tell ? <LinkButton kind="main" size="lg" href="/admin/orders/waiting">See who is waiting</LinkButton> : <LinkButton kind="main" size="lg" href="/admin/stock">Done</LinkButton>}
      </TillBar>
    </Body>
  );
}
