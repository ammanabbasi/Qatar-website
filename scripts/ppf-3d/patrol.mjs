/** Drawn by ABK after the Nissan Patrol (Y63): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.53, -1.545];
export const WHEEL = {
  radius: 0.418, width: 0.28, track: [0.848, 0.848], z: 0.418, rim: 0.284,
  spokes: { count: 10, spread: [0.0095, 0.04], width: [0.006, 0.0094], dish: 0.034, bow: 0.006 },
};
export const SPEC = { partialCut: 2.04, plates: [0.478, 1.015], outline: [-2.8, 2.5, 1.01, 1.18, 1.88], lookAt: 0.87 };
export const BOX = { min: [-2.94, 0, 0.24], max: [2.62, 1.08, 1.98] };
export const LAMP_BOX = { min: [1.9, 0, 0.74], max: [2.62, 1.04, 1.18] };
export const MIRROR = { at: [0.73, 1.09, 1.4], half: [0.062, 0.138, 0.082], round: 0.05 };
export const CABIN = {
  seats: [[0.05, 0.41, 0.34], [-0.92, 0.41, 0.34]], seatZ: 0.99,
  dash: [0.3, 0.84, 0.2, 0.78, 0.42, 1.2], floor: [3.3, 0.86, 0.02, -0.8, 0.43, 0.9], bulkhead: [0.06, 0.8, 0.5, -2.0, 0.4, 1.1],
};

const deck = curve([[2.56, 1.13], [2.44, 1.172], [2.25, 1.215], [1.9, 1.256], [1.5, 1.287], [1.1, 1.311], [0.7, 1.328], [-0.6, 1.334], [-1.7, 1.34], [-2.8, 1.34]], 0.06);
const roofline = curve([[0.7, 1.7], [0.4, 1.8], [0.05, 1.86], [-0.5, 1.892], [-1.2, 1.896], [-2.0, 1.876], [-2.8, 1.838]]);
/** Body side seen from the front, and how it draws in towards the ends. */
const flank = curve([[0.3, 0.912], [0.42, 0.945], [0.52, 0.95], [0.67, 0.938], [0.86, 0.944], [1.05, 0.956], [1.18, 0.957], [1.26, 0.948], [1.32, 0.926], [1.4, 0.885]], 0.04);
const plan = curve([[2.7, -0.085], [2.3, -0.04], [1.9, -0.013], [1.5, -0.001], [1.1, 0], [-1.6, 0], [-2.0, -0.005], [-2.4, -0.02], [-2.9, -0.06]], 0.09);
/** Upright grille over a bumper that stands forward; at the back a flat tailgate over a deep bumper. */
const face = curve([[0.26, -0.14], [0.335, -0.045], [0.42, -0.006], [0.53, 0], [0.62, -0.002], [0.72, -0.015], [0.82, -0.032], [0.92, -0.042], [1.05, -0.05], [1.2, -0.063]], 0.028);
const back = curve([[0.3, 0.2], [0.4, 0.05], [0.48, 0.005], [0.6, 0], [0.7, 0.006], [0.76, 0.05], [0.9, 0.052], [1.1, 0.056], [1.24, 0.066], [1.3, 0.076], [1.36, 0.115], [1.46, 0.21]], 0.02);

