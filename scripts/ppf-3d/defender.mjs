/** Drawn by ABK after the Land Rover Defender 110: its proportions and layout, without badges. */
import { rbox2, polygon2 } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.51, -1.512];
export const WHEEL = {
  radius: 0.405, width: 0.262, track: [0.85, 0.85], z: 0.405, rim: 0.262,
  spokes: { count: 5, spread: [0.018, 0.03], width: [0.03, 0.03], dish: 0.026 },
};
export const SPEC = { partialCut: 1.72, plates: [0.56, 0.6], outline: [-2.42, 2.12, 0.99, 1.1, 1.82], lookAt: 0.86 };
export const BOX = { min: [-2.32, 0, 0.26], max: [2.26, 1.06, 1.94] };
export const LAMP_BOX = { min: [1.8, 0, 0.84], max: [2.26, 0.92, 1.1] };
export const MIRROR = { at: [0.6, 1.06, 1.36], half: [0.058, 0.105, 0.1], round: 0.04 };
export const CABIN = {
  seats: [[0.0, 0.4, 0.34], [-0.95, 0.4, 0.34]], seatZ: 0.99,
  dash: [0.24, 0.82, 0.2, 0.64, 0.41, 1.17], floor: [3.0, 0.84, 0.02, -0.65, 0.42, 0.9], bulkhead: [0.06, 0.78, 0.5, -1.7, 0.39, 1.1],
};

const deck = curve([[2.13, 1.04], [2.04, 1.108], [1.88, 1.168], [1.6, 1.215], [1.3, 1.25], [0.9, 1.29], [0.6, 1.3], [-1, 1.3], [-2.2, 1.3]]);
const roofline = curve([[0.6, 1.7], [0.38, 1.772], [0.1, 1.822], [-0.3, 1.852], [-1.0, 1.862], [-1.7, 1.848], [-2.15, 1.815]]);

