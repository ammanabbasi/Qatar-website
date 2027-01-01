"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import type { Locale } from "@/i18n/routing";
import { Container } from "@/components/ui/Container";
import { ArrowRightIcon, ChevronIcon, SlidersIcon } from "@/components/ui/Icons";
import { WhatsAppIcon } from "@/components/cta/WhatsAppIcon";
import { buttonClasses } from "@/components/ui/Button";
import { FILMS, PARTS, PRESET_COVERAGES, PRESET_PARTS, type CoverageKey, type FilmKey, type PartKey } from "@/data/ppfInstall";
import { searchQatarCars } from "@/data/qatarCars";
import { buildUaePpfWhatsAppUrl } from "@/lib/whatsapp";
import { trackUaePpfQuote } from "@/lib/analytics";
import { coveragePackages } from "./PpfCoverage";
import { MODELS, modelFor, modelsOf, type Model } from "./studio/models";
import { panelsOf, readCar, SHAPES, type Shape } from "./studio/selection";
import { Stage, type StageMode } from "./studio/Stage";
import styles from "./UaePpfQuote.module.css";

const EMIRATES = [
  { en: "Dubai", ar: "دبي" },
  { en: "Abu Dhabi", ar: "أبوظبي" },
  { en: "Sharjah", ar: "الشارقة" },
  { en: "Ajman", ar: "عجمان" },
  { en: "Ras Al Khaimah", ar: "رأس الخيمة" },
  { en: "Fujairah", ar: "الفجيرة" },
  { en: "Umm Al Quwain", ar: "أم القيوين" },
];

const SHAPE_NAMES = {
  sedan: { en: "Sedan", ar: "سيدان" },
  suv: { en: "Mid SUV", ar: "دفع رباعي متوسط" },
  "large-suv": { en: "Large SUV", ar: "دفع رباعي كبير" },
  sports: { en: "Sports car", ar: "رياضية" },
};

// UAE enquiries are for VTEK film: VORQN is offered in Qatar only.
const FINISHES = {
  pro: { en: "Clear gloss", ar: "شفاف لامع" },
  "pro-plus": { en: "Clear gloss", ar: "شفاف لامع" },
  matte: { en: "Satin", ar: "مطفي" },
  prism: { en: "Colour change", ar: "تغيير اللون" },
};