/** The silver plate let into the lower lip, either side of the number plate. */
const skid = (ay, z) => polygon2(ay, z, [[-1, 0.452], [0.31, 0.452], [0.42, 0.432], [0.575, 0.345], [0.62, 0.27], [-1, 0.27]]);
const nose = (ay, z) => 2.495 + face(z) - 0.05 * sq(ay / 0.97) - 0.19 * (ay / 0.97) ** 4;
/** Painted blocks in the black lower bumper. `round` measures across the tail and on round its corner. */
const round = (x, ay) => ay + Math.max(0, x + 2.665);
const POD = [[0.32, 0.6], [0.75, 0.6], [0.98, 0.468], [0.95, 0.425], [0.33, 0.425]];
const pod = (u, z) => polygon2(u, z, POD);
const plate = (ay, z) => polygon2(ay, z, [[-1, 1.1], [0.4, 1.1], [0.335, 0.93], [-1, 0.93]]);
const bow = (ay) => 0.03 * sq(ay / 0.97) + 0.14 * (ay / 0.97) ** 4;
const tail = (ay, z) => -2.81 + back(z) + bow(ay) + 0.024 * ss(0.016, -0.022, plate(ay, z)) - (z < 0.63 ? 0.022 * ss(0.014, -0.014, pod(ay, z)) : 0);
/** The rear window stands level with the panel below it, then turns in under the body. */
const rearPlane = (x, ay, z) => 0.93 * (bow(ay) - 2.742 - x) + 0.18 * (z - 1.345 + Math.hypot(z - 1.345, 0.06)) + 6 * sq(Math.max(0, 1.335 - z));

