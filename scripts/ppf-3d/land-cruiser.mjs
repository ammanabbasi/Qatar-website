/** Drawn by ABK after the Toyota Land Cruiser 300: its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.43, -1.42];
export const WHEEL = {
  radius: 0.4, width: 0.27, track: [0.84, 0.84], z: 0.4, rim: 0.272,
  spokes: { count: 6, spread: [0.03, 0.1], width: [0.02, 0.018], dish: 0.03 },
};
export const SPEC = { partialCut: 1.93, plates: [0.555, 0.985], outline: [-2.5, 2.38, 0.99, 1.15, 1.88], lookAt: 0.86 };
export const BOX = { min: [-2.68, 0, 0.24], max: [2.5, 1.06, 1.98] };
export const LAMP_BOX = { min: [1.8, 0, 0.92], max: [2.5, 1.02, 1.2] };
export const MIRROR = { at: [0.6, 1.07, 1.39], half: [0.062, 0.125, 0.085], round: 0.05 };
export const CABIN = {
  seats: [[-0.05, 0.4, 0.34], [-0.95, 0.4, 0.34]], seatZ: 0.99,
  dash: [0.3, 0.82, 0.2, 0.68, 0.41, 1.2], floor: [3.1, 0.84, 0.02, -0.75, 0.42, 0.9], bulkhead: [0.06, 0.8, 0.5, -1.85, 0.4, 1.1],
};

const deck = curve([[2.42, 1.152], [2.25, 1.196], [1.9, 1.238], [1.4, 1.272], [0.95, 1.3], [0.6, 1.325], [-0.6, 1.33], [-1.6, 1.345], [-2.5, 1.35]]);
const roofline = curve([[0.6, 1.715], [0.3, 1.806], [0, 1.858], [-0.5, 1.886], [-1.2, 1.888], [-1.8, 1.872], [-2.3, 1.832]]);

const nose = (ay, z) => {
  const a = ay / 0.95;
  return 2.385 - 0.05 * a * a - 0.17 * a ** 4 + 0.022 * (1 - ss(0.63, 0.69, z)) - (z > 0.85 ? 0.12 * (z - 0.85) : 0) - (z < 0.5 ? 1.3 * sq(0.5 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.95;
  return -2.525 + 0.03 * a * a + 0.12 * a ** 4 + 0.05 * ss(0.73, 0.79, z) + 0.05 * Math.max(0, z - 0.9) + (z < 0.55 ? 1.5 * sq(0.55 - z) : 0);
};

/** Lamps level with the top of the grille, cut off by it at a slant. */
const LAMP = [[0.55, 0.985], [0.905, 1.0], [0.93, 1.03], [0.925, 1.1], [0.88, 1.128], [0.565, 1.122]];
const lampDepth = (ay, z) => 0.055 + 0.13 * ss(0.8, 0.9, ay);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const GRILLE = [[-1, 1.142], [0.49, 1.142], [0.535, 1.115], [0.515, 0.95], [0.45, 0.79], [0.415, 0.765], [-1, 0.765]];
const grille = (ay, z) => polygon2(ay, z, GRILLE);
/** Dark surround: down the outside of the grille, below the lamps, and across under it. */
const SIDE = [[0.6, 0.985], [0.84, 0.99], [0.79, 0.86], [0.755, 0.7], [0.69, 0.662], [-1, 0.662], [-1, 0.722], [0.5, 0.722], [0.565, 0.79]];
const surround = (ay, z) => polygon2(ay, z, SIDE);
const slot = (ay, z) => rbox2(ay, z, 0, 0.598, 0.47 + 0.5 * (z - 0.598), 0.021, 0.012);
const fog = (ay, z) => rbox2(ay - 0.25 * (z - 0.52), z, 0.785, 0.52, 0.1, 0.046, 0.02);
const plate = (ay, z) => rbox2(ay, z, 0, 0.985, 0.32, 0.085, 0.03);
const TAIL_LAMP = [[0.5, 1.17], [0.535, 1.15], [1.2, 1.15], [1.2, 1.305], [0.6, 1.305], [0.52, 1.29]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.468, inner: 0.52, power: 2.6, trim: 0.012, doorGap: 0.075 },
  side(x, z, r) {
    let w = 0.94;
    // Upright flanks: a soft shoulder above, the sill flaring out below.
    if (z > 1.0) w -= 0.05 * sq((z - 1.0) / 0.3);
    const mid = ss(1.0, 0.72, x) * ss(-1.02, -0.7, x);
    w -= mid * (0.022 * ss(0.5, 0.75, z) * (1 - ss(1.0, 1.2, z)) + 0.012 * Math.exp(-sq((z - 0.615) / 0.03)));
    if (z < 0.5) w -= 0.3 * sq(0.5 - z);
    if (x > 1.5) w -= 0.05 * sq(x - 1.5);
    if (x < -1.7) w -= 0.07 * sq(-1.7 - x);
    // Squared-off wheel arches standing proud of the body.
    w += 0.03 * (1 - ss(0.555, 0.585, r)) * ss(0.3, 0.42, z);
    return w + 0.024 * (1 - ss(0.58, 0.82, r)) * ss(0.42, 0.62, z);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.9) + ss(0.8, 1.05, x) * (0.02 * ss(0.3, 0.46, ay) - 0.012 * (1 - ss(0.1, 0.3, ay))) * (1 - 0.5 * ss(1.9, 2.4, x)),
  shoulder: (x) => 0.075 + 0.02 * ss(1.6, 2.2, x),
  nose, tail, noseRound: 0.055, tailRound: 0.06,
  floor: (x) => 0.36 + 0.03 * ss(1.95, 2.35, x) + 0.09 * ss(-1.9, -2.45, x),
  floorTrim: 0.01,
  cabinFrom: 1.2, midX: -0.5, cowl: 1.375,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.33);
    let w = 0.892 - 0.18 * t - 0.12 * sq(t);
    if (x < -1.5) w -= 0.06 * sq(-1.5 - x);
    if (x > 0.05) w -= 0.05 * sq(x - 0.05);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.03 * sq(ay / 0.72) + 0.01 * ss(0.2, 0.28, ay) * ss(0.2, -0.2, x),
  roofRound: 0.075,
  windscreen: screen([0.985, 1.318], [0.285, 1.79], 0.13, 0.84),
  rearScreen: screen([-2.45, 1.33], [-2.26, 1.83], 0.06, 0.78),
  rearRound: 0.06,
  spoiler(x, y, z) {
    const ay = Math.abs(y);
    const top = roofline(-2.05) + 0.1 * (x + 2.05) - 0.03 * sq(y / 0.72);
    return smax(smax(Math.abs(z - top + 0.02) - 0.019, Math.abs(x + 2.2) - 0.2 + 0.06 * sq(y / 0.65), 0.02), ay - 0.69, 0.03);
  },
  dlo: [[0.74, 1.342], [0.6, 1.445], [0.33, 1.668], [0.2, 1.738], [0.05, 1.775], [-0.35, 1.8], [-1.2, 1.806], [-1.68, 1.792], [-1.84, 1.745], [-1.885, 1.63], [-1.8, 1.49], [-1.62, 1.415], [-1.32, 1.378], [-0.6, 1.348]],
  trimWidth: 0.022,
  brightFrame: true,
  pillars: [[-0.335, 1.55, 0.03, 0.038], [-0.965, 1.55, 0.03, 0.01], [-1.25, 1.55, 0.2, 0.024]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.055), 1.352 - z, z - 1.762 + 0.04 * sq(ay / 0.66)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.575, 0.72 - 0.16 * (z - 1.575), 0.185, 0.05), ay - (w - 0.075)),
  rearFrame: (x, ay, z) => (z > 1.82 ? "roof" : ay < 0.79 - 0.16 * (z - 1.5) ? "boot" : "rear-quarters"),
  quarterAbove: (x, z) => x < -1.28 && z < 1.82,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.008 },
    { name: "mask", shape: grille, depth: 0.055, round: 0.008 },
    { name: "mask", shape: surround, depth: 0.04, round: 0.008 },
    { name: "mask", shape: slot, depth: 0.05, round: 0.008 },
    { name: "mask", shape: fog, depth: 0.045, round: 0.01 },
    { name: "trim-plate", shape: plate, depth: 0.02, round: 0.012, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -2.12 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -2.2 && z > 0.755 && z < 0.785 && ay < 0.72) return "trim";
    if (x < -2.2 && rbox2(ay, z, 0.79, 0.63, 0.14, 0.035, 0.015) < 0) return "trim";
    if (x > 2.0 && z < 0.42) return "trim";
    if (x < -2.0 && z < 0.47) return "trim";
    return null;
  },
  doors: [0.8, -0.335, -1.33],
  doorLean: 0,
  bonnetSide: (x) => 0.795 - 0.05 * sq((x - 0.9) / 1.4),
  bonnetFront: (ay) => 2.31 - 0.13 * sq(ay / 0.8),
  bonnetBack: (ay) => 1.03 - 0.14 * sq(ay / 0.84),
  bumperFront: (x, ay) => (ay < 0.7 ? 1.4 : 0.74 + 0.25 * ss(2.12, 2.3, x)),
  bumperRear: (x) => (x < -1.86 ? 0.772 : 0),
  bootLid: (x, ay, z) => x < -2.2 && ay < 0.79 && z > 0.78 && z < 1.36,
  rocker: () => 0.51,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, crossBar, projectors, handles, plates, roofZ, THREE }) {
  // Three broad bright bars with a thin one under each.
  const wide = [1.098, 0.985, 0.872], thin = [1.045, 0.932, 0.82];
  add("grille", "silver", [
    ...wide.map((z, i) => crossBar({ z, half: 0.0235, to: 0.505 - 0.028 * i, depth: 0.012, thick: 0.03 })),
    ...thin.map((z, i) => crossBar({ z, half: 0.0065, to: 0.5 - 0.03 * i, depth: 0.018, thick: 0.02 })),
    crossBar({ z: 0.779, half: 0.009, to: 0.42, depth: 0.01, thick: 0.02 }),
  ]);
  add("fins", "trim", [0.94, 0.885, 0.83, 0.775].map((z) => crossBar({ z, half: 0.008, from: 0.585 + 0.35 * Math.max(0, 0.83 - z), to: 0.8 - 0.55 * (0.96 - z), depth: 0.008, thick: 0.03, steps: 10 })));
  add("bumper-bar", "silver", [crossBar({ z: 0.583, half: 0.007, to: 0.46, depth: 0.008, thick: 0.02 }), crossBar({ z: 0.482, half: 0.007, from: 0.69, to: 0.87, depth: 0.012, thick: 0.02, steps: 10 })]);
  add("lamp-bar", "led", [crossBar({ z: 1.02, half: 0.007, from: 0.575, to: 0.885, depth: 0.012, thick: 0.012 }), crossBar({ z: (y) => 1.02 + (y - 0.875) * 7, half: 0.006, from: 0.875, to: 0.886, depth: 0.016, thick: 0.012, steps: 4 })]);
  projectors([0.63, 0.71, 0.79].map((y) => [y, 1.078]), { size: [0.05, 0.066, 0.045], lens: 0.017, depth: 0.05 });
  handles([-0.17, -1.12], 1.165, "silver");
  plates();
  const y = 0.7, rail = [];
  for (let x = -1.85; x <= -0.02; x += 0.2) rail.push([x, y, roofZ(x, y) + 0.045]);
  add("rails", "trim", [tube([[-2.0, y, roofZ(-2.0, y) - 0.002], [-1.94, y, roofZ(-1.94, y) + 0.03], ...rail, [0.1, y, roofZ(0.1, y) + 0.03], [0.2, y, roofZ(0.2, y) - 0.002]], 0.019, 60), box(0.13, 0.026, 0.05, -0.95, y, roofZ(-0.95, y) + 0.02)]);
  add("side-step", "trim", [box(2.02, 0.12, 0.035, 0.0, 0.9, 0.37)]);
  add("mirror-arm", "trim", [tube([[0.66, 0.88, 1.29], [0.65, 0.95, 1.285], [0.61, 1.03, 1.315]], 0.026, 10, 8)]);
  add("wiper", "trim", [tube([[0.96, 0.06, 1.352], [0.91, 0.32, 1.376], [0.85, 0.66, 1.392]], 0.007, 16, 6), tube([[0.965, 0.0, 1.35], [0.94, 0.2, 1.36]], 0.007, 8, 6)]);
  add("tail-garnish", "silver", [crossBar({ z: 1.14, half: 0.011, to: 0.33, depth: 0.0, thick: 0.02, rear: true })]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.648, half: 0.01, from: 0.67, to: 0.9, depth: 0.002, thick: 0.02, rear: true, steps: 8 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.03, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.7, 0, roofZ(-1.7, 0) + 0.02)]);
}
