/** Drawn by ABK after the Lexus ES (XZ10): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.445, -1.425];
export const WHEEL = {
  radius: 0.34, width: 0.235, track: [0.8, 0.8], z: 0.34, rim: 0.245,
  spokes: { count: 6, spread: [0.03, 0.062], width: [0.013, 0.013], dish: 0.022 },
};
export const SPEC = { partialCut: 1.83, plates: [0.5, 0.755], outline: [-2.48, 2.38, 0.94, 0.8, 1.36], lookAt: 0.66 };
export const BOX = { min: [-2.68, 0, 0.14], max: [2.54, 1.02, 1.52] };
export const LAMP_BOX = { min: [1.7, 0, 0.62], max: [2.54, 0.98, 0.9] };
export const MIRROR = { at: [0.72, 1.0, 1.045], half: [0.06, 0.112, 0.054], round: 0.034 };
export const CABIN = {
  seats: [[0.0, 0.36, 0.27], [-0.9, 0.36, 0.26]], seatZ: 0.6,
  dash: [0.3, 0.74, 0.16, 0.74, 0.37, 0.86], floor: [2.3, 0.76, 0.02, -0.4, 0.38, 0.76], bulkhead: [0.06, 0.72, 0.4, -1.45, 0.36, 0.78],
};

const deck = curve([[2.44, 0.79], [2.3, 0.83], [1.95, 0.884], [1.45, 0.93], [1.0, 0.962], [0.3, 0.972], [-0.6, 0.99], [-1.3, 1.015], [-1.9, 1.04], [-2.3, 1.035], [-2.56, 1.03]]);
const roofline = curve([[0.9, 1.32], [0.5, 1.402], [0.1, 1.44], [-0.25, 1.445], [-0.8, 1.41], [-1.3, 1.32], [-1.8, 1.195]]);
const crease = (x) => 0.835 - 0.012 * x;

const nose = (ay, z) => {
  const a = ay / 0.91;
  return 2.45 - 0.14 * a * a - 0.2 * a ** 4 - (z > 0.6 ? 0.14 * (z - 0.6) + 0.9 * sq(z - 0.6) : 0) - (z < 0.32 ? 0.8 * sq(0.32 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.91;
  return -2.535 + 0.07 * a * a + 0.16 * a ** 4 + 0.055 * ss(0.6, 0.68, z) - 0.06 * ss(0.88, 1.02, z) + (z < 0.4 ? 1.2 * sq(0.4 - z) : 0);
};
const LAMP = [[0.47, 0.71], [0.56, 0.762], [0.74, 0.822], [0.9, 0.85], [0.935, 0.825], [0.9, 0.748], [0.74, 0.722], [0.6, 0.71]];
const lampDepth = (ay, z) => 0.045 + 0.24 * ss(0.78, 0.9, ay) * ss(0.73, 0.83, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** The hourglass: narrow a third of the way down, widest near the bottom. */
const SPINDLE = [[-1, 0.782], [0.35, 0.782], [0.375, 0.76], [0.315, 0.655], [0.34, 0.615], [0.555, 0.345], [0.545, 0.285], [0.49, 0.25], [-1, 0.25]];
const spindle = (ay, z) => polygon2(ay, z, SPINDLE);
const vent = (ay, z) => polygon2(ay, z, [[0.655, 0.592], [0.79, 0.565], [0.86, 0.49], [0.895, 0.345], [0.85, 0.345], [0.815, 0.46], [0.755, 0.54]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.755, 0.285, 0.068, 0.03);
const TAIL_LAMP = [[0.3, 0.885], [0.62, 0.9], [1.2, 0.915], [1.2, 0.79], [0.76, 0.785], [0.56, 0.808], [0.4, 0.86]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.39, inner: 0.5, power: 2.05, doorGap: 0.06 },
  side(x, z, r) {
    const up = z - crease(x);
    let w = 0.928 - smax(0.38 * up, -0.028 * up, 0.014);
    const mid = ss(1.05, 0.55, x) * ss(-1.05, -0.75, x);
    w -= 0.024 * mid * Math.exp(-sq((z - 0.52) / 0.12));
    if (z < 0.42) w -= 0.5 * sq(0.42 - z);
    if (x > 1.0) w -= 0.055 * sq(x - 1.0);
    if (x < -1.4) w -= 0.065 * sq(-1.4 - x);
    return w + 0.022 * (1 - ss(0.4, 0.58, r)) * ss(0.26, 0.4, z);
  },
  top: (x, ay) => deck(x) - (0.02 + 0.034 * ss(0.5, 1.5, Math.abs(x - 0.1))) * sq(ay / 0.85) + 0.012 * ss(0.36, 0.5, ay) * ss(0.95, 1.2, x),
  shoulder: 0.07,
  nose, tail, noseRound: 0.06, tailRound: 0.04,
  floor: (x) => 0.185 + 0.03 * ss(1.95, 2.35, x) + 0.09 * ss(-1.95, -2.5, x),
  cabinFrom: 0.84, midX: -0.35, cowl: 1.005,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.0);
    let w = 0.85 - 0.37 * t - 0.2 * sq(t);
    if (x < -0.8) w -= 0.09 * sq(-0.8 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.7),
  windscreen: screen([1.17, 0.96], [0.24, 1.42], 0.17, 0.8),
  rearScreen: screen([-1.98, 1.04], [-0.94, 1.395], 0.13, 0.75),
  dlo: [[0.86, 0.988], [0.6, 1.128], [0.26, 1.285], [0.02, 1.345], [-0.3, 1.357], [-0.68, 1.33], [-1.02, 1.258], [-1.27, 1.155], [-1.4, 1.082], [-1.3, 1.022], [-0.4, 0.998]],
  brightFrame: true, trimWidth: 0.014,
  pillars: [[-0.27, 1.15, 0.04, 0.036], [-1.04, 1.12, 0.1, 0.011]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 0.99 - z, z - 1.388 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.066 - z, z - 1.356 + 0.04 * sq(ay / 0.6)),
  rearFrame: (x, ay, z) => (z < 1.075 && ay < 0.66 ? "trim" : null),
  quarterAbove: (x, z) => x < -0.98 && (x < -1.15 || z < 1.3),
  // A small lip on the edge of the boot.
  spoiler(x, y, z) {
    const top = 1.044 - 0.036 * sq(y / 0.7);
    return smax(smax(Math.abs(z - top) - 0.011, Math.abs(x + 2.44 - 0.12 * sq(y / 0.7)) - 0.07, 0.014), Math.abs(y) - 0.7, 0.02);
  },
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: spindle, depth: 0.055, round: 0.01 },
    { name: "mask", shape: vent, depth: 0.035, round: 0.006, reach: 0.06 },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.98 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -2.2 && ay < 0.62 && z > 0.868 && z < 0.892) return "trim";
    if (x > 1.9 && z < 0.232) return "trim";
    // Bright edge round the grille and the corner vents.
    if (x > 2.05) {
      const g = spindle(ay, z);
      if (g < 0.028 + 0.03 * ss(0.5, 0.3, z) && z < 0.8) return "bright-grille";
      if (vent(ay, z) < 0.012 && z < 0.6 && x > nose(ay, z) - 0.05) return "bright-vent";
    }
    if (x < -2.1 && z < 0.345 && z > 0.3) return "bright-tail";
    if (x < -2.1 && z >= 0.345 && z < 0.4 - 0.05 * ss(0.4, 0.55, ay) + 0.05 * ss(0.55, 0.62, ay)) return "trim";
    if (x < -2.1 && z < 0.27 && ay < 0.66) return "trim";
    return null;
  },
  doors: [0.92, -0.27, -1.38],
  bonnetSide: (x) => 0.755 - 0.06 * sq((x - 0.95) / 1.2),
  bonnetFront: (ay) => 2.3 - 0.13 * sq(ay / 0.72),
  bonnetBack: (ay) => 1.22 - 0.17 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.72 ? 1 : 0.655 + 0.2 * (x - 1.72)),
  bumperRear: (x) => (x < -1.86 ? 0.655 + 0.12 * (-1.86 - x) : 0),
  bootLid: (x, ay, z) => x < -1.76 && ay < 0.66 && z > 0.665,
  rocker: () => 0.3,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, frontX, roofZ, THREE }) {
  // Upright bars leaning outwards, cut off by the hourglass.
  const bars = [];
  const at = (y) => (z) => y + (z < 0.63 ? 0.42 * (0.63 - z) : 0.1 * (z - 0.63)) * (y / 0.3);
  for (let y = 0.018; y < 0.56; y += 0.036) {
    const v = at(y);
    let run = [];
    for (let z = 0.256; z <= 0.78; z += 0.014) {
      if (spindle(v(z), z) < -0.006) run.push([frontX(v(z), z) - 0.012, v(z), z]);
      else if (run.length > 1) { bars.push(tube(run, 0.0052, run.length * 2, 5)); run = []; }
    }
    if (run.length > 1) bars.push(tube(run, 0.0052, run.length * 2, 5));
  }
  add("grille", "silver", bars);
  add("lamp-bar", "led", [
    crossBar({ z: (y) => 0.72 + 0.03 * (y - 0.55), half: 0.0055, from: 0.52, to: 0.84, depth: 0.01, thick: 0.01 }),
    crossBar({ z: (y) => 0.735 + 0.9 * (y - 0.845), half: 0.006, from: 0.84, to: 0.89, depth: 0.01, thick: 0.01, steps: 4 }),
  ]);
  projectors([[0.63, 0.757], [0.71, 0.772], [0.79, 0.786]], { size: [0.045, 0.048, 0.03], lens: 0.0125, depth: 0.04 });
  handles([-0.08, -1.0], (x) => 0.88 - 0.012 * x);
  plates();
  add("mirror-arm", "trim", [tube([[0.75, 0.83, 0.985], [0.745, 0.89, 0.99], [0.73, 0.96, 1.005]], 0.017, 10, 8)]);
  add("wiper", "trim", [tube([[1.08, 0.05, 1.005], [1.02, 0.3, 1.02], [0.92, 0.6, 1.04]], 0.006, 16, 6)]);
  add("tail-line", "silver", [crossBar({ z: 0.898, half: 0.0045, to: 0.76, depth: -0.002, thick: 0.01, rear: true })]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.385, half: 0.012, from: 0.66, to: 0.82, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.026, 0.05, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-0.95, 0, roofZ(-0.95, 0) + 0.018)]);
}
