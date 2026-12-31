import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ChevronIcon } from "@/components/ui/Icons";
import { CATEGORY_THUMBS, getCategoriesFor, type CategoryKey, type Product } from "@/data/products";
import styles from "./CategoryShelf.module.css";

// Keep every catalogue category discoverable without a horizontal scroller.
const featured: CategoryKey[] = ["shampoo", "polish", "ceramic", "interior", "tyre", "fragrance"];

export function CategoryShelf({ locale, products }: { locale: "en" | "ar"; products: Product[] }) {
  const t = useTranslations();
  const ar = locale === "ar";
  const categories = getCategoriesFor(products, "b2c");
  const first = featured.filter((key) => categories.includes(key));
  const rest = categories.filter((key) => !featured.includes(key));

  function tile(category: CategoryKey) {
    return (
      <Link key={category} href={`/b2c/categories/${category}`} prefetch={false} className={styles.tile}>
        <Image
          src={CATEGORY_THUMBS[category]}
          width={128}
          height={128}
          sizes="(min-width: 1024px) 108px, 84px"
          alt=""
        />
        <span>{t(`Categories.${category}`)}</span>
      </Link>
    );
  }

  return (
    <section id="categories" aria-labelledby="home-categories" className={styles.categories}>
      <Container>
        <div className={styles.panel}>
          <h2 id="home-categories">{t("Home.categoriesTitle")}</h2>
          <div className={styles.grid}>{first.map(tile)}</div>
          {rest.length > 0 && (
            <details>
              <summary>
                <span>{ar ? "عرض الكل" : "View all"}</span>
                <span>{ar ? "عرض أقل" : "Show less"}</span>
                <ChevronIcon className="size-3.5" />
              </summary>
              <div className={styles.grid}>
                {rest.map(tile)}
                <Link className={styles.all} href="/b2c/products">
                  {ar ? "جميع المنتجات" : "All products"}
                  <ArrowRightIcon className="size-5 rtl:-scale-x-100" />
                </Link>
              </div>
            </details>
          )}
        </div>
      </Container>
    </section>
  );
}
