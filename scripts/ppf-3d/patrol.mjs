/** Drawn by ABK after the Nissan Patrol (Y63): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.53, -1.545];
export const WHEEL = {
  radius: 0.41, width: 0.28, track: [0.855, 0.855], z: 0.41, rim: 0.288,
  spokes: { count: 9, spread: [0.022, 0.062], width: [0.013, 0.011], dish: 0.028 },
};
export const SPEC = { partialCut: 2.04, plates: [0.5, 1.0], outline: [-2.78, 2.5, 1.01, 1.16, 1.88], lookAt: 0.87 };
export const BOX = { min: [-2.94, 0, 0.24], max: [2.62, 1.08, 1.98] };
export const LAMP_BOX = { min: [1.9, 0, 0.76], max: [2.62, 1.04, 1.18] };
export const MIRROR = { at: [0.72, 1.09, 1.375], half: [0.06, 0.13, 0.078], round: 0.045 };
export const CABIN = {
  seats: [[0.05, 0.41, 0.34], [-0.92, 0.41, 0.34]], seatZ: 0.99,
  dash: [0.3, 0.84, 0.2, 0.78, 0.42, 1.2], floor: [3.3, 0.86, 0.02, -0.8, 0.43, 0.9], bulkhead: [0.06, 0.8, 0.5, -2.0, 0.4, 1.1],
};

const deck = curve([[2.52, 1.13], [2.38, 1.18], [2.0, 1.235], [1.5, 1.272], [1.0, 1.305], [0.7, 1.325], [-0.6, 1.33], [-1.7, 1.34], [-2.8, 1.335]]);
const roofline = curve([[0.7, 1.7], [0.4, 1.802], [0.05, 1.862], [-0.5, 1.894], [-1.2, 1.896], [-2.0, 1.868], [-2.6, 1.812]]);

const nose = (ay, z) => {
  const a = ay / 0.97;
  return 2.49 - 0.05 * a * a - 0.19 * a ** 4 + 0.03 * (1 - ss(0.65, 0.71, z)) - (z > 0.85 ? 0.1 * (z - 0.85) : 0) - (z < 0.48 ? 1.6 * sq(0.48 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.97;
  return -2.82 + 0.03 * a * a + 0.14 * a ** 4 + 0.055 * ss(0.68, 0.76, z) + 0.05 * Math.max(0, z - 0.9) + (z < 0.55 ? 1.6 * sq(0.55 - z) : 0);
};

/** A bracket: a bar along the top, then down the outside and back in below. */
const LAMP = [[0.6, 1.045], [0.6, 1.098], [0.925, 1.11], [0.95, 1.07], [0.905, 0.8], [0.655, 0.8], [0.69, 0.975], [0.66, 1.03]];
const lampDepth = (ay, z) => 0.055 + 0.15 * ss(0.8, 0.9, ay) * ss(0.98, 1.06, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const GRILLE = [[-1, 1.125], [0.6, 1.105], [0.595, 1.045], [0.545, 0.9], [0.47, 0.73], [0.43, 0.705], [-1, 0.705]];
const grille = (ay, z) => polygon2(ay, z, GRILLE);
const SLOT = [[-1, 0.645], [0.84, 0.645], [0.88, 0.625], [0.85, 0.548], [0.4, 0.548], [0.34, 0.57], [-1, 0.57]];
const slot = (ay, z) => polygon2(ay, z, SLOT);
const plate = (ay, z) => rbox2(ay, z, 0, 1.0, 0.3, 0.075, 0.03);
const TAIL_LAMP = [[0.6, 1.292], [0.6, 1.215], [0.71, 1.195], [0.71, 0.86], [1.3, 0.86], [1.3, 1.292]];
const lampRear = (ay, z) => Math.min(polygon2(ay, z, TAIL_LAMP), rbox2(ay, z, 0, 1.262, 0.7, 0.014, 0.004));
const VENT = [[1.02, 1.19], [0.9, 1.19], [0.9, 0.82], [0.93, 0.83], [1.02, 1.0]];
const vent = (x, z) => polygon2(x, z, VENT);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.478, inner: 0.53, power: 2.6, trim: 0.012, doorGap: 0.08 },
  side(x, z, r) {
    let w = 0.955;
    if (z > 1.0) w -= 0.05 * sq((z - 1.0) / 0.3);
    const mid = ss(1.08, 0.8, x) * ss(-1.12, -0.8, x);
    w -= mid * 0.024 * ss(0.45, 0.62, z) * (1 - ss(1.02, 1.2, z));
    if (z < 0.5) w -= 0.3 * sq(0.5 - z);
    if (x > 1.6) w -= 0.05 * sq(x - 1.6);
    if (x < -1.9) w -= 0.06 * sq(-1.9 - x);
    w += 0.03 * (1 - ss(0.57, 0.6, r)) * ss(0.3, 0.42, z);
    w += 0.026 * (1 - ss(0.6, 0.84, r)) * ss(0.42, 0.62, z);
    return w - (x > 0.8 && x < 1.1 ? 0.013 * (1 - ss(-0.008, 0.004, vent(x, z))) : 0);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.92) + ss(0.9, 1.15, x) * 0.018 * ss(0.38, 0.5, ay) * (1 - 0.6 * ss(2.0, 2.5, x)),
  shoulder: (x) => 0.075 + 0.02 * ss(1.7, 2.3, x),
  nose, tail, noseRound: 0.055, tailRound: 0.06,
  floor: (x) => 0.35 + 0.02 * ss(2.05, 2.45, x) + 0.1 * ss(-2.0, -2.75, x),
  floorTrim: 0.01,
  cabinFrom: 1.2, midX: -0.6, cowl: 1.375,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.33);
    let w = 0.905 - 0.2 * t - 0.12 * sq(t);
    if (x < -1.6) w -= 0.05 * sq(-1.6 - x);
    if (x > 0.15) w -= 0.05 * sq(x - 0.15);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.03 * sq(ay / 0.72),
  roofRound: 0.075,
  windscreen: screen([1.09, 1.318], [0.36, 1.79], 0.14, 0.85),
  rearScreen: screen([-2.735, 1.33], [-2.52, 1.81], 0.07, 0.78),
  rearRound: 0.055,
  spoiler(x, y, z) {
    const ay = Math.abs(y);
    const top = roofline(-2.35) + 0.12 * (x + 2.35) - 0.03 * sq(y / 0.72);
    return smax(smax(Math.abs(z - top + 0.02) - 0.019, Math.abs(x + 2.5) - 0.2 + 0.06 * sq(y / 0.65), 0.02), ay - 0.69, 0.03);
  },
  // The glass runs on to the tail; the painted flank kicks up under it.
  dlo: [[0.85, 1.342], [0.7, 1.452], [0.41, 1.676], [0.27, 1.745], [0.1, 1.782], [-0.35, 1.805], [-1.2, 1.808], [-2.0, 1.782], [-2.62, 1.735], [-2.62, 1.585], [-2.22, 1.578], [-1.86, 1.362], [-1.75, 1.35], [-0.6, 1.345]],
  trimWidth: 0.014,
  brightFrame: true,
  pillars: [[-0.29, 1.55, 0.03, 0.042], [-1.34, 1.55, 0.12, 0.042], [-2.45, 1.55, 0.5, 0.05]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.352 - z, z - 1.762 + 0.04 * sq(ay / 0.66)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.56, 0.72 - 0.16 * (z - 1.56), 0.18, 0.05), ay - (w - 0.075)),
  rearFrame: (x, ay, z) => (z > 1.8 ? "roof" : z > 1.3 ? "trim" : ay < 0.79 - 0.16 * (z - 1.5) ? "boot" : "rear-quarters"),
  quarterAbove: (x, z) => x < -1.38 && z < 1.6,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.008 },
    { name: "mask", shape: grille, depth: 0.05, round: 0.008 },
    { name: "mask", shape: slot, depth: 0.05, round: 0.01, reach: 0.2 },
    { name: "trim-plate", shape: plate, depth: 0.02, round: 0.012, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -2.45 && lampRear(ay, z) < 0) return "lamp-rear";
    // Dark band across the tailgate between the lamps.
    if (x < -2.55 && z > 1.12 && z < 1.42 && (ay < 0.72 || z > 1.285)) return "trim";
    if (x < -2.5 && z > 0.6 && z < 0.655 - 0.16 * ss(0.62, 0.8, ay)) return "trim";
    if (x < -2.05 && z < 0.5 && (ay > 0.78 || z < 0.46)) return "trim";
    if (x < -2.45 && z < 0.61 && ay < 0.3) return "trim";
    if (x > 2.1 && z < 0.4) return "trim";
    // Silver skid plate under the number plate.
    if (x > 2.2 && z < 0.445 && ay < 0.42) return "bright-skid";
    if (x > 0.85 && x < 1.06 && ay > 0.7) {
      const v = vent(x, z);
      if (v < 0) return v > -0.014 || Math.abs(z - 1.05) < 0.008 ? "bright-vent" : "trim";
    }
    return null;
  },
  doors: [0.86, -0.29, -1.385],
  doorLean: 0,
  bonnetSide: (x) => 0.81 - 0.06 * sq((x - 1.0) / 1.4),
  bonnetFront: (ay) => 2.415 - 0.13 * sq(ay / 0.8),
  bonnetBack: (ay) => 1.135 - 0.15 * sq(ay / 0.85),
  bumperFront: (x, ay) => (ay < 0.64 ? 1.4 : 0.76 + 0.04 * ss(2.2, 2.4, x)),
  bumperRear: (x) => (x < -2.02 ? 0.735 + 0.08 * ss(-2.5, -2.1, x) : 0),
  bootLid: (x, ay, z) => x < -2.5 && ay < 0.72 && z > 0.725 && z < 1.36,
  rocker: () => 0.48,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, crossBar, projectors, handles, plates, roofZ, THREE }) {
  add("grille", "silver", [
    crossBar({ z: 1.032, half: 0.0085, to: 0.575, depth: 0.004, thick: 0.025 }), crossBar({ z: 0.995, half: 0.0085, to: 0.56, depth: 0.006, thick: 0.025 }),
    crossBar({ z: 0.628, half: 0.007, from: 0.45, to: 0.845, depth: 0.004, thick: 0.02 }), crossBar({ z: 0.565, half: 0.007, from: 0.45, to: 0.83, depth: 0.004, thick: 0.02 }),
    crossBar({ z: (y) => 0.5965, half: 0.03, from: 0.838, to: 0.852, depth: 0.006, thick: 0.02, steps: 3 }),
  ]);
  // A dark mesh of short staggered bars.
  const mesh = [];
  for (let row = 0; row < 6; row++) {
    const z = 0.735 + row * 0.041, end = 0.47 + (z - 0.735) * 0.42;
    for (let y = row % 2 ? 0 : 0.045; y < end - 0.03; y += 0.09) mesh.push(crossBar({ z, half: 0.0085, from: Math.max(0, y - 0.026), to: Math.min(end, y + 0.026), depth: 0.008, thick: 0.03, steps: 2 }));
  }
  add("mesh", "satin", mesh);
  add("lamp-bar", "led", [
    crossBar({ z: 1.075, half: 0.0085, from: 0.62, to: 0.905, depth: 0.012, thick: 0.012 }),
    crossBar({ z: 1.0, half: 0.006, from: 0.71, to: 0.88, depth: 0.012, thick: 0.012 }),
    crossBar({ z: 0.825, half: 0.0085, from: 0.68, to: 0.885, depth: 0.012, thick: 0.012 }),
    crossBar({ z: 0.913, half: 0.085, from: 0.868, to: 0.884, depth: 0.012, thick: 0.012, steps: 3 }),
  ]);
  projectors([[0.735, 0.94], [0.805, 0.94], [0.735, 0.88], [0.805, 0.88]], { size: [0.045, 0.058, 0.05], lens: 0.017, depth: 0.05 });
  handles([-0.12, -1.18], 1.155, "silver");
  plates();
  const y = 0.7, rail = [];
  for (let x = -2.1; x <= 0.02; x += 0.22) rail.push([x, y, roofZ(x, y) + 0.034]);
  add("rails", "silver", [tube([[-2.32, y, roofZ(-2.32, y) - 0.004], ...rail, [0.2, y, roofZ(0.2, y) + 0.02], [0.32, y - 0.005, roofZ(0.32, y) - 0.004]], 0.017, 60)]);
  add("side-step", "trim", [box(2.1, 0.13, 0.035, 0.0, 0.92, 0.36)]);
  add("mirror-arm", "trim", [tube([[0.78, 0.89, 1.32], [0.77, 0.97, 1.31], [0.73, 1.05, 1.32]], 0.025, 10, 8)]);
  add("wiper", "trim", [tube([[1.07, 0.06, 1.352], [1.02, 0.32, 1.376], [0.95, 0.68, 1.395]], 0.007, 16, 6), tube([[1.075, 0.0, 1.35], [1.05, 0.2, 1.36]], 0.007, 8, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.575, half: 0.011, from: 0.42, to: 0.7, depth: 0.001, thick: 0.02, rear: true, steps: 8 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.03, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.9, 0, roofZ(-1.9, 0) + 0.02)]);
}
