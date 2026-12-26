/** Drawn by ABK after the Toyota RAV4 (XA60): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.365, -1.325];
export const WHEEL = {
  radius: 0.372, width: 0.235, track: [0.798, 0.798], z: 0.372, rim: 0.262,
  spokes: { count: 5, spread: [0.035, 0.05], width: [0.0095, 0.0195], dish: 0.022 },
};
export const SPEC = { partialCut: 1.82, plates: [0.465, 0.945], outline: [-2.29, 2.27, 0.93, 1.02, 1.6], lookAt: 0.78 };
export const BOX = { min: [-2.48, 0, 0.18], max: [2.4, 1.02, 1.76] };
export const LAMP_BOX = { min: [1.5, 0, 0.74], max: [2.4, 0.98, 1.1] };
export const MIRROR = { at: [0.6, 1.0, 1.245], half: [0.068, 0.122, 0.076], round: 0.048 };
export const CABIN = {
  seats: [[-0.02, 0.37, 0.3], [-0.88, 0.37, 0.3]], seatZ: 0.8,
  dash: [0.3, 0.76, 0.16, 0.66, 0.38, 1.04], floor: [2.5, 0.78, 0.02, -0.5, 0.39, 0.78], bulkhead: [0.06, 0.74, 0.44, -1.6, 0.37, 0.96],
};

const deck = curve([[2.36, 0.94], [2.24, 1.004], [2.05, 1.058], [1.75, 1.104], [1.35, 1.142], [1.0, 1.168], [0.6, 1.18], [-0.4, 1.19], [-1.3, 1.215], [-2.0, 1.235], [-2.4, 1.24]], 0.05);
const roofline = curve([[0.6, 1.51], [0.3, 1.588], [0.05, 1.628], [-0.35, 1.651], [-0.75, 1.656], [-1.15, 1.646], [-1.5, 1.618], [-1.8, 1.578], [-2.1, 1.53]]);
const flank = curve([[0.2, 0.862], [0.3, 0.882], [0.42, 0.886], [0.6, 0.874], [0.8, 0.88], [0.95, 0.89], [1.04, 0.89], [1.11, 0.878], [1.17, 0.855], [1.26, 0.81]], 0.04);
const plan = curve([[2.6, -0.16], [2.2, -0.062], [1.9, -0.022], [1.6, -0.005], [1.3, 0], [-1.3, 0], [-1.6, -0.004], [-1.9, -0.018], [-2.2, -0.052], [-2.6, -0.13]], 0.09);
/** A prow over a thin black bar; at the back an upright tailgate over a deep bumper. */
const face = curve([[0.12, -0.12], [0.2, -0.03], [0.27, 0], [0.36, 0.002], [0.46, 0.002], [0.56, -0.011], [0.64, -0.02], [0.76, -0.021], [0.8, -0.015], [0.838, -0.002], [0.88, -0.016], [0.95, -0.053], [1.0, -0.08], [1.1, -0.14]], 0.02);
const back = curve([[0.25, 0.22], [0.34, 0.055], [0.41, 0.01], [0.5, 0], [0.6, 0.002], [0.665, 0.012], [0.73, 0.05], [0.88, 0.05], [1.04, 0.058], [1.12, 0.075], [1.17, 0.097], [1.25, 0.165], [1.36, 0.28]], 0.018);
const bow = (ay) => 0.05 * sq(ay / 0.9) + 0.15 * (ay / 0.9) ** 4;
const nose = (ay, z) => 2.29 + face(z) - 0.09 * sq(ay / 0.9) - 0.2 * (ay / 0.9) ** 4;
/** The tailgate is pressed in round the number plate. */
const plate = (ay, z) => polygon2(ay, z, [[-1, 1.018], [0.41, 1.018], [0.435, 0.87], [0.395, 0.828], [-1, 0.828]]);
const tail = (ay, z) => -2.31 + back(z) + bow(ay) + 0.016 * ss(0.014, -0.022, plate(ay, z));

