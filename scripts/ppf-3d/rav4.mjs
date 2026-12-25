/** Drawn by ABK after the Toyota RAV4 (XA50): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.365, -1.325];
export const WHEEL = {
  radius: 0.362, width: 0.235, track: [0.8, 0.8], z: 0.362, rim: 0.25,
  spokes: { count: 5, spread: [0.028, 0.066], width: [0.015, 0.02], dish: 0.024 },
};
export const SPEC = { partialCut: 1.82, plates: [0.525, 0.86], outline: [-2.26, 2.24, 0.93, 0.98, 1.6], lookAt: 0.76 };
export const BOX = { min: [-2.48, 0, 0.18], max: [2.4, 1.02, 1.76] };
export const LAMP_BOX = { min: [1.6, 0, 0.72], max: [2.4, 0.98, 1.04] };
export const MIRROR = { at: [0.7, 1.0, 1.135], half: [0.058, 0.112, 0.07], round: 0.045 };
export const CABIN = {
  seats: [[0.0, 0.37, 0.3], [-0.86, 0.37, 0.3]], seatZ: 0.74,
  dash: [0.3, 0.76, 0.16, 0.7, 0.38, 0.96], floor: [2.5, 0.78, 0.02, -0.5, 0.39, 0.76], bulkhead: [0.06, 0.74, 0.44, -1.56, 0.37, 0.92],
};

const deck = curve([[2.32, 0.92], [2.15, 0.972], [1.85, 1.018], [1.4, 1.052], [1.0, 1.078], [0.4, 1.085], [-0.6, 1.1], [-1.5, 1.13], [-2.4, 1.15]]);
const roofline = curve([[0.8, 1.52], [0.45, 1.6], [0.1, 1.638], [-0.4, 1.655], [-1.0, 1.65], [-1.6, 1.615], [-2.1, 1.55]]);

const nose = (ay, z) => {
  const a = ay / 0.9;
  return 2.285 - 0.09 * a * a - 0.2 * a ** 4 - (z > 0.72 ? 0.32 * (z - 0.72) : 0) - (z < 0.42 ? 0.8 * sq(0.42 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.9;
  return -2.315 + 0.05 * a * a + 0.15 * a ** 4 + 0.05 * ss(0.62, 0.7, z) + 0.1 * Math.max(0, z - 0.85) + (z < 0.45 ? 1.0 * sq(0.45 - z) : 0);
};
const LAMP = [[0.41, 0.815], [0.45, 0.872], [0.66, 0.91], [0.92, 0.98], [0.935, 0.93], [0.8, 0.842], [0.6, 0.8]];
const lampDepth = (ay, z) => 0.045 + 0.24 * ss(0.76, 0.9, ay) * ss(0.86, 0.95, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const slot = (ay, z) => rbox2(ay, z, 0, 0.862, 0.4, 0.011, 0.005);
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.8], [0.29, 0.8], [0.355, 0.69], [0.345, 0.645], [-1, 0.64]]);
const intake = (ay, z) => polygon2(ay, z, [[-1, 0.59], [0.32, 0.59], [0.4, 0.545], [0.66, 0.4], [0.64, 0.36], [-1, 0.36]]);
const fog = (ay, z) => polygon2(ay, z, [[0.71, 0.66], [0.8, 0.675], [0.835, 0.6], [0.8, 0.47], [0.735, 0.46], [0.745, 0.56]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.86, 0.29, 0.07, 0.03);
/** Lamps come to a point on the flank and slim down towards the plate. */
const TAIL_LAMP = [[0.38, 0.985], [0.4, 1.035], [0.72, 1.105], [1.2, 1.12], [1.2, 0.965], [0.66, 0.955]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.412, inner: 0.52, power: 2.6, trim: 0.045, doorGap: 0.062 },
  side(x, z, r) {
    let w = 0.906;
    if (z > 0.88) w -= 0.16 * (z - 0.88) + 0.2 * sq(z - 0.88);
    // Angular shoulders over the wheels with a hollow between them.
    const mid = ss(0.95, 0.6, x) * ss(-1.0, -0.72, x);
    w -= 0.022 * mid * ss(0.42, 0.62, z) * (1 - ss(0.86, 1.0, z));
    if (z < 0.44) w -= 0.4 * sq(0.44 - z);
    if (x > 1.2) w -= 0.055 * sq(x - 1.2);
    if (x < -1.4) w -= 0.06 * sq(-1.4 - x);
    w += 0.018 * (1 - ss(0.45, 0.465, r)) * ss(0.26, 0.38, z);
    return w + 0.022 * (1 - ss(0.5, 0.66, r)) * ss(0.4, 0.55, z);
  },
  top: (x, ay) => deck(x) - 0.035 * sq(ay / 0.88) + ss(0.9, 1.15, x) * 0.018 * ss(0.3, 0.46, ay),
  shoulder: 0.06,
  nose, tail, noseRound: 0.05, tailRound: 0.045,
  floor: (x) => 0.255 + 0.03 * ss(1.8, 2.2, x) + 0.09 * ss(-1.75, -2.3, x),
  cabinFrom: 0.98, midX: -0.5, cowl: 1.12,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.09);
    let w = 0.855 - 0.26 * t - 0.16 * sq(t);
    if (x < -1.1) w -= 0.07 * sq(-1.1 - x);
    if (x > 0.15) w -= 0.05 * sq(x - 0.15);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.04 * sq(ay / 0.7),
  roofRound: 0.07,
  windscreen: screen([1.09, 1.072], [0.34, 1.6], 0.15, 0.8),
  rearScreen: screen([-2.2, 1.14], [-1.86, 1.58], 0.09, 0.75),
  rearRound: 0.055,
  spoiler(x, y, z) {
    const top = roofline(-1.75) - 0.08 * (-1.75 - x) - 0.04 * sq(y / 0.68);
    return smax(smax(Math.abs(z - top + 0.02) - 0.018, Math.abs(x + 1.9) - 0.19 + 0.07 * sq(y / 0.62), 0.02), Math.abs(y) - 0.65, 0.03);
  },
  dlo: [[0.82, 1.1], [0.62, 1.225], [0.34, 1.412], [0.14, 1.5], [-0.1, 1.538], [-0.6, 1.552], [-1.05, 1.535], [-1.22, 1.5], [-1.5, 1.255], [-1.47, 1.165], [-1.3, 1.135], [-0.5, 1.112]],
  trimWidth: 0.014, brightFrame: true,
  pillars: [[-0.2, 1.3, 0.04, 0.042], [-0.93, 1.3, 0.16, 0.012], [-1.06, 1.3, 0.05, 0.018]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.105 - z, z - 1.572 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.345, 0.68 - 0.18 * (z - 1.345), 0.155, 0.05), ay - (w - 0.08)),
  rearFrame: (x, ay, z) => (z > 1.545 ? "roof" : z > 1.15 ? "trim" : null),
  quarterAbove: (x, z) => x < -1.15 && z < 1.515,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: slot, depth: 0.03, round: 0.005 },
    { name: "mask", shape: grille, depth: 0.05, round: 0.008 },
    { name: "mask", shape: intake, depth: 0.05, round: 0.01 },
    { name: "mask", shape: fog, depth: 0.04, round: 0.008, reach: 0.06 },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.75 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x < -2.1 && ay < 0.4 && z > 0.995 && z < 1.025) return "bright-tail";
    if (x > 1.9 && z < 0.345) return ay < 0.44 && z > 0.29 ? "bright-skid" : "trim";
    if (x < -1.7 && z < 0.4) return "trim";
    if (x < -2.05 && z < 0.6 && ay < 0.5 + 1.0 * (z - 0.4)) return z < 0.46 && ay < 0.5 ? "bright-skid" : "trim";
    if (Math.abs(x) < 1.0 && z < 0.368) return "trim";
    return null;
  },
  doors: [0.87, -0.205, -1.15],
  bonnetSide: (x) => 0.735 - 0.05 * sq((x - 0.95) / 1.2),
  bonnetFront: (ay) => 2.135 - 0.13 * sq(ay / 0.72),
  bonnetBack: (ay) => 1.13 - 0.16 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.72 ? 1.2 : 0.78 + 0.3 * (x - 1.62)),
  bumperRear: (x) => (x < -1.74 ? 0.7 + 0.2 * (-1.74 - x) : 0),
  bootLid: (x, ay, z) => x < -1.9 && ay < 0.72 && z > 0.665 && z < 1.16,
  rocker: () => 0.45,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, roofZ, THREE }) {
  const mesh = [];
  for (let row = 0; row < 4; row++) {
    const z = 0.665 + row * 0.036, end = 0.35 - 0.55 * Math.max(0, z - 0.69);
    for (let y = row % 2 ? 0 : 0.03; y < end - 0.02; y += 0.06) mesh.push(crossBar({ z, half: 0.0075, from: Math.max(0, y - 0.018), to: Math.min(end - 0.006, y + 0.018), depth: 0.01, thick: 0.02, steps: 2 }));
  }
  add("mesh", "satin", mesh);
  add("intake", "satin", [0.4, 0.44].map((z) => crossBar({ z, half: 0.005, to: 0.58 - 1.4 * (z - 0.4), depth: 0.02, thick: 0.02 })));
  add("lamp-bar", "led", [
    crossBar({ z: (y) => 0.862 + 0.23 * (y - 0.47), half: 0.0048, from: 0.47, to: 0.86, depth: 0.01, thick: 0.01 }),
    crossBar({ z: (y) => 0.82 + 0.13 * (y - 0.47), half: 0.0035, from: 0.47, to: 0.7, depth: 0.01, thick: 0.01 }),
  ]);
  projectors([[0.55, 0.842], [0.64, 0.86], [0.73, 0.882]], { size: [0.045, 0.05, 0.03], lens: 0.0125, depth: 0.04 });
  handles([-0.02, -0.88], 0.965);
  plates();
  const y = 0.62, rail = [];
  for (let x = -1.6; x <= 0.0; x += 0.2) rail.push([x, y, roofZ(x, y) + 0.03]);
  add("rails", "trim", [tube([[-1.78, y, roofZ(-1.78, y) - 0.004], ...rail, [0.14, y, roofZ(0.14, y) + 0.018], [0.25, y, roofZ(0.25, y) - 0.004]], 0.014, 50)]);
  add("mirror-arm", "trim", [tube([[0.74, 0.84, 1.09], [0.73, 0.89, 1.088], [0.71, 0.96, 1.1]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.05, 0.05, 1.112], [1.0, 0.3, 1.13], [0.92, 0.62, 1.15]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.56, half: 0.01, from: 0.52, to: 0.64, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.028, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.5, 0, roofZ(-1.5, 0) + 0.02)]);
}
