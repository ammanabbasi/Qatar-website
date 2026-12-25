/** Drawn by ABK after the Ford Mustang (S650): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT as ALL, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.42, -1.3];
export const WHEEL = {
  radius: 0.346, width: 0.265, track: [0.81, 0.825], z: 0.346, rim: 0.268,
  spokes: { count: 5, spread: [0.016, 0.082], width: [0.014, 0.011], dish: 0.034 },
};
export const SPEC = { partialCut: 1.82, plates: [0.4, 0.55], outline: [-2.36, 2.36, 0.97, 0.76, 1.24], lookAt: 0.65 };
export const BOX = { min: [-2.58, 0, 0.12], max: [2.5, 1.04, 1.5] };
export const LAMP_BOX = { min: [1.7, 0, 0.56], max: [2.5, 1.0, 0.86] };
export const MIRROR = { at: [0.56, 1.01, 1.035], half: [0.056, 0.105, 0.058], round: 0.042 };
export const CABIN = {
  seats: [[-0.22, 0.36, 0.28]], seatZ: 0.54,
  dash: [0.3, 0.74, 0.16, 0.52, 0.37, 0.84], floor: [1.9, 0.74, 0.02, -0.3, 0.37, 0.75], bulkhead: [0.06, 0.72, 0.44, -1.1, 0.36, 0.76],
};

const deck = curve([[2.42, 0.795], [2.25, 0.848], [1.9, 0.91], [1.45, 0.955], [1.0, 0.985], [0.4, 0.955], [-0.4, 0.95], [-1.1, 0.985], [-1.7, 1.03], [-2.1, 1.03], [-2.45, 1.035]]);
const roofline = curve([[0.6, 1.29], [0.25, 1.36], [-0.1, 1.393], [-0.4, 1.394], [-0.8, 1.345], [-1.2, 1.245], [-1.65, 1.105], [-2.0, 0.99]]);
const hip = (x) => 0.02 * Math.exp(-sq((x - 1.4) / 0.5)) + 0.036 * Math.exp(-sq((x + 1.35) / 0.55));

const nose = (ay, z) => {
  const a = ay / 0.93;
  return 2.415 - 0.08 * a * a - 0.2 * a ** 4 - (z > 0.74 ? 0.3 * (z - 0.74) + 1.5 * sq(z - 0.74) : 0.1 * (0.74 - z)) - (z < 0.3 ? 0.8 * sq(0.3 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.95;
  return -2.395 + 0.05 * a * a + 0.14 * a ** 4 + 0.075 * ss(0.68, 0.76, z) - 0.075 * ss(0.88, 1.0, z) + (z < 0.42 ? 1.0 * sq(0.42 - z) : 0);
};
/** Flat-topped lamps tucked under the edge of the bonnet. */
const LAMP = [[0.54, 0.735], [0.72, 0.762], [0.9, 0.8], [0.92, 0.765], [0.86, 0.68], [0.7, 0.655], [0.58, 0.66]];
const lampDepth = (ay, z) => 0.05 + 0.13 * ss(0.78, 0.9, ay) * ss(0.7, 0.78, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = (ay, z) => polygon2(ay, z, [[-1, 0.735], [0.47, 0.735], [0.555, 0.565], [0.45, 0.455], [-1, 0.445]]);
const slot = (ay, z) => polygon2(ay, z, [[-1, 0.345], [0.4, 0.345], [0.46, 0.27], [-1, 0.255]]);
const corner = (ay, z) => polygon2(ay, z, [[0.63, 0.5], [0.8, 0.505], [0.86, 0.44], [0.85, 0.3], [0.58, 0.285], [0.56, 0.345]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.55, 0.29, 0.07, 0.02);
/** Three upright bars a side, each bent back at the middle, in a dark panel. */
const panel = (ay, z) => polygon2(ay, z, [[0.4, 0.9], [1.0, 0.935], [1.0, 0.75], [0.46, 0.745], [0.37, 0.82]]);
const lampRear = (ay, z) => {
  let v = 1;
  for (const c of [0.49, 0.625, 0.76]) v = Math.min(v, Math.abs(ay - c - 0.55 * Math.max(0, z - 0.83)) - 0.042);
  return Math.max(v, panel(ay, z) + 0.014);
};

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.388, inner: 0.49, power: 2.05, trim: 0.012 },
  side(x, z, r) {
    const up = z - (0.8 - 0.015 * x);
    let w = 0.935 + 0.022 * ss(-0.4, -1.2, x) - smax(0.36 * up + 0.3 * sq(Math.max(0, up)), -0.03 * up, 0.016);
    const mid = ss(1.05, 0.65, x) * ss(-0.95, -0.55, x);
    w -= 0.036 * mid * Math.exp(-sq((z - 0.55) / 0.17));
    if (z < 0.4) w -= 0.5 * sq(0.4 - z) * (1 - 0.8 * mid);
    w += 0.024 * mid * (1 - ss(0.25, 0.32, z));
    if (x > 1.15) w -= 0.045 * sq(x - 1.15);
    if (x < -1.5) w -= 0.07 * sq(-1.5 - x);
    return w + 0.026 * (1 - ss(0.4, 0.6, r)) * ss(0.26, 0.4, z);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.86) + hip(x) * ss(0.45, 0.72, ay) + 0.012 * ss(0.3, 0.42, ay) * ss(1.0, 1.3, x),
  shoulder: 0.075,
  nose, tail, noseRound: 0.045, tailRound: 0.03,
  floor: (x) => 0.165 + 0.01 * ss(1.95, 2.35, x) + 0.1 * ss(-1.85, -2.38, x),
  cabinFrom: 0.82, midX: -0.3, cowl: 1.03,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.98);
    let w = 0.84 - 0.4 * t - 0.3 * sq(t);
    if (x < -0.6) w -= 0.12 * sq(-0.6 - x);
    if (x > 0.1) w -= 0.05 * sq(x - 0.1);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.65),
  roofRound: 0.09,
  windscreen: screen([1.06, 0.985], [0.18, 1.37], 0.19, 0.8),
  rearScreen: screen([-1.9, 1.025], [-0.62, 1.385], 0.1, 0.7),
  rearRound: 0.1,
  join: 0.035,
  spoiler(x, y, z) {
    const top = 1.062 - 0.03 * sq(y / 0.8);
    return smax(smax(Math.abs(z - top) - 0.012, Math.abs(x + 2.34 - 0.12 * sq(y / 0.8)) - 0.07, 0.015), Math.abs(y) - 0.78, 0.02);
  },
  dlo: [[0.67, 0.99], [0.44, 1.11], [0.12, 1.25], [-0.1, 1.292], [-0.35, 1.298], [-0.66, 1.272], [-0.98, 1.2], [-1.19, 1.125], [-1.05, 1.06], [-0.85, 1.0], [-0.6, 0.985]],
  trimWidth: 0.013,
  pillars: [[-0.68, 1.12, -0.12, 0.024]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 1.018 - z, z - 1.334 + 0.05 * sq(ay / 0.58)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.07), 1.085 - z, z - 1.332 + 0.05 * sq(ay / 0.58)),
  rearFrame: (x, ay, z) => (z < 1.085 && ay < 0.62 ? "boot" : null),
  quarterAbove: (x, z) => x < -0.72 && (x < -1.0 || z < 1.29),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: grille, depth: 0.07, round: 0.01 },
    { name: "mask", shape: slot, depth: 0.05, round: 0.01 },
    { name: "mask", shape: corner, depth: 0.055, round: 0.01, reach: 0.08 },
    { name: "trim-plate", shape: plate, depth: 0.02, round: 0.01, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -2.05) {
      if (lampRear(ay, z) < 0) return "lamp-rear";
      if (panel(ay, z) < 0 && x < -2.12) return "trim";
    }
    if (x > 1.9 && z < 0.215) return "trim";
    if (x < -1.85 && z < 0.45 && ay < 0.95 - 0.9 * (z - 0.25)) return "trim";
    if (Math.abs(x) < 1.02 && z < 0.21) return "trim";
    // Vent in the middle of the bonnet.
    if (x > 1.62 && x < 1.84 && z > 0.8 && ay < 0.2 + 0.12 * (x - 1.62)) return "trim";
    return null;
  },
  doors: [0.73, -0.67, undefined],
  doorLean: 0.02,
  bonnetSide: (x) => 0.74 - 0.06 * sq((x - 1.0) / 1.3),
  bonnetFront: (ay) => 2.31 - 0.13 * sq(ay / 0.72),
  bonnetBack: (ay) => 1.115 - 0.18 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.74 ? 1 : 0.64 + 0.2 * (x - 1.76)),
  bumperRear: (x) => (x < -1.72 ? 0.7 + 0.1 * (-1.72 - x) : 0),
  bootLid: (x, ay, z) => x < -1.3 && ay < 0.64 && z > 0.725,
  rocker: () => 0.285,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, rearX, THREE }) {
  const mesh = [];
  for (let row = 0; row < 7; row++) {
    const z = 0.48 + row * 0.036, end = z < 0.565 ? 0.46 + (z - 0.455) * 0.95 : 0.555 - (z - 0.565) * 0.5;
    for (let y = row % 2 ? 0 : 0.032; y < end - 0.03; y += 0.064) mesh.push(crossBar({ z, half: 0.0065, from: Math.max(0, y - 0.019), to: Math.min(end - 0.01, y + 0.019), depth: 0.02, thick: 0.02, steps: 2 }));
  }
  add("mesh", "satin", mesh);
  add("intake", "satin", [0.285, 0.315].map((z) => crossBar({ z, half: 0.0045, to: 0.41, depth: 0.02, thick: 0.02 })));
  add("intake-corner", "satin", [0.325, 0.36, 0.395, 0.43].map((z) => crossBar({ z, half: 0.0045, from: 0.61, to: 0.83, depth: 0.025, thick: 0.02, steps: 8 })));
  // Three bars of light along the top of each lamp.
  add("lamp-bar", "led", [0.575, 0.68, 0.785].map((y) => crossBar({ z: (v) => 0.728 + 0.17 * (v - 0.6), half: 0.0065, from: y, to: y + 0.088, depth: 0.01, thick: 0.012, steps: 5 })));
  projectors([[0.62, 0.69], [0.72, 0.703], [0.81, 0.722]], { size: [0.045, 0.055, 0.034], lens: 0.0135, depth: 0.045 });
  handles([-0.42], 0.855, "handle");
  plates();
  add("mirror-arm", "trim", [tube([[0.6, 0.81, 0.985], [0.59, 0.88, 0.988], [0.57, 0.96, 1.0]], 0.016, 10, 8)]);
  add("wiper", "trim", [tube([[0.98, 0.05, 1.032], [0.93, 0.3, 1.047], [0.82, 0.62, 1.072]], 0.006, 16, 6)]);
  const pipe = [];
  for (const y of [0.52, 0.63]) {
    const x = rearX(y, 0.33) + 0.02;
    pipe.push(new THREE.CylinderGeometry(0.045, 0.045, 0.1, 28, 1, true).rotateZ(Math.PI / 2).translate(x, y, 0.33), new THREE.TorusGeometry(0.045, 0.0045, 8, 28).rotateY(Math.PI / 2).translate(x - 0.05, y, 0.33));
  }
  add("exhaust", "chrome", pipe);
  add("antenna", "trim", [new THREE.ConeGeometry(0.024, 0.045, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-0.7, 0, 1.38)]);
}
