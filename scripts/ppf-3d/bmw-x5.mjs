/** Drawn by ABK after the BMW X5 (G05, 2023 on): its proportions and layout, without badges. */
import { polygon2, rbox3, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, ridge, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.545, -1.43];
export const WHEEL = {
  radius: 0.381, width: 0.28, track: [0.855, 0.855], z: 0.381, rim: 0.278,
  spokes: { count: 5, spread: [0.02, 0.098], width: [0.018, 0.021], dish: 0.026 },
};
export const SPEC = { partialCut: 1.95, plates: [0.575, 1.02], outline: [-2.45, 2.38, 1.0, 1.05, 1.69], lookAt: 0.79 };
export const BOX = { min: [-2.66, 0, 0.18], max: [2.54, 1.08, 1.84] };
export const LAMP_BOX = { min: [1.7, 0, 0.8], max: [2.54, 1.04, 1.08] };
export const MIRROR = { at: [0.6, 1.005, 1.268], half: [0.082, 0.105, 0.08], round: 0.062 };
export const CABIN = {
  seats: [[-0.06, 0.38, 0.32], [-0.96, 0.38, 0.31]], seatZ: 0.77,
  dash: [0.3, 0.8, 0.18, 0.66, 0.4, 0.99], floor: [2.7, 0.82, 0.02, -0.5, 0.41, 0.83], bulkhead: [0.06, 0.76, 0.34, -1.68, 0.38, 1.01],
};

/** Rounds the corners of an outline; `cut` is how much of each side they take. */
const round = (points, cut = 0.25, times = 2) => {
  let p = points;
  for (let n = 0; n < times; n++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; const k = n ? 0.25 : cut; return [k, 1 - k].map((t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); });
  return p;
};
const outline = (corners, cut) => { const p = round(corners, cut, 3); return (ay, z) => polygon2(ay, z, p); };
/** Corners given clockwise, moved inwards by d. */
const inset = (p, d) => p.map((b, i) => {
  const [u, v] = [[p[(i + p.length - 1) % p.length], b], [b, p[(i + 1) % p.length]]].map(([s, e]) => { const l = Math.hypot(e[0] - s[0], e[1] - s[1]); return [(e[1] - s[1]) / l, (s[0] - e[0]) / l]; });
  const k = d / (1 + u[0] * v[0] + u[1] * v[1]);
  return [b[0] + (u[0] + v[0]) * k, b[1] + (u[1] + v[1]) * k];
});
/** A ramp that starts softly at 0. */
const ramp = (v, k) => k * Math.log(1 + Math.exp(Math.min(40, v / k)));

const deck = curve([[2.46, 0.93], [2.36, 0.984], [2.3, 1.014], [2.07, 1.074], [1.6, 1.156], [1.2, 1.21], [0.9, 1.236], [0.4, 1.245], [-0.6, 1.27], [-1.6, 1.325], [-2.0, 1.335], [-2.2, 1.32], [-2.4, 1.272], [-2.5, 1.235]]);
const roofline = curve([[0.8, 1.562], [0.4, 1.668], [0.0, 1.725], [-0.45, 1.745], [-1.0, 1.741], [-1.6, 1.718], [-2.0, 1.69], [-2.2, 1.672], [-2.45, 1.64]]);
/** The line under the door handles, climbing over the rear wheel to the lamp. */
const crest = curve([[2.1, 0.86], [0.886, 0.93], [-0.235, 1.004], [-0.7, 1.036], [-1.15, 1.115], [-1.54, 1.165], [-2.06, 1.2]], 0.09);
/** How far the front bumper's crest dips between the grille and the corner. */
const lip = curve([[-0.1, 0.725], [0.2, 0.73], [0.42, 0.712], [0.66, 0.66], [0.76, 0.67], [0.9, 0.7], [1.1, 0.72]], 0.08);