const nose = (ay, z) => {
  const a = ay / 0.96;
  return 2.115 - 0.02 * a * a - 0.24 * a ** 6 + 0.02 * (1 - ss(0.63, 0.67, z)) * (1 - ss(0.7, 0.8, ay)) - 0.012 * (1 - ss(0.44, 0.455, ay)) * -1 - (z < 0.46 ? 1.5 * sq(0.46 - z) : 0) - (z > 0.9 ? 0.12 * (z - 0.9) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.96;
  return -2.215 + 0.06 * a ** 6 + 0.045 * ss(0.68, 0.72, z) + 0.03 * Math.max(0, z - 0.8) + (z < 0.52 ? 1.4 * sq(0.52 - z) : 0);
};

const LAMP = [[0.475, 0.885], [0.79, 0.885], [0.79, 1.045], [0.475, 1.032]];
export const lampShape = (y, z) => polygon2(Math.abs(y), z, LAMP);
const upperSlot = (ay, z) => rbox2(ay, z, 0, 0.99, 0.36, 0.033, 0.01);
const lowerSlot = (ay, z) => rbox2(ay, z, 0, 0.872, 0.365, 0.009, 0.004);
const GRILLE = [[-1, 0.772], [0.73, 0.772], [0.755, 0.75], [0.755, 0.61], [0.46, 0.585], [0.44, 0.665], [-1, 0.665]];
const grille = (ay, z) => polygon2(ay, z, GRILLE);
const plate = (ay, z) => rbox2(ay, z, 0, 0.6, 0.29, 0.075, 0.02);
const VENT = [[1.0, 1.165], [0.865, 1.165], [0.865, 0.775], [0.985, 0.825]];
const vent = (x, z) => polygon2(x, z, VENT);
/** Two square lamps in a dark upright strip at each corner. */
const lampRear = (ay, z) => Math.min(rbox2(ay, z, 0.855, 1.075, 0.052, 0.06, 0.014), rbox2(ay, z, 0.855, 0.915, 0.052, 0.06, 0.014));

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.462, inner: 0.53, power: 2.5, trim: 0.052, doorGap: 0.062 },
  side(x, z, r) {
    let w = 0.945;
    // A flat shoulder running the length of the car, rounded over into the glass.
    if (z > 1.12) w -= 0.05 * sq((z - 1.12) / 0.18);
    const mid = ss(1.05, 0.8, x) * ss(-1.05, -0.8, x);
    w -= mid * 0.018 * ss(0.62, 0.8, z);
    if (z < 0.5) w -= 0.25 * sq(0.5 - z);
    if (x > 1.75) w -= 0.12 * sq(x - 1.75);
    w += 0.035 * (1 - ss(0.505, 0.52, r)) * ss(0.3, 0.4, z);
    w += 0.026 * (1 - ss(0.55, 0.75, r)) * ss(0.45, 0.65, z);
    return w - (x > 0.8 && x < 1.05 ? 0.014 * (1 - ss(-0.008, 0.004, vent(x, z))) : 0);
  },
  // The bonnet stands proud in the middle; the wings sit a step lower.
  top: (x, ay) => deck(x) - 0.012 * sq(ay / 0.9) - 0.02 * ss(0.47, 0.53, ay) * ss(0.85, 1.05, x),
  shoulder: (x) => 0.05 + 0.03 * ss(1.4, 1.9, x),
  nose, tail, noseRound: 0.06, tailRound: 0.035,
  floor: (x) => 0.35 + 0.04 * ss(1.75, 2.1, x) + 0.08 * ss(-1.75, -2.15, x),
  floorTrim: 0.01,
  cabinFrom: 1.18, midX: -0.5, cowl: 1.345,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.3);
    let w = 0.895 - 0.17 * t - 0.12 * sq(t);
    if (x > 0.05) w -= 0.045 * sq(x - 0.05);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.028 * sq(ay / 0.74),
  roofRound: 0.07,
  windscreen: screen([0.915, 1.29], [0.4, 1.745], 0.09, 0.85),
  rearScreen: screen([-2.165, 1.3], [-2.11, 1.8], 0.03, 0.78),
  rearRound: 0.05, join: 0.012,
  dlo: [[0.76, 1.314], [0.38, 1.742], [0.3, 1.752], [-2.12, 1.742], [-2.14, 1.314]],
  trimWidth: 0.012,
  pillars: [[-0.345, 1.55, 0.0, 0.092], [-0.965, 1.55, 0.0, 0.012], [-1.375, 1.55, 0.0, 0.016], [-2.1, 1.55, 0, 0.05], [0.62, 1.55, -0.86, 0.02]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.33 - z, z - 1.732 + 0.02 * sq(ay / 0.66)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.53, 0.68, 0.19, 0.04), ay - (w - 0.09)),
  rearFrame: (x, ay, z) => (z > 1.77 ? "roof" : z > 1.3 ? "trim" : "boot"),
  quarterAbove: () => false,
  openings: [
    { name: "mask", shape: lampShape, depth: 0.05, round: 0.006, reach: 0.07 },
    { name: "mask", shape: upperSlot, depth: 0.035, round: 0.006 },
    { name: "mask", shape: lowerSlot, depth: 0.03, round: 0.004 },
    { name: "mask", shape: grille, depth: 0.045, round: 0.008, reach: 0.12 },
    { name: "trim-plate", shape: plate, depth: 0.015, round: 0.01, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -2.05 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -2.05 && ay > 0.79 && ay < 0.925 && z > 0.72 && z < 1.31) return "trim";
    // Dark bumpers with a silver guard in front.
    if (x > 1.7 && z < 0.668) return ay < 0.47 && z > 0.4 && x > 1.95 ? "bright-guard" : "trim";
    if (x < -1.85 && z < 0.695) return z > 0.56 && x > -2.0 ? "trim" : z > 0.62 || z < 0.46 || ay > 0.8 ? "trim" : "rear-bumper";
    if (Math.abs(x) < 1.15 && z < 0.5) return "trim";
    if (x > 0.82 && x < 1.05 && ay > 0.7 && vent(x, z) < 0) return "trim";
    // Tread plates on the wings, beside the windscreen.
    if (x > 1.02 && x < 1.42 && z > 1.18 && ay > 0.56 && ay < 0.76) return "trim";
    if (z > 1.79 && x < -1.03 && x > -1.8 && ay > 0.6 && ay < 0.7) return "trim";
    return null;
  },
  doors: [0.84, -0.31, -1.36],
  doorLean: 0,
  bonnetSide: () => 0.5,
  bonnetFront: () => 2.055,
  bonnetBack: (ay) => 0.965 - 0.09 * sq(ay / 0.85),
  bumperFront: (x, ay) => (ay < 0.465 ? 1.2 : 0.86),
  bumperRear: (x) => (x < -1.86 ? 0.7 : 0),
  bootLid: (x, ay, z) => x < -2.05 && ay < 0.79 && z > 0.7 && z < 1.34,
  rocker: () => 0.588,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, crossBar, handles, plates, frontX, rearX, roofZ, THREE }) {
  const grid = [];
  for (let z = 0.685; z < 0.77; z += 0.022) grid.push(crossBar({ z, half: 0.0035, to: 0.73, depth: 0.012, thick: 0.02 }));
  for (let y = 0.03; y < 0.72; y += 0.04) grid.push(crossBar({ z: 0.718, half: 0.045, from: y, to: y + 0.007, depth: 0.012, thick: 0.02, steps: 1 }));
  add("grille", "satin", [...grid, crossBar({ z: 0.99, half: 0.012, to: 0.345, depth: 0.012, thick: 0.02 })]);
  add("guard-slot", "trim", [crossBar({ z: 0.452, half: 0.022, to: 0.33, depth: -0.002, thick: 0.02 }), crossBar({ z: 0.655, half: 0.022, from: 0.52, to: 0.7, depth: 0.02, thick: 0.02, steps: 6 })]);
  // Round lamps with a ring of light, in a square dark housing.
  const at = (y, z, r, tube, d) => { const x = frontX(y, z) - d; return new THREE.TorusGeometry(r, tube, 8, 40).rotateY(Math.PI / 2).translate(x, y, z); };
  add("lamp-ring", "led", [at(0.615, 0.963, 0.055, 0.0065, 0.016), box(0.01, 0.034, 0.03, frontX(0.72, 0.995) - 0.018, 0.722, 0.99), box(0.01, 0.034, 0.03, frontX(0.72, 0.935) - 0.018, 0.722, 0.938)]);
  const lens = new THREE.SphereGeometry(0.042, 24, 14).scale(0.45, 1, 1).translate(frontX(0.615, 0.963) - 0.03, 0.615, 0.963);
  add("lamp-optic", "optic", [lens]);
  handles([-0.09, -1.06], 1.1, "handle");
  plates();
  const y = 0.665, rail = [];
  for (let x = -1.95; x <= -0.3; x += 0.2) rail.push([x, y, roofZ(x, y) + 0.018]);
  add("rails", "trim", [tube([...rail, [-0.12, y, roofZ(-0.12, y) + 0.012], [0.0, y, roofZ(0, y) - 0.008]], 0.014, 50)]);
  add("mirror-arm", "trim", [tube([[0.7, 0.88, 1.31], [0.68, 0.95, 1.3], [0.62, 1.03, 1.31]], 0.024, 10, 8)]);
  add("wiper", "trim", [tube([[0.9, 0.06, 1.325], [0.86, 0.32, 1.35], [0.82, 0.66, 1.365]], 0.007, 16, 6), tube([[0.905, 0.0, 1.32], [0.88, 0.2, 1.335]], 0.007, 8, 6)]);
  // Spare wheel on the tailgate, under a dark cover.
  const cx = rearX(0, 1.13), cz = 1.13;
  const half = (r, d, x) => new THREE.CylinderGeometry(r, r, d, 56, 1, false).rotateZ(Math.PI / 2).translate(x, 0, cz);
  const ring = (r, t, x) => new THREE.TorusGeometry(r, t, 12, 56).rotateY(Math.PI / 2).translate(x, 0, cz);
  add("spare", "tyre", [half(0.375, 0.2, cx - 0.115), ring(0.345, 0.03, cx - 0.212)]);
  add("spare-cover", "trim", [half(0.318, 0.03, cx - 0.222), ring(0.3, 0.018, cx - 0.234)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.6, half: 0.01, from: 0.62, to: 0.8, depth: 0.0, thick: 0.02, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.03, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.95, 0, roofZ(-1.95, 0) + 0.02)]);
}
