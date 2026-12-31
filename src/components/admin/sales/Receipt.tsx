/**
 * The printed receipt or quote. Hidden on screen; on paper it is all there is.
 * A narrow column on 80 mm receipt paper, a wider one on A4 or PDF.
 */

import { count, day, itemName, money, moment, payments, PHONES, shop, stateWord, sums, words, type Lang, type Paper } from "./paper";

const Pair = ({ name, value, strong }: { name: string; value: string; strong?: boolean }) => (
  <p className={`flex justify-between gap-3 ${strong ? "text-[1.25em] font-bold" : ""}`}>
    <span>{name}</span>
    <span className="shrink-0">{value}</span>
  </p>
);

// Wherever the page puts the receipt, printing shows it and nothing around it.
const PRINT = `@page { margin: 4mm; }
@media print {
  main :not(:has(.abk-paper), .abk-paper, .abk-paper *) { display: none !important; }
  main :has(.abk-paper) { display: block !important; max-width: none !important; margin: 0 !important; padding: 0 !important; }
}`;

export function Receipt({ paper, lang }: { paper: Paper; lang: Lang }) {
  const w = words(lang);
  const note = lang === "ar" ? paper.noteAr : paper.noteEn;
  const rule = "my-2 border-t border-dashed border-black";
  return (
    <div dir={lang === "ar" ? "rtl" : "ltr"} lang={lang} className="abk-paper mx-auto hidden w-full max-w-[76mm] text-[12px] leading-snug text-black tabular-nums sm:max-w-[130mm] sm:text-[15px] print:block">
      <style>{PRINT}</style>
      <div className="text-center">
        <p className="text-[1.3em] font-bold">{shop(lang).name}</p>
        <p>{shop(lang).address}</p>
        {PHONES.map((p) => <p key={p}><bdi dir="ltr">{p}</bdi></p>)}
      </div>
      <div className={rule} />
      <p className="text-[1.15em] font-bold">{w[paper.kind]} <bdi dir="ltr">{paper.no}</bdi></p>
      <p>{moment(paper.at, lang)}</p>
      {paper.customer && <p>{w.customer}: <bdi>{paper.customer}</bdi></p>}
      {paper.state && <p className="my-2 border-2 border-black py-1 text-center text-[1.3em] font-bold">{stateWord(paper, lang)}</p>}
      <div className={rule} />
      <ul className="flex flex-col gap-1.5">
        {paper.lines.map((l, i) => (
          <li key={i} className="break-inside-avoid">
            <p className="[overflow-wrap:anywhere]">{itemName(l, lang)}</p>
            <Pair name={`${count(l.qty, lang)} × ${money(l.unitDh, lang)}`} value={money(l.lineDh, lang)} />
            {l.returnedQty > 0 && <p className="font-bold">{w.returned}: {count(l.returnedQty, lang)}</p>}
          </li>
        ))}
      </ul>
      <div className={rule} />
      <div className="break-inside-avoid">
        {sums(paper, lang).map(([k, v]) => <Pair key={k} name={k} value={v} />)}
        <Pair name={w.total} value={money(paper.totalDh, lang)} strong />
        {payments(paper, lang).map(([k, v], i) => <Pair key={i} name={k} value={v} />)}
        {paper.returnedDh > 0 && <Pair name={w.returned} value={money(paper.returnedDh, lang)} strong />}
        {paper.validUntil && <Pair name={w.until} value={day(paper.validUntil, lang)} />}
      </div>
      {note && <p className="mt-3 text-center">{note}</p>}
    </div>
  );
}
