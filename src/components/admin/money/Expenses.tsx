"use client";

import { useState } from "react";
import { dayLabel, formatDh } from "@/components/admin/format";
import { Button, Empty, Panel, Row, Rows, TillBar } from "@/components/admin/ui";
import type { ExpenseRow } from "@/lib/admin/services/money";
import { AddExpense } from "./AddExpense";
import { ExpenseSheet } from "./ExpenseSheet";
import { PAID_FROM } from "./words";

export function Expenses({ rows, kinds, today, month }: { rows: ExpenseRow[]; kinds: string[]; today: string; month: string }) {
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<ExpenseRow | null>(null);
  return (
    <>
      {rows.length === 0 ? <Empty title="No expenses this month" text="Add rent, salaries, supplies and other costs as you pay them, so profit is right." /> : (
        <Panel title="Every expense" pad={false}>
          <Rows>
            {rows.map((r) => (
              <Row key={r.id} onClick={() => setOpen(r)} strike={r.void_reason !== null} title={r.paid_to ? `${r.category}, ${r.paid_to}` : r.category}
                sub={r.void_reason !== null ? `${dayLabel(r.day)}. Cancelled: ${r.void_reason}` : [dayLabel(r.day), PAID_FROM[r.method], r.note].filter(Boolean).join(", ")}
                end={<span className={r.void_reason !== null ? "text-soft line-through" : ""}>{formatDh(r.amount_dh)}</span>} />
            ))}
          </Rows>
        </Panel>
      )}
      <TillBar>
        <Button kind="main" size="lg" icon="plus" onClick={() => setAdding(true)}>Add an expense</Button>
      </TillBar>
      <AddExpense open={adding} onClose={() => setAdding(false)} kinds={kinds} today={today} month={month} />
      <ExpenseSheet expense={open} onClose={() => setOpen(null)} />
    </>
  );
}
