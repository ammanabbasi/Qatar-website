"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { Locale } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ChevronIcon, PinIcon, SlidersIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { PARTS, PRESET_COVERAGES, PRESET_PARTS, filmName, quotePpf, type CoverageKey, type PartKey, type PpfPrices } from "@/data/ppfInstall";
import { yearsPhrase } from "@/data/ppfEvidence";
import { UAE_DEFAULT_FILM, UAE_FILM_KEYS, UAE_FILMS, UAE_PPF_CITY, UAE_WARRANTY_YEARS, type UaeFilmKey } from "@/data/ppfUae";
import { searchQatarCars } from "@/data/qatarCars";
import { formatAed, formatNumber } from "@/lib/pricing";
import { buildUaePpfWhatsAppUrl } from "@/lib/whatsapp";
import { trackUaePpfQuote } from "@/lib/analytics";
import { coveragePackages } from "./PpfCoverage";
import { MODELS, modelFor, modelsOf, type Model } from "./studio/models";
import { panelsOf, priceBody, readCar, settle, SHAPES, type Shape } from "./studio/selection";
import { Stage, type StageMode } from "./studio/Stage";
import styles from "./UaePpfQuote.module.css";

const SHAPE_NAMES = {
  sedan: { en: "Sedan", ar: "سيدان" },
  suv: { en: "Mid SUV", ar: "دفع رباعي متوسط" },
  "large-suv": { en: "Large SUV", ar: "دفع رباعي كبير" },
  sports: { en: "Sports car", ar: "رياضية" },
};

const shortName = (film: UaeFilmKey) => film.toUpperCase().replace("-", " ");

function Preview({ locale, model, coverage, film, parts, onPick }: {
  locale: Locale;
  model: Model;
  coverage: CoverageKey;
  film: UaeFilmKey;
  parts: Set<PartKey>;
  onPick: (part: PartKey) => void;
}) {
  const ar = locale === "ar";
  const [mode, setMode] = useState<StageMode>("still");
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<{ key: "front" | "rear"; n: number }>({ key: "front", n: 0 });
  const [finish, setFinish] = useState(false);
  const marked = !finish || !parts.size;
  const name = (part: PartKey) => PARTS.find((p) => p.key === part)!.name[locale];

  function previewHint() {
    if (failed) return ar ? "العرض ثلاثي الأبعاد غير متاح على هذا الجهاز." : "3D is unavailable on this device.";
    if (mode === "3d") {
      if (coverage === "custom") return ar ? "اسحب لتدوير السيارة واضغط على الأجزاء لاختيارها." : "Drag to rotate. Tap a panel to add or remove it.";
      return ar ? "اسحب لتدوير السيارة." : "Drag to rotate the car.";
    }
    if (!parts.size) return ar ? "اختر الأجزاء من القائمة لتظهر على السيارة." : "Choose panels from the list to see them on the car.";
    if (marked) return ar ? "اللون الذهبي يوضح الأجزاء المحمية." : "Gold shows the protected panels.";
    return ar ? "التشطيب للتوضيح فقط." : "Film finish shown for illustration.";
  }

  return (
    <div className={styles.preview}>
      <p className="text-footnote font-medium">
        {ar ? "مثال على" : "Example on a"} <bdi>{MODELS[model][locale]}</bdi>
      </p>
      <div className={styles.car}>
        <Stage
          mode={mode} model={model} active view={view} reveal={null} insets={{ top: 0, bottom: 10 }}
          state={{ paint: "#eef0f1", parts, coverage, film, prism: "#1d4b52", lifted: false, marked }}
          loadingLabel={ar ? "جارٍ تحميل السيارة" : "Loading 3D view"}
          describe={coverage === "custom" ? [...parts].map(name).join(ar ? "، " : ", ") : coveragePackages[coverage].summary[locale]}
          tip={name}
          onPick={(part) => { if (coverage === "custom") { setFinish(false); onPick(part); } }}
          onFail={() => { setMode("still"); setFailed(true); }}
        />
      </div>
      <div className={styles.controls}>
        <button type="button" onClick={() => setView({ key: view.key === "front" ? "rear" : "front", n: view.n + 1 })}>
          {view.key === "front" ? ar ? "من الخلف" : "Rear view" : ar ? "من الأمام" : "Front view"}
        </button>
        {parts.size > 0 && (
          <button type="button" onClick={() => setFinish(!finish)}>
            {marked ? ar ? "عرض التشطيب" : "Show finish" : ar ? "عرض التغطية" : "Show coverage"}
          </button>
        )}
        {!failed && (
          <button type="button" onClick={() => setMode(mode === "3d" ? "still" : "3d")}>
            {mode === "3d" ? ar ? "صورة ثابتة" : "Still view" : ar ? "عرض ثلاثي الأبعاد" : "View in 3D"}
          </button>
        )}
      </div>
      <p className="mt-3 text-caption text-(--color-ink)/75" role="status">
        {previewHint()}
      </p>
    </div>
  );
}

