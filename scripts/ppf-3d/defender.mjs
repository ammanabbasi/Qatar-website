/** Drawn by ABK after the Land Rover Defender 110: its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.511, -1.511];
export const WHEEL = {
  radius: 0.405, width: 0.262, track: [0.852, 0.852], z: 0.405, rim: 0.266,
  spokes: { count: 5, spread: [0.002, 0.002], width: [0.036, 0.028], dish: 0.03, bow: 0.006, tone: "silver" },
};
export const SPEC = { partialCut: 1.86, plates: [0.53, 0.61], outline: [-2.65, 2.34, 0.99, 1.12, 1.88], lookAt: 0.87 };
export const BOX = { min: [-2.5, 0, 0.26], max: [2.45, 1.06, 1.96] };
export const LAMP_BOX = { min: [1.88, 0, 0.82], max: [2.4, 0.96, 1.11] };
export const MIRROR = { at: [0.5, 0.98, 1.39], half: [0.08, 0.092, 0.1], round: 0.036 };
export const CABIN = {
  seats: [[0.0, 0.4, 0.34], [-0.95, 0.4, 0.34]], seatZ: 0.99,
  dash: [0.24, 0.82, 0.2, 0.64, 0.41, 1.17], floor: [3.0, 0.84, 0.02, -0.65, 0.42, 0.9], bulkhead: [0.06, 0.78, 0.5, -1.8, 0.39, 1.1],
};

const deck = curve([[2.38, 1.0], [2.28, 1.075], [2.17, 1.122], [2.05, 1.158], [1.87, 1.201], [1.6, 1.236], [1.3, 1.264], [0.95, 1.288], [0.6, 1.3], [-1, 1.306], [-2.4, 1.306]]);
const roofline = curve([[0.6, 1.675], [0.34, 1.783], [0.06, 1.845], [-0.3, 1.879], [-1.0, 1.89], [-1.7, 1.882], [-2.3, 1.856]]);

const outline = (...points) => (a, z) => polygon2(a, z, points);
/** Silver guard: a skid plate in the middle and a pod for each fog lamp. */
const guard = outline([-1, 0.61], [0.384, 0.61], [0.392, 0.7], [0.672, 0.7], [0.703, 0.664], [0.697, 0.562], [0.665, 0.527], [0.49, 0.514], [0.472, 0.49], [0.43, 0.376], [-1, 0.376]);
const nose = (ay, z) => {
  const a = ay / 0.95, block = 1 - ss(0.45, 0.478, ay);
  return 2.316 - 0.03 * a * a - (0.31 + 0.07 * ss(0.45, 1.0, z)) * a ** 4 - 0.04 * (z - 0.75) + 0.02 * (1 - ss(-0.002, 0.03, guard(ay, z))) + block * ss(0.7, 0.73, z) * (0.01 + 0.009 * ss(0.865, 0.9, z)) - 1.8 * Math.max(0, 0.42 - z) ** 2;
};
const beam = outline([-1, 0.752], [0.64, 0.752], [0.66, 0.73], [0.65, 0.52], [0.59, 0.42], [-1, 0.42]);
const tail = (ay, z) => -2.34 + 0.012 * sq(ay) + 0.33 * (ay - 0.812 + Math.hypot(ay - 0.812, 0.012)) - 0.06 * (1 - ss(-0.045, 0.02, beam(ay, z))) + 0.035 * Math.max(0, z - 0.9) + 1.4 * Math.max(0, 0.5 - z) ** 2;

