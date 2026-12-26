/** Drawn by ABK after the Porsche 911 (992): its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT as ALL, screen, sq, ss } from "./car.mjs";
export const PAINT = ALL.filter((p) => p !== "rear-doors");

export const AXLES = [1.25, -1.2];
export const WHEEL = {
  radius: 0.35, width: 0.29, track: [0.768, 0.778], z: 0.35, rim: 0.27,
  spokes: { count: 5, spread: [0.022, 0.084], width: [0.014, 0.011], dish: 0.035, bow: -0.004, tone: "silver" },
};
export const SPEC = { partialCut: 1.66, plates: [0.41, 0.372], outline: [-2.22, 2.2, 0.93, 0.66, 1.0], lookAt: 0.6 };
export const BOX = { min: [-2.44, 0, 0.1], max: [2.36, 1.02, 1.4] };
export const LAMP_BOX = { min: [1.36, 0, 0.5], max: [2.1, 0.94, 0.9] };
export const MIRROR = { at: [0.34, 0.92, 0.935], half: [0.092, 0.108, 0.07], round: 0.062 };
export const CABIN = {
  seats: [[-0.1, 0.34, 0.28]], seatZ: 0.44,
  dash: [0.3, 0.68, 0.14, 0.5, 0.34, 0.77], floor: [1.7, 0.7, 0.02, -0.15, 0.35, 0.75], bulkhead: [0.06, 0.66, 0.38, -0.85, 0.33, 0.72],
};

/** Long lines: the middle of the car, the crest of the wings above it, the fast back and the engine lid it runs into. */
const deck = curve([[2.3, 0.465], [2.19, 0.522], [2.0, 0.59], [1.8, 0.65], [1.5, 0.737], [1.2, 0.813], [0.85, 0.873], [0.6, 0.905], [-0.5, 0.915], [-1.1, 0.934], [-1.4, 0.932], [-1.7, 0.905], [-1.95, 0.867], [-2.14, 0.84], [-2.35, 0.815]], 0.06);
const crest = curve([[2.3, 0.35], [2.03, 0.5], [1.88, 0.584], [1.7, 0.695], [1.525, 0.79], [1.35, 0.836], [1.145, 0.853], [0.94, 0.861], [0.5, 0.87], [-2.3, 0.88]], 0.06);
const roofline = curve([[0.6, 1.14], [0.3, 1.226], [0.144, 1.258], [-0.018, 1.284], [-0.18, 1.295], [-0.34, 1.293], [-0.61, 1.264], [-0.88, 1.212], [-1.15, 1.146], [-1.4, 1.075], [-1.69, 0.98], [-1.96, 0.868], [-2.2, 0.73]], 0.08);
const lid = curve([[-1.1, 1.12], [-1.4, 1.052], [-1.69, 0.968], [-1.96, 0.897], [-2.18, 0.846], [-2.4, 0.8]], 0.08);
const flank = curve([[2.3, 0.86], [1.9, 0.883], [1.6, 0.899], [1.25, 0.905], [0.9, 0.887], [0.5, 0.87], [0, 0.864], [-0.4, 0.872], [-0.8, 0.902], [-1.2, 0.926], [-1.6, 0.922], [-1.95, 0.9], [-2.3, 0.86]], 0.1);