export function UaePpfQuote({ locale, ppfPrices }: { locale: Locale; ppfPrices: PpfPrices }) {
  const ar = locale === "ar";
  const [shape, setShape] = useState<Shape>("large-suv");
  const [coverage, setCoverage] = useState<CoverageKey>("full-front");
  const [film, setFilm] = useState<UaeFilmKey>(UAE_DEFAULT_FILM);
  const [vehicle, setVehicle] = useState("");
  const [picked, setPicked] = useState<PartKey[]>([]);
  const custom = coverage === "custom";
  const customTitle = ar ? "أجزاء محددة" : "Individual panels";

  // The sample car is for illustration only. Send the customer's own words, including year and trim.
  const sample = modelsOf(shape)[0];
  const car = readCar(vehicle, locale);
  const model = car.shape ? modelFor(car) : sample;
  const available = panelsOf(MODELS[model].shape);
  const panels = PARTS.filter((p) => available.includes(p.key));
  const parts = new Set(available.filter((key) => (custom ? picked : PRESET_PARTS[coverage]).includes(key)));

  // Until a car is typed, the price is for the size chosen above. A car we don't list gets the range over all sizes.
  const size = vehicle.trim() ? car.shape : shape;
  const { coverage: booked, price } = settle(ppfPrices, { car: { ...car, shape: size }, coverage, picked: new Set(picked), film });
  const title = booked === "custom" ? customTitle : coveragePackages[booked].title[locale];
  const amount = price.kind === "range" ? `${formatAed(price.min, locale)} – ${formatAed(price.max, locale)}`
    : "qar" in price ? formatAed(price.qar, locale) : undefined;
  const warranty = UAE_FILMS[film].warrantyYears;
  const started = useRef(false);
  const handedOff = useRef(false);
  const hasDetails = Boolean(vehicle.trim() && (!custom || parts.size > 0));

  function startQuote() {
    if (started.current) return;
    started.current = true;
    trackUaePpfQuote("ppf_uae_quote_start");
  }

  function handOffQuote() {
    if (!hasDetails || handedOff.current) return;
    handedOff.current = true;
    trackUaePpfQuote("ppf_uae_quote_handoff");
  }

  function togglePanel(part: PartKey) {
    startQuote();
    setPicked((current) => current.includes(part) ? current.filter((key) => key !== part) : [...current, part]);
  }

  const href = buildUaePpfWhatsAppUrl(locale, {
    vehicle, coverage: title,
    panels: booked === "custom" ? panels.filter((p) => parts.has(p.key)).map((p) => p.name[locale]) : undefined,
    film: filmName(film)[locale],
    // Without a car the page shows an example size, which is not this customer's price.
    price: vehicle.trim() ? amount : undefined,
  });

  return (
    <>
      <section id="coverage" className="scroll-mt-14 py-8 lg:py-12" aria-labelledby="uae-coverage">
        <Container>
          <div className={styles.top}>
            <div>
              <h2 id="uae-coverage" className={styles.heading}>{ar ? "قارن باقات الحماية" : "Compare coverage"}</h2>
              <p className={styles.sub}>
                {ar
                  ? `أسعار فيلم ${filmName(UAE_DEFAULT_FILM).ar} شاملة التركيب في ${UAE_PPF_CITY.ar}، مع ضمان للفيلم ${yearsPhrase(UAE_WARRANTY_YEARS, "ar")}.`
                  : `Prices for ${filmName(UAE_DEFAULT_FILM).en}, fitted in ${UAE_PPF_CITY.en}, with a ${UAE_WARRANTY_YEARS}-year film warranty.`}
              </p>
            </div>
            <div role="group" aria-label={ar ? "نوع السيارة للتوضيح" : "Preview vehicle type"} className={styles.shapes}>
              {SHAPES.map((key) => (
                <button key={key} type="button" aria-pressed={key === shape} onClick={() => setShape(key)}>
                  {SHAPE_NAMES[key][locale]}
                </button>
              ))}
            </div>
          </div>
          <div className={styles.options}>
            {PRESET_COVERAGES.map((key) => {
              const pack = coveragePackages[key];
              const { priceQar: aed } = quotePpf(ppfPrices, { body: priceBody(shape), coverage: key, parts: [], film: UAE_DEFAULT_FILM });
              return (
                <a key={key} href="#quote" onClick={() => { startQuote(); setCoverage(key); }} className={styles.option}>
                  <Image
                    src={`/ppf/3d/${sample}/${key}.webp`}
                    alt={ar ? `الأجزاء المحمية باللون الذهبي على سيارة ${MODELS[sample].ar}` : `Gold highlights the protected panels on a ${MODELS[sample].en}`}
                    width={900} height={540} sizes="(min-width: 900px) 300px, 32vw"
                  />
                  <h3>
                    {pack.title[locale]}
                    <ArrowRightIcon className="rtl:-scale-x-100" />
                  </h3>
                  <p className={styles.price}>{aed === null ? ar ? "حسب الطلب" : "On request" : formatAed(aed, locale)}</p>
                  <p>{key === "full-body"
                    ? ar ? "كل الأجزاء المطلية، بما فيها الأبواب والسقف والعتبات والأجزاء الخلفية." : "All painted panels, including the doors, roof, side skirts and rear panels."
                    : pack.summary[locale]}</p>
                </a>
              );
            })}
          </div>
          <div className={styles.more}>
            <p>{ar ? "اللون الذهبي يوضح الأجزاء المحمية. تشمل الباقات الثلاث المرايا الجانبية والمصابيح الأمامية." : "Gold shows the covered panels. All three packages include side mirrors and headlights."}</p>
            <a href="#quote" onClick={() => { startQuote(); setCoverage("custom"); }}>
              <SlidersIcon className="size-4" />
              {ar ? "اختر أجزاء محددة" : "Choose individual panels"}
              <ChevronIcon className="size-3 rtl:-scale-x-100" />
            </a>
          </div>
        </Container>
      </section>

      <section id="quote" tabIndex={-1} className={styles.quote} aria-labelledby="uae-quote">
        <Container className={styles.layout}>
          <div className={styles.fields} onChange={startQuote}>
            <div className="col-span-full">
              <h2 id="uae-quote" className={styles.heading}>{ar ? "احجز التركيب" : "Book your installation"}</h2>
              <p className={styles.sub}>
                {ar
                  ? "أدخل سيارتك لمعرفة سعرها، ثم اتفق معنا على الموعد عبر واتساب."
                  : "Enter your car to see its price, then arrange a date with us on WhatsApp."}
              </p>
              <p className={styles.place}>
                <PinIcon className="size-5 shrink-0" />
                {ar ? "موقع التركيب:" : "Fitting location:"} <strong>{ar ? `${UAE_PPF_CITY.ar}، الإمارات` : `${UAE_PPF_CITY.en}, UAE`}</strong>
              </p>
            </div>
            <label className="col-span-full">
              {ar ? "السيارة وسنة الصنع" : "Car and year"}
              <input
                value={vehicle} maxLength={100} onChange={(e) => setVehicle(e.target.value)}
                placeholder={ar ? "مثلاً نيسان باترول ٢٠٢٥" : "e.g. Nissan Patrol 2025"}
                dir={vehicle ? "auto" : undefined} autoComplete="off" list="uae-vehicles"
              />
            </label>
            <datalist id="uae-vehicles">
              {searchQatarCars(vehicle).map(({ id, make, model }) => (
                <option key={id} value={`${make[locale]} ${model[locale]}`} />
              ))}
            </datalist>
            <label>
              {ar ? "التغطية" : "Coverage"}
              <select value={coverage} onChange={(e) => setCoverage(e.target.value as CoverageKey)}>
                {PRESET_COVERAGES.map((key) => <option key={key} value={key}>{coveragePackages[key].title[locale]}</option>)}
                <option value="custom">{customTitle}</option>
              </select>
            </label>
            <label>
              {ar ? "فيلم VTEK" : "VTEK film"}
              <select value={film} onChange={(e) => setFilm(e.target.value as UaeFilmKey)}>
                {UAE_FILM_KEYS.map((key) => <option value={key} key={key}>{shortName(key)} · {UAE_FILMS[key].finish[locale]}</option>)}
              </select>
            </label>
          </div>

          <Preview locale={locale} coverage={coverage} model={model} film={film} parts={parts} onPick={togglePanel} />

          {custom && (
            <fieldset className={styles.panels}>
              <legend>{ar ? "اختر الأجزاء التي تريد حمايتها" : "Which panels do you want to protect?"}</legend>
              <div>
                {panels.map(({ key, name }) => (
                  <label key={key}>
                    <input type="checkbox" checked={parts.has(key)} onChange={() => togglePanel(key)} />
                    {name[locale]}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <div className={styles.send}>
            <div className={styles.total} aria-live="polite" aria-atomic="true">
              <p>
                <bdi>{title}</bdi> · <bdi dir="ltr">{shortName(film)}</bdi>
                {size && <> · {SHAPE_NAMES[size][locale]}</>}
              </p>
              <strong>
                {amount ?? (price.kind === "empty"
                  ? ar ? "اختر الأجزاء لمعرفة السعر" : "Choose panels to see the price"
                  : ar ? "السعر حسب السيارة" : "Priced per car")}
              </strong>
              <p>
                {price.kind === "range" && (ar ? "حسب حجم السيارة. " : "Depends on your car’s size. ")}
                {price.kind === "estimate" && (ar ? "سعر تقديري. " : "Estimate. ")}
                {ar ? "يشمل الفيلم والتركيب." : "Film and fitting included."}{" "}
                {warranty
                  ? ar ? `ضمان الفيلم ${yearsPhrase(warranty, "ar")}.` : `${formatNumber(warranty, "en")}-year film warranty.`
                  : ar ? "نؤكد مدة ضمان هذا الفيلم مع السعر." : "We confirm this film’s warranty term with your price."}
              </p>
            </div>
            <a
              href={href} data-placement="ppf_uae_quote" target="_blank" rel="noopener noreferrer" onClick={handOffQuote}
              className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("primary", "lg")}`}
            >
              <WhatsAppIcon className="size-5 shrink-0" />
              {ar ? "احجز عبر واتساب" : "Book on WhatsApp"}
            </a>
            <p>
              {hasDetails
                ? ar ? "راجع الرسالة وأرسلها إلى فريق ABK في الدوحة ليؤكد السعر والعنوان والموعد. لا يلزم الدفع الآن." : "Review and send your message. ABK’s Doha team confirms the price, address and date. No payment now."
                : custom && parts.size === 0
                  ? ar ? "حدّد الأجزاء هنا أو اذكرها في رسالة واتساب." : "Select the panels here or describe them in your WhatsApp message."
                  : ar ? "أضف طراز سيارتك لمعرفة سعرها." : "Add your car model to see its own price."}
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
