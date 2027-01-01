"use client";

import { useEffect, useId, useRef, useState, type FocusEvent } from "react";
import { ArrowRightIcon, CheckIcon, CloseIcon } from "@/components/ui/Icons";
import { PpfVehicleSearch } from "@/components/ppf/PpfVehicleSearch";
import { FILMS, PARTS, PRESET_PARTS, filmName, filmOf, panelsFromQar, ppfOnlinePriceQar, shortFilmName, type CoverageKey, type FilmKey, type PartKey } from "@/data/ppfInstall";
import { OFFER_TEXT } from "@/lib/ppfOffer";
import { LaunchTag } from "../LaunchTag";
import { formatQar } from "@/lib/pricing";
import { COPY } from "./copy";
import { Details } from "./Details";
import { Result } from "./Result";
import { WhatsApp } from "./WhatsApp";
import { SHAPES, carFrom, carName, confirmedPrice, packageFor, panelsOf, partDelta, readCar, settle, type StudioCar, type StudioPrice } from "./selection";
import { MODELS, modelFor, modelsOf, ownModel, type Model } from "./models";
import { Stage, pictureUrl, preferredMode, type StageMode } from "./Stage";
import type { StudioState, ViewKey } from "./engine";
import type { Step, StudioProps } from "./booking";
import styles from "./PpfStudio.module.css";

const PAINTS = { white: "#eef0f1", silver: "#a9aeb3", grey: "#4b5056", black: "#0b0c0e", blue: "#16335a", red: "#7d0f17", sand: "#b7a88c", green: "#24382f" };
type Paint = keyof typeof PAINTS;
/** Examples only: the real PRISM range is confirmed on WhatsApp. */
const PRISM_EXAMPLES = ["#1d4b52", "#5b2a6e", "#8a3b1c", "#3c4a2c"];
const COVERAGE_ORDER: CoverageKey[] = ["front-end", "full-front", "full-body", "custom"];
const VIEW_ORDER: ViewKey[] = ["front", "side", "rear", "top"];
const BRANDS = ["VORQN", "VTEK"] as const;

/** Desktop shows the car beside the choices; phones stack them. */
function useWide() {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const m = window.matchMedia("(min-width: 900px), (orientation: landscape) and (max-height: 520px) and (min-width: 560px)");
    const on = () => setWide(m.matches);
    on();
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);
  return wide;
}

