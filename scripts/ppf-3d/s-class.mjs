/** Drawn by ABK after the Mercedes-Benz S-Class (W223): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.6, -1.506];
export const WHEEL = {
  radius: 0.36, width: 0.25, track: [0.82, 0.82], z: 0.36, rim: 0.262,
  spokes: { count: 5, spread: [0.034, 0.09], width: [0.017, 0.02], dish: 0.022 },
};
export const SPEC = { partialCut: 1.94, plates: [0.355, 0.775], outline: [-2.66, 2.42, 0.96, 0.84, 1.42], lookAt: 0.69 };
export const BOX = { min: [-2.86, 0, 0.14], max: [2.56, 1.04, 1.58] };
export const LAMP_BOX = { min: [1.8, 0, 0.62], max: [2.56, 1.0, 0.86] };
export const MIRROR = { at: [0.8, 1.02, 1.075], half: [0.06, 0.112, 0.062], round: 0.05 };
export const CABIN = {
  seats: [[0.05, 0.38, 0.28], [-0.98, 0.38, 0.28]], seatZ: 0.62,
  dash: [0.3, 0.76, 0.16, 0.8, 0.37, 0.88], floor: [2.5, 0.78, 0.02, -0.42, 0.38, 0.78], bulkhead: [0.06, 0.74, 0.4, -1.58, 0.36, 0.8],
};

const deck = curve([[2.48, 0.8], [2.34, 0.852], [2.05, 0.908], [1.6, 0.958], [1.1, 0.998], [0.4, 1.01], [-0.6, 1.02], [-1.4, 1.05], [-2.0, 1.085], [-2.45, 1.07], [-2.75, 1.045]]);
const roofline = curve([[1.0, 1.37], [0.6, 1.452], [0.15, 1.494], [-0.25, 1.503], [-0.85, 1.476], [-1.4, 1.388], [-1.9, 1.262]]);
const crease = (x) => 0.86 - 0.01 * x;

const nose = (ay, z) => {
  const a = ay / 0.94;
  return 2.465 - 0.1 * a * a - 0.2 * a ** 4 - (z > 0.6 ? 0.13 * (z - 0.6) + 0.7 * sq(z - 0.6) : 0) - (z < 0.32 ? 0.7 * sq(0.32 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.94;
  return -2.715 + 0.07 * a * a + 0.17 * a ** 4 + 0.04 * ss(0.6, 0.7, z) + 0.05 * Math.max(0, z - 0.75) + (z < 0.42 ? 1.1 * sq(0.42 - z) : 0);
};
const LAMP = [[0.485, 0.722], [0.56, 0.762], [0.74, 0.795], [0.9, 0.815], [0.935, 0.79], [0.91, 0.715], [0.78, 0.69], [0.58, 0.692]];
const lampDepth = (ay, z) => 0.045 + 0.18 * ss(0.8, 0.92, ay);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP) - 0.004, nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** Upright grille with cut corners inside a broad bright frame. */
const FRAME = [[-1, 0.818], [0.33, 0.818], [0.4, 0.785], [0.425, 0.7], [0.395, 0.56], [0.335, 0.465], [0.29, 0.448], [-1, 0.448]];
const frame = (ay, z) => polygon2(ay, z, FRAME);
const lower = (ay, z) => polygon2(ay, z, [[-1, 0.395], [0.44, 0.395], [0.52, 0.31], [0.49, 0.25], [-1, 0.25]]);
const corner = (ay, z) => polygon2(ay, z, [[0.62, 0.462], [0.86, 0.475], [0.905, 0.38], [0.895, 0.268], [0.66, 0.258], [0.6, 0.33]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.775, 0.3, 0.075, 0.03);
/** Wedges that narrow towards the plate, under a bright strip. */
const TAIL_LAMP = [[0.36, 0.902], [1.2, 0.925], [1.2, 0.79], [0.74, 0.762], [0.56, 0.8], [0.36, 0.882]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);
const exhaust = (ay, z) => rbox2(ay - 0.4 * (z - 0.3), z, 0.69, 0.3, 0.115, 0.03, 0.02);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.41, inner: 0.52, power: 2.05, doorGap: 0.06 },
  side(x, z, r) {
    const up = z - crease(x);
    let w = 0.952 - smax(0.34 * up, -0.02 * up, 0.02);
    const mid = ss(1.2, 0.7, x) * ss(-1.1, -0.8, x);
    w -= 0.014 * mid * Math.exp(-sq((z - 0.56) / 0.14));
    if (z < 0.42) w -= 0.45 * sq(0.42 - z);
    if (x > 1.2) w -= 0.055 * sq(x - 1.2);
    if (x < -1.5) w -= 0.06 * sq(-1.5 - x);
    return w + 0.018 * (1 - ss(0.42, 0.6, r)) * ss(0.26, 0.42, z);
  },
  top: (x, ay) => deck(x) - (0.02 + 0.036 * ss(0.6, 1.7, Math.abs(x - 0.1))) * sq(ay / 0.88) + 0.01 * ss(0.3, 0.44, ay) * ss(1.1, 1.4, x),
  shoulder: 0.08,
  nose, tail, noseRound: 0.07, tailRound: 0.05,
  floor: (x) => 0.18 + 0.03 * ss(2.0, 2.4, x) + 0.07 * ss(-2.1, -2.7, x),
  cabinFrom: 0.86, midX: -0.35, cowl: 1.04,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.03);
    let w = 0.872 - 0.35 * t - 0.2 * sq(t);
    if (x < -0.9) w -= 0.085 * sq(-0.9 - x);
    if (x > 0.3) w -= 0.05 * sq(x - 0.3);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.72),
  windscreen: screen([1.24, 0.992], [0.33, 1.475], 0.17, 0.82),
  rearScreen: screen([-2.06, 1.09], [-1.1, 1.455], 0.13, 0.77),
  dlo: [[0.94, 1.022], [0.7, 1.15], [0.36, 1.312], [0.1, 1.388], [-0.25, 1.41], [-0.75, 1.388], [-1.12, 1.318], [-1.36, 1.21], [-1.5, 1.09], [-1.485, 1.056], [-0.4, 1.034]],
  brightFrame: true, trimWidth: 0.018,
  pillars: [[-0.18, 1.18, 0.06, 0.038], [-1.13, 1.16, 0.18, 0.012]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.028 - z, z - 1.44 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.108 - z, z - 1.415 + 0.04 * sq(ay / 0.6)),
  rearFrame: (x, ay, z) => (z < 1.118 && ay < 0.68 ? "trim" : null),
  quarterAbove: (x, z) => x < -1.08 && (x < -1.25 || z < 1.37),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.008 },
    { name: "mask", shape: (ay, z) => frame(ay, z) + 0.022, depth: 0.05, round: 0.008 },
    { name: "mask", shape: lower, depth: 0.06, round: 0.012 },
    { name: "mask", shape: corner, depth: 0.05, round: 0.012, reach: 0.075 },
    { name: "trim-plate", shape: plate, depth: 0.022, round: 0.014, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -2.05 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x > 2.2 && frame(ay, z) < 0 && frame(ay, z) > -0.02) return "bright-grille";
    if (x > 2.0 && z < 0.232) return z > 0.214 ? "bright-lip" : "trim";
    if (x < -2.3) {
      const e = exhaust(ay, z);
      if (e < 0) return e > -0.012 ? "bright-exhaust" : "trim";
      if (z > 0.342 && z < 0.356 && ay < 0.84) return "bright-tail";
      if (z < 0.3 && ay < 0.62) return "trim";
    }
    // Bright strip along the sill.
    if (x < 1.12 && x > -1.02 && z < 0.238 && z > 0.218) return "bright-sill";
    return null;
  },
  doors: [0.98, -0.18, -1.47],
  bonnetSide: (x) => 0.77 - 0.06 * sq((x - 1.05) / 1.3),
  bonnetFront: (ay) => 2.345 - 0.13 * sq(ay / 0.74),
  bonnetBack: (ay) => 1.29 - 0.17 * sq(ay / 0.82),
  bumperFront: (x, ay) => (ay < 0.74 ? 1 : 0.65 + 0.18 * (x - 1.86)),
  bumperRear: (x) => (x < -1.95 ? 0.68 + 0.06 * (-1.95 - x) : 0),
  bootLid: (x, ay, z) => x < -1.84 && ay < 0.68 && z > 0.66,
  rocker: () => 0.31,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, crossBar, projectors, handles, plates, frontX, roofZ, THREE }) {
  const wide = [[0.752, 0.38], [0.665, 0.38], [0.578, 0.36], [0.5, 0.315]];
  add("grille", "silver", [
    ...wide.flatMap(([z, to]) => [crossBar({ z: z + 0.007, half: 0.0045, to, depth: 0.012, thick: 0.02 }), crossBar({ z: z - 0.009, half: 0.0045, to, depth: 0.014, thick: 0.02 })]),
    box(0.02, 0.014, 0.33, frontX(0, 0.63) - 0.012, 0, 0.632),
  ]);
  add("grille-back", "satin", [0.782, 0.71, 0.622, 0.54, 0.475].map((z) => crossBar({ z, half: 0.0035, to: 0.3, depth: 0.028, thick: 0.02 })));
  add("intake", "satin", [0.29, 0.325, 0.36].map((z) => crossBar({ z, half: 0.0045, to: 0.44, depth: 0.03, thick: 0.02 })));
  add("bumper-bar", "silver", [crossBar({ z: 0.42, half: 0.0055, from: 0.64, to: 0.87, depth: 0.008, thick: 0.02 }), crossBar({ z: 0.332, half: 0.0055, from: 0.62, to: 0.885, depth: 0.008, thick: 0.02 })]);
  add("lamp-bar", "led", [crossBar({ z: (y) => 0.75 + 0.17 * (y - 0.56), half: 0.0045, from: 0.55, to: 0.89, depth: 0.01, thick: 0.01 })]);
  projectors([[0.62, 0.727], [0.72, 0.737], [0.82, 0.746]], { size: [0.045, 0.054, 0.034], lens: 0.0135, depth: 0.04 });
  handles([0.02, -1.0], (x) => 0.895 - 0.01 * x, "silver");
  plates();
  add("mirror-arm", "trim", [tube([[0.82, 0.86, 1.02], [0.815, 0.91, 1.02], [0.805, 0.98, 1.035]], 0.018, 10, 8)]);
  add("wiper", "trim", [tube([[1.15, 0.05, 1.04], [1.1, 0.3, 1.055], [1.0, 0.62, 1.075]], 0.006, 16, 6)]);
  add("tail-line", "silver", [crossBar({ z: 0.922, half: 0.008, to: 0.72, depth: -0.002, thick: 0.012, rear: true })]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.512, half: 0.011, from: 0.6, to: 0.79, depth: 0.0, thick: 0.012, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.026, 0.05, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.05, 0, roofZ(-1.05, 0) + 0.018)]);
}
