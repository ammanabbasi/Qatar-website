/** Drawn by ABK after the Porsche Cayenne (E3, 2023 on): its proportions and layout, without badges. */
import { polygon2, rbox3, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.47, -1.425];
export const WHEEL = {
  radius: 0.38, width: 0.285, track: [0.845, 0.845], z: 0.38, rim: 0.284,
  spokes: { count: 5, spread: [0.016, 0.056], width: [0.0135, 0.0125], dish: 0.03 },
};
export const SPEC = { partialCut: 1.9, plates: [0.478, 0.64], outline: [-2.42, 2.43, 0.99, 0.98, 1.6], lookAt: 0.77 };
export const BOX = { min: [-2.64, 0, 0.18], max: [2.58, 1.12, 1.8] };
export const LAMP_BOX = { min: [1.76, 0, 0.84], max: [2.52, 1.0, 1.13] };
export const MIRROR = { at: [0.6, 1.0, 1.218], half: [0.088, 0.114, 0.078], round: 0.077 };
export const CABIN = {
  seats: [[-0.02, 0.38, 0.31], [-0.92, 0.38, 0.3]], seatZ: 0.75,
  dash: [0.3, 0.8, 0.18, 0.7, 0.4, 0.98], floor: [2.6, 0.82, 0.02, -0.5, 0.41, 0.83], bulkhead: [0.06, 0.74, 0.32, -1.56, 0.37, 0.99],
};

/** Rounds the corners of an outline; `cut` is how much of each side they take. */
const round = (points, cut = 0.25, times = 2) => {
  let p = points;
  for (let n = 0; n < times; n++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length], k = n ? 0.25 : cut; return [k, 1 - k].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); });
  return p;
};
const outline = (corners, cut) => { const p = round(corners, cut, 3); return (ay, z) => polygon2(ay, z, p); };
/** A ramp that starts softly at 0. */
const ramp = (v, k) => k * Math.log(1 + Math.exp(Math.min(40, v / k)));

const deck = curve([[2.5, 0.79], [2.42, 0.875], [2.35, 0.953], [2.25, 1.007], [2.1, 1.052], [1.8, 1.118], [1.5, 1.17], [1.2, 1.213], [0.9, 1.235], [0.4, 1.24], [-0.6, 1.245], [-1.3, 1.254], [-1.7, 1.25], [-2.0, 1.236], [-2.15, 1.216], [-2.3, 1.176], [-2.4, 1.134], [-2.5, 1.08]]);
const roofline = curve([[0.8, 1.45], [0.5, 1.57], [0.2, 1.637], [-0.1, 1.666], [-0.4, 1.677], [-0.8, 1.668], [-1.2, 1.646], [-1.6, 1.603], [-1.9, 1.56], [-2.2, 1.51]]);
const wing = curve([[2.4, 0.86], [1.884, 0.842], [1.5, 0.86], [1.12, 0.866], [1.06, 0.83], [1.0, 0.77]]);

