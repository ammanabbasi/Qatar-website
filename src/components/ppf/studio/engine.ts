/**
 * The 3D stage of the PPF studio. Plain three.js, no React: it is loaded only
 * after the customer opens the studio, and only on devices that can run it.
 *
 * Film is drawn from the model's own panel borders (`_SURFACE.x` is the
 * distance to the nearest panel gap), so the film edge on screen sits a few
 * millimetres inside each panel, where a real film edge sits.
 */
import {
  AdditiveBlending, AmbientLight, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CanvasTexture, Color,
  DoubleSide, Group, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, PerspectiveCamera,
  PlaneGeometry, PMREMGenerator, Raycaster, RingGeometry, Scene, SRGBColorSpace, Vector2, Vector3, WebGLRenderer,
  type IUniform, type Material, type Object3D, type WebGLProgramParametersWithUniforms,
} from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import type { CoverageKey, FilmKey, PartKey } from "@/data/ppfInstall";

export type ViewKey = "front" | "side" | "rear" | "top";
export type StudioState = {
  paint: string;
  parts: ReadonlySet<PartKey>;
  coverage: CoverageKey;
  film: FilmKey;
  prism: string;
  /** Film held off the car, so its shape can be seen. */
  lifted: boolean;
};
export type StudioEvents = {
  onPick?: (part: PartKey) => void;
  onHover?: (part: PartKey | null, x: number, y: number) => void;
  /** Still under 30 frames a second at the lowest resolution. */
  onStruggle?: () => void;
};

/** Each model file carries its own measurements (scripts/ppf-3d/<car>.mjs). */
type Car = {
  axles: [number, number];
  track: [number, number];
  wheelZ: number;
  partialCut: number;
  plates: [number, number];
  /** Rear x, front x, half width, height at the front, height at the rear. */
  outline: [number, number, number, number, number];
  lookAt: number;
};
const REACH = 0.06;
const PARTS_3D: PartKey[] = [
  "front-bumper", "bonnet", "front-fenders", "headlights", "mirrors", "front-doors", "rear-doors",
  "rockers", "roof", "rear-quarters", "boot", "rear-bumper",
];
/** Which way each sheet of film comes off the car (x forward, y out, z up). */
const LIFT: Record<PartKey, [number, number, number]> = {
  "front-bumper": [0.3, 0.02, 0.02],
  bonnet: [0.1, 0, 0.3],
  "front-fenders": [0.08, 0.27, 0.1],
  headlights: [0.24, 0.08, 0.1],
  mirrors: [0.06, 0.2, 0.12],
  "front-doors": [0.03, 0.29, 0.02],
  "rear-doors": [-0.03, 0.29, 0.02],
  rockers: [0, 0.27, -0.08],
  roof: [0, 0, 0.3],
  "rear-quarters": [-0.1, 0.27, 0.06],
  boot: [-0.3, 0, 0.05],
  "rear-bumper": [-0.28, 0.02, -0.03],
};
/** Direction the film is laid along, front to back unless a panel runs across. */
const LAY: Record<PartKey, [number, number, number]> = {
  "front-bumper": [0, 1, 0], bonnet: [-1, 0, 0], "front-fenders": [-1, 0, 0], headlights: [0, 1, 0], mirrors: [0, 1, 0],
  "front-doors": [-1, 0, 0], "rear-doors": [-1, 0, 0], rockers: [-1, 0, 0], roof: [-1, 0, 0], "rear-quarters": [-1, 0, 0],
  boot: [0, 0, -1], "rear-bumper": [0, 1, 0],
};
/** Partial Front film stops part-way up these; how far is in the model file. */
const PARTIAL: ReadonlySet<PartKey> = new Set(["bonnet", "front-fenders"]);

const VIEWS: Record<ViewKey, { yaw: number; pitch: number; dist: number }> = {
  front: { yaw: 0.66, pitch: 0.17, dist: 0.98 },
  side: { yaw: Math.PI / 2, pitch: 0.08, dist: 1.06 },
  rear: { yaw: Math.PI - 0.7, pitch: 0.2, dist: 0.98 },
  top: { yaw: 0.62, pitch: 0.82, dist: 1.12 },
};

type PanelUniforms = {
  uProgress: IUniform<number>;
  uLay: IUniform<Vector3>;
  uRange: IUniform<Vector2>;
  uCut: IUniform<number>;
  uHover: IUniform<number>;
};
type Panel = {
  part: PartKey;
  u: PanelUniforms;
  meshes: Mesh[];
  sheets: Mesh[];
  /** 0 = no film, 1 = on the car. */
  on: number;
  target: number;
  delay: number;
  partial: boolean;
};

const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const approach = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt);

