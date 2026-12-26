/**
 * The 3D stage of the PPF studio. Plain three.js, no React: it is loaded only
 * after the customer opens the studio, and only on devices that can run it.
 *
 * Film is drawn from the model's own panel borders (`_SURFACE.x` is the
 * distance to the nearest panel gap), so the film edge on screen sits a few
 * millimetres inside each panel, where a real film edge sits.
 */
import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, CircleGeometry, Color, CustomBlending, DoubleSide, Group, HalfFloatType,
  LinearMipmapLinearFilter, Matrix4, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NeutralToneMapping, OneFactor,
  OneMinusSrcAlphaFactor, PerspectiveCamera, PMREMGenerator, Raycaster, Scene, ShaderMaterial, SphereGeometry, Vector2, Vector3, Vector4,
  WebGLRenderer, WebGLRenderTarget, ZeroFactor, type IUniform, type Material, type Object3D, type WebGLProgramParametersWithUniforms,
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
/** A long lens keeps the car's proportions, as in a car maker's own photographs. */
const LENS = 21;
/** What the floor reflects: everything but the cabin, the lamp glass and lifted film. */
const MIRRORED = 1;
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
  front: { yaw: 0.62, pitch: 0.135, dist: 0.96 },
  side: { yaw: Math.PI / 2, pitch: 0.06, dist: 1.02 },
  rear: { yaw: Math.PI - 0.66, pitch: 0.16, dist: 0.96 },
  top: { yaw: 0.62, pitch: 0.82, dist: 1.1 },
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

/**
 * The studio the paint reflects, drawn as light per direction. It turns with
 * the camera, so the car seems to stand on a turntable: +x is the viewer,
 * +y the viewer's right, +z up.
 */