const nose = (ay, z) => {
  const a = sq(ay / 0.9);
  return 2.266 - 0.29 * a - 0.28 * a * a - smax(0, 1.1 * (z - 0.52), 0.15) * (1 - 0.65 * ss(0.68, 0.9, ay)) - 0.5 * sq(Math.max(0, 0.34 - z));
};
const tail = (ay, z) => {
  const a = sq(ay / 0.92), up = Math.max(0, z - 0.55);
  return -2.268 + 0.24 * a + 0.28 * a * a + 0.9 * up * up + 1.4 * up ** 3 + 0.8 * sq(Math.max(0, 0.42 - z));
};
const roof = (x, ay) => roofline(x) - 0.04 * sq(ay / 0.6) - 0.03 * sq(sq(ay / 0.62));
/** Round lamps that lie back along the slope of the wings. */
export const lampShape = (y, z) => Math.hypot(Math.abs(y) - 0.672 - 0.1 * (z - 0.69), (z - 0.69) * 1.02) - 0.11;
const MARKER = [[1.77, 0.555], [1.74, 0.58], [1.5, 0.614], [1.5, 0.57]];
/** One dark band: deep vents at the corners, slim behind the plate. */
const BAND = [[-1, 0.43], [0.33, 0.43], [0.44, 0.45], [0.62, 0.468], [0.762, 0.468], [0.785, 0.45], [0.782, 0.3], [0.755, 0.268], [0.42, 0.228], [0.36, 0.228], [-1, 0.228]];
const band = (ay, z) => polygon2(ay, z, BAND);
const STRIP = [[-1, 0.77], [0.6, 0.77], [0.8, 0.764], [0.86, 0.754], [0.872, 0.743], [0.855, 0.728], [0.78, 0.704], [0.7, 0.694], [0.56, 0.692], [0.515, 0.725], [-1, 0.725]];
const strip = (ay, z) => polygon2(ay, z, STRIP);
const DIFFUSER = [[-1, 0.438], [0.42, 0.438], [0.6, 0.455], [0.8, 0.5], [0.82, 0.48], [0.81, 0.34], [0.77, 0.3], [0.6, 0.272], [0.36, 0.258], [0.27, 0.274], [-1, 0.274]];
const diffuser = (ay, z) => polygon2(ay, z, DIFFUSER);
const lidSlats = (x, ay) => rbox2(ay, x, 0, -1.3, 0.51, 0.435, x > -1.3 ? 0.12 : 0.05);
const doorRear = curve([[0.2, 0.2], [0.257, -0.1], [0.275, -0.25], [0.31, -0.345], [0.36, -0.415], [0.43, -0.475], [0.576, -0.553], [0.736, -0.572], [0.89, -0.515], [1, -0.45]], 0.02);
const glassTop = curve([[0.56, 0.87], [0.44, 0.932], [0.313, 1.0], [0.187, 1.066], [0.06, 1.121], [-0.07, 1.156], [-0.32, 1.172], [-0.56, 1.148], [-0.82, 1.088], [-1.05, 1.018], [-1.15, 0.975]], 0.05);
const glassLow = curve([[0.56, 0.868], [-0.07, 0.884], [-0.52, 0.898], [-0.82, 0.914], [-1.05, 0.938], [-1.15, 0.965]], 0.05);
const along = Array.from({ length: 22 }, (_, i) => 0.55 - 1.7 * (i / 21));

