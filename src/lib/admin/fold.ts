/** Spellings people mix up, made equal so a search finds both. Used on both sides of every comparison. */

/** أ إ آ ٱ are typed as ا, ة as ه and ى as ي. */
const FROM = "أإآٱةى";
const TO = "ااااهي";

export const foldArabic = (s: string) => s.replace(/[أإآٱةى]/g, (c) => TO[FROM.indexOf(c)]);

/** The same for a column in a query: `${foldSql("c.name")} ILIKE $2`, with $2 folded by foldArabic. */
export const foldSql = (column: string) => `translate(${column}, '${FROM}', '${TO}')`;

const american = (s: string) => s.replace(/fibre/g, "fiber").replace(/tyre/g, "tire").replace(/colour/g, "color");

/** For the item search: also accents (ü is u), and "20 L" typed as "20l". */
export function foldItem(s: string): string {
  return foldArabic(s.toLowerCase())
    .normalize("NFD").replace(/\p{M}/gu, "")
    .replace(/(\d)\s+(?=(ml|l|ltr|kg|g|gm|m|mm|cm|inch)\b)/g, "$1");
}

/** Every typed word is somewhere in the text. British and American spellings are the same, also half typed. */
export function hasWords(words: string, text: string): boolean {
  const all = foldItem(text);
  const both = `${all} ${american(all)}`;
  return foldItem(words).split(/\s+/).filter(Boolean).every((w) => both.includes(w) || both.includes(american(w)));
}