const nose = (ay, z) => {
  const a = ay / 0.98;
  const x = 2.485 - 0.2 * a * a - 0.115 * a ** 4 - 0.165 * a ** 8;
  // A soft lip over the intakes; above it the face lies back, more so towards the wings.
  return x - (0.75 + 0.45 * ss(0.5, 0.85, ay)) * ramp(z - 0.785, 0.022) - (z < 0.5 ? 0.7 * sq(0.5 - z) : 0);
};
/** The number plate stands in a hollow that widens downwards. */
const plate = (ay, z) => polygon2(ay, z, [[-1, 0.741], [0.262, 0.741], [0.405, 0.585], [0.405, 0.4], [-1, 0.4]]);
const stern = curve([[0.3, -2.36], [0.4, -2.4], [0.5, -2.42], [0.58, -2.43], [0.66, -2.438], [0.735, -2.446], [0.775, -2.446], [0.81, -2.431], [0.85, -2.413], [0.9, -2.404], [0.97, -2.4], [1.03, -2.4], [1.13, -2.398], [1.2, -2.385], [1.3, -2.34]], 0.05);
const tail = (ay, z) => {
  const a = ay / 0.98;
  return stern(z) + (0.17 * a * a + 0.05 * a ** 4 + 0.5 * a ** 8) * (1 - 0.25 * ss(0.85, 0.62, z)) + 0.012 * ss(0.592, 0.574, z) * ss(0.44, 0.52, z) + 0.03 * ss(0.56, 0.62, z) * (1 - ss(-0.012, 0.014, plate(ay, z)));
};
/** Big lamps lying back into the wings: a low point inside, round and tall outside. */
const LAMP = round([[0.475, 0.908], [0.56, 0.884], [0.7, 0.889], [0.83, 0.899], [0.876, 0.922], [0.888, 0.985], [0.878, 1.046], [0.838, 1.076], [0.72, 1.079], [0.62, 1.045]], 0.2, 3);
const lampDepth = (ay, z) => 0.042 + 0.012 * ss(0.98, 1.07, z);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = outline([[-1, 0.778], [0.434, 0.774], [0.427, 0.585], [-1, 0.572]], 0.03);
const intake = outline([[0.578, 0.775], [0.855, 0.792], [0.859, 0.53], [0.825, 0.487], [0.65, 0.484], [0.548, 0.55], [0.582, 0.63]], 0.13);
/** Black surround linking the grille and the side intakes along their top. */
const link = outline([[-1, 0.797], [0.43, 0.793], [0.62, 0.798], [0.87, 0.813], [0.884, 0.684], [0.882, 0.525], [0.84, 0.47], [0.636, 0.463], [0.523, 0.546], [0.57, 0.638], [0.572, 0.768], [-1, 0.768]], 0.05);
const chin = (ay, z) => polygon2(ay, z, [[-1, 0.452], [0.41, 0.449], [0.49, 0.427], [0.624, 0.343], [0.87, 0.3], [0.97, 0.295], [0.97, 0.1], [-1, 0.1]]);
/** One band of dark glass right across the tail, running to a point on the side. */
const lampRear = (x, ay, z) => Math.max(z - 1.121 - 0.01 * sq(ay / 0.71) + 0.044 * ss(-2.2, -1.88, x), 1.02 + 0.02 * sq(ay / 0.72) - z, x + 1.883 + 1.7 * (1.089 - z));
const LID = round([[-1, 1.4], [0.66, 1.4], [0.655, 1.23], [0.708, 1.14], [0.722, 1.04], [0.722, 0.85], [0.63, 0.741], [-1, 0.739]], 0.12, 3);
const reflector = outline([[0.915, 0.542], [0.89, 0.584], [0.785, 0.6], [0.585, 0.593], [0.637, 0.563], [0.82, 0.552]], 0.1);
const diffuser = outline([[-1, 0.491], [0.2, 0.491], [0.34, 0.481], [0.378, 0.45], [0.405, 0.345], [0.42, 0.2], [-1, 0.2]], 0.1);
/** The hollow round each pair of tailpipes. */
const hollow = outline([[0.475, 0.446], [0.62, 0.455], [0.71, 0.415], [0.755, 0.33], [0.74, 0.2], [0.46, 0.2], [0.448, 0.4]], 0.14);
const HANDLES = [[-0.05, 0.996], [-1.112, 1.042]];
/** The rear door's back edge bows rearwards at shoulder height. */
const rearGap = curve([[0.8, -1.27], [0.86, -1.29], [1.0, -1.328], [1.1, -1.336], [1.17, -1.312], [1.23, -1.262]], 0.02);
const PIPES = [0.537, 0.64];

