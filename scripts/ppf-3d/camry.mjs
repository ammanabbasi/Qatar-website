/** Drawn by ABK after the Toyota Camry (XV80): its proportions and layout, without badges. */
import { rbox2, polygon2, smax, smin } from "./mesher.mjs";
import { curve, makeCar, PAINT, ridge, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.42, -1.405];
export const WHEEL = {
  radius: 0.337, width: 0.236, track: [0.793, 0.797], z: 0.337, rim: 0.243,
  spokes: { count: 5, spread: [0.022, 0.07], width: [0.017, 0.022], dish: 0.034 },
};
export const SPEC = { partialCut: 1.82, plates: [0.452, 0.795], outline: [-2.46, 2.36, 0.93, 0.8, 1.36], lookAt: 0.66 };
export const BOX = { min: [-2.66, 0, 0.14], max: [2.52, 1.0, 1.52] };
export const LAMP_BOX = { min: [1.62, 0, 0.56], max: [2.52, 0.98, 0.88] };
export const MIRROR = { at: [0.675, 0.945, 1.035], half: [0.076, 0.118, 0.07], round: 0.058 };
export const CABIN = {
  seats: [[0.0, 0.36, 0.27], [-0.86, 0.36, 0.26]], seatZ: 0.6,
  dash: [0.3, 0.74, 0.16, 0.74, 0.37, 0.86], floor: [2.3, 0.76, 0.02, -0.4, 0.38, 0.76], bulkhead: [0.06, 0.72, 0.24, -1.42, 0.36, 0.86],
};

const deck = curve([[2.5, 0.68], [2.4, 0.718], [2.3, 0.754], [2.18, 0.79], [2.0, 0.838], [1.7, 0.898], [1.4, 0.94], [1.1, 0.975], [0.6, 0.985], [-0.3, 1.0], [-1.0, 1.03], [-1.5, 1.065], [-1.95, 1.1], [-2.25, 1.112], [-2.45, 1.12], [-2.6, 1.125]]);
const roofline = curve([[0.9, 1.32], [0.5, 1.4], [0.1, 1.437], [-0.3, 1.446], [-0.9, 1.418], [-1.3, 1.348], [-1.8, 1.23]]);
/** The bumper's shoulder: level across the tail, then it falls away round the corner to the wheel. */
const fall = (ay) => smax(0, 0.75 * (ay - 0.67), 0.08);
const haunch = (x) => 0.275 - 0.62 * (x + 1.86);
const ledge = (t) => 1 - Math.exp(-smax(0, t, 0.016) / 0.045);
/** How far the flanks draw in towards the nose and the tail. */
const plan = curve([[2.45, -0.2], [2.3, -0.135], [2.1, -0.075], [1.9, -0.038], [1.65, -0.014], [1.4, 0], [0.8, -0.004], [-0.6, -0.004], [-1.4, 0], [-1.8, -0.012], [-2.1, -0.045], [-2.3, -0.085], [-2.5, -0.15]], 0.06);
/** The line through the door handles, and the lower one where the doors turn in. */
const crease = (x) => 0.836 - 0.058 * x;
const swell = (x) => 0.55 - 0.115 * x;

