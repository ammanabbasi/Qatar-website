/** Drawn by ABK after the Chevrolet Corvette (C8): its proportions and layout, without badges. */
import { polygon2, smax, smin } from "./mesher.mjs";
import { clamp, curve, makeCar, PAINT as ALL, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.4, -1.32];
export const WHEEL = {
  radius: 0.34, width: 0.285, track: [0.802, 0.805], z: 0.34, rim: 0.268,
  spokes: { count: 5, spread: [0.042, 0.022], width: [0.0145, 0.011], dish: 0.03, tone: "dark" },
};
export const SPEC = { partialCut: 1.78, plates: [0.37, 0.7], outline: [-2.22, 2.41, 0.97, 0.66, 1.0], lookAt: 0.57 };
export const BOX = { min: [-2.46, 0, 0.09], max: [2.54, 1.06, 1.34] };
export const LAMP_BOX = { min: [1.5, 0, 0.5], max: [2.4, 1.04, 0.9] };
export const MIRROR = { at: [0.63, 0.985, 0.935], half: [0.062, 0.108, 0.055], round: 0.04 };
export const CABIN = {
  seats: [[0.0, 0.37, 0.28]], seatZ: 0.42,
  dash: [0.3, 0.74, 0.14, 0.62, 0.37, 0.74], floor: [1.7, 0.74, 0.02, 0, 0.37, 0.73], bulkhead: [0.06, 0.72, 0.42, -0.58, 0.36, 0.7],
};

/** Long lines. The bonnet is measured back from the curve of the nose, so its middle and its wings start together at the lip. */
const middle = curve([[2.54, 0.42], [2.44, 0.492], [2.36, 0.555], [2.28, 0.602], [2.15, 0.658], [2.0, 0.705], [1.7, 0.778], [1.4, 0.832], [1.2, 0.857], [0.9, 0.87]], 0.05);
const crest = curve([[2.54, 0.45], [2.44, 0.525], [2.3, 0.64], [2.2, 0.722], [2.11, 0.783], [2.0, 0.825], [1.8, 0.848], [1.4, 0.846], [1.1, 0.843]], 0.06);
const back = curve([[1.3, 0.84], [0.8, 0.848], [0.5, 0.863], [0.2, 0.888], [-0.1, 0.918], [-0.32, 0.944], [-0.7, 0.962], [-1.3, 0.965], [-1.8, 0.952], [-2.3, 0.947]], 0.1);
const flank = curve([[2.3, 0.85], [2.0, 0.905], [1.7, 0.95], [1.4, 0.96], [1.0, 0.937], [0.6, 0.914], [0.2, 0.908], [-0.2, 0.922], [-0.5, 0.943], [-0.8, 0.957], [-1.3, 0.966], [-1.7, 0.955], [-2.0, 0.925], [-2.3, 0.88]], 0.1);
const shoulder = curve([[2.2, 0.62], [1.9, 0.67], [1.4, 0.72], [0.9, 0.68], [0.3, 0.675], [0, 0.685], [-0.7, 0.73], [-1.3, 0.765], [-2.2, 0.775]], 0.1);
const roofline = curve([[0.7, 1.1], [0.43, 1.195], [0.2, 1.228], [0, 1.234], [-0.3, 1.215], [-0.6, 1.17], [-0.9, 1.115], [-1.2, 1.057], [-1.5, 0.998], [-1.75, 0.932], [-1.95, 0.85], [-2.12, 0.74]], 0.08);

