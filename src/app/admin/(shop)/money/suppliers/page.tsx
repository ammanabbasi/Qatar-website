import type { Metadata } from "next";
import { formatDh } from "@/components/admin/format";
import { AddSupplier } from "@/components/admin/money/SupplierForm";
import { Body, Empty, Facts, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { listSuppliers, type SupplierRow } from "@/lib/admin/services/suppliers";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Suppliers" };

const KIND = { supplier: "Supplier", fitter: "Fitting partner" };

function List({ title, rows }: { title: string; rows: SupplierRow[] }) {
  return (
    <Panel title={title} pad={false}>
      <Rows>
        {rows.map((s) => (
          <Row key={s.id} href={`/admin/money/suppliers/${s.id}`} title={s.name} sub={KIND[s.kind]}
            end={s.owed_dh !== 0 ? formatDh(Math.abs(s.owed_dh)) : undefined} endSub={s.owed_dh > 0 ? "I owe" : s.owed_dh < 0 ? "Paid ahead" : "Nothing owed"} />
        ))}
      </Rows>
    </Panel>
  );
}

export default async function SuppliersPage() {
  const { ctx } = await requireAdmin("money");
  const all = await listSuppliers(ctx);
  const shown = all.filter((s) => !s.archived);
  const hidden = all.filter((s) => s.archived);
  const owed = all.reduce((a, s) => a + s.owed_dh, 0);
  return (
    <>
      <PageHead title="Suppliers" back="/admin/money" sub="Who you buy from, and your fitting partners" />
      <Body>
        {all.length > 0 && <Panel><Facts rows={[["I owe suppliers", formatDh(owed), "strong"]]} /></Panel>}
        {shown.length === 0 ? <Empty title="No suppliers yet" text="Add one here, or type a new name when you receive stock." /> : <List title="Your suppliers" rows={shown} />}
        {hidden.length > 0 && <List title="Hidden" rows={hidden} />}
        <AddSupplier />
      </Body>
    </>
  );
}
