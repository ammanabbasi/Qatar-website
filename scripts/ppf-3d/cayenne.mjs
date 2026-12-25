/** Drawn by ABK after the Porsche Cayenne (E3): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.47, -1.425];
export const WHEEL = {
  radius: 0.378, width: 0.275, track: [0.85, 0.85], z: 0.378, rim: 0.275,
  spokes: { count: 10, spread: [0.012, 0.055], width: [0.0095, 0.0095], dish: 0.024 },
};
export const SPEC = { partialCut: 1.9, plates: [0.42, 0.8], outline: [-2.42, 2.36, 1.0, 0.98, 1.6], lookAt: 0.77 };
export const BOX = { min: [-2.64, 0, 0.18], max: [2.52, 1.08, 1.8] };
export const LAMP_BOX = { min: [1.6, 0, 0.72], max: [2.52, 1.0, 1.08] };
export const MIRROR = { at: [0.72, 1.06, 1.145], half: [0.062, 0.115, 0.07], round: 0.055 };
export const CABIN = {
  seats: [[0.02, 0.4, 0.31], [-0.9, 0.4, 0.3]], seatZ: 0.75,
  dash: [0.3, 0.8, 0.18, 0.74, 0.4, 0.97], floor: [2.6, 0.82, 0.02, -0.5, 0.41, 0.78], bulkhead: [0.06, 0.78, 0.44, -1.6, 0.39, 0.93],
};

const deck = curve([[2.42, 0.81], [2.25, 0.89], [1.95, 0.972], [1.5, 1.035], [1.05, 1.082], [0.4, 1.095], [-0.6, 1.115], [-1.5, 1.14], [-2.4, 1.14]]);
const roofline = curve([[0.9, 1.53], [0.5, 1.622], [0.1, 1.67], [-0.35, 1.688], [-0.9, 1.672], [-1.5, 1.602], [-2.1, 1.48]]);

const nose = (ay, z) => {
  const a = ay / 0.97;
  return 2.43 - 0.1 * a * a - 0.24 * a ** 4 - (z > 0.66 ? 0.3 * (z - 0.66) + 0.5 * sq(z - 0.66) : 0) - (z < 0.4 ? 0.9 * sq(0.4 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.97;
  return -2.49 + 0.07 * a * a + 0.18 * a ** 4 + 0.05 * ss(0.62, 0.72, z) + 0.12 * Math.max(0, z - 0.95) + (z < 0.45 ? 1.0 * sq(0.45 - z) : 0);
};
/** Rounded lamps set into the front of the wings. */
const lamp = (ay, z) => rbox2(ay, z - 0.2 * (ay - 0.71), 0.71, 0.862, 0.19, 0.093, 0.085);
const lampDepth = (ay, z) => 0.05 + 0.08 * ss(0.78, 0.92, ay) * ss(0.84, 0.93, z);
export const lampShape = (y, z, x = 9) => Math.max(lamp(Math.abs(y), z), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.685], [0.42, 0.685], [0.45, 0.665], [0.5, 0.5], [0.47, 0.475], [-1, 0.475]]);
const corner = (ay, z) => polygon2(ay, z, [[0.52, 0.685], [0.86, 0.7], [0.905, 0.65], [0.87, 0.52], [0.565, 0.485]]);
const lower = (ay, z) => polygon2(ay, z, [[-1, 0.4], [0.72, 0.4], [0.76, 0.375], [0.7, 0.33], [-1, 0.33]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.8, 0.29, 0.07, 0.03);
/** One slim band of light right across the tail, deeper at the corners. */
const TAIL_LAMP = [[-1, 1.025], [0.5, 1.025], [0.66, 1.045], [1.3, 1.06], [1.3, 0.985], [0.72, 0.962], [0.5, 1.0], [-1, 1.0]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);
const exhaust = (ay, z) => rbox2(ay, z, 0.6, 0.385, 0.1, 0.034, 0.03);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.43, inner: 0.54, power: 2.1, trim: 0.012, doorGap: 0.07 },
  side(x, z, r) {
    let w = 0.966;
    if (z > 0.86) w -= 0.18 * (z - 0.86) + 0.35 * sq(z - 0.86);
    const mid = ss(1.0, 0.65, x) * ss(-1.0, -0.75, x);
    w -= 0.022 * mid * Math.exp(-sq((z - 0.66) / 0.18));
    if (z < 0.46) w -= 0.45 * sq(0.46 - z);
    if (x > 1.25) w -= 0.06 * sq(x - 1.25);
    if (x < -1.45) w -= 0.075 * sq(-1.45 - x);
    return w + 0.03 * (1 - ss(0.46, 0.72, r)) * ss(0.3, 0.46, z);
  },
  // Wings stand higher than the bonnet between them.
  top: (x, ay) => deck(x) - 0.04 * sq(ay / 0.93) + ss(0.95, 1.4, x) * 0.036 * ss(0.4, 0.62, ay),
  shoulder: 0.11,
  nose, tail, noseRound: 0.08, tailRound: 0.075,
  floor: (x) => 0.25 + 0.03 * ss(1.9, 2.3, x) + 0.07 * ss(-1.9, -2.48, x),
  cabinFrom: 0.98, midX: -0.5, cowl: 1.13,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.1);
    let w = 0.89 - 0.3 * t - 0.18 * sq(t);
    if (x < -0.95) w -= 0.085 * sq(-0.95 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.72),
  roofRound: 0.09,
  windscreen: screen([1.16, 1.075], [0.36, 1.625], 0.17, 0.84),
  rearScreen: screen([-2.31, 1.13], [-1.72, 1.57], 0.13, 0.78),
  rearRound: 0.08,
  spoiler(x, y, z) {
    const top = roofline(-1.62) - 0.2 * (-1.62 - x) - 0.05 * sq(y / 0.68);
    return smax(smax(Math.abs(z - top + 0.02) - 0.017, Math.abs(x + 1.82) - 0.17 + 0.07 * sq(y / 0.62), 0.02), Math.abs(y) - 0.63, 0.03);
  },
  dlo: [[0.87, 1.112], [0.64, 1.245], [0.32, 1.428], [0.08, 1.51], [-0.25, 1.552], [-0.65, 1.55], [-1.0, 1.505], [-1.32, 1.4], [-1.56, 1.275], [-1.61, 1.225], [-1.5, 1.182], [-0.5, 1.13]],
  trimWidth: 0.013,
  pillars: [[-0.22, 1.32, 0.1, 0.034], [-1.05, 1.32, 0.32, 0.016]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 1.115 - z, z - 1.595 + 0.05 * sq(ay / 0.62)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.35, 0.7 - 0.3 * (z - 1.35), 0.15, 0.06), ay - (w - 0.075)),
  rearFrame: (x, ay, z) => (z > 1.52 ? "roof" : z < 1.175 && ay < 0.7 ? "boot" : ay < 0.76 - 0.35 * (z - 1.2) ? "trim" : null),
  quarterAbove: (x, z) => x < -1.1 && (x < -1.5 || z < 1.5) && z < 1.52,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.01 },
    { name: "mask", shape: grille, depth: 0.06, round: 0.012 },
    { name: "mask", shape: corner, depth: 0.055, round: 0.012, reach: 0.085 },
    { name: "mask", shape: lower, depth: 0.05, round: 0.01, reach: 0.1 },
    { name: "trim-plate", shape: plate, depth: 0.022, round: 0.014, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.88 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x > 2.0 && z < 0.3) return "trim";
    if (x < -2.0 && z < 0.5) {
      const e = exhaust(ay, z);
      return e < 0 && e > -0.014 && x < -2.2 ? "bright-exhaust" : "trim";
    }
    if (Math.abs(x) < 1.05 && z < 0.33) return "trim";
    return null;
  },
  doors: [0.92, -0.22, -1.3],
  bonnetSide: (x) => 0.7 - 0.09 * sq((x - 1.0) / 1.3),
  bonnetFront: (ay) => 2.26 - 0.2 * sq(ay / 0.7),
  bonnetBack: (ay) => 1.21 - 0.17 * sq(ay / 0.86),
  bumperFront: (x, ay) => (ay < 0.5 ? 1 : 0.745 + 0.06 * (x - 1.75)),
  bumperRear: (x) => (x < -1.86 ? 0.7 + 0.12 * (-1.86 - x) : 0),
  bootLid: (x, ay, z) => x < -1.95 && ay < 0.72 && z > 0.68 && z < 1.2,
  rocker: () => 0.42,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, roofZ, THREE }) {
  add("grille", "satin", [0.515, 0.555, 0.595, 0.635].map((z) => crossBar({ z, half: 0.0075, to: 0.475 - 0.25 * (z - 0.5), depth: 0.02, thick: 0.03 })));
  add("grille-corner", "satin", [0.54, 0.585, 0.63].map((z) => crossBar({ z, half: 0.006, from: 0.57, to: 0.86, depth: 0.025, thick: 0.02, steps: 10 })));
  add("bumper-bar", "led", [crossBar({ z: (y) => 0.668 + 0.03 * (y - 0.55), half: 0.0045, from: 0.56, to: 0.85, depth: 0.008, thick: 0.012, steps: 10 })]);
  // Four small points of light in each lamp.
  add("lamp-bar", "led", [[0.62, 0.9], [0.77, 0.915], [0.62, 0.81], [0.77, 0.82]].map(([y, z]) => crossBar({ z, half: 0.0055, from: y, to: y + 0.055, depth: 0.014, thick: 0.01, steps: 4 })));
  projectors([[0.66, 0.862], [0.77, 0.87]], { size: [0.05, 0.066, 0.05], lens: 0.02, depth: 0.045 });
  handles([-0.03, -1.0], (x) => 0.97 - 0.02 * x);
  plates();
  const y = 0.64, rail = [];
  for (let x = -1.4; x <= 0.0; x += 0.2) rail.push([x, y, roofZ(x, y) + 0.02]);
  add("rails", "trim", [tube([[-1.55, y, roofZ(-1.55, y) - 0.004], ...rail, [0.14, y, roofZ(0.14, y) + 0.01], [0.26, y, roofZ(0.26, y) - 0.004]], 0.011, 50)]);
  add("mirror-arm", "trim", [tube([[0.76, 0.87, 1.1], [0.75, 0.93, 1.098], [0.73, 1.02, 1.11]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.12, 0.05, 1.125], [1.07, 0.32, 1.143], [0.98, 0.66, 1.165]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.545, half: 0.01, from: 0.68, to: 0.87, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.028, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.35, 0, roofZ(-1.35, 0) + 0.02)]);
}
