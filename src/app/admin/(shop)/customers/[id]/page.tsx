import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Balance } from "@/components/admin/customers/Balance";
import { Cars } from "@/components/admin/customers/Cars";
import { Details } from "@/components/admin/customers/Details";
import { Marketing } from "@/components/admin/customers/Marketing";
import { Note } from "@/components/admin/customers/Note";
import { customerName } from "@/components/admin/customers/words";
import { mobileLabel, today, whatsappTo } from "@/components/admin/format";
import { Badge, Body, LinkButton, PageHead, Panel, TillBar } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { customerPage } from "@/lib/admin/services/customers";
import { requireAdmin } from "@/lib/admin/session";
import { QATAR_CARS } from "@/data/qatarCars";
import { Jobs, Payments, Purchases, Quotes, Requests, Warranties } from "./History";
import { quotesOf } from "./quotes";

export const metadata: Metadata = { title: "Customer" };

const MAKES = [...new Set(QATAR_CARS.map((c) => c.make.en))].sort();

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("customers");
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const page = await customerPage(ctx, Number(id));
  if (!page) notFound();
  const c = page.customer;
  const quotes = can(ctx, "sell") ? await quotesOf(ctx, c) : [];
  return (
    <>
      <PageHead title={customerName(c)} back="/admin/customers" sub={c.company || c.wholesale ? <>{c.company} {c.wholesale && <Badge tone="info">Wholesale</Badge>}</> : undefined} />
      <Body wide>
        {/* On a phone the columns dissolve into one list, so open requests and the note can come up under the balance. */}
        <div className="flex flex-col gap-5 lg:grid lg:grid-cols-2 lg:items-start">
          <div className="contents min-w-0 flex-col gap-5 lg:flex">
            <Panel className="max-lg:-order-2">
              <p className="text-2xl font-bold tabular-nums">{mobileLabel(c.mobile)}</p>
              <p className="text-soft">Messages in {c.language === "ar" ? "Arabic" : "English"}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <LinkButton icon="whatsapp" href={whatsappTo(c.mobile, "")}>WhatsApp</LinkButton>
                <LinkButton href={`tel:${c.mobile}`}>Call</LinkButton>
              </div>
            </Panel>
            <div className="empty:hidden max-lg:-order-2">
              <Balance customerId={c.id} owesDh={c.owes_dh} canTake={can(ctx, "sell")} canGiveBack={can(ctx, "returns")} />
            </div>
            <Purchases timeline={page.timeline} cut={page.timelineCut} mobile={c.mobile} />
            <Payments timeline={page.timeline} />
            <Cars customerId={c.id} cars={page.cars} makes={MAKES} />
          </div>
          <div className="contents min-w-0 flex-col gap-5 lg:flex">
            <div className="empty:hidden max-lg:-order-1">
              <Requests leads={page.leads} />
            </div>
            <Warranties warranties={page.warranties} />
            <Jobs jobs={page.jobs} />
            <Quotes quotes={quotes} />
            <Marketing customerId={c.id} answers={page.marketing.answers} />
            <Details customer={c} since={today(new Date(c.created_at))} canCredit={can(ctx, "money")} />
            <div className={c.note ? "max-lg:-order-1" : undefined}>
              <Note key={c.note ?? ""} customer={c} />
            </div>
          </div>
        </div>
      </Body>
      {can(ctx, "sell") && <TillBar><LinkButton kind="main" size="lg" icon="sell" href={`/admin/sell?customer=${c.id}`}>Sell to them</LinkButton></TillBar>}
    </>
  );
}
