import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { itemLabel } from "@/components/admin/format";
import { ProductForm } from "@/components/admin/stock/ProductForm";
import { Body, LinkButton, Notice, PageHead, TillBar } from "@/components/admin/ui";
import { can } from "@/lib/admin/context";
import { ALL_BRANDS, getProduct } from "@/lib/admin/services/products";
import { requireAdmin } from "@/lib/admin/session";
import { categoryOptions } from "../options";

export const metadata: Metadata = { title: "Edit product" };

export default async function ProductPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ added?: string }> }) {
  const { id } = await params;
  if (!/^\d{1,9}$/.test(id)) notFound();
  const { ctx } = await requireAdmin("products");
  const product = await getProduct(ctx, Number(id));
  if (!product) notFound();
  const sizes = product.sizes.filter((s) => !s.archived);
  const item = sizes[0];

  // Straight after adding: the next job is usually putting it on the shelf.
  if ((await searchParams).added && item) {
    return (
      <>
        <PageHead title="Product added" back="/admin/stock" />
        <Body>
          <Notice tone="good" title={`${product.name_en} is in your list`}>
            {can(ctx, "stock.change") && "New delivery? Tap Receive stock. Already on your shelf? Open the item and tap Count."}
          </Notice>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => <LinkButton key={s.id} href={`/admin/stock/${s.id}`}>Open {itemLabel({ name: product.name_en, size: s.size_en })}</LinkButton>)}
            <LinkButton href="/admin/stock/product/new" icon="plus">Add another product</LinkButton>
          </div>
          {can(ctx, "stock.change") && (
            <TillBar>
              <LinkButton kind="main" size="lg" href={`/admin/stock/receive?item=${item.id}`} icon="truck">Receive stock</LinkButton>
            </TillBar>
          )}
        </Body>
      </>
    );
  }

  return (
    <>
      <PageHead title={product.name_en} back={item && !product.archived ? `/admin/stock/${item.id}` : "/admin/stock"} />
      {/* A fresh form after a save, so new sizes carry their ids. */}
      <ProductForm key={JSON.stringify([product.archived, sizes.map((s) => s.id)])} product={product} categories={categoryOptions()} brands={ALL_BRANDS} />
    </>
  );
}
