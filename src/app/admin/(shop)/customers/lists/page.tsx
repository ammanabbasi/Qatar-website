import type { Metadata } from "next";
import { ListBuilder } from "@/components/admin/customers/ListBuilder";
import { Body, PageHead } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/admin/session";
import { CATEGORIES, type CategoryKey } from "@/data/products";
import { QATAR_CARS } from "@/data/qatarCars";

export const metadata: Metadata = { title: "Customer lists" };

const WORDS: Record<CategoryKey, string> = {
  film: "Film and tint", shampoo: "Shampoo", polish: "Polishing", ceramic: "Ceramic coating", dressing: "Wax and dressing",
  tyre: "Wheels and tyres", interior: "Interior and glass", cleaners: "Degreasers and cleaners", tools: "Towels and tools", fragrance: "Fragrance",
};
const BOUGHT = [...CATEGORIES.map((c) => ({ value: c as string, label: WORDS[c] })), { value: "ppf", label: "PPF fitting on their car" }];
const MAKES = [...new Set(QATAR_CARS.map((c) => c.make.en))].sort();

export default async function CustomerListsPage() {
  await requireAdmin("campaigns");
  return (
    <>
      <PageHead title="Customer lists" back="/admin/customers" sub="Find who to contact. Nothing is sent from here: download the list and send your messages yourself." />
      <Body><ListBuilder categories={BOUGHT} makes={MAKES} /></Body>
    </>
  );
}
