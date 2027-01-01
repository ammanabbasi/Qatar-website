import type { ReactNode } from "react";
import { Container } from "@/components/ui/Container";
import { PlusIcon } from "@/components/ui/Icons";
import type { PpfPrices } from "@/data/ppfInstall";
import { PpfFilmChoice } from "./PpfFilmChoice";
import { PpfPriceList } from "./PpfPriceList";
import { PpfTrustStrip } from "./PpfTrustStrip";
import { PpfWarranty } from "./PpfWarranty";

function Detail({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <details className="group border-b border-(--color-border)">
      <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-4 py-4 text-body font-semibold hover:text-(--color-link) [&::-webkit-details-marker]:hidden">
        {title}
        <PlusIcon className="me-1.5 h-5 w-5 shrink-0 group-open:rotate-45 motion-safe:transition-transform" />
      </summary>
      {/* Target the content, not the summary, so following #prices opens
          the disclosure natively, even before the quote builder hydrates. */}
      <div id={id} className="scroll-mt-32 pb-6 text-footnote leading-relaxed">
        {children}
      </div>
    </details>
  );
}

export function PpfDetails({ locale, ppfPrices, updatedOn }: { locale: "en" | "ar"; ppfPrices: PpfPrices; updatedOn: string }) {
  const ar = locale === "ar";
  return (
    <section
      id="credentials"
      aria-labelledby="installation-title"
      className="scroll-mt-16 border-y border-(--color-border-soft) bg-(--color-surface) py-9 lg:py-14"
    >
      <Container className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.8fr)] lg:grid-rows-[auto_1fr] lg:gap-x-16">
        <h2 id="installation-title" className="text-title font-semibold text-balance lg:pt-3 lg:text-[34px]">
          {ar ? "الأسعار والضمان" : "Pricing and warranty"}
        </h2>
        <div className="min-w-0 self-start border-t border-(--color-border) lg:col-start-2 lg:row-span-2">
          <Detail id="prices" title={ar ? "جميع أسعار التركيب حسب حجم السيارة" : "All installed prices by car size"}>
            <PpfPriceList locale={locale} ppfPrices={ppfPrices} updatedOn={updatedOn} />
          </Detail>
          <Detail id="films" title={ar ? "مقارنة أفلام VORQN وVTEK" : "Compare VORQN and VTEK films"}>
            <PpfFilmChoice locale={locale} launchOffer={ppfPrices.launchOffer} />
          </Detail>
          <Detail id="warranty" title={ar ? "ضمان الفيلم والتركيب وكيفية التحقق منه" : "Film warranty and fitting guarantee"}>
            <PpfWarranty locale={locale} />
          </Detail>
        </div>
        <PpfTrustStrip locale={locale} />
      </Container>
    </section>
  );
}
