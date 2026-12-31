import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { fullDay, mobileLabel, whatsappTo } from "@/components/admin/format";
import { Body, Facts, LinkButton, PageHead, Panel, Row, Rows } from "@/components/admin/ui";
import { CancelWarranty } from "@/components/admin/warranties/CancelWarranty";
import { Certificate } from "@/components/admin/warranties/Certificate";
import { Claims } from "@/components/admin/warranties/Claims";
import { PrintButton } from "@/components/admin/warranties/PrintButton";
import { STATE_BLOCK, stateWords } from "@/components/admin/warranties/state";
import { warrantyMessage } from "@/components/admin/warranties/text";
import { can } from "@/lib/admin/context";
import { CLAIM_RESULTS, warrantyPage } from "@/lib/admin/services/warranties";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "Warranty" };

export default async function WarrantyPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("warranties");
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const w = await warrantyPage(ctx, Number(id));
  if (!w) notFound();
  const car = [w.car, w.plate].filter(Boolean).join(", ");
  return (
    <>
      <div className="print:hidden">
        <PageHead title={`Warranty ${w.no}`} back="/admin/warranties" />
        <Body wide>
          <div className={`rounded-panel px-5 py-6 ${STATE_BLOCK[w.state]}`}>
            <p className="text-4xl leading-tight font-bold text-balance">{stateWords(w)}</p>
            {w.void_reason && <p className="mt-1 text-lg">{w.void_reason}</p>}
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-2">
            <div className="flex min-w-0 flex-col gap-5">
              <Panel>
                <Facts rows={[
                  ["Product", w.product],
                  w.film ? ["Film", w.film] : null,
                  w.roll_no ? ["Roll or batch", w.roll_no] : null,
                  w.covers ? ["Covers", w.covers] : null,
                  car ? ["Car", car] : null,
                  ["Fitted on", fullDay(w.starts_on)],
                  ["Ends on", fullDay(w.ends_on)],
                  w.note ? ["Note", w.note] : null,
                  ["Saved by", w.who],
                ]} />
              </Panel>
              <div className="flex flex-col gap-2 sm:flex-row [&>*]:flex-1">
                <LinkButton icon="whatsapp" href={whatsappTo(w.mobile, warrantyMessage(w))}>Send on WhatsApp</LinkButton>
                <PrintButton />
              </div>
              <Panel title="Customer and records" pad={false}>
                <Rows>
                  {can(ctx, "customers")
                    ? <Row href={`/admin/customers/${w.customer_id}`} title={w.customer} sub={mobileLabel(w.mobile)} />
                    : <Row title={w.customer} sub={mobileLabel(w.mobile)} />}
                  {w.sale_id !== null && can(ctx, "sell") && <Row href={`/admin/sales/${w.sale_id}`} title="The sale" sub={w.sale_no} />}
                  {w.job_id !== null && can(ctx, "orders") && <Row href={`/admin/orders/job/${w.job_id}`} title="The PPF job" sub={w.job_no} />}
                </Rows>
              </Panel>
            </div>
            <div className="flex min-w-0 flex-col gap-5">
              <Claims warrantyId={w.id} state={w.state} results={CLAIM_RESULTS} claims={w.claims}>
                {w.state !== "cancelled" && <CancelWarranty id={w.id} />}
              </Claims>
            </div>
          </div>
        </Body>
      </div>
      <Certificate warranty={w} />
    </>
  );
}
