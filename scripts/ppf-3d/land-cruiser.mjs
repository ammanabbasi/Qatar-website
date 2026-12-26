/** Drawn by ABK after the Toyota Land Cruiser 300: its proportions and layout, without badges. */
import { rbox2, polygon2, smax } from "./mesher.mjs";
import { curve, makeCar, PAINT, ridge, screen, sq, ss } from "./car.mjs";
export { PAINT };

export const AXLES = [1.43, -1.42];
export const WHEEL = {
  radius: 0.4, width: 0.27, track: [0.848, 0.848], z: 0.4, rim: 0.266,
  spokes: { count: 6, spread: [0.024, 0.066], width: [0.013, 0.027], dish: 0.034, tone: "two" },
};
export const SPEC = { partialCut: 1.93, plates: [0.475, 0.955], outline: [-2.57, 2.4, 0.99, 1.15, 1.9], lookAt: 0.86 };
export const BOX = { min: [-2.68, 0, 0.24], max: [2.5, 1.06, 1.98] };
export const LAMP_BOX = { min: [1.9, 0, 0.9], max: [2.5, 1.02, 1.17] };
export const MIRROR = { at: [0.55, 1.072, 1.335], half: [0.08, 0.12, 0.086], round: 0.055 };
export const CABIN = {
  seats: [[-0.05, 0.4, 0.34], [-0.95, 0.4, 0.34]], seatZ: 0.97,
  dash: [0.3, 0.82, 0.2, 0.68, 0.41, 1.14], floor: [3.1, 0.84, 0.02, -0.75, 0.42, 0.9], bulkhead: [0.06, 0.8, 0.5, -1.85, 0.4, 1.1],
};

const deck = curve([[2.42, 1.142], [2.25, 1.19], [1.9, 1.242], [1.4, 1.285], [1.0, 1.312], [0.6, 1.306], [0, 1.296], [-0.6, 1.312], [-1.3, 1.344], [-1.9, 1.38], [-2.5, 1.4]]);
const roofline = curve([[0.6, 1.66], [0.3, 1.785], [0, 1.853], [-0.5, 1.893], [-1.1, 1.896], [-1.7, 1.88], [-2.3, 1.842]]);

const outline = (...points) => (a, z) => polygon2(a, z, points);
const skid = outline([-1, 0.42], [0.42, 0.42], [0.52, 0.365], [0.52, 0.2], [-1, 0.2]);
/** The bumper stands proud under the grille and tucks in at its foot. */
const nose = (ay, z) => {
  const a = ay / 0.95;
  return 2.372 - 0.05 * a * a - 0.16 * a ** 4 + 0.034 * (1 - ss(0.555, 0.695, z)) - 0.07 * (z - 0.7) - 2.4 * Math.max(0, 0.52 - z) ** 2.5
    + 0.014 * (1 - ss(-0.02, 0.02, skid(ay, z)));
};
const tail = (ay, z) => {
  const a = ay / 0.95;
  return -2.575 + 0.03 * a * a + 0.12 * a ** 4 + 0.14 * Math.max(0, z - 0.95) ** 1.5 + 0.12 * (z - 1.34 + Math.hypot(z - 1.34, 0.06)) + 2.2 * Math.max(0, 0.6 - z) ** 2.2
    + 0.07 * ss(0.68, 0.92 + 0.2 * ss(0.77, 0.86, ay), z);
};
/** The plate sits under a ledge, in a hollow that dies away at its sides and foot. */
const plate = outline([-1, 1.07], [0.46, 1.07], [0.4, 0.8], [-1, 0.8]);
const plateDepth = (ay, z) => 0.052 * ss(0.81, 0.91, z) * ss(0.41, 0.33, ay + 0.3 * (1.07 - z)) - 0.02;
/** The step on top of the rear bumper, running in under the tailgate. */
const step = (ay, z) => rbox2(ay, z, 0, 0.757, 0.812, 0.045, 0.012);

