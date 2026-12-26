/** Drawn by ABK after the Ford Mustang (S650): its proportions and layout, without badges. */
import { rbox2, polygon2, smax, smin } from "./mesher.mjs";
import { curve, makeCar, PAINT as ALL, ridge, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.42, -1.3];
export const WHEEL = {
  radius: 0.348, width: 0.27, track: [0.8, 0.815], z: 0.348, rim: 0.262,
  spokes: { count: 5, spread: [0.015, 0.062], width: [0.0155, 0.0115], dish: 0.036, bow: 0.008, tone: "dark" },
};
export const SPEC = { partialCut: 1.82, plates: [0.43, 0.622], outline: [-2.4, 2.31, 0.96, 0.76, 1.24], lookAt: 0.65 };
export const BOX = { min: [-2.6, 0, 0.12], max: [2.5, 1.04, 1.5] };
export const LAMP_BOX = { min: [1.7, 0, 0.56], max: [2.5, 1.0, 0.88] };
export const MIRROR = { at: [0.5, 0.977, 1.05], half: [0.045, 0.092, 0.048], round: 0.045 };
export const CABIN = {
  seats: [[-0.22, 0.36, 0.28]], seatZ: 0.54,
  dash: [0.3, 0.74, 0.16, 0.52, 0.37, 0.84], floor: [1.9, 0.74, 0.02, -0.3, 0.37, 0.75], bulkhead: [0.06, 0.72, 0.44, -1.1, 0.36, 0.76],
};

const deck = curve([[2.42, 0.748], [2.25, 0.81], [2.0, 0.882], [1.7, 0.945], [1.42, 0.986], [1.1, 1.018], [0.7, 1.032], [-0.4, 1.03], [-1.1, 1.036], [-1.6, 1.05], [-1.95, 1.044], [-2.2, 1.018], [-2.45, 0.994]]);
const roofline = curve([[0.6, 1.17], [0.25, 1.31], [0.0, 1.373], [-0.29, 1.397], [-0.58, 1.394], [-0.87, 1.366], [-1.16, 1.312], [-1.46, 1.226], [-1.7, 1.142], [-2.0, 1.03]]);
/** Half width along the car, wider over the wheels, and what the flank adds to it at each height. */
const plan = curve([[2.3, 0.6], [2.2, 0.695], [2.12, 0.76], [2.04, 0.818], [1.96, 0.862], [1.88, 0.893], [1.8, 0.912], [1.6, 0.93], [1.42, 0.938], [0.9, 0.922], [0.3, 0.905], [-0.3, 0.9], [-0.65, 0.9], [-1.0, 0.916], [-1.35, 0.932], [-1.7, 0.926], [-2.1, 0.881], [-2.5, 0.796]]);
const flank = curve([[0.12, -0.09], [0.2, -0.05], [0.3, -0.022], [0.42, -0.007], [0.56, 0], [0.7, 0], [0.8, -0.008], [0.88, -0.028], [0.96, -0.064], [1.04, -0.125]]);
const wing = curve([[2.1, 0.755], [1.8, 0.8], [1.5, 0.845], [1.1, 0.866], [0.6, 0.869], [0, 0.866], [-0.7, 0.864]]);
const haunch = curve([[-0.6, 0.86], [-0.85, 0.9], [-1.15, 0.938], [-1.5, 0.952], [-1.9, 0.945], [-2.3, 0.92]]);
const hip = (x) => 0.008 * Math.exp(-sq((x - 1.4) / 0.55)) + 0.04 * Math.exp(-sq((x + 1.45) / 0.6));

