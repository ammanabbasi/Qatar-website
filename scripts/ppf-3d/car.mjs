/**
 * The shared shape of the sedan, the mid SUV and the sports car. Each car
 * file hands in its own curves and openings; this turns them into one solid
 * (negative inside) and says which panel every point of it belongs to.
 * Metres; x forward, y to the left, z up; symmetric in y.
 */
import { clamp, pnorm, polygon2, smax, smin, smoothstep as ss } from "./mesher.mjs";

export const sq = (v) => v * v;
/** A character line: a crest of `height` along d = 0 that dies away over `reach` on both sides; `soft` is its radius. */
export const ridge = (d, height, reach, soft = 0.008) => height * Math.exp(-(Math.hypot(d, soft) - soft) / reach);

/** Smooth curve near [x, value] points, sorted by x: drawn through them, then faired so reflections run along it without kinks. */
export function curve(points, fair = 0.035) {
  const raw = through(points);
  if (!fair) return raw;
  const xs = points.map((p) => p[0]), step = fair / 3;
  const from = Math.min(...xs) - 0.6, count = Math.ceil((Math.max(...xs) + 0.6 - from) / step) + 1;
  const kernel = Array.from({ length: 19 }, (_, i) => Math.exp(-0.5 * ((i - 9) / 3) ** 2));
  const sum = kernel.reduce((a, b) => a + b);
  const at = Array.from({ length: count }, (_, i) => kernel.reduce((v, k, j) => v + k * raw(from + (i + j - 9) * step), 0) / sum);
  return (x) => {
    const u = clamp((x - from) / step, 1, count - 3), i = Math.floor(u), t = u - i, q = 1 - t;
    if (u !== (x - from) / step) return raw(x);
    // Uniform cubic B-spline through the faired samples.
    return (q * q * q * at[i - 1] + (4 - 6 * t * t + 3 * t * t * t) * at[i] + (4 - 6 * q * q + 3 * q * q * q) * at[i + 1] + t * t * t * at[i + 2]) / 6;
  };
}
function through(points) {
  const p = [...points].sort((a, b) => a[0] - b[0]);
  const n = p.length;
  const m = p.map((_, i) => {
    if (i === 0 || i === n - 1) {
      const a = p[i === 0 ? 0 : n - 2], b = p[i === 0 ? 1 : n - 1];
      return (b[1] - a[1]) / (b[0] - a[0]);
    }
    const l = (p[i][1] - p[i - 1][1]) / (p[i][0] - p[i - 1][0]);
    const r = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
    const hl = p[i][0] - p[i - 1][0], hr = p[i + 1][0] - p[i][0];
    return (l * hr + r * hl) / (hl + hr);
  });
  return (x) => {
    if (x <= p[0][0]) return p[0][1] + m[0] * (x - p[0][0]);
    if (x >= p[n - 1][0]) return p[n - 1][1] + m[n - 1] * (x - p[n - 1][0]);
    let i = 0;
    while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], t = (x - p[i][0]) / h, a = t * t, b = a * t;
    return (2 * b - 3 * a + 1) * p[i][1] + (b - 2 * a + t) * h * m[i] + (3 * a - 2 * b) * p[i + 1][1] + (b - a) * h * m[i + 1];
  };
}
/** Plane through two points of the x-z outline (foot first), facing away from the cabin; bow bends it back at the sides. */
export function screen([x0, z0], [x1, z1], bow, half) {
  const s = Math.sign(x0 - x1);
  const l = Math.hypot(x1 - x0, z1 - z0);
  const nx = (s * (z1 - z0)) / l, nz = Math.abs(x1 - x0) / l;
  // Below its foot the plane turns in under the body, so the cabin never pokes out of the nose or tail.
  return (x, y, z) => (x - x0 + s * bow * sq(y / half)) * nx + (z > z0 ? (z - z0) * nz : (z0 - z) * 0.6);
}

