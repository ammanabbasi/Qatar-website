import { Container } from "@/components/ui/Container";
import { ArrowRightIcon } from "@/components/ui/Icons";
import { getStoreShelfProducts, type Product } from "@/data/products";
import { Link } from "@/i18n/navigation";
import { HomeProductCard } from "./HomeProductCard";
import styles from "./HomeProducts.module.css";

export function HomeProducts({ locale, products }: { locale: "en" | "ar"; products: Product[] }) {
  const ar = locale === "ar";
  // Preserve the catalogue's featured order, with one item per use so two
  // scents or two wash-and-wax sizes don't crowd out the rest of the range.
  const picks = [];
  const uses = new Set<string>();
  for (const p of getStoreShelfProducts(products, "b2c", 8)) {
    const use = p.use ?? p.category;
    if (uses.has(use) || p.comingSoon || !p.price || p.priceQar === undefined) continue;
    uses.add(use);
    // Variant descriptions end with the size list and starting price. In quick
    // view the live price and size picker already provide those details.
    const copy = p.shortDesc[locale];
    const description = p.variants?.length ? copy.split(/(?<=\.)\s+/, 1)[0] : copy;
    picks.push({ slug: p.slug, price: p.price[locale], description });
    if (picks.length === 4) break;
  }
  if (!picks.length) return null;

  return (
    <section id="best-sellers" aria-labelledby="home-products-title" className="scroll-mt-14 pb-9 lg:pb-14">
      <Container>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 lg:mb-6">
          <h2 id="home-products-title" className={styles.heading}>
            {ar ? "الأكثر مبيعاً" : "Best sellers"}
          </h2>
          <Link href="/b2c/products" className={styles.all}>
            {ar ? "كل المنتجات" : "All products"}
            <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
          </Link>
        </div>
        <div className={styles.grid}>
          {picks.map((p) => <HomeProductCard key={p.slug} {...p} />)}
        </div>
      </Container>
    </section>
  );
}