const prow = curve([[0.12, 2.29], [0.2, 2.342], [0.3, 2.35], [0.4, 2.344], [0.5, 2.328], [0.62, 2.332], [0.71, 2.35], [0.77, 2.352], [0.84, 2.31], [0.92, 2.2]]);
const stern = curve([[0.14, -2.28], [0.24, -2.34], [0.34, -2.4], [0.44, -2.452], [0.52, -2.466], [0.6, -2.462], [0.68, -2.458], [0.745, -2.452], [0.785, -2.41], [0.825, -2.39], [0.89, -2.386], [0.94, -2.396], [0.972, -2.424], [1.0, -2.45], [1.08, -2.452]], 0.022);
/** The corners fall well back, into the wheel arches: past the edge of the grille `plan` draws them. */
const drop = (ay, a = sq(ay / 0.93)) => 0.08 * a + 0.2 * a * a + 0.36 * a ** 4;
/** The hollow in the bumper that the plate sits in. */
const plate = (ay, z) => polygon2(ay, z, [[-1, 0.7], [0.27, 0.7], [0.345, 0.66], [0.44, 0.6], [0.41, 0.575], [0.3, 0.53], [-1, 0.53]]);
const nose = (ay, z) => prow(z) - drop(smin(ay, 0.8, 0.08));
const tail = (ay, z) => {
  const a = sq(ay / 0.95);
  return stern(z) + 0.06 * a + 0.09 * a * a + 0.12 * a ** 4 + (z > 0.5 && z < 0.75 ? 0.03 * ss(0.022, -0.02, plate(ay, z)) : 0);
};
/** An outline with its corners cut round. */
const round = (p, n = 2) => (n ? round(p.flatMap(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return [[a + (c - a) / 4, b + (d - b) / 4], [c - (c - a) / 4, d - (d - b) / 4]]; }), n - 1) : p);
/** Slim lamps that rise to a point at the wing. */
const LAMP = [[0.535, 0.707], [0.66, 0.727], [0.78, 0.742], [0.905, 0.757], [0.893, 0.724], [0.862, 0.688], [0.81, 0.657], [0.7, 0.632], [0.585, 0.615], [0.555, 0.625]];
const lampDepth = (ay) => 0.05 + 0.03 * ss(0.5, 0.65, ay) + drop(ay) - drop(smin(ay, 0.8, 0.08));
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y)) - x);
/** The grille: a black hexagon with a broad mesh in the middle and a slanted slot at each end. */
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.728], [0.495, 0.712], [0.59, 0.525], [0.5, 0.437], [-1, 0.437]]);
const middle = (ay, z) => polygon2(ay, z, [[-1, 0.714], [0.325, 0.704], [0.368, 0.52], [-1, 0.516]]) + 0.004;
const slit = (ay, z) => polygon2(ay, z, [[0.39, 0.701], [0.483, 0.698], [0.563, 0.54], [0.535, 0.505], [0.425, 0.505]]) + 0.004;
const mouth = (ay, z) => polygon2(ay, z, [[-1, 0.392], [0.41, 0.39], [0.485, 0.27], [-1, 0.262]]);
/** Corner intakes: a deep black surround cut away towards the middle, honeycomb at its foot. */
const pocket = (ay, z) => polygon2(ay, z, [[0.815, 0.505], [0.72, 0.505], [0.56, 0.388], [0.59, 0.284], [0.81, 0.284], [0.855, 0.37]]);
const comb = (ay, z) => polygon2(ay, z, [[0.805, 0.425], [0.72, 0.425], [0.582, 0.372], [0.61, 0.302], [0.798, 0.302]]) + 0.003;
/** Three upright bars a side, each bent outwards near the top, in a black panel under the lip. */
const panel = (ay, z) => polygon2(ay, z, [[0.51, 0.984], [0.55, 0.938], [0.512, 0.812], [0.81, 0.815], [0.845, 0.86], [0.872, 0.9], [0.84, 0.934], [0.79, 0.955], [0.7, 0.984]]);
const lean = (z) => -0.62 * Math.abs(z - 0.912);
const lampRear = (ay, z) => Math.max(Math.min(...[0.635, 0.722, 0.808].map((c) => Math.abs(ay - c - lean(z)) - 0.032)), panel(ay, z) + 0.008);
/** Black lower bumper: a dip in the middle, high under the lamps, then down round the corner to the wheel. */
const corner = curve([[-2.5, 0.605], [-2.36, 0.595], [-2.29, 0.555], [-2.23, 0.47], [-2.16, 0.39], [-2.05, 0.33], [-1.9, 0.285], [-1.6, 0.215]]);
const diffuser = (x, ay) => corner(x) - 0.055 * ss(0.44, 0.31, ay);
const scoop = (x, ay) => rbox2(x, ay, 1.9, 0, 0.105, 0.275 - 0.15 * (x - 1.9), 0.02);