/** Lamps level with the top of the grille; they run back round the corner to a slanted end. */
const LAMP = [[0.632, 0.955], [1.2, 0.955], [1.2, 1.112], [0.632, 1.112]];
const lampEnd = (z) => 1.99 + 0.6 * (1.1 - z);
const lampDepth = (ay, z) => 0.055 + ss(0.8, 0.9, ay) * (nose(ay, z) - lampEnd(z) - 0.055);
export const lampShape = (y, z, x = 9) => Math.max(polygon2(Math.abs(y), z, LAMP), nose(Math.abs(y), z) - lampDepth(Math.abs(y), z) - x);
const grille = outline([-1, 1.15], [0.48, 1.15], [0.625, 1.1], [0.642, 1.09], [0.642, 0.95], [0.602, 0.945], [0.572, 0.8], [0.45, 0.742], [-1, 0.742]);
/** Dark claws under the lamps, joined by a band below the body-coloured frame of the grille. */
const claw = outline([0.69, 0.96], [0.85, 0.96], [0.795, 0.695], [0.665, 0.642], [-1, 0.66], [-1, 0.7], [0.5, 0.703], [0.61, 0.735], [0.65, 0.78]);
const slot = outline([-1, 0.598], [0.483, 0.598], [0.525, 0.554], [-1, 0.554]);
const fog = outline([0.735, 0.578], [1.1, 0.578], [1.1, 0.456], [0.812, 0.456]);
const pod = outline([0.645, 0.664], [0.885, 0.667], [0.882, 0.545], [0.752, 0.54]);
const tailLamp = outline([0.43, 1.303], [1.2, 1.303], [1.2, 1.112], [0.535, 1.112]);
const tailLampSide = outline([-2.7, 1.303], [-2.4, 1.303], [-2.245, 1.225], [-2.275, 1.112], [-2.7, 1.112]);

/** Rounds each corner [x, z, size] of an outline. */
const rounded = (points) => points.flatMap(([x, z, r = 0.06], i) => {
  const [p, q] = [points.at(i - 1), points[(i + 1) % points.length]].map(([u, w]) => [((u - x) * r) / Math.hypot(u - x, w - z), ((w - z) * r) / Math.hypot(u - x, w - z)]);
  return [0, 0.25, 0.5, 0.75, 1].map((t) => [x + p[0] * (1 - t) ** 2 + q[0] * t * t, z + p[1] * (1 - t) ** 2 + q[1] * t * t]);
});
const GLASS = rounded([[0.77, 1.274, 0.01], [0.4, 1.58, 0.1], [0.2, 1.7, 0.1], [0, 1.762, 0.1], [-0.3, 1.792, 0.12], [-1.2, 1.808, 0.1], [-1.915, 1.8, 0.075], [-1.985, 1.565, 0.07], [-1.52, 1.392, 0.14], [-1.25, 1.348, 0.1], [-0.3, 1.29, 0.1], [0.35, 1.27, 0.1]]);

