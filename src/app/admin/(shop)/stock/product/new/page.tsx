import type { Metadata } from "next";
import { ProductForm } from "@/components/admin/stock/ProductForm";
import { PageHead } from "@/components/admin/ui";
import { ALL_BRANDS } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";
import { categoryOptions } from "../options";

export const metadata: Metadata = { title: "Add a product" };

export default async function NewProductPage() {
  await requireAdmin("products");
  return (
    <>
      <PageHead title="Add a product" back="/admin/stock" />
      <ProductForm product={null} categories={categoryOptions()} brands={ALL_BRANDS} />
    </>
  );
}