const crown = (x, ay) => deck(x) - (0.055 + 0.02 * ss(1.6, 2.2, x) - 0.024 * ss(-1.7, -2.3, x)) * sq(ay / 0.86) + hip(x) * ss(0.4, 0.8, ay) + ridge(ay - 0.5 + 0.09 * (x - 1.1), 0.012, 0.09, 0.032) * ss(-0.4, 0.8, x);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.388, inner: 0.49, power: 2.05, trim: 0.01 },
  side(x, z) {
    let w = plan(x) + flank(z);
    w += ridge(z - wing(x), 0.01, 0.055, 0.02) * ss(-0.62, 0.1, x) * ss(2.0, 1.6, x);
    // The haunch springs from a hollow behind the door.
    w += ridge(z - haunch(x), 0.015, 0.06, 0.02) * ss(-0.6, -1.05, x) * ss(-2.4, -2.0, x);
    w += 0.026 * ss(0.15 + 0.45 * ss(0.6, 1, z), 0, x + 0.8 + 0.22 * (z - 0.35) + 0.15 * ss(0.6, 1, z)) * ss(0.22, 0.4, z);
    w -= 0.012 * Math.exp(-sq((x + 0.66) / 0.14) - sq((z - 0.7) / 0.17));
    // The door is drawn in between the wheels and the sill stands out below it.
    w -= 0.026 * Math.exp(-sq((x + 0.15) / 0.6) - sq((z - 0.55) / 0.17));
    w += ss(1.02, 0.8, x) * ss(-0.9, -0.7, x) * (0.022 * (1 - ss(0.23, 0.32, z)) + 0.022 * (1 - ss(0.195, 0.225, z)));
    return w;
  },
  top: (x, ay) => crown(x, ay) - 0.022 * (1 - ss(-0.026, -0.002, scoop(x, ay))),
  shoulder: (x) => 0.075 - 0.02 * ss(1.5, 2.1, x) - 0.03 * ss(-1.9, -2.3, x),
  nose, tail, noseRound: 0.026, tailRound: 0.03,
  floor: (x) => 0.15 + 0.015 * ss(1.95, 2.35, x) + 0.09 * ss(-1.75, -2.35, x),
  cabinFrom: 0.72, midX: -0.3, cowl: 0.99,
  cabinSide(x, z) {
    // It keeps its lean below the belt, so it leaves the door without a groove.
    const t = z - 0.97;
    let w = 0.835 - 0.46 * t - (t > 0 ? 0.32 : 3) * sq(t);
    if (x < -0.6) w -= 0.1 * sq(-0.6 - x);
    if (x > 0.1) w -= 0.05 * sq(x - 0.1);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.65),
  roofRound: 0.085,
  windscreen: screen([1.26, 0.9], [0.18, 1.358], 0.19, 0.8),
  rearScreen: screen([-2.24, 0.93], [-0.9, 1.372], 0.1, 0.7),
  rearRound: 0.09,
  join: 0.05,
  dlo: round([[0.62, 0.984], [0.36, 1.096], [0.16, 1.196], [0.02, 1.254], [-0.12, 1.284], [-0.3, 1.293], [-0.5, 1.283], [-0.72, 1.255], [-0.95, 1.218], [-1.165, 1.174], [-1.178, 1.16], [-1.06, 1.107], [-0.92, 1.06], [-0.76, 1.018], [-0.62, 0.99], [-0.3, 0.98]]),
  trimWidth: 0.012,
  pillars: [[-0.645, 1.12, -0.22, 0.024]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 0.985 - 0.055 * sq(ay / 0.86) - z, z - 1.336 + 0.05 * sq(ay / 0.58)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.075), 1.1 - 0.05 * sq(ay / 0.86) - z, z - 1.322 + 0.05 * sq(ay / 0.58)),
  rearFrame: () => null,
  quarterAbove: (x, z) => x < 0.1 && z < roofline(x) - 0.045 - 0.07 * ss(-0.3, 0.02, x),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.005 },
    { name: "mesh-honey", shape: middle, depth: 0.07, round: 0.006 },
    { name: "mesh-honey", shape: slit, depth: 0.07, round: 0.006 },
    { name: "trim", shape: grille, depth: 0.028, round: 0.007 },
    { name: "mesh-honey", shape: mouth, depth: 0.07, round: 0.01 },
    { name: "mesh-honey", shape: comb, depth: 0.07, round: 0.006 },
    { name: "trim", shape: pocket, depth: 0.04, round: 0.008, reach: 0.08 },
  ],
  detail(x, ay, z) {
    if (x < -2.05) {
      const under = z < crown(x, ay) - 0.024;
      if (under && lampRear(ay, z) < 0) return "lamp-rear";
      if (under && panel(ay, z) < 0 && x < -2.16 - 0.5 * Math.abs(z - 0.905)) return "gloss";
      if (ay < 0.64 && z > 0.7 && lid(ay, z)) return "boot";
      if (ay < 0.56 && z > 0.7) return "rear-bumper";
    }
    if (x > 1.75 && z < 0.2) return "trim";
    if (x > 2 && ay < 0.76 && z > 0.47 && z < 0.78 - 0.058 * ss(0.4, 0.66, ay) && Math.min(polygon2(ay, z, LAMP) - 0.006, grille(ay, z) - 0.0076, pocket(ay, z) - 0.009) > 0) return "front-bumper";
    // Mesh only on the floor of an opening, not up its walls.
    const net = Math.min(middle(ay, z), slit(ay, z), mouth(ay, z), comb(ay, z));
    if (x > 1.9 && net < 0.007 && (net > -0.008 || x > nose(ay, z) - 0.06)) return "trim";
    if (x < -1.6 && z < diffuser(x, ay)) return "trim";
    if (Math.abs(x) < 1.05 && z < 0.212) return "trim";
    if (z > 0.8 && scoop(x, ay) < 0) return "trim";
    // A slot in the corner, just ahead of the wheel.
    if (x > 1.8 && ay > 0.8 && rbox2(x + 0.16 * (z - 0.46), z, 1.895, 0.46, 0.011, 0.062, 0.008) < 0) return "gloss";
    // The door's back edge sweeps forward to the sill.
    if (x < -0.2 && x > -0.75 && z > 0.285 && z < 0.96) return x > -0.67 + 0.26 * ss(0.62, 0.26, z) ? "front-doors" : "rear-quarters";
    return null;
  },
  doors: [0.72, -0.67, undefined],
  doorLean: 0.1,
  handles: [[-0.46, 0.79]],
  bonnetSide: curve([[2.35, 0.66], [2.2, 0.7], [2.0, 0.745], [1.8, 0.775], [1.5, 0.8], [1.2, 0.815], [0.9, 0.828], [0.7, 0.835]]),
  bonnetFront: () => 9,
  bonnetBack: (ay) => 1.09 - 0.19 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.6 ? 1 : Math.min(0.66 + 0.29 * (ay - 0.6), 0.68 + 0.4 * (x - 1.6))),
  bumperRear: (x) => (x < -1.45 ? Math.min(0.905, 0.58 - 0.55 * (x + 1.55)) : 0),
  bootLid: (x, ay, z) => x < -1.66 + 0.1 * sq(ay / 0.6) && ay < 0.7 - 0.06 * ss(-1.88, -2.05, x) - 0.06 * ss(-1.8, -1.6, x) && lid(ay, z),
  rocker: () => 0.285,
});
function lid(ay, z) { return z > 0.755 + 0.055 * sq(ay / 0.51) && ay < 0.56 + 0.24 * ss(0.96, 1, z); }
export const { body, skin, label } = car;