function Preview({ locale, model, coverage, film, parts, onPick }: {
  locale: Locale;
  model: Model;
  coverage: CoverageKey;
  film: FilmKey | "";
  parts: Set<PartKey>;
  onPick: (part: PartKey) => void;
}) {
  const ar = locale === "ar";
  const [mode, setMode] = useState<StageMode>("still");
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<{ key: "front" | "rear"; n: number }>({ key: "front", n: 0 });
  const [finish, setFinish] = useState(false);
  const marked = !finish || !film || !parts.size;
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
          state={{ paint: "#eef0f1", parts, coverage, film: film || "pro", prism: "#1d4b52", lifted: false, marked }}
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
        {film && parts.size > 0 && (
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

export function UaePpfQuote({ locale }: { locale: Locale }) {
  const ar = locale === "ar";
  const [shape, setShape] = useState<Shape>("large-suv");
  const [coverage, setCoverage] = useState<CoverageKey>("full-front");
  const [film, setFilm] = useState<FilmKey | "">("");
  const [emirate, setEmirate] = useState("");
  const [vehicle, setVehicle] = useState("");
  const [picked, setPicked] = useState<PartKey[]>([]);
  const custom = coverage === "custom";
  const customTitle = ar ? "أجزاء محددة" : "Individual panels";
  const title = custom ? customTitle : coveragePackages[coverage].title[locale];

  // The sample car is for illustration only. Send the customer's own words, including year and trim.
  const sample = modelsOf(shape)[0];
  const car = readCar(vehicle, locale);
  const model = car.shape ? modelFor(car) : sample;
  const available = panelsOf(MODELS[model].shape);
  const panels = PARTS.filter((p) => available.includes(p.key));
  const parts = new Set(available.filter((key) => (custom ? picked : PRESET_PARTS[coverage]).includes(key)));
  const filmName = FILMS.find((f) => f.key === film)?.name[locale];
  const started = useRef(false);
  const handedOff = useRef(false);
  const hasDetails = Boolean(emirate && vehicle.trim() && (!custom || parts.size > 0));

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
    emirate, vehicle, coverage: title,
    panels: custom ? panels.filter((p) => parts.has(p.key)).map((p) => p.name[locale]) : undefined,
    film: filmName ?? (ar ? "أرجو ترشيح الفيلم المناسب" : "Please recommend a film"),
  });

  return (
    <>
      <section id="coverage" className="scroll-mt-14 py-8 lg:py-12" aria-labelledby="uae-coverage">
        <Container>
          <div className={styles.top}>
            <div>
              <h2 id="uae-coverage" className={styles.heading}>{ar ? "قارن باقات الحماية" : "Compare coverage"}</h2>
              <p className={styles.sub}>{ar ? "اللون الذهبي يوضح الأجزاء التي يغطيها الفيلم." : "Gold shows which panels the film covers."}</p>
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
                  <p>{key === "full-body"
                    ? ar ? "كل الأجزاء المطلية، بما فيها الأبواب والسقف والعتبات والأجزاء الخلفية." : "All painted panels, including the doors, roof, side skirts and rear panels."
                    : pack.summary[locale]}</p>
                </a>
              );
            })}
          </div>
          <div className={styles.more}>
            <p>{ar ? "تشمل الباقات الثلاث المرايا الجانبية والمصابيح الأمامية." : "All three packages include side mirrors and headlights."}</p>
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
              <h2 id="uae-quote" className={styles.heading}>{ar ? "عرض سعر بالدرهم" : "Get a quote in AED"}</h2>
              <p className={styles.sub}>
                {ar
                  ? "أخبرنا بإمارتك ونوع سيارتك لنتحقق من توفّر التركيب ونؤكد لك السعر والموقع عبر واتساب."
                  : "Tell us your emirate and car. We’ll check availability and confirm the fitted price and location on WhatsApp."}
              </p>
            </div>
            <label>
              {ar ? "الإمارة" : "Emirate"}
              <select value={emirate} onChange={(e) => setEmirate(e.target.value)}>
                <option value="">{ar ? "اختر الإمارة" : "Select emirate"}</option>
                {EMIRATES.map((item) => <option key={item.en}>{item[locale]}</option>)}
              </select>
            </label>
            <label>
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
              {ar ? "الفيلم المفضل" : "Film preference"}
              <select value={film} onChange={(e) => setFilm(e.target.value as FilmKey | "")}>
                <option value="">{ar ? "ساعدني في الاختيار" : "Help me choose"}</option>
                {(Object.keys(FINISHES) as (keyof typeof FINISHES)[]).map((key) => <option value={key} key={key}>{key.toUpperCase().replace("-", " ")} · {FINISHES[key][locale]}</option>)}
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
            <a
              href={href} data-placement="ppf_uae_quote" target="_blank" rel="noopener noreferrer" onClick={handOffQuote}
              className={`plausible-event-name=whatsapp_click plausible-event-audience=b2c ${buttonClasses("primary", "lg")}`}
            >
              <WhatsAppIcon className="size-5 shrink-0" />
              {ar ? "اطلب السعر عبر واتساب" : "Request quote on WhatsApp"}
            </a>
            <p>
              {hasDetails
                ? ar ? "راجع الرسالة وأرسلها إلى فريق ABK في الدوحة. لا يلزم الدفع." : "Review and send your message to ABK’s Doha team. No payment required."
                : custom && parts.size === 0
                  ? ar ? "حدّد الأجزاء هنا أو اذكرها في رسالة واتساب." : "Select the panels here or describe them in your WhatsApp message."
                  : ar ? "أضف إمارتك وطراز سيارتك هنا أو في واتساب لنعطيك سعراً أدق." : "For an accurate quote, add your emirate and car model here or in WhatsApp."}
            </p>
          </div>
        </Container>
      </section>
    </>
  );
}