const STUDIO = /* glsl */ `
varying vec3 vDir;
float soft(float v, float c, float h, float s) { return smoothstep(h + s, h, abs(v - c)); }
void main() {
  vec3 d = normalize(vDir);
  vec3 light = vec3(0.0);
  if (d.z > 0.0) {
    // Lamps hang in a plane overhead: q is where this ray meets it.
    vec2 q = d.xy / max(d.z, 0.02);
    // Walls: dark, a little lighter towards the floor line.
    light += vec3(0.04, 0.0425, 0.047) * (0.5 + 0.9 * exp(-d.z * 7.0));
    // The big cloth over the car, brightest above its middle and falling off towards the viewer.
    light += vec3(1.0, 0.995, 0.985) * soft(q.x, -0.2, 0.6, 0.75) * soft(q.y, 0.0, 1.3, 1.2) * (1.75 - 0.6 * abs(q.x + 0.35));
    // A long tube between the viewer and the car: the line that runs along the flanks.
    light += vec3(1.0, 0.99, 0.97) * soft(q.x, 2.1, 0.1, 0.05) * soft(q.y, 0.0, 5.2, 1.6) * 7.0;
    // Its softer twin behind the car, for a bright edge along the roof.
    light += vec3(0.94, 0.97, 1.0) * soft(q.x, -2.9, 0.45, 0.5) * soft(q.y, 0.0, 4.6, 2.0) * 3.0;
    float az = atan(d.y, d.x);
    float el = asin(clamp(d.z, -1.0, 1.0));
    // A tall cloth on the viewer's left and a slimmer, cooler one on the right.
    light += vec3(1.0, 0.985, 0.96) * soft(az, -1.1, 0.24, 0.36) * smoothstep(0.03, 0.4, el) * smoothstep(1.0, 0.6, el) * 1.5;
    light += vec3(0.9, 0.95, 1.0) * soft(az, 1.32, 0.07, 0.07) * smoothstep(0.02, 0.25, el) * smoothstep(1.0, 0.6, el) * 2.2;
    // The wall behind the viewer, washed from below the tube.
    light += vec3(0.98, 0.99, 1.0) * soft(az, 0.0, 0.7, 1.0) * smoothstep(-0.05, 0.36, el) * smoothstep(0.52, 0.36, el) * 0.48;
    // A low white screen on the same wall: its foot is the horizon line across the doors, and dark paint gets its shape from it.
    light += vec3(0.97, 0.985, 1.0) * soft(az, 0.0, 0.75, 0.75) * smoothstep(0.02, 0.05, el) * smoothstep(0.3, 0.06, el) * 1.2;
  } else {
    // The floor: dark under the car, a pool of light round it, dark again further out.
    float r = 0.8 / max(-d.z, 0.012);
    float pool = smoothstep(0.9, 2.6, r) * exp(-max(0.0, r - 3.2) * 0.17);
    light += vec3(0.03, 0.031, 0.034) + vec3(0.27, 0.274, 0.284) * pool;
  }
  gl_FragColor = vec4(light, 1.0);
}`;
function buildStudio(): Scene {
  const studio = new Scene();
  studio.add(new Mesh(new SphereGeometry(20, 32, 16), new ShaderMaterial({
    side: BackSide, depthWrite: false, fragmentShader: STUDIO,
    vertexShader: "varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  })));
  return studio;
}

/** Soft shadow under the car: red is how dark the floor is. */
const SHADOW = { w: 7.4, h: 3.9 };
function shadowTexture(car: Car): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 256);
  const px = 512 / SHADOW.w;
  const py = 256 / SHADOW.h;
  const blob = (x: number, y: number, w: number, h: number, blur: number, a: number) => {
    g.save();
    // Only the blurred shadow of an off-canvas shape: Safari has no canvas filters.
    const away = 4096;
    g.shadowColor = `rgba(255,0,0,${a})`;
    g.shadowBlur = blur * 2;
    g.shadowOffsetX = away;
    g.fillRect(256 + (x - w / 2) * px - away, 128 + (y - h / 2) * py, w * px, h * py);
    g.restore();
  };
  const [rear, front, side] = car.outline;
  const mid = (rear + front) / 2;
  blob(mid, 0, front - rear + 0.3, side * 2 + 0.1, 30, 0.5);
  blob(mid, 0, front - rear - 0.2, side * 2 - 0.3, 12, 0.82);
  car.axles.forEach((x, i) => { for (const s of [-1, 1]) { blob(x, s * car.track[i], 0.6, 0.34, 7, 0.75); blob(x, s * car.track[i], 0.3, 0.25, 3, 1); } });
  return new CanvasTexture(c);
}

/**
 * Polished studio floor: a pool of light, the car's shadow and its mirror
 * image, sharp at the tyres and softer further away. It fades out before its
 * edge, so whatever is behind the canvas carries on as the wall.
 */
const FLOOR_VERT = /* glsl */ `
uniform mat4 uMirror;
varying vec4 vMirror;
varying vec2 vAt;
varying vec3 vEye;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vAt = w.xy;
  vEye = cameraPosition - w.xyz;
  vMirror = uMirror * w;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
const FLOOR_FRAG = /* glsl */ `
uniform sampler2D tMirror;
uniform sampler2D tShadow;
uniform vec4 uBox;
uniform float uGloss;
uniform float uPlain;
varying vec4 vMirror;
varying vec2 vAt;
varying vec3 vEye;
void main() {
  vec2 at = vAt - uBox.xy;
  float shade = texture2D(tShadow, vAt / vec2(${SHADOW.w.toFixed(2)}, ${SHADOW.h.toFixed(2)}) + 0.5).r;
  float dark = 1.0 - pow(1.0 - shade, 1.35);
  if (uPlain > 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, dark * 0.86); return; }
  float r = length(at * vec2(0.62, 1.0));
  float fade = smoothstep(5.2, 1.6, r);
  vec3 light = vec3(0.071, 0.075, 0.082) * (0.35 + 1.25 * exp(-r * r * 0.14));
  vec3 colour = light * (1.0 - 0.94 * dark);
  if (uGloss > 0.0) {
    vec2 q = abs(at) - uBox.zw;
    float off = length(max(q, 0.0));
    float grazing = 1.0 - normalize(vEye).z;
    float lod = 1.0 + min(off * 3.0, 2.8);
    vec2 uv = vMirror.xy / vMirror.w;
    vec4 seen = textureLod(tMirror, uv, lod);
    float strength = mix(0.1, 0.62, pow(grazing, 2.0)) * exp(-off * 0.9) * uGloss;
    colour = mix(colour, min(seen.rgb, vec3(0.9)), seen.a * strength);
  }
  gl_FragColor = vec4(colour, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  gl_FragColor = vec4(gl_FragColor.rgb * fade, fade);
}`;

const VERT_HEAD = /* glsl */ `
attribute vec2 _surface;
varying vec2 vSurface;
varying vec3 vObj;
varying vec3 vLook;
`;
const FRAG_HEAD = /* glsl */ `
varying vec2 vSurface;
varying vec3 vObj;
varying vec3 vLook;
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
uniform float uFlake;
/** The point seen "deep" metres behind a nose or tail surface: lamps and grilles get their depth from it. */
vec2 behind(float deep) {
  vec3 v = normalize(vLook);
  return vObj.yz - v.yz / max(abs(v.x), 0.35) * deep;
}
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
  float w = max(0.0022, pe * 0.62);
  filmLine = (1.0 - smoothstep(w * 0.6, w * 1.4, abs(inset - w * 0.5))) * filmIn * clamp(0.02 / pe, 0.0, 1.0);
  layLine = (1.0 - smoothstep(0.0, 0.05, front * (uRange.y - uRange.x))) * filmIn * step(uProgress, 0.999);
}
`;

/** Bodywork seen from inside, through the windows: dark, so nothing on the far side of the car shows through it. */
const INSIDE = "if (!gl_FrontFacing) { gl_FragColor = vec4(0.003, 0.003, 0.004, 1.0); return; }";

export class StudioEngine {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(LENS, 1, 1, 80);
  /** The same view from under the floor: what the polished floor shows. */
  private below = new PerspectiveCamera();
  private mirror = new WebGLRenderTarget(4, 4, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter });
  private floor: Mesh<CircleGeometry, ShaderMaterial>;
  /** Off for cut-out pictures, and on phones that need the time for the car itself. */
  private gloss = true;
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
    uFlake: { value: 0 },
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
  private targetFlake = 0;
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
    this.below.layers.set(MIRRORED);
    const pmrem = new PMREMGenerator(this.renderer);
    const studio = buildStudio();
    this.scene.environment = pmrem.fromScene(studio, 0, 0.1, 60, { size: 512 }).texture;
    pmrem.dispose();
    this.scrap(studio);
    this.floor = new Mesh(new CircleGeometry(9, 64), new ShaderMaterial({
      vertexShader: FLOOR_VERT, fragmentShader: FLOOR_FRAG, transparent: true, depthWrite: false,
      blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor,
      uniforms: {
        tMirror: { value: this.mirror.texture }, tShadow: { value: null }, uMirror: { value: new Matrix4() },
        uBox: { value: new Vector4() }, uGloss: { value: 1 }, uPlain: { value: 0 },
      },
    }));
    this.floor.renderOrder = -1;
    this.floor.visible = false;
    this.scene.add(this.car, this.floor);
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
    const [rear, front, half] = car.outline;
    const ground = this.floor.material.uniforms;
    ground.tShadow.value?.dispose();
    ground.tShadow.value = shadowTexture(car);
    ground.uBox.value.set((rear + front) / 2, 0, (front - rear) / 2 - 0.35, half - 0.28);
    this.floor.visible = true;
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
        w.layers.enable(MIRRORED);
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
    // The loader numbers repeated names (front-doors_1): a handle or spoiler belongs to its panel.
    const name = src.name.replace(/_\d+$/, "");
    const kind = (src.material as Material).name;
    const part = (PARTS_3D as string[]).includes(name) ? (name as PartKey) : null;
    let material: Material;
    let panel: Panel | undefined;
    if (part) {
      panel = this.makePanel(part, src.geometry);
      material = kind === "lens" ? this.lensMaterial(panel) : this.paintMaterial(panel);
    } else material = this.solid(kind);
    for (const side of src.userData.single ? [1] : [1, -1]) {
      const m = new Mesh(src.geometry, material);
      m.scale.copy(src.scale);
      m.scale.y *= side;
      m.name = name;
      if (kind === "lens") m.renderOrder = 2;
      if (kind === "glass") m.renderOrder = 1;
      if (kind.startsWith("glow")) m.renderOrder = 4;
      if (!kind.startsWith("glow") && kind !== "interior" && kind !== "lens") m.layers.enable(MIRRORED);
      this.car.add(m);
      m.userData.part = part;
      if (kind !== "interior" && !kind.startsWith("glow")) this.pickable.push(m);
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
    const known = this.panels.get(part);
    if (known) return known;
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
  /** three.js only honours a material's own envMapIntensity when the map is set on the material itself. */
  private lit<M extends MeshStandardMaterial>(m: M): M {
    m.envMap = this.scene.environment;
    m.envMapRotation = this.scene.environmentRotation;
    return m;
  }
  private patch(material: MeshPhysicalMaterial, panel: Panel | null, body: { vertex?: string; color: string; metal?: string; surface: string; end?: string; key: string }) {
    const uniforms = { ...(panel?.u ?? { uProgress: { value: 0 }, uLay: { value: new Vector3(1, 0, 0) }, uRange: { value: new Vector2(0, 1) }, uCut: { value: -99 }, uHover: { value: 0 } }), ...this.shared };
    material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
      Object.assign(shader.uniforms, uniforms);
      shader.vertexShader = VERT_HEAD + shader.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
        vSurface = _surface;
        vObj = position * 3.0;
        // Towards the viewer, in the half of the car the mesh was drawn for.
        vLook = cameraPosition - (modelMatrix * vec4(position, 1.0)).xyz;
        vLook.y *= sign(modelMatrix[1][1]);
        ${body.vertex ?? ""}`,
      );
      shader.fragmentShader = FRAG_HEAD + shader.fragmentShader
        .replace("#include <color_fragment>", `#include <color_fragment>\nreadSurface();\n${body.color}`)
        .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>\n${body.metal ?? ""}`)
        .replace("#include <lights_physical_fragment>", `#include <lights_physical_fragment>\n${body.surface}`)
        .replace("#include <opaque_fragment>", `${body.end ?? ""}\n#include <opaque_fragment>`);
    };
    material.customProgramCacheKey = () => `ppf-${body.key}`;
    return material;
  }

  private paintMaterial(panel: Panel) {
    const m = this.lit(new MeshPhysicalMaterial({ color: this.paint, metalness: 0, roughness: 0.46, clearcoat: 1, clearcoatRoughness: 0.03, side: DoubleSide }));
    this.paintMaterials.push(m);
    return this.patch(m, panel, {
      key: "paint",
      color: /* glsl */ `
        ${INSIDE}
        float gap = gapOpen;
        // Solid colours have no flakes to catch the light: lift them a little.
        diffuseColor.rgb *= mix(1.02, 1.0, min(1.0, uFlake * 1.4));
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint, filmIn * uTintMix);
        diffuseColor.rgb = mix(diffuseColor.rgb * 0.02, diffuseColor.rgb, gap);
        diffuseColor.rgb = mix(diffuseColor.rgb, uEdge, uHover * 0.16 * gap);
      `,
      // Metal flakes under the lacquer: they make the colour deepen as a panel turns away.
      metal: "metalnessFactor = mix(uFlake, 0.6, filmIn * uTintMix) * gap;",
      surface: /* glsl */ `
        float satin = filmIn * uSatin;
        material.roughness = mix(material.roughness, 0.5, satin);
        material.clearcoatRoughness = mix(material.clearcoatRoughness, 0.46, satin);
        material.clearcoat = mix(material.clearcoat, 0.55, satin) * gap;
      `,
      end: /* glsl */ `
        float upward = inverseTransformDirection(normal, viewMatrix).z;
        outgoingLight *= mix(0.62, 1.0, smoothstep(0.1, 1.0, vObj.z)) * mix(mix(0.7, 0.88, uFlake), 1.0, smoothstep(-0.12, 0.42, upward));
        outgoingLight *= mix(0.2, 1.0, vSurface.y) * mix(1.0, 0.82 + 0.18 * smoothstep(0.0, 0.016, bodyEdge), gap);
        outgoingLight = mix(outgoingLight, uEdge * 1.15, filmLine * uEdgeOn * 0.5);
        outgoingLight += uEdge * layLine * 0.9;
      `,
    });
  }

  private lensMaterial(panel: Panel) {
    const m = this.lit(new MeshPhysicalMaterial({ color: "#000000", roughness: 0.03, transparent: true, opacity: 0.1, depthWrite: false }));
    return this.patch(m, panel, {
      key: "lens",
      color: "",
      surface: "",
      end: /* glsl */ `
        // A lens that lies back mirrors the big cloth: hold it back, so the lamp inside stays readable.
        outgoingLight *= mix(1.0, 0.32, smoothstep(0.15, 0.55, inverseTransformDirection(normal, viewMatrix).z));
        diffuseColor.a = clamp(0.02 + dot(outgoingLight, vec3(0.33)) * 0.6, 0.0, 0.8);
        outgoingLight = mix(outgoingLight, uEdge * 1.15, filmLine * uEdgeOn);
        diffuseColor.a = max(diffuseColor.a, max(filmLine * uEdgeOn, uHover * 0.25));
        outgoingLight += uEdge * uHover * 0.15;
      `,
    });
  }

  /** The film itself, seen as a separate sheet while it is held off the car. */
  private sheetMaterial(panel: Panel) {
    const m = this.lit(new MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.03, transparent: true, opacity: 0.16, depthWrite: false, side: DoubleSide }));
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
    const p = (o: ConstructorParameters<typeof MeshPhysicalMaterial>[0]) => this.lit(new MeshPhysicalMaterial(o));
    const s = (o: ConstructorParameters<typeof MeshStandardMaterial>[0]) => this.lit(new MeshStandardMaterial(o));
    const shade = (m: MeshPhysicalMaterial, key: string, extra = "", end = "") =>
      this.patch(m, null, { key, color: extra, surface: "", end: `outgoingLight *= mix(0.12, 1.0, vSurface.y);${end}` });
    const shell = (m: MeshPhysicalMaterial, key = "shell", end = "") => shade(Object.assign(m, { side: DoubleSide }), key, INSIDE, end);
    let m: Material;
    switch (kind) {
      case "glass":
        m = this.patch(p({ color: "#0b0e11", roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.01, transparent: true, opacity: 0.84 }), null, {
          key: "glass", color: "", surface: "",
          // Sloping glass mirrors the big cloth: hold it back, or the screen goes milky.
          end: /* glsl */ `
            float slope = inverseTransformDirection(normal, viewMatrix).z;
            outgoingLight *= mix(1.0, 0.36, smoothstep(0.3, 0.62, slope));
            // Dark privacy glass: a lamp shows in it, but never as a white patch.
            outgoingLight /= 1.0 + 1.6 * max(0.0, dot(outgoingLight, vec3(0.333)) - 0.12);
            diffuseColor.a = max(diffuseColor.a, max(1.0 - smoothstep(0.018, 0.026, bodyEdge), dot(outgoingLight, vec3(0.6))));`,
        });
        break;
      // Red glass over a ribbed reflector; the lit shapes inside are parts of their own (led-red).
      case "lamp-rear": m = shell(p({ color: "#4a0306", roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.03 }), "tail", /* glsl */ `
        vec2 in1 = behind(0.018), in2 = behind(0.034);
        float ribs = smoothstep(0.12, 0.5, abs(fract(in1.x * 95.0) - 0.5)) * smoothstep(0.06, 0.3, abs(fract(in1.y * 30.0) - 0.5));
        float cells = smoothstep(0.1, 0.5, abs(fract(in2.x * 34.0) - 0.5));
        float guide = smoothstep(0.009, 0.013, bodyEdge) * (1.0 - smoothstep(0.016, 0.021, bodyEdge));
        outgoingLight += vec3(0.62, 0.012, 0.012) * (0.05 + 0.13 * ribs * cells) + vec3(1.0, 0.05, 0.035) * guide * 0.16;
        outgoingLight *= smoothstep(0.0018, 0.0036, bodyEdge);`); break;
      case "led-red": m = new MeshBasicMaterial({ color: new Color(1.0, 0.055, 0.035) }); break;
      // Light only: it adds colour and leaves the canvas as see-through as it was.
      case "glow": case "glow-red": m = this.patch(p({ color: "#000000", transparent: true, depthWrite: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneFactor, blendSrcAlpha: ZeroFactor, blendDstAlpha: OneFactor, side: DoubleSide, envMapIntensity: 0 }), null, {
        key: kind, color: "", surface: "", end: `outgoingLight = ${kind === "glow" ? "vec3(0.9, 0.95, 1.0)" : "vec3(1.0, 0.05, 0.03)"} * vSurface.y * vSurface.y * 0.5; diffuseColor.a = 1.0;`,
      }); break;
      case "gloss": m = shell(p({ color: "#060708", roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03 })); break;
      case "mesh-honey": m = this.grille(kind, /* glsl */ `
        vec2 g = q * vec2(62.0, 62.0);
        vec2 r = vec2(1.0, 1.7320508), h = r * 0.5;
        vec2 a = mod(g, r) - h, b = mod(g - h, r) - h;
        vec2 c = abs(dot(a, a) < dot(b, b) ? a : b);
        return smoothstep(0.34, 0.42, max(c.x, dot(c, normalize(r))));`); break;
      case "mesh-diamond": m = this.grille(kind, /* glsl */ `
        vec2 g = vec2(q.x * 26.0 + q.y * 46.0, q.x * 26.0 - q.y * 46.0);
        vec2 c = abs(fract(g) - 0.5);
        return smoothstep(0.34, 0.42, max(c.x, c.y));`); break;
      case "mesh-slats": m = this.grille(kind, "return smoothstep(0.1, 0.2, abs(fract(q.y * 34.0) - 0.5));"); break;
      case "mesh-fine": m = this.grille(kind, /* glsl */ `
        vec2 c = abs(fract(q * vec2(80.0, 80.0)) - 0.5);
        return smoothstep(0.26, 0.38, max(c.x, c.y));`); break;
      case "trim": m = shell(p({ color: "#0c0d0f", roughness: 0.55 })); break;
      case "well": m = shell(p({ color: "#040405", roughness: 0.95, envMapIntensity: 0.3 })); break;
      case "metal": m = shade(p({ color: "#8d9297", metalness: 1, roughness: 0.38 }), "shade"); break;
      case "satin": m = s({ color: "#1b1d20", metalness: 0.7, roughness: 0.34 }); break;
      case "silver": m = shade(p({ color: "#aeb3b8", metalness: 0.92, roughness: 0.24 }), "shade"); break;
      case "handle": m = s({ color: "#141518", metalness: 0.3, roughness: 0.3 }); break;
      case "chrome": m = s({ color: "#c8ccd0", metalness: 1, roughness: 0.06 }); break;
      // Mirror glass looks back along the car, at the dark end of the room.
      case "mirror": m = s({ color: "#6d747b", metalness: 1, roughness: 0.04 }); break;
      case "led": m = new MeshBasicMaterial({ color: new Color(0.955, 0.98, 1.0) }); break;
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
      case "tyre": m = s({ color: "#1b1c1e", roughness: 0.78, envMapIntensity: 0.95 }); break;
      case "rim": m = shade(p({ color: "#b9bdc3", metalness: 0.9, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.08, envMapIntensity: 1.05 }), "shade"); break;
      case "rim-dark": m = shade(p({ color: "#1d1f22", metalness: 0.5, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.3 }), "shade"); break;
      case "disc": m = shade(p({ color: "#9a9da1", metalness: 0.85, roughness: 0.42, envMapIntensity: 1.5 }), "shade"); break;
      case "caliper": m = shade(p({ color: "#5a5e63", metalness: 0.5, roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.12 }), "shade"); break;
      case "ink": m = s({ color: "#0b0b0d", roughness: 0.6 }); break;
      default: m = s({ color: "#101113", roughness: 0.7 });
    }
    this.solids.set(kind, m);
    return m;
  }

  /** An opening filled with mesh: `bars` says where the bars are; a second layer behind gives them depth. */
  private grille(key: string, bars: string) {
    const m = this.lit(new MeshPhysicalMaterial({ color: "#1b1d20", metalness: 0.35, roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.2 }));
    this.patch(m, null, {
      key,
      color: "float front = barAt(vObj.yz), back = barAt(behind(0.012)); float solid = max(front, back * 0.35);",
      surface: "",
      end: "outgoingLight *= mix(0.03, 1.0, solid) * mix(0.12, 1.0, vSurface.y);",
    });
    const patched = m.onBeforeCompile;
    m.onBeforeCompile = (shader, renderer) => {
      patched.call(m, shader, renderer);
      shader.fragmentShader = shader.fragmentShader.replace("float bodyEdge;", `float barAt(vec2 q) {${bars}}\nfloat bodyEdge;`);
    };
    return m;
  }

  // ── state ─────────────────────────────────────────────────────────────
  set(next: StudioState, instant = false) {
    const first = this.state === null;
    const prev = this.state;
    this.state = next;
    this.paintTarget.set(next.paint);
    // Plain white and plain black are solid colours; the rest are metallic.
    const { r, g, b } = this.paintTarget;
    this.targetFlake = Math.min(r, g, b) > 0.6 || Math.max(r, g, b) < 0.006 ? 0 : 0.72;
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
    this.shared.uFlake.value = this.targetFlake;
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
    this.mirror.setSize(Math.max(4, Math.round(w * this.ratio * 0.5)), Math.max(4, Math.round(h * this.ratio * 0.5)));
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
    if (this.slow > 14 && this.gloss && this.ratio <= 1.5) {
      this.slow = 0;
      this.gloss = false;
    } else if (this.slow > 14 && this.ratio > 1) {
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
    this.shared.uFlake.value = step(this.shared.uFlake.value, this.targetFlake, 9);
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
    // Dark paint is photographed with more light: its shape is all in the lacquer, and the colour under it stays deep.
    const { r, g, b } = this.paint;
    const dark = Math.pow(1 - Math.min(1, Math.max(r, g, b) / 0.12), 2);
    for (const m of this.paintMaterials) {
      m.color.copy(this.paint);
      m.envMapIntensity = 1 + 1.3 * dark;
      m.specularIntensity = 1 - 0.85 * dark;
    }
    // Keep the whole car in frame on tall phones and wide desktops alike.
    const full = Math.max(1, (this.canvas.parentElement ?? this.canvas).clientHeight);
    const free = Math.max(0.4, (full - this.insets.top - this.insets.bottom) / full);
    const [rear, front, , , high] = this.size?.outline ?? [-2.4, 2.35, 0.98, 1.05, 1.85];
    const long = (front - rear) / 4.75, tall = Math.max(long, high / 1.7);
    const far = Math.tan((15 * Math.PI) / 180) / Math.tan((LENS * Math.PI) / 360);
    const fit = Math.max((5.3 * tall) / free, (10.3 * long) / this.camera.aspect) * far;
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
    // The lamps stay where the viewer is; only the car turns.
    this.scene.environmentRotation.z = this.yaw;
    if (this.gloss) this.reflect(target);
    this.floor.material.uniforms.uGloss.value = this.gloss ? 1 : 0;
    this.renderer.render(this.scene, this.camera);
  }

  /** Draws the car as the polished floor sees it: the same picture taken from below. */
  private reflect(target: Vector3) {
    const { camera, below, mirror } = this;
    below.position.set(camera.position.x, camera.position.y, -camera.position.z);
    below.up.set(0, 0, -1);
    below.lookAt(target.x, target.y, -target.z);
    below.updateMatrixWorld();
    below.projectionMatrix.copy(camera.projectionMatrix);
    below.projectionMatrixInverse.copy(camera.projectionMatrixInverse);
    (this.floor.material.uniforms.uMirror.value as Matrix4)
      .set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1)
      .multiply(below.projectionMatrix).multiply(below.matrixWorldInverse);
    this.renderer.setRenderTarget(mirror);
    this.renderer.clear();
    this.renderer.render(this.scene, below);
    this.renderer.setRenderTarget(null);
  }

  /** For pictures laid on other backgrounds: only the car and its shadow. */
  cutout() {
    this.gloss = false;
    this.floor.material.uniforms.uPlain.value = 1;
    this.draw();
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
    this.floor.material.uniforms.tShadow.value?.dispose();
    this.mirror.dispose();
    this.scene.environment?.dispose();
    this.renderer.dispose();
  }
}
