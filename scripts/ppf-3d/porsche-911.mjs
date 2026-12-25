/** Drawn by ABK after the Porsche 911 (992): its proportions and layout, without badges. */
import { rbox2, polygon2 } from "./mesher.mjs";
import { curve, makeCar, PAINT as ALL, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.25, -1.2];
export const WHEEL = {
  radius: 0.348, width: 0.275, track: [0.785, 0.79], z: 0.348, rim: 0.272,
  spokes: { count: 5, spread: [0.02, 0.09], width: [0.012, 0.012], dish: 0.03 },
};
export const SPEC = { partialCut: 1.66, plates: [0.43, 0.44], outline: [-2.2, 2.18, 0.94, 0.7, 1.12], lookAt: 0.6 };
export const BOX = { min: [-2.44, 0, 0.1], max: [2.34, 1.02, 1.4] };
export const LAMP_BOX = { min: [1.35, 0, 0.55], max: [2.34, 0.96, 0.86] };
export const MIRROR = { at: [0.5, 0.985, 0.96], half: [0.056, 0.1, 0.056], round: 0.048 };
export const CABIN = {
  seats: [[-0.1, 0.36, 0.28]], seatZ: 0.44,
  dash: [0.3, 0.72, 0.14, 0.52, 0.36, 0.77], floor: [1.7, 0.72, 0.02, -0.15, 0.36, 0.75], bulkhead: [0.06, 0.7, 0.42, -0.85, 0.35, 0.72],
};

const deck = curve([[2.25, 0.57], [2.08, 0.64], [1.75, 0.73], [1.3, 0.8], [0.9, 0.85], [0.4, 0.872], [-0.4, 0.89], [-1.1, 0.93], [-1.6, 0.915], [-1.95, 0.858], [-2.25, 0.79]]);
const roofline = curve([[0.6, 1.19], [0.25, 1.264], [-0.05, 1.296], [-0.35, 1.294], [-0.75, 1.242], [-1.2, 1.118], [-1.6, 0.968], [-1.95, 0.83]]);
/** Round front wings above a lower bonnet, and broad hips over the engine. */
const hip = (x) => 0.082 * Math.exp(-sq((x - 1.45) / 0.45)) + 0.028 * Math.exp(-sq((x + 1.2) / 0.6));