export function PpfStudio(props: StudioProps) {
  const { locale, ppfPrices, active, quote, onQuote, step, onStep, onlinePayment, result, onClose, quoteHref, onWhatsApp } = props;
  const { car, coverage, picked, film } = quote;
  const t = COPY[locale];
  const offerText = OFFER_TEXT[locale];
  const comma = locale === "ar" ? "، " : ", ";
  const money = (n: number) => formatQar(n, locale);
  const wide = useWide();
  const uid = useId();

  // How the car is shown. What is being bought lives in the page (PpfConfigurator).
  const [changingCar, setChangingCar] = useState(false);
  const [query, setQuery] = useState("");
  const [sample, setSample] = useState<Model | null>(null);
  const [paint, setPaint] = useState<Paint>("white");
  const [prism, setPrism] = useState(PRISM_EXAMPLES[0]);
  const [lifted, setLifted] = useState(false);
  /** Covered panels in solid gold, or the film as it looks. Null: whichever says more about the choice made so far. */
  const [showCover, setShowCover] = useState<boolean | null>(null);
  const [view, setView] = useState<{ key: ViewKey; n: number }>({ key: "front", n: 0 });
  const [reveal, setReveal] = useState<{ part: PartKey; n: number } | null>(null);
  const [mode, setMode] = useState<StageMode | null>(null);
  const [said, setSaid] = useState("");
  const [bubble, setBubble] = useState<{ text: string; offer: boolean; n: number } | null>(null);
  /** The screen someone is typing on. On a phone the keyboard needs the car's space. */
  const [typingOn, setTypingOn] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const carBlock = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const pickingCar = changingCar || !car;

  useEffect(() => {
    const id = requestAnimationFrame(() => setMode(preferredMode()));
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (!bubble) return;
    const id = setTimeout(() => setBubble(null), bubble.offer ? 5000 : 2400);
    return () => clearTimeout(id);
  }, [bubble]);
  // A new screen starts at its top, with its heading read out.
  const screen = result ? result.ref : step;
  useEffect(() => {
    if (!active) return;
    scroller.current?.scrollTo({ top: 0 });
    heading.current?.focus({ preventScroll: true });
  }, [screen, active]);

  const { coverage: booked, parts: partList, price } = settle(ppfPrices, quote);
  const parts = new Set(partList);
  const panels = panelsOf(car?.shape);
  const pickedHere = panels.filter((p) => picked.has(p));
  const becomes = coverage === "custom" ? packageFor(pickedHere, car?.shape) : null;
  const canPayOnline = onlinePayment && price.kind === "fixed";
  const saved = confirmedPrice(price, result?.priceQar, result?.regularQar);
  // Their own model when we have drawn it; otherwise they can compare three of the same kind.
  const own = ownModel(car);
  const choices = car?.shape && !own ? modelsOf(car.shape) : [];
  const model = sample && choices.includes(sample) ? sample : modelFor(car);
  const building = step === "build" && !result;
  const typing = typingOn === screen;

  // With the whole car covered there is nothing to tell apart, so it shows the finish.
  const marked = !lifted && ((building ? showCover : null) ?? booked !== "full-body");
  const state: StudioState = { paint: PAINTS[paint], parts, coverage: booked, film, prism, lifted, marked };

  // ── choices ─────────────────────────────────────────────────────────
  const partName = (key: PartKey) => PARTS.find((p) => p.key === key)!.name[locale].replace(/ \((full|كامل)\)/, "");
  function toggle(part: PartKey, fromCar: boolean) {
    const next = new Set(picked);
    const adding = !next.delete(part);
    if (adding) next.add(part);
    const delta = partDelta(ppfPrices, quote, part);
    onQuote({ picked: next });
    setShowCover(true);
    const text = (adding ? t.added : t.removed).replace("{part}", partName(part));
    setSaid(text);
    if (fromCar) setBubble({ text: delta ? `${text}${comma}${adding ? "+" : "−"}${money(Math.abs(delta))}` : text, offer: false, n: Date.now() });
    else {
      setBubble(null);
      if (adding) setReveal({ part, n: Date.now() });
    }
  }
  function onPick(part: PartKey) {
    if (!building) return;
    if (coverage === "custom") return toggle(part, true);
    const covered = parts.has(part) || (coverage === "front-end" && (part === "bonnet" || part === "front-fenders"));
    setBubble({ text: (covered ? t.covered : t.notCovered)(partName(part), t.coverage[coverage].name), offer: true, n: Date.now() });
  }
  function choosePanels() {
    // Start from what is already covered, so nothing has to be picked twice.
    onQuote({ coverage: "custom", ...(coverage === "full-front" && picked.size === 0 && { picked: new Set(PRESET_PARTS["full-front"]) }) });
    setShowCover(true);
    setBubble(null);
  }
  function chooseCoverage(key: CoverageKey) {
    onQuote({ coverage: key });
    setShowCover(true);
    setBubble(null);
    if (key === "front-end" || key === "full-front") setView((v) => (v.key === "front" ? v : { key: "front", n: v.n + 1 }));
  }
  function chooseCar(next: StudioCar) {
    onQuote({ car: next });
    setChangingCar(false);
    setQuery("");
    scroller.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => carBlock.current?.querySelector("button")?.focus({ preventScroll: true }));
  }
  function onFocus(e: FocusEvent) {
    const at = e.target;
    if (!(at instanceof HTMLTextAreaElement || (at instanceof HTMLInputElement && !["radio", "checkbox"].includes(at.type)))) return;
    setTypingOn(screen);
    if (building) scroller.current?.scrollTo({ top: 0 });
  }
  function go(next: Step) {
    setTypingOn(null);
    setLifted(false);
    onStep(next);
  }
  function primary() {
    if (car) return go("details");
    carBlock.current?.scrollIntoView({ block: "start", behavior: "smooth" });
    carBlock.current?.querySelector("input")?.focus({ preventScroll: true });
  }

  // ── wording ─────────────────────────────────────────────────────────
  const panelsFrom = panelsFromQar(ppfPrices, film);
  const wording = (p: StudioPrice): string =>
    p.kind === "fixed" ? money(p.qar)
      : p.kind === "estimate" ? t.estimate.replace("{price}", money(p.qar))
        : p.kind === "range" ? t.from.replace("{price}", money(p.min))
          : p.kind === "ask" || panelsFrom === null ? t.ask : t.from.replace("{price}", money(panelsFrom));
  /** What it costs without the launch offer, for a film that is on offer. */
  const regular = (p: StudioPrice) =>
    "regular" in p && p.regular ? offerText.regular(p.kind === "range" ? t.from.replace("{price}", money(p.regular)) : money(p.regular)) : null;
  const priceHint = regular(price) ?? (price.kind === "fixed"
    ? canPayOnline ? t.onlinePrice(money(ppfOnlinePriceQar(price.qar))) : t.fixedHint
    : price.kind === "estimate" ? t.estimateHint
      : price.kind === "range" ? t.rangeHint
        : price.kind === "empty" ? t.emptyHint : t.askHint);
  const priceOf = (cov: CoverageKey, f: FilmKey) => settle(ppfPrices, { ...quote, coverage: cov, film: f }).price;
  const cardPrice = (p: StudioPrice) => (p.kind === "empty" ? "" : p.kind === "estimate" ? money(p.qar) : wording(p));
  const filmInfo = filmOf(film)!;
  const years = t.years[filmInfo.warrantyYears];
  const note = t.noteCar(MODELS[model][locale]);
  const describe = `${t.coverage[booked].name}${comma}${filmName(film)[locale]}: ${t.finish[film]}. ${partList.map(partName).join(comma)}. ${note}`;
  const insets = wide ? { top: 40, bottom: 118 } : typing ? { top: 6, bottom: 18 } : building ? { top: 40, bottom: 62 } : { top: 14, bottom: 26 };
  const summary = `${t.coverage[booked].name}${comma}${filmInfo.brand} ${shortFilmName(filmInfo)}`;

  return (
    <div className={styles.studio} data-step={building ? "build" : "details"} data-typing={typing}>
      <span className="sr-only" aria-live="polite">{said}</span>

      {/* ── the car ─────────────────────────────────────────────── */}
      <section className={styles.bay} aria-label={t.title}>
        <Stage
          mode={mode} model={model} active={active} state={state} view={view} reveal={reveal} insets={insets}
          describe={describe}
          loadingLabel={t.loading3d}
          tip={(p) => {
            const d = coverage === "custom" ? partDelta(ppfPrices, quote, p) : null;
            return d ? `${partName(p)} ${picked.has(p) ? "−" : "+"}${money(d)}` : partName(p);
          }}
          onPick={onPick}
          onFail={() => setMode("still")}
        >
          {bubble && building && (
            <div className={styles.bubble} key={bubble.n} role="status">
              <span>{bubble.text}</span>
              {bubble.offer && <button type="button" onClick={choosePanels}>{t.choosePanels}</button>}
            </div>
          )}
        </Stage>

        <div className={styles.top}>
          {step === "details" && !result && (
            <button type="button" className={styles.round} aria-label={t.back} onClick={() => go("build")}>
              <ArrowRightIcon className="size-5 -scale-x-100 rtl:scale-x-100" />
            </button>
          )}
          <p className={styles.note}>
            <span>{marked ? t.noteMarked : t.noteFilm[film]}</span> <span>{note}</span>
          </p>
          <button type="button" className={styles.round} aria-label={t.close} onClick={onClose}><CloseIcon className="size-5" /></button>
        </div>

        <div className={styles.controls}>
          {mode === "3d" && <fieldset className={styles.paints}>
            <legend className="sr-only">{t.paint}</legend>
            {(Object.keys(PAINTS) as Paint[]).map((key) => (
              <label key={key} title={t.paints[key]}>
                <input type="radio" name={`${uid}-paint`} checked={paint === key} onChange={() => setPaint(key)} />
                <span style={{ background: PAINTS[key] }} />
                <span className="sr-only">{t.paints[key]}</span>
              </label>
            ))}
          </fieldset>}
          <div className={styles.moves}>
            {mode === "3d" ? (
              <>
                <button type="button" className={styles.look} disabled={parts.size === 0} onClick={() => { setLifted(false); setShowCover(!marked); }}>
                  {marked ? t.showFinish : t.showCover}
                </button>
                <button type="button" className={styles.lift} aria-pressed={lifted} disabled={parts.size === 0} onClick={() => setLifted(!lifted)}>
                  {lifted ? t.lay : t.lift}
                </button>
                <button
                  type="button" className={styles.turn} aria-label={t.turn}
                  onClick={() => setView((v) => ({ key: VIEW_ORDER[(VIEW_ORDER.indexOf(v.key) + 1) % 4], n: v.n + 1 }))}
                >
                  <TurnIcon />
                </button>
              </>
            ) : <button type="button" className={styles.look} onClick={() => setMode("3d")}>{t.start3d}</button>}
            <div className={styles.views} role="group" aria-label={t.turn}>
              {VIEW_ORDER.filter((k) => mode === "3d" || k === "front" || k === "rear").map((key) => (
                <button key={key} type="button" aria-pressed={view.key === key} onClick={() => setView((v) => ({ key, n: v.n + 1 }))}>{t.views[key]}</button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ── the choices ─────────────────────────────────────────── */}
      {/* After the car search the car comes back; the form keeps its room, so nothing moves between fields. */}
      <section className={styles.panel} onFocus={onFocus} onBlur={() => { if (building) setTypingOn(null); }}>
        <div className={styles.scroll} ref={scroller}>
          {result ? (
            <Result
              {...props} result={result} heading={heading} summary={summary} car={carName(car) || t.shapes[car?.shape ?? "large-suv"]}
              covered={booked === "front-end" ? t.coverage["front-end"].line : partList.map(partName).join(comma)}
              price={wording(saved)} offer={regular(saved) ? `${offerText.launch}. ${regular(saved)}` : undefined} priceQar={"qar" in saved ? saved.qar : undefined}
            />
          ) : step === "details" && car ? (
            <Details
              {...props} heading={heading} summary={summary} price={price} priceText={wording(price)} canPayOnline={canPayOnline}
              onEdit={() => go("build")} onSay={setSaid}
            />
          ) : (
            <>
              <h1 className="sr-only" ref={heading} tabIndex={-1}>{t.title}</h1>
              <section ref={carBlock} className={styles.block} data-car={!pickingCar}>
                {pickingCar ? (
                  <>
                    <h2 className="sr-only">{t.carTitle}</h2>
                    <PpfVehicleSearch
                      variant="sheet" locale={locale} query={query} onQueryChange={setQuery}
                      onSelect={(entry, typed) => chooseCar(carFrom(entry, typed ?? "", locale))}
                      onCustom={(raw) => chooseCar(readCar(raw, locale))}
                      onBrowse={() => carBlock.current?.querySelector<HTMLButtonElement>("[data-shape]")?.focus()}
                    />
                    <p className={styles.or}>{t.carOr}</p>
                    <div className={styles.shapes}>
                      {SHAPES.map((key) => (
                        <button key={key} type="button" data-shape={key} aria-pressed={car?.shape === key} onClick={() => chooseCar({ shape: key, make: "", model: "" })}>
                          {t.shapes[key]}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <button type="button" className={styles.car} onClick={() => setChangingCar(true)}>
                    <span>
                      <strong>{carName(car) ? <bdi>{carName(car)}</bdi> : t.shapes[car.shape!]}</strong>
                      {carName(car) && <small>{car.shape ? t.shapes[car.shape] : t.carUnlistedNote}</small>}
                    </span>
                    <em>{t.change}</em>
                  </button>
                )}
                {!pickingCar && choices.length > 0 && (
                  <fieldset className={styles.models}>
                    <legend>{t.showOn}</legend>
                    {choices.map((key) => (
                      <label key={key}>
                        <input type="radio" name={`${uid}-model`} checked={model === key} onChange={() => setSample(key)} />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={pictureUrl(key, "thumb")} alt="" width={320} height={160} />
                        <span>{MODELS[key][locale]}</span>
                      </label>
                    ))}
                  </fieldset>
                )}
              </section>

              <fieldset className={styles.block}>
                <legend>{t.coverageTitle}</legend>
                <div className={styles.cards}>
                  {COVERAGE_ORDER.map((key) => (
                    <label key={key} className={styles.card}>
                      <input
                        type="radio" name={`${uid}-coverage`} checked={coverage === key}
                        onChange={() => (key === "custom" ? choosePanels() : chooseCoverage(key))}
                      />
                      <span className={styles.name}>{t.coverage[key].name}</span>
                      <span className={styles.price}>
                        {key === "custom" && !(coverage === "custom" && pickedHere.length > 0) ? t.coverage.custom.line : cardPrice(priceOf(key, film))}
                      </span>
                    </label>
                  ))}
                </div>
                {coverage !== "custom" && <p className={styles.line}>{coverage === "front-end" ? t.notePartial : t.coverage[coverage].line}</p>}
                {coverage === "custom" && (
                  <div className={styles.parts}>
                    <div className={styles.partsHead}>
                      <p>{t.panelsTitle}</p>
                      <button type="button" onClick={() => { onQuote({ picked: new Set(pickedHere.length === panels.length ? [] : panels) }); setShowCover(true); }}>
                        {pickedHere.length === panels.length ? t.clear : t.selectAll}
                      </button>
                    </div>
                    <div className={styles.partList}>
                      {panels.map((key) => {
                        const on = picked.has(key);
                        const delta = partDelta(ppfPrices, quote, key);
                        return (
                          <button key={key} type="button" aria-pressed={on} onClick={() => toggle(key, false)}>
                            <i aria-hidden="true">{on && <CheckIcon className="size-3.5" />}</i>
                            <span>{partName(key)}</span>
                            {delta !== null && <small>{delta ? `${on ? "" : "+"}${money(delta)}` : t.included}</small>}
                          </button>
                        );
                      })}
                    </div>
                    {(becomes === "full-front" || becomes === "full-body") && <p className={styles.snap}>{t.becomes[becomes]}</p>}
                  </div>
                )}
              </fieldset>

              <fieldset className={styles.block}>
                <legend>{t.filmTitle}</legend>
                {BRANDS.map((brand) => (
                  <div key={brand} role="group" aria-labelledby={`${uid}-${brand}`} className={styles.brand}>
                    <p id={`${uid}-${brand}`}>
                      <bdi>{brand}</bdi>
                      {brand === "VORQN" && <em>{t.recommended}</em>}
                      {brand === "VORQN" && ppfPrices.launchOffer && <><LaunchTag locale={locale} /> <small>{offerText.until}</small></>}
                    </p>
                    <div className={styles.cards} data-films={brand}>
                      {FILMS.filter((f) => f.brand === brand).map((f) => {
                        const { key } = f;
                        const cost = priceOf(coverage, key);
                        return (
                          <label key={key} className={styles.card} data-film={key}>
                            <input type="radio" name={`${uid}-film`} checked={film === key} onChange={() => { onQuote({ film: key }); setShowCover(false); }} />
                            <span className={styles.name}><bdi>{shortFilmName(f)}</bdi></span>
                            <span className={styles.finish}>{t.finish[key]}</span>
                            <span className={styles.years}>{t.years[f.warrantyYears]}</span>
                            <span className={styles.price} data-launch={regular(cost) !== null}>{cardPrice(cost)}</span>
                            {regular(cost) && <span className={styles.regular}>{regular(cost)}</span>}
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
                <p className={styles.line}>
                  <strong className={styles.brief}>{t.finish[film]}{comma}{years}.</strong> {t.about[film]}{" "}
                  <a href={`/${locale}/b2c/products/${filmInfo.productSlug}`} target="_blank" rel="noopener">{t.filmDetails}</a>
                </p>
                {film === "prism" && mode === "3d" && (
                  <div className={styles.prism} role="group" aria-label={t.colours}>
                    <span>{t.colours}</span>
                    {PRISM_EXAMPLES.map((c, i) => (
                      <button key={c} type="button" aria-label={`${t.colours} ${i + 1}`} aria-pressed={prism === c} style={{ background: c }} onClick={() => { setPrism(c); setShowCover(false); }} />
                    ))}
                  </div>
                )}
              </fieldset>

              <dl className={styles.facts}>
                <div><dt>{t.factsTime}</dt><dd>{t.time[booked]}</dd></div>
                <div><dt>{t.factsFilm}</dt><dd>{years}</dd></div>
                <div><dt>{t.factsFitting}</dt><dd>{t.fittingMonths}</dd></div>
              </dl>
            </>
          )}
        </div>

        {building && (
          <div className={styles.bar}>
            <p aria-live="polite" aria-atomic="true">
              <strong>{wording(price)}{regular(price) && <> <LaunchTag locale={locale} /></>}</strong>
              <span>{priceHint}</span>
            </p>
            <WhatsApp href={quoteHref} placement="ppf_quote_build" label={t.whatsapp} onOpen={onWhatsApp} className={styles.chat} />
            <button type="button" className={styles.go} disabled={Boolean(car) && price.kind === "empty"} onClick={primary}>
              {!car ? t.chooseCar : price.kind === "ask" ? t.request : t.book}
            </button>
          </div>
        )}
      </section>
    </div>
  );
}

function TurnIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M20.5 9.5C19 7.4 15.8 6 12 6 7 6 3 8.5 3 11.6c0 2.6 2.8 4.7 6.6 5.4" />
      <path d="m7.6 13.9 2.6 3.3-3.6 2.3M21 5v4.8h-4.8" />
    </svg>
  );
}