const arch = { r: 0.494, inner: 0.52, power: 2.7, trim: 0.012, doorGap: 0.014 };
const FLARE = arch.r + 0.074;
/** Where the front bumper meets the wing: from the tip of the lamp down to the arch. */
const wingEnd = (x) => 1.09 + 0.8 * Math.min(0, x - 2.0);
const cabinSide = (x, z) => {
  const t = Math.max(0, z - 1.27);
  return 0.898 - 0.19 * t - 0.16 * sq(t) - 1.6 * sq(Math.max(0, 1.25 - z)) - 0.032 * Math.abs((x + 0.5) / 1.9) ** 4;
};
/** The rear glass carries the face of the tailgate on up to the roof. */
const rearScreen = (x, y, z) => 0.93 * (tail(Math.abs(y), z) - x) + 0.002 + 6 * sq(Math.max(0, 1.345 - z));
/** Side edge of the tailgate: straight through the lamp, then along the rear glass. */
const roofEdge = (x) => roofline(x) - 0.078;
const lid = (x, z) => (z < 1.31 ? 0.815 : Math.min(0.815, cabinSide(x, z) - 0.04));
const car = makeCar({
  AXLES, WHEEL, arch,
  // Upright flanks, a pressed line over the sill, squared-off arches standing proud.
  side(x, z, r) {
    let w = 0.946 - 0.0466 * Math.max(0, (z - 0.9) / 0.4) ** 3 - 0.022 * Math.abs((x + 0.1) / 2.3) ** 4;
    const mid = ss(1.02, 0.7, x) * ss(-1.02, -0.68, x);
    w += ridge(z - 0.595 - 0.02 * x, 0.014, 0.04) * mid - 0.012 * mid * ss(1.1, 0.7, z);
    w -= 0.9 * Math.max(0, 0.54 - z) ** 2;
    return w + 0.028 * (1 - ss(FLARE - 0.03, FLARE + 0.034, r)) * ss(0.28, 0.42, z) + 0.012 * (1 - ss(0.5, 1.0, r)) * ss(0.4, 0.7, z);
  },
  // Two raised sides run down the bonnet with a hollow between them that narrows to the front.
  top: (x, ay) => deck(x) - 0.03 * sq(ay / 0.9) - 0.011 * ss(2.4, 1.35, x) * (1 - ss(-0.12, 0.12, ay - 0.12 - 0.24 * (2.2 - x)))
    + 0.1 * ss(-2.28, -2.4, x) * (1 - ss(0.72, 0.86, ay)),
  shoulder: (x) => 0.07 + 0.02 * ss(1.4, 2.2, x) - 0.025 * ss(-1.7, -2.3, x),
  nose, tail, noseRound: 0.085, tailRound: 0.055,
  floor: (x) => 0.355 + 0.03 * ss(2.1, 2.4, x) + 0.155 * ss(-1.95, -2.7, x), floorTrim: 0.01,
  cabinFrom: 1.04, midX: -0.5, cowl: 1.34, cabinSide,
  roof: (x, ay) => roofline(x) - 0.03 * sq(ay / 0.72), roofRound: 0.075,
  windscreen: screen([1.0875, 1.24], [0.29, 1.796], 0.13, 0.84),
  rearScreen, rearRound: 0.05, join: 0.042,
  spoiler(x, y, z) {
    const top = roofline(x) - 0.003 - 0.03 * sq(y / 0.72) - 0.036 * ss(-2.29, -2.2, x), thick = 0.03 - 0.012 * ss(-2.22, -2.44, x);
    return smax(smax(Math.abs(z - top + thick) - thick, Math.abs(x + 2.3) - 0.138 + 0.035 * sq(y / 0.65), 0.016), Math.abs(y) - 0.705, 0.03);
  },
  dlo: GLASS, trimWidth: 0.02, brightFrame: true,
  pillars: [[-0.27, 1.55, 0.04, 0.05], [-0.95, 1.55, 0.03, 0.011], [-1.235, 1.55, 0.06, 0.036]],
  frontGlass: (x, ay, z, w) => Math.max(ay - (w - 0.055), 1.33 - z, z - 1.768 + 0.04 * sq(ay / 0.66)),
  rearGlass: (x, ay, z) => Math.max(rbox2(ay, z, 0, 1.575, 0.9, 0.21, 0.03), ay - lid(x, z), rearScreen(x, ay, z) - 0.024),
  rearFrame: (x, ay, z) => (z > roofEdge(x) && x > -2.2 ? "roof" : z > roofEdge(x) || ay < lid(x, z) ? "boot" : "rear-quarters"),
  quarterAbove: (x, z) => x < -1.28 && z < roofEdge(x),
  openings: [
    { name: "mask", shape: lampShape, depth: lampDepth, round: 0.007 }, { name: "mask", shape: grille, depth: 0.055, round: 0.007 },
    { name: "mask", shape: claw, depth: 0.045, round: 0.007, reach: 0.1 }, { name: "mask", shape: slot, depth: 0.05, round: 0.007 },
    { name: "mask", shape: fog, depth: 0.06, round: 0.007, reach: 0.08 }, { name: "mask", shape: pod, depth: 0.03, round: 0.007, rear: true },
    { name: "mask", shape: step, depth: 0.085, round: 0.007, rear: true }, { name: "boot", shape: plate, depth: plateDepth, round: 0.012, rear: true },
  ],
  detail(x, ay, z, r) {
    if (x < -2.1 && tailLamp(ay, z) < 0 && tailLampSide(x, z) < 0) return z < 1.15 ? "gloss" : "lamp-rear";
    if (x < -1.55 && x > -2.3 && r > FLARE && z < 1.086 - 0.22 * Math.max(0, x + 2.27)) return "rear-bumper";
    if (x > 1.7 && x < 2.02 && r > FLARE && z < wingEnd(x)) return "front-bumper";
    return null;
  },
  handles: [[-0.05, 1.135], [-1.02, 1.185]], doors: [0.845, -0.215, -1.29], doorLean: 0.08,
  bonnetSide: (x) => 0.885 - 0.043 * ss(1.25, 0.95, x),
  bonnetFront: () => 3, bonnetBack: (ay) => 1.035 - 0.14 * sq(ay / 0.84),
  bumperFront: (x, ay) => (x < 2.02 ? 0 : ay < 0.8 ? 1.4 : wingEnd(x)),
  rocker: () => 0.472, bumperRear: (x, ay) => (x > -2.3 ? 0 : ay < 0.815 ? 0.72 : 1.086),
  bootLid: (x, ay, z) => x < -2.2 && z > 0.72 && (ay < lid(x, z) || z > roofEdge(x)),
});
export const { body, skin } = car;
/** The windscreen post meets the wing and the door along a level cut, clear of the crease under it. */
export const label = (x, y, z) => {
  const l = car.label(x, y, z);
  // The bright frame swells round the back of the quarter glass.
  if ((l === "roof" || l === "rear-quarters") && x < -1.3 && x > -2.1 && z > 1.3 && car.dlo(x, z) < 0.02 + 0.026 * ss(-1.45, -1.9, x) * ss(1.8, 1.72, z)) return "bright-frame";
  if (x < 0.6 || z < 1.2 || (l !== "trim" && l !== "roof")) return l;
  if (z > 1.33) return z < 1.36 && Math.abs(y) > 0.842 ? "roof" : l;
  if (Math.abs(y) < 0.842) return "trim";
  return x > 0.845 + 0.08 * (z - 0.8) ? "front-fenders" : "front-doors";
};

