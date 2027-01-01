import type { Metadata } from "next";
import { PpfPrices } from "@/components/admin/stock/PpfPrices";
import { PageHead } from "@/components/admin/ui";
import { BODY_TYPES, COVERAGES, FILMS, LAUNCH_OFFER, PRESET_COVERAGES, filmName, launchOfferOn } from "@/data/ppfInstall";
import { listPpfPrices } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";

export const metadata: Metadata = { title: "PPF prices" };

export default async function PpfPricesPage() {
  const { ctx } = await requireAdmin("products");
  const prices = await listPpfPrices(ctx);
  const films = FILMS.filter((f) => prices.some((p) => p.film === f.key)).map((f) => {
    // VORQN has no prices of its own: a change here changes both films.
    const twin = FILMS.find((x) => x.pricedAs === f.key);
    const offer = launchOfferOn() ? ` Until ${LAUNCH_OFFER.lastDayText.en} the website takes ${LAUNCH_OFFER.percent}% off it for ${twin?.name.en}.` : "";
    return { key: f.key, name: f.name.en, note: twin ? `This is also the regular price of ${filmName(twin.key).en}.${offer}` : undefined };
  });
  const coverages = COVERAGES.filter((c) => (PRESET_COVERAGES as string[]).includes(c.key)).map((c) => ({ key: c.key, name: c.name.en }));
  return (
    <>
      <PageHead title="PPF prices" back="/admin/stock" />
      <PpfPrices prices={prices} films={films} coverages={coverages} bodies={BODY_TYPES.map((b) => ({ key: b.key, name: b.name.en }))} />
    </>
  );
}