/** The nose rises steeply past the slim grille, then lies back into the bonnet. */
const lean = curve([[0.1, 0], [0.5, 0], [0.59, 0.001], [0.63, 0.005], [0.665, 0.016], [0.7, 0.048], [0.77, 0.138], [0.85, 0.248], [1.1, 0.59]], 0.025);
const nose = (ay, z) => {
  const a = ay / 0.9;
  // Under a crisp brow, which turns down beside the upright slot, the corner of the bumper is set back.
  const brow = smin(0.53 - 0.07 * (ay - 0.5) - z, 0.7 * (0.93 - 0.29 * z - ay), 0.03), hollow = ss(0.47, 0.62, ay) * smin(smax(brow, 0, 0.012), 0.05, 0.03) * ss(0.24, 0.34, z);
  return 2.425 - 0.07 * a * a - 0.2 * a ** 4 - hollow - lean(z) + 0.02 * ss(0.3, 0.235, z) - (z < 0.26 ? 2 * sq(0.26 - z) : 0);
};
const tail = (ay, z) => {
  const a = ay / 0.9;
  return -2.52 + 0.06 * a * a + 0.16 * a ** 4 + 0.02 * ss(0.475, 0.45, z) + 0.014 * ss(0.67, 0.44, z) + 0.054 * ledge(z + fall(ay) - 0.658) - 0.055 * ss(0.94, 1.1, z) + (z < 0.42 ? 1.1 * sq(0.42 - z) : 0);
};
/** Lamps that run into the slim upper grille, with a black line above along the bonnet; the painted nose fills the fork. */
const LAMP = [[0.655, 0.787], [0.7, 0.792], [0.86, 0.81], [0.895, 0.806], [0.885, 0.765], [0.84, 0.722], [0.76, 0.69], [0.62, 0.664], [0.44, 0.646], [0.44, 0.684], [0.54, 0.7], [0.62, 0.728]];
/** Its walls slope in where the nose lies back, so the paint keeps a clean edge. */
const lampPocket = (ay, z) => {
  const depth = lampDepth(ay, z), out = ss(0.64, 0.76, ay);
  return depth * out + smin(depth, 0.006 - 2.2 * polygon2(ay, z, LAMP), 0.012) * (1 - out);
};
const lampDepth = (ay, z) => 0.045 + 0.1 * ss(0.6, 0.82, ay) * ss(0.7, 0.8, z) + 0.2 * ss(0.8, 0.9, ay) * ss(0.7, 0.81, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const upper = (ay, z) => polygon2(ay, z, [[-1, 0.662], [0.27, 0.667], [0.455, 0.686], [0.455, 0.648], [0.27, 0.628], [-1, 0.624]]);
const GRILLE = [[-1, 0.528], [0.47, 0.528], [0.525, 0.505], [0.695, 0.3], [0.69, 0.272], [0.64, 0.258], [-1, 0.252]];
const grille = (ay, z) => polygon2(ay, z, GRILLE);
const fang = (ay, z) => polygon2(ay, z, [[0.74, 0.492], [0.763, 0.497], [0.794, 0.4], [0.826, 0.285], [0.803, 0.28], [0.77, 0.388]]);
const plate = (ay, z) => rbox2(ay, z, 0, 0.795, 0.29, 0.07, 0.03);
/** A fork again: a thin red point along the boot lid, a clear one below it, joined at the corner. */
const TAIL_LAMP = [[0.42, 0.976], [0.62, 0.98], [1.2, 0.98], [1.2, 0.858], [0.62, 0.856], [0.46, 0.862], [0.34, 0.88], [0.29, 0.905], [0.49, 0.919], [0.562, 0.946], [0.562, 0.954], [0.42, 0.964]];
const lampRear = (x, ay, z) => Math.max(polygon2(ay, z, TAIL_LAMP), 0.862 + 0.3 * Math.max(0, x + 2.3) - z, x + 1.94);
/** The clear hook inside it: down from the upper point, then in along the lower one, with red below. */
const CLEAR = [[0.57, 0.945], [0.6, 0.957], [0.7, 0.957], [0.665, 0.915], [0.6, 0.884], [0.36, 0.882], [0.27, 0.893], [0.27, 0.93], [0.56, 0.93]];
const lid = (z) => 0.405 + 0.16 * ss(0.62, 0.9, z) + 0.1 * ss(0.94, 1.1, z);

/** The side glass: one arch over a gently rising sill. */
const arc = curve([[0.87, 0.95], [0.76, 1.018], [0.58, 1.12], [0.38, 1.222], [0.18, 1.302], [-0.05, 1.352], [-0.34, 1.374], [-0.65, 1.37], [-0.95, 1.336], [-1.18, 1.276], [-1.33, 1.2], [-1.385, 1.16]], 0);
const sill = curve([[0.87, 0.946], [0.33, 0.964], [-0.6, 1.006], [-1.0, 1.036], [-1.22, 1.07], [-1.34, 1.115], [-1.385, 1.145]], 0);
const bonnetFront = (ay) => (ay > 0.66 ? nose(ay, 0.74) : Math.min(2.2 + 0.19 * ay * ay, nose(ay, 0.772 + 0.1 * (ay - 0.5))));
const along = (f, n, from, to) => Array.from({ length: n }, (_, i) => from + ((to - from) * i) / (n - 1)).map((x) => [x, f(x)]);

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.386, inner: 0.5, power: 2.05, doorGap: 0.085 },
  side(x, z, r) {
    const up = z - crease(x), low = z - swell(x);
    const mid = ss(1.2, 0.5, x) * ss(-1.15, -0.6, x);
    let w = 0.916 + plan(x) - smax(0.36 * up, 0, 0.012);
    w += ridge(up, 0.009, 0.05, 0.014) * ss(1.6, 0.9, x) * ss(-2.3, -1.8, x);
    w -= mid * smax(0.05 * low, -0.3 * low, 0.007);
    w += ridge(low, 0.0035, 0.035, 0.007) * ss(1.1, 0.5, x) * ss(-1.15, -0.8, x);
    w += mid * 0.03 * ss(0.33, 0.27, z);
    if (z < 0.3) w -= 0.6 * sq(0.3 - z);
    w -= 0.026 * ledge(z - haunch(x)) * ss(-1.86, -2.12, x) * ss(0.88, 0.7, z);
    return w + 0.018 * (1 - ss(0.39, 0.64, r)) * ss(0.24, 0.42, z);
  },
  // Two raised edges run down the bonnet to the points of the lamps.
  top(x, ay) {
    const edge = ay - (0.45 + 0.165 * (2.2 - x)), front = ss(0.95, 1.25, x);
    return deck(x) - (0.014 + 0.02 * ss(0.5, 1.5, 0.1 - x)) * sq(ay / 0.85) - front * (smax(0.05 * edge, 0, 0.008) - ridge(edge, 0.005, 0.04));
  },
  shoulder: (x) => 0.055 - 0.02 * ss(1.4, 2.0, x),
  nose, tail, noseRound: 0.065, tailRound: 0.03,
  floor: (x) => 0.18 - 0.005 * ss(1.95, 2.35, x) + 0.09 * ss(-1.9, -2.5, x),
  cabinFrom: 0.84, midX: -0.35, cowl: 1.0,
  cabinSide(x, z) {
    const t = Math.max(0, z - 1.0);
    let w = 0.845 - 0.34 * t - 0.25 * sq(t);
    if (x < -0.7) w -= 0.1 * sq(-0.7 - x);
    if (x > 0.2) w -= 0.05 * sq(x - 0.2);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.042 * sq(ay / 0.7),
  roofRound: 0.07,
  windscreen: screen([1.14, 0.955], [0.25, 1.418], 0.17, 0.8),
  rearScreen: screen([-2.0, 1.09], [-1.02, 1.41], 0.13, 0.75),
  dlo: [...along(arc, 70, 0.87, -1.385), ...along(sill, 40, -1.38, 0.86)],
  brightFrame: true, trimWidth: 0.012,
  pillars: [[-0.24, 1.15, 0.06, 0.034], [-0.985, 1.12, 0.08, 0.01], [-1.3, 1.17, 0.35, 0.08]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.05), 0.98 - 0.07 * ss(0.25, 0.85, ay) - z, z - 1.386 + 0.04 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.106 - z, z - 1.37 + 0.04 * sq(ay / 0.6)),
  rearFrame: () => null,
  quarterAbove: (x, z) => x < -0.98 && (x < -1.15 || z < 1.32),
  openings: [
    { name: "mask", shape: lampShape, depth: lampPocket, round: 0.006, lip: 0.007 },
    { name: "mask", shape: upper, depth: 0.045, round: 0.008 },
    { name: "mask", shape: grille, depth: 0.05, round: 0.006, lip: 0.009 },
    { name: "mask", shape: fang, depth: () => 0.032, round: 0.006, lip: 0.009 },
    { name: "trim-plate", shape: plate, depth: 0.018, round: 0.012, rear: true },
  ],
  detail(x, ay, z) {
    if (lampShape(ay, z, x) < 0.008) return "mask";
    if (x < -1.9 && lampRear(x, ay, z) < 0) return Math.abs(ay - lid(z)) < 0.0025 ? "gloss" : polygon2(ay, z, CLEAR) < 0 ? "bright-lamp" : "lamp-rear";
    if (x > 1.95 && z < 0.198) return "trim";
    if (x < -1.84) {
      if (z < Math.min(0.466, 0.235 + 0.62 * (-1.86 - x))) return "trim";
      if (x < -2.15 && z < 0.98) return smax(ay - lid(z), 0.682 - z, 0.035) < 0 ? "boot" : z < 0.9 ? "rear-bumper" : null;
    }
    return null;
  },
  handles: [[-0.1, 0.822], [-1.08, 0.879]],
  doors: [0.95, -0.24, -1.32],
  bonnetSide: (x) => 0.775 - 0.05 * sq((x - 1.8) / 0.8),
  bonnetFront,
  bonnetBack: (ay) => 1.19 - 0.17 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.72 ? 1 : 0.71 + 0.44 * (x - 1.8)),
  bumperRear: (x) => (x < -1.68 ? Math.min(0.87, 0.6 + 0.5 * (-1.7 - x)) : 0),
  bootLid: (x, ay, z) => x < -1.88 && smax(ay - lid(z), 0.682 - z, 0.035) < 0,
  rocker: () => 0.3,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, crossBar, projectors, handles, plates, frontX, roofZ, solid }) {
  add("grille", "satin", [crossBar({ z: (y) => 0.644 + 0.1 * y * y, half: 0.0035, to: 0.44, depth: 0.012, thick: 0.02 })]);
  // Level slats that turn into a honeycomb towards the corners.
  const slats = [];
  for (let i = 0; i < 9; i++) {
    const z0 = 0.273 + 0.0288 * i, wave = (y) => z0 + (i % 2 ? 1 : -1) * 0.0108 * Math.max(-1, Math.min(1, 1.6 * Math.sin((y - 0.3) * 84))) * ss(0.3, 0.44, y);
    let end = 0.4;
    while (grille(end, z0) < 0.004) end += 0.002;
    slats.push(crossBar({ z: z0, half: 0.0045, to: 0.305, depth: 0.018, thick: 0.02, steps: 4 }), crossBar({ z: wave, half: 0.0045, from: 0.3, to: end, depth: 0.018, thick: 0.02, steps: Math.round((end - 0.3) * 115) }));
  }
  add("slats", "satin", slats);
  // Along the front edge of the bonnet.
  const line = (y, sink) => { const x = bonnetFront(y); let z = 0.74; while (frontX(y, z) > x) z += 0.001; return [x - 0.6 * sink, y, z - 0.8 * sink]; };
  add("lamp-line", "gloss", [tube([line(0.485, 0.006), line(0.53, 0.003), line(0.57, 0.0015), line(0.61, 0.001), line(0.655, 0.001)], 0.0055, 24, 8)]);
  add("lamp-bar", "led", [
    crossBar({ z: (y) => 0.669 + 0.14 * (y - 0.55), half: 0.0042, from: 0.49, to: 0.785, depth: 0.01, thick: 0.01 }),
    crossBar({ z: (y) => 0.702 + 1.35 * (y - 0.785), half: 0.0065, from: 0.782, to: 0.848, depth: 0.012, thick: 0.01, steps: 8 }),
  ]);
  add("lamp-hook", "silver", [
    crossBar({ z: (y) => 0.69 + 0.12 * (y - 0.6), half: 0.004, from: 0.58, to: 0.725, depth: 0.018, thick: 0.014, steps: 8 }),
    crossBar({ z: (y) => 0.705 + 1.35 * (y - 0.725), half: 0.009, from: 0.722, to: 0.775, depth: 0.02, thick: 0.014, steps: 8 }),
  ]);
  projectors([[0.645, 0.722], [0.705, 0.737]], { size: [0.045, 0.045, 0.03], lens: 0.0115, depth: 0.036 });
  projectors([[0.592, 0.318]], { size: [0.03, 0.062, 0.036], lens: 0.0125, depth: 0.012 });
  handles([-0.1, -1.08], (x) => 0.816 - 0.058 * x);
  plates();
  add("mirror-arm", "trim", [tube([[0.765, 0.82, 0.958], [0.75, 0.865, 0.957], [0.705, 0.925, 0.982]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[1.06, 0.05, 1.0], [1.0, 0.3, 1.015], [0.9, 0.6, 1.035]], 0.006, 16, 6)]);
  add("tail-bar", "led-red", [
    crossBar({ z: (y) => 0.971 - smax(0, 0.75 * (y - 0.735), 0.008), half: 0.0032, from: 0.445, to: 0.8, depth: -0.002, thick: 0.01, rear: true }),
    crossBar({ z: (y) => 0.8715 + 0.35 * sq(Math.max(0, 0.5 - y)) + smax(0, 0.75 * (y - 0.735), 0.008), half: 0.0032, from: 0.37, to: 0.8, depth: -0.002, thick: 0.01, rear: true }),
  ]);
  add("tail-clear", "chrome", [0, 1].map((i) => crossBar({ z: (y) => 0.8895 + 0.01 * i + smax(0, 0.65 * (y - 0.575 + 0.02 * i), 0.01), half: 0.0022, from: 0.35 - 0.03 * i, to: 0.645 - 0.015 * i, depth: -0.0005, thick: 0.006, rear: true, steps: 24 })));
  add("reflector", "lamp-rear", [crossBar({ z: 0.44, half: 0.011, from: 0.6, to: 0.8, depth: 0.0, thick: 0.015, rear: true, steps: 6 })]);
  const fin = roofZ(-1.1, 0);
  add("roof", "paint", [solid((x, y, z) => smax(Math.abs(y) - 0.028 * Math.sqrt(Math.max(0, 1 - sq((x + 1.08) / 0.09))) * (1 - 0.75 * (z - fin) / 0.05), z - fin - 0.052 - 0.5 * Math.min(0, -1.13 - x) - 0.4 * Math.min(0, x + 1.15), 0.01), [-1.2, -0.04, fin - 0.02], [-0.96, 0.04, fin + 0.07], 5)], { single: true });
}
