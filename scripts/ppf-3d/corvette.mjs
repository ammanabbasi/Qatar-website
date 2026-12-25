/** Drawn by ABK after the Chevrolet Corvette (C8): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT as ALL, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.4, -1.32];
export const WHEEL = {
  radius: 0.345, width: 0.285, track: [0.815, 0.82], z: 0.345, rim: 0.268,
  spokes: { count: 5, spread: [0.014, 0.085], width: [0.015, 0.011], dish: 0.04 },
};
export const SPEC = { partialCut: 1.8, plates: [0.37, 0.6], outline: [-2.24, 2.32, 0.98, 0.68, 1.06], lookAt: 0.57 };
export const BOX = { min: [-2.46, 0, 0.09], max: [2.46, 1.06, 1.34] };
export const LAMP_BOX = { min: [1.25, 0, 0.5], max: [2.46, 1.02, 0.86] };
export const MIRROR = { at: [0.62, 1.03, 0.945], half: [0.056, 0.1, 0.05], round: 0.036 };
export const CABIN = {
  seats: [[0.0, 0.37, 0.28]], seatZ: 0.42,
  dash: [0.3, 0.74, 0.14, 0.62, 0.37, 0.74], floor: [1.7, 0.74, 0.02, 0, 0.37, 0.73], bulkhead: [0.06, 0.72, 0.42, -0.58, 0.36, 0.7],
};

const deck = curve([[2.37, 0.545], [2.15, 0.62], [1.8, 0.7], [1.4, 0.762], [1.0, 0.808], [0.4, 0.83], [-0.4, 0.862], [-1.0, 0.92], [-1.6, 0.945], [-2.0, 0.952], [-2.3, 0.955]]);
const roofline = curve([[0.7, 1.12], [0.35, 1.195], [0.02, 1.23], [-0.3, 1.228], [-0.7, 1.178], [-1.15, 1.082], [-1.6, 0.985], [-2.0, 0.91]]);
const hip = (x) => 0.082 * Math.exp(-sq((x - 1.45) / 0.45)) + 0.055 * Math.exp(-sq((x + 1.3) / 0.6));

const nose = (ay, z) => {
  const a = ay / 0.95;
  return 2.37 - 0.14 * a * a - 0.26 * a ** 4 - (z > 0.52 ? 0.6 * (z - 0.52) + 1.6 * sq(z - 0.52) : 0.35 * (0.52 - z) * (z > 0.3 ? 1 : 0) + (z <= 0.3 ? 0.077 : 0));
};
const tail = (ay, z) => {
  const a = ay / 0.97;
  return -2.265 + 0.05 * a * a + 0.15 * a ** 4 + 0.05 * ss(0.68, 0.76, z) - 0.06 * ss(0.84, 0.95, z) + (z < 0.4 ? 1.3 * sq(0.4 - z) : 0);
};
/** Long blades swept back over the wings. */
const LAMP = [[0.47, 0.6], [0.6, 0.66], [0.76, 0.75], [0.865, 0.805], [0.875, 0.75], [0.82, 0.68], [0.66, 0.618]];
const lampDepth = (ay, z) => 0.045 + 0.46 * ss(0.6, 0.8, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP) - 0.004, nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.468], [0.32, 0.468], [0.43, 0.3], [0.4, 0.245], [-1, 0.225]]);
const corner = (ay, z) => polygon2(ay, z, [[0.45, 0.49], [0.8, 0.51], [0.875, 0.34], [0.84, 0.265], [0.62, 0.28], [0.5, 0.43]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.6, 0.29, 0.072, 0.02);
/** Two slanted blocks a side. */
const lampRear = (ay, z) => Math.min(
  polygon2(ay, z, [[0.42, 0.79], [0.45, 0.852], [0.6, 0.866], [0.62, 0.8], [0.56, 0.765]]),
  polygon2(ay, z, [[0.67, 0.8], [0.655, 0.868], [0.84, 0.882], [0.9, 0.83], [0.82, 0.772]]));
/** The boomerang that feeds the engine, behind the door. */
const scoop = (x, z) => polygon2(x, z, [[-0.4, 0.83], [-0.78, 0.812], [-0.93, 0.67], [-0.845, 0.46], [-0.79, 0.47], [-0.815, 0.62], [-0.72, 0.74]]);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.386, inner: 0.48, power: 2.0, trim: 0.012 },
  side(x, z, r) {
    const up = z - 0.7;
    let w = 0.945 + 0.024 * ss(-0.5, -1.2, x) - smax(0.42 * up + 0.4 * sq(Math.max(0, up)), -0.03 * up, 0.02);
    const mid = ss(1.05, 0.7, x) * ss(-1.0, -0.72, x);
    // A deep wedge cut along the door, opening into the scoop.
    w -= mid * (0.03 + 0.055 * Math.exp(-sq((z - 0.52) / 0.13)) * ss(0.95, -0.5, x));
    if (z < 0.38) w -= 0.5 * sq(0.38 - z) * (1 - 0.8 * mid);
    w += 0.04 * mid * (1 - ss(0.24, 0.31, z));
    if (x > 1.15) w -= 0.05 * sq(x - 1.15);
    if (x < -1.5) w -= 0.08 * sq(-1.5 - x);
    w += 0.026 * (1 - ss(0.4, 0.58, r)) * ss(0.26, 0.4, z);
    return w - (x < -0.35 && x > -1 ? 0.045 * (1 - ss(-0.02, 0.006, scoop(x, z))) : 0);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.88) + hip(x) * ss(0.4, 0.68, ay) + 0.014 * ss(0.22, 0.3, ay) * (1 - ss(0.3, 0.5, ay)) * ss(1.0, 1.3, x),
  shoulder: 0.07,
  nose, tail, noseRound: 0.05, tailRound: 0.03,
  floor: (x) => 0.125 + 0.015 * ss(1.9, 2.3, x) + 0.09 * ss(-1.8, -2.25, x),
  cabinFrom: 0.72, midX: -0.15, cowl: 0.86,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.86);
    let w = 0.845 - 0.44 * t - 0.3 * sq(t);
    if (x < -0.55) w -= 0.1 * sq(-0.55 - x);
    if (x > 0.2) w -= 0.06 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.045 * sq(ay / 0.62),
  roofRound: 0.07,
  windscreen: screen([1.12, 0.808], [0.26, 1.208], 0.22, 0.8),
  rearScreen: screen([-1.92, 0.945], [-0.62, 1.205], 0.06, 0.66),
  rearRound: 0.09,
  join: 0.04,
  spoiler(x, y, z) {
    const top = 1.012 - 0.012 * sq(y / 0.8);
    const wing = smax(smax(Math.abs(z - top) - 0.012, Math.abs(x + 2.2 - 0.1 * sq(y / 0.8)) - 0.075, 0.015), Math.abs(y) - 0.82, 0.02);
    const foot = smax(smax(Math.abs(Math.abs(y) - 0.66) - 0.05, Math.abs(x + 2.17) - 0.05, 0.02), Math.abs(z - 0.97) - 0.05, 0.02);
    return Math.min(wing, foot);
  },
  dlo: [[0.74, 0.858], [0.52, 0.965], [0.24, 1.082], [0.02, 1.128], [-0.24, 1.132], [-0.46, 1.095], [-0.6, 1.01], [-0.63, 0.92], [-0.55, 0.888], [-0.2, 0.872]],
  trimWidth: 0.012,
  pillars: [[-0.5, 1.0, 0.5, 0.022]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.04), 0.852 - z, z - 1.172 + 0.045 * sq(ay / 0.56)),
  rearGlass: (x, ay, z) => Math.max(ay - 0.46 + 0.5 * (1.15 - z), 1.0 - z, z - 1.165),
  rearFrame: (x, ay, z) => (ay < 0.5 - 0.5 * (1.15 - z) && z > 0.985 && z < 1.185 ? "trim" : z < 1.0 && ay < 0.62 ? "boot" : null),
  quarterAbove: (x, z) => x < -0.6,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: grille, depth: 0.07, round: 0.01 },
    { name: "mask", shape: corner, depth: 0.06, round: 0.01, reach: 0.12 },
    { name: "trim-plate", shape: plate, depth: 0.02, round: 0.01, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.95 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -1.95 && z > 0.74 && z < 0.9 && lampRear(ay, z) < 0.022) return "trim";
    if (x > 1.75 && z < 0.2) return "trim";
    if (x < -1.75 && z < 0.44 && ay < 0.9 - 0.7 * (z - 0.2)) return "trim";
    if (Math.abs(x) < 1.0 && z < 0.165) return "trim";
    if (x < -0.35 && x > -1 && ay > 0.7 && scoop(x, z) < 0) return "trim";
    return null;
  },
  doors: [0.8, -0.63, undefined],
  doorLean: 0.02,
  bonnetSide: (x) => 0.62 - 0.04 * sq((x - 1.0) / 1.2) - 0.12 * ss(1.7, 2.25, x),
  bonnetFront: (ay) => 2.2 - 0.32 * sq(ay / 0.62),
  bonnetBack: (ay) => 1.17 - 0.2 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.45 ? 1 : 0.585 + 0.06 * (x - 1.75)),
  bumperRear: (x) => (x < -1.8 ? 0.71 : 0),
  bootLid: (x, ay, z) => x < -1.0 && ay < 0.62 && z > 0.71,
  rocker: () => 0.27,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, plates, rearX, THREE }) {
  add("grille", "satin", [0.27, 0.31, 0.35, 0.39, 0.43].map((z) => crossBar({ z, half: 0.0045, to: 0.42 - 0.6 * Math.max(0, z - 0.3), depth: 0.035, thick: 0.02 })));
  add("grille-corner", "satin", [0.31, 0.34, 0.37].map((z) => crossBar({ z, half: 0.004, from: 0.6 - (z - 0.31) * 0.7, to: 0.84, depth: 0.03, thick: 0.02, steps: 10 })));
  add("corner-blade", "trim", [crossBar({ z: (y) => 0.43 + 0.05 * (y - 0.5), half: 0.012, from: 0.48, to: 0.83, depth: 0.004, thick: 0.03, steps: 12 })]);
  add("lamp-bar", "led", [crossBar({ z: (y) => 0.632 + 0.44 * (y - 0.6), half: 0.0045, from: 0.58, to: 0.855, depth: 0.012, thick: 0.012 })]);
  projectors([[0.7, 0.688], [0.77, 0.722]], { size: [0.05, 0.046, 0.034], lens: 0.0135, depth: 0.05 });
  plates();
  add("mirror-arm", "trim", [tube([[0.66, 0.82, 0.87], [0.65, 0.9, 0.885], [0.63, 0.98, 0.91]], 0.015, 10, 8)]);
  add("wiper", "trim", [tube([[1.04, 0.05, 0.862], [0.99, 0.32, 0.878], [0.87, 0.62, 0.905]], 0.006, 16, 6)]);
  const pipe = [];
  for (const y of [0.6, 0.71]) {
    const x = rearX(y, 0.34) + 0.02;
    pipe.push(new THREE.CylinderGeometry(0.044, 0.044, 0.09, 4, 1, true).rotateY(Math.PI / 4).rotateZ(Math.PI / 2).translate(x, y, 0.34), new THREE.TorusGeometry(0.046, 0.005, 6, 4).rotateZ(Math.PI / 4).rotateY(Math.PI / 2).translate(x - 0.045, y, 0.34));
  }
  add("exhaust", "chrome", pipe);
}
