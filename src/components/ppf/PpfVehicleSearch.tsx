import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ArrowRightIcon, CloseIcon, SearchIcon } from "@/components/ui/Icons";
import { matchQatarCar, POPULAR_QATAR_CARS, searchQatarCars, type QatarCarEntry } from "@/data/qatarCars";
import styles from "./PpfVehicleSearch.module.css";

type Props = {
  variant: "hero" | "sheet";
  locale: "en" | "ar";
  query: string;
  onQueryChange: (query: string) => void;
  onSelect: (entry: QatarCarEntry, overrideModel?: string) => void;
  onCustom: (raw: string) => void;
  onBrowse: () => void;
};

/** Sports cars share the large-SUV price, but nobody looks for one under "SUV". */
const TYPE = {
  sedan: { en: "Sedan", ar: "سيدان" },
  suv: { en: "Mid SUV", ar: "SUV متوسطة" },
  "large-suv": { en: "Large SUV", ar: "SUV كبيرة" },
  sports: { en: "Sports car", ar: "سيارة رياضية" },
};

export function PpfVehicleSearch({
  variant, locale, query, onQueryChange, onSelect, onCustom, onBrowse,
}: Props) {
  const ar = locale === "ar";
  const hero = variant === "hero";
  const id = `ppf-${variant}-car-search`;
  const listId = `${id}-options`;
  const field = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState<number | null>(null);
  const value = query.trim();
  const expanded = open && Boolean(value);
  const matches = useMemo(() => searchQatarCars(value), [value]);
  const suggested = matchQatarCar(value, matches);
  const active = cursor ?? (suggested ? matches.indexOf(suggested) : -1);
  const action = value && matches.length === 0
    ? ar ? "عرض خاص" : "Custom offer"
    : ar ? "عرض الأسعار" : "See prices";

  // The last option is always an explicit request for a custom quote.
  useEffect(() => {
    const panel = list.current;
    if (!expanded || !panel) return;
    if (cursor === null) panel.scrollTop = 0;
    else panel.children[cursor]?.scrollIntoView({ block: "nearest" });
  }, [expanded, cursor, value]);

  // The list ends above the phone's keyboard, so every suggestion can be reached.
  useEffect(() => {
    const panel = list.current;
    const seen = window.visualViewport;
    if (!expanded || !panel || !seen) return;
    const fit = () => panel.style.setProperty("--room", `${Math.max(144, seen.height + seen.offsetTop - panel.getBoundingClientRect().top - 8)}px`);
    fit();
    seen.addEventListener("resize", fit);
    seen.addEventListener("scroll", fit);
    window.addEventListener("scroll", fit, { passive: true });
    return () => {
      seen.removeEventListener("resize", fit);
      seen.removeEventListener("scroll", fit);
      window.removeEventListener("scroll", fit);
    };
  }, [expanded]);

  function focused() {
    setOpen(true);
    // On a phone the keyboard hides whatever is below the middle of the page.
    if (!hero || !window.matchMedia("(max-width: 899px) and (pointer: coarse)").matches) return;
    requestAnimationFrame(() => field.current?.scrollIntoView({
      block: "start",
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    }));
  }

  function dismiss() {
    setOpen(false);
    setCursor(null);
  }

  function choose(index: number) {
    dismiss();
    input.current?.blur();
    if (index === matches.length) onCustom(value);
    else onSelect(matches[index], value);
  }

  function submit() {
    if (!value) {
      dismiss();
      input.current?.blur();
      onBrowse();
    } else if (matches.length === 0) {
      choose(0);
    } else if (active >= 0) {
      choose(active);
    } else {
      // A make or a shared model prefix can span different price tiers.
      // Show the choices before committing to a model or a custom offer.
      input.current?.focus();
      setOpen(true);
      setCursor(0);
    }
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.nativeEvent.isComposing) return;
    if (e.key === "Enter") {
      e.preventDefault();
      submit();
    } else if (e.key === "Escape" && expanded) {
      e.preventDefault();
      e.stopPropagation();
      dismiss();
    } else if (value && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setOpen(true);
      const down = e.key === "ArrowDown";
      const last = matches.length;
      if (down) setCursor(active === last ? 0 : active + 1);
      else setCursor(active <= 0 ? last : active - 1);
    }
  }

  return (
    <div className={styles.search} data-variant={variant}>
      <label htmlFor={id} className={styles.label}>
        {hero
          ? ar ? "اعرف السعر شامل التركيب" : "Find your installed price"
          : ar ? "ابحث عن سيارتك" : "Find your car"}
      </label>
      <div
        ref={field}
        className={styles.field}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) dismiss();
        }}
      >
        <div className={styles.control}>
          <SearchIcon className={styles.icon} />
          <input
            ref={input}
            id={id}
            type="search"
            role="combobox"
            dir={value ? "auto" : undefined}
            enterKeyHint="search"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={120}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={expanded}
            aria-activedescendant={expanded && active >= 0 ? `${id}-${active}` : undefined}
            value={query}
            placeholder={ar ? "ابحث بالماركة أو الطراز" : "Search make or model"}
            onFocus={focused}
            onClick={() => setOpen(true)}
            onChange={(e) => {
              onQueryChange(e.currentTarget.value);
              setCursor(null);
              setOpen(true);
            }}
            onKeyDown={onKeyDown}
          />
          {query && (
            <button
              type="button"
              className={styles.clear}
              aria-label={ar ? "مسح البحث" : "Clear search"}
              onClick={() => {
                onQueryChange("");
                dismiss();
                input.current?.focus();
              }}
            >
              <CloseIcon className="size-5" />
            </button>
          )}
          <button type="button" className={styles.action} aria-label={action} onClick={submit}>
            <span>{action}</span>
            <ArrowRightIcon className="size-4 rtl:-scale-x-100" />
          </button>
        </div>
        <ul
          id={listId}
          ref={list}
          hidden={!expanded}
          className={styles.options}
          role="listbox"
          tabIndex={-1}
          aria-label={ar ? "السيارات المطابقة" : "Matching vehicles"}
          // Keep mouse focus in the input. Cancelling pointerdown also suppresses taps in WebKit.
          onMouseDown={(e) => e.preventDefault()}
        >
          {matches.map((car, i) => (
            <li
              id={`${id}-${i}`}
              key={car.id}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(i)}
            >
              <bdi>{car.make[locale]} {car.model[locale]}</bdi>
              <span>{TYPE[car.sports ? "sports" : car.body][locale]}</span>
            </li>
          ))}
          <li
            id={`${id}-${matches.length}`}
            role="option"
            aria-selected={active === matches.length}
            onClick={() => choose(matches.length)}
          >
            <bdi>{ar ? "اطلب عرضاً خاصاً" : "Request a custom offer"}</bdi>
            <span>{ar ? "سيارتك غير مدرجة؟" : "Car not listed?"}</span>
          </li>
        </ul>
        <span role="status" className="sr-only">
          {expanded && (matches.length
            ? ar ? "اختر سيارتك من القائمة" : "Choose a vehicle with the arrow keys and Enter."
            : ar ? "لم نجد سيارتك. يمكنك طلب عرض خاص." : "No matching vehicle. A custom offer is available.")}
        </span>
      </div>
      <div className={styles.popular}>
        <span>{ar ? "الأكثر طلباً" : "Popular"}</span>
        {POPULAR_QATAR_CARS.map((car) => (
          <button
            key={car.id}
            type="button"
            onClick={() => {
              dismiss();
              onSelect(car, car.model[locale]);
            }}
          >
            {car.model[locale]}
          </button>
        ))}
      </div>
    </div>
  );
}