/** Staggered rows of long hexagonal holes: the body is cut a little wide, a clean painted sheet lies over it. */
const CELLS = Array.from({ length: 14 }, (_, i) => i - 2).flatMap((row) => [0, 1, 2, 3].map((i) => [0.146 * i + (row % 2 ? 0 : 0.073), 0.722 - row * 0.0225]));
const punched = ([y, z]) => z < 0.73 && z > 0.51 && y < 0.5 - 0.35 * (0.722 - z);
const holes = (ay, z) => {
  let d = 1;
  if (ay < 0.6 && z > 0.48 && z < 0.76) for (const [y, h] of CELLS) if (punched([y, h])) d = Math.min(d, Math.max(Math.abs(z - h) - 0.0155, 0.675 * (Math.abs(ay - y) + 1.09 * Math.abs(z - h) - 0.0442)));
  return d;
};
/** Two arms reaching in from the corner, the lower one meeting the black bar under the prow. */
const LAMP = [[0.59, 0.972], [0.8, 0.996], [0.875, 1.034], [0.95, 1.06], [0.95, 0.94], [0.9, 0.872], [0.8, 0.83], [0.515, 0.772], [0.515, 0.82], [0.62, 0.838], [0.755, 0.864], [0.768, 0.938], [0.59, 0.936]];
const lampDepth = (ay, z) => 0.05 + 0.03 * ss(0.94, 0.97, z) + ss(0.835, 0.892, ay) * (0.05 + 0.3 * ss(0.89, 1.05, z));
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const intake = (ay, z) => polygon2(ay, z, [[-1, 0.468], [0.44, 0.468], [0.57, 0.338], [0.556, 0.324], [-1, 0.324]]);
const fog = (ay, z) => polygon2(ay, z, [[0.742, 0.705], [0.836, 0.7], [0.852, 0.56], [0.862, 0.478], [0.746, 0.468], [0.7, 0.52]]);
/** Across the tail and on round its corner. */
const round = (x, ay) => ay + Math.max(0, x + 2.17);
const HOUSE = [[-1, 1.04], [1.15, 1.034], [1.205, 1.068], [1.19, 1.085], [1.0, 1.2], [0.9, 1.3], [-1, 1.3]];
const RED = [[0.37, 1.076], [1.11, 1.072], [1.15, 1.082], [1.0, 1.168], [0.84, 1.172], [0.72, 1.15], [0.6, 1.124], [0.37, 1.112]];
/** Squared black cladding: over the wheels (measured outwards from the axle) and along the sill. */
const ARCH = [[0.51, 0.2], [0.505, 0.48], [0.368, 0.848], [0.28, 0.893], [-0.17, 0.893], [-0.29, 0.84], [-0.482, 0.49], [-0.49, 0.2]];
const SILL = [[0.95, 0.345], [0.8, 0.4], [-0.16, 0.472], [-0.44, 0.476], [-0.9, 0.32], [-0.9, 0.1], [0.95, 0.1]];
const cladding = (x, z) => Math.min(polygon2(x > 0 ? x - AXLES[0] : AXLES[1] - x, z, ARCH), polygon2(x, z, SILL));
const DLO = [[0.77, 1.172], [0.5, 1.362], [0.21, 1.508], [-0.03, 1.564], [-0.26, 1.576], [-0.74, 1.58], [-1.1, 1.576], [-1.3, 1.556], [-1.45, 1.486], [-1.6, 1.312], [-1.628, 1.264], [-1.6, 1.242], [-1.24, 1.208], [-0.35, 1.18]];
/** Where the roof floats over the flank, and the bonnet's edge: low on the fender, then over its crest to the foot of the windscreen. */
const float = (x) => 1.5 + 0.07 * (-1.44 - x);
const cowl = (ay) => 1.11 - 0.16 * sq(ay / 0.8), crest = (x) => 0.705 + 0.18 * ss(0.96, 1.34, x);
const hood = curve([[0.9, 1.08], [1.35, 1.07], [1.6, 1.054], [1.75, 1.03], [1.9, 0.965], [2.3, 0.955]], 0.03);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.436, inner: 0.52, power: 2.3, trim: 0.02, doorGap: 0.02 },
  side(x, z) {
    // The rear haunch folds out along a crease that drops forward through the rear door and melts into the shoulder.
    const d = -0.83 * (x + 0.5 + 0.67 * (z - 0.49)), out = 0.5 * (d + Math.hypot(d, 0.012 + 0.22 * ss(0.86, 1.1, z)));
    const haunch = 0.03 * (1 - Math.exp(-out / 0.2)) * (1 - ss(0.98, 1.19, z)) + 0.014 * ss(0.55, 1.0, x) * (1 - ss(0.9, 1.15, z));
    return flank(z) + plan(x) + haunch + 0.014 * ss(-0.002, -0.022, cladding(x, z));
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.88) + 0.014 * ss(0.85, 1.25, x) * (1 - ss(0.52, 0.64, ay)) + 0.1 * ss(-1.94, -2.08, x) * (1 - ss(0.68, 0.82, ay)),
  shoulder: 0.055,
  nose, tail, noseRound: 0.05, tailRound: 0.045,
  floor: (x) => 0.262 - 0.03 * ss(1.8, 2.2, x) + 0.1 * ss(-1.75, -2.25, x),
  cabinFrom: 1.08, midX: -0.5, cowl: 1.225,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.17);
    return 0.845 - 0.27 * t - 0.12 * sq(t) - 0.045 * Math.max(0, -0.9 - x) ** 3 - 0.05 * Math.max(0, x) ** 3;
  },
  roof: (x, ay) => roofline(x) - 0.04 * sq(ay / 0.7),
  roofRound: 0.065,
  windscreen: screen([1.06, 1.16], [0.225, 1.615], 0.15, 0.8),
  rearScreen: (x, y, z) => 0.81 * (bow(Math.abs(y)) - 2.215 - x + 0.36 * (z - 1.17 + Math.hypot(z - 1.17, 0.03)) + 12 * sq(Math.max(0, 1.17 - z))),
  rearRound: 0.045,
  spoiler(x, y, z) {
    const h = 0.012 + 0.022 * ss(-2.1, -1.8, x), top = roofline(x) - 0.04 * sq(y / 0.7) - 0.002 - 0.02 * ss(-1.9, -1.52, x);
    return smax(smax(Math.abs(z - top + h) - h, Math.abs(x + 1.8) - 0.29 + 0.07 * sq(y / 0.64), 0.012), Math.abs(y) - 0.655, 0.03);
  },
  dlo: DLO,
  trimWidth: 0.001,
  pillars: [[0.42, 1.4, -1.65, 0.03], [-0.3, 1.37, -0.16, 0.075], [-1.045, 1.39, 0.05, 0.009], [-1.165, 1.395, 0.405, 0.024]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 1.192 - z, z - 1.588 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.36, 0.7 - 0.2 * (z - 1.36), 0.189, 0.07), ay - (w - 0.05), z - roofline(x) + 0.036 + 0.04 * sq(ay / 0.7)),
  rearFrame: (x, ay, z) => (z > roofline(x) - 0.03 - 0.04 * sq(ay / 0.7) ? "roof" : "glass-panel"),
  quarterAbove: (x, z) => x < -1.2 && z < float(x),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: holes, depth: 0.035, round: 0.004, lip: 0.001, reach: 0.06 },
    { name: "mesh-slats", shape: intake, depth: 0.045, round: 0.008 },
    { name: "trim", shape: fog, depth: 0.018, round: 0.008, reach: 0.06 },
  ],
  detail(x, ay, z) {
    if (x < -1.7) {
      const u = round(x, ay);
      if (polygon2(u, z, RED) < 0) return "lamp-rear";
      if (polygon2(u, z, HOUSE) < 0) return "glass-panel";
      // Cladding climbs from the wheel to the bumper, which carries a silver plate.
      if (z < Math.min(0.692, 0.4 + 0.9 * (-1.79 - x))) return polygon2(u, z, [[-1, 0.612], [0.58, 0.612], [0.71, 0.48], [0.67, 0.385], [-1, 0.385]]) < 0 ? "bright-plate" : "trim";
      if (x < -1.95 && z < 1.04 && ay < 0.585 + 0.31 * (z - 0.65)) return "boot";
    }
    if (cladding(x, z) < 0 && ay > 0.7) return "trim";
    if (x > 1.7 && z < 0.315 + 0.025 * ss(0.6, 0.7, ay)) return ay < 0.62 - 0.5 * (0.315 - z) ? "bright-lip" : "trim";
    if (x > cowl(ay) && ay > 0.6 && ay < crest(x) && z > hood(x) && x < nose(ay, 0.966) && lampShape(ay, z, x) > (polygon2(ay, z, LAMP) > 0.0066 ? 0.0066 : 0.03)) return "bonnet";
    if (ay > 0.7 && x < 0.72 && x > -1.612 && z > 1.12 && polygon2(x, z, DLO) < 0.011) return "bright-belt";
    return null;
  },
  handles: [[-0.06, 0.99], [-1.02, 1.01]],
  doors: [0.9, -0.215, -1.235],
  doorLean: 0,
  bonnetSide: () => 0.7,
  bonnetFront: (ay) => nose(ay, 0.966),
  bonnetBack: cowl,
  bumperFront: (x, ay) => (ay < 0.77 ? 1.2 : x > 1.68 ? 0.88 + 0.25 * (x - 1.68) : 0),
  bumperRear: (x) => (x < -1.66 ? Math.min(1.03, 0.86 + 0.95 * (-1.66 - x)) : 0),
  bootLid: () => false,
  rocker: (x) => (x > -0.16 ? 0.522 - 0.075 * (x + 0.16) : 0.522),
});
export const { body, skin } = car;
/** Gloss black pillars, the bright strip under the side glass and the black joint under the floating roof. */
export const label = (x, y, z) => {
  const l = car.label(x, y, z), ay = Math.abs(y);
  if (z < 1.13 || l === "bright-belt") return l;
  if (l === "trim" && ay > 0.6 && (z < 1.2 ? x < 0.7 : x < 0.55 && Math.abs(x - 0.42 + 1.65 * (z - 1.4)) > 0.03) && x > -1.6 && polygon2(x, z, DLO) > -0.005) return z < 1.26 && x < 0.7 ? "bright-belt" : "glass-side";
  if (x < -1.4 && x > -1.86 && ay > 0.635 && (l === "roof" || l === "rear-quarters") && Math.abs(z - float(x)) < 0.016) return "gloss";
  if (x > 0.5 && z < 1.236 && (l === "roof" || (x > 0.69 && x < 1 && ay > 0.7 && z > 1.168 && !l.startsWith("glass")))) return "mask";
  return l === "trim" && (z > 1.24 || (ay > 0.7 && x < 0.86)) ? "gloss" : l;
};