/** The room the paint reflects: overhead light tubes, like a film inspection bay. */
function buildRoom(): Scene {
  const room = new Scene();
  const wall = new Mesh(new BoxGeometry(24, 24, 9), new MeshBasicMaterial({ color: new Color(0.085, 0.09, 0.098), side: BackSide }));
  wall.position.z = 4.4;
  room.add(wall);
  // A lit floor around the car: vertical panels mirror it, which is what gives the sides their shape.
  const disc = new RingGeometry(0.01, 12, 64, 24);
  const at = disc.attributes.position;
  const tone = new Float32Array(at.count * 3);
  for (let i = 0; i < at.count; i++) {
    const d = Math.hypot(at.getX(i) / 1.5, at.getY(i));
    const pool = Math.max(0, Math.min(1, (d - 1.3) / 2.2)) * Math.max(0, 1 - Math.max(0, d - 4.2) / 3.4);
    tone.set([0.035 + pool * 0.4, 0.036 + pool * 0.41, 0.038 + pool * 0.425], i * 3);
  }
  disc.setAttribute("color", new BufferAttribute(tone, 3));
  room.add(new Mesh(disc, new MeshBasicMaterial({ vertexColors: true })));
  const light = (w: number, h: number, power: number, x: number, y: number, z: number, look: [number, number, number], tint = [1, 1, 1]) => {
    const g = new PlaneGeometry(w, h, 16, 8);
    const c = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < c.length / 3; i++) {
      // Bright in the middle, fading at the edges, like a diffuser cloth.
      const fx = 1 - Math.pow(Math.abs(g.attributes.position.getX(i)) / (w / 2), 4);
      const fy = 1 - Math.pow(Math.abs(g.attributes.position.getY(i)) / (h / 2), 3);
      c.set(tint.map((v) => v * power * fx * fy), i * 3);
    }
    g.setAttribute("color", new BufferAttribute(c, 3));
    const m = new Mesh(g, new MeshBasicMaterial({ vertexColors: true, side: DoubleSide, transparent: true, blending: AdditiveBlending, depthWrite: false }));
    m.position.set(x, y, z);
    m.up.set(0, 0, 1);
    m.lookAt(...look);
    room.add(m);
  };
  // Big soft ceiling panel, then the tubes that draw lines along the body.
  light(8.5, 3.2, 3.9, 0.2, 0, 6.6, [0.2, 0.001, 0]);
  for (const s of [-1, 1]) {
    light(10, 0.6, 15, 0, s * 4.4, 5.6, [0, 0, 1]);
    light(10, 0.24, 11, 0, s * 6.2, 4.4, [0, 0, 1]);
    light(12, 1.5, 3, 0, s * 9, 2.3, [0, 0, 1]);
  }
  light(7, 0.6, 9, 7.6, 0, 4.9, [0, 0, 1]);
  light(6, 2.2, 1.5, 10, 0, 1.9, [0, 0, 1]);
  light(5, 1.4, 2.6, -8.5, 0, 3.6, [0, 0, 1]);
  return room;
}

function shadowTexture(car: Car): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  const px = 512 / 7;
  const py = 256 / 3.5;
  const blob = (x: number, y: number, w: number, h: number, blur: number, a: number) => {
    g.save();
    // Only the blurred shadow of an off-canvas shape: Safari has no canvas filters.
    const away = 4096;
    g.shadowColor = `rgba(0,0,0,${a})`;
    g.shadowBlur = blur * 2;
    g.shadowOffsetX = away;
    g.fillRect(256 + (x - w / 2) * px - away, 128 + (y - h / 2) * py, w * px, h * py);
    g.restore();
  };
  const [rear, front, side] = car.outline;
  const mid = (rear + front) / 2 - 0.03;
  blob(mid, 0, front - rear + 0.55, side * 2 + 0.34, 26, 0.55);
  blob(mid, 0, front - rear - 0.05, side * 2 - 0.21, 11, 0.7);
  car.axles.forEach((x, i) => { for (const s of [-1, 1]) blob(x, s * car.track[i], 0.5, 0.3, 4, 0.9); });
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

