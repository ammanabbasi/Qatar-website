import { useEffect, useRef, useState, type ReactNode } from "react";
import type { CoverageKey, FilmKey, PartKey } from "@/data/ppfInstall";
import type { StudioEngine, StudioState, ViewKey } from "./engine";
import type { Model } from "./models";
import pictures from "./pictures.json";
import styles from "./PpfStudio.module.css";

/** Raise after rebuilding anything in public/ppf/3d: the files are cached for a year. */
const VERSION = 3;
const modelUrl = (model: Model) => `/ppf/3d/${model}.glb?v=${VERSION}`;
const roomUrl = `/ppf/3d/studio.webp?v=${VERSION}`;
export const pictureUrl = (model: Model, name: string) => `/ppf/3d/${model}/${name}.webp?v=${VERSION}`;

export type StageMode = "3d" | "still";

/** Reduced motion, data saver, very weak phones and no WebGL all get pictures. */
export function preferredMode(): StageMode {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean; effectiveType?: string } };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return "still";
  // "3g" stays 3D: Chrome reports it for fast connections too, because our server is far from Qatar. The pictures show until the car is in.
  if (nav.connection?.saveData || /2g/.test(nav.connection?.effectiveType ?? "")) return "still";
  if ((nav.deviceMemory ?? 8) <= 2 || (nav.hardwareConcurrency ?? 8) <= 2) return "still";
  const probe = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  probe?.getExtension("WEBGL_lose_context")?.loseContext();
  return probe ? "3d" : "still";
}

type Props = {
  /** Null until we know what this device can run. */
  mode: StageMode | null;
  /** The car on the stage. */
  model: Model;
  /** False while the quote window is closed: nothing is drawn. */
  active: boolean;
  state: StudioState;
  view: { key: ViewKey; n: number };
  reveal: { part: PartKey; n: number } | null;
  insets: { top: number; bottom: number };
  describe: string;
  loadingLabel: string;
  tip: (part: PartKey) => string;
  onPick: (part: PartKey) => void;
  onFail: () => void;
  children?: ReactNode;
};

export function Stage({ mode, model, active, state, view, reveal, insets, describe, loadingLabel, tip, onPick, onFail, children }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [engine, setEngine] = useState<StudioEngine | null>(null);
  const [loaded, setLoaded] = useState<Model | null>(null);
  const [hover, setHover] = useState<{ part: PartKey; x: number; y: number } | null>(null);
  const latest = useRef({ state, insets, onPick, onFail });
  useEffect(() => { latest.current = { state, insets, onPick, onFail }; });

  useEffect(() => {
    if (mode !== "3d") return;
    const node = canvas.current!;
    let gone = false;
    let mine: StudioEngine | null = null;
    const lost = (e: Event) => { e.preventDefault(); latest.current.onFail(); };
    node.addEventListener("webglcontextlost", lost);
    import("./engine").then(({ StudioEngine: Engine }) => {
      if (gone) return;
      mine = new Engine(node, {
        onPick: (p) => latest.current.onPick(p),
        onHover: (part, x, y) => {
          const box = node.getBoundingClientRect();
          setHover(part ? { part, x: x - box.left, y: y - box.top } : null);
        },
        onStruggle: () => latest.current.onFail(),
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches, roomUrl);
      setEngine(mine);
    }).catch((error) => {
      if (gone) return;
      console.warn("PPF studio: showing pictures instead of 3D", error);
      latest.current.onFail();
    });
    return () => {
      gone = true;
      node.removeEventListener("webglcontextlost", lost);
      mine?.dispose();
      setEngine(null);
      setLoaded(null);
      setHover(null);
    };
  }, [mode]);

  // One car at a time; changing the customer's car swaps the model in place.
  useEffect(() => {
    if (!engine) return;
    let gone = false;
    engine.load(modelUrl(model)).then((done) => {
      if (gone || !done) return;
      engine.setInsets(latest.current.insets.top, latest.current.insets.bottom);
      engine.set(latest.current.state, true);
      setLoaded(model);
    }).catch((error) => {
      if (gone) return;
      console.warn("PPF studio: showing pictures instead of 3D", error);
      latest.current.onFail();
    });
    return () => { gone = true; };
  }, [engine, model]);

  const ready = loaded === model;
  const look = [state.paint, state.coverage, state.film, state.prism, state.lifted, state.marked, ...state.parts].join();
  useEffect(() => { if (loaded) engine?.set(latest.current.state); }, [engine, loaded, look]);
  useEffect(() => engine?.setInsets(insets.top, insets.bottom), [engine, insets.top, insets.bottom]);
  useEffect(() => engine?.setVisible(active), [engine, active]);
  useEffect(() => { if (view.n) engine?.view(view.key); }, [engine, view]);
  useEffect(() => { if (reveal) engine?.reveal(reveal.part); }, [engine, reveal]);

  return (
    <div className={styles.stage}>
      {!ready && (
        <div className={styles.picture} style={{ top: insets.top, bottom: insets.bottom }}>
          <Pictures model={model} state={state} view={view.key} />
        </div>
      )}
      {mode === "3d" && <canvas ref={canvas} className={styles.canvas} data-ready={ready} aria-hidden="true" />}
      <p className="sr-only">{describe}</p>
      {mode === "3d" && !ready && <p className={styles.loading} role="status">{loadingLabel}</p>}
      {ready && hover && <span className={styles.tip} style={{ left: hover.x, top: hover.y }} aria-hidden="true">{tip(hover.part)}</span>}
      {children}
    </div>
  );
}

const finishOf = (film: FilmKey, marked: boolean) => (marked ? "marked" : film === "matte" ? "satin" : film === "prism" ? "colour" : "gloss");
const layersOf = (coverage: CoverageKey, parts: ReadonlySet<PartKey>): string[] => [...parts, ...(coverage === "front-end" ? ["partial"] : [])];

/** The same car as pictures: one base image and one overlay per covered panel (scripts/ppf-3d/stills.mjs). */
function Pictures({ model, state, view }: { model: Model; state: StudioState; view: ViewKey }) {
  const side = view === "rear" ? "rear" : "front";
  const names = layersOf(state.coverage, state.parts)
    .filter((part) => (pictures[model][side] as string[]).includes(part))
    .map((part) => `${side}-${finishOf(state.film, state.marked)}-${part}`);
  return [side, ...names].map((name) => (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={`${model}-${name}`} src={pictureUrl(model, name)} alt="" width={1000} height={600} />
  ));
}
