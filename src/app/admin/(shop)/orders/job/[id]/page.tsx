import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { dayLabel, formatDh, fullDay, METHOD, mobileLabel, momentLabel, today, whatsappTo } from "@/components/admin/format";
import { AgreeDay } from "@/components/admin/orders/job/AgreeDay";
import { AlreadyDone } from "@/components/admin/orders/job/AlreadyDone";
import { CancelJob } from "@/components/admin/orders/job/CancelJob";
import { DepositButton } from "@/components/admin/orders/job/DepositButton";
import type { Draft } from "@/components/admin/orders/job/draft";
import { EditJob } from "@/components/admin/orders/job/EditJob";
import { FilmPanel } from "@/components/admin/orders/job/FilmPanel";
import { FinishJob } from "@/components/admin/orders/job/FinishJob";
import { jobMessage } from "@/components/admin/orders/messages";
import { Badge, Body, Facts, LinkButton, Notice, PageHead, Panel, Row, Rows, TillBar, type Tone } from "@/components/admin/ui";
import { COVERAGES, PARTS } from "@/data/ppfInstall";
import { can } from "@/lib/admin/context";
import { formatAmount } from "@/lib/admin/money";
import { customerPage } from "@/lib/admin/services/customers";
import { jobPage, type JobView } from "@/lib/admin/services/jobs";
import { getOnlineOrder } from "@/lib/admin/services/orders";
import { listJobPrices } from "@/lib/admin/services/products";
import { getSettings } from "@/lib/admin/services/settings";
import { supplierNames } from "@/lib/admin/services/suppliers";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "PPF job" };

const STATE: Record<JobView["status"], [string, Tone]> = { booked: ["Booked", "gold"], in_progress: ["Being fitted", "info"], done: ["Done", "good"], cancelled: ["Cancelled", "plain"] };

/** What a website booking said about the car and the package. */
function booking(job: JobView) {
  const text = (key: string) => (typeof job.package[key] === "string" ? (job.package[key] as string) : "");
  const parts = Array.isArray(job.package.parts) ? job.package.parts.filter((p): p is string => typeof p === "string") : [];
  // Jobs booked in the shop keep only the film, so the coverage is read back from the words a package wrote.
  const coverage = text("coverage") || (COVERAGES.find((c) => job.title.startsWith(`${c.name.en}, `))?.key ?? "");
  // A hand-picked job covers its parts; a package covers what its name says.
  const covers = coverage === "custom" ? (parts.length ? parts : PARTS.map((p) => p.name.en)).join(", ") : (COVERAGES.find((c) => c.key === coverage)?.name.en ?? "");
  return { film: text("film"), coverage, body: text("body"), existingFilm: text("existingFilm"), parts, covers, estimate: job.package.estimate === true };
}

const amountText = (dh: number | null) => (dh === null ? "" : formatAmount(dh).replace(/,/g, ""));