const VERT_HEAD = /* glsl */ `
attribute vec2 _surface;
varying vec2 vSurface;
varying vec3 vObj;
uniform vec3 uShift;
`;
const FRAG_HEAD = /* glsl */ `
varying vec2 vSurface;
varying vec3 vObj;
uniform float uProgress;
uniform vec3 uLay;
uniform vec2 uRange;
uniform float uCut;
uniform float uHover;
uniform float uSatin;
uniform vec3 uTint;
uniform float uTintMix;
uniform vec3 uEdge;
uniform float uEdgeOn;
float bodyEdge;
float filmIn;
float filmLine;
float layLine;
float gapOpen;
void readSurface() {
  bodyEdge = vSurface.x * ${REACH.toFixed(3)};
  float px = max(length(vec2(dFdx(vObj.x), dFdy(vObj.x))), max(length(vec2(dFdx(vObj.y), dFdy(vObj.y))), length(vec2(dFdx(vObj.z), dFdy(vObj.z)))));
  px = max(px, 1e-5);
  float ge = clamp(length(vec2(dFdx(bodyEdge), dFdy(bodyEdge))), 1e-5, px);
  float gw = max(0.0027, ge * 0.55);
  gapOpen = mix(1.0, smoothstep(gw - ge * 0.6 - 0.0006, gw + ge * 0.6 + 0.0006, bodyEdge), clamp(0.0062 / ge, 0.4, 1.0));
  float inset = min(bodyEdge - 0.007, vObj.x - uCut);
  float pe = clamp(length(vec2(dFdx(inset), dFdy(inset))), 1e-5, px);
  float s = (dot(vObj, uLay) - uRange.x) / (uRange.y - uRange.x);
  float front = uProgress * 1.06 - 0.03 - s;
  float laid = clamp(front * (uRange.y - uRange.x) / px + 0.5, 0.0, 1.0);
  filmIn = clamp(inset / pe + 0.5, 0.0, 1.0) * laid * step(0.001, uProgress);
  float w = max(0.0028, pe * 0.85);
  filmLine = (1.0 - smoothstep(w * 0.6, w * 1.4, abs(inset - w * 0.5))) * filmIn * clamp(0.02 / pe, 0.0, 1.0);
  layLine = (1.0 - smoothstep(0.0, 0.05, front * (uRange.y - uRange.x))) * filmIn * step(uProgress, 0.999);
}
`;

export class StudioEngine {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(30, 1, 0.5, 60);
  private car = new Group();
  private size: Car | null = null;
  private panels = new Map<PartKey, Panel>();
  private pickable: Mesh[] = [];
  private shared = {
    uSatin: { value: 0 },
    uTint: { value: new Color("#fff") },
    uTintMix: { value: 0 },
    uEdge: { value: new Color("#f5a623") },
    uEdgeOn: { value: 1 },
  };
  private paint = new Color("#ffffff");
  private paintTarget = new Color("#ffffff");
  private paintMaterials: MeshPhysicalMaterial[] = [];
  private sheetMaterials: MeshPhysicalMaterial[] = [];
  private state: StudioState | null = null;
  private lift = 0;
  private yaw = VIEWS.front.yaw;
  private pitch = VIEWS.front.pitch;
  private zoom = VIEWS.front.dist;
  private goal = { yaw: VIEWS.front.yaw, pitch: VIEWS.front.pitch, zoom: VIEWS.front.dist };
  private frame = 0;
  private last = 0;
  private alive = true;
  private loads = 0;
  private visible = true;
  private ray = new Raycaster();
  private hovered: PartKey | null = null;
  private observer: ResizeObserver;
  private cleanup: Array<() => void> = [];
  private targetSatin = 0;
  private targetTint = 0;
  private insets = { top: 0, bottom: 0 };
  private slow = 0;
  private ratio = Math.min(window.devicePixelRatio || 1, 2);

  constructor(
    private canvas: HTMLCanvasElement,
    private events: StudioEvents,
    private reducedMotion: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(this.ratio);
    this.renderer.toneMapping = NeutralToneMapping;
    this.renderer.toneMappingExposure = 1;
    this.camera.up.set(0, 0, 1);
    const pmrem = new PMREMGenerator(this.renderer);
    const room = buildRoom();
    this.scene.environment = pmrem.fromScene(room, 0, 0.1, 60, { size: 512, position: new Vector3(0, 0, 0.9) }).texture;
    pmrem.dispose();
    room.traverse((o) => {
      if (o instanceof Mesh) { o.geometry.dispose(); (o.material as Material).dispose(); }
    });
    this.scene.add(this.car, new AmbientLight(0xffffff, 0.05));
    this.bindInput();
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(canvas.parentElement ?? canvas);
    this.resize();
  }