export function fittings({ add, tube, crossBar, projectors, handles, plates, frontX, rearX, sideY, roofZ, THREE }) {
  const pos = [], nor = [], hex = (tip, flat, h) => [[tip, 0], [flat, h], [-flat, h], [-tip, 0], [-flat, -h], [flat, -h], [tip, 0]];
  for (const [cy, cz] of CELLS) {
    const [tile, rim] = [hex(0.0488, 0.0242, 0.0225), hex(0.0405, 0.0268, 0.0126)].map((h) => h.map(([a, b]) => [Math.max(0, cy + a), cz + b]));
    const put = ([a, b], back, n) => { const z = Math.min(0.755, Math.max(0.487, b)), y = Math.min(a, 0.55 - 0.35 * (0.722 - z)); pos.push(nose(y, z) + 0.002 - back, y, z); nor.push(...(n ?? [1, (nose(Math.abs(y - 0.01), z) - nose(y + 0.01, z)) / 0.02, (nose(y, z - 0.01) - nose(y, z + 0.01)) / 0.02])); };
    if (!punched([cy, cz])) for (let k = 0; k < 6; k++) for (const p of [tile[k], tile[k + 1], [cy, cz]]) put(p, 0);
    else for (let k = 0; k < 6; k++) {
      const [a, b, c, d] = [tile[k], tile[k + 1], rim[k + 1], rim[k]], inward = [0, c[1] - d[1], d[0] - c[0]].map((v) => -v / (Math.hypot(c[0] - d[0], c[1] - d[1]) || 1));
      for (const p of [a, b, d, b, c, d]) put(p, 0);
      if (c[0] + d[0] > 0) for (const [p, back] of [[d, 0], [c, 0], [c, 0.014], [d, 0], [c, 0.014], [d, 0.014]]) put(p, back, inward);
    }
  }
  const sheet = new THREE.BufferGeometry();
  for (const [name, list] of [["position", pos], ["normal", nor]]) sheet.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
  sheet.normalizeNormals();
  add("front-bumper", "paint", [sheet]);
  add("bar", "gloss", [crossBar({ z: 0.796, half: 0.026, to: 0.509, depth: 0, thick: 0.022 })]);
  const ribs = (n, zs, at) => Array.from({ length: n }, (_, i) => 0.012 + i * 0.024).map((y) => tube(zs.map((z) => [at(y, z), y, z]), 0.0032, 4, 4));
  add("skid-ribs", "gloss", ribs(24, [0.262, 0.28, 0.3], frontX));
  const arms = [
    crossBar({ z: (y) => 0.956 + 0.06 * (y - 0.6), half: 0.0065, from: 0.605, to: 0.71, depth: 0.01, thick: 0.01, steps: 6 }),
    crossBar({ z: (y) => 0.953 + 0.06 * (y - 0.6), half: 0.0105, from: 0.695, to: 0.882, depth: 0.01, thick: 0.01, steps: 10 }),
    crossBar({ z: (y) => 0.806 + 0.155 * (y - 0.53), half: 0.0095, from: 0.542, to: 0.862, depth: 0.014, thick: 0.01, steps: 16 }),
  ];
  // One halo along each arm, ending before the corner of the car.
  const [thin, upper, lower] = arms.map((g) => g.userData.path);
  upper.points = [...thin.points.filter((p) => p[1] < 0.695), ...upper.points].filter((p) => p[1] < 0.79);
  lower.points = lower.points.filter((p) => p[1] < 0.79);
  arms[0].userData.path = null;
  add("lamp-bar", "led", arms);
  // A fine line closes the two arms at the corner.
  add("lamp-line", "led", [tube([[0.884, 0.968], [0.878, 0.93], [0.868, 0.895], [0.855, 0.862]].map(([y, z]) => [frontX(y, z) - 0.012, y, z]), 0.0036, 10, 6)]);
  const badge = (g) => g.rotateY(-0.47).translate(frontX(0, 0.893) + 0.002, 0, 0.893);
  add("disc-front", "trim", [badge(new THREE.CylinderGeometry(0.034, 0.034, 0.01, 36).rotateZ(-Math.PI / 2))], { single: true });
  add("ring", "chrome", [badge(new THREE.TorusGeometry(0.034, 0.0042, 6, 36).rotateY(Math.PI / 2).translate(0.004, 0, 0))], { single: true });
  projectors([[0.815, 0.905]], { size: [0.045, 0.075, 0.062], lens: 0.019, depth: 0.05 });
  add("fog-slats", "satin", [0.6, 0.578, 0.556, 0.534, 0.512].map((z) => crossBar({ z, half: 0.007, from: 0.716 + 0.2 * Math.max(0, z - 0.52), to: 0.846 - 0.1 * (z - 0.5), depth: 0.008, thick: 0.012, steps: 6 })));
  // Red strokes that lean outwards more and more towards the corner.
  add("tail-comb", "led-red", Array.from({ length: 19 }, (_, i) => {
    const y = 0.382 + i * 0.0205, t = ss(0.5, 0.86, y), top = 1.104 + 0.046 * ss(0.58, 0.8, y);
    return tube([[y, 1.082], [y, 1.092], [y + 0.004 + 0.045 * t, top]].map(([a, z]) => [rearX(a, z) - 0.002, a, z]), 0.0052, 5, 5);
  }));
  add("sill-line", "gloss", [crossBar({ z: (y) => 1.17 + 0.034 * ss(0.64, 0.735, y), half: 0.0055, to: 0.72, depth: 0.001, thick: 0.01, rear: true, steps: 24 })]);
  add("brake-light", "lamp-rear", [crossBar({ z: 1.503, half: 0.006, to: 0.13, depth: -0.001, thick: 0.01, rear: true, steps: 4 })]);
  add("plate-ribs", "gloss", ribs(24, [0.395, 0.425, 0.455, 0.485], rearX));
  add("tail-clear", "silver", [crossBar({ z: 1.058, half: 0.006, from: 0.39, to: 0.84, depth: -0.001, thick: 0.01, rear: true, steps: 10 })]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.645, half: 0.012, from: 0.46, to: 0.64, depth: -0.002, thick: 0.015, rear: true, steps: 6 })]);
  handles([-0.06, -1.02], (x) => (x > -0.5 ? 0.99 : 1.01));
  plates();
  const y = 0.62, rail = [[-1.72, -0.03], [-1.6, -0.004], [-1.4, 0.012]];
  for (let x = -1.15; x < -0.1; x += 0.25) rail.push([x, 0.014]);
  rail.push([0.0, 0.01], [0.14, -0.008], [0.28, -0.045]);
  add("rails", "gloss", [tube(rail.map(([x, d]) => [x, y / 1.3, roofline(x) + d - 0.022]), 0.0125, 56, 10).scale(1, 1.3, 1)]);
  add("mirror-arm", "trim", [tube([[0.68, 0.83, 1.13], [0.67, 0.9, 1.14], [0.62, 0.98, 1.2]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.03, 0.05, 1.2], [0.98, 0.3, 1.218], [0.9, 0.62, 1.238]], 0.006, 16, 6)]);
  const glass = (y, z) => [rearX(y, z) - 0.012, y, z];
  add("wiper-rear", "gloss", [tube([glass(0.02, 1.215), glass(0.12, 1.232), glass(0.24, 1.238), glass(0.34, 1.236)], 0.009, 12, 6)], { single: true });
  const bend = (t) => Math.sign(t) * Math.abs(t) ** 0.35;
  const door = Array.from({ length: 41 }, (_, i) => [-1.56 + 0.112 * bend(Math.cos((i * Math.PI) / 20)), 1.1 + 0.076 * bend(Math.sin((i * Math.PI) / 20))]);
  add("fuel-door", "trim", [tube(door.map(([x, z]) => [x, sideY(x, z), z]), 0.0018, 80, 4)], { single: true });
  add("antenna", "gloss", [new THREE.SphereGeometry(1, 14, 9).scale(0.085, 0.017, 0.042).rotateY(0.3).translate(-1.6, 0, roofZ(-1.6, 0) + 0.012)]);
}
