"use client";

import Image from "next/image";
import { useRef, useState, type MouseEvent } from "react";
import { useTranslations } from "next-intl";
import { AddToCartButton } from "@/components/cart/AddToCartButton";
import { useCartUi } from "@/components/cart/CartProvider";
import { QuantityStepper } from "@/components/cart/QuantityStepper";
import { ReserveButton, reserveSubject } from "@/components/product/ReserveForm";
import { isCartProductOut } from "@/components/product/stock";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { ArrowRightIcon, CloseIcon, PlusIcon, SearchIcon } from "@/components/ui/Icons";
import { WholesaleInquiryButton } from "@/components/wholesale/WholesaleInquiry";
import { Link } from "@/i18n/navigation";
import { MAX_QTY, useCart } from "@/lib/cart";
import { SITE } from "@/lib/constants";
import { defaultWholesaleUnit } from "@/lib/wholesale";
import styles from "./HomeProducts.module.css";

type Props = { slug: string; price: string; description: string };

function Price({ label, original }: { label: string; original?: string }) {
  return (
    <div className={styles.price}>
      <span>{label}</span>
      {original && <s>{original}</s>}
    </div>
  );
}

export function HomeProductCard({ slug, price, description }: Props) {
  const { catalogue, locale, add, openDrawer } = useCartUi();
  const { lines, hydrated } = useCart("b2c");
  const t = useTranslations();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [size, setSize] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const product = catalogue[slug];
  const ar = locale === "ar";
  const name = product.name[locale];
  const preview = ar ? "عرض سريع" : "Quick view";
  const href = `/b2c/products/${slug}`;
  const variant = product.variants?.[size];
  const selectedSlug = variant?.slug ?? slug;
  const selectedName = variant ? `${name} (${variant.size[locale]})` : name;
  const details = variant ? `${href}?size=${variant.id}` : href;
  // Out as a whole (the card's button), and the size picked in quick view.
  const out = isCartProductOut(product);
  const selectedOut = variant ? variant.stock === "out" : out;
  const available = MAX_QTY.b2c - (lines.find((l) => l.slug === selectedSlug)?.qty ?? 0);

  function showPreview(event: MouseEvent<HTMLButtonElement>) {
    trigger.current = event.currentTarget;
    setOpen(true);
    setQuantity(1);
    dialog.current?.showModal();
  }

  return (
    <article className={styles.card}>
      <button
        type="button"
        className={styles.photo}
        aria-label={`${preview} · ${name}`}
        aria-haspopup="dialog"
        disabled={!hydrated}
        onClick={showPreview}
      >
        <Image src={product.image} alt="" fill sizes="(min-width: 1280px) 270px, (min-width: 900px) 23vw, 46vw" />
        <span className={styles.zoom} aria-hidden>
          <SearchIcon className="size-4" />
          <span>{preview}</span>
        </span>
      </button>
      <div className={styles.content}>
        <h3><Link href={href}>{name}</Link></h3>
        <Price label={price} original={product.originalPriceLabel?.[locale]} />
        {out ? <p className="text-footnote font-semibold text-(--color-danger)">{t("Products.outOfStock")}</p> : null}
        {out ? (
          <ReserveButton subject={reserveSubject(product, locale)} className={styles.action}>
            {t("Products.enquireReserve")}<span className="sr-only"> · {name}</span>
          </ReserveButton>
        ) : variant ? (
          <button type="button" className={styles.action} disabled={!hydrated} onClick={showPreview} aria-haspopup="dialog">
            {t("Cart.selectSize")}<span className="sr-only"> · {name}</span>
            <ArrowRightIcon className="size-4 shrink-0 rtl:-scale-x-100" />
          </button>
        ) : available > 0 ? (
          <AddToCartButton slug={slug} className={styles.add} />
        ) : (
          <button type="button" className={styles.action} onClick={openDrawer}>{t("Cart.viewCart")}</button>
        )}
      </div>
      <dialog
        ref={dialog}
        aria-label={name}
        className={styles.dialog}
        onClick={(event) => {
          if (event.target === event.currentTarget) event.currentTarget.close();
        }}
        onClose={(event) => {
          // The wholesale form is a second dialog rendered through a React portal.
          if (event.target !== event.currentTarget) return;
          setOpen(false);
          trigger.current?.focus({ preventScroll: true });
        }}
      >
        <div className={styles.inner}>
          <button
            type="button"
            aria-label={ar ? "إغلاق العرض السريع" : "Close quick view"}
            className={styles.close}
            onClick={() => dialog.current?.close()}
          >
            <CloseIcon className="size-5" />
          </button>
          {open && (
            <>
              <div className={styles.previewImage}>
                <Image src={product.image} alt="" fill sizes="320px" />
              </div>
              <div className={styles.info}>
                <h3>{name}</h3>
                <div aria-live="polite" aria-atomic="true">
                  <Price label={variant?.price[locale] ?? price} original={(variant?.originalPrice ?? product.originalPriceLabel)?.[locale]} />
                  {selectedOut ? <p className="text-footnote font-semibold text-(--color-danger)">{t("Products.outOfStock")}</p> : null}
                </div>
                <p className="text-footnote text-(--color-text-muted)">{description}</p>
                <Link href={details} className={styles.details}>
                  {t("Products.viewDetails")} <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
                </Link>
                {variant && (
                  <fieldset>
                    <legend className="mb-2 text-footnote font-semibold">{t("Cart.selectSize")}</legend>
                    <div className={styles.sizes}>
                      {product.variants?.map((item, i) => (
                        <label key={item.id}>
                          <input
                            type="radio"
                            name={`home-size-${slug}`}
                            className="sr-only"
                            checked={size === i}
                            onChange={() => { setSize(i); setQuantity(1); }}
                          />
                          {item.size[locale]}
                          {item.stock === "out" ? <span className="block text-caption">{t("Products.outOfStock")}</span> : null}
                        </label>
                      ))}
                    </div>
                  </fieldset>
                )}
                <div className={styles.buy}>
                  {selectedOut ? (
                    <ReserveButton key={selectedSlug} subject={reserveSubject(product, locale, selectedSlug)}>
                      {t("Products.enquireReserve")}
                    </ReserveButton>
                  ) : (
                  <>
                  {available > 0 && (
                    <QuantityStepper
                      name={selectedName}
                      value={Math.min(quantity, available)}
                      onChange={setQuantity}
                      max={available}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      if (available <= 0) {
                        dialog.current?.close();
                        openDrawer();
                      } else if (add(selectedSlug, Math.min(quantity, available))) {
                        // The store's confirmation toast lives below the native dialog.
                        dialog.current?.close();
                      }
                    }}
                  >
                    {available > 0 && <PlusIcon className="size-4" />}
                    {available > 0 ? t("Cart.addToCart") : t("Cart.viewCart")}
                  </button>
                  </>
                  )}
                </div>
                <WholesaleInquiryButton
                  subject={{ name: selectedName, slug: selectedSlug, url: `${SITE.url}/${locale}${details}` }}
                  defaultUnit={defaultWholesaleUnit(product.category)}
                  placement="wholesale_tile"
                  retail={selectedOut ? undefined : { href: details }}
                  className={styles.trade}
                >
                  <WhatsAppIcon className="size-4 text-emerald-700" />
                  {t("Products.inquireWholesale")}
                </WholesaleInquiryButton>
              </div>
            </>
          )}
        </div>
      </dialog>
    </article>
  );
}