const plan = (ay) => { const a = sq(ay / 0.95); return 0.58 * a - 0.09 * a ** 4; };
const plate = (ay, z) => polygon2(ay, z, [[-1, 0.826], [0.3, 0.826], [0.34, 0.745], [0.285, 0.625], [-1, 0.625]]);
const nose = (ay, z) => 2.44 - plan(ay) - 0.9 * smax(0, z - 0.54, 0.08) - (0.1 + 0.36 * ss(0.65, 0.3, ay)) * smax(0, 0.46 - z, 0.06);
const tail = (ay, z) => {
  const a = sq(ay / 0.92);
  // Above the black lower part the panel steps in, the plate sits in a hollow of its own and the lid ends in a lip.
  return -2.15 + 0.2 * a + 0.045 * ss(0.5, 0.6, z) * ss(0.1, 0.6, ay) - 0.055 * ss(0.82, 0.94, z) + 0.03 * ss(0.018, -0.03, plate(ay, z)) + 0.9 * sq(Math.max(0, 0.42 - z));
};
/** Long blades swept back over the wings. */
const LAMP = [[0.454, 0.61], [0.6, 0.684], [0.72, 0.742], [0.836, 0.79], [0.9, 0.798], [0.965, 0.785], [0.87, 0.716], [0.76, 0.665], [0.6, 0.626]];
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP) - 0.003, 1.685 - x);
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.483], [0.423, 0.479], [0.53, 0.3], [0.386, 0.242], [-1, 0.235]]);
const corner = (ay, z) => polygon2(ay, z, [[0.56, 0.475], [0.8, 0.503], [0.862, 0.497], [0.905, 0.268], [0.692, 0.27], [0.553, 0.415]]);
/** Rear lamps reach round the corner to a point: past it they are measured along the side. */
const lampRear = (x, ay, z) => polygon2(Math.min(ay, 0.9) + Math.max(0, x + 1.94), z, [[1.13, 0.85], [0.855, 0.898], [0.396, 0.863], [0.42, 0.815], [0.385, 0.757], [0.885, 0.774]]);
/** Two bold red ticks in each. */
const CHECKS = [[[0.89, 0.838], [0.868, 0.858], [0.83, 0.812], [0.665, 0.805], [0.65, 0.776], [0.855, 0.785]], [[0.635, 0.828], [0.612, 0.85], [0.575, 0.803], [0.43, 0.797], [0.415, 0.768], [0.598, 0.776]]];
const vent = (ay, z) => polygon2(ay, z, [[0.855, 0.728], [0.687, 0.72], [0.64, 0.6], [0.868, 0.556]]);
const pocket = (ay, z) => polygon2(ay, z, [[0.55, 0.408], [0.88, 0.408], [0.872, 0.262], [0.59, 0.262]]);
const diffuser = (ay, z) => polygon2(ay, z, [[-1, 0.4], [0.49, 0.4], [0.37, 0.24], [-1, 0.24]]);
/** The boomerang that feeds the engine, and the same with the dark mouth of the duct in front of its elbow. */
const BLADE = [[-0.2, 0.775], [0.017, 0.812], [-0.2, 0.802], [-0.38, 0.783], [-0.49, 0.758], [-0.59, 0.7], [-0.755, 0.552], [-0.542, 0.44]];
const blade = (x, z) => polygon2(x, z, [...BLADE, [-0.572, 0.545], [-0.535, 0.605], [-0.46, 0.674], [-0.35, 0.735]]);
const mouth = (x, z) => polygon2(x, z, [...BLADE, [-0.515, 0.49], [-0.508, 0.55], [-0.475, 0.613], [-0.41, 0.68], [-0.32, 0.737]]);
const doorFront = curve([[0.2, 0.915], [0.3, 0.945], [0.45, 0.965], [0.6, 0.96], [0.72, 0.915], [0.843, 0.825], [0.95, 0.75]], 0.02);
const doorRear = curve([[0.2, 0.12], [0.213, 0.05], [0.24, -0.08], [0.3, -0.22], [0.42, -0.355], [0.55, -0.42], [0.66, -0.44], [0.79, -0.41], [0.947, -0.322], [1.05, -0.3]], 0.015);
const glassTop = curve([[0.87, 0.842], [0.7, 0.925], [0.55, 1.0], [0.4, 1.065], [0.25, 1.11], [0.1, 1.136], [-0.1, 1.146], [-0.35, 1.125], [-0.6, 1.075]], 0.04);
const glassLow = curve([[0.87, 0.84], [0.5, 0.86], [0.2, 0.885], [-0.1, 0.917], [-0.32, 0.947], [-0.47, 0.99], [-0.6, 1.07]], 0.02);
/** The lid takes in the whole fast back, down to the foot of the haunches. */
const lidSide = curve([[-0.4, 0.71], [-0.8, 0.745], [-1.3, 0.78], [-2.1, 0.8]]);
const lid = (x, ay, z) => x < -0.36 && ay < lidSide(x) && z > 0.9;
const along = Array.from({ length: 22 }, (_, i) => 0.86 - 1.46 * (i / 21));