export default async function JobPage({ params }: { params: Promise<{ id: string }> }) {
  const { ctx } = await requireAdmin("orders");
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const job = await jobPage(ctx, Number(id));
  if (!job) notFound();

  const open = job.status === "booked" || job.status === "in_progress";
  const costs = can(ctx, "costs");
  const [person, settings, prices, suppliers, order] = await Promise.all([
    can(ctx, "customers") ? customerPage(ctx, job.customer_id) : null,
    getSettings(),
    open && can(ctx, "products") ? listJobPrices(ctx) : [],
    open && costs && can(ctx, "stock.change") ? supplierNames(ctx) : [],
    // A booking paid online can be waiting for a payment check.
    job.online_order_id ? getOnlineOrder(ctx, job.online_order_id) : null,
  ]);
  const car = person?.cars.find((c) => c.id === job.car_id);
  const carName = [job.make, job.model, job.year].filter(Boolean).join(" ") || job.car_text;
  const web = booking(job);
  const [status, tone] = STATE[job.status];
  // A cancelled job earns nothing, so no profit is shown for it.
  const earns = job.status !== "cancelled";
  const costDh = earns ? job.costDh : null;
  const toCheck = order !== null && order.payStatus === "review" && !order.checked;
  const preferred = job.preferred && /^\d{4}-\d{2}-\d{2}$/.test(job.preferred) ? fullDay(job.preferred) : job.preferred;
  const name = job.customer === job.mobile ? "" : job.customer;
  const message = jobMessage({ language: job.language, name, title: job.title, titleAr: job.titleAr, status: job.status, day: job.booked_for });

  const draft: Draft = {
    customer: person ? { id: job.customer_id, mobile: job.mobile, name, row: person.customer } : null,
    film: web.film, coverage: web.coverage, body: web.body, title: job.title, price: amountText(job.price_dh), day: job.booked_for ?? "", fitter: job.fitter ?? "", fee: amountText(job.fitter_fee_dh), note: job.note ?? "",
    carId: job.car_id, plate: job.plate ?? "", make: job.make ?? "", model: job.model ?? "", year: job.year ? String(job.year) : "", colour: car?.colour ?? "",
  };

  return (
    <>
      <PageHead title={`PPF job ${job.no}`} sub={job.title} back="/admin/orders?kind=ppf" />
      <Body wide>
        <div><Badge tone={tone}>{status}</Badge></div>

        {toCheck && (
          <Notice tone="bad" title="The online payment needs checking">
            <LinkButton href={`/admin/orders/online/${order.id}`}>Check the payment</LinkButton>
          </Notice>
        )}
        {open && job.maybeDone && can(ctx, "money") && <AlreadyDone jobId={job.id} paidDh={job.paidDh} />}
        {job.status === "booked" && !job.booked_for && (
          <Notice tone="gold" title="No day agreed yet">
            <p>{preferred ? `They asked for ${preferred}.` : "Message them to agree one."}</p>
            <AgreeDay jobId={job.id}
              asked={job.preferred && /^\d{4}-\d{2}-\d{2}$/.test(job.preferred) && job.preferred >= today() ? job.preferred : ""}
            />
          </Notice>
        )}
        {job.status === "done" && (
          <Notice tone="good" title={job.done_on ? `Finished ${fullDay(job.done_on)}` : "Finished"}>
            <div className="mt-2 flex flex-wrap gap-2">
              {job.warranties.map((w) => <LinkButton key={w.id} href={`/admin/warranties/${w.id}`}>Warranty {w.no}</LinkButton>)}
              {job.warranties.length === 0 && job.sale_id !== null && can(ctx, "warranties") && <LinkButton href={`/admin/warranties/new?sale=${job.sale_id}`}>Add a warranty</LinkButton>}
            </div>
          </Notice>
        )}
        {job.status === "cancelled" && <Notice tone="plain" title="Cancelled">{job.cancel_reason}</Notice>}
        {!open && job.holdsDh > 0 && (
          <Notice tone="gold" title={`We hold ${formatDh(job.holdsDh)} for this customer`}>
            <LinkButton href={`/admin/customers/${job.customer_id}`}>Give it back from their page</LinkButton>
          </Notice>
        )}

        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="flex min-w-0 flex-col gap-5">
            <Panel title="The job" action={open && draft.customer ? <EditJob jobId={job.id} start={draft} hadCar={job.car_id !== null} prices={prices} fitters={suppliers.filter((s) => s.kind === "fitter").map((s) => s.name)} showFitter={costs} /> : undefined}>
              <Facts rows={[
                ["Price", job.price_dh === null ? "Not set" : `${formatDh(job.price_dh)}${web.estimate ? " (estimate)" : ""}`],
                order?.launchOffer ? ["Launch offer", `${order.launchOffer.percent}% off when booked. Regular price ${formatDh(order.launchOffer.regularDh)}`] : null,
                ["Day", job.booked_for ? dayLabel(job.booked_for) : "Not agreed"],
                preferred && preferred !== job.booked_for ? ["They asked for", preferred] : null,
                carName ? ["Car", carName] : null,
                job.plate ? ["Plate", job.plate] : null,
                car?.colour ? ["Colour", car.colour] : null,
                job.filmName ? ["Film package", job.filmName] : null,
                web.coverage === "custom" && web.parts.length ? ["Parts", web.parts.join(", ")] : null,
                web.existingFilm ? ["Film on the car now", web.existingFilm] : null,
                costs && job.fitter ? ["Fitter", job.fitter] : null,
                costs && job.fitter_fee_dh !== null ? ["Fitter's fee", formatDh(job.fitter_fee_dh)] : null,
                job.note ? ["Note", job.note] : null,
              ]} />
            </Panel>

            <Panel title="Customer">
              <div className="flex flex-col gap-3">
                <Facts rows={[name ? ["Name", name] : null, ["Mobile", mobileLabel(job.mobile)]]} />
                <LinkButton href={whatsappTo(job.mobile, message)} icon="whatsapp" size="lg" full>WhatsApp</LinkButton>
                <div className="grid grid-cols-2 gap-2">
                  <LinkButton href={`tel:${job.mobile}`}>Call</LinkButton>
                  {can(ctx, "customers") && <LinkButton href={`/admin/customers/${job.customer_id}`}>Customer page</LinkButton>}
                </div>
              </div>
            </Panel>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <FilmPanel jobId={job.id} film={job.film} productId={job.filmProductId} mayChange={open && can(ctx, "stock.change")} />

            {(open || job.paid.length > 0 || costDh !== null) && <Panel title="Money" pad={false}>
              {job.paid.length > 0 && (
                <div className="border-b border-line">
                  <Rows>
                    {job.paid.map((p) => <Row key={p.id} title={`${p.amount_dh < 0 ? "Given back" : "Received"}, ${(METHOD[p.method] ?? p.method).toLowerCase()}`} sub={momentLabel(p.at)} end={formatDh(p.amount_dh)} />)}
                  </Rows>
                </div>
              )}
              <div className="flex flex-col gap-3 p-4">
                <Facts rows={[
                  open || job.paidDh !== 0 ? ["Deposits for this job", formatDh(job.paidDh)] : null,
                  open && job.holdsDh > 0 ? ["We hold", formatDh(job.holdsDh), "strong"] : null,
                  costDh !== null ? ["Cost of film and fitting", formatDh(costDh)] : null,
                  earns && job.profitDh !== null ? [open ? "Profit so far" : "Profit", formatDh(job.profitDh)] : null,
                ]} />
                {open && can(ctx, "sell") && <DepositButton jobId={job.id} customerId={job.customer_id} />}
              </div>
            </Panel>}

            {open && <CancelJob jobId={job.id} customerId={job.customer_id} hasFilm={job.film.length > 0} holdsDh={job.holdsDh} />}
          </div>
        </div>
      </Body>

      {open && can(ctx, "sell") && person && (
        <FinishJob
          job={{ id: job.id, title: job.title, priceDh: job.price_dh, bookedFor: job.booked_for, note: job.note, fitterId: job.fitter_id, feeDh: job.fitter_fee_dh }}
          noFilm={job.film.length === 0 && job.filmName !== null}
          customer={{ credit_on: person.customer.credit_on, credit_limit_dh: person.customer.credit_limit_dh, owes_dh: person.customer.owes_dh }}
          holdsDh={job.holdsDh} taxRateBp={settings.taxRateBp} taxName={settings.taxName} showFee={costs}
          warranty={{
            on: job.film.length > 0 || job.filmName !== null,
            product: job.film[0]?.name ?? job.filmName ?? job.title,
            film: job.filmName ?? "",
            rollNo: [...new Set(job.film.map((f) => f.roll_no).filter(Boolean))].join(", "),
            covers: web.covers,
            startsOn: today(),
            years: job.warrantyYears === null ? "" : String(job.warrantyYears),
          }}
        />
      )}
      {job.status === "done" && job.sale_id !== null && (
        <TillBar>
          <LinkButton kind="main" size="lg" href={`/admin/sales/${job.sale_id}`}>Open receipt {job.sale_no}</LinkButton>
        </TillBar>
      )}
    </>
  );
}