export function fittings({ add, tube, solid, crossBar, handles, plates, rearX, sideY, THREE }) {
  const bend = (t) => Math.sign(t) * Math.abs(t) ** 0.35;
  /** A bevelled strip between two lines [y, z], laid on the nose or the tail; `lean` tips its face to the sky, `lit` is where its halo sits. */
  const band = (top, low, { depth = 0.012, thick = 0.016, lean = 0, edge = 0.003, rear = false, lit = 0 } = {}) => {
    const s = rear ? -1 : 1, at = rear ? tail : nose, pos = [], nor = [], idx = [];
    const on = (line, y) => {
      const i = Math.max(0, Math.min(line.length - 2, line.findIndex((p) => p[0] >= y) - 1)), [a, b] = [line[i], line[i + 1]];
      return a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]);
    };
    const y0 = top[0][0], y1 = top[top.length - 1][0], ys = [...new Set([...top.map((p) => p[0]), ...low.map((p) => p[0]), ...Array.from({ length: 15 }, (_, i) => y0 + ((y1 - y0) * i) / 14)])].sort((a, b) => a - b);
    const put = (y, z, x, n) => { pos.push(x, y, z); const l = Math.hypot(...n); nor.push(...n.map((v) => v / l)); };
    const rings = ys.map((y) => {
      const l = on(low, y), t = Math.max(l + 0.0004, on(top, y)), e = Math.min(edge, (t - l) / 2.2);
      const face = [s, (-s * (at(y + 0.01, l) - at(y - 0.01, l))) / 0.02, lean];
      return [[l, thick, [0, 0, -1]], [l, e, [0, 0, -1]], [l + e, 0, face], [t - e, 0, face], [t, e, [0, 0, 1]], [t, thick, [0, 0, 1]]].map(([z, back, n]) => [y, z, at(y, z) - s * (depth + back + lean * (z - l)), n]);
    });
    rings.flat().forEach((p) => put(...p)); const tri = (a, b, c, flip) => idx.push(...(flip ? [a, c, b] : [a, b, c]));
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < 5; k++) {
      const a = i * 6 + k;
      tri(a, a + 6, a + 1, rear); tri(a + 6, a + 7, a + 1, rear);
    }
    for (const [ring, d] of [[rings[0], -1], [rings[rings.length - 1], 1]]) {
      const o = pos.length / 3;
      ring.forEach(([y, z, x]) => put(y, z, x, [0, d, 0]));
      for (let k = 1; k < 5; k++) tri(o, o + k, o + k + 1, rear ? d < 0 : d > 0);
    }
    const g = new THREE.BufferGeometry().setIndex(idx);
    for (const [name, list] of [["position", pos], ["normal", nor]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, 3));
    if (lit) g.userData.path = { points: ys.filter((y) => y > y0 + 0.04 && y < y1 - 0.05).map((y) => [at(y, lit) - s * depth, y, lit]), forward: s, half: 0.02 };
    return g;
  };
  /** A strip that follows the body round the front corner: stations [angle, low, high], set `depth` under the skin. */
  const wrap = (stations, depth, lit) => {
    const pos = [], idx = [], glow = [];
    const at = (a, z, d) => {
      let lo = 0.05, hi = 0.75;
      for (let i = 0; i < 20; i++) { const m = (lo + hi) / 2; if (skin(1.98 + m * Math.cos(a), 0.62 + m * Math.sin(a), z) < -d) lo = m; else hi = m; }
      return [1.98 + lo * Math.cos(a), 0.62 + lo * Math.sin(a), z];
    };
    const rows = stations.flatMap((p, i) => (i ? Array.from({ length: 6 }, (_, k) => p.map((v, n) => stations[i - 1][n] + ((v - stations[i - 1][n]) * (k + 1)) / 6)) : [p]));
    rows.forEach(([a, low, high], i) => {
      const e = Math.min(0.004, (high - low) / 3), o = i * 6;
      for (const [z, d] of [[low, 0.018], [low, 0.003], [low + e, 0], [high - e, 0], [high, 0.003], [high, 0.018]]) pos.push(...at(a, z, depth + d));
      if (i) for (let k = 0; k < 5; k++) idx.push(o + k - 6, o + k, o + k - 5, o + k, o + k + 1, o + k - 5);
      if (lit && a > 0.25 && a < 0.85) glow.push(at(a, lit, depth));
    });
    const g = new THREE.BufferGeometry().setIndex(idx).setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    if (lit) g.userData.path = { points: glow, forward: 1, half: 0.02 };
    return g;
  };
  // Four broad bars whose ends turn up into blocks, a thin line over the lower three.
  add("grille", "silver", [
    band([[0, 1.127], [0.472, 1.127], [0.6, 1.082]], [[0, 1.08], [0.6, 1.068]], { lean: 0.35 }),
    band([[0, 0.995], [0.44, 0.995], [0.47, 1.022], [0.597, 1.024]], [[0, 0.96], [0.597, 0.966]], { lean: 0.35 }),
    band([[0, 0.895], [0.43, 0.895], [0.46, 0.921], [0.584, 0.924]], [[0, 0.861], [0.584, 0.867]], { lean: 0.35 }),
    band([[0, 0.794], [0.42, 0.794], [0.45, 0.82], [0.547, 0.824]], [[0, 0.757], [0.44, 0.757], [0.547, 0.802]], { lean: 0.35 }),
    ...[[1.009, 0.45], [0.909, 0.44], [0.808, 0.43]].map(([z, to]) => crossBar({ z, half: 0.0055, to, depth: 0.014, thick: 0.016 })),
  ]);
  add("fins", "satin", [
    ...[0.893, 0.83, 0.765].map((z) => crossBar({ z, half: 0.007, from: 0.66 - 0.2 * (0.9 - z), to: 0.83 - 0.2 * (0.9 - z), depth: -0.002, thick: 0.045, steps: 8 })),
    crossBar({ z: 0.69, half: 0.006, to: 0.77, depth: 0.012, thick: 0.03 }),
    ...[1.045, 0.94, 0.843].map((z) => crossBar({ z, half: 0.004, to: 0.57, depth: 0.035, thick: 0.02 })),
  ]);
  add("bumper-bar", "chrome", [
    crossBar({ z: 0.568, half: 0.0105, to: 0.512, depth: 0.004, thick: 0.02 }),
    wrap([[0.27, 0.57, 0.575], [0.35, 0.522, 0.576], [0.45, 0.46, 0.52], [0.53, 0.459, 0.492], [1.1, 0.459, 0.492], [1.17, 0.46, 0.572], [1.21, 0.5, 0.576]], 0.004),
  ]);
  // Lamps: a bright bowl, the light running along the foot and up at the corner, three square units above it.
  add("lamp-bowl", "silver", [wrap([[0.1, 0.962, 1.024], [0.9, 0.962, 1.024], [1.16, 0.962, 1.104], [1.42, 0.98, 1.106], [1.52, 1.05, 1.108]], 0.036)]);
  add("lamp-bar", "led", [wrap([[0.1, 0.971, 1.008], [0.96, 0.971, 1.008], [1.06, 0.972, 1.02], [1.2, 0.982, 1.094], [1.26, 1.0, 1.098], [1.4, 1.088, 1.1]], 0.022, 0.99)]);
  const units = [0.69, 0.764, 0.838].map((y) => (g) => g.rotateZ(Math.atan((nose(y - 0.02, 1.062) - nose(y + 0.02, 1.062)) / 0.04)).translate(nose(y, 1.062) - 0.042, y, 1.063));
  add("lamp-housing", "chrome", units.map((put) => put(tube(Array.from({ length: 25 }, (_, i) => (i * Math.PI) / 12).map((a) => [0, 0.03 * bend(Math.cos(a)), 0.0195 * bend(Math.sin(a))]), 0.0045, 48, 6))));
  add("lamp-optic", "optic", units.map((put) => put(new THREE.SphereGeometry(0.022, 20, 10).scale(0.5, 1.15, 0.72))));
  add("emblem", "gloss", [new THREE.SphereGeometry(0.072, 32, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateZ(-Math.PI / 2).scale(0.16, 1.1, 1).translate(nose(0, 0.985) + 0.004, 0, 0.985)], { single: true });
  add("emblem-ring", "chrome", [new THREE.TorusGeometry(0.073, 0.007, 8, 40).rotateY(Math.PI / 2).scale(1, 1.1, 1).translate(nose(0, 0.985) + 0.004, 0, 0.985)], { single: true });
  handles([-0.05, -1.02], (x) => 1.135 - 0.0515 * (x + 0.05), "chrome");
  plates();
  add("tail-light", "led-red", [band([[0.46, 1.292], [0.5, 1.292], [0.553, 1.206], [0.882, 1.206]], [[0.46, 1.288], [0.532, 1.166], [0.882, 1.166]], { depth: -0.002, thick: 0.008, rear: true, lit: 1.186 })]);
  add("tail-line", "chrome", [band([[0, 0.659], [0.65, 0.659], [0.754, 0.555], [0.888, 0.557]], [[0, 0.64], [0.625, 0.64], [0.738, 0.527], [0.888, 0.53]], { depth: -0.012, thick: 0.03, edge: 0.007, lean: 0.35, rear: true })]);
  add("tail-seam", "trim", [crossBar({ z: 1.054, half: 0.012, to: 0.3, depth: 0.014, thick: 0.03, rear: true, steps: 6 }), tube(Array.from({ length: 9 }, (_, i) => 0.412 + 0.049 * i).map((y) => [rearX(y, 1.072), y, 1.072]), 0.0016, 24, 4)]);
  add("reflector", "led-red", [crossBar({ z: 0.647, half: 0.01, from: 0.69, to: 0.87, depth: 0.006, thick: 0.012, rear: true, steps: 8 })]);
  // Running boards, their corners cut back.
  add("board", "trim", [solid((x, y, z) => smax(Math.abs(x - 0.03) - 0.95 + 0.9 * Math.max(0, y - 0.9), smax(Math.abs(z - 0.322) - 0.032, Math.abs(y - 0.89) - 0.112, 0.02), 0.014), [-0.96, 0.77, 0.27], [1.02, 1.02, 0.37], 12)], { ao: 0.9 });
  const door = Array.from({ length: 41 }, (_, i) => [-1.75 + 0.1 * bend(Math.cos((i * Math.PI) / 20)), 1.185 + 0.078 * bend(Math.sin((i * Math.PI) / 20))]);
  add("fuel-door", "trim", [tube(door.map(([x, z]) => [x, sideY(x, z), z]), 0.0018, 80, 4)], { single: true });
  const above = (x, y, z) => z - roofline(x) + 0.03 * sq(y / 0.72);
  add("rails", "trim", [solid((x, y, z) => {
    const h = above(x, y, z), hole = Math.max(Math.min(Math.abs(x + 1.61) - 0.36, Math.abs(x + 0.71) - 0.46), h - 0.036 * ss(-0.18, -0.5, x) * ss(-2.02, -1.9, x));
    return smax(smax(h - 0.066 * ss(-0.02, -0.4, x) * ss(-2.13, -1.95, x) + 0.004, -hole, 0.01), Math.abs(y - 0.685) - 0.018, 0.014);
  }, [-2.14, 0.65, 1.7], [0, 0.72, 1.98], 9, 0.0005)]);
  add("mirror-arm", "trim", [solid((x, y, z) => smax(smax(Math.abs(x - 0.605 + 0.3 * (y - 0.9)) - 0.038 - 0.12 * (z - 1.16), 1.15 + 0.8 * Math.max(0, y - 0.915) - z, 0.025), smax(z - 1.262, y - 1.03, 0.02), 0.02), [0.5, 0.88, 1.13], [0.69, 1.04, 1.27], 10, 0.0006)]);
  add("wiper", "trim", [
    tube([[0.98, 0.06, 1.334], [0.93, 0.32, 1.35], [0.87, 0.64, 1.362]], 0.007, 16, 6), tube([[0.985, 0, 1.33], [0.96, 0.2, 1.34]], 0.007, 8, 6),
  ]);
  add("wiper-rear", "trim", [tube([[0.03, 1.383], [-0.02, 1.4], [-0.09, 1.405], [-0.4, 1.392]].map(([y, z]) => [rearX(y, z) - 0.012, y, z]), 0.0095, 16, 6)], { single: true });
  add("tread", "satin", [0, 1, 2].map((i) => crossBar({ z: 0.776 + 0.02 * i, half: 0.004, to: 0.79, depth: 0.012 + 0.024 * i, thick: 0.02, rear: true, steps: 12 })));
  add("roof", "paint", [solid((x, y, z) => { const h = above(x, y, z); return smax(smax(h - 0.062 * ss(-1.62, -1.8, x), 0.35 * h - 1.83 - x, 0.012), Math.abs(y) - 0.024 + 0.25 * h, 0.012); }, [-1.86, -0.04, 1.84], [-1.6, 0.04, 1.96], 8, 0.0005)], { single: true });
}