const cabinSide = (x, z) => {
  const t = Math.max(0, z - 1.12);
  return 0.885 - 0.38 * t - 0.1 * sq(t) - (x < -0.6 ? 0.08 * sq(-0.6 - x) : 0) - (x > 0.1 ? 0.055 * sq(x - 0.1) : 0) - 0.35 * Math.max(0, z - 1.3) * Math.max(0, -1.2 - x);
};
const roof = (x, ay) => roofline(x) - 0.03 * sq(ay / 0.6);
/** The roof runs on past the tailgate glass as a spoiler, its ends carried down as thin fins; the black part of a fin starts at a point. */
const FIN = [[-1.82, 1.25], [-1.5, 1.46], [-1.2, 1.62], [-1.2, 1.7], [-1.88, 1.7], [-1.875, 1.46], [-1.85, 1.34], [-1.9, 1.25]];
const BLACK = [[-1.7, 1.45], [-2.1, 1.545], [-2.1, 1.3], [-1.845, 1.327]];
const glassSheet = outline([[-1, 1.488], [0.5, 1.48], [0.6, 1.44], [0.66, 1.33], [0.66, 1.25], [0.62, 1.236], [-1, 1.232]], 0.12);
const glassPlane = screen([-2.16, 1.225], [-1.6, 1.51], 0.13, 0.72);
const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.44, inner: 0.54, power: 2.05, trim: 0, doorGap: 0.082 },
  side(x, z, r) {
    const mid = ss(1.5, 1.05, x) * ss(-1.5, -1.0, x);
    // Full, round flanks; a crease low on the doors turns out into the sill.
    let w = 0.966 - (0.45 + 0.13 * ss(0.2, 0.9, x)) * ramp(z - 0.97, 0.04) - 0.13 * ramp(0.86 - z, 0.06) + 0.21 * ramp(0.575 - 0.02 * x - z, 0.014) * mid + 0.03 * ss(0.47, 0.36, z) * mid;
    if (z < 0.36) w -= 0.9 * sq(0.36 - z);
    if (x > 1.35) w -= 0.075 * sq(x - 1.35);
    if (x < -1.4) w -= (0.1 + 0.04 * ss(0.9, 1.05, z)) * sq(-1.4 - x);
    w += (x > 0 ? 0.034 : 0.044) * (1 - ss(0.42, 1.12, r)) * ss(0.3, 0.6, z);
    return w + 0.012 * (1 - ss(0.488, 0.53, r)) * ss(0.24, 0.32, z);
  },
  // Wings stand higher than the bonnet between them; its dome widens towards the screen.
  top(x, ay) {
    return deck(x) - 0.04 * (ay / 0.85) ** 2.4 + 0.03 * ss(1.0, 1.7, x) * ss(0.4, 0.8, ay) - 0.012 * ss(0.6, 1.15, x) * ss(-0.05, 0.09, ay - 0.24 - 0.2 * ss(2.4, 1.2, x));
  },
  shoulder: 0.09,
  nose, tail, noseRound: 0.06, tailRound: 0.075,
  floor: (x) => 0.27 - 0.02 * ss(1.0, 1.8, x) + 0.02 * ss(1.9, 2.3, x) + 0.05 * ss(-1.8, -2.45, x),
  floorTrim: 0.028,
  cabinFrom: 1.0, midX: -0.5, cowl: 1.225, join: 0.05,
  cabinSide,
  roof,
  roofRound: 0.06,
  windscreen: screen([1.24, 1.15], [0.38, 1.6], 0.2, 0.8),
  rearScreen: glassPlane,
  rearRound: 0.05,
  spoiler(x, y, z) {
    const ay = Math.abs(y), top = roof(x, ay), edge = ay - cabinSide(x, z);
    // Flush behind the glass, sinking into the cabin ahead of it.
    const outside = smax(edge, z - top, 0.06) + 0.016 * ss(0.01, 0.06, -glassPlane(x, y, z));
    const wing = smax(top - 0.032 - 0.05 * ss(-1.9, -1.6, x) - z, Math.abs(x + 1.575) - 0.375 + 0.1 * sq(y / 0.58), 0.014);
    const fin = smax(-edge - 0.036, polygon2(x, z, FIN), 0.012);
    return smax(outside, Math.min(wing, fin), 0.012);
  },
  dlo: round([[0.885, 1.128], [0.68, 1.268], [0.5, 1.418], [0.305, 1.52], [0.1, 1.585], [-0.12, 1.609], [-0.37, 1.617], [-0.66, 1.612], [-1.05, 1.583], [-1.27, 1.506], [-1.462, 1.401], [-1.58, 1.3], [-1.6, 1.268], [-1.55, 1.25], [-1.26, 1.222], [-0.28, 1.177], [0.5, 1.137]], 0.2),
  trimWidth: 0.012,
  pillars: [[0.57, 1.2, 0.12, 0.011], [-0.33, 1.35, -0.2, 0.042], [-1.2, 1.35, 0.52, 0.024]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 1.2 - 0.035 * sq(ay / 0.78) - z, z - 1.588 + 0.035 * sq(ay / 0.6)),
  rearGlass: (x, ay, z, w) => Math.max(glassSheet(ay, z), ay - (w - 0.022)),
  rearFrame(x, ay, z) {
    // On the outside of the roof and fins only the black point differs; everything facing the glass is black.
    if (smax(ay - cabinSide(x, z), z - roof(x, ay), 0.06) > -0.012) return polygon2(x, z, BLACK) < 0 ? "trim" : null;
    return "trim";
  },
  quarterAbove: (x, z) => x < -1.13 + 0.5 * (z - 1.35) && z < roofline(x) - 0.07,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.014 },
    { name: "mask", shape: grille, depth: 0.06, round: 0.008 },
    { name: "mask", shape: intake, depth: 0.07, round: 0.012, reach: 0.14 },
  ],
  detail(x, ay, z, r) {
    if (x < -1.8) {
      const lamp = lampRear(x, ay, z);
      if (lamp < 0) return lamp > -0.01 ? "gloss" : "lamp-rear";
      if (x < -1.95 && reflector(ay, z) < 0) return "lamp-rear";
      if (x < -2.1 && Math.min(diffuser(ay, z), hollow(ay, z)) < 0) return "trim";
      if (x < -1.95 && z < 1.32 && polygon2(ay, z, LID) < 0) return "boot";
    }
    if (x > 1.95) {
      if (chin(ay, z) < 0) return "trim";
      if (link(ay, z) < 0 && Math.min(grille(ay, z), intake(ay, z)) > 0.008) return "gloss";
    }
    // The rear door's back edge runs down to the top of the wheel arch.
    if (x < -1.1 && x > -1.5 && ay > 0.7 && z > 0.5 && r > 0.445 && x < rearGap(z)) return "rear-quarters";
    // The gap between the doors leans back below the glass.
    if (z > 0.95 && x < -0.2 && x > -0.205 - 1.5 * sq(z - 0.95)) return "front-doors";
    return null;
  },
  handles: HANDLES,
  doors: [0.885, -0.205, -1.5],
  doorLean: 0,
  bonnetSide: wing,
  bonnetFront: (ay) => nose(ay, 0.905 + 0.5 * Math.max(0, ay - 0.52)),
  bonnetBack: (ay) => 1.165 - 0.06 * sq(ay / 0.8),
  bumperFront: (x, ay) => (ay < 0.52 ? 1 : 0.801 + 0.416 * (x - 1.729)),
  bumperRear: (x) => (x < -1.55 ? Math.min(1.09, 0.86 - 0.787 * (x + 1.604)) : 0),
  bootLid: (x, ay, z) => x < -1.95 && z < 1.32 && polygon2(ay, z, LID) < 0,
  rocker: (x) => 0.385 + 0.045 * ss(0.9, -0.3, x),
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, solid, crossBar, projectors, plates, frontX, rearX, roofZ, sideY, THREE }) {
  // Grille: broad cross bars over thin uprights, with the camera eye in the middle.
  add("grille", "gloss", [
    ...[[0.708, 0], [0.634, 0.056]].map(([z, from]) => crossBar({ z, half: 0.008, from, to: 0.425, depth: 0.012, thick: 0.03 })),
    ...[0.061, 0.222, 0.383].map((y) => box(0.02, 0.009, 0.2, frontX(y, 0.67) - 0.035, y, 0.675)),
  ]);
  add("sensor", "satin", [solid((x, y, z) => rbox3(x - frontX(0, 0.67) + 0.03, y, z - 0.625, 0.02, 0.046, 0.046, 0.014), [2.42, -0.06, 0.565], [2.5, 0.06, 0.685], 6)], { single: true });
  add("sensor-eye", "gloss", [new THREE.SphereGeometry(0.026, 20, 12).scale(0.4, 1, 1).translate(frontX(0, 0.67) - 0.011, 0, 0.63)], { ao: 1, single: true });
  // A bright blade reaches in over the painted upright; below it the bumper sends a bar across the intake.
  add("intake-tip", "gloss", [solid((x, y, z) => smax(polygon2(y, z, [[0.45, 0.722], [0.555, 0.744], [0.62, 0.744], [0.62, 0.716], [0.555, 0.714]]), Math.abs(x - nose(y, z)) - 0.01, 0.004), [2.33, 0.44, 0.7], [2.46, 0.63, 0.76], 5)]);
  add("intake-blade", "silver", [crossBar({ z: (y) => 0.732 - 0.05 * Math.max(0, 0.62 - y), half: 0.006, from: 0.515, to: 0.845, depth: -0.012, thick: 0.03, steps: 14 })]);
  add("front-bumper", "paint", [crossBar({ z: 0.594, half: 0.0165, from: 0.556, to: 0.846, depth: 0.005, thick: 0.05, steps: 14 })]);
  add("intake-fins", "satin", [0.66, 0.7, 0.74, 0.78].map((y) => box(0.02, 0.006, 0.17, frontX(y, 0.6) - 0.055, y, 0.585)));
  // Four short points of light in each lamp, round one lens.
  add("lamp-bar", "led", [[0.655, 0.947], [0.755, 0.95], [0.672, 1.02], [0.768, 1.023]].map(([y, z]) => crossBar({ z, half: 0.0055, from: y, to: y + 0.055, depth: 0.018, thick: 0.012, steps: 5 })));
  projectors([[0.74, 0.985]], { size: [0.05, 0.062, 0.044], lens: 0.018, depth: 0.045 });
  add("lamp-line", "silver", [crossBar({ z: (y) => 0.902 + 0.03 * (y - 0.56), half: 0.003, from: 0.56, to: 0.85, depth: 0.026, thick: 0.02, steps: 14 })]);
  // One thin line of light right across, turning back on itself in the lamps.
  const back = (y, z, d = 0.002) => [rearX(y, z) - d, y, z], flank = (x, z) => [x, sideY(x, z) + 0.002, z];
  add("tail-light", "led-red", [tube([...[0, 0.15, 0.3, 0.45, 0.6, 0.7].map((y) => back(y, 1.103 + 0.008 * sq(y / 0.71))), flank(-2.12, 1.105), flank(-2.02, 1.097), flank(-1.96, 1.083), flank(-1.985, 1.063), flank(-2.05, 1.055), flank(-2.14, 1.052), ...[0.68, 0.58, 0.48, 0.4].map((y, i) => back(y, 1.05 - 0.004 * i, 0.002 - 0.0025 * i))], 0.0042, 90, 6)]);
  const tip = (points, y) => new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 28).rotateZ(Math.PI / 2).translate(rearX(y, 0.42) - 0.012, y, 0.368);
  add("exhaust", "chrome", PIPES.map((y) => tip([[0.048, -0.14], [0.0485, -0.007], [0.046, 0], [0.041, -0.001], [0.037, -0.012], [0.036, -0.06]], y)));
  add("exhaust-in", "trim", PIPES.map((y) => tip([[0.0365, -0.058], [0, -0.058]], y)), { ao: 0.3 });
  // Broad pull handles over the hollows.
  for (const [i, [x, z]] of HANDLES.entries()) add(["front-doors", "rear-doors"][i], "paint", [solid((a, b, c) => smax(Math.hypot(a / 5.2, (b - 0.004 + 0.5 * a * a) / 0.62, c - 0.005 + 0.02 * a) - 0.0225, Math.abs(a) - 0.112, 0.008), [-0.12, -0.03, -0.03], [0.12, 0.03, 0.03], 5, 0.0002).translate(x, sideY(x, z + 0.03) + 0.014, z)]);
  plates();
  const y = 0.56, rail = [];
  for (let x = -1.36; x <= -0.02; x += 0.167) rail.push([x, y, roofZ(x, y) + 0.027]);
  add("rails", "trim", [tube([[-1.54, y - 0.03, roofZ(-1.54, y - 0.03) - 0.008], [-1.46, y - 0.012, roofZ(-1.46, y) + 0.016], ...rail, [0.06, y - 0.012, roofZ(0.06, y) + 0.016], [0.14, y - 0.026, roofZ(0.14, y) - 0.008]], 0.0125, 50)]);
  add("roof", "paint", [solid((x, y, z) => smax(rbox3(x + 1.42 - 0.5 * (z - 1.65), y, z - 1.62, 0.095 - 0.9 * Math.max(0, z - 1.61), 0.022 - 0.2 * Math.max(0, z - 1.61), 0.055, 0.012), z - 1.668 - 0.25 * (x + 1.42), 0.01), [-1.56, -0.05, 1.56], [-1.3, 0.05, 1.69], 6)], { single: true });
  add("mirror-arm", "trim", [tube([[0.68, 0.88, 1.095], [0.665, 0.93, 1.115], [0.63, 0.985, 1.165]], 0.028, 10, 8)]);
  add("wiper", "trim", [tube([[0.05, 1.227], [0.34, 1.23], [0.64, 1.214]].map(([y, z]) => [frontX(y, z) + 0.008, y, z]), 0.006, 16, 6)]);
  add("wiper-rear", "trim", [tube([[-0.02, 1.262], [0.1, 1.282], [0.24, 1.287], [0.38, 1.279]].map(([a, z]) => [rearX(a, z) - 0.012, a, z]), 0.0085, 14, 6)], { single: true });
}
