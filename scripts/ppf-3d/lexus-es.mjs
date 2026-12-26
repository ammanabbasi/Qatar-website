/** Drawn by ABK after the Lexus ES (XZ10): its proportions and layout, without badges. */
import { rbox2, polygon2, smax, smin } from "./mesher.mjs";
import { curve, makeCar, PAINT, ridge, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.445, -1.425];
export const WHEEL = {
  radius: 0.338, width: 0.237, track: [0.803, 0.807], z: 0.338, rim: 0.25,
  spokes: { count: 10, spread: [0.009, 0.0245], width: [0.0105, 0.0125], dish: 0.026 },
};
export const SPEC = { partialCut: 1.83, plates: [0.452, 0.735], outline: [-2.48, 2.38, 0.94, 0.8, 1.36], lookAt: 0.66 };
export const BOX = { min: [-2.68, 0, 0.14], max: [2.54, 1.02, 1.52] };
export const LAMP_BOX = { min: [1.6, 0, 0.62], max: [2.54, 0.98, 0.9] };
export const MIRROR = { at: [0.67, 0.957, 1.047], half: [0.074, 0.107, 0.066], round: 0.056 };
export const CABIN = {
  seats: [[0.0, 0.36, 0.27], [-0.9, 0.36, 0.26]], seatZ: 0.6,
  dash: [0.3, 0.74, 0.16, 0.74, 0.37, 0.86], floor: [2.3, 0.76, 0.02, -0.4, 0.38, 0.76], bulkhead: [0.06, 0.72, 0.22, -1.45, 0.36, 0.88],
};

const deck = curve([[2.55, 0.69], [2.4, 0.752], [2.28, 0.798], [2.12, 0.848], [1.95, 0.89], [1.65, 0.934], [1.3, 0.965], [0.9, 0.982], [-0.3, 0.995], [-1.1, 1.018], [-1.7, 1.045], [-2.1, 1.058], [-2.4, 1.062], [-2.6, 1.063]]);
const roofline = curve([[0.9, 1.32], [0.5, 1.4], [0.1, 1.437], [-0.3, 1.446], [-0.62, 1.437], [-0.975, 1.402], [-1.29, 1.323], [-1.61, 1.213], [-1.93, 1.09]]);
/** How far the flanks draw in towards the nose and the tail. */
const plan = curve([[2.45, -0.2], [2.3, -0.13], [2.1, -0.07], [1.9, -0.034], [1.65, -0.012], [1.4, 0], [0.8, -0.004], [-0.6, -0.004], [-1.4, 0], [-1.8, -0.012], [-2.1, -0.045], [-2.3, -0.085], [-2.5, -0.15]], 0.06);
/** The line through the door handles into the tail lamps, and the low one where the doors tuck in. */
const crease = (x) => 0.872 - 0.026 * x;
const swell = (x) => 0.42 - 0.045 * x;