const car = makeCar({
  AXLES, WHEEL,
  arch: { r: 0.386, inner: 0.47, power: 2.0, trim: 0.008 },
  side(x, z, r) {
    const up = Math.max(0, z - 0.6), down = Math.max(0, 0.62 - z), mid = ss(1.0, 0.45, x) * ss(-0.95, -0.35, x);
    let w = flank(x) - 1.0 * up * up - 1.6 * up ** 3 - 0.24 * down * down;
    // The door tucks in above a sill that turns out again.
    w += mid * (0.03 * (1 - ss(0.17, 0.36, z)) - 0.012 * Math.exp(-sq((z - 0.42) / 0.14)));
    return w + 0.018 * (1 - ss(0.38, 0.66, r)) * ss(0.24, 0.5, z);
  },
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.85) + (crest(x) - deck(x) + 0.018) * ss(0.2, 0.7, ay) * ss(0.1, 1.2, x) + (lid(x) - deck(x) + 0.03 * sq(ay / 0.85)) * (1 - ss(0.4, 0.8, ay)) * ss(-1.2, -1.6, x),
  shoulder: (x) => 0.13 - 0.03 * ss(1.3, 1.9, x),
  nose, tail, noseRound: 0.07, tailRound: 0.028,
  floor: (x) => 0.135 + 0.02 * ss(1.8, 2.2, x) + 0.065 * ss(-1.65, -2.2, x),
  cabinFrom: 0.74, midX: -0.25, cowl: 0.905,
  cabinSide(x, z) {
    const t = Math.max(0, z - 0.87);
    return 0.762 - 0.37 * t - 0.5 * t * t - 0.08 * sq(Math.max(0, x - 0.1)) - 0.06 * sq(Math.max(0, -0.4 - x));
  },
  roof,
  roofRound: 0.13,
  windscreen: screen([0.86, 0.872], [0.12, 1.262], 0.2, 0.7),
  rearScreen: (x, y, z) => (z - roof(x, Math.abs(y))) / 2,
  rearRound: 0.004,
  join: 0.07,
  dlo: [...along.map((x) => [x, glassTop(x)]), ...along.toReversed().map((x) => [x, glassLow(x)])],
  trimWidth: 0.012,
  pillars: [[-0.545, 1.04, 0.05, 0.02]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.04), 0.888 - z, z - 1.232 + 0.07 * sq(ay / 0.56)),
  // The window runs down into the slats of the engine lid as one dark shape.
  rearGlass: (x, ay) => rbox2(ay, x, 0, -1.19, 0.5, 0.315, 0.11),
  rearFrame: (x, ay) => (lidSlats(x, ay) < 0 ? "trim" : null),
  quarterAbove: (x) => x < -0.88,
  openings: [
    { name: "mask", shape: lampShape, depth: 0.265, round: 0.008, lip: 0.007 },
    { name: "mask", shape: band, depth: 0.05, round: 0.012, reach: 0.12 },
    { name: "mask", shape: strip, depth: (ay) => 0.028 + 0.1 * ss(0.7, 0.9, ay), round: 0.006, lip: 0.01, rear: true },
    { name: "mask", shape: diffuser, depth: 0.025, round: 0.01, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x > 1.5 && z < 0.185) return "trim";
    if (z > 0.85 && x < -1.2 && lidSlats(x, ay) < 0) return "trim";
    if (x < -1.5 && z < 0.145 + 0.067 * ss(-1.55, -2.1, x)) return "trim";
    if (Math.abs(x) < 0.92 && z < 0.175) return "trim";
    // Slim marker between lamp and wheel arch.
    if (ay > 0.7 && polygon2(x, z, MARKER) < 0) return "trim";
    if (x > 0.4 && x < 0.68 && z > 0.6 && ay > 0.6 && x > 0.655 - 3.2 * sq(Math.max(0, z - 0.68))) return "front-fenders";
    if (x < 0.6 && x > -1.3 && z > 0.255 && r > 0.4 && x < doorRear(z)) return "rear-quarters";
    return null;
  },
  handles: [[-0.395, 0.69]],
  doors: [0.655, -1, undefined],
  doorLean: 0,
  bonnetSide: curve([[2.06, 0.372], [1.8, 0.432], [1.5, 0.503], [1.2, 0.57], [0.95, 0.62], [0.7, 0.66]]),
  bonnetFront: (ay) => 2.09 - 0.23 * sq(ay),
  bonnetBack: (ay) => 0.975 - 0.36 * sq(ay / 0.66),
  bumperFront: (x, ay) => (ay < 0.37 ? 1 : 0.549 + 0.11 * sq(2.1 - x)),
  bumperRear: (x) => (x < -1.4 ? 0.735 + 0.017 * ss(-1.6, -1.8, x) : 0),
  bootLid: (x, ay, z) => x < -1.7 && ay < 0.51 + 0.75 * (-1.72 - x) && z > 0.78,
  rocker: () => 0.255,
});
export const { body, skin, label } = car;