const nose = (ay, z) => {
  const a = ay / 0.98;
  let x = 2.42 - 0.28 * a * a - 0.06 * a ** 8;
  // Above the crest the lamps lie back.
  x -= (0.17 + 0.33 * ss(0.36, 0.64, ay)) * ramp(z - lip(ay), 0.016);
  if (z < 0.4) x -= 1.1 * sq(0.4 - z);
  return x + ss(0.4, 0.52, ay) * ridge(z - lip(ay), 0.014, 0.1, 0.02);
};
const plate = (ay, z) => polygon2(ay, z, [[-1, 1.118], [0.42, 1.118], [0.455, 1.01], [0.36, 0.92], [-1, 0.92]]);
const stern = curve([[0.3, -2.44], [0.4, -2.47], [0.56, -2.474], [0.62, -2.462], [0.68, -2.447], [0.78, -2.443], [0.86, -2.446], [1.0, -2.438], [1.12, -2.428], [1.2, -2.426], [1.28, -2.403], [1.4, -2.34]]);
const tail = (ay, z) => {
  const a = ay / 0.98;
  return stern(z) - ridge(z - 0.86, 0.007, 0.04, 0.005) + (0.12 * a * a + 0.1 * a ** 4 + 0.35 * a ** 8) * (1 - 0.42 * ss(0.82, 0.6, z)) + 0.052 * ss(0.912, 0.975, z) * (1 - ss(-0.012, 0.02, plate(ay, z)));
};
const LAMP = round([[0.5, 0.925], [0.565, 0.843], [0.7, 0.853], [0.85, 0.866], [1.1, 0.872], [1.1, 1.012], [0.89, 1.018], [0.8, 0.992], [0.65, 0.952]], 0.12);
/** The lamp runs back round the corner to a point high up on the wing. */
const lampDepth = (ay, z) => 0.05 + ss(0.78, 0.93, ay) * (0.21 * Math.exp(-sq((z - 0.945) / 0.05)) - 0.02);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
/** Two upright frames side by side, widest near the top. */
const KIDNEY = [[0.012, 0.932], [0.05, 0.971], [0.375, 0.971], [0.46, 0.916], [0.456, 0.8], [0.34, 0.652], [0.065, 0.647], [0.012, 0.69]];
const kidney = outline(KIDNEY, 0.15);
const BLADE = [[0.545, 0.63], [0.666, 0.652], [0.664, 0.435], [0.585, 0.358], [0.418, 0.343], [0.485, 0.55]];
const blade = outline(BLADE, 0.08);
const lower = (ay, z) => polygon2(ay, z, [[-1, 0.508], [0.475, 0.508], [0.43, 0.374], [-1, 0.374]]);
const panel = (ay, z) => polygon2(ay, z, [[-1, 0.72], [0.42, 0.716], [0.67, 0.656], [0.6, 0.6], [0.535, 0.62], [0.43, 0.345], [0.415, 0.36], [0.475, 0.508], [-1, 0.508]]);
const slit = (ay, z) => polygon2(ay, z, [[0.858, 0.7], [0.912, 0.718], [0.928, 0.42], [0.915, 0.392], [0.765, 0.356], [0.85, 0.425]]);
/** Broad smoked lamps on the corner with a slim arm reaching in along the tailgate; inside, two red arrows. */
const TAIL_LAMP = round([[0.325, 1.122], [0.376, 1.174], [0.43, 1.2], [0.564, 1.232], [0.692, 1.245], [0.8, 1.25], [1.2, 1.25], [1.2, 1.06], [0.7, 1.058], [0.55, 1.065], [0.425, 1.085]], 0.14);
const lampRear = (x, ay, z) => Math.max(polygon2(ay, z, TAIL_LAMP), x + 1.965 + 11 * sq(z - 1.155));
const ARROWS = [
  [[0.355, 1.158], [0.367, 1.179], [0.7, 1.187], [0.742, 1.236], [1.2, 1.236], [1.2, 1.16], [0.7, 1.159]],
  [[0.337, 1.13], [0.7, 1.136], [1.2, 1.136], [1.2, 1.072], [0.745, 1.072], [0.716, 1.104], [0.37, 1.108]],
];
const arrows = (x, ay, z) => Math.max(Math.min(...ARROWS.map((p) => polygon2(ay, z, p))), x + 2.0 + 0.9 * Math.abs(z - 1.147), 0.012 - Math.abs(x + 2.12 + 0.7 * Math.abs(z - 1.147)));
const EXHAUST = [[0.56, 0.506], [0.8, 0.506], [0.832, 0.47], [0.82, 0.41], [0.63, 0.394], [0.6, 0.402]];
const exhaust = outline(EXHAUST, 0.16);
const reflector = (ay, z) => polygon2(ay, z, [[0.698, 0.826], [1.0, 0.826], [0.885, 0.78], [0.69, 0.783]]);
const band = outline([[-1, 0.564], [0.5, 0.55], [0.68, 0.57], [0.8, 0.597], [0.845, 0.56], [0.868, 0.4], [0.87, 0.2], [-1, 0.2]], 0.08);
const diffuser = (ay, z) => polygon2(ay, z, [[-1, 0.508], [0.475, 0.503], [0.592, 0.4], [-1, 0.4]]);
const LID = round([[-1, 1.5], [0.7, 1.5], [0.694, 1.25], [0.7, 0.9], [0.692, 0.8], [0.64, 0.674], [-1, 0.67]], 0.06);
const VENT = round([[1.06, 0.74], [0.965, 0.728], [0.892, 0.49], [0.915, 0.45]], 0.08);
const vent = (x, z) => polygon2(x, z, VENT);
const BLADES = [[-1.84, 1.606], [-2.02, 1.405], [-2.13, 1.337], [-2.4, 1.3], [-2.4, 1.62]];