/** The bonnet: a raised middle that widens from the nose to the screen, a soft hollow beside it, then the wings. */
const dome = curve([[2.4, 0.11], [2.16, 0.18], [1.94, 0.2], [1.78, 0.215], [1.6, 0.255], [1.4, 0.32], [1.2, 0.4]], 0.06);
const top = (x, ay) => {
  const p = plan(ay), m = middle(x + 0.8 * p);
  const front = m + (crest(x + p) - m) * ss(0.35, 0.8, ay) - 0.1 * smax(0, ay - dome(x), 0.02) * ss(2.42, 2.2, x) * ss(0.9, 1.6, x) * ss(0.8, 0.35, ay);
  return front + (back(x) - front) * ss(1.15, 0.7, x);
};
const roof = (x, ay) => roofline(x) - 0.05 * sq(ay / 0.56);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.378, inner: 0.47, power: 2.0, trim: 0.008 },
  side(x, z, r) {
    const u = smax(0, z - shoulder(x), 0.02 + 0.13 * ss(-0.2, -0.8, x));
    let w = flank(x) - (4.6 * u * u) / (1 + 1.2 * u) - 0.25 * sq(Math.max(0, 0.4 - z));
    // The door is hollowed out below its shoulder and comes back to a ledge that leads into the blade.
    const low = 0.4 - 0.05 * x, deep = low + 0.05 + 0.085 * Math.max(0, 0.95 - x), high = shoulder(x) + 0.02;
    const up = (z - low) / (deep - low), t = smax(0, smin((high - z) / (high - deep), up * (1.3 - 0.3 * up), 0.2), 0.06);
    w -= 0.073 * t * clamp((0.95 - x) / 1.35, 0, 1) * ss(-0.62, -0.52, x) * ss(0, 0.065, blade(x, z));
    return w + 0.012 * (1 - ss(0.36, 0.64, r)) * ss(0.24, 0.5, z);
  },
  top,
  shoulder: 0.05,
  nose, tail, noseRound: 0.03, tailRound: 0.035,
  floor: (x) => 0.13 + 0.09 * ss(-1.75, -2.2, x),
  cabinFrom: 0.78, midX: -0.25, cowl: 0.866,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.84);
    return 0.787 - 0.68 * t - 0.25 * t * t - 0.21 * smax(0, -0.35 - x, 0.2);
  },
  roof,
  roofRound: 0.07,
  windscreen: screen([1.25, 0.85], [0.43, 1.195], 0.223, 0.79),
  rearScreen: (x, y, z) => (z - roof(x, Math.abs(y))) / 2,
  rearRound: 0.004,
  join: 0.03,
  spoiler(x, y, z) {
    const ay = Math.abs(y), end = ss(0.68, 0.84, ay);
    const h = 0.958 + 0.05 * ss(0.24, 0.38, ay) - 0.06 * ss(0.7, 0.82, ay);
    return smax(smax(Math.abs(z - h) - 0.009, Math.abs(x + 2.15 - 0.24 * sq(ay / 0.92) - 0.06 * end) - 0.06 - 0.05 * end, 0.012), ay - 0.815, 0.012);
  },
  dlo: [...along.map((x) => [x, glassTop(x)]), ...along.toReversed().map((x) => [x, glassLow(x)])],
  trimWidth: 0.008,
  pillars: [[-0.335, 1.035, -0.14, 0.011], [0.78, 0.88, 0, 0.055]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.03), 0.862 - z, z - 1.182 + 0.035 * sq(ay / 0.56)),
  // The glass over the engine, between two long vents.
  rearGlass: (x, ay) => polygon2(x, ay, [[-0.65, -1], [-0.65, 0.375], [-1.27, 0.27], [-1.33, -1]]) - 0.01,
  rearFrame: (x, ay) => (polygon2(x, ay, [[-0.58, -1], [-0.58, 0.43], [-1.19, 0.43], [-1.34, 0.3], [-1.38, -1]]) < 0.01 ? "trim" : null),
  quarterAbove: () => false,
  openings: [
    { name: "mask", shape: (ay, z) => lampShape(ay, z) - 0.006, depth: (ay, z) => Math.min(0.13, nose(ay, z) - 1.695), round: 0.006, lip: 0.005 },
    { name: "mask", shape: grille, depth: 0.06, round: 0.01 },
    { name: "mask", shape: corner, depth: 0.05, round: 0.01, reach: 0.2 },
    { name: "mask", shape: vent, depth: 0.035, round: 0.008, rear: true },
    { name: "mask", shape: pocket, depth: 0.05, round: 0.01, rear: true },
    { name: "trim", shape: diffuser, depth: 0.03, round: 0.01, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.6 && lampRear(x, ay, z) < 0) return Math.min(...CHECKS.map((c) => polygon2(ay, z, c))) < 0 ? "lamp-rear" : "gloss";
    if (x < -1.7 && z < 0.503 + 0.05 * ss(0.44, 0.29, ay) && x < -1.755 - 0.8 * (z - 0.225) && vent(ay, z) > 0 && pocket(ay, z) > 0.01) return "trim";
    if ((x > 1.7 || Math.abs(x) < 1.02) && z < 0.16) return "trim";
    // Black below the middle of the grille, down to the splitter.
    if (x > 1.9 && z < 0.27 && ay < 0.495 - 0.45 * z) return "trim";
    if (ay > 0.7 && x < 0.1 && x > -0.8 && mouth(x, z) < 0) return "trim";
    if (x < -0.52 && lid(x, ay, z)) return "boot";
    if (Math.abs(x) < 1.1 && z > 0.214) {
      if (x > doorFront(z)) return "front-fenders";
      if (x < doorRear(z)) return "rear-quarters";
    }
    return null;
  },
  doors: [1.02, -1, undefined],
  doorLean: 0,
  bonnetSide: curve([[2.2, 0.34], [2.06, 0.415], [1.83, 0.53], [1.55, 0.63], [1.15, 0.755]]),
  bonnetFront: (ay) => 2.19 - 0.6 * sq(ay),
  bonnetBack: (ay) => 1.27 - 0.24 * sq(ay / 0.79),
  bumperFront: (x) => 0.7 + 4 * (x - 1.7),
  bumperRear: (x) => (x < -1.4 ? 0.7 + 0.95 * (-1.5 - x) : 0),
  bootLid: lid,
  rocker: (x) => 0.214 + 0.14 * ss(-0.2, -0.6, x),
});
export const { body, skin, label } = car;