/** Lamps in a dark square housing: a flat floor behind the ring, then round the corner. */
const LAMP = [[0.476, 0.846], [1.2, 0.872], [1.2, 1.056], [0.476, 1.04]];
const lampFloor = (ay) => 2.15 - 0.3 * (ay - 0.6);
const lampDepth = (ay, z) => nose(ay, z) - lampFloor(ay) + ss(0.7, 0.76, ay) * (lampFloor(ay) - 1.985 - 0.3 * (1.05 - z));
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const upperSlot = (ay, z) => rbox2(ay, z, 0, 0.973, 0.38, 0.038, 0.01);
const lowerSlot = (ay, z) => rbox2(ay, z, 0, 0.82, 0.38, 0.016, 0.005);
const grille = outline([-1, 0.724], [0.735, 0.724], [0.755, 0.704], [0.745, 0.56], [0.71, 0.56], [0.722, 0.69], [0.7, 0.708], [0.382, 0.708], [0.374, 0.602], [-1, 0.602]);
const fog = (ay, z) => rbox2(ay, z, 0.588, 0.612, 0.074, 0.021, 0.008);
const scoop = (ay, z) => rbox2(ay - 0.4 * (z - 0.45), z, 0.575, 0.448, 0.075, 0.026, 0.01);
const vent = outline([1.0, 1.165], [0.7, 1.165], [0.7, 0.7], [0.852, 0.77], [0.975, 0.832]);
/** Dark tread plates on the wings, tapering towards the front. */
const tread = outline([0.985, 0.55], [0.985, 0.775], [1.52, 0.632], [1.56, 0.55]);
/** Two square lamps in a dark upright channel beside the tailgate, two small ones on the corner. */
const lampRear = (ay, z) => Math.min(rbox2(ay, z, 0.73, 1.144, 0.056, 0.064, 0.018), rbox2(ay, z, 0.73, 0.947, 0.056, 0.064, 0.018), rbox2(ay, z, 0.872, 0.978, 0.025, 0.031, 0.009), rbox2(ay, z, 0.872, 0.903, 0.025, 0.031, 0.009));
const channel = (ay, z) => rbox2(ay, z, 0.73, 1.042, 0.06, 0.212, 0.02);
const doorEnd = (z) => -1.387 + 0.14 * ss(1.12, 0.87, z);

