/** The paper certificate: hidden on screen, the only thing on the page when printed. A4, English and Arabic. */

import { SITE } from "@/lib/constants";
import type { WarrantyView } from "@/lib/admin/services/warranties";
import { fullDay, mobileLabel } from "../format";

export function Certificate({ warranty: w }: { warranty: WarrantyView }) {
  const rows: [en: string, ar: string, value: string | null][] = [
    ["Warranty number", "رقم الضمان", w.no],
    ["Customer", "العميل", w.customer],
    ["Mobile", "رقم الجوال", mobileLabel(w.mobile)],
    ["Product", "المنتج", w.product],
    ["Film", "الفيلم", w.film],
    ["Roll or batch number", "رقم اللفة أو الدفعة", w.roll_no],
    ["Car", "السيارة", w.car],
    ["Plate", "رقم اللوحة", w.plate],
    ["Covers", "يشمل الضمان", w.covers],
    ["Receipt", "رقم الإيصال", w.sale_no],
    ["Fitted on", "تاريخ التركيب", fullDay(w.starts_on)],
    ["Valid until", "ساري حتى", fullDay(w.ends_on)],
  ];
  return (
    <article className="hidden text-[11pt] text-black print:block">
      <style>{"@page { size: A4; margin: 14mm; }"}</style>
      <header className="border-b-2 border-black pb-4">
        <p className="text-[18pt] font-bold">{SITE.name}</p>
        <p>{SITE.address.full}</p>
        <p>{SITE.phone}, {SITE.email}, {SITE.domain}</p>
      </header>
      <div className="flex items-baseline justify-between gap-4 py-5">
        <h1 className="text-[20pt] font-bold">Warranty certificate</h1>
        <p lang="ar" dir="rtl" className="text-[20pt] font-bold">شهادة ضمان</p>
      </div>
      {w.state === "cancelled" && (
        <p className="mb-4 flex justify-between border-2 border-black px-4 py-2 text-[16pt] font-bold"><span>Cancelled</span><span lang="ar" dir="rtl">ملغى</span></p>
      )}
      <table className="w-full border-collapse">
        <tbody>
          {rows.map(([en, ar, value]) => value && (
            <tr key={en} className="border-b border-neutral-300 align-top">
              <th scope="row" className="w-[27%] py-2 pr-3 text-left font-normal">{en}</th>
              <td className="px-2 py-2 text-center font-semibold [overflow-wrap:anywhere]" dir="auto">{value}</td>
              <td lang="ar" dir="rtl" className="w-[27%] py-2 pl-3 text-right">{ar}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="pt-6">Keep this certificate. For a claim, contact us with the warranty number.</p>
      <p lang="ar" dir="rtl" className="pt-1">احتفظ بهذه الشهادة. للمطالبة، تواصل معنا مع ذكر رقم الضمان.</p>
      <div className="mt-20 flex justify-between gap-8">
        <p className="w-64 border-t border-black pt-1">Signature and stamp</p>
        <p lang="ar" dir="rtl" className="pt-1">التوقيع والختم</p>
      </div>
    </article>
  );
}