  // ── loading ───────────────────────────────────────────────────────────
  /** Loads a car, or swaps the one on stage. False when a later load overtook this one. */
  async load(source: string | ArrayBuffer): Promise<boolean> {
    const run = ++this.loads;
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const gltf = typeof source === "string" ? await loader.loadAsync(source) : await loader.parseAsync(source, "");
    if (!this.alive || run !== this.loads) return false;
    this.clear();
    const car = (this.size = gltf.scene.userData.car as Car);
    const ground = new Mesh(
      new PlaneGeometry(7, 3.5),
      new MeshBasicMaterial({ map: shadowTexture(car), transparent: true, depthWrite: false, toneMapped: false }),
    );
    ground.position.z = 0.001;
    ground.renderOrder = -1;
    this.car.add(ground);
    const wheel: Mesh[] = [];
    gltf.scene.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      if (o.userData.group === "wheel") wheel.push(o);
      else this.addPart(o);
    });
    for (const m of wheel) {
      const material = this.solid((m.material as Material).name);
      for (const axle of [0, 1]) for (const side of [1, -1]) {
        const w = new Mesh(m.geometry, material);
        const s = m.scale.x;
        // Modelled with the axle on y and the face towards +y.
        w.position.set(car.axles[axle], side * car.track[axle], car.wheelZ);
        w.scale.set(s, s * side, s);
        if (m.name === "caliper") w.rotation.y = axle === 0 ? Math.PI * 0.82 : Math.PI * 1.45;
        this.car.add(w);
      }
    }
    this.renderer.compile(this.scene, this.camera);
    this.resize();
    this.invalidate();
    return true;
  }

  private clear() {
    this.scrap(this.car);
    this.car.clear();
    this.panels.clear();
    this.pickable = [];
    this.paintMaterials = [];
    this.sheetMaterials = [];
    this.solids.clear();
    this.hovered = null;
    this.state = null;
  }
  private scrap(root: Object3D) {
    root.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as Material[]) {
        if (m instanceof MeshBasicMaterial) m.map?.dispose();
        m.dispose();
      }
    });
  }

  private addPart(src: Mesh) {
    const name = src.name;
    const kind = (src.material as Material).name;
    const part = (PARTS_3D as string[]).includes(name) ? (name as PartKey) : null;
    let material: Material;
    let panel: Panel | undefined;
    if (part) {
      panel = this.makePanel(part, src.geometry);
      material = kind === "lens" ? this.lensMaterial(panel) : this.paintMaterial(panel);
    } else material = this.solid(kind);
    for (const side of [1, -1]) {
      const m = new Mesh(src.geometry, material);
      m.scale.copy(src.scale);
      m.scale.y *= side;
      m.name = name;
      if (kind === "lens") m.renderOrder = 2;
      if (kind === "glass") m.renderOrder = 1;
      this.car.add(m);
      m.userData.part = part;
      if (kind !== "interior") this.pickable.push(m);
      if (panel) {
        panel.meshes.push(m);
        const sheet = new Mesh(src.geometry, this.sheetMaterial(panel));
        sheet.scale.copy(m.scale);
        sheet.visible = false;
        sheet.renderOrder = 3;
        sheet.userData.side = side;
        panel.sheets.push(sheet);
        this.car.add(sheet);
      }
    }
  }

  private makePanel(part: PartKey, geometry: BufferGeometry): Panel {
    const lay = new Vector3(...LAY[part]);
    const p = geometry.attributes.position as BufferAttribute;
    let lo = Infinity, hi = -Infinity;
    for (let i = 0; i < p.count; i++) {
      const d = (p.getX(i) * lay.x + p.getY(i) * lay.y + p.getZ(i) * lay.z) * 3;
      lo = Math.min(lo, d);
      hi = Math.max(hi, d);
    }
    const panel: Panel = {
      part, meshes: [], sheets: [], on: 0, target: 0, delay: 0, partial: false,
      u: {
        uProgress: { value: 0 }, uLay: { value: lay }, uRange: { value: new Vector2(lo, hi) },
        uCut: { value: -99 }, uHover: { value: 0 },
      },
    };
    this.panels.set(part, panel);
    return panel;
  }

  // ── materials ─────────────────────────────────────────────────────────
  private patch(material: MeshPhysicalMaterial, panel: Panel | null, body: { vertex?: string; color: string; surface: string; end?: string; key: string }) {
    const uniforms = { ...(panel?.u ?? { uProgress: { value: 0 }, uLay: { value: new Vector3(1, 0, 0) }, uRange: { value: new Vector2(0, 1) }, uCut: { value: -99 }, uHover: { value: 0 } }), ...this.shared };
    material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms, { uShift: { value: new Vector3() } });
      shader.vertexShader = VERT_HEAD + shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSurface = _surface;
        vObj = position * 3.0;
        ${body.vertex ?? ""}`,
      );
      shader.fragmentShader = FRAG_HEAD + shader.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>\nreadSurface();\n${body.color}`)
        .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${body.surface}`)
        .replace("#include <opaque_fragment>", `${body.end ?? ""}\n#include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `ppf-${body.key}`;
    return material;
  }

  private paintMaterial(panel: Panel) {
    const m = new MeshPhysicalMaterial({ color: this.paint, metalness: 0, roughness: 0.42, clearcoat: 1, clearcoatRoughness: 0.035, envMapIntensity: 1 });
    this.paintMaterials.push(m);
    return this.patch(m, panel, {
      key: "paint",
      color: /* glsl */ `
        float gap = gapOpen;
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, filmIn * uTintMix);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.02, diffuseColor.rgb, gap);
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, uHover * 0.16 * gap);
      `,
      surface: /* glsl */ `
        float satin = filmIn * uSatin;
        material.roughness = mix(material.roughness, 0.5, satin);
        material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.46, satin);
        material.clearcoat = mix(material.clearcoat, 0.55, satin) * gap;
      `,
      end: /* glsl */ `
        outgoingLight *= mix(0.32, 1.0, vSurface.y) ;
        outgoingLight = mix(outgoingLight, uEdge * 1.15, filmLine * uEdgeOn * 0.8);
        outgoingLight += uEdge * layLine * 0.9;
      `,
    });
  }

  private lensMaterial(panel: Panel) {
    const m = new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.03, transparent: true, opacity: 0.1, envMapIntensity: 1.2, depthWrite: false });
    return this.patch(m, panel, {
      key: "lens",
      color: "",
      surface: "",
      end: /* glsl */ `
        diffuseColor.a = clamp(0.06 + dot(outgoingLight, vec3(0.33)) * 0.55, 0.0, 0.85);
        outgoingLight = mix(outgoingLight, uEdge * 1.15, filmLine * uEdgeOn);
        diffuseColor.a = max(diffuseColor.a, max(filmLine * uEdgeOn, uHover * 0.25));
        outgoingLight += uEdge * uHover * 0.15;
      `,
    });
  }

  /** The film itself, seen as a separate sheet while it is held off the car. */
  private sheetMaterial(panel: Panel) {
    const m = new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide, envMapIntensity: 1 });
    this.sheetMaterials.push(m);
    return this.patch(m, panel, {
      key: "sheet",
      color: /* glsl */ `
        if (min(bodyEdge - 0.007, vObj.x - uCut) < 0.0) discard;
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, uTintMix);
      `,
      surface: /* glsl */ `
        material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.46, uSatin);
        material.roughness = mix(material.roughness, 0.5, uSatin);
      `,
      end: /* glsl */ `
        float ri = min(bodyEdge - 0.007, vObj.x - uCut);
        float re = clamp(length(vec2(dFdx(ri), dFdy(ri))), 1e-5, 0.03);
        float rim = 1.0 - smoothstep(max(0.0045, re * 0.8), max(0.0085, re * 1.7), ri);
        float shine = clamp(dot(outgoingLight, vec3(0.333)) - 0.12, 0.0, 1.0);
        diffuseColor.a = clamp(mix(0.1 + shine * 0.55, 0.62, max(uTintMix, uSatin * 0.55)), 0.0, 0.9) * opacity * 6.25;
        outgoingLight = mix(outgoingLight, uEdge * 1.15, rim);
        diffuseColor.a = max(diffuseColor.a, rim * opacity * 6.0);
      `,
    });
  }

  private solids = new Map<string, Material>();
  private solid(kind: string): Material {
    const known = this.solids.get(kind);
    if (known) return known;
    const p = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => new MeshPhysicalMaterial(o);
    const s = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => new MeshStandardMaterial(o);
    const shade = (m: MeshPhysicalMaterial, key: string, extra = "", end = "") =>
      this.patch(m, null, { key, color: extra, surface: "", end: `outgoingLight *= mix(0.12, 1.0, vSurface.y);${end}` });
    let m: Material;
    switch (kind) {
      case "glass":
        m = this.patch(p({ color: "#0b0e11", roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.01, transparent: true, opacity: 0.86, envMapIntensity: 0.9 }), null, {
          key: "glass", color: "", surface: "",
          end: "diffuseColor.a = max(diffuseColor.a, max(1.0 - smoothstep(0.018, 0.026, bodyEdge), dot(outgoingLight, vec3(0.6))));",
        });
        break;
      case "lamp-rear": m = shade(p({ color: "#6d0508", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#ff1a12", emissiveIntensity: 0.05 }), "tail", "", /* glsl */ `
        float guide = smoothstep(0.014, 0.017, bodyEdge) * (1.0 - smoothstep(0.022, 0.025, bodyEdge));
        float bars = smoothstep(0.030, 0.034, bodyEdge) * smoothstep(0.25, 0.4, abs(fract(vObj.z * 36.0) - 0.5) * 2.0);
        outgoingLight = outgoingLight * 0.75 + vec3(1.0, 0.07, 0.05) * (guide * 1.1 + bars * 0.16);
        outgoingLight *= smoothstep(0.0018, 0.0036, bodyEdge);`); break;
      case "trim": m = shade(p({ color: "#0c0d0f", roughness: 0.55 }), "shade"); break;
      case "well": m = shade(p({ color: "#040405", roughness: 0.95, envMapIntensity: 0.3 }), "shade"); break;
      case "metal": m = shade(p({ color: "#8d9297", metalness: 1, roughness: 0.38 }), "shade"); break;
      case "satin": m = s({ color: "#1b1d20", metalness: 0.7, roughness: 0.34 }); break;
      case "silver": m = shade(p({ color: "#aeb3b8", metalness: 0.92, roughness: 0.24 }), "shade"); break;
      case "handle": m = s({ color: "#141518", metalness: 0.3, roughness: 0.3 }); break;
      case "chrome": m = s({ color: "#c8ccd0", metalness: 1, roughness: 0.06 }); break;
      case "led": m = new MeshBasicMaterial({ color: new Color(1.0, 0.985, 0.95) }); break;
      case "optic": m = s({ color: "#dfe6ee", metalness: 0.4, roughness: 0.08, emissive: "#f4f8ff", emissiveIntensity: 0.55 }); break;
      case "plate-blank": m = this.patch(p({ color: "#e4e6e8", roughness: 0.45 }), null, {
        key: `plate-${this.size?.plates.join()}`, surface: "", vertex: "vObj = (modelMatrix * vec4(position, 1.0)).xyz;", color: /* glsl */ `
          // A blank Qatar plate: white with a maroon band on the reader's left.
          float side = vObj.x > 0.0 ? -vObj.y : vObj.y;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.19, 0.012, 0.035), step(0.15, side));
          float frame = max(abs(vObj.y) - 0.253, abs(vObj.z - (vObj.x > 0.0 ? ${(this.size?.plates[0] ?? 0.7).toFixed(4)} : ${(this.size?.plates[1] ?? 0.9).toFixed(4)})) - 0.0495);
          diffuseColor.rgb *= mix(1.0, 0.06, step(0.0, frame));`,
      }); break;
      case "interior": m = s({ color: "#2a2724", roughness: 0.9, envMapIntensity: 0.6 }); break;
      case "tyre": m = s({ color: "#0f1011", roughness: 0.88, envMapIntensity: 0.55 }); break;
      case "rim": m = s({ color: "#9a9fa5", metalness: 1, roughness: 0.27, envMapIntensity: 1.05 }); break;
      case "disc": m = s({ color: "#6d7075", metalness: 1, roughness: 0.42 }); break;
      case "caliper": m = s({ color: "#2b2d30", metalness: 0.4, roughness: 0.4 }); break;
      default: m = s({ color: "#101113", roughness: 0.7 });
    }
    this.solids.set(kind, m);
    return m;
  }

  // ── state ─────────────────────────────────────────────────────────────
  set(next: StudioState, instant = false) {
    const first = this.state === null;
    const prev = this.state;
    this.state = next;
    this.paintTarget.set(next.paint);
    const satin = next.film === "matte" ? 1 : 0;
    const tint = next.film === "prism" ? 1 : 0;
    if (tint) this.shared.uTint.value.set(next.prism);
    this.targetSatin = satin;
    this.targetTint = tint;
    let order = 0;
    for (const part of PARTS_3D) {
      const panel = this.panels.get(part);
      if (!panel) continue;
      const partial = next.coverage === "front-end" && PARTIAL.has(part);
      const want = next.parts.has(part) || partial;
      const cut = partial ? (this.size?.partialCut ?? 1.8) : -99;
      if (want && panel.u.uCut.value !== cut && panel.on > 0) panel.on = partial ? 1 : 0.35;
      if (want) panel.u.uCut.value = cut;
      panel.partial = partial;
      const target = want ? 1 : 0;
      if (target !== panel.target) {
        panel.target = target;
        panel.delay = target && prev && !next.lifted ? order++ * 0.07 : 0;
      }
    }
    if (first || instant || this.reducedMotion) this.settle();
    this.invalidate();
  }

  private settle() {
    for (const p of this.panels.values()) { p.on = p.target; p.delay = 0; }
    this.shared.uSatin.value = this.targetSatin;
    this.shared.uTintMix.value = this.targetTint;
    this.paint.copy(this.paintTarget);
    this.lift = this.state?.lifted ? 1 : 0;
    this.yaw = this.goal.yaw;
    this.pitch = this.goal.pitch;
    this.zoom = this.goal.zoom;
  }

  /** Space the controls take over the stage, so the car sits in what is left. */
  setInsets(top: number, bottom: number) {
    this.insets = { top, bottom };
    this.resize();
  }
  /** Turn just far enough to see a panel that is out of sight. */
  reveal(part: PartKey) {
    const back = part === "boot" || part === "rear-bumper";
    const front = part === "front-bumper" || part === "bonnet" || part === "headlights";
    const facing = Math.cos(this.goal.yaw);
    if ((back && facing > -0.35) || (part === "rear-quarters" && facing > 0.55)) this.view("rear");
    else if (front && facing < 0.35) this.view("front");
  }
  view(key: ViewKey) {
    const v = VIEWS[key];
    // Take the short way round.
    const turns = Math.round((this.goal.yaw - v.yaw) / (2 * Math.PI));
    this.goal = { yaw: v.yaw + turns * 2 * Math.PI, pitch: v.pitch, zoom: v.dist };
    if (this.reducedMotion) this.settle();
    this.invalidate();
  }
  rotate(dyaw: number, dpitch = 0) {
    this.goal.yaw += dyaw;
    this.goal.pitch = Math.min(1.25, Math.max(0.02, this.goal.pitch + dpitch));
    if (this.reducedMotion) this.settle();
    this.invalidate();
  }
  zoomBy(k: number) {
    this.goal.zoom = Math.min(1.25, Math.max(0.42, this.goal.zoom * k));
    if (this.reducedMotion) this.settle();
    this.invalidate();
  }

  // ── input ─────────────────────────────────────────────────────────────
  private bindInput() {
    const el = this.canvas;
    const pointers = new Map<number, { x: number; y: number }>();
    let moved = 0;
    let pinch = 0;
    const on = <K extends keyof HTMLElementEventMap>(k: K, f: (e: HTMLElementEventMap[K]) => void, o?: AddEventListenerOptions) => {
      el.addEventListener(k, f, o);
      this.cleanup.push(() => el.removeEventListener(k, f, o));
    };
    on("pointerdown", (e) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size === 1) moved = 0;
      el.setPointerCapture(e.pointerId);
    });
    on("pointermove", (e) => {
      const p = pointers.get(e.pointerId);
      if (!p) {
        if (e.pointerType === "mouse") this.hover(e.clientX, e.clientY);
        return;
      }
      const dx = e.clientX - p.x;
      const dy = e.clientY - p.y;
      p.x = e.clientX;
      p.y = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      if (pointers.size === 1) {
        if (moved > 6) {
          this.hover(null);
          this.rotate(-dx * 0.0075, dy * 0.005);
          this.yaw = approach(this.yaw, this.goal.yaw, 40, 0.016);
        }
      } else if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinch) this.zoomBy(pinch / d);
        pinch = d;
      }
    });
    const end = (e: PointerEvent) => {
      const had = pointers.delete(e.pointerId);
      pinch = 0;
      if (had && e.type === "pointerup" && moved <= 6 && pointers.size === 0) {
        const part = this.pick(e.clientX, e.clientY, e.pointerType === "mouse" ? 4 : 13);
        if (part) this.events.onPick?.(part);
      }
    };
    on("pointerup", end);
    on("pointercancel", end);
    on("pointerleave", () => this.hover(null));
    on("wheel", (e) => {
      e.preventDefault();
      this.zoomBy(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022));
    }, { passive: false });
    const vis = () => { if (!document.hidden) this.invalidate(); };
    document.addEventListener("visibilitychange", vis);
    this.cleanup.push(() => document.removeEventListener("visibilitychange", vis));
  }

  private hit(x: number, y: number): PartKey | null {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1), this.camera);
    const first = this.ray.intersectObjects(this.pickable, false)[0];
    return (first?.object.userData.part as PartKey | null) ?? null;
  }
  /** A finger is wider than a mirror: look around the tap, small parts first. */
  private pick(x: number, y: number, slack: number): PartKey | null {
    const centre = this.hit(x, y);
    // On a panel, only a small part right beside the finger may take the tap.
    const reach = centre ? slack * 0.45 : slack;
    const near = new Set<PartKey>();
    for (let i = 0; i < 8; i++) {
      const p = this.hit(x + Math.cos((i * Math.PI) / 4) * reach, y + Math.sin((i * Math.PI) / 4) * reach);
      if (p) near.add(p);
    }
    for (const small of ["mirrors", "headlights"] as const) if (centre === small || near.has(small)) return small;
    if (centre) return centre;
    if (near.has("rockers")) return "rockers";
    return [...near][0] ?? null;
  }
  private hover(x: number | null, y = 0) {
    const part = x === null ? null : this.pick(x, y, 3);
    if (part !== this.hovered) {
      this.hovered = part;
      this.canvas.style.cursor = part ? "pointer" : "grab";
      this.invalidate();
    }
    this.events.onHover?.(part, x ?? 0, y);
  }

  // ── drawing (only while something moves) ──────────────────────────────
  private resize() {
    const box = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, box.clientWidth);
    const h = Math.max(1, box.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.draw();
  }
  invalidate() {
    if (!this.frame && this.alive && this.visible) {
      this.last = performance.now();
      this.frame = requestAnimationFrame(this.tick);
    }
  }
  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.invalidate();
  }

  private tick = (now: number) => {
    this.frame = 0;
    if (!this.alive || !this.visible || document.hidden) return;
    const gap = now - this.last;
    const dt = Math.min(0.05, gap / 1000);
    this.last = now;
    // A phone that can't keep up gets fewer pixels, not a slower car.
    this.slow = gap > 34 && gap < 400 ? this.slow + 1 : Math.max(0, this.slow - 1);
    if (this.slow > 14 && this.ratio > 1) {
      this.slow = 0;
      this.ratio = Math.max(1, this.ratio - 0.5);
      this.renderer.setPixelRatio(this.ratio);
      this.resize();
    } else if (this.slow > 60) {
      this.slow = 0;
      this.events.onStruggle?.();
    }
    let busy = false;
    const step = (v: number, to: number, rate: number, eps = 0.0008) => {
      const n = approach(v, to, rate, dt);
      if (Math.abs(n - to) < eps) return to;
      busy = true;
      return n;
    };
    this.yaw = step(this.yaw, this.goal.yaw, 9);
    this.pitch = step(this.pitch, this.goal.pitch, 9);
    this.zoom = step(this.zoom, this.goal.zoom, 8);
    this.lift = step(this.lift, this.state?.lifted ? 1 : 0, 5.5);
    this.shared.uSatin.value = step(this.shared.uSatin.value, this.targetSatin, 5);
    this.shared.uTintMix.value = step(this.shared.uTintMix.value, this.targetTint, 5);
    this.paint.r = step(this.paint.r, this.paintTarget.r, 9);
    this.paint.g = step(this.paint.g, this.paintTarget.g, 9);
    this.paint.b = step(this.paint.b, this.paintTarget.b, 9);
    for (const p of this.panels.values()) {
      if (p.delay > 0) { p.delay -= dt; busy = true; continue; }
      if (p.on !== p.target) {
        p.on = p.target > p.on ? Math.min(1, p.on + dt / 0.85) : Math.max(0, p.on - dt / 0.3);
        busy = true;
      }
      p.u.uHover.value = step(p.u.uHover.value, p.part === this.hovered ? 1 : 0, 14, 0.01);
    }
    this.draw();
    if (busy) this.invalidate();
  };

  /** Perspective makes the near end bigger; slide the picture so the car stays centred. */
  private centre() {
    const box = this.canvas.parentElement ?? this.canvas;
    const w = Math.max(1, box.clientWidth), h = Math.max(1, box.clientHeight);
    this.camera.clearViewOffset();
    this.camera.updateMatrixWorld();
    let lo = Infinity, hi = -Infinity;
    const v = new Vector3();
    const [rear, front, side, low, high] = this.size?.outline ?? [-2.4, 2.35, 0.98, 1.05, 1.85];
    for (const x of [rear, front]) for (const y of [-side, side]) for (const z of [0.1, x > 0 ? low : high]) {
      v.set(x, y, z).project(this.camera);
      lo = Math.min(lo, v.x);
      hi = Math.max(hi, v.x);
    }
    this.camera.setViewOffset(w, h, ((lo + hi) / 4) * w, (this.insets.bottom - this.insets.top) / 2, w, h);
  }

  private draw() {
    if (!this.alive) return;
    for (const m of this.paintMaterials) m.color.copy(this.paint);
    // Keep the whole car in frame on tall phones and wide desktops alike.
    const full = Math.max(1, (this.canvas.parentElement ?? this.canvas).clientHeight);
    const free = Math.max(0.4, (full - this.insets.top - this.insets.bottom) / full);
    const [rear, front, , , high] = this.size?.outline ?? [-2.4, 2.35, 0.98, 1.05, 1.85];
    const long = (front - rear) / 4.75, tall = Math.max(long, high / 1.7);
    const fit = Math.max((5.3 * tall) / free, (10.3 * long) / this.camera.aspect);
    const d = fit * this.zoom * (1 + this.lift * 0.09);
    const cp = Math.cos(this.pitch);
    const target = new Vector3((rear + front) / 2, 0, this.size?.lookAt ?? 0.82);
    this.camera.position.set(target.x + Math.cos(this.yaw) * cp * d, target.y + Math.sin(this.yaw) * cp * d, target.z + Math.sin(this.pitch) * d);
    this.camera.lookAt(target);
    this.centre();
    const lift = this.lift;
    for (const p of this.panels.values()) {
      const covered = ease(p.on);
      // While the film is lifted the car underneath shows its own paint.
      p.u.uProgress.value = covered * (1 - Math.min(1, lift * 1.6));
      const flying = lift > 0.004 ? lift : 0;
      const show = p.on > 0.01 && flying > 0;
      const [lx, ly, lz] = LIFT[p.part];
      for (const s of p.sheets) {
        s.visible = show;
        if (!show) continue;
        s.position.set(lx * flying, ly * flying * (s.userData.side as number), lz * flying);
        (s.material as MeshPhysicalMaterial).opacity = 0.16 * covered * Math.min(1, flying * 3);
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  /** A still of the current view, used for the summary and for the fallback images. */
  snapshot(type = "image/webp", quality = 0.86): string {
    this.draw();
    return this.canvas.toDataURL(type, quality);
  }
  stats() {
    return { triangles: this.renderer.info.render.triangles, calls: this.renderer.info.render.calls };
  }

  dispose() {
    this.alive = false;
    cancelAnimationFrame(this.frame);
    this.observer.disconnect();
    for (const f of this.cleanup) f();
    this.scrap(this.scene);
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
