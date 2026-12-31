/**
 * "Out of stock" for the storefront, safe on server and client. A product or
 * size with no stock mark has not been counted and reads as it always did.
 */

import type { CartCatalogue, CartProduct } from "@/data/cartCatalogue";
import type { Product, ProductVariant } from "@/data/products";

type ProductMarks = Pick<Product, "stock" | "comingSoon" | "specialOrder">;

/** The whole product (every size). Announced and special-order products make no stock claim. */
export function isProductOut(p: ProductMarks): boolean {
  return !p.comingSoon && !p.specialOrder && p.stock === "out";
}

/** The size being looked at, or the product itself when it has one size. */
export function isSizeOut(p: ProductMarks, variant?: ProductVariant): boolean {
  return isProductOut(variant ? { ...p, stock: variant.stock } : p);
}

/** Cart entries carry no stock mark for announced or special-order products. */
export function isCartProductOut(p: CartProduct): boolean {
  return p.variants?.length ? p.variants.every((v) => v.stock === "out") : p.stock === "out";
}

/**
 * The entry a quick "add" should use: the product itself, or, when only its
 * listed size is out, the first size that can still be bought.
 */
export function availableEntry(catalogue: CartCatalogue, p: CartProduct): CartProduct {
  if (p.stock !== "out") return p;
  const other = p.variants?.find((v) => v.stock !== "out");
  return (other && catalogue[other.slug]) || p;
}