export function fittings({ add, tube, solid, crossBar, projectors, plates, frontX, rearX, roofZ, sideY, THREE }) {
  const [cy, cz] = [0.672, 0.69];
  const onLamp = (dy, dz, depth) => [frontX(cy + dy, cz + dz) - depth, cy + dy, cz + dz];
  const ring = (r, depth) => Array.from({ length: 41 }, (_, i) => onLamp(r * Math.cos((i * Math.PI) / 20), r * Math.sin((i * Math.PI) / 20), depth));
  add("lamp-trim", "silver", [tube(ring(0.086, 0.02), 0.0022, 60, 6)]);
  // Four points of light around one lens in each lamp.
  add("lamp-bar", "led", [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => tube([0.027, 0.043, 0.059].map((u) => onLamp(a * u, b * 0.038, 0.034)), 0.0068, 8, 8)));
  projectors([[0.672, 0.69]], { size: [0.05, 0.066, 0.05], lens: 0.024, depth: 0.075 });
  add("vent-slats", "gloss", [0.27, 0.303, 0.336, 0.369].map((z) => crossBar({ z: (y) => z + 0.02 * (y - 0.6), half: 0.0035, from: 0.43, to: 0.768, depth: 0.026, thick: 0.03, steps: 12 })));
  add("vent-post", "trim", [crossBar({ z: 0.33, half: 0.1, from: 0.37, to: 0.41, depth: 0.018, thick: 0.03, steps: 4 })]);
  add("bumper-bar", "led", [crossBar({ z: (y) => 0.424 + 0.05 * (y - 0.6), half: 0.0045, from: 0.47, to: 0.74, depth: 0.012, thick: 0.012, steps: 12 })]);
  add("tail-bar", "led-red", [
    crossBar({ z: 0.75, half: 0.005, to: 0.8, depth: 0.014, thick: 0.012, rear: true, steps: 30 }),
    crossBar({ z: (y) => 0.71 + 0.045 * sq(Math.max(0, y - 0.6) / 0.2), half: 0.004, from: 0.55, to: 0.8, depth: 0.016, thick: 0.01, rear: true, steps: 14 }),
  ]);
  // The handle lies almost flush in its hollow.
  const lean = (sideY(-0.295, 0.69) - sideY(-0.495, 0.69)) / 0.2;
  add("front-doors", "paint", [solid((a, b, c) => smax(Math.hypot(Math.max(0, Math.abs(a) - 0.08), c) - 0.017, Math.abs(b) - 0.007, 0.007), [-0.11, -0.015, -0.03], [0.11, 0.015, 0.03], 4).rotateZ(Math.atan(lean)).translate(-0.395, (sideY(-0.395, 0.64) + sideY(-0.395, 0.74)) / 2 + 0.002, 0.69)], { ao: 0.9 });
  plates();
  // Fins of the engine lid below the window, with the third brake light between them.
  const fin = (y) => tube([-1.5, -1.56, -1.63, -1.7].map((x) => [x, y, roofZ(x, y) + 0.001]), 0.005, 6, 6);
  add("slats", "satin", Array.from({ length: 12 }, (_, i) => fin(0.064 + i * 0.0365)));
  add("brake-light", "lamp-rear", [0.016, 0.034].map((y) => tube([-1.47, -1.55, -1.64].map((x) => [x, y, roofZ(x, y) + 0.002]), 0.0085, 6, 6)));
  add("mirror-arm", "trim", [tube([[0.44, 0.74, 0.872], [0.42, 0.81, 0.878], [0.36, 0.89, 0.9]], 0.02, 10, 8)]);
  add("wiper", "trim", [tube([[0.83, 0.05, 0.905], [0.78, 0.3, 0.914], [0.67, 0.56, 0.94]], 0.006, 16, 6)]);
  add("reflector", "lamp-rear", [crossBar({ z: (y) => 0.445 + 0.16 * (y - 0.65), half: 0.0125, from: 0.56, to: 0.76, depth: 0.01, thick: 0.015, rear: true, steps: 10 })]);
  add("tail-vents", "trim", [0.34, 0.375].map((z) => crossBar({ z, half: 0.006, from: 0.62, to: 0.79, depth: 0.012, thick: 0.02, rear: true, steps: 8 })));
  // One broad oval pipe a side.
  const y = 0.42, z = 0.335, x = rearX(y, z) + 0.052;
  add("exhaust", "chrome", [solid((a, b, c) => smax(Math.abs(Math.hypot(b * 0.76, c) - 0.046) - 0.004, Math.abs(a) - 0.05, 0.004), [-0.06, -0.08, -0.06], [0.06, 0.08, 0.06], 4).translate(x, y, z)]);
  add("exhaust-inside", "mask", [new THREE.CircleGeometry(0.045, 28).scale(1.33, 1, 1).rotateY(-Math.PI / 2).translate(x - 0.032, y, z)], { ao: 0.2 });
  // The fuel flap sits on the right wing only.
  const flap = Array.from({ length: 33 }, (_, i) => { const a = (i * Math.PI) / 16, fx = 0.97 + 0.066 * Math.cos(a), fz = 0.765 + 0.06 * Math.sin(a); return [fx, -sideY(fx, fz) - 0.0002, fz]; });
  add("fuel-flap", "trim", [tube(flap, 0.0013, 48, 5)], { single: true });
}