/** A bracket: a bar along the top that runs in to the grille, then a block down the outside. */
const LAMP = [[0.602, 1.052], [0.602, 1.106], [0.945, 1.126], [0.965, 1.09], [0.915, 0.79], [0.645, 0.782], [0.692, 0.925], [0.7, 1.03]];
const lampDepth = (ay, z) => 0.055 + ss(0.8, 0.92, ay) * (0.02 + 0.06 * ss(0.8, 1.15, z));
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = (ay, z) => polygon2(ay, z, [[-1, 1.128], [0.6, 1.11], [0.596, 1.045], [0.545, 0.9], [0.475, 0.728], [0.445, 0.702], [-1, 0.702]]);
const slot = (ay, z) => polygon2(ay, z, [[-1, 0.655], [0.84, 0.655], [0.885, 0.635], [0.86, 0.55], [0.42, 0.55], [0.34, 0.565], [-1, 0.565]]);
const TAIL_LAMP = [[0.716, 1.31], [0.8, 1.304], [0.97, 1.23], [1.035, 1.165], [1.055, 1.1], [1.05, 0.9], [1.02, 0.874], [0.716, 0.852]];
const lampRear = (u, z) => polygon2(u, z, TAIL_LAMP);
/** Red glass in a black surround: an arm that runs on into the light bar, over a hook down the outside. */
const RED = [[[0.724, 1.298], [0.798, 1.292], [0.947, 1.226], [0.988, 1.186], [0.86, 1.203], [0.724, 1.224]], [[0.845, 1.184], [0.99, 1.168], [1.032, 1.1], [1.028, 0.908], [1.002, 0.889], [0.728, 0.868], [0.728, 0.914], [0.855, 0.928], [0.876, 0.96], [0.868, 1.09]]];
const vent = (x, z) => polygon2(x, z, [[0.872, 1.2], [0.985, 1.2], [1.012, 1.17], [1.006, 1.01], [0.872, 0.83]]);
const DLO = [[0.85, 1.35], [0.7, 1.46], [0.41, 1.68], [0.27, 1.748], [0.1, 1.784], [-0.35, 1.805], [-1.2, 1.808], [-2.0, 1.79], [-2.66, 1.758], [-2.66, 1.6], [-2.2, 1.592], [-1.87, 1.368], [-1.78, 1.352]];
/** Roof spoiler, drooping a little at its ends. */
function spoiler(x, y, z) {
  const h = 0.025 + 0.02 * ss(-2.76, -2.4, x), top = roofline(x) - 0.03 * sq(y / 0.72) + 0.004 - 0.03 * ss(0.48, 0.72, Math.abs(y));
  return smax(smax(Math.abs(z - top + h) - h, Math.abs(x + 2.47) - 0.27 + 0.05 * sq(y / 0.68), 0.014), Math.abs(y) - 0.7, 0.03);
}

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.48, inner: 0.53, power: 2.35, trim: 0.012, doorGap: 0.08 },
  side(x, z, r) {
    // Broad arches: a flat band round the wheel with a crisp outer edge, melting into the doors.
    const flare = 0.024 * (1 - ss(0.5, 0.95, r)) + 0.013 * (1 - ss(0.565, 0.68, r));
    return flank(z) + plan(x) + flare - (x > 0.8 && x < 1.1 ? 0.012 * ss(0.003, -0.006, vent(x, z)) : 0);
  },
  top: (x, ay) => deck(x) - 0.028 * sq(ay / 0.92) + 0.016 * ss(0.7, 1.3, x) * (1 - ss(0.4, 0.64, ay)) + 0.1 * ss(-2.56, -2.7, x) * (1 - ss(0.72, 0.86, ay)),
  shoulder: (x) => 0.07 + 0.015 * ss(1.7, 2.3, x),
  nose, tail, noseRound: 0.095, tailRound: 0.05,
  floor: (x) => 0.36 - 0.03 * ss(2.0, 2.35, x) + 0.055 * ss(-2.0, -2.75, x),
  floorTrim: 0.01,
  cabinFrom: 1.2, midX: -0.6, cowl: 1.38,
  cabinSide(x, z) {
    const t = 0.5 * (z - 1.33 + Math.hypot(z - 1.33, 0.06));
    return 0.911 - 0.2 * t - 0.12 * sq(t) - 0.055 * Math.max(0, -1.4 - x) ** 3 - 0.05 * Math.max(0, x) ** 3;
  },
  roof: (x, ay) => roofline(x) - 0.03 * sq(ay / 0.72),
  roofRound: 0.07,
  windscreen: screen([1.1, 1.318], [0.36, 1.79], 0.14, 0.85),
  rearScreen: (x, y, z) => rearPlane(x, Math.abs(y), z),
  rearRound: 0.055, join: 0.046,
  spoiler,
  // The glass runs on to the tail; the painted flank kicks up under it.
  dlo: DLO,
  trimWidth: 0.001,
  pillars: [[0.555, 1.55, -1.317, 0.05], [-0.29, 1.55, 0.03, 0.04], [-1.345, 1.55, 0.1, 0.036], [-2.6, 1.55, 0.4, 0.05]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 1.352 - z, z - 1.768 + 0.04 * sq(ay / 0.66)),
  rearGlass: (x, ay, z, w) => Math.max(rbox2(ay, z, 0, 1.56, 0.735 - 0.16 * (z - 1.56), 0.19, 0.05), ay - (w - 0.06)),
  rearFrame: (x, ay, z) => (z > roofline(x) - 0.05 - 0.03 * sq(ay / 0.72) ? "roof" : "glass-panel"),
  quarterAbove: (x, z) => x < -1.38 && z < 1.6,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.007 },
    { name: "mask", shape: grille, depth: 0.055, round: 0.008 },
    { name: "mask", shape: skid, depth: 0.045, round: 0.007, lip: 0.004 },
    { name: "mask", shape: slot, depth: 0.05, round: 0.01, reach: 0.2 },
  ],
  detail(x, ay, z) {
    if (x < -2.3) {
      const u = round(x, ay);
      if (lampRear(u, z) < 0) return RED.some((p) => polygon2(u, z, p) < 0) ? "lamp-rear" : "gloss";
      // Black glass from the rear window down past the light bar.
      if (z > 1.128 && ay < 0.716) return "glass-panel";
      // Black lower bumper, stepping up round the corner, with the painted blocks set in it.
      if (z < 0.655 - 0.16 * ss(0.7, 1.06, u)) return pod(u, z) < 0 ? "rear-bumper" : "trim";
    }
    if (x < -2.0 && z < 0.495) return "trim";
    if (ay > 0.7 && x < 0.8 && x > -2.7 && z > 1.3 && polygon2(x, z, DLO) < 0.014) return "bright-belt";
    if (x > 0.85 && x < 1.06 && ay > 0.7) {
      if (vent(x, z) < 0) return "mesh-diamond";
    }
    return null;
  },
  handles: [[-0.13, 1.205], [-1.2, 1.205]],
  doors: [0.86, -0.29, -1.385],
  doorLean: 0,
  bonnetSide: (x) => 0.835 + 0.045 * ss(1.0, 2.2, x),
  bonnetFront: (ay) => nose(ay, 1.124),
  bonnetBack: (ay) => 1.14 - 0.15 * sq(ay / 0.85),
  bumperFront: (x, ay) => (ay < 0.7 ? 1.4 : 0.79),
  bumperRear: (x) => (x < -2.02 ? 0.72 + 0.085 * ss(-2.05, -2.4, x) : 0),
  bootLid: (x, ay, z) => x < -2.5 && ay < 0.716 && z > 0.722 && z < 1.36,
  rocker: () => 0.47,
});
export const { body, skin } = car;
/** Windscreen posts, cut off square where the roof begins. */
const post = (x, z) => z < 1.746 + 0.3 * (x - 0.25) || x > 0.5 * z - 0.54;
/** Gloss black pillars and windscreen posts, and the silver garnish where the flank meets the glass. */
export const label = (x, y, z) => {
  const l = car.label(x, y, z), rear = x < -2.45 && rearPlane(x, Math.abs(y), z) > -0.035;
  if (z < 1.3) return l;
  if (rear && z > 1.7 && spoiler(x, y, z) < 0.004) return "roof";
  if (rear && z > 1.306 && (l === "bright-belt" || (l === "rear-quarters" && Math.abs(y) < 0.815))) return "glass-panel";
  if (l === "bright-belt" || (x < -2.2 && !rear && z > 1.578 && z < 1.618 && Math.abs(y) > 0.72)) return "bright-belt";
  // One clean edge round the side glass: a bright strip along its foot, no sliver of frame above.
  if (l === "trim" && Math.abs(y) > 0.7 && (z < 1.375 ? x < 0.8 : x < 0.4 && Math.abs(x - 0.555 + 1.317 * (z - 1.55)) > 0.05) && x > -2.64 && polygon2(x, z, DLO) > -0.005) return z < 1.4 || (x < -1.8 && z < 1.605) ? "bright-belt" : "glass-side";
  return (l === "roof" && x > 0.2 && post(x, z)) || (l === "trim" && z > 1.35 && x < 0.9) ? "gloss" : l;
};

