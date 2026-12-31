"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { ReserveButton, reserveSubject } from "@/components/product/ReserveForm";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { TrashIcon } from "@/components/ui/Icons";
import { MAX_QTY, setLineQty, switchLineVariant } from "@/lib/cart";
import { gaItem, trackCartEvent } from "@/lib/analytics";
import {
  formatQar,
  unitPriceLabel,
  type PriceLocale,
  type ResolvedLine,
} from "@/lib/pricing";
import type { Audience } from "@/lib/whatsapp";
import { QuantityStepper } from "./QuantityStepper";

type Props = {
  line: ResolvedLine;
  audience: Audience;
  locale: PriceLocale;
  /** Retail shows unit and line prices; the wholesale tray never does. */
  showPrices: boolean;
  onRemove: (slug: string) => void;
  /** Runs before following a product link (the drawer closes itself). */
  onNavigate?: () => void;
};

/**
 * One cart line, two rows so it fits a 320px drawer: identity + remove on
 * top, quantity + line total underneath.
 */
export function CartLineItem({
  line,
  audience,
  locale,
  showPrices,
  onRemove,
  onNavigate,
}: Props) {
  const t = useTranslations();
  const { product, qty } = line;
  const name = product.name[locale];
  const baseSlug = product.parentSlug ?? product.slug;
  const sizeParam = product.variantSize
    ? `?size=${encodeURIComponent(product.variantSize.en.replace(/\s+/g, ""))}`
    : "";
  const href = `/${audience}/products/${baseSlug}${sizeParam}`;
  const priced = product.priceQar !== undefined;
  // Gone out of stock since it was added. The wholesale tray is only an enquiry.
  const out = audience === "b2c" && product.stock === "out";

  return (
    <li className="flex gap-3 py-4">
      <Link
        href={href}
        onClick={onNavigate}
        tabIndex={-1}
        aria-hidden
        className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-(--color-surface) shadow-[0_0_0_1px_var(--color-border-soft)]"
      >
        <Image src={product.image} alt="" fill sizes="64px" className="object-cover" />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="flex items-start gap-1">
          <div className="min-w-0 flex-1">
            <p className="truncate text-caption text-(--color-text-muted)">
              {t(`Brands.${product.brand}`)}
            </p>
            <Link
              href={href}
              onClick={onNavigate}
              className="line-clamp-2 text-footnote font-semibold text-(--color-text) underline-offset-2 hover:underline"
            >
              {name}
            </Link>
            {out ? <p className="mt-0.5 text-caption font-semibold text-(--color-danger)">{t("Products.outOfStock")}</p> : null}
            {showPrices ? (
              <p
                className={`mt-0.5 text-caption ${
                  priced ? "text-(--color-text-muted)" : "font-medium text-(--color-brand-deep)"
                }`}
              >
                {priced
                  ? t("Cart.each", { price: unitPriceLabel(product, locale)! })
                  : t("Cart.priceOnRequest")}
              </p>
            ) : null}

            {/* Size options if product has variants */}
            {product.variants && product.variants.length > 1 ? (
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                <span className="text-caption font-semibold text-(--color-text-muted)">
                  {t("Products.size")}:
                </span>
                <div
                  role="radiogroup"
                  aria-label={t("Products.selectSize")}
                  className="inline-flex rounded-lg bg-(--color-fill) p-0.5 shadow-xs max-md:grid max-md:grow max-md:auto-cols-fr max-md:grid-cols-2 max-[374px]:-me-9"
                >
                  {product.variants.map((v) => {
                    const isCurrent =
                      v.slug === line.slug ||
                      (line.slug === (product.parentSlug ?? product.slug) && v.slug === product.slug);
                    return (
                      <button
                        key={v.id}
                        type="button"
                        role="radio"
                        aria-checked={isCurrent}
                        onClick={() => {
                          if (!isCurrent) {
                            switchLineVariant(audience, line.slug, v.slug);
                          }
                        }}
                        className={`rounded-md px-2 py-0.5 text-caption font-bold transition-all duration-150 cursor-pointer max-md:min-h-11 ${
                          isCurrent
                            ? "bg-(--color-brand) text-black shadow-xs ring-1 ring-black/10"
                            : "text-(--color-text-muted) hover:text-(--color-text) hover:bg-black/5"
                        }`}
                      >
                        {v.size[locale]}{" "}
                        {showPrices ? (
                          <span className="max-md:block max-md:font-medium">
                            <span className="max-md:hidden">· </span>
                            {v.price[locale]}
                          </span>
                        ) : null}
                        {audience === "b2c" && v.stock === "out" ? (
                          <span className="block font-medium">{t("Products.outOfStock")}</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onRemove(line.slug)}
            aria-label={t("Cart.remove", { name })}
            className="-me-2.5 -mt-2 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-(--color-text-muted) transition-colors duration-150 ease-soft hover:bg-(--color-fill) hover:text-(--color-danger) active:bg-(--color-fill-hover)"
          >
            <TrashIcon className="h-[18px] w-[18px]" />
          </button>
        </div>

        {/* Wraps on the narrowest phones, where a long total ran out of the card. */}
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
          {out ? (
            <ReserveButton
              subject={reserveSubject(
                { slug: baseSlug, name: product.name, variants: product.variants },
                locale,
                line.slug,
              )}
              className={`${buttonClasses("secondary", "sm")} font-semibold max-md:min-h-11`}
            >
              {t("Products.enquireReserve")}
              <span className="sr-only"> — {name}</span>
            </ReserveButton>
          ) : (
          <QuantityStepper
            value={qty}
            name={name}
            max={MAX_QTY[audience]}
            onChange={(next) => {
              setLineQty(audience, line.slug, next);
              const delta = next - qty;
              if (audience === "b2c" && delta !== 0) {
                trackCartEvent(delta > 0 ? "add_to_cart" : "remove_from_cart", [
                  gaItem(product, Math.abs(delta)),
                ]);
              }
            }}
          />
          )}
          {showPrices && priced && !out ? (
            <span className="ms-auto whitespace-nowrap text-footnote font-semibold tabular-nums text-(--color-text)">
              {formatQar(product.priceQar! * qty, locale)}
            </span>
          ) : null}
        </div>
      </div>
    </li>
  );
}