const nose = (ay, z) => {
  const a = ay / 0.9;
  return 2.25 - 0.13 * a * a - 0.26 * a ** 4 - (z > 0.5 ? 0.35 * (z - 0.5) + 2.6 * sq(z - 0.5) : 0) - (z < 0.28 ? 1.3 * sq(0.28 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.92;
  return -2.27 + 0.1 * a * a + 0.19 * a ** 4 + 0.16 * Math.max(0, z - 0.62) + 1.1 * sq(Math.max(0, z - 0.68)) + (z < 0.4 ? 1.0 * sq(0.4 - z) : 0);
};
/** Round lamps leaning back into the wings. */
const lampDepth = (ay, z) => 0.05 + 0.34 * ss(0.64, 0.8, z);
export const lampShape = (y, z) => Math.hypot(Math.abs(y) - 0.672 - 0.12 * (z - 0.71), z - 0.71) - 0.1;
const band = (ay, z) => polygon2(ay, z, [[-1, 0.405], [0.36, 0.405], [0.42, 0.445], [0.8, 0.455], [0.83, 0.42], [0.79, 0.275], [0.44, 0.27], [0.4, 0.31], [-1, 0.31]]);
const TAIL_LAMP = [[-1, 0.8], [1.2, 0.822], [1.2, 0.77], [0.74, 0.742], [0.5, 0.752], [0.48, 0.782], [-1, 0.782]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);
const lowerRear = (ay, z) => polygon2(ay, z, [[-1, 0.37], [0.3, 0.37], [0.34, 0.475], [0.83, 0.495], [0.85, 0.46], [0.8, 0.3], [-1, 0.29]]);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.386, inner: 0.47, power: 2.0, trim: 0.01 },
  side(x, z, r) {
    const up = z - 0.7;
    let w = 0.915 + 0.02 * ss(-0.2, -1.1, x) - (up > 0 ? 0.24 * up + 0.9 * sq(up) : 0.02 * -up);
    const mid = ss(0.95, 0.55, x) * ss(-0.85, -0.4, x);
    w -= 0.05 * mid * (0.55 + 0.45 * Math.exp(-sq((z - 0.55) / 0.2)));
    if (z < 0.4) w -= 0.5 * sq(0.4 - z) * (1 - 0.8 * mid);
    w += 0.03 * mid * (1 - ss(0.25, 0.32, z));
    if (x > 1.0) w -= 0.06 * sq(x - 1.0);
    if (x < -1.35) w -= 0.1 * sq(-1.35 - x);
    return w + 0.022 * (1 - ss(0.4, 0.62, r)) * ss(0.26, 0.42, z);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.85) + hip(x) * ss(0.4, 0.66, ay),
  shoulder: 0.13,
  nose, tail, noseRound: 0.11, tailRound: 0.06,
  floor: (x) => 0.14 + 0.02 * ss(1.8, 2.2, x) + 0.08 * ss(-1.75, -2.25, x),
  cabinFrom: 0.74, midX: -0.25, cowl: 0.9,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.88);
    let w = 0.805 - 0.36 * t - 0.4 * sq(t);
    if (x < -0.5) w -= 0.13 * sq(-0.5 - x);
    if (x > 0.05) w -= 0.06 * sq(x - 0.05);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.07 * sq(ay / 0.65),
  roofRound: 0.13,
  windscreen: screen([0.96, 0.85], [0.13, 1.272], 0.2, 0.76),
  rearScreen: screen([-1.86, 0.875], [-0.5, 1.302], 0.1, 0.66),
  rearRound: 0.13,
  join: 0.06,
  dlo: [[0.56, 0.898], [0.4, 0.985], [0.16, 1.105], [-0.06, 1.168], [-0.35, 1.19], [-0.65, 1.168], [-0.92, 1.1], [-1.1, 1.015], [-1.17, 0.96], [-1.08, 0.925], [-0.5, 0.9]],
  trimWidth: 0.013,
  pillars: [[-0.56, 1.04, -0.24, 0.026]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 0.89 - z, z - 1.236 + 0.07 * sq(ay / 0.56)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.07), 1.005 - z, z - 1.232 + 0.07 * sq(ay / 0.56)),
  // Dark slats under the rear window, then the painted lid.
  rearFrame: (x, ay, z) => (z < 1.005 && ay < 0.53 ? (z > 0.925 ? "trim" : "boot") : z < 1.02 ? "rear-quarters" : null),
  quarterAbove: (x, z) => x < -0.6 && (x < -0.9 || z < 1.18),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.008 },
    { name: "mask", shape: band, depth: 0.06, round: 0.012, reach: 0.12 },
    { name: "mask", shape: lowerRear, depth: 0.03, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.75 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -1.9 && ay < 0.86 && z > 0.738 && z < 0.812 && lampRear(ay, z) < 0.012) return "trim";
    if (x > 1.75 && z < 0.2) return "trim";
    if (x < -1.75 && z < 0.25 && ay < 0.7) return "trim";
    if (Math.abs(x) < 0.92 && z < 0.185) return "trim";
    return null;
  },
  doors: [0.69, -0.5, undefined],
  doorLean: 0,
  bonnetSide: (x) => 0.56 - 0.02 * sq((x - 0.9) / 1.0) - 0.14 * ss(1.5, 2.1, x),
  bonnetFront: (ay) => 2.08 - 0.3 * sq(ay / 0.62),
  bonnetBack: (ay) => 1.0 - 0.18 * sq(ay / 0.78),
  bumperFront: (x, ay) => (ay < 0.4 ? 1 : 0.602 + 0.05 * (x - 1.6)),
  bumperRear: (x) => (x < -1.5 ? 0.742 + 0.06 * ss(-1.9, -2.1, x) : 0),
  bootLid: (x, ay, z) => x < -1.44 && ay < 0.58 && z > 0.78,
  rocker: () => 0.285,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, rearX, roofZ, THREE }) {
  add("grille", "satin", [0.3, 0.33, 0.36, 0.39, 0.42].map((z) => crossBar({ z, half: 0.0045, from: 0.45, to: 0.79, depth: 0.03, thick: 0.02, steps: 12 })));
  add("bumper-bar", "led", [crossBar({ z: 0.442, half: 0.005, from: 0.48, to: 0.76, depth: 0.008, thick: 0.012, steps: 10 })]);
  // Four points of light around one lens in each lamp.
  add("lamp-bar", "led", [[0.612, 0.745], [0.7, 0.755], [0.612, 0.68], [0.7, 0.685]].map(([y, z]) => crossBar({ z, half: 0.006, from: y, to: y + 0.04, depth: 0.03, thick: 0.01, steps: 3 })));
  projectors([[0.672, 0.717]], { size: [0.05, 0.07, 0.05], lens: 0.024, depth: 0.05 });
  handles([-0.32], 0.8, "handle");
  plates();
  // Slats of the engine lid, following the slope below the window.
  const slats = [];
  for (let y = 0.02; y < 0.5; y += 0.036) slats.push(tube([-1.47, -1.56, -1.64, -1.71].map((x) => [x, y, roofZ(x, y) + 0.001]), 0.0065, 6, 5));
  add("slats", "trim", slats);
  add("mirror-arm", "trim", [tube([[0.55, 0.79, 0.905], [0.54, 0.86, 0.91], [0.51, 0.94, 0.925]], 0.016, 10, 8)]);
  add("wiper", "trim", [tube([[0.88, 0.05, 0.9], [0.83, 0.3, 0.915], [0.72, 0.58, 0.94]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.458, half: 0.012, from: 0.45, to: 0.79, depth: 0.014, thick: 0.015, rear: true, steps: 8 })]);
  const pipe = [], y = 0.4, z = 0.335, x = rearX(y, z) + 0.045;
  pipe.push(new THREE.CylinderGeometry(0.046, 0.046, 0.1, 32, 1, true).scale(0.8, 1, 1).rotateZ(Math.PI / 2).translate(x, y, z), new THREE.TorusGeometry(0.046, 0.005, 8, 32).scale(1, 0.8, 1).rotateY(Math.PI / 2).translate(x - 0.05, y, z));
  add("exhaust", "chrome", pipe);
}