export function fittings({ add, tube, box, solid, crossBar, projectors, handles, plates, frontX, rearX, sideY, roofZ, THREE }) {
  /** A light guide run through points [y, z] on the nose or the tail. */
  const guide = (points, r, at, depth) => {
    const path = points.slice(1).flatMap(([y, z], i) => {
      const [a, b] = points[i], n = Math.ceil(Math.hypot(y - a, z - b) / 0.03);
      return Array.from({ length: n + (i === points.length - 2) }, (_, k) => [a + ((y - a) * k) / n, b + ((z - b) * k) / n]);
    });
    const on = ([y, z]) => [at(y, z) + depth, y, z], g = tube(path.map(on), r, path.length * 2, 7), lit = path.filter(([y, z]) => y > points[0][0] && y < 0.84 && Math.abs(z - points[0][1]) < 0.02).map(on);
    // Its halo stays on the first, level run, well inside the outline of the car.
    if (lit.length > 1) g.userData.path = { points: lit, forward: at === rearX ? -1 : 1, half: r };
    return g;
  };
  // A broad blade along the edge of the bonnet, from lamp to lamp.
  add("blade", "chrome", [crossBar({ z: (y) => 1.1145 - 0.011 * y, half: 0.0165, to: 0.606, depth: 0.001, thick: 0.034 })]);
  add("grille", "silver", [
    crossBar({ z: 1.042, half: 0.011, to: 0.578, depth: 0.004, thick: 0.03 }), crossBar({ z: 0.99, half: 0.011, to: 0.56, depth: 0.006, thick: 0.03 }),
    // Brackets round the lower lamps.
    crossBar({ z: 0.64, half: 0.0065, from: 0.47, to: 0.862, depth: 0.004, thick: 0.03, steps: 14 }), crossBar({ z: 0.566, half: 0.0065, from: 0.45, to: 0.845, depth: 0.004, thick: 0.03, steps: 14 }),
    crossBar({ z: 0.603, half: 0.036, from: 0.842, to: 0.858, depth: 0.004, thick: 0.03, steps: 3 }),
  ]);
  // Stretched honeycomb: wavy bars, each the mirror of the next, so they touch in every flat.
  const mesh = [], step = 0.017, wave = [1, 1, 1, -1, -1, -1];
  for (let row = 0; row < 7; row++) {
    const z = 0.728 + row * 0.037, n = Math.floor((0.468 + (z - 0.728) * 0.4) / step), to = (n * step) / 0.976;
    mesh.push(crossBar({ z: (y) => z + (row % 2 ? 0.0125 : -0.0125) * wave[(Math.floor(y / step) + 1) % 6], half: 0.0048, to, depth: 0.012, thick: 0.022, steps: n }));
  }
  add("mesh", "gloss", mesh);
  // Plain discs on the grille and the light bar.
  const discs = [[frontX(0, 1.016) + 0.005, 1.016, 0.066, 1], [rearX(0, 1.256) - 0.005, 1.256, 0.052, -1]];
  add("discs", "gloss", discs.map(([x, z, r]) => new THREE.CylinderGeometry(r, r, 0.016, 40).rotateZ(-Math.PI / 2).translate(x, 0, z)), { single: true });
  add("rings", "chrome", discs.map(([x, z, r, s]) => new THREE.TorusGeometry(r, 0.0058, 6, 40).rotateY(Math.PI / 2).translate(x + 0.006 * s, 0, z)), { single: true });
  add("slats", "satin", [0.63, 0.602, 0.574].map((z) => crossBar({ z, half: 0.005, from: 0.17, to: 0.45, depth: 0.012, thick: 0.03, steps: 8 })));
  // The silver plate stands nearly upright while the lip around it curls under.
  const chin = new THREE.PlaneGeometry(0.56, 0.125, 20, 5).translate(0.28, 0.4065, 0), at = chin.attributes.position;
  for (let i = 0; i < at.count; i++) { const y = at.getX(i), z = at.getY(i); at.setXYZ(i, nose(y, 0.53) - 0.017 - 2.6 * sq(0.46 - z), y, z); }
  chin.computeVertexNormals();
  add("skid", "silver", [chin], { ao: 0.9 });
  add("radar", "gloss", [crossBar({ z: 0.609, half: 0.04, to: 0.165, depth: 0.004, thick: 0.03, steps: 6 })]);
  add("lamp-bar", "led", [
    guide([[0.62, 1.08], [0.905, 1.096], [0.88, 0.812]], 0.0112, frontX, -0.02), guide([[0.668, 0.807], [0.88, 0.812]], 0.0112, frontX, -0.02),
    guide([[0.72, 1.034], [0.872, 1.04]], 0.0075, frontX, -0.02),
  ]);
  projectors([[0.745, 0.915], [0.82, 0.915]], { size: [0.045, 0.068, 0.11], lens: 0.0165, depth: 0.05 });
  add("fog", "optic", [crossBar({ z: 0.603, half: 0.015, from: 0.64, to: 0.825, depth: 0.028, thick: 0.012, steps: 5 })]);
  handles([-0.13, -1.2], 1.205);
  plates();
  const frame = [[0.88, 1.194], [0.93, 1.194], [0.979, 1.194], [1.004, 1.166], [1.001, 1.09], [0.999, 1.014], [0.94, 0.933], [0.882, 0.852]].map(([x, z]) => [x, sideY(x, z) + 0.003, z]);
  add("vent-frame", "silver", [...frame.slice(1).map((p, i) => tube([frame[i], p], 0.0055, 4, 8)), tube([[0.88, sideY(0.88, 1.085) + 0.003, 1.085], [1.001, sideY(1.001, 1.085) + 0.003, 1.085]], 0.0055, 4, 8)]);
  // Flat silver roof rails, drawn narrow and widened.
  const rail = [[-2.5, -0.052], [-2.38, -0.026], [-2.1, 0]], WIDE = 1.35;
  for (let x = -1.8; x < 0; x += 0.3) rail.push([x, 0]);
  rail.push([0.02, 0], [0.22, -0.018], [0.37, -0.052]);
  add("rails", "silver", [tube(rail.map(([x, d]) => [x, (0.7 - 0.02 * sq((x + 1) / 1.4)) / WIDE, roofline(x) + d]), 0.0135, 64, 10).scale(1, WIDE, 1)]);
  add("side-step", "trim", [solid((x, y, z) => smax(smax(Math.abs(y - 0.9) - 0.11, Math.abs(z - 0.372) - 0.026, 0.012), Math.abs(x) - 1.02 + 0.25 * (y - 0.88), 0.01), [-1.1, 0.76, 0.33], [1.1, 1.03, 0.42], 9)]);
  add("mirror-arm", "gloss", [tube([[0.8, 0.88, 1.335], [0.78, 0.96, 1.325], [0.74, 1.05, 1.34]], 0.027, 10, 8)]);
  add("wiper", "trim", [tube([[1.08, 0.06, 1.352], [1.03, 0.32, 1.376], [0.96, 0.68, 1.395]], 0.007, 16, 6), tube([[1.085, 0.0, 1.35], [1.06, 0.2, 1.36]], 0.007, 8, 6)]);
  add("tail-bar", "led-red", [
    crossBar({ z: 1.258, half: 0.0085, to: 0.712, depth: -0.002, thick: 0.012, rear: true, steps: 14 }),
    guide([[0.728, 1.258], [0.8, 1.252], [0.888, 1.214]], 0.0095, rearX, 0.003),
    guide([[0.735, 0.891], [0.872, 0.904], [0.89, 0.925], [0.89, 1.1], [0.872, 1.16]], 0.0095, rearX, 0.003),
  ]);
  add("brake-light", "lamp-rear", [crossBar({ z: 1.814, half: 0.0075, to: 0.17, depth: -0.001, thick: 0.01, rear: true, steps: 5 })]);
  const bend = (t) => Math.sign(t) * Math.abs(t) ** 0.4;
  const flap = Array.from({ length: 41 }, (_, i) => [-1.97 + 0.098 * bend(Math.cos((i * Math.PI) / 20)), 1.165 + 0.085 * bend(Math.sin((i * Math.PI) / 20))]);
  add("fuel-door", "trim", [tube(flap.map(([x, z]) => [x, sideY(x, z), z]), 0.0018, 72, 4)], { single: true });
  add("tail-clear", "silver", [1.09, 1.03, 0.97].map((z) => crossBar({ z, half: 0.0215, from: 0.728, to: 0.815, depth: -0.001, thick: 0.01, rear: true, steps: 4 })));
  add("reflector", "lamp-rear", [crossBar({ z: 0.562, half: 0.0145, from: 0.42, to: 0.7, depth: -0.002, thick: 0.02, rear: true, steps: 8 })]);
  add("tow-cover", "gloss", [box(0.012, 0.2, 0.09, rearX(0, 0.53) - 0.002, 0, 0.53)], { single: true });
  add("antenna", "gloss", [new THREE.ConeGeometry(0.03, 0.055, 10).scale(1.9, 0.42, 1).rotateX(Math.PI / 2).translate(-1.9, 0, roofZ(-1.9, 0) + 0.02)]);
}
