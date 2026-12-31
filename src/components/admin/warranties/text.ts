/** The warranty as a WhatsApp message and on paper, in English and Arabic. */

import { SITE } from "@/lib/constants";
import type { WarrantyView } from "@/lib/admin/services/warranties";
import { fullDay } from "../format";
import { shop } from "../sales/paper";

export const arabicDay = (day: string) => new Date(`${day}T00:00:00Z`).toLocaleDateString("ar-u-nu-latn", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export function warrantyMessage(w: WarrantyView): string {
  const ar = w.language === "ar";
  const day = ar ? arabicDay : (d: string) => fullDay(d);
  const car = [w.car, w.plate].filter(Boolean).join(", ");
  const line = (en: string, arabic: string, value: string | null) => (value ? `${ar ? arabic : en}: ${value}` : "");
  return [
    ar ? `ضمانك من ${shop("ar").name}` : `Your warranty from ${SITE.name}`,
    line("Warranty number", "رقم الضمان", w.no),
    line("Product", "المنتج", w.product),
    line("Film", "الفيلم", w.film),
    line("Roll or batch", "رقم اللفة أو الدفعة", w.roll_no),
    line("Car", "السيارة", car),
    line("Covers", "يشمل", w.covers),
    line("Fitted on", "تاريخ التركيب", day(w.starts_on)),
    w.state === "cancelled" ? (ar ? "هذا الضمان ملغى." : "This warranty is cancelled.") : line(w.state === "ended" ? "Ended on" : "Valid until", w.state === "ended" ? "انتهى في" : "ساري حتى", day(w.ends_on)),
    ar ? `للمطالبة، راسلنا مع رقم الضمان: ${SITE.phone}` : `For a claim, contact us with the warranty number: ${SITE.phone}`,
  ].filter(Boolean).join("\n");
}