/** A crisp edge that settles softly over `reach`. */
const step = (d, reach, soft = 0.014) => 1 - Math.exp(-smax(0, d, soft) / reach);
/** The nose stands up straight at the grille and rolls back into the bonnet. */
const lean = curve([[0.1, 0], [0.34, 0], [0.5, 0.012], [0.62, 0.042], [0.7, 0.085], [0.76, 0.143], [0.85, 0.255], [1.1, 0.585]], 0.025);
const nose = (ay, z) => {
  const a = ay / 0.91;
  // The bumper is set back between a crisp brow below the lamps, the outer edge of the vent and the lip.
  const brow = smin(0.606 + 0.32 * sq(Math.max(0, ay - 0.48)) - z, 0.7 * (0.89 - 0.5 * sq(z - 0.29) - ay), 0.03);
  const hollow = 0.045 * ss(0.34, 0.6, ay) * step(brow, 0.05, 0.02) * step(z - 0.284, 0.04, 0.022);
  return 2.45 - 0.09 * a * a - 0.2 * a ** 4 - hollow - lean(z) - (z < 0.25 ? 2 * sq(0.25 - z) : 0);
};
/** The tail is fullest at the bumper and tucks in under the lip; a crease arches from each lamp down to the reflector. */
const rump = curve([[0.1, 0.06], [0.24, 0.025], [0.31, 0.005], [0.38, 0], [0.5, 0], [0.6, 0.016], [0.67, 0.045], [0.75, 0.066], [0.85, 0.08], [0.92, 0.084], [1.0, 0.064], [1.06, 0.042], [1.2, 0.036]], 0.02);
const arch = curve([[0.3, 0.862], [0.42, 0.856], [0.52, 0.843], [0.62, 0.815], [0.7, 0.775], [0.78, 0.715], [0.84, 0.66]], 0.02);
const tail = (ay, z) => {
  const a = ay / 0.91;
  return -2.53 + rump(z) + 0.07 * a * a + 0.14 * a ** 4 + smax(0.3 * (ay - arch(z)), 0, 0.03) * ss(0.92, 0.8, z) * ss(0.3, 0.5, z);
};
/** Lamps like an arrowhead over a long lower blade, with the wing between them painted. */
const LAMP = [[0.45, 0.69], [0.498, 0.716], [0.47, 0.724], [0.55, 0.768], [0.72, 0.798], [0.86, 0.824], [0.892, 0.828], [0.8, 0.748], [0.862, 0.744], [0.77, 0.705], [0.66, 0.686]];
const lampDepth = (ay, z) => 0.045 + 0.15 * ss(0.6, 0.82, ay) * ss(0.72, 0.81, z) + 0.2 * ss(0.8, 0.9, ay) * ss(0.7, 0.82, z);
/** Its walls slope in where the nose lies back, so the paint keeps a clean edge. */
const lampPocket = (ay, z) => {
  const depth = lampDepth(ay, z), out = ss(0.64, 0.76, ay);
  return depth * out + smin(depth, 0.006 - 2.2 * polygon2(ay, z, LAMP), 0.012) * (1 - out);
};
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** The hourglass: narrow a quarter of the way down, widest at the bottom. */
const SPINDLE = [[-1, 0.742], [0.4, 0.742], [0.37, 0.703], [0.33, 0.652], [0.288, 0.606], [0.349, 0.538], [0.51, 0.362], [0.534, 0.325], [0.54, 0.295], [0.535, 0.262], [0.5, 0.25], [-1, 0.248]];
/** Its bright frame, inner and outer edge: a blade down from the bonnet to the waist, then out to a sharp corner and along the foot. */
const FRAME = [[0.431, 0.788, 0.434, 0.787], [0.4, 0.751, 0.42, 0.747], [0.357, 0.7, 0.388, 0.692], [0.314, 0.65, 0.35, 0.641], [0.277, 0.607, 0.303, 0.599], [0.34, 0.537, 0.358, 0.541], [0.5, 0.358, 0.52, 0.366], [0.522, 0.325, 0.546, 0.325], [0.526, 0.3, 0.56, 0.286], [0.518, 0.28, 0.575, 0.24], [0.495, 0.268, 0.54, 0.235], [0.44, 0.262, 0.46, 0.234], [0, 0.26, 0, 0.236]];
const OUTLINE = [[-1, 0.747], [0.397, 0.747], ...FRAME.map((q) => q.slice(2)), [-1, 0.236]];
const spindle = (ay, z) => polygon2(ay, z, SPINDLE);
const VENT = [[0.56, 0.515], [0.688, 0.489], [0.76, 0.45], [0.803, 0.383], [0.828, 0.302], [0.784, 0.299], [0.765, 0.365], [0.725, 0.43], [0.66, 0.475]];
const vent = (ay, z) => polygon2(ay, z, VENT);
const plate = (ay, z) => rbox2(ay, z, 0, 0.735, 0.285, 0.068, 0.03);
const TAIL_LAMP = [[0.31, 0.868], [0.42, 0.888], [0.7, 0.897], [1.2, 0.905], [1.2, 0.774], [0.8, 0.776], [0.66, 0.793], [0.5, 0.814], [0.4, 0.835]];
const lampRear = (x, ay, z) => Math.max(polygon2(ay, z, TAIL_LAMP), 0.776 + 0.32 * Math.max(0, x + 2.33) - z, x + 1.92);
/** Clear glass inside them: a strip under the chrome line and an upright at the corner. */
const STRIP = [[0.3, 0.83], [0.3, 0.92], [0.65, 0.92], [0.65, 0.863], [0.46, 0.85], [0.42, 0.83]];
const CORNER = [[0.764, 0.92], [0.8, 0.92], [0.806, 0.77], [0.753, 0.77]];
/** Two nested Ls of light on the lid and two on the wing, as lower and upper edges. */
const LIGHT = [
  [[0.44, 0.836, 0.44, 0.839], [0.5, 0.822, 0.5, 0.828], [0.6, 0.808, 0.6, 0.816], [0.652, 0.801, 0.643, 0.809], [0.664, 0.85, 0.655, 0.85]],
  [[0.672, 0.797, 0.672, 0.805], [0.745, 0.79, 0.737, 0.799], [0.76, 0.885, 0.751, 0.885]],
  [[0.5, 0.836, 0.5, 0.839], [0.6, 0.824, 0.6, 0.829], [0.634, 0.82, 0.628, 0.826], [0.646, 0.85, 0.64, 0.85]],
  [[0.676, 0.812, 0.676, 0.818], [0.728, 0.807, 0.721, 0.813], [0.74, 0.885, 0.734, 0.885]],
];
const lid = curve([[0.6, 0.4], [0.642, 0.452], [0.665, 0.51], [0.71, 0.58], [0.79, 0.655], [0.9, 0.69], [1.0, 0.69], [1.1, 0.67]], 0);
const onLid = (ay, z) => smax(ay - lid(z), 0.633 - z, 0.025) < 0;
const exhaust = (ay, z) => polygon2(ay, z, [[0.49, 0.336], [0.68, 0.334], [0.805, 0.24], [0.6, 0.234]]);