export function makeCar(d) {
  const { AXLES, WHEEL, arch } = d;
  const archRadius = (x, z) => {
    const i = x > 0 ? 0 : 1;
    return pnorm(x - AXLES[i], Math.max(0, z - WHEEL.z), arch.power ?? 2.1);
  };
  const well = (x, y, z) => smax(archRadius(x, z) - arch.r, arch.inner - Math.abs(y), 0.03);
  /** The hollow behind each pull handle, given as `handles: [[x, z], ...]`. */
  const side = (x, z) => {
    let w = d.side(x, z, archRadius(x, z));
    for (const [hx, hz] of d.handles ?? []) {
      const u = 1 - sq((x - hx) / 0.1) - sq((z - hz) / 0.036);
      if (u > 0) w -= 0.024 * u * u * u;
    }
    return w;
  };

  function lower(x, y, z) {
    const ay = Math.abs(y);
    let v = ay - side(x, z);
    v = smax(v, z - d.top(x, ay), typeof d.shoulder === "function" ? d.shoulder(x) : d.shoulder);
    v = smax(v, x - d.nose(ay, z), d.noseRound ?? 0.07);
    v = smax(v, d.tail(ay, z) - x, d.tailRound ?? 0.06);
    return smax(v, d.floor(x) - z, 0.045);
  }
  const dlo = (x, z) => polygon2(x, z, d.dlo);
  const cabinWidth = d.cabinSide;
  const ends = [Math.min(...d.dlo.map((p) => p[0])), Math.max(...d.dlo.map((p) => p[0]))];
  /** Lower edge of the side glass: below it the door skin carries on. */
  const belt = (x0) => {
    const x = clamp(x0, ends[0] + 0.002, ends[1] - 0.002);
    let low = Infinity;
    d.dlo.forEach(([ax, az], i) => {
      const [bx, bz] = d.dlo[(i + 1) % d.dlo.length];
      if (ax > x !== bx > x) low = Math.min(low, az + ((bz - az) * (x - ax)) / (bx - ax));
    });
    return low;
  };
  function cabin(x, y, z) {
    const ay = Math.abs(y);
    let v = ay - cabinWidth(x, z);
    v = smax(v, z - d.roof(x, ay), d.roofRound ?? 0.09);
    v = smax(v, d.windscreen(x, y, z), 0.07);
    return smax(v, d.rearScreen(x, y, z), d.rearRound ?? 0.08);
  }
  function skin(x, y, z) {
    const low = lower(x, y, z);
    if (z < d.cabinFrom + 0.03) return low;
    let up = cabin(x, y, z);
    if (d.spoiler) up = smin(up, d.spoiler(x, y, z), 0.02);
    return smin(low, up, d.join ?? 0.03);
  }

  /** Openings: { shape(ay, z), depth, round, name, reach, rear } cut from the nose or the tail. A lamp that runs back round the corner gives its depth as a function of (ay, z). */
  const deep = (o, ay, z) => (typeof o.depth === "function" ? o.depth(ay, z) : o.depth);
  const reach = (o, ay, z) => (typeof o.depth === "function" ? o.depth(ay, z) + 0.012 : o.reach ?? 0.3);
  function body(x, y, z) {
    let v = skin(x, y, z);
    if (v > 0.12) return v;
    const ay = Math.abs(y);
    if (z < WHEEL.z + arch.r + 0.05) v = smax(v, -well(x, y, z), 0.016);
    for (const o of d.openings) {
      if (o.rear ? x > d.tail(ay, z) + 0.4 : x < d.nose(ay, z) - 0.4) continue;
      const behind = o.rear ? x - d.tail(ay, z) - deep(o, ay, z) : d.nose(ay, z) - deep(o, ay, z) - x;
      v = smax(v, -Math.max(o.shape(ay, z), behind), o.round ?? 0.01);
    }
    return v;
  }

  function greenhouse(x, y, z, ay) {
    if (z < d.cabinFrom || cabin(x, y, z) > lower(x, y, z) + 0.004) return null;
    const w = cabinWidth(x, z);
    if (d.windscreen(x, y, z) > -0.03 && x > d.midX) {
      const e = d.frontGlass(x, ay, z, w);
      if (e < 0) return "glass-front";
      return z < d.cowl && ay < d.bonnetSide(x) + 0.03 ? "trim" : "roof";
    }
    if (d.rearScreen(x, y, z) > -0.035 && x < d.midX) {
      const e = d.rearGlass(x, ay, z, w);
      if (e < 0) return "glass-rear";
      const named = d.rearFrame(x, ay, z);
      if (named) return named;
    }
    const s = dlo(x, z);
    if (ay > w - 0.12 && z > belt(x) - 0.02 && s < (d.trimWidth ?? 0.014)) {
      if (s > -0.004) return d.brightFrame ? "bright-frame" : "trim";
      for (const [px, pz, lean, half] of d.pillars) if (Math.abs(x - px - lean * (z - pz)) < half) return "trim";
      return "glass-side";
    }
    if (z < belt(x) + 0.004) return null;
    if (x < d.midX && d.bootLid(x, ay, z)) return "boot";
    return d.quarterAbove(x, z) ? "rear-quarters" : "roof";
  }

  function label(x, y, z) {
    const ay = Math.abs(y);
    if (z < WHEEL.z + arch.r + 0.05 && well(x, y, z) < 0.004) return "well";
    if (z < d.floor(x) + (d.floorTrim ?? 0.012)) return "trim";
    const up = greenhouse(x, y, z, ay);
    if (up) return up;

    const r = archRadius(x, z);
    const named = d.detail?.(x, ay, z, r);
    if (named) return named;
    for (const o of d.openings) if ((o.rear ? x < d.tail(ay, z) + 0.2 : x > d.nose(ay, z) - reach(o, ay, z)) && o.shape(ay, z) < (o.lip ?? (o.round ?? 0.01) * 0.8 + 0.002)) return o.name;
    if (r < arch.r + (arch.trim ?? 0.015) && z < WHEEL.z + arch.r + 0.12) return "trim";
    if (x > d.doors[0] + 0.02 && ay < d.bonnetSide(x) && x < d.bonnetFront(ay) && z > d.top(x, ay) - 0.16) return x < d.bonnetBack(ay) ? "trim" : "bonnet";
    if (x > AXLES[0] && z < d.bumperFront(x, ay)) return "front-bumper";
    if (x < AXLES[1] && z < d.bumperRear(x, ay)) return "rear-bumper";
    if (x < d.midX && d.bootLid(x, ay, z)) return "boot";
    const [a, b, c] = d.doors;
    if (x < a && x > AXLES[1] + arch.r - 0.03 && z < d.rocker(x)) return "rockers";
    if (x > a + (d.doorLean ?? 0.03) * (z - 0.8)) return "front-fenders";
    if (x > b) return "front-doors";
    if (c !== undefined && x > c && r > arch.r + (arch.doorGap ?? 0.085)) return "rear-doors";
    return "rear-quarters";
  }
  return { archRadius, well, lower, cabin, cabinWidth, dlo, skin, body, label };
}

export const PAINT = [
  "front-bumper", "bonnet", "front-fenders", "front-doors", "rear-doors", "rockers",
  "roof", "rear-quarters", "boot", "rear-bumper",
];
export { clamp, ss };
