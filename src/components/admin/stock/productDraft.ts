/** The product form's fields, and the trip between them and what the server reads and writes. */

import type { ProductView } from "@/lib/admin/services/products";
import { newKey } from "../api";
import { parseAmount } from "../format";
import { parseCount, typedAmount } from "../ui";
import { cmOf, metresTyped } from "./words";

export type CategoryOption = { value: string; label: string; uses: { value: string; label: string }[] };

export type SizeDraft = {
  /** Only for the screen; `id` is the saved size. */
  row: string; id: number | null;
  sizeEn: string; sizeAr: string; price: string; was: string; barcode: string; low: string; roll: string;
  /** Why it cannot be removed, or null when it can. */
  keep: string | null;
  rollLocked: boolean;
};

export type ProductDraft = {
  name: string; nameAr: string; brand: string; category: string; use: string; images: string[];
  onWebsite: boolean; comingSoon: boolean; specialOrder: boolean;
  shortEn: string; shortAr: string; longEn: string; longAr: string;
  several: boolean; sizes: SizeDraft[];
};

export const isFilm = (use: string) => use === "ppf-film" || use === "window-tint";

export const newSize = (): SizeDraft => ({ row: newKey(), id: null, sizeEn: "", sizeAr: "", price: "", was: "", barcode: "", low: "", roll: "", keep: null, rollLocked: false });

export function draftOf(p: ProductView | null): ProductDraft {
  if (!p) {
    return { name: "", nameAr: "", brand: "", category: "", use: "", images: [], onWebsite: false, comingSoon: false, specialOrder: false, shortEn: "", shortAr: "", longEn: "", longAr: "", several: false, sizes: [{ ...newSize(), row: "first" }] };
  }
  // Removed sizes stay removed: sending one back would bring it to life again.
  const live = p.sizes.filter((s) => !s.archived);
  return {
    name: p.name_en, nameAr: p.name_ar === p.name_en ? "" : p.name_ar, brand: p.brand, category: p.category, use: p.use_key ?? "", images: p.images,
    onWebsite: p.on_website, comingSoon: p.coming_soon, specialOrder: p.special_order,
    shortEn: p.short_en, shortAr: p.short_ar, longEn: p.long_en, longAr: p.long_ar,
    several: live.length > 1,
    sizes: live.map((s) => ({
      row: `size-${s.id}`, id: s.id, sizeEn: s.size_en, sizeAr: s.size_ar === s.size_en ? "" : s.size_ar,
      price: typedAmount(s.price_dh), was: typedAmount(s.original_price_dh), barcode: s.barcode ?? "", low: s.low_level === null ? "" : String(s.low_level),
      roll: s.unit === "film" ? metresTyped(s.pack_base) : "",
      keep: s.on_hand !== 0 ? "It still has stock. Count it to zero to remove it." : s.slug === p.slug ? "The product's web page is under this size. Rename it instead." : null,
      rollLocked: s.unit === "film" && (s.counted || s.on_hand !== 0),
    })),
  };
}

const typedWrong = (typed: string, read: (t: string) => number | null) => typed.trim() !== "" && read(typed) === null;

/** What stops saving, in plain words; null when it can be sent. */
export function problemOf(d: ProductDraft): string | null {
  if (!d.name.trim()) return "Type the name.";
  if (!d.category) return "Choose a category.";
  if (!d.brand) return "Choose a brand.";
  if (d.sizes.some((s) => typedWrong(s.price, parseAmount) || typedWrong(s.was, parseAmount))) return "Check the prices. Type an amount like 45 or 2.50.";
  if (isFilm(d.use) && d.sizes.some((s) => typedWrong(s.roll, cmOf))) return "Check the metres on one roll.";
  if (d.several && d.sizes.length > 1 && d.sizes.some((s) => !s.sizeEn.trim())) return "Give each size a name.";
  if (d.onWebsite && d.images.length === 0) return "Add a photo, or turn off “Show on website”.";
  return null;
}

export function inputOf(d: ProductDraft, id: number | null, archived: boolean) {
  const film = isFilm(d.use);
  return {
    id, archived, nameEn: d.name, nameAr: d.nameAr, brand: d.brand, category: d.category, ...(d.use ? { use: d.use } : {}), images: d.images,
    onWebsite: d.onWebsite, comingSoon: d.comingSoon, specialOrder: d.specialOrder,
    shortEn: d.shortEn, shortAr: d.shortAr, longEn: d.longEn, longAr: d.longAr,
    sizes: d.sizes.map((s) => ({
      id: s.id, sizeEn: s.sizeEn, sizeAr: s.sizeAr,
      priceDh: s.price.trim() ? parseAmount(s.price) : null,
      originalPriceDh: s.was.trim() ? parseAmount(s.was) : null,
      barcode: s.barcode.trim() || null,
      lowLevel: s.low.trim() ? parseCount(s.low) : null,
      rollCm: film && s.roll.trim() ? cmOf(s.roll) : null,
    })),
  };
}
