/** Drawn by ABK after the Mercedes-Benz S-Class (W223): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, ridge, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.6, -1.506];
export const WHEEL = {
  radius: 0.36, width: 0.25, track: [0.825, 0.825], z: 0.36, rim: 0.27,
  spokes: { count: 10, spread: [0.012, 0.042], width: [0.0085, 0.0075], dish: 0.022, bow: 0.006 },
};
export const SPEC = { partialCut: 1.94, plates: [0.345, 0.834], outline: [-2.66, 2.42, 0.96, 0.8, 1.42], lookAt: 0.69 };
export const BOX = { min: [-2.86, 0, 0.14], max: [2.56, 1.04, 1.58] };
export const LAMP_BOX = { min: [1.8, 0, 0.6], max: [2.56, 1.0, 0.9] };
export const MIRROR = { at: [0.6, 0.98, 1.09], half: [0.045, 0.092, 0.044], round: 0.042 };
export const CABIN = {
  seats: [[0.0, 0.38, 0.3], [-0.98, 0.38, 0.3]], seatZ: 0.62,
  dash: [0.3, 0.76, 0.16, 0.78, 0.37, 0.9], floor: [2.5, 0.78, 0.02, -0.42, 0.38, 0.78], bulkhead: [0.06, 0.74, 0.4, -1.58, 0.36, 0.8],
};

const deck = curve([[2.5, 0.735], [2.4, 0.79], [2.3, 0.832], [2.12, 0.888], [1.85, 0.948], [1.5, 1.003], [1.1, 1.046], [0.6, 1.062], [-0.6, 1.058], [-1.4, 1.072], [-1.9, 1.094], [-2.2, 1.09], [-2.4, 1.062], [-2.55, 1.014], [-2.75, 0.92]]);
const roofline = curve([[1.0, 1.2], [0.6, 1.334], [0.2, 1.428], [-0.15, 1.478], [-0.5, 1.5], [-0.75, 1.498], [-1.04, 1.464], [-1.45, 1.342], [-1.72, 1.212], [-2.0, 1.075]]);
/** Half width along the car, and what the flank adds to it at each height. */
const plan = curve([[2.5, 0.8], [2.2, 0.892], [1.9, 0.93], [1.5, 0.95], [0.8, 0.954], [-0.5, 0.955], [-1.4, 0.958], [-1.9, 0.94], [-2.3, 0.9], [-2.75, 0.82]]);
const flank = curve([[0.14, -0.085], [0.24, -0.052], [0.34, -0.024], [0.46, -0.002], [0.6, 0.002], [0.74, 0], [0.86, -0.004], [0.95, -0.016], [1.05, -0.045]]);
const crease = curve([[2.4, 0.76], [1.9, 0.852], [1.2, 0.918], [0.2, 0.945], [-1.0, 0.955], [-1.9, 0.955], [-2.6, 0.94]]);