/** The side glass: a long arch that ends in a point over a level sill. */
const arc = curve([[0.8, 0.975], [0.613, 1.056], [0.455, 1.138], [0.33, 1.203], [0.17, 1.28], [-0.02, 1.335], [-0.34, 1.36], [-0.78, 1.345], [-1.07, 1.295], [-1.29, 1.218], [-1.42, 1.164], [-1.49, 1.133]], 0);
const sill = curve([[0.8, 0.97], [0.645, 0.978], [-0.22, 1.002], [-1.04, 1.022], [-1.17, 1.034], [-1.27, 1.052], [-1.38, 1.09], [-1.49, 1.131]], 0);
const along = (f, n, from, to) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1)).map((x) => [x, f(x)]);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.383, inner: 0.5, power: 2.05, doorGap: 0.066 },
  side(x, z, r) {
    const up = z - crease(x), low = z - swell(x);
    const mid = ss(1.2, 0.5, x) * ss(-1.15, -0.6, x);
    let w = 0.926 + plan(x) - smax(0.36 * up, 0, 0.014);
    w += ridge(up, 0.0075, 0.05, 0.014) * ss(1.7, 1.0, x) * ss(-2.3, -1.8, x);
    w -= mid * smax(0.05 * low, -0.26 * low, 0.014);
    w += mid * 0.022 * ss(0.33, 0.27, z);
    if (z < 0.3) w -= 0.6 * sq(0.3 - z);
    return w + 0.016 * (1 - ss(0.39, 0.64, r)) * ss(0.24, 0.42, z);
  },
  // Two raised edges run down the bonnet to the blades of the grille.
  top(x, ay) {
    const edge = ay - (0.42 + 0.16 * (2.3 - x)), front = ss(0.95, 1.25, x);
    return deck(x) - (0.014 + 0.022 * ss(0.5, 1.5, 0.1 - x)) * sq(ay / 0.85) - front * (smax(0.055 * edge, 0, 0.008) - ridge(edge, 0.005, 0.045));
  },
  shoulder: (x) => 0.06 - 0.022 * ss(1.4, 2.0, x),
  nose, tail, noseRound: 0.06, tailRound: 0.045,
  floor: (x) => 0.18 + 0.02 * ss(-1.95, -2.5, x),
  cabinFrom: 0.84, midX: -0.35, cowl: 1.0,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.0);
    let w = 0.85 - 0.35 * t - 0.25 * sq(t);
    if (x < -0.7) w -= 0.105 * sq(-0.7 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.042 * sq(ay / 0.7),
  roofRound: 0.07,
  windscreen: screen([1.14, 0.958], [0.25, 1.42], 0.17, 0.8),
  rearScreen: screen([-2.02, 1.045], [-1.0, 1.392], 0.13, 0.75),
  dlo: [...along(arc, 70, 0.8, -1.49), ...along(sill, 50, -1.49, 0.8)],
  brightFrame: true, trimWidth: 0.012,
  pillars: [[-0.262, 1.15, 0.05, 0.055], [-1.045, 1.15, 0.12, 0.009], [-1.44, 1.13, 0, 0.055]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 0.982 - 0.07 * ss(0.25, 0.85, ay) - z, z - 1.388 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.066 - z, z - 1.352 + 0.04 * sq(ay / 0.6)),
  rearFrame: () => null,
  quarterAbove: (x, z) => x < -0.98 && (x < -1.15 || z < 1.3),
  openings: [
    { name: "mask", shape: lampShape, depth: lampPocket, round: 0.006, lip: 0.007 },
    { name: "mask", shape: spindle, depth: 0.05, round: 0.005, lip: 0.004 },
    { name: "mask", shape: vent, depth: (ay) => 0.03 + 0.15 * ss(0.76, 0.87, ay), round: 0.006, lip: 0.007 },
    { name: "mask", shape: exhaust, depth: 0.08, round: 0.006, rear: true },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (lampShape(ay, z, x) < 0.007) return "mask";
    if (x > 2.0 && z < 0.2) return "trim";
    // A thin dark gap round the bright frame.
    if (x > 2.0 && polygon2(ay, z, OUTLINE) < 0.003) return "mask";
    if (x < -1.9 && lampRear(x, ay, z) < 0) return Math.abs(ay - lid(z)) < 0.004 ? "gloss" : Math.min(polygon2(ay, z, STRIP), polygon2(ay, z, CORNER)) < 0 ? "bright-lamp" : "lamp-rear";
    if (x < -2.0) {
      if (z < 0.352 - 0.76 * Math.max(0, ay - 0.69) && exhaust(ay, z) > 0) return "trim";
      if (ay < 0.7 && z > 0.86 && z < 0.897) return "trim";
      if (z < 0.93 && onLid(ay, z)) return "boot";
    }
    return null;
  },
  handles: [[-0.08, 0.863], [-1.12, 0.89]],
  doors: [0.96, -0.225, -1.375],
  bonnetSide: (x) => 0.78 - 0.04 * sq((x - 1.8) / 0.8),
  bonnetFront: (ay) => (ay > 0.62 ? nose(ay, 0.755) : 2.262 - 0.25 * sq(ay) - 0.28 * ay ** 4 + 0.075 * ss(0.42, 0.64, ay)),
  bonnetBack: (ay) => 1.2 - 0.17 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.72 ? 1 : Math.min(0.77 + 0.5 * (x - 1.76), 0.828 - 0.2 * (x - 1.88))),
  bumperRear: (x) => (x < -1.68 ? Math.min(0.835, 0.62 + 0.4 * (-1.72 - x)) : 0),
  bootLid: (x, ay, z) => x < -1.9 && onLid(ay, z),
  rocker: () => 0.3,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, frontX, rearX, sideY, roofZ, solid, THREE }) {
  const front = (y, z, h) => [frontX(y, z) + h, y, z], rear = (y, z, h) => [rearX(y, z) - h, y, z], flank = (x, z, h) => [x, sideY(x, z) + h, z];
  /** A strip of trim lying on the body between two edges: rows of [a0, b0, a1, b1], placed by one of the three above. */
  const ribbon = (rows, on, rise = 0.004, sink = 0.004) => {
    const form = [[0, -sink], [0.1, 0.7 * rise], [0.35, rise], [0.65, rise], [0.9, 0.7 * rise], [1, -0.004]];
    const fine = rows.flatMap((q, i) => {
      const p = rows[i - 1] ?? q, n = i ? Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.025) : 1;
      return Array.from({ length: n }, (_, k) => q.map((v, j) => p[j] + ((v - p[j]) * (k + 1)) / n));
    });
    const point = ([a, b, c, d], [u, h]) => on(a + (c - a) * u, b + (d - b) * u, h);
    const idx = [], w = form.length, g = new THREE.BufferGeometry();
    for (let i = 0; i + 1 < fine.length; i++) for (let k = 0; k + 1 < w; k++) { const o = i * w + k; idx.push(o, o + 1, o + w, o + 1, o + w + 1, o + w); }
    const at = fine.flatMap((q) => form.map((f) => point(q, f))), [p, q, r] = [0, 1, w].map((i) => new THREE.Vector3(...at[2 + i])), out = new THREE.Vector3(...on(rows[0][0], rows[0][1], 1)).sub(new THREE.Vector3(...on(rows[0][0], rows[0][1], 0)));
    if (q.sub(p).cross(r.sub(p)).dot(out) < 0) idx.reverse();
    g.setAttribute("position", new THREE.Float32BufferAttribute(at.flat(), 3)).setIndex(idx).computeVertexNormals();
    g.userData.path = { points: fine.map((f) => point(f, [0.5, rise])), forward: Math.sign(on(rows[0][0], rows[0][1], 1)[0]), half: 0.004 };
    return g;
  };
  add("grille-frame", "silver", [ribbon(FRAME, front, 0.005, 0.012), ribbon([[0, 0.736, 0, 0.747], [0.383, 0.736, 0.396, 0.747]], front, 0.006, 0.012)]);
  // Fins that follow the waist of the hourglass, broken into rows, each with its foot kicked out.
  const fins = [], levels = [0.738, 0.672, 0.606, 0.537, 0.468, 0.399, 0.33, 0.258];
  for (let y0 = 0.02; y0 < 0.36; y0 += 0.0375) levels.slice(1).forEach((low, i) => {
    const run = [0, 0.4, 0.82, 1].map((t) => {
      const z = levels[i] + (low + 0.003 - levels[i]) * t, y = y0 * (1 + (z < 0.606 ? 1.9 * (0.606 - z) : 2.5 * (z - 0.606))) + (t === 1 ? 0.007 : 0);
      return spindle(y, z) < 0 && [frontX(y, z) - 0.021 + 0.014 * t, y, z];
    }).filter(Boolean);
    if (run.length > 2) fins.push(tube(run, 0.0078, run.length + 1, 6));
  });
  add("grille", "caliper", fins);
  // A plain dark button in a slim ring.
  const face = (g) => g.rotateY(-0.36).translate(frontX(0, 0.63) - 0.001, 0, 0.63);
  add("grille-disc", "trim", [face(new THREE.SphereGeometry(0.056, 32, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 0.14, 1).rotateZ(-Math.PI / 2))], { single: true });
  add("grille-ring", "satin", [face(new THREE.TorusGeometry(0.057, 0.0045, 8, 40).rotateY(Math.PI / 2))], { single: true });
  add("lamp-bar", "led", [
    crossBar({ z: (y) => 0.7 + 0.42 * sq(Math.max(0, y - 0.56)), half: 0.006, from: 0.48, to: 0.81, depth: 0.01, thick: 0.01 }),
  ]);
  add("lamp-fins", "silver", [0.59, 0.665, 0.74].map((y0) => crossBar({ z: (y) => 0.742 + 0.12 * (y0 - 0.6) - 1.3 * (y - y0), half: 0.008, from: y0, to: y0 + 0.022, depth: 0.018, thick: 0.014, steps: 4 })));
  projectors([[0.568, 0.739], [0.643, 0.75], [0.718, 0.762]], { size: [0.045, 0.04, 0.03], lens: 0.0115, depth: 0.036 });
  add("vent-blade", "silver", [ribbon([[0.558, 0.514, 0.56, 0.52], [0.63, 0.5, 0.634, 0.512], [0.69, 0.483, 0.697, 0.498], [0.735, 0.461, 0.746, 0.478], [0.765, 0.433, 0.78, 0.45], [0.786, 0.4, 0.805, 0.414], [0.801, 0.355, 0.823, 0.364], [0.812, 0.32, 0.836, 0.324], [0.818, 0.298, 0.843, 0.299]], front, 0.004, 0.012)]);
  add("window-tip", "silver", [ribbon([[-1.506, 1.129, -1.506, 1.137], [-1.45, 1.107, -1.455, 1.146], [-1.4, 1.089, -1.41, 1.124], [-1.33, 1.066, -1.335, 1.086], [-1.26, 1.045, -1.26, 1.056]], flank, 0.003)]);
  const tip = [[0.5, 0.334], [0.59, 0.336], [0.675, 0.334], [0.735, 0.298], [0.795, 0.243], [0.7, 0.236], [0.605, 0.236], [0.55, 0.283], [0.5, 0.334]];
  add("exhaust-rim", "chrome", [tube(tip.map(([y, z]) => [rearX(y, z) + 0.002, y, z]), 0.008, 72, 8)]);
  handles([-0.08, -1.12], (x) => 0.861 - 0.026 * x);
  plates();
  add("mirror-arm", "trim", [tube([[0.765, 0.835, 0.972], [0.75, 0.875, 0.972], [0.7, 0.93, 0.996]], 0.019, 10, 8)]);
  add("wiper", "trim", [tube([[1.06, 0.05, 1.0], [1.0, 0.3, 1.015], [0.9, 0.6, 1.035]], 0.006, 16, 6)]);
  add("tail-line", "chrome", [crossBar({ z: (y) => 0.901 + 0.014 * y * y, half: 0.0085, to: 0.82, depth: -0.003, thick: 0.014, rear: true }), ribbon([[-2.33, 0.901, -2.33, 0.918], [-2.2, 0.903, -2.2, 0.917], [-1.93, 0.904, -1.93, 0.908]], flank, 0.004)]);
  add("tail-bar", "led-red", LIGHT.map((rows, i) => {
    const g = ribbon(rows, rear, 0.003);
    if (i > 1) delete g.userData.path;
    return g;
  }));
  add("tail-clear", "silver", [crossBar({ z: (y) => 0.862 + 0.06 * (y - 0.4), half: 0.0035, from: 0.4, to: 0.64, depth: -0.0005, thick: 0.006, rear: true, steps: 12 }), ...[0, 1, 2, 3, 4, 5].map((i) => crossBar({ z: 0.808 + 0.014 * i, half: 0.0025, from: 0.768, to: 0.797, depth: -0.0005, thick: 0.006, rear: true, steps: 3 }))]);
  add("reflector", "lamp-rear", [crossBar({ z: (y) => 0.422 + 0.012 * (y - 0.64), half: 0.0125, from: 0.6, to: 0.8, depth: -0.002, thick: 0.015, rear: true, steps: 6 })]);
  const fin = roofZ(-1.1, 0);
  add("roof", "paint", [solid((x, y, z) => smax(Math.abs(y) - 0.028 * Math.sqrt(Math.max(0, 1 - sq((x + 1.08) / 0.09))) * (1 - 0.75 * (z - fin) / 0.05), z - fin - 0.052 - 0.5 * Math.min(0, -1.13 - x) - 0.4 * Math.min(0, x + 1.15), 0.01), [-1.2, -0.04, fin - 0.02], [-0.96, 0.04, fin + 0.07], 5)], { single: true });
}
