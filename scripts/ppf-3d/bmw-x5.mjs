/** Drawn by ABK after the BMW X5 (G05): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.53, -1.445];
export const WHEEL = {
  radius: 0.382, width: 0.275, track: [0.85, 0.85], z: 0.382, rim: 0.275,
  spokes: { count: 5, spread: [0.022, 0.1], width: [0.024, 0.024], dish: 0.024 },
};
export const SPEC = { partialCut: 1.95, plates: [0.575, 0.93], outline: [-2.44, 2.36, 1.0, 1.0, 1.66], lookAt: 0.79 };
export const BOX = { min: [-2.66, 0, 0.18], max: [2.54, 1.08, 1.84] };
export const LAMP_BOX = { min: [1.75, 0, 0.72], max: [2.54, 1.04, 1.0] };
export const MIRROR = { at: [0.76, 1.08, 1.175], half: [0.06, 0.118, 0.074], round: 0.05 };
export const CABIN = {
  seats: [[0.04, 0.4, 0.32], [-0.9, 0.4, 0.31]], seatZ: 0.77,
  dash: [0.3, 0.8, 0.18, 0.76, 0.4, 0.99], floor: [2.7, 0.82, 0.02, -0.5, 0.41, 0.78], bulkhead: [0.06, 0.78, 0.46, -1.68, 0.39, 0.95],
};

const deck = curve([[2.44, 0.93], [2.28, 0.982], [1.95, 1.032], [1.5, 1.07], [1.05, 1.105], [0.4, 1.115], [-0.6, 1.13], [-1.6, 1.16], [-2.5, 1.18]]);
const roofline = curve([[0.9, 1.58], [0.5, 1.672], [0.1, 1.718], [-0.4, 1.738], [-1.0, 1.73], [-1.7, 1.686], [-2.3, 1.61]]);

const nose = (ay, z) => {
  const a = ay / 0.98;
  return 2.425 - 0.1 * a * a - 0.22 * a ** 4 - (z > 0.75 ? 0.24 * (z - 0.75) : 0) - (z < 0.42 ? 0.9 * sq(0.42 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.98;
  return -2.495 + 0.06 * a * a + 0.17 * a ** 4 + 0.05 * ss(0.54, 0.62, z) + 0.09 * Math.max(0, z - 0.85) + (z < 0.45 ? 1.0 * sq(0.45 - z) : 0);
};
const LAMP = [[0.46, 0.822], [0.49, 0.872], [0.7, 0.902], [0.95, 0.94], [0.965, 0.895], [0.86, 0.815], [0.66, 0.795]];
const lampDepth = (ay, z) => 0.045 + 0.1 * ss(0.8, 0.94, ay) * ss(0.84, 0.91, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** Two upright rounded frames side by side. */
const kidney = (ay, z) => rbox2(ay, z, 0.2 + 0.12 * (z - 0.8), 0.803, 0.178 + 0.06 * (z - 0.8), 0.143, 0.062);
const lower = (ay, z) => polygon2(ay, z, [[-1, 0.6], [0.44, 0.6], [0.535, 0.58], [0.53, 0.48], [0.42, 0.425], [-1, 0.42]]);
const corner = (ay, z) => polygon2(ay, z, [[0.67, 0.665], [0.86, 0.672], [0.89, 0.6], [0.87, 0.42], [0.72, 0.405], [0.655, 0.56]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.93, 0.29, 0.072, 0.03);
/** Broad lamps on the corner with a slim arm reaching in towards the plate. */
const TAIL_LAMP = [[0.35, 1.045], [0.36, 1.09], [1.3, 1.112], [1.3, 0.955], [0.78, 0.945], [0.64, 1.0]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);
const exhaust = (ay, z) => rbox2(ay - 0.3 * (z - 0.4), z, 0.66, 0.4, 0.12, 0.034, 0.02);
const vent = (x, z) => polygon2(x, z, [[1.04, 0.83], [1.012, 0.83], [1.0, 0.58], [1.018, 0.56], [1.05, 0.7]]);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.436, inner: 0.54, power: 2.3, trim: 0.012, doorGap: 0.075 },
  side(x, z, r) {
    let w = 0.978;
    if (z > 0.9) w -= 0.2 * (z - 0.9) + 0.2 * sq(z - 0.9);
    const mid = ss(1.05, 0.7, x) * ss(-1.15, -0.85, x);
    w -= 0.02 * mid * Math.exp(-sq((z - 0.62) / 0.13));
    if (z < 0.46) w -= 0.4 * sq(0.46 - z);
    if (x > 1.35) w -= 0.055 * sq(x - 1.35);
    if (x < -1.5) w -= 0.065 * sq(-1.5 - x);
    w += 0.01 * (1 - ss(0.478, 0.494, r)) * ss(0.28, 0.4, z);
    w += 0.024 * (1 - ss(0.5, 0.7, r)) * ss(0.34, 0.5, z);
    return w - (x > 0.97 && x < 1.08 ? 0.012 * (1 - ss(-0.006, 0.004, vent(x, z))) : 0);
  },
  top: (x, ay) => deck(x) - 0.045 * sq(ay / 0.94) + ss(1.0, 1.25, x) * 0.014 * ss(0.34, 0.5, ay),
  shoulder: 0.08,
  nose, tail, noseRound: 0.06, tailRound: 0.055,
  floor: (x) => 0.255 + 0.03 * ss(1.95, 2.35, x) + 0.06 * ss(-1.9, -2.48, x),
  cabinFrom: 1.0, midX: -0.5, cowl: 1.15,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.12);
    let w = 0.905 - 0.29 * t - 0.16 * sq(t);
    if (x < -1.2) w -= 0.07 * sq(-1.2 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.045 * sq(ay / 0.72),
  roofRound: 0.08,
  windscreen: screen([1.2, 1.1], [0.4, 1.672], 0.16, 0.84),
  rearScreen: screen([-2.38, 1.17], [-2.04, 1.64], 0.1, 0.78),
  rearRound: 0.065,
  spoiler(x, y, z) {
    const top = roofline(-1.9) - 0.09 * (-1.9 - x) - 0.045 * sq(y / 0.7);
    return smax(smax(Math.abs(z - top + 0.02) - 0.018, Math.abs(x + 2.07) - 0.19 + 0.07 * sq(y / 0.64), 0.02), Math.abs(y) - 0.67, 0.03);
  },
  dlo: [[0.92, 1.128], [0.7, 1.265], [0.38, 1.468], [0.16, 1.56], [-0.12, 1.604], [-0.6, 1.62], [-1.1, 1.6], [-1.44, 1.545], [-1.62, 1.455], [-1.69, 1.33], [-1.62, 1.225], [-1.44, 1.178], [-0.5, 1.144]],
  trimWidth: 0.018, brightFrame: true,
  pillars: [[-0.2, 1.35, 0.05, 0.042], [-1.0, 1.35, 0.18, 0.012], [-1.17, 1.35, 0.14, 0.022]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.135 - z, z - 1.642 + 0.045 * sq(ay / 0.62)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.4, 0.71 - 0.18 * (z - 1.4), 0.165, 0.05), ay - (w - 0.08)),
  rearFrame: (x, ay, z) => (z > 1.6 ? "roof" : z > 1.2 ? "trim" : ay < 0.72 ? "boot" : null),
  quarterAbove: (x, z) => x < -1.25 && z < 1.58,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: (ay, z) => kidney(ay, z) + 0.016, depth: 0.05, round: 0.008 },
    { name: "mask", shape: lower, depth: 0.05, round: 0.01 },
    { name: "mask", shape: corner, depth: 0.045, round: 0.01, reach: 0.065 },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.85 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x > 2.2) { const k = kidney(ay, z); if (k < 0.004 && k > -0.015) return "bright-grille"; }
    if (x > 2.0 && z < 0.31) return "trim";
    if (x < -2.15) {
      const e = exhaust(ay, z);
      if (e < 0) return e > -0.016 ? "bright-exhaust" : "trim";
      if (z < 0.47 && ay < 0.52 + 1.2 * (0.47 - z)) return "trim";
    }
    if (x > 0.97 && x < 1.08 && ay > 0.7 && vent(x, z) < 0) return "trim";
    return null;
  },
  doors: [0.965, -0.205, -1.265],
  bonnetSide: (x) => 0.8 - 0.055 * sq((x - 1.05) / 1.3),
  bonnetFront: (ay) => 2.31 - 0.14 * sq(ay / 0.78),
  bonnetBack: (ay) => 1.25 - 0.17 * sq(ay / 0.86),
  bumperFront: (x, ay) => (ay < 0.78 ? 1.2 : 0.77 + 0.2 * (x - 1.78)),
  bumperRear: (x) => (x < -1.9 ? 0.72 + 0.12 * (-1.9 - x) : 0),
  bootLid: (x, ay, z) => x < -2.05 && ay < 0.73 && z > 0.6 && z < 1.24,
  rocker: () => 0.42,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, frontX, roofZ, THREE }) {
  const bars = [];
  for (let y = 0.066; y < 0.37; y += 0.036) {
    const run = [];
    for (let z = 0.67; z < 0.95; z += 0.016) if (kidney(y, z) < -0.02) run.push([frontX(y, z) - 0.014, y, z]);
    if (run.length > 1) bars.push(tube(run, 0.0062, run.length * 2, 5));
  }
  add("grille", "silver", bars);
  add("intake", "satin", [0.46, 0.505, 0.55].map((z) => crossBar({ z, half: 0.005, to: 0.5, depth: 0.025, thick: 0.02 })));
  add("intake-corner", "satin", [0.46, 0.5, 0.54].map((z) => crossBar({ z, half: 0.005, from: 0.7, to: 0.86, depth: 0.02, thick: 0.02, steps: 6 })));
  add("bumper-bar", "silver", [crossBar({ z: 0.635, half: 0.011, from: 0.69, to: 0.86, depth: 0.01, thick: 0.02, steps: 8 })]);
  // Paired angular rings of light.
  add("lamp-bar", "led", [0.56, 0.73].flatMap((y) => [
    crossBar({ z: (v) => 0.83 + 0.06 * (v - 0.56), half: 0.0045, from: y, to: y + 0.1, depth: 0.012, thick: 0.01, steps: 8 }),
    crossBar({ z: (v) => 0.83 + 0.06 * (y - 0.56) + 0.9 * (v - y - 0.1), half: 0.005, from: y + 0.1, to: y + 0.135, depth: 0.012, thick: 0.01, steps: 4 }),
  ]));
  projectors([[0.61, 0.856], [0.78, 0.87]], { size: [0.045, 0.075, 0.034], lens: 0.0155, depth: 0.04 });
  handles([-0.0, -0.98], (x) => 1.0 - 0.01 * x);
  plates();
  const y = 0.66, rail = [];
  for (let x = -1.75; x <= 0.05; x += 0.2) rail.push([x, y, roofZ(x, y) + 0.022]);
  add("rails", "silver", [tube([[-1.95, y, roofZ(-1.95, y) - 0.004], ...rail, [0.2, y, roofZ(0.2, y) + 0.012], [0.32, y, roofZ(0.32, y) - 0.004]], 0.012, 50)]);
  add("mirror-arm", "trim", [tube([[0.8, 0.88, 1.125], [0.79, 0.95, 1.122], [0.77, 1.04, 1.135]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.15, 0.05, 1.145], [1.1, 0.32, 1.163], [1.01, 0.66, 1.185]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.655, half: 0.017, from: 0.7, to: 0.87, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.03, 0.06, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.6, 0, roofZ(-1.6, 0) + 0.02)]);
}