/** The bonnet stands proud in the middle; the wings sit a step lower. */
const top = (x, ay) => deck(x) - 0.012 * sq(ay / 0.9) - 0.024 * ss(0.44, 0.55, ay) * ss(0.85, 1.1, x) * ss(2.36, 1.9, x) - 0.05 * Math.max(0, ay - 0.6) ** 2 * ss(0.9, 1.2, x);
const arch = { r: 0.458, inner: 0.53, power: 2.6, trim: 0.05, doorGap: 0.056 };
const cabinSide = (x, z) => {
  const t = Math.max(0, z - 1.3);
  return 0.875 - 0.17 * t - 0.14 * sq(t) - 0.02 * Math.max(0, x) ** 2;
};
const car = makeCar({
  AXLES, WHEEL, arch,
  side(x, z, r) {
    // A flat shoulder the length of the car over flat doors; broad wings swell round the wheels.
    const front = x - 1.82;
    let w = 0.93 - 0.1 * sq(z - 0.98) - 0.05 * Math.max(0, (z - 1.12) / 0.18) ** 2.4 - 0.012 * Math.max(0, -x / 2.3) ** 5 - (0.25 - 0.09 * ss(1.0, 0.4, z)) * (front + Math.hypot(front, 0.3));
    w += 0.006 * (1 - ss(0.46, 1.05, r)) * ss(1.3, 0.9, z);
    // The cladding: a bevel, then an upright sill.
    w += 0.012 * (1 - ss(0.52, 0.555, z)) * ss(1.3, 1.0, Math.abs(x)) - 0.25 * Math.max(0, 0.48 - z) ** 2;
    w += 0.024 * (1 - ss(arch.r + 0.026, arch.r + 0.047, r)) * ss(0.3, 0.4, z);
    return w - 0.016 * (1 - ss(-0.026, -0.003, vent(x, z))) * ss(0.843, 0.86, x);
  },
  top,
  shoulder: (x) => 0.045 + 0.04 * ss(1.2, 2.0, x),
  nose, tail, noseRound: 0.07, tailRound: 0.028,
  floor: (x) => 0.345 + 0.03 * ss(1.95, 2.35, x) + 0.06 * ss(-1.95, -2.4, x), floorTrim: 0.01,
  cabinFrom: 1.18, midX: -0.5, cowl: 1.35, cabinSide,
  roof: (x, ay) => roofline(x) - 0.03 * sq(ay / 0.74), roofRound: 0.07,
  windscreen: screen([1.0505, 1.23], [0.47, 1.765], 0.1, 0.85),
  rearScreen: screen([-2.33, 1.31], [-2.265, 1.83], 0.035, 0.78),
  rearRound: 0.045, join: 0.028,
  spoiler(x, y, z) {
    const top = roofline(x) - 0.004 - 0.03 * sq(y / 0.74) - 0.034 * ss(-2.255, -2.185, x);
    return smax(smax(Math.abs(z - top + 0.022) - 0.02, Math.abs(x + 2.23) - 0.066 + 0.03 * sq(y / 0.7), 0.02), Math.abs(y) - 0.69, 0.03);
  },
  dlo: [[0.725, 1.328], [0.345, 1.7], [0.31, 1.72], [0.25, 1.728], [-2.5, 1.728], [-2.5, 1.328]],
  trimWidth: 0.034,
  pillars: [[-0.355, 1.55, 0.0, 0.088], [-0.97, 1.55, 0.0, 0.011], [-1.387, 1.55, 0.0, 0.006], [-2.3, 1.55, 0, 0.255], [0.6, 1.55, -0.86, 0.02]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.06), 1.335 - z, z - 1.752 + 0.02 * sq(ay / 0.66)),
  rearGlass: (x, ay, z) => rbox2(ay, z, 0, 1.558, 0.655 - 0.1 * (z - 1.34), 0.222, 0.05),
  rearFrame: (x, ay, z) => (z > 1.795 - 0.027 * sq(ay / 0.7) ? "roof" : z > 1.32 ? "trim" : null),
  quarterAbove: () => false,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: upperSlot, depth: 0.035, round: 0.006 }, { name: "mask", shape: lowerSlot, depth: 0.03, round: 0.004 },
    { name: "mask", shape: grille, depth: 0.045, round: 0.006, reach: 0.1 },
    { name: "mask", shape: fog, depth: 0.05, round: 0.006, reach: 0.12 }, { name: "mask", shape: scoop, depth: 0.05, round: 0.008, reach: 0.12 },
    { name: "mask", shape: channel, depth: 0.012, round: 0.006, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -2.1 && lampRear(ay, z) < 0) return "lamp-rear";
    if (x > 1.9 && z < 0.72 && guard(ay, z) < 0 && Math.min(grille(ay, z), fog(ay, z)) > 0.006) return "bright-guard";
    if (x > 1.9 && z < 0.72 && ay > 0.38 && ay < 0.76 && Math.min(guard(ay, z), grille(ay, z), fog(ay, z), scoop(ay, z)) > 0) return "trim";
    if (x > 2 && ay < 0.472 && z > 0.72 && z < 1.036 && Math.min(upperSlot(ay, z), lowerSlot(ay, z), grille(ay, z), lampShape(ay, z)) > 0.006) return "front-bumper";
    // Dark lower bumpers and sills.
    if (x < -2.2 && beam(ay, z) < 0) return "rear-bumper";
    if ((x > 1.6 && z < 0.612 && scoop(ay, z) > 0.006) || (x < -1.6 && z < 0.712)) return "trim";
    if (x < -2.2 && ay > 0.66 && ay < 0.8 && z < 1.34 && channel(ay, z) > 0.006) return "trim";
    if (Math.abs(x) < 1.2 && z < 0.555) return "trim";
    if (x < -1.2 && x > -1.388 && z > 0.85 && x < doorEnd(z) && r > arch.r + arch.trim) return "rear-quarters";
    return (ay > 0.7 && x > 0.84 && vent(x, z) < 0) || (z > 1.1 && tread(x, ay) < 0) ? "trim" : null;
  },
  handles: [[-0.087, 1.11], [-1.055, 1.11]], doors: [0.84, -0.3, -1.387], doorLean: 0,
  bonnetSide: (x) => (x < 0.894 ? 0.86 : 0.53),
  bonnetFront: () => 3, bonnetBack: (ay) => 0.985 - 0.09 * sq(ay / 0.85),
  bumperFront: (x, ay) => (ay < 0.474 ? 1.035 : ay < 0.745 ? 0.9 : 0),
  bumperRear: () => 0, rocker: () => 0.62,
  bootLid: (x, ay, z) => x < -2.2 && ay < 0.66 && z > 0.7 && z < 1.34,
});
export const { body, skin } = car;
/** Slim windows let into the edge of the roof. */
const alpine = outline([-1.8, 1.868], [-1.765, 1.803], [-1.045, 1.808], [-1.015, 1.878]);
/** Window frames and rear pillars are polished black, so the glass reads as one band. */
export const label = (x, y, z) => {
  const l = car.label(x, y, z);
  if (l === "trim" && z > 1.28 && x < 0.3) return "gloss";
  // The wing and the door run on up to the windscreen post.
  if ((l === "trim" || l === "roof") && x > 0.55 && x < 1.1 && z > 1.2 && z < 1.35 && car.dlo(x, z) > 0.034) return Math.abs(y) < 0.845 - 0.3 * Math.max(0, x - 0.86) ? "trim" : x > 0.84 ? "front-fenders" : "front-doors";
  return l === "roof" && Math.abs(y) > 0.6 && alpine(x, z) < 0 ? "gloss" : l;
};