const HANDLES = [[-0.06, 1.066], [-1.165, 1.136]];

/** The tailgate glass; its black blades run on round the corner of the cabin. */
const glassFace = screen([-2.41, 1.262], [-2.17, 1.64], 0.2, 0.72);
const glassPlane = (x, y, z) => Math.max(glassFace(x, y, z), z > 1.2 ? Math.min(-0.033, -0.033 - 0.8 * polygon2(x, z, BLADES)) : -1);
const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.442, inner: 0.54, power: 2.15, trim: 0, doorGap: 0.06 },
  side(x, z, r) {
    const line = crest(x), mid = ss(1.55, 1.1, x) * ss(-1.5, -1.0, x);
    let w = 0.996 - (0.5 - 0.13 * ss(0.0, 0.9, x) + 0.5 * ss(-0.6, -1.6, x)) * ramp(z - line, 0.016 + 0.03 * ss(-0.5, -1.5, x)) - 0.085 * ramp(line - z, 0.03) + ridge(z - line, 0.006, 0.05) * ss(1.3, 0.8, x);
    // A hollow along the doors, closed by a second line above the sill.
    w -= 0.012 * mid * ss(0.16, 0.0, Math.abs(z - 0.72)) - ridge(z - 0.535 + 0.03 * x, 0.006, 0.06) * mid;
    // Sill standing out below the doors.
    w += 0.034 * ss(0.5, 0.39, z) * (0.35 + 0.65 * mid) - (z < 0.37 ? 0.9 * sq(0.37 - z) : 0);
    if (x > 1.4) w -= 0.11 * sq(x - 1.4);
    if (x < -1.4) w -= (0.13 + 0.07 * ss(0.65, 0.85, z)) * sq(-1.4 - x);
    // Haunches, then the raised lip round each wheel.
    w += 0.014 * (1 - ss(0.5, 1.05, r)) * ss(0.35, 0.65, z);
    w += 0.012 * (1 - ss(0.485, 0.515, r)) * ss(0.24, 0.32, z);
    return w - (x > 0.86 && x < 1.08 ? 0.012 * (1 - ss(-0.022, 0.004, vent(x, z))) : 0);
  },
  top(x, ay) {
    const fold = ay - 0.33 - 0.2 * ss(2.4, 1.0, x), on = ss(0.95, 1.4, x);
    return deck(x) - (0.04 + 0.03 * ss(1.2, 2.1, x)) * (ay / 0.8) ** 2.4 - 0.018 * on * ss(-0.02, 0.06, fold) + 0.03 * on * ss(0.62, 0.88, ay);
  },
  shoulder: 0.07,
  nose, tail, noseRound: 0.045, tailRound: 0.055,
  floor: (x) => 0.265 + 0.02 * ss(1.6, 2.2, x) + 0.115 * ss(-1.75, -2.3, x),
  floorTrim: 0.028,
  cabinFrom: 1.0, midX: -0.5, cowl: 1.245, join: 0.04,
  cabinSide(x, z) {
    const t = z - 1.2;
    let w = 0.905 - 0.36 * t - 0.15 * t * Math.abs(t);
    // Tucked in below the glass, so the doors carry on up to it.
    w -= ramp(1.165 - 0.068 * x - z, 0.012);
    if (x < -0.9) w -= 0.09 * sq(-0.9 - x);
    if (x > 0.1) w -= 0.035 * sq(x - 0.1);
    return w;
  },
  roof: (x, ay) => roofline(x) - 0.04 * sq(ay / 0.62),
  roofRound: 0.06,
  windscreen: screen([1.17, 1.12], [0.32, 1.665], 0.17, 0.8),
  rearScreen: glassPlane,
  rearRound: 0.05,
  spoiler(x, y, z) {
    // Thick where it leaves the roof, thin at its lip; ahead of the glass it sinks into the cabin.
    const top = roofline(x) - 0.04 * sq(y / 0.62) - 0.016 * ss(0.01, 0.06, -glassFace(x, y, z)), thick = 0.018 + 0.02 * ss(-2.28, -2.02, x);
    return smax(smax(Math.abs(z - top + thick) - thick, Math.abs(x + 2.05) - 0.255 + 0.15 * sq(y / 0.6), 0.024), Math.abs(y) - 0.6, 0.03);
  },
  dlo: round([[0.86, 1.13], [0.69, 1.285], [0.6, 1.43], [0.36, 1.572], [0.16, 1.655], [-0.1, 1.684], [-0.5, 1.692], [-1.1, 1.688], [-1.4, 1.67], [-1.6, 1.622], [-1.81, 1.452], [-1.802, 1.425], [-1.655, 1.318], [-1.43, 1.284], [-0.85, 1.238], [-0.27, 1.198], [0.34, 1.158]], 0.13),
  trimWidth: 0.01, brightFrame: true,
  pillars: [[-0.29, 1.35, -0.21, 0.044], [-0.985, 1.35, -0.2, 0.011], [-1.31, 1.35, 0.33, 0.026]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.045), 1.225 - z, z - 1.648 + 0.03 * sq(ay / 0.58)),
  rearGlass: (x, ay, z, w) => Math.max(polygon2(ay, z, [[-1, 1.632], [0.5, 1.625], [0.56, 1.58], [0.655, 1.335], [0.645, 1.305], [0.6, 1.292], [-1, 1.284]]), ay - (w - 0.03)),
  rearFrame: (x, ay, z) => (z > 1.655 - 0.05 * sq(ay / 0.6) ? "roof" : z < 1.262 && ay < 0.7 ? "boot" : "trim"),
  quarterAbove: (x, z) => x < -1.3 + 0.33 * (z - 1.35) && z < roofline(x) - 0.075,
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.006 },
    { name: "mask", shape: (ay, z) => kidney(ay, z) + 0.017, depth: 0.055, round: 0.006 },
    { name: "mask", shape: (ay, z) => blade(ay, z) + 0.012, depth: 0.075, round: 0.008 },
    { name: "mesh-slats", shape: lower, depth: 0.05, round: 0.006 },
    { name: "mask", shape: slit, depth: 0.05, round: 0.006, reach: 0.1 },
    { name: "trim", shape: (ay, z) => exhaust(ay, z) + 0.01, depth: 0.1, round: 0.006, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -1.9) {
      const lamp = lampRear(x, ay, z);
      if (lamp < 0) return arrows(x, ay, z) < 0 ? "lamp-rear" : "gloss";
      if (reflector(ay, z) < 0 && x < -2.1) return "lamp-rear";
      if (exhaust(ay, z) < 0) return "trim";
      if (x < -2.2 && diffuser(ay, z) < 0) return "bright-diffuser";
      if (band(ay, z) < 0) return "gloss";
      if (x < -2.2 && Math.abs(z - 1.124) < 0.006 && ay < 0.34) return "gloss";
      if (x < -2.2 && z < 1.2) return polygon2(ay, z, LID) < 0 ? "boot" : "rear-bumper";
    }
    if (x > 2.0) {
      if (z < (ay < 0.6 ? 0.35 : 0.3)) return "trim";
      if (panel(ay, z) < 0 && Math.min(kidney(ay, z) + 0.008, blade(ay, z) + 0.004, lower(ay, z) - 0.0066) > 0) return "gloss";
    }
    if (x > 0.86 && x < 1.08 && ay > 0.7 && vent(x, z) < 0) return "gloss";
    // The rear door's back edge leans forward on its way down to the wheel.
    if (x < -1.1 && x > -1.4 && ay > 0.7 && z > 0.5 && r > 0.445 && x < -1.352) return "rear-quarters";
    return null;
  },
  handles: HANDLES,
  doors: [0.878, -0.25, -1.4],
  doorLean: 0,
  bonnetSide: (x) => 0.812 - 0.03 * sq((x - 1.6) / 0.6),
  bonnetFront: (ay) => nose(ay, 0.978 - 0.05 * ss(0.36, 0.5, ay) + 0.07 * ss(0.5, 0.8, ay)),
  bonnetBack: (ay) => 1.07 - 0.16 * sq(ay / 0.82),
  bumperFront: (x, ay) => (ay < 0.755 ? 0.975 : 0.3 + 0.6 * ss(1.86, 1.95, x)),
  bumperRear: (x) => (x < -1.68 ? Math.min(1.08, 0.86 + 0.62 * (-1.7 - x)) : 0),
  bootLid: (x, ay, z) => x < -2.05 && ay < 0.7 && z > 0.67 && z < 1.34,
  rocker: (x) => 0.405 - 0.03 * x,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, box, solid, crossBar, projectors, plates, rearX, roofZ, sideY, THREE }) {
  /** A ring round an outline on the nose (s = 1) or the tail (-1): a section of [distance inwards, height over the skin]. */
  const frame = (corners, cut, at, section, s = 1) => section.slice(1).map((next, k) => {
    const rows = [section[k], next].map(([d, h]) => round(inset(corners, d), cut, 3).map(([y, z]) => [at(y, z) + s * h, y, z])), n = rows[0].length;
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(rows.flat(2), 3));
    g.setIndex(rows[0].flatMap((_, i) => { const j = (i + 1) % n; return s < 0 ? [i, j, n + i, j, n + j, n + i] : [i, n + i, j, j, n + i, n + j]; }));
    g.computeVertexNormals();
    return g;
  });
  add("grille-frame", "silver", frame(KIDNEY, 0.15, nose, [[-0.002, -0.03], [-0.002, 0.006], [0.004, 0.015], [0.021, 0.017], [0.029, 0.01], [0.034, -0.04]]));
  // Upright bars, kinked near both ends.
  add("grille", "silver", [0.062, 0.116, 0.17, 0.224, 0.278, 0.332, 0.386, 0.428].flatMap((y, i) => {
    const low = 0.668 + 0.1 * ss(5, 7.6, i) + 0.4 * Math.max(0, y - 0.36), high = 0.956 - 0.02 * ss(5, 7, i), at = (z, d) => [nose(y, z) - d, y, z];
    return [-0.0045, 0.0045].map((o) => tube([at(low, 0.045), at(low + 0.055, 0.016), at((low + high) / 2, 0.014), at(high - 0.06, 0.016), at(high, 0.045)].map(([a, b, c]) => [a, b + o, c]), 0.0062, 14, 6));
  }));
  add("intake-frame", "gloss", frame(BLADE, 0.08, nose, [[0, -0.02], [0, 0.01], [0.004, 0.016], [0.013, 0.016], [0.02, -0.06]]));
  add("intake", "gloss", [solid((x, y, z) => smax(polygon2(y, z, [[-0.13, 0.502], [0.1, 0.502], [0.14, 0.455], [0.1, 0.376], [-0.13, 0.376]]), Math.abs(x - 2.4) - 0.022, 0.01), [2.35, -0.004, 0.36], [2.44, 0.16, 0.52], 6)]);
  add("intake-corner", "silver", [0.46, 0.52, 0.58, 0.64].map((z) => crossBar({ z, half: 0.004, from: 0.86, to: 0.912, depth: 0.012, thick: 0.03, steps: 4 })));
  // Two angular strokes of light over the lamp units.
  add("lamp-bar", "led", [0.6, 0.755].flatMap((y, i) => [
    crossBar({ z: 0.864 + 0.02 * i, half: 0.0045, from: y, to: y + 0.055, depth: 0.014, thick: 0.01, steps: 6 }),
    crossBar({ z: (v) => 0.864 + 0.02 * i + 1.5 * (v - y - 0.053), half: 0.0065, from: y + 0.053, to: y + 0.098, depth: 0.014, thick: 0.01, steps: 6 }),
  ]));
  projectors([[0.625, 0.905], [0.785, 0.935]], { size: [0.045, 0.085, 0.05], lens: 0.0165, depth: 0.045 });
  add("lamp-blade", "satin", [crossBar({ z: (y) => 0.93 + 0.2 * (y - 0.6), half: 0.004, from: 0.56, to: 0.86, depth: 0.02, thick: 0.03, steps: 12 })]);
  add("tail-light", "led-red", [
    crossBar({ z: 1.164, half: 0.0035, from: 0.372, to: 0.71, depth: -0.002, thick: 0.01, rear: true, steps: 10 }),
    crossBar({ z: 1.13, half: 0.0035, from: 0.352, to: 0.71, depth: -0.002, thick: 0.01, rear: true, steps: 10 }),
    crossBar({ z: (y) => 1.168 + 0.55 * (y - 0.72), half: 0.006, from: 0.72, to: 0.83, depth: -0.002, thick: 0.01, rear: true, steps: 10 }),
    crossBar({ z: (y) => 1.126 - 0.4 * (y - 0.72), half: 0.006, from: 0.72, to: 0.83, depth: -0.002, thick: 0.01, rear: true, steps: 10 }),
  ]);
  add("exhaust", "silver", frame(EXHAUST, 0.16, tail, [[0, -0.03], [0, 0.012], [0.004, 0.018], [0.013, 0.018], [0.019, 0.012], [0.024, -0.07]], -1));
  add("vent-fins", "silver", [0.53, 0.58, 0.63, 0.68].map((z) => box(0.038 + 0.2 * (z - 0.53), 0.012, 0.007, 0.937 + 0.4 * (z - 0.53), sideY(0.95, z) + 0.002, z)));
  // Broad pull handles over the hollows.
  for (const [i, [x, z]] of HANDLES.entries()) {
    const lean = (sideY(x + 0.12, z) - sideY(x - 0.12, z)) / 0.24;
    add(["front-doors", "rear-doors"][i], "paint", [solid((a, b, c) => smax(Math.hypot(a / 5, (b - 0.004 - lean * a + 0.5 * a * a) / 0.62, c - 0.005 + 0.02 * a) - 0.0245, Math.abs(a) - 0.112, 0.008), [-0.12, -0.03, -0.03], [0.12, 0.03, 0.03], 5, 0.0002).translate(x, (sideY(x + 0.12, z) + sideY(x - 0.12, z)) / 2 + 0.014, z)]);
  }
  plates();
  const y = 0.575, rail = [];
  for (let x = -1.75; x <= 0.0; x += 0.17) rail.push([x, y - 0.02 * sq(x + 0.8), roofZ(x, y) + 0.026]);
  add("rails", "silver", [tube([[-1.98, y - 0.03, roofZ(-1.98, y) - 0.006], ...rail, [0.12, y - 0.018, roofZ(0.12, y) + 0.014], [0.22, y - 0.026, roofZ(0.22, y) - 0.008]], 0.0135, 50)]);
  add("roof", "paint", [solid((x, y, z) => smax(rbox3(x + 1.72 - 0.5 * (z - 1.7), y, z - 1.7, 0.095 - 0.9 * Math.max(0, z - 1.69), 0.022 - 0.2 * Math.max(0, z - 1.69), 0.055, 0.012), z - 1.748 - 0.25 * (x + 1.72), 0.01), [-1.86, -0.05, 1.64], [-1.6, 0.05, 1.77], 6)], { single: true });
  add("mirror-arm", "trim", [tube([[0.67, 0.86, 1.19], [0.655, 0.92, 1.195], [0.62, 0.98, 1.212]], 0.021, 10, 8)]);
  add("wiper", "trim", [tube([[1.015, 0.05, 1.236], [0.96, 0.32, 1.252], [0.86, 0.64, 1.272]], 0.006, 16, 6)]);
  add("wiper-rear", "trim", [tube([[-0.02, 1.31], [0.1, 1.328], [0.25, 1.332], [0.4, 1.326]].map(([a, z]) => [rearX(a, z) - 0.012, a, z]), 0.0085, 14, 6)], { single: true });
}
