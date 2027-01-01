import { getTranslations } from "next-intl/server";
import { Header } from "./Header";
import { Footer } from "./Footer";
import { PromoBar } from "./PromoBar";
import { FloatingWhatsApp } from "@/components/cta/FloatingWhatsApp";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { CartToast } from "@/components/cart/CartToast";
import { getCartCatalogue } from "@/data/cartCatalogue";
import { getCatalogue, type Catalogue } from "@/lib/catalogue";
import { RefreshAtOfferEnd } from "@/components/ppf/launchOffer";
import { fromPrice } from "@/lib/ppfOffer";
import type { Audience, WALocale } from "@/lib/whatsapp";

type Props = {
  audience: Audience;
  locale: WALocale;
  /** Every page opens with a dark band (HomeHero or PageHero), so the
      dark glass header is the default; "light" remains for one-offs. */
  headerTone?: "light" | "dark";
  /** Off on the cart page: its generic "Hi ABK" message would bypass the
      order the shopper is building there. */
  floatingWhatsApp?: boolean;
  /** Product discounts do not apply to installed service bookings. */
  retailPromo?: boolean;
  flushFooter?: boolean;
  compactFooter?: boolean;
  footerTagline?: string;
  /** Pass them on a page that must render while the database is down (getCatalogueNow). */
  catalogue?: Catalogue;
  children: React.ReactNode;
};

export async function Shell({
  audience,
  locale,
  headerTone = "dark",
  floatingWhatsApp = true,
  retailPromo = true,
  flushFooter = false,
  compactFooter = false,
  footerTagline,
  catalogue,
  children,
}: Props) {
  const t = await getTranslations({ locale, namespace: "Cta" });
  const { products, ppfPrices, source } = catalogue ?? (await getCatalogue());
  return (
    // The slim catalogue projection is built here, on the server, so the cart
    // never pulls the full products.ts into the browser bundle.
    <CartProvider audience={audience} locale={locale} catalogue={getCartCatalogue(products)} complete={source === "database"}>
      {retailPromo && audience === "b2c" ? <PromoBar locale={locale} /> : null}
      <Header audience={audience} tone={headerTone} ppfFrom={fromPrice(ppfPrices, "front-end")} />
      <RefreshAtOfferEnd on={ppfPrices.launchOffer} />
      <main id="main" className="flex-1">
        {children}
        {/* Inside <main> so every piece of page content sits in a landmark;
            they are position: fixed, so DOM order doesn't change where they show. */}
        {floatingWhatsApp ? (
          <FloatingWhatsApp audience={audience} locale={locale} label={t("whatsAppUs")} />
        ) : null}
        <CartDrawer />
        <CartToast />
      </main>
      <Footer audience={audience} flush={flushFooter} compact={compactFooter} tagline={footerTagline} />
    </CartProvider>
  );
}