const prow = curve([[0.12, 2.42], [0.22, 2.454], [0.32, 2.468], [0.45, 2.47], [0.58, 2.463], [0.7, 2.444], [0.8, 2.418], [0.9, 2.375]]);
const stern = curve([[0.2, -2.6], [0.3, -2.655], [0.38, -2.69], [0.46, -2.705], [0.54, -2.706], [0.6, -2.702], [0.66, -2.693], [0.73, -2.68], [0.8, -2.665], [0.87, -2.653], [0.95, -2.654], [1.0, -2.637], [1.08, -2.56]], 0.05);
/** An outline with its corners cut round. */
const round = (p, n = 3) => (n ? round(p.flatMap(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; return [[a + (c - a) / 4, b + (d - b) / 4], [c - (c - a) / 4, d - (d - b) / 4]]; }), n - 1) : p);
/** The hollow in the boot lid that the plate sits in. */
const BOWL = round([[-0.6, 0.912], [0.44, 0.912], [0.41, 0.835], [0.335, 0.758], [0.17, 0.737], [-0.6, 0.735]]);
/** The boot lid: wide between the lamps, drawn in to a round-cornered foot that sits back behind the bumper's shelf. */
const lidSide = curve([[0.62, 0.36], [0.68, 0.41], [0.74, 0.475], [0.83, 0.575], [0.95, 0.648], [1.05, 0.65], [1.2, 0.65]]);
const hatch = (ay, z) => smax(ay - lidSide(z), 0.662 - z, 0.09);
const nose = (ay, z) => {
  const a = sq(ay / 0.94);
  return prow(z) - 0.12 * a - 0.15 * a * a - 0.09 * a ** 4;
};
const tail = (ay, z) => {
  const a = sq(ay / 0.94);
  return stern(z) + 0.09 * a + 0.13 * a * a + 0.12 * a ** 4 - ridge(z - 0.6, 0.004, 0.07, 0.02) + (z > 0.64 && z < 0.96 ? 0.03 * ss(0.034, -0.046, polygon2(ay, z, BOWL)) + 0.01 * ss(0.03, -0.045, hatch(ay, z)) * ss(0.78, 0.68, z) : 0);
};
const LAMP = round([[0.51, 0.7], [0.522, 0.722], [0.64, 0.755], [0.76, 0.785], [0.885, 0.806], [0.96, 0.794], [0.96, 0.765], [0.905, 0.708], [0.865, 0.668], [0.8, 0.636], [0.67, 0.628], [0.552, 0.668]], 1);
/** The lamps run back round the corner to a point on the wing. */
const lampEnd = (z) => 1.94 + 0.55 * Math.max(0, 0.8 - z) + 9 * sq(Math.max(0, 0.8 - z));
const lampDepth = (ay, z) => 0.05 + Math.max(0, nose(ay, z) - lampEnd(z) - 0.05) * ss(0.7, 0.86, ay);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP) - 0.003, nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** Broad grille with round shoulders, drawn in towards its foot, inside a bright frame. */
const FRAME = round([[-0.3, 0.768], [0.3, 0.765], [0.41, 0.754], [0.462, 0.722], [0.476, 0.675], [0.462, 0.605], [0.41, 0.53], [0.33, 0.474], [0.22, 0.443], [0.1, 0.434], [-0.3, 0.433]], 2);
const frame = (ay, z) => polygon2(ay, z, FRAME);
/** One low intake from side to side, each end framed by a bright bow. */
const INTAKE = round([[-0.3, 0.405], [0.34, 0.405], [0.43, 0.448], [0.62, 0.468], [0.84, 0.476], [0.885, 0.4], [0.87, 0.29], [0.76, 0.262], [0.5, 0.262], [0.34, 0.24], [-0.3, 0.24]]);
const intake = (ay, z) => polygon2(ay, z, INTAKE);
/** Blades that start in a point beside the plate and end in another on the wing, under a bright strip. */
const TAIL_LAMP = [[0.275, 0.93], [0.6, 0.944], [1.2, 0.95], [1.2, 0.905], [0.86, 0.872], [0.77, 0.832], [0.704, 0.815], [0.62, 0.825], [0.45, 0.88]];
const lampRear = (x, ay, z) => Math.max(polygon2(ay, z, TAIL_LAMP), x + 2.27 + 3 * Math.abs(z - 0.912));
const PIPE = round([[0.4, 0.408], [0.425, 0.417], [0.62, 0.416], [0.69, 0.401], [0.735, 0.374], [0.742, 0.353], [0.72, 0.341], [0.53, 0.341], [0.48, 0.35], [0.42, 0.386]], 1);
const lid = (ay, z) => hatch(ay, z) < 0;
const exhaust = (ay, z) => polygon2(ay, z, PIPE);
/** Lower edge of the painted rear bumper: a bright line runs along it. */
const skirt = (ay) => 0.442 - 0.08 * ss(0.67, 0.84, ay);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.402, inner: 0.52, power: 2.05, doorGap: 0.075 },
  side(x, z, r) {
    const mid = ss(1.18, 0.95, x) * ss(-1.08, -0.85, x);
    let w = plan(x) + flank(z) + ridge(z - crease(x), 0.007, 0.05, 0.02) * ss(2.35, 1.7, x) * ss(-2.6, -2.0, x);
    // A low line rises along the doors.
    w += ridge(z - 0.465 + 0.062 * x, 0.008, 0.06, 0.016) * ss(1.45, 0.6, x) * ss(-1.35, -0.7, x);
    // The sill stands out under the doors.
    w += 0.026 * mid * (1 - ss(0.25, 0.33, z));
    return w + 0.01 * (1 - ss(0.4, 0.56, r)) * ss(0.24, 0.4, z);
  },
  top: (x, ay) => deck(x) - 0.08 * sq(ay / 0.88) + ridge(ay - 0.72 + 0.13 * (x - 1.1), 0.012, 0.1, 0.025) * ss(-0.8, 0.8, x),
  shoulder: 0.055,
  nose, tail, noseRound: 0.06, tailRound: 0.035,
  floor: (x) => 0.175 + 0.02 * ss(2.0, 2.4, x) + 0.11 * ss(-2.1, -2.7, x),
  cabinFrom: 0.9, midX: -0.35, cowl: 1.0,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.98);
    let w = 0.88 - 0.36 * t - 0.3 * sq(t);
    if (x < -0.8) w -= 0.075 * sq(-0.8 - x);
    if (x > 0.3) w -= 0.05 * sq(x - 0.3);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.7),
  windscreen: screen([1.392, 0.955], [0.22, 1.425], 0.17, 0.82),
  rearScreen: screen([-2.253, 0.96], [-1.2, 1.432], 0.13, 0.77),
  dlo: round([[0.8, 0.997], [0.62, 1.1], [0.42, 1.216], [0.25, 1.3], [0.08, 1.356], [-0.12, 1.39], [-0.4, 1.407], [-0.65, 1.402], [-0.88, 1.378], [-1.08, 1.33], [-1.25, 1.256], [-1.38, 1.166], [-1.47, 1.076], [-1.505, 1.032], [-1.485, 1.024], [-0.4, 1.006]], 2),
  brightFrame: true, trimWidth: 0.013,
  pillars: [[-0.345, 1.2, -0.06, 0.042], [-1.08, 1.16, 0.0, 0.012]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.02 - 0.08 * sq(ay / 0.88) - z, z - 1.412 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z) => smax(ay - 0.5 - 0.36 * (1.4 - z), Math.max(1.1 - 0.08 * sq(ay / 0.88) - z, z - 1.405 + 0.05 * sq(ay / 0.6)), 0.05),
  rearFrame: () => null,
  quarterAbove: (x, z) => x < 0.15 && z < roofline(x) - 0.05 - 0.06 * ss(-0.15, 0.12, x),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.008 },
    { name: "mesh-slats", shape: frame, depth: 0.05, round: 0.006 },
    { name: "mesh-slats", shape: intake, depth: 0.05, round: 0.01 },
    { name: "mask", shape: exhaust, depth: 0.09, round: 0.006, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -2.0 && lampRear(x, ay, z) < 0) return "lamp-rear";
    if (x < -2.3 && z < 0.93 && lid(ay, z)) return "boot";
    if (x > 1.9 && z < 0.2) return "trim";
    if (x < -2.3 && z < skirt(ay) - 0.17 * ss(0.78, 0.83, ay)) return "trim";
    if (Math.abs(x) < 1.15 && z < 0.236 && z > 0.214) return "bright-sill";
    // The door edges bow out towards the middle of the car's height.
    if (Math.abs(x + 0.25) < 0.09 && z > 0.3 && z < 1.03) return x > -0.24 - 0.3 * sq(z - 0.6) ? "front-doors" : "rear-doors";
    if (x > 0.7 && x < 0.9 && z > 0.3 && ay > 0.7) return x > 0.85 - (z > 0.65 ? 0.72 : 0.4) * sq(z - 0.65) ? "front-fenders" : "front-doors";
    return null;
  },
  doors: [0.86, -0.24, -1.48],
  doorLean: 0.02,
  bonnetSide: curve([[2.4, 0.5], [2.27, 0.74], [2.12, 0.874], [1.95, 0.896], [1.64, 0.906], [1.3, 0.892], [1.1, 0.872], [0.95, 0.82]]),
  bonnetFront: (ay) => 2.392 - 0.06 * sq(ay / 0.5),
  bonnetBack: (ay) => 1.22 - 0.17 * sq(ay / 0.82),
  bumperFront: (x, ay) => (ay < 0.74 ? 1 : 0.787 - 0.42 * Math.max(0, 1.94 - x)),
  bumperRear: (x) => (x < -1.6 ? 0.715 + 0.197 * ss(-1.84, -2.3, x) : 0),
  bootLid: (x, ay, z) => x < -1.9 && lid(ay, z),
  rocker: () => 0.3,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, solid, crossBar, projectors, plates, frontX, rearX, sideY, roofZ, THREE }) {
  const along = (at, pts) => pts.map(([y, z]) => [at(y, z), y, z]);
  // A bright frame, three pairs of louvres and an upright in the middle.
  add("grille", "silver", [
    tube(along(frontX, [...FRAME.filter(([y]) => y > -0.1)].sort((a, b) => Math.atan2(b[1] - 0.6, b[0]) - Math.atan2(a[1] - 0.6, a[0]))), 0.0115, 90, 10),
    ...[[0.69, 0.462], [0.61, 0.45], [0.528, 0.395]].flatMap(([z, to]) => [0.0085, -0.0085].map((d) => crossBar({ z: z + d, half: 0.0032, to, depth: 0.012, thick: 0.024 }))),
    box(0.02, 0.012, 0.33, frontX(0, 0.6) - 0.012, 0, 0.6),
  ]);
  // A bright bow round each end of the intake, joined along its foot.
  add("intake-bow", "silver", [tube(along(frontX, [...INTAKE.filter(([y, z]) => y > 0 && (z < 0.35 || y > 0.45)), [0, 0.24]]), 0.0085, 90, 8)]);
  const bar = crossBar({ z: (y) => 0.711 + 0.25 * (y - 0.54), half: 0.0055, from: 0.535, to: 0.893, depth: 0.012, thick: 0.01 }), halo = bar.userData.path;
  // The halo of the bar lies flat: ended before the corner and set back, it stays inside the car.
  halo.points = halo.points.slice(0, -11).map(([x, y, z]) => [x - 0.028, y, z]);
  add("lamp-bar", "led", [bar, tube(along((y, z) => frontX(y, z) - 0.013, [[0.542, 0.705], [0.56, 0.69], [0.575, 0.674]]), 0.004, 8, 6)]);
  add("lamp-brow", "silver", [crossBar({ z: (y) => 0.645 + 0.75 * sq(y - 0.72), half: 0.0095, from: 0.585, to: 0.86, depth: 0.026, thick: 0.02 })]);
  projectors([[0.63, 0.695], [0.735, 0.712], [0.83, 0.728]], { size: [0.045, 0.06, 0.036], lens: 0.0135, depth: 0.038 });
  // Handles flush with the door: a bright rim round a painted face.
  ["front-doors", "rear-doors"].forEach((door, i) => {
    const x = [-0.03, -1.17][i], z = [0.878, 0.892][i], y = sideY(x, z), lean = Math.atan((sideY(x, z + 0.01) - sideY(x, z - 0.01)) / 0.02);
    const pill = (long, high, proud) => solid((a, b, c) => smax(rbox2(a, c, 0, 0, long, high, high), Math.abs(b) - proud, 0.002), [-0.13, -0.008, -0.026], [0.13, 0.008, 0.026], 4).rotateX(-lean).translate(x, y, z);
    add("handle-gap", "trim", [pill(0.123, 0.0215, 0.0015)], { ao: 1 });
    add("handles", "chrome", [pill(0.12, 0.0185, 0.0035)], { ao: 1 });
    add(door, "paint", [pill(0.113, 0.0115, 0.0055)], { ao: 1 });
  });
  plates();
  // Mirrors: a drop of painted steel over a black foot, open at the back round the glass.
  const drop = (a, b, c) => smax((Math.hypot(a / (a > 0 ? 0.12 : 0.17), b / 0.105, c / 0.07) - 1) * 0.07, -a - 0.055 - 0.15 * b, 0.012);
  const cap = (lower) => solid((a, b, c) => smax(smax(drop(a, b, c), -Math.max(drop(a * 0.5 - 0.02, b * 1.13, c * 1.16), a + 0.03), 0.004), lower * (c + 0.022), 0.003), [-0.08, -0.12, -0.08], [0.13, 0.12, 0.08], 6).translate(0.6, 0.97, 1.09);
  add("mirrors", "paint", [cap(-1)], { ao: 1 });
  add("mirror-arm", "trim", [cap(1), tube([[0.66, 0.84, 1.0], [0.65, 0.89, 1.01], [0.63, 0.95, 1.04]], 0.022, 10, 8)]);
  add("wiper", "trim", [tube([[1.12, 0.05, 1.075], [1.06, 0.3, 1.092], [0.94, 0.62, 1.112]], 0.006, 16, 6)]);
  add("tail-line", "silver", [crossBar({ z: (y) => 0.94 + 0.016 * ss(0.2, 0.6, y), half: 0.0125, to: 0.85, depth: -0.002, thick: 0.014, rear: true, steps: 40 })]);
  // Three red bars a side that follow the glass round the corner.
  add("tail-light", "led-red", [[0.921, -0.015, 0.42, 0.872, 0.0055], [0.886, 0.03, 0.53, 0.862, 0.0045], [0.848, 0.07, 0.64, 0.81, 0.004]].map(([z, slope, from, to, r]) => tube(along(rearX, Array.from({ length: 9 }, (_, i) => [from + ((to - from) * i) / 8, z + (slope * (to - from) * i) / 8])), r, 32, 8)));
  // The backs of the tail lights, or they show through the side windows.
  add("tail-back", "trim", [0.45, 0.55, 0.65, 0.745, 0.825].map((y) => box(0.006, 0.112, 0.11, 0, 0, 0).rotateZ(-Math.atan((rearX(y + 0.04, 0.88) - rearX(y - 0.04, 0.88)) / 0.08)).translate(rearX(y, 0.88) + 0.022, y, 0.88)));
  add("exhaust", "silver", [tube(along(rearX, [...PIPE, PIPE[0]]), 0.0085, 80, 8), crossBar({ z: (y) => skirt(y) + 0.003, half: 0.009, to: 0.79, depth: -0.003, thick: 0.016, rear: true, steps: 40 })]);
  add("diffuser", "trim", [0.09, 0.2, 0.31].map((y) => box(0.06, 0.007, 0.1, rearX(y, 0.36) - 0.002, y, 0.352)));
  // Bright lines at the foot of the doors and on the bumper behind the wheel.
  add("side-line", "silver", [[0.835, -0.235, 0.335], [-0.265, -0.965, 0.335], [-1.975, -2.33, 0.43]].map(([a, b, z]) => tube(Array.from({ length: 9 }, (_, i) => a + ((b - a) * i) / 8).map((x) => [x, sideY(x, z) - 0.0015, z]), 0.0065, 32, 8)));
  // The fuel flap, on the right only.
  const flap = Array.from({ length: 41 }, (_, i) => { const t = (i * Math.PI) / 20, c = Math.cos(t), s = Math.sin(t); return [-1.8 + 0.092 * Math.sign(c) * Math.sqrt(Math.abs(c)), 0.925 + 0.07 * Math.sign(s) * Math.sqrt(Math.abs(s))]; });
  add("fuel-flap", "trim", [tube(flap.map(([x, z]) => [x, 0.0004 - sideY(x, z), z]), 0.0014, 80, 4)], { single: true });
  add("reflector", "lamp-rear", [crossBar({ z: 0.612, half: 0.011, from: 0.45, to: 0.72, depth: 0, thick: 0.012, rear: true, steps: 8 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.026, 0.05, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.1, 0, roofZ(-1.1, 0) + 0.018)]);
}
