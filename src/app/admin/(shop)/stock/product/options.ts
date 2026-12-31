/** The lists the product form chooses from, in the words the website uses. */

import { CATEGORIES, CATEGORY_USES } from "@/data/products";
import type { CategoryOption } from "@/components/admin/stock/productDraft";
import en from "../../../../../../messages/en.json";

const named = (names: Record<string, string>, key: string) => names[key] ?? key;

export const categoryOptions = (): CategoryOption[] =>
  CATEGORIES.map((c) => ({ value: c, label: named(en.Categories, c), uses: CATEGORY_USES[c].map((u) => ({ value: u, label: named(en.Uses, u) })) }));