export function fittings({ add, tube, solid, crossBar, projectors, plates, frontX, rearX, roofZ, sideY, THREE }) {
  const onLamp = ([y, z], depth = 0.012) => [frontX(y, z) - depth, y, z];
  add("lamp-bar", "led", [tube([[0.51, 0.626], [0.6, 0.674], [0.72, 0.731], [0.815, 0.773]].map((p) => onLamp(p)), 0.0045, 24, 6), tube([[0.822, 0.772], [0.79, 0.735], [0.765, 0.686]].map((p) => onLamp(p)), 0.0045, 12, 6)]);
  projectors([[0.66, 0.672], [0.73, 0.7]], { size: [0.05, 0.05, 0.034], lens: 0.0135, depth: 0.06 });
  add("grille", "gloss", [0.28, 0.32, 0.36, 0.4, 0.44].map((z) => crossBar({ z, half: 0.004, to: 0.41 + 0.55 * (0.479 - z), depth: 0.04, thick: 0.02 })));
  add("grille-corner", "satin", [0.3, 0.332, 0.364, 0.396].map((z) => crossBar({ z, half: 0.004, from: 0.67 - (z - 0.28) * 0.7, to: 0.93 - 0.3 * (z - 0.28), depth: 0.03, thick: 0.02, steps: 10 })));
  add("corner-blade", "trim", [crossBar({ z: (y) => 0.428 + 0.06 * (y - 0.56), half: 0.011, from: 0.555, to: 0.868, depth: 0.004, thick: 0.04, steps: 14 })]);
  add("splitter", "trim", [crossBar({ z: 0.155, half: 0.011, to: 0.905, depth: -0.02, thick: 0.1, steps: 30 })]);
  add("tail-bar", "led-red", [
    [[0.878, 0.844], [0.85, 0.804], [0.82, 0.798], [0.665, 0.79]],
    [[0.622, 0.836], [0.594, 0.796], [0.565, 0.789], [0.43, 0.782]],
  ].map((run) => tube(run.map(([y, z]) => [rearX(y, z) + 0.001, y, z]), 0.006, 28, 8)));
  add("lamp-clear", "satin", [[0.69, 0.79], [0.46, 0.555]].map(([from, to]) => crossBar({ z: (y) => 0.843 + 0.075 * (y - 0.5), half: 0.011, from, to, depth: 0.002, thick: 0.02, rear: true, steps: 6 })));
  add("brake-light", "lamp-rear", [crossBar({ z: 0.898, half: 0.007, to: 0.25, depth: 0.002, thick: 0.02, rear: true, steps: 12 })]);
  add("vent-slats", "satin", [0.59, 0.622, 0.654, 0.686].map((z) => crossBar({ z, half: 0.0035, from: 0.66 + Math.max(0, 0.6 - z), to: 0.872, depth: 0.008, thick: 0.02, rear: true, steps: 8 })));
  plates();
  add("hatch-slats", "satin", Array.from({ length: 7 }, (_, i) => -0.76 - 0.065 * i).map((x) => tube([0.4 + 0.17 * (x + 0.65), 0.415].map((y, k) => [x + 0.02 * k, y, roofZ(x + 0.02 * k, y) + 0.001]), 0.0035, 2, 5)));
  add("mirror-arm", "trim", [tube([[0.74, 0.8, 0.86], [0.7, 0.87, 0.876], [0.65, 0.95, 0.9]], 0.016, 10, 8)]);
  add("wiper", "trim", [tube([[1.17, 0.05, 0.885], [1.1, 0.35, 0.9], [0.98, 0.62, 0.925]], 0.006, 16, 6)]);
  const pipe = (y) => {
    const x = rearX(y, 0.335) + 0.042;
    const hole = (b, c) => smax(Math.abs(b) - 0.05, Math.abs(c) - 0.038, 0.03);
    return [solid((a, b, c) => smax(Math.abs(hole(b, c)) - 0.004, Math.abs(a) - 0.045, 0.004), [-0.055, -0.065, -0.055], [0.055, 0.065, 0.055], 4).translate(x, y, 0.335), x];
  };
  const pipes = [0.818, 0.7].map(pipe);
  add("exhaust", "chrome", pipes.map((p) => p[0]));
  add("exhaust-inside", "mask", pipes.map((p, i) => new THREE.PlaneGeometry(0.09, 0.066).rotateY(-Math.PI / 2).rotateX(Math.PI / 2).translate(p[1] - 0.02, [0.818, 0.7][i], 0.335)), { ao: 0.2 });
  // The fuel flap sits on the left only.
  const flap = Array.from({ length: 33 }, (_, i) => { const a = (i * Math.PI) / 16, fx = -0.69 + 0.05 * Math.cos(a), fz = 0.85 + 0.047 * Math.sin(a); return [fx, sideY(fx, fz) + 0.0002, fz]; });
  add("fuel-flap", "trim", [tube(flap, 0.0013, 48, 5)], { single: true });
}