export function fittings({ add, tube, box, solid, crossBar, handles, plates, rearX, roofZ, sideY, THREE }) {
  const grid = [0.632, 0.662, 0.692].map((z) => crossBar({ z, half: 0.0035, to: 0.38, depth: 0.012, thick: 0.02 }));
  for (let y = 0.016; y < 0.38; y += 0.0305) grid.push(crossBar({ z: 0.663, half: 0.058, from: y, to: y + 0.006, depth: 0.012, thick: 0.02, steps: 1 }));
  add("grille", "trim", grid);
  add("slot-bar", "silver", [crossBar({ z: 0.977, half: 0.0195, to: 0.362, depth: 0.004, thick: 0.02 })]);
  add("nose-disc", "gloss", [new THREE.CylinderGeometry(0.029, 0.029, 0.008, 32).rotateZ(Math.PI / 2).translate(nose(0.25, 0.977) + 0.004, 0.25, 0.977)], { single: true });
  // The guard is pierced round the fog lamps and along the bottom.
  const holes = [];
  for (let i = 0, z = 0.392; z < 0.69; z += 0.0135, i++) for (let y = 0.004 + (i % 2) * 0.008; y < 0.7; y += 0.016) {
    const pod = Math.max(0.484 - y, guard(y, z) + 0.012, -rbox2(y, z, 0.588, 0.612, 0.088, 0.035, 0.012) + 0.004), skid = Math.max(y - 0.34, z - 0.462, guard(y, z) + 0.01);
    if (Math.min(pod, skid) < 0) holes.push(new THREE.CircleGeometry(0.0055, 6).rotateY(Math.PI / 2).rotateZ(Math.atan((nose(y - 0.03, z) - nose(y + 0.03, z)) / 0.06)).translate(nose(y, z) + 0.0012, y, z));
  }
  add("guard-holes", "trim", holes);
  // Round lamps: a dark bowl, a ring of light open at the top and a glass eye, with two square lights beside them.
  const LY = 0.605, LZ = 0.978, floor = (g, out) => g.rotateY(Math.PI / 2).rotateZ(Math.atan(0.35)).translate(lampFloor(LY) + out, LY, LZ);
  const ring = floor(new THREE.TorusGeometry(0.092, 0.0085, 10, 48, 4.3).rotateZ(-2.15), 0.034);
  ring.userData.path = { points: [-0.05, 0, 0.05].map((d) => [lampFloor(LY + d) + 0.034, LY + d, LZ - 0.03]), forward: 1, half: 0.06 };
  add("lamp-ring", "led", [ring, ...[1.016, 0.964].map((z) => box(0.02, 0.044, 0.043, 0, 0, z).rotateZ(0.5).translate(2.072, 0.738, 0))]);
  add("lamp-housing", "satin", [floor(new THREE.CylinderGeometry(0.099, 0.099, 0.022, 48, 1, true).rotateX(Math.PI / 2), 0.016), floor(new THREE.TorusGeometry(0.06, 0.007, 8, 36), 0.016)]);
  add("lamp-optic", "optic", [floor(new THREE.SphereGeometry(0.044, 28, 14).scale(1, 1, 0.4), 0.004)]);
  handles([-0.087, -1.055], 1.11, "body");
  const bend = (t) => Math.sign(t) * Math.abs(t) ** 0.4;
  const flap = Array.from({ length: 41 }, (_, i) => [-1.74 + 0.105 * bend(Math.cos((i * Math.PI) / 20)), 1.1 + 0.085 * bend(Math.sin((i * Math.PI) / 20))]);
  add("fuel-door", "trim", [tube(flap.map(([x, z]) => [x, -sideY(x, z), z]), 0.002, 80, 4)], { single: true });
  plates();
  // Floating square panel over the last side windows, cut by the shut line of the door.
  add("rear-quarters", "paint", [[-1.3185, 0.132], [-1.5205, 0.262]].map(([x, w]) => {
    const g = new THREE.BoxGeometry(w, 0.012, 0.345, 6, 1, 10).translate(x, 0, 1.548), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + cabinSide(p.getX(i), p.getZ(i)) + 0.002);
    g.computeVertexNormals();
    return g;
  }));
  const y = 0.62, rail = [];
  for (let x = -1.85; x <= -0.4; x += 0.145) rail.push([x, y, roofZ(x, y) + 0.02]);
  add("rails", "trim", [tube([[-1.96, y, roofZ(-1.96, y) - 0.004], ...rail, [-0.28, y, roofZ(-0.28, y) - 0.004]], 0.016, 40)]);
  // Raised dashes on the tread plates and a square mesh in the side vents.
  const dashes = [];
  for (let i = 0, x = 1.0; x < 1.54; x += 0.021, i++) for (let y = 0.566 + (i % 2) * 0.013; y < 0.77; y += 0.026) {
    if (tread(x, y) < -0.009) dashes.push(box(0.021, 0.007, 0.005, 0, 0, 0).rotateZ(i % 2 ? 0.7 : -0.7).rotateY(Math.atan((top(x - 0.02, y) - top(x + 0.02, y)) / 0.04)).translate(x, y, top(x, y) + 0.001));
  }
  add("tread", "satin", dashes);
  const mesh = [];
  for (let z = 0.8; z < 1.15; z += 0.022) {
    const front = z < 0.832 ? 0.835 + 1.98 * (z - 0.77) : 0.958 + 0.075 * (z - 0.832);
    mesh.push(box(front - 0.862, 0.012, 0.004, (front + 0.862) / 2, sideY(0.92, z) + 0.002, z));
  }
  for (const x of [0.882, 0.904, 0.926, 0.948]) mesh.push(...[0.889, 0.971, 1.053, 1.114].map((z) => box(0.004, 0.011, z > 1.1 ? 0.04 : 0.082, x, sideY(x, z) + 0.001, z)));
  add("vent-mesh", "satin", mesh);
  add("mirror-arm", "trim", [solid((x, y, z) => smax(rbox2(x, z, 0.505 - 0.25 * (y - 0.9), 1.287, 0.046, 0.021, 0.014), Math.abs(y - 0.905) - 0.08, 0.012), [0.42, 0.82, 1.25], [0.6, 0.99, 1.32], 8, 0.0005)]);
  add("wiper", "trim", [tube([[0.98, 0.06, 1.33], [0.93, 0.32, 1.358], [0.88, 0.64, 1.372]], 0.008, 16, 6), tube([[0.985, 0, 1.328], [0.95, 0.2, 1.342]], 0.008, 8, 6)]);
  // Spare wheel on the tailgate.
  const cx = -2.395, cy = -0.03, cz = 1.2, at = (g) => g.translate(cx, cy, cz);
  const turned = (pts, n) => at(new THREE.LatheGeometry(pts.map(([r, d]) => new THREE.Vector2(r, d)), n).rotateZ(Math.PI / 2));
  add("spare", "tyre", [turned([[0.24, 0], [0.37, 0.004], [0.397, 0.03], [0.403, 0.07], [0.403, 0.18], [0.396, 0.212], [0.375, 0.236], [0.33, 0.245], [0.29, 0.24], [0.266, 0.226], [0.26, 0.19]], 64)], { single: true });
  add("spare-back", "rim-dark", [turned([[0.24, 0.1], [0.12, 0.12], [0, 0.12]], 48)], { single: true, ao: 0.4 });
  const spoke = new THREE.Shape([[-0.012, 0.016], [0.012, 0.016], [0.044, 0.064], [0.032, 0.12], [0.026, 0.19], [0.032, 0.25], [-0.032, 0.25], [-0.026, 0.19], [-0.032, 0.12], [-0.044, 0.064]].map(([a, b]) => new THREE.Vector2(a, b)));
  add("spare-rim", "rim", [
    ...[0, 1, 2, 3, 4].map((i) => at(new THREE.ExtrudeGeometry(spoke, { depth: 0.012, bevelThickness: 0.018, bevelSize: 0.016, bevelOffset: -0.01, bevelSegments: 1 }).rotateZ((i * 2 * Math.PI) / 5).rotateY(-Math.PI / 2).translate(-0.188, 0, 0))),
    turned([[0.268, 0.226], [0.26, 0.234], [0.25, 0.228], [0.242, 0.2], [0.242, 0.1]], 64),
  ], { single: true });
  add("spare-hub", "gloss", [turned([[0.046, 0.2], [0.043, 0.222], [0.036, 0.228], [0, 0.229]], 28), ...[0, 1, 2, 3, 4].map((i) => at(new THREE.CylinderGeometry(0.011, 0.011, 0.02, 6).rotateZ(Math.PI / 2).translate(-0.212, 0, 0.068).rotateX(((2 * i + 1) * Math.PI) / 5)))], { single: true });
  // Red frames round the lamps, white middles in the small ones.
  const square = (s, w, h, c) => { [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([a, b], i) => s.absarc(a * (w - c), b * (h - c), c, (i * Math.PI) / 2, ((i + 1) * Math.PI) / 2)); return s; };
  const frame = (z) => {
    const s = square(new THREE.Shape(), 0.06, 0.052, 0.017);
    s.holes.push(square(new THREE.Path(), 0.05, 0.042, 0.01));
    return new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 5 }).rotateY(-Math.PI / 2).translate(rearX(0.73, z) + 0.008, 0.73, z);
  };
  add("tail-light", "led-red", [1.144, 0.947].map(frame));
  add("reverse-light", "silver", [0.978, 0.903].map((z) => crossBar({ z, half: 0.017, from: 0.857, to: 0.887, depth: -0.001, thick: 0.01, rear: true, steps: 4 })));
  add("reflector", "led-red", [crossBar({ z: 0.555, half: 0.01, from: 0.69, to: 0.83, depth: -0.001, thick: 0.01, rear: true, steps: 6 })]);
  add("step-pad", "silver", [crossBar({ z: 0.694, half: 0.01, from: 0.675, to: 0.9, depth: 0.003, thick: 0.02, rear: true, steps: 16 })]);
  add("tail-handle", "handle", [solid((x, y, z) => smax(rbox2(y, z, 0.585, 1.03, 0.015, 0.12, 0.012), Math.abs(x) - 0.012, 0.006), [-0.02, 0.56, 0.9], [0.02, 0.61, 1.16], 8).translate(rearX(0.585, 1) - 0.022, 0, 0)], { single: true });
  add("antenna", "trim", [solid((x, y, z) => { const h = z - roofline(x) + 0.03 * sq(y / 0.74); return smax(smax(h - 0.062 * ss(-1.78, -1.96, x), 0.35 * h - 1.99 - x, 0.012), Math.abs(y) - 0.024 + 0.25 * h, 0.012); }, [-2.02, -0.04, 1.84], [-1.76, 0.04, 1.96], 8, 0.0005)], { single: true });
}
