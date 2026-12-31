import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dayLabel, formatDh, mobileLabel, whatsappTo } from "@/components/admin/format";
import { PaySupplier } from "@/components/admin/money/PaySupplier";
import { EditSupplier } from "@/components/admin/money/SupplierForm";
import { Body, Empty, Facts, LinkButton, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { supplierPage } from "@/lib/admin/services/suppliers";
import { requireAdmin } from "@/lib/admin/session";
import { normaliseMobile } from "@/lib/payments/validate";

export const metadata: Metadata = { title: "Supplier" };

const PAID: Record<string, string> = { "Paid (cash)": "Paid in cash", "Paid (card)": "Paid by card", "Paid (bank)": "Paid by bank transfer" };

export default async function SupplierPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("money");
  const { id } = await params;
  const page = /^\d{1,9}$/.test(id) ? await supplierPage(ctx, Number(id)) : null;
  if (!page) notFound();
  const { supplier: s, lines } = page;
  const number = s.mobile ? normaliseMobile(s.mobile) : null;
  return (
    <>
      <PageHead title={s.name} back="/admin/money/suppliers" sub={`${s.kind === "fitter" ? "Fitting partner" : "Supplier"}${s.archived ? ", hidden from the list" : ""}`}>
        <EditSupplier supplier={s} />
      </PageHead>
      <Body>
        <Panel>
          <Facts rows={[
            [s.owed_dh < 0 ? "Paid ahead" : "I owe", formatDh(Math.abs(s.owed_dh)), "strong"],
            s.mobile !== null && ["Mobile", number ? mobileLabel(number) : s.mobile],
            s.note !== null && ["Note", s.note],
          ]} />
          {number && (
            <div className="mt-3 flex flex-wrap gap-2">
              <LinkButton href={`tel:${number}`}>Call</LinkButton>
              <LinkButton href={whatsappTo(number, "")} icon="whatsapp">WhatsApp</LinkButton>
            </div>
          )}
        </Panel>
        {lines.length === 0 ? <Empty title="Nothing yet" text="Deliveries, bills and payments show here." /> : (
          <Panel title="Deliveries, bills and payments" pad={false}>
            <Rows>
              {lines.map((l, i) => (
                <Row key={i} title={PAID[l.what] ?? l.what} sub={[dayLabel(l.day, ctx.now), l.ref?.replace(" · ", ", ")].filter(Boolean).join(", ")}
                  end={`${l.amount_dh > 0 ? "+" : ""}${formatDh(l.amount_dh)}`} />
              ))}
            </Rows>
          </Panel>
        )}
        {s.owed_dh > 0 && <PaySupplier supplierId={s.id} name={s.name} owedDh={s.owed_dh} />}
      </Body>
    </>
  );
}
