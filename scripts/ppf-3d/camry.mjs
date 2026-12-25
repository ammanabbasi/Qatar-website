/** Drawn by ABK after the Toyota Camry (XV80): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.42, -1.405];
export const WHEEL = {
  radius: 0.338, width: 0.232, track: [0.795, 0.795], z: 0.338, rim: 0.238,
  spokes: { count: 10, spread: [0.014, 0.04], width: [0.0095, 0.009], dish: 0.022 },
};
export const SPEC = { partialCut: 1.82, plates: [0.52, 0.79], outline: [-2.46, 2.36, 0.93, 0.8, 1.36], lookAt: 0.66 };
export const BOX = { min: [-2.66, 0, 0.14], max: [2.5, 1.0, 1.52] };
export const LAMP_BOX = { min: [1.7, 0, 0.58], max: [2.5, 0.98, 0.86] };
export const MIRROR = { at: [0.72, 0.985, 1.035], half: [0.056, 0.108, 0.06], round: 0.042 };
export const CABIN = {
  seats: [[0.0, 0.36, 0.27], [-0.86, 0.36, 0.26]], seatZ: 0.6,
  dash: [0.3, 0.74, 0.16, 0.74, 0.37, 0.86], floor: [2.3, 0.76, 0.02, -0.4, 0.38, 0.76], bulkhead: [0.06, 0.72, 0.4, -1.42, 0.36, 0.78],
};

const deck = curve([[2.4, 0.7], [2.2, 0.775], [1.85, 0.85], [1.4, 0.915], [1.0, 0.955], [0.3, 0.975], [-0.6, 0.995], [-1.3, 1.03], [-1.9, 1.065], [-2.3, 1.075], [-2.55, 1.082]]);
const roofline = curve([[0.9, 1.32], [0.5, 1.4], [0.1, 1.437], [-0.3, 1.445], [-0.8, 1.42], [-1.3, 1.345], [-1.8, 1.23]]);
const crease = (x) => 0.8 - 0.03 * x;

const nose = (ay, z) => {
  const a = ay / 0.9;
  return 2.415 - 0.1 * a * a - 0.2 * a ** 4 - 0.045 * ss(0.72, 0.62, z) * ss(0.52, 0.6, z) - (z > 0.6 ? 0.2 * (z - 0.6) + 1.1 * sq(z - 0.6) : 0) - (z < 0.33 ? 0.9 * sq(0.33 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.9;
  return -2.52 + 0.06 * a * a + 0.16 * a ** 4 + 0.05 * ss(0.62, 0.7, z) - 0.07 * ss(0.92, 1.07, z) + (z < 0.42 ? 1.2 * sq(0.42 - z) : 0);
};
/** Slim lamps that sweep up and back from the ends of the upper grille. */
const LAMP = [[0.42, 0.648], [0.5, 0.688], [0.7, 0.748], [0.9, 0.808], [0.92, 0.775], [0.86, 0.7], [0.66, 0.655], [0.5, 0.628]];
const lampDepth = (ay, z) => 0.045 + 0.24 * ss(0.76, 0.88, ay) * ss(0.7, 0.79, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const upper = (ay, z) => polygon2(ay, z, [[-1, 0.66], [0.4, 0.675], [0.49, 0.69], [0.47, 0.622], [0.36, 0.598], [-1, 0.59]]);
const GRILLE = [[-1, 0.428], [0.5, 0.428], [0.62, 0.41], [0.75, 0.3], [0.72, 0.248], [-1, 0.24]];
const grille = (ay, z) => polygon2(ay, z, GRILLE);
const fang = (ay, z) => polygon2(ay, z, [[0.79, 0.545], [0.845, 0.43], [0.862, 0.315], [0.838, 0.33], [0.82, 0.43]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.79, 0.29, 0.07, 0.03);
/** A fork: one point along the boot lid, one below it, joined at the corner. */
const TAIL_LAMP = [[0.36, 0.925], [0.64, 0.935], [1.2, 0.955], [1.2, 0.8], [0.6, 0.81], [0.3, 0.835], [0.3, 0.85], [0.56, 0.872], [0.6, 0.905], [0.36, 0.905]];
const lampRear = (ay, z) => polygon2(ay, z, TAIL_LAMP);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.388, inner: 0.5, power: 2.05, doorGap: 0.06 },
  side(x, z, r) {
    const up = z - crease(x);
    let w = 0.918 - smax(0.38 * up, -0.03 * up, 0.012);
    const mid = ss(1.05, 0.55, x) * ss(-1.0, -0.7, x);
    w -= 0.026 * mid * Math.exp(-sq((z - 0.55 + 0.05 * x) / 0.1));
    if (z < 0.42) w -= 0.5 * sq(0.42 - z);
    if (x > 1.0) w -= 0.05 * sq(x - 1.0);
    if (x < -1.4) w -= 0.06 * sq(-1.4 - x);
    return w + 0.024 * (1 - ss(0.4, 0.56, r)) * ss(0.26, 0.4, z);
  },
  // Two raised edges run down the bonnet towards the lamps.
  top: (x, ay) => deck(x) - (0.018 + 0.032 * ss(0.5, 1.5, Math.abs(x - 0.1))) * sq(ay / 0.85) + 0.016 * ss(0.4, 0.5, ay) * ss(0.95, 1.2, x) * (1 - 0.7 * ss(2.0, 2.35, x)),
  shoulder: 0.06,
  nose, tail, noseRound: 0.055, tailRound: 0.035,
  floor: (x) => 0.185 + 0.03 * ss(1.95, 2.35, x) + 0.09 * ss(-1.9, -2.5, x),
  cabinFrom: 0.84, midX: -0.35, cowl: 1.0,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.0);
    let w = 0.845 - 0.36 * t - 0.2 * sq(t);
    if (x < -0.8) w -= 0.085 * sq(-0.8 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.05 * sq(ay / 0.7),
  windscreen: screen([1.14, 0.955], [0.25, 1.418], 0.17, 0.8),
  rearScreen: screen([-2.02, 1.07], [-1.02, 1.405], 0.13, 0.75),
  dlo: [[0.82, 0.992], [0.62, 1.092], [0.24, 1.29], [0.04, 1.342], [-0.3, 1.36], [-0.7, 1.342], [-1.02, 1.28], [-1.24, 1.2], [-1.38, 1.1], [-1.24, 1.055], [-0.7, 1.02]],
  brightFrame: true, trimWidth: 0.012,
  pillars: [[-0.235, 1.15, 0.06, 0.032], [-0.93, 1.12, 0.16, 0.011], [-1.15, 1.15, 0.3, 0.012]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 0.985 - z, z - 1.386 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.092 - z, z - 1.366 + 0.04 * sq(ay / 0.6)),
  rearFrame: (x, ay, z) => (z < 1.1 && ay < 0.66 ? "trim" : null),
  quarterAbove: (x, z) => x < -0.98 && (x < -1.15 || z < 1.32),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: upper, depth: 0.04, round: 0.008 },
    { name: "mask", shape: grille, depth: 0.06, round: 0.01 },
    { name: "mask", shape: fang, depth: 0.03, round: 0.006, reach: 0.05 },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (x < -1.98 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x > 1.95 && z < 0.226) return "trim";
    if (x < -2.1 && z < 0.33 && ay < 0.66) return "trim";
    return null;
  },
  doors: [0.86, -0.235, -1.25],
  bonnetSide: (x) => 0.74 - 0.055 * sq((x - 0.95) / 1.2),
  bonnetFront: (ay) => 2.285 - 0.13 * sq(ay / 0.72),
  bonnetBack: (ay) => 1.19 - 0.17 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.72 ? 1 : 0.62 + 0.24 * (x - 1.72)),
  bumperRear: (x) => (x < -1.84 ? 0.68 + 0.18 * (-1.84 - x) : 0),
  bootLid: (x, ay, z) => x < -1.78 && ay < 0.66 && z > 0.67,
  rocker: () => 0.302,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, roofZ, THREE }) {
  // Two sets of slanted bars crossing: the diamond mesh of the lower grille.
  const mesh = [];
  for (let y = -0.7; y < 1.4; y += 0.082) for (const s of [1, -1]) {
    const z = (v) => 0.334 + s * 0.42 * (v - y);
    let a = Infinity, b = -Infinity;
    for (let v = 0; v < 0.74; v += 0.004) if (grille(v, z(v)) < -0.003) { a = Math.min(a, v); b = Math.max(b, v); }
    if (b - a > 0.02) mesh.push(crossBar({ z, half: 0.0045, from: a, to: b, depth: 0.012, thick: 0.02, steps: 6 }));
  }
  add("mesh", "satin", mesh);
  add("grille", "satin", [0.612, 0.632, 0.652].map((z, i) => crossBar({ z: (y) => z + 0.05 * y * y, half: 0.0035, to: 0.39 + 0.03 * i, depth: 0.012, thick: 0.02 })));
  add("grille-line", "silver", [crossBar({ z: (y) => 0.594 + 0.09 * Math.max(0, y - 0.3), half: 0.004, to: 0.45, depth: 0.002, thick: 0.01 })]);
  add("lamp-bar", "led", [
    crossBar({ z: (y) => 0.683 + 0.24 * (y - 0.52), half: 0.0045, from: 0.52, to: 0.86, depth: 0.01, thick: 0.01 }),
    crossBar({ z: (y) => 0.638 + 0.13 * (y - 0.52), half: 0.004, from: 0.52, to: 0.8, depth: 0.01, thick: 0.01 }),
  ]);
  projectors([[0.62, 0.68], [0.7, 0.702], [0.78, 0.724]], { size: [0.045, 0.045, 0.026], lens: 0.0115, depth: 0.04 });
  handles([-0.05, -0.99], (x) => 0.86 - 0.03 * x, "silver");
  plates();
  add("mirror-arm", "trim", [tube([[0.74, 0.83, 0.985], [0.735, 0.88, 0.985], [0.725, 0.95, 0.995]], 0.018, 10, 8)]);
  add("wiper", "trim", [tube([[1.06, 0.05, 1.0], [1.0, 0.3, 1.015], [0.9, 0.6, 1.035]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: 0.37, half: 0.01, from: 0.62, to: 0.8, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  add("antenna", "trim", [new THREE.ConeGeometry(0.026, 0.05, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-0.95, 0, roofZ(-0.95, 0) + 0.018)]);
}