export function fittings({ add, tube, box, solid, crossBar, projectors, handles, plates, rearX, sideY, roofZ, THREE }) {
  add("splitter", "trim", [crossBar({ z: (y) => 0.183 + 0.03 * ss(0.62, 0.86, y), half: 0.012, to: 0.9, depth: -0.022, thick: 0.05, steps: 44 })]);
  // A lit shelf at the foot of each slot beside the mesh.
  add("slot-foot", "satin", [crossBar({ z: (y) => 0.516 + 0.1 * sq(y - 0.43), half: 0.007, from: 0.432, to: 0.535, depth: 0.026, thick: 0.03, steps: 8 })]);
  // Each lamp: three units, a bar of light over each and a bright foot under it.
  const eye = [0.575, 0.67, 0.765], rise = (v) => 0.694 + 0.12 * (v - 0.575);
  const bars = eye.map((y) => crossBar({ z: rise, half: 0.0072, from: y, to: y + 0.089, depth: 0.022, thick: 0.012, steps: 5 }));
  // Their halos lie flat: set back, and the outer one cut short, they stay inside the car.
  bars.forEach(({ userData: { path } }, i) => { path.points = path.points.slice(0, i < 2 ? 9 : 2).map(([x, y, z]) => [x - 0.026, y, z]); });
  add("lamp-bar", "led", bars);
  add("lamp-foot", "silver", eye.map((y) => crossBar({ z: (v) => rise(v) - 0.038, half: 0.004, from: y + 0.004, to: y + 0.085, depth: 0.02, thick: 0.012, steps: 5 })));
  projectors(eye.map((y) => [y + 0.046, rise(y) - 0.022]), { size: [0.042, 0.03, 0.03], lens: 0.012, depth: 0.056 });
  handles([-0.46], 0.79);
  plates();
  // A light in each upright bar of the tail, bent like the glass over it.
  add("tail-light", "led-red", [0.635, 0.722, 0.808].map((c) => tube([0.838, 0.866, 0.894, 0.915, 0.929, 0.943].map((z) => [rearX(c + lean(z), z) - 0.003, c + lean(z), z]), 0.0075, 24, 8)));
  add("rear-band", "satin", [crossBar({ z: (y) => diffuser(rearX(y, 0.55), y) - 0.044, half: 0.036, to: 0.88, depth: -0.008, thick: 0.02, rear: true, steps: 52 })]);
  // Under the band: a lip with four fins, and a red reflector over each pair of tips.
  add("diffuser", "trim", [crossBar({ z: 0.268, half: 0.012, to: 0.42, depth: -0.012, thick: 0.03, rear: true, steps: 16 }), ...[0.1, 0.28].map((y) => box(0.07, 0.008, 0.17, rearX(y, 0.35) - 0.005, y, 0.352))]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.4, half: 0.008, from: 0.51, to: 0.7, depth: -0.004, thick: 0.012, rear: true, steps: 8 })]);
  // The fuel flap, on the left only.
  const flap = Array.from({ length: 33 }, (_, i) => [-1.66 + 0.088 * Math.cos((i * Math.PI) / 16), 0.845 + 0.088 * Math.sin((i * Math.PI) / 16)]);
  add("fuel-flap", "trim", [tube(flap.map(([x, z]) => [x, sideY(x, z) - 0.0004, z]), 0.0014, 64, 4)], { single: true });
  add("scoop", "trim", [1.845, 1.9, 1.955].map((x) => box(0.042, 0.25, 0.006, 0, 0, 0).rotateY(0.3).translate(x, 0.125, roofZ(x, 0.1) + 0.012)));
  add("scoop-rim", "trim", [tube([[1.795, 0], [1.795, 0.27], [1.802, 0.284], [1.81, 0.287], [1.992, 0.26], [2.004, 0.252], [2.007, 0.24], [2.007, 0]].map(([x, y]) => [x, y, roofZ(x, y) - 0.001]), 0.0065, 60, 8)]);
  // Mirrors: a painted cap on a black foot, open at the back round the glass.
  const cap = (a, b, c, s) => smax((Math.pow(Math.abs(a / (a > 0 ? 0.1 : 0.2)) ** 2.6 + Math.abs(b / 0.108) ** 3 + Math.abs((c + 0.01 * s) / 0.062) ** 2.6, 1 / 2.7) - 1) * 0.06, -a - 0.06 - 0.12 * b, 0.01);
  const shell = (lower) => solid((a, b, c) => smax(smax(cap(a, b, c, 0), -Math.max(cap(a * 0.5 - 0.02, b * 1.12, c * 1.18, 0), a + 0.03), 0.004), lower * (c + 0.036), 0.003), [-0.09, -0.12, -0.07], [0.11, 0.12, 0.07], 6).translate(0.5, 0.965, 1.05);
  add("mirrors", "paint", [shell(-1)], { ao: 1 });
  add("mirror-arm", "trim", [shell(1), tube([[0.56, 0.8, 0.985], [0.55, 0.86, 0.99], [0.53, 0.94, 1.01]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.0, 0.05, 1.018], [0.945, 0.3, 1.03], [0.8, 0.62, 1.056]], 0.006, 16, 6)]);
  // The backs of the tail lights, or they show through the windscreen.
  add("tail-back", "trim", [0.62, 0.705, 0.785].map((y) => box(0.006, 0.09, 0.11, 0, 0, 0).rotateZ(-Math.atan((rearX(y + 0.04, 0.88) - rearX(y - 0.04, 0.88)) / 0.08)).translate(rearX(y, 0.89) + 0.02, y, 0.885)));
  // Exhaust tips with a rolled lip, dark inside.
  const tip = [], bore = [];
  for (const y of [0.53, 0.645]) {
    const turned = (pts) => new THREE.LatheGeometry(pts.map(([r, a]) => new THREE.Vector2(r, a)), 36).rotateZ(Math.PI / 2).translate(rearX(y, 0.29) - 0.03, y, 0.288);
    tip.push(turned([[0.049, -0.12], [0.052, -0.012], [0.0515, -0.003], [0.049, 0], [0.0445, 0], [0.042, -0.003], [0.0412, -0.022]]));
    bore.push(turned([[0.0412, -0.022], [0.04, -0.075], [0, -0.075]]));
  }
  add("exhaust", "silver", tip);
  add("exhaust-bore", "trim", bore);
  add("antenna", "trim", [new THREE.ConeGeometry(0.024, 0.045, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-0.8, 0, roofZ(-0.8, 0) + 0.016)]);
}
