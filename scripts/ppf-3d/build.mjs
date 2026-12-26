/**
 * Builds public/ppf/3d/<car>.glb from <car>.mjs.
 *   node scripts/ppf-3d/build.mjs <car> [cell size in mm, 6 unless given] [output]
 */
import { existsSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { MeshoptSimplifier, MeshoptEncoder } from "meshoptimizer";
import * as M from "./mesher.mjs";

const car = process.argv[2];
if (!/^[a-z0-9-]+$/.test(car ?? "") || !existsSync(new URL(`./${car}.mjs`, import.meta.url))) throw new Error("Which car? Give the name of its file here, such as land-cruiser");
const C = await import(`./${car}.mjs`);
const cellMm = Number(process.argv[3] ?? 6);
const out = process.argv[4] ?? `public/ppf/3d/${car}.glb`;
await MeshoptSimplifier.ready;
await MeshoptEncoder.ready;
const t0 = Date.now();
const log = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1) + "s", ...a);

/** name -> { material, position[], normal[], edge[], ao[], index[] } */
const meshes = [];

// ── occlusion: how open is the space in front of a surface point ──
const wheelD = (x, y, z) => {
  const xa = x > 0 ? C.AXLES[0] : C.AXLES[1];
  return Math.max(Math.hypot(x - xa, z - C.WHEEL.z) - C.WHEEL.radius, Math.abs(Math.abs(y) - C.WHEEL.track[x > 0 ? 0 : 1]) - C.WHEEL.width / 2);
};
const carD = (x, y, z) => Math.min(C.body(x, y, z), wheelD(x, y, z));
/** Even directions over the upper half of a ball, most of them near the top: what a matt surface sees. */
const fan = (n) => Array.from({ length: n }, (_, i) => {
  const u = (i + 0.5) / n, a = i * 2.399963, r = Math.sqrt(u);
  return [r * Math.cos(a), r * Math.sin(a), Math.sqrt(1 - u)];
});
/** Follows one ray until it meets the car or has gone `far`: returns how far it got. The shape's value is up to a few times the real distance, so steps are short. */
function travel(p, d, from, far, f) {
  let t = from;
  for (let i = 0; i < 26 && t < far; i++) {
    const v = f(p[0] + d[0] * t, p[1] + d[1] * t, p[2] + d[2] * t);
    if (v < 0.001) return t;
    t += Math.max(0.008 + t * 0.06, v * 0.55);
  }
  return Infinity;
}
const FAN = fan(28), FAR = 1.1;
const [REAR, FRONT_END, HALF] = C.SPEC.outline;
/** Share of the studio's light that reaches a point: rays stopped by the car count as dark, rays that end on the floor as what the floor gives back there. */
function occlusion(p, n) {
  const t = Math.abs(n[2]) < 0.9 ? unit([n[1], -n[0], 0]) : unit([0, n[2], -n[1]]);
  const b = [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]];
  let light = 0;
  for (const [x, y, z] of FAN) {
    const d = [0, 1, 2].map((k) => t[k] * x + b[k] * y + n[k] * z);
    const floor = d[2] < -0.02 ? p[2] / -d[2] : Infinity;
    const got = travel(p, d, 0.012, Math.min(FAR, floor), carD);
    if (got < Infinity) { light += 0.35 * M.smoothstep(0.1, FAR, got); continue; }
    if (floor === Infinity) { light += 1; continue; }
    const fx = p[0] + d[0] * floor, fy = Math.abs(p[1] + d[1] * floor);
    const out = Math.hypot(Math.max(0, fx - FRONT_END, REAR - fx), Math.max(0, fy - HALF));
    light += 0.1 + 0.6 * M.smoothstep(-0.05, 1.1, out);
  }
  return M.clamp(light / FAN.length, 0.04, 1);
}
/** The floor's own shade: how much of the studio each point of it cannot see. */
function floorShade() {
  const nx = 168, ny = 52, x = [REAR - 0.95, FRONT_END + 0.95], y = HALF + 0.95, rays = fan(130);
  const data = Buffer.alloc(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const p = [x[0] + ((i + 0.5) / nx) * (x[1] - x[0]), ((j + 0.5) / ny) * y, 0.002];
    let shut = 0, all = 0;
    // The big cloth overhead counts for more than the walls.
    for (const d of rays) { const w = 0.45 + d[2] * d[2]; all += w; if (travel(p, d, 0.004, 2.6, carD) < Infinity) shut += w; }
    data[j * nx + i] = Math.round((255 * shut) / all);
  }
  // The rays are few: even out what is left of their pattern, less so right beside the tyres.
  const at = (i, j) => data[Math.abs(j) % ny * nx + M.clamp(i, 0, nx - 1)];
  const soft = Buffer.from(data);
  for (let j = 0; j < ny - 2; j++) for (let i = 0; i < nx; i++) {
    let sum = 0, all = 0;
    for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const w = Math.exp(-(u * u + v * v) / 2.6); sum += w * at(i + u, j + v < 0 ? -(j + v) - 1 : j + v); all += w; }
    const k = M.smoothstep(245, 190, data[j * nx + i]);
    soft[j * nx + i] = Math.round(data[j * nx + i] * (1 - k) + (sum / all) * k);
  }
  return { nx, ny, x, y, data: soft.toString("base64") };
}
const unit = (g) => {
  const l = Math.hypot(...g) || 1;
  return g.map((v) => v / l);
};

const REACH = 0.06;
const paint = new Set(C.PAINT);
function addSurface(f, label, box, h, materialOf, ratio = 1) {
  const net = M.polygonise(f, { ...box, h: h / 1000, half: true });
  log("cells", net.P.length, "triangles", net.T.length);
  const { P, parts, segments } = M.cutByLabel(net, f, label, paint);
  const border = M.borderDistance(P, segments, REACH);
  for (const [name, idx] of parts) {
    const material = materialOf(name);
    if (!material) continue;
    const map = new Map();
    const position = [], normal = [], edge = [], ao = [], index = [];
    for (const v of idx) {
      let n = map.get(v);
      if (n === undefined) {
        n = map.size;
        map.set(v, n);
        const p = P[v];
        const g = unit(M.gradient(f, p[0], p[1], p[2], 0.003));
        if (p[1] === 0) { g[1] = 0; }
        position.push(...p);
        normal.push(...unit(g));
        edge.push(border(p));
        ao.push(NaN);
      }
      index.push(n);
    }
    meshes.push({ name, material, position, normal, edge, ao, index, ratio });
  }
}

addSurface(C.body, C.label, C.BOX, cellMm, (n) =>
  paint.has(n) ? "paint" : n.startsWith("glass") ? "glass" : n === "lamp-rear" ? "lamp-rear" : n === "plate" ? "metal" : n === "well" ? "well" : n.startsWith("bright") ? "silver" : n.startsWith("mesh-") || n === "gloss" ? n : "trim");
log("body done");

// Lamp lens: the untouched skin across the lamp opening.
addSurface(
  (x, y, z) => C.skin(x, y, z) + 0.002,
  (x, y, z) => (x > C.LAMP_BOX.min[0] + 0.02 && C.lampShape(y, z, x) < 0 ? "headlights" : "off"),
  C.LAMP_BOX,
  9,
  (n) => (n === "headlights" ? "lens" : null),
);

// ── mirrors ──
{
  const [cx, cy, cz] = C.MIRROR.at;
  const [mx, my, mz] = C.MIRROR.half;
  const f = (x, y, z) => {
    const u = x - cx, v = y - cy, w = z - cz;
    let d = M.rbox3(u + 0.075 * v, v, w, mx + 0.02 * w, my, mz, C.MIRROR.round ?? 0.045);
    d = M.smax(d, u - 0.045 + 1.6 * v * v + 1.2 * w * w, 0.05);
    return d;
  };
  const lab = (x, y, z) => (x < cx - mx + 0.03 && M.rbox2(y, z, cy, cz, my - 0.013, mz - 0.013, 0.03) < 0 ? "mirror-glass" : z < cz - mz + 0.03 ? "mirror-base" : "mirrors");
  const saved = meshes.length;
  const net = M.polygonise(f, { min: [cx - 0.12, cy - 0.17, cz - 0.13], max: [cx + 0.12, cy + 0.17, cz + 0.13], h: 0.009 });
  const { P, parts, segments } = M.cutByLabel(net, f, lab);
  const border = M.borderDistance(P, segments, REACH);
  for (const [name, idx] of parts) {
    const map = new Map();
    const m = { name, material: name === "mirrors" ? "paint" : name === "mirror-glass" ? "mirror" : "trim", position: [], normal: [], edge: [], ao: [], index: [], ratio: 1 };
    for (const v of idx) {
      let n = map.get(v);
      if (n === undefined) {
        n = map.size; map.set(v, n);
        m.position.push(...P[v]); m.normal.push(...unit(M.gradient(f, ...P[v], 0.003)));
        m.edge.push(border(P[v])); m.ao.push(1);
      }
      m.index.push(n);
    }
    meshes.push(m);
  }
  log("mirrors", meshes.length - saved);
}

// ── parts made from simple solids ──
function glows(name, material, paths) {
  const m = { name: name + "-glow", material, position: [], normal: [], edge: [], ao: [], index: [], ratio: 1 };
  for (const { points, forward, half } of paths) {
    const first = points[0], last = points[points.length - 1], spread = half + 0.028;
    // At the middle of the car the mirrored half carries on, so the light doesn't end there.
    const run = [...(first[1] > 0.001 ? [[first, -1, 0]] : []), ...points.map((p) => [p, 0, 1]), [last, 1, 0]];
    const at = m.position.length / 3;
    run.forEach(([p, end, lit]) => {
      for (const [k, a] of [[-1, 0], [-0.35, 0.45], [0, 1], [0.35, 0.45], [1, 0]]) {
        m.position.push(p[0] + forward * 0.006, p[1] + end * spread, p[2] + k * spread);
        m.normal.push(forward, 0, 0); m.edge.push(REACH); m.ao.push(a * lit);
      }
    });
    for (let i = 0; i + 1 < run.length; i++) for (let k = 0; k < 4; k++) {
      const a = at + i * 5 + k;
      m.index.push(a, a + 1, a + 6, a, a + 6, a + 5);
    }
  }
  if (m.index.length) meshes.push(m);
}
/** ao: how open each point is, as a number or a function of the point: worked out from the car's shape unless given. Both sides get a copy unless `single`. */
const add = (name, material, geometries, { ao, single = false } = {}) => {
  // A lit strip gets a soft halo.
  if (material.startsWith("led")) glows(name, material === "led" ? "glow" : "glow-red", geometries.map((g) => g.userData.path).filter(Boolean));
  const list = geometries.map((g) => {
    const q = g.index ? g : mergeGeometries([g]);
    for (const k of Object.keys(q.attributes)) if (k !== "position" && k !== "normal") q.deleteAttribute(k);
    return q.index ? q.toNonIndexed() : q;
  });
  const g = mergeGeometries(list);
  const position = Array.from(g.attributes.position.array);
  const normal = Array.from(g.attributes.normal.array);
  const n = position.length / 3;
  // Weld what is identical.
  const map = new Map(), P = [], N = [], index = [];
  for (let i = 0; i < n; i++) {
    const k = [0, 1, 2].map((a) => Math.round(position[i * 3 + a] * 2e4)).join() + "|" + [0, 1, 2].map((a) => Math.round(normal[i * 3 + a] * 60)).join();
    let v = map.get(k);
    if (v === undefined) {
      v = map.size; map.set(k, v);
      P.push(...position.slice(i * 3, i * 3 + 3)); N.push(...normal.slice(i * 3, i * 3 + 3));
    }
    index.push(v);
  }
  const count = P.length / 3;
  meshes.push({
    name, material, position: P, normal: N, index, ratio: 1, single,
    edge: new Array(count).fill(REACH),
    ao: Array.from({ length: count }, (_, i) => (typeof ao === "function" ? ao(...P.slice(i * 3, i * 3 + 3)) : ao) ?? NaN),
  });
};
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const tube = (pts, r, seg = 24, rad = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V(...p))), seg, r, rad, false);
/** First point of the untouched skin met from the front, back, side or top. */
const march = (f, from, step, end) => { let v = from; while (f(v) > 0 && (step > 0 ? v < end : v > end)) v += step; return v; };
const frontX = (y, z) => march((x) => C.skin(x, y, z), 2.98, -0.001, 1);
const rearX = (y, z) => march((x) => C.skin(x, y, z), -2.98, 0.001, -1);
const roofZ = (x, y) => march((z) => C.skin(x, y, z), 2, -0.001, 0.4);
const sideY = (x, z) => march((y) => C.skin(x, y, z), 1.1, -0.001, 0.4);
/** A bar that follows the nose or the tail across the car (only the y >= 0 half): rounded in front, closed at its ends. */
function crossBar({ z, half, to, from = 0, depth = 0.02, thick = 0.02, rear = false, steps = 24 }) {
  const s = rear ? -1 : 1, bulge = thick * 0.35, FRONT = 7;
  const height = typeof z === "function" ? z : () => z;
  const pos = [], nor = [], idx = [], centre = [];
  const ys = [from + (to - from) * 0.0015, ...Array.from({ length: steps + 1 }, (_, i) => from + (to - from) * (0.012 + (0.976 * i) / steps)), to - (to - from) * 0.0015];
  if (from === 0) ys[0] = 0;
  ys.forEach((y, i) => {
    const h = height(y), x = (rear ? rearX(y, h) : frontX(y, h)) - s * depth;
    // The two end sections close down to a small round tip.
    const k = (i === 0 && from > 0) || i === ys.length - 1 ? 0.35 : 1;
    if (k === 1) centre.push([x + s * bulge, y, h]);
    for (let n = 0; n < FRONT; n++) {
      const t = -Math.PI / 2 + (Math.PI * n) / (FRONT - 1), c = Math.cos(t), q = Math.sin(t);
      pos.push(x + s * bulge * c * k, y, h + half * q * k);
      nor.push(...unit([(s * c) / bulge, 0, q / half]));
    }
    for (const q of [1, -1]) for (const back of [0, 1]) { pos.push(x - s * thick * back, y, h + half * q * k); nor.push(0, 0, q); }
  });
  const ring = FRONT + 4;
  const quad = (p, q, r, t) => idx.push(...(rear ? [p, r, q, q, r, t] : [p, q, r, q, t, r]));
  for (let i = 0; i + 1 < ys.length; i++) {
    const o = i * ring, u = o + ring;
    for (let n = 0; n + 1 < FRONT; n++) quad(o + n, u + n, o + n + 1, u + n + 1);
    quad(o + FRONT, u + FRONT, o + FRONT + 1, u + FRONT + 1);
    quad(o + FRONT + 3, u + FRONT + 3, o + FRONT + 2, u + FRONT + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setIndex(idx);
  g.userData.path = { points: centre, forward: s, half };
  return g;
}
/** Any implicit shape as triangles, thinned where it is flat. */
function solid(f, min, max, mm, error = 0.0003) {
  const { P, T } = M.polygonise(f, { min, max, h: mm / 1000 });
  const n = P.length, pos = new Float32Array(P.flat()), nor = new Float32Array(n * 3);
  P.forEach((p, i) => nor.set(unit(M.gradient(f, ...p, 0.0008)), i * 3));
  const [index] = MeshoptSimplifier.simplifyWithAttributes(new Uint32Array(T.flat()), pos, 3, nor, 3, [0.012, 0.012, 0.012], null, 0, error, ["ErrorAbsolute"]);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g.toNonIndexed();
}
const box = (w, d, h, x, y, z) => new THREE.BoxGeometry(w, d, h).translate(x, y, z);
/** Lamp units set behind the lens, turned to face the way the nose faces there: a dark housing, a bright ring and a glass eye. */
function projectors(list, { size = [0.05, 0.066, 0.056], lens = 0.019, depth = 0.045 } = {}) {
  const housings = [], rings = [], eyes = [];
  for (const [y, z] of list) {
    const x = frontX(y, z) - depth;
    const yaw = Math.atan2(frontX(y - 0.03, z) - frontX(y + 0.03, z), 0.06);
    const put = (g) => g.rotateZ(yaw).translate(x, y, z);
    const [l, w, h] = size;
    housings.push(put(solid((a, b, c) => M.smax(M.rbox3(a, b, c, l / 2, w / 2, h / 2, 0.006), 0.8 * lens - Math.hypot(b, c) + (l / 2 - a) * 0.35, 0.003), [-l / 2 - 0.004, -w / 2 - 0.004, -h / 2 - 0.004], [l / 2 + 0.004, w / 2 + 0.004, h / 2 + 0.004], 4)));
    rings.push(put(new THREE.TorusGeometry(lens * 0.98, lens * 0.11, 8, 28).rotateY(Math.PI / 2).translate(l / 2 - 0.001, 0, 0)));
    eyes.push(put(new THREE.SphereGeometry(lens * 1.25, 24, 12, 0, Math.PI * 2, 0, Math.PI * 0.3).rotateZ(-Math.PI / 2).translate(l / 2 - lens * 0.98, 0, 0)));
  }
  add("lamp-housing", "satin", housings);
  add("lamp-ring", "chrome", rings);
  add("lamp-optic", "optic", eyes);
}
/** Pull handles: a slim bar bowed off the door, standing over the hollow the car file cuts (`handles` in makeCar). */
function handles(xs, z, material = "body") {
  const doors = ["front-doors", "rear-doors"];
  xs.forEach((x, i) => {
    const h = typeof z === "function" ? z(x) : z;
    const at = (u) => (sideY(x + u, h - 0.05) + sideY(x + u, h + 0.05)) / 2;
    const y0 = at(0), lean = (at(0.1) - at(-0.1)) / 0.2, reach = 0.112;
    const g = solid((a, b, c) => {
      const bow = 0.02 * (1 - Math.pow(Math.abs(a / reach), 3.5)) - 0.012;
      return M.smax(Math.abs(a) - reach, Math.hypot(Math.max(0, Math.abs(c) - 0.007), (b - bow) * 1.25) - 0.0085, 0.006);
    }, [-reach - 0.006, -0.03, -0.022], [reach + 0.006, 0.024, 0.022], 5, 0.0002).rotateZ(Math.atan(lean)).translate(x, y0, h);
    if (material === "body") add(doors[i], "paint", [g]);
    else add("handles", material, [g]);
  });
}
/** Our initials, so the plate is nobody's: drawn in strokes, x to the reader's right. */
const LETTERS = [
  [[[-0.021, -0.026], [-0.0045, 0.026], [0.0045, 0.026], [0.021, -0.026], [0.0125, -0.026], [0.0085, -0.012], [-0.0085, -0.012], [-0.0125, -0.026]], [[-0.006, -0.0045], [0.006, -0.0045], [0, 0.0145]]],
  [[[-0.018, -0.026], [-0.018, 0.026], [0.006, 0.026], [0.0145, 0.022], [0.0165, 0.0135], [0.0145, 0.005], [0.0095, 0.0015], [0.0165, -0.003], [0.019, -0.0115], [0.0155, -0.022], [0.006, -0.026]], [[-0.0095, 0.0045], [0.004, 0.0045], [0.0078, 0.0085], [0.0075, 0.016], [0.004, 0.019], [-0.0095, 0.019]], [[-0.0095, -0.019], [0.005, -0.019], [0.0098, -0.015], [0.0098, -0.007], [0.005, -0.003], [-0.0095, -0.003]]],
  [[[-0.018, -0.026], [-0.018, 0.026], [-0.0095, 0.026], [-0.0095, 0.0045], [0.0085, 0.026], [0.019, 0.026], [0.0015, 0.0045], [0.0205, -0.026], [0.0105, -0.026], [-0.0042, -0.0025], [-0.0095, -0.0085], [-0.0095, -0.026]]],
];
function plates() {
  const [zf, zr] = C.SPEC.plates;
  const front = frontX(0, zf) + 0.006, rear = march((x) => C.body(x, 0, zr), -2.98, 0.001, -1) - 0.008;
  add("plate-front", "plate-blank", [box(0.012, 0.26, 0.112, front, 0.13, zf)], { ao: 1 });
  add("plate-rear", "plate-blank", [box(0.012, 0.26, 0.112, rear, 0.13, zr)], { ao: 1 });
  const text = (x, z, turn) => LETTERS.map(([outline, ...holes], i) => {
    const s = new THREE.Shape(outline.map(([a, b]) => new THREE.Vector2(a, b)));
    s.holes = holes.map((h) => new THREE.Path(h.map(([a, b]) => new THREE.Vector2(a, b))));
    // The maroon band is on the reader's left, so the letters sit right of centre.
    return new THREE.ExtrudeGeometry(s, { depth: 0.0015, bevelEnabled: false }).translate(0.05 + (i - 1) * 0.062, 0, 0).rotateX(Math.PI / 2).rotateZ(turn).translate(x, 0, z);
  });
  add("plate-text", "ink", [...text(front + 0.0062, zf, Math.PI / 2), ...text(rear - 0.0062, zr, -Math.PI / 2)], { ao: 1, single: true });
}
C.fittings({ THREE, M, add, tube, box, solid, crossBar, projectors, handles, plates, frontX, rearX, roofZ, sideY });

// ── interior: enough shape to read through tinted glass ──
{
  const soft = (hx, hy, hz, r, x, y, z, tilt = 0) => {
    const net = M.polygonise((a, b, c) => M.rbox3(a, b, c, hx, hy, hz, r), { min: [-hx - 0.05, -hy - 0.05, -hz - 0.05], max: [hx + 0.05, hy + 0.05, hz + 0.05], h: 0.03 });
    const g = new THREE.BufferGeometry(), at = new Float32Array(net.P.flat());
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setIndex(Array.from(MeshoptSimplifier.simplify(new Uint32Array(net.T.flat()), at, 3, 0, 0.004, ["ErrorAbsolute"])[0]));
    g.computeVertexNormals();
    return g.rotateY(tilt).translate(x, y, z);
  };
  const seats = [];
  const { seats: rows, seatZ, dash, floor, bulkhead } = C.CABIN;
  for (const [x, y, back = 0.32] of rows) {
    seats.push(soft(0.24, 0.23, 0.08, 0.06, x + 0.12, y, seatZ), soft(0.07, 0.22, back, 0.06, x - 0.16, y, seatZ + back * 0.9, -0.24), soft(0.045, 0.12, 0.08, 0.04, x - 0.17 - back * 0.32, y, seatZ + back * 2.02, -0.18));
  }
  add("cabin", "interior", [
    ...seats,
    soft(dash[0] / 2, dash[1] / 2, dash[2] / 2, 0.06, ...dash.slice(3)), box(...floor), box(...bulkhead),
  ], { ao: 0.9 });
  // Qatar drives on the right: the wheel is on the car's left.
  const [sx, sy] = rows[0], wheelZ = dash[5] + 0.01, wheelX = Math.min(dash[3] - dash[0] / 2 - 0.09, sx + 0.52);
  add("steering", "interior", [
    new THREE.TorusGeometry(0.18, 0.016, 10, 40).rotateY(Math.PI / 2 - 0.42).translate(wheelX, sy, wheelZ),
    new THREE.CapsuleGeometry(0.045, 0.24, 4, 10).scale(0.5, 1, 1).rotateY(-0.42).translate(wheelX + 0.02, sy, wheelZ),
    new THREE.CylinderGeometry(0.035, 0.035, 0.25, 12).rotateZ(Math.PI / 2 - 0.42).translate(wheelX + 0.13, sy, wheelZ - 0.05),
    box(0.012, 0.3, 0.13, dash[3] - dash[0] / 2 - 0.02, 0, dash[5] + dash[2] / 2 + 0.02),
  ], { ao: 0.9, single: true });
}

// ── wheel (one, reused four times) ──
{
  const R = C.WHEEL.radius, W = C.WHEEL.width / 2, rim = C.WHEEL.rim;
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // y is the axle here; +y faces outwards. Turned to the car's y in the engine.
  const wall = R - rim, up = (t) => rim + wall * t;
  add("tyre", "tyre", [lathe([
    [rim - 0.012, -W * 0.8], [rim + 0.02, -W * 0.97], [R - 0.055, -W], [R - 0.018, -W * 0.93], [R - 0.003, -W * 0.78],
    [R, -W * 0.6], [R, -W * 0.36], [R - 0.009, -W * 0.34], [R - 0.009, -W * 0.28], [R, -W * 0.26], [R, -W * 0.04],
    [R - 0.009, -W * 0.02], [R - 0.009, W * 0.04], [R, W * 0.06], [R, W * 0.28], [R - 0.009, W * 0.3], [R - 0.009, W * 0.36], [R, W * 0.38],
    [R, W * 0.6], [R - 0.002, W * 0.74], [R - 0.008, W * 0.85], [R - 0.0135, W * 0.905], [R - 0.0165, W * 0.9], [R - 0.0195, W * 0.935], [R - 0.03, W * 0.972],
    [up(0.6), W * 0.996], [up(0.56), W * 1.0], [up(0.55), W * 1.007], [up(0.535), W * 1.007], [up(0.525), W * 0.999], [up(0.34), W * 0.985],
    [up(0.33), W * 0.992], [up(0.315), W * 0.992], [up(0.305), W * 0.982], [up(0.16), W * 0.955], [up(0.1), W * 0.955], [up(0.05), W * 0.92], [rim - 0.012, W * 0.86],
  ], 88)], { ao: 1 });
  // The face: pairs of spokes between a turned rim and a drilled hub, each a section swept outwards, so every edge is clean and every ring is round.
  const { count: n = 7, spread = [0.028, 0.088], width = [0.022, 0.013], dish = 0.03, tone = "two", bow = 0 } = C.WHEEL.spokes ?? {};
  const face = (r) => W - 0.013 - dish * (1 - M.smoothstep(0.03, rim + 0.03, r)) - bow * Math.sin(Math.PI * M.clamp((r - 0.07) / (rim - 0.09), 0, 1));
  const bright = tone === "dark" ? "rim-dark" : "rim", pocket = tone === "silver" ? "rim" : "rim-dark";
  const lip = W * 0.86 + 0.008, inner = rim - 0.0185, hub = 0.0745, top = face(0) + 0.002;
  const faces = [], sides = [];
  const strip = (rows) => {
    const g = new THREE.BufferGeometry(), c = rows[0].length, idx = [];
    for (let i = 0; i + 1 < rows.length; i++) for (let k = 0; k + 1 < c; k++) { const o = i * c + k; idx.push(o, o + 1, o + c, o + 1, o + c + 1, o + c); }
    g.setAttribute("position", new THREE.Float32BufferAttribute(rows.flat(2), 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  };
  /** Rounded corners where a spoke meets the hub and the rim. */
  const flare = (d, size) => { const u = M.clamp(1 - d / size, 0, 1); return size * 0.85 * (1 - Math.sqrt(1 - u * u * 0.98)); };
  const near = [0, 0.0007, 0.002, 0.0045, 0.0085, 0.014], mid = 6;
  const stations = [hub - 0.012, ...near.map((d) => hub + d), ...Array.from({ length: mid }, (_, i) => hub + 0.014 + ((inner - hub - 0.028) * (i + 1)) / (mid + 1)), ...near.map((d) => inner - d).reverse(), inner + 0.003];
  const crown = tone === "two" ? 0 : 0.0025;
  for (let i = 0; i < n; i++) for (const s of spread[0] + spread[1] < 0.006 ? [0] : [-1, 1]) {
    const turn = (i * 2 * Math.PI) / n, section = stations.map((r) => {
      const t = M.clamp((r - 0.05) / (rim - 0.062), 0, 1.1), y = face(r), deep = 0.04 + 0.014 * (1 - t);
      const half = width[0] + (width[1] - width[0]) * t + flare(r - hub, 0.012) + flare(inner - r, 0.014), off = s * (spread[0] + (spread[1] - spread[0]) * t);
      const at = (u, h) => { const o = off + u, along = Math.sqrt(Math.max(0, r * r - o * o)); return [along * Math.cos(turn) - o * Math.sin(turn), h, along * Math.sin(turn) + o * Math.cos(turn)]; };
      const flat = half - 0.0034, edge = (e) => [[flat, 0], [half - 0.001, 0.001], [half, 0.0036]].map(([u, d]) => at(e * u, y - crown - d));
      return {
        face: (crown ? [-1, -0.5, 0, 0.5, 1] : [-1, 1]).map((u) => at(u * flat, y - crown * u * u)),
        // The flanks lean out, like a casting.
        left: [at(-half - deep * 0.3, y - deep), at(-half, y - crown - 0.0036)], right: [at(half, y - crown - 0.0036), at(half + deep * 0.3, y - deep)],
        bevelL: edge(-1).reverse(), bevelR: edge(1),
      };
    });
    faces.push(strip(section.map((q) => q.face)));
    for (const k of ["left", "bevelL", "bevelR", "right"]) sides.push(strip(section.map((q) => q[k])));
  }
  // The rim: a flat flange, then the drop into the barrel.
  faces.push(lathe([[rim + 0.002, lip - 0.014], [rim + 0.0022, lip - 0.005], [rim + 0.0005, lip - 0.001], [rim - 0.003, lip], [rim - 0.0125, lip - 0.0005], [rim - 0.0155, lip - 0.0025]], 96));
  sides.push(lathe([[rim - 0.0155, lip - 0.0025], [rim - 0.0175, lip - 0.0065], [inner - 0.0005, lip - 0.02], [rim - 0.0205, lip - 0.075]], 96));
  // The hub, with a hole for the cap and five for the nuts.
  const bolts = Array.from({ length: 5 }, (_, i) => (i * 2 * Math.PI) / 5 + Math.PI / n);
  const plate = new THREE.Shape().absarc(0, 0, hub - 0.004, 0, Math.PI * 2);
  for (const [x, y, r] of [[0, 0, 0.0305], ...bolts.map((a) => [0.056 * Math.cos(a), 0.056 * Math.sin(a), 0.0122])]) plate.holes.push(new THREE.Path().absarc(x, y, r, 0, Math.PI * 2, true));
  faces.push(new THREE.ShapeGeometry(plate, 20).rotateX(-Math.PI / 2).translate(0, top, 0));
  sides.push(lathe([[hub + 0.004, top - 0.045], [hub, top - 0.005], [hub - 0.0015, top - 0.0012], [hub - 0.004, top]], 48));
  for (const a of bolts) sides.push(lathe([[0.0122, top], [0.0116, top - 0.02], [0, top - 0.02]], 16).translate(0.056 * Math.cos(a), 0, -0.056 * Math.sin(a)));
  const open = (x, y, z) => M.clamp(1.05 - Math.max(0, face(Math.hypot(x, z)) - 0.003 - y) * 17, 0.2, 1);
  add("rim-face", bright, faces, { ao: open });
  add("rim-side", pocket, sides, { ao: open });
  add("rim-barrel", "rim-dark", [lathe([[rim - 0.002, W * 0.88], [rim - 0.02, W * 0.8], [rim - 0.026, W * 0.5], [rim - 0.034, 0], [rim - 0.034, -W * 0.7]], 56)], { ao: 0.5 });
  add("rim-cap", "rim-dark", [lathe([[0.0305, top - 0.006], [0.0302, top + 0.002], [0.029, top + 0.0038], [0.027, top + 0.0044], [0.024, top + 0.0045], [0, top + 0.0045]].reverse(), 32)], { ao: 1 });
  const nuts = [];
  for (const a of bolts) nuts.push(new THREE.CylinderGeometry(0.0085, 0.0092, 0.014, 6).translate(0.056, top - 0.016, 0).rotateY(a));
  add("nuts", "chrome", nuts, { ao: 0.7 });
  // Brakes, sized to the rim.
  const d = rim - 0.052;
  add("disc", "disc", [lathe([[d - 0.075, -0.002], [d - 0.002, -0.002], [d, -0.004], [d, -0.028], [d - 0.075, -0.028]].reverse(), 64), lathe([[0, 0.03], [0.075, 0.03], [d - 0.078, 0.016], [d - 0.075, -0.002]].reverse(), 40)], { ao: 0.75 });
  const pad = solid((x, y, z) => {
    const r = Math.hypot(x, z), a = Math.atan2(z, x);
    return M.smax(M.smax(Math.abs(r - (d - 0.026)) - 0.042, (Math.abs(a - 0.85) - 0.5) * d * 0.9, 0.012), Math.abs(y + 0.012) - 0.034 - 0.006 * Math.cos((a - 0.85) * 3), 0.01);
  }, [-0.02, -0.07, -0.02], [rim, 0.04, rim], 6);
  add("caliper", "caliper", [pad], { ao: 0.9 });
  // Closed at the back, so nothing shines through from under the car.
  add("wheel-back", "well", [lathe([[0, -0.034], [d - 0.07, -0.034], [rim - 0.034, -W * 0.7]].reverse(), 40), lathe([[0, -W * 0.72], [rim, -W * 0.74], [rim, -W * 0.8]], 40)], { ao: 0.6 });
}
const WHEEL_PARTS = new Set(["tyre", "rim-face", "rim-side", "rim-barrel", "rim-cap", "nuts", "disc", "caliper", "wheel-back"]);

// ── simplify, compress, write ──
let tris = 0;
for (const m of meshes) {
  const P = new Float32Array(m.position), n = P.length / 3;
  let index = new Uint32Array(m.index);
  const surface = m.edge.some((e) => e < REACH * 0.99);
  if (surface && index.length > 600) {
    const A = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { A.set([m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2], Math.min(m.edge[i], 0.03) * 20], i * 4); }
    // Paint, glass and lamps draw lines from the border distance, so it must survive. Paint also mirrors the lamps: a normal that is a little off shows as a dent.
    const strict = m.material === "paint" || m.material === "glass" || m.material === "lamp-rear";
    const [si, err] = MeshoptSimplifier.simplifyWithAttributes(index, P, 3, A, 4, m.material === "paint" ? [0.2, 0.2, 0.2, 0.25] : strict ? [0.05, 0.05, 0.05, 0.25] : [0.05, 0.05, 0.05, 0.08], null, 0, strict ? 0.00028 : 0.0012, ["ErrorAbsolute"]);
    index = si; m.err = err;
  }
  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true);
  const pick = (src, w) => { const d = new Float32Array(unique * w); for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < w; k++) d[remap[i] * w + k] = src[i * w + k]; return d; };
  Object.assign(m, { index, position: pick(m.position, 3), normal: pick(m.normal, 3), edge: pick(m.edge, 1), ao: pick(m.ao, 1), count: unique });
  // Traced last, for the points that are left.
  for (let i = 0; i < unique; i++) if (Number.isNaN(m.ao[i])) m.ao[i] = Math.max(surface ? 0 : 0.2, occlusion([...m.position.subarray(i * 3, i * 3 + 3)], [...m.normal.subarray(i * 3, i * 3 + 3)]));
  tris += index.length / 3;
}
log("half-model triangles", tris);
const shade = floorShade();
log("floor shade");

const SCALE = 3; // int16 positions cover ±3 m, i.e. about 0.1 mm steps
const json = { asset: { version: "2.0", generator: "ABK ppf-3d", copyright: "ABK Trading & Service. Original unbranded model." }, extensionsUsed: ["KHR_mesh_quantization", "EXT_meshopt_compression"], extensionsRequired: ["KHR_mesh_quantization", "EXT_meshopt_compression"], scene: 0, scenes: [{ nodes: [], extras: { car: { ...C.SPEC, axles: C.AXLES, wheelZ: C.WHEEL.z, track: C.WHEEL.track, tyre: [C.WHEEL.radius, C.WHEEL.rim], shade } } }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }] };
const chunks = [];
let size = 0, fallback = 0;
const pad = (n) => (4 - (n % 4)) % 4;
function view(data, count, stride, mode, target) {
  const raw = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  const enc = MeshoptEncoder.encodeGltfBuffer(raw, count, stride, mode);
  json.bufferViews.push({ buffer: 1, byteOffset: fallback, byteLength: count * stride, ...(mode === "ATTRIBUTES" ? { byteStride: stride } : {}), target, extensions: { EXT_meshopt_compression: { buffer: 0, byteOffset: size, byteLength: enc.length, byteStride: stride, mode, count } } });
  chunks.push(enc, new Uint8Array(pad(enc.length)));
  size += enc.length + pad(enc.length);
  fallback += count * stride + pad(count * stride);
  return json.bufferViews.length - 1;
}
const materials = [...new Set(meshes.map((m) => m.material))];
json.materials = materials.map((name) => ({ name }));
for (const m of meshes) {
  const pos = new Int16Array(m.count * 4), nor = new Int16Array(m.count * 4), extra = new Uint8Array(m.count * 4);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.count; i++) {
    for (let k = 0; k < 3; k++) {
      // The two halves overlap by a third of a millimetre, so no light shows between them.
      const seam = k === 1 && m.position[i * 3 + 1] === 0 && !m.single && !WHEEL_PARTS.has(m.name);
      const q = seam ? -4 : Math.round((m.position[i * 3 + k] / SCALE) * 32767);
      pos[i * 4 + k] = q; lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q);
      nor[i * 4 + k] = Math.round(M.clamp(m.normal[i * 3 + k], -1, 1) * 32767);
    }
    extra[i * 4] = Math.round(M.clamp(m.edge[i] / REACH, 0, 1) * 255);
    extra[i * 4 + 1] = Math.round(M.clamp(m.ao[i], 0, 1) * 255);
  }
  const acc = (o) => json.accessors.push(o) - 1;
  const attributes = {
    POSITION: acc({ bufferView: view(pos, m.count, 8, "ATTRIBUTES", 34962), componentType: 5122, normalized: true, count: m.count, type: "VEC3", min: lo, max: hi }),
    NORMAL: acc({ bufferView: view(nor, m.count, 8, "ATTRIBUTES", 34962), componentType: 5122, normalized: true, count: m.count, type: "VEC3" }),
    _SURFACE: acc({ bufferView: view(extra, m.count, 4, "ATTRIBUTES", 34962), componentType: 5121, normalized: true, count: m.count, type: "VEC2" }),
  };
  const small = m.count < 65536;
  const idx = small ? new Uint16Array(m.index) : m.index;
  const indices = acc({ bufferView: view(idx, idx.length, small ? 2 : 4, "TRIANGLES", 34963), componentType: small ? 5123 : 5125, count: idx.length, type: "SCALAR" });
  json.meshes.push({ name: m.name, primitives: [{ attributes, indices, material: materials.indexOf(m.material) }] });
  json.nodes.push({ name: m.name, mesh: json.meshes.length - 1, scale: [SCALE, SCALE, SCALE], extras: { group: WHEEL_PARTS.has(m.name) ? "wheel" : "body", ...(m.single ? { single: true } : {}) } });
  json.scenes[0].nodes.push(json.nodes.length - 1);
}
json.buffers[0].byteLength = size;
json.buffers[1].byteLength = fallback;
let text = Buffer.from(JSON.stringify(json));
text = Buffer.concat([text, Buffer.alloc(pad(text.length), 32)]);
const bin = Buffer.concat(chunks);
const head = Buffer.alloc(20);
head.writeUInt32LE(0x46546c67, 0); head.writeUInt32LE(2, 4); head.writeUInt32LE(20 + text.length + 8 + bin.length, 8);
head.writeUInt32LE(text.length, 12); head.writeUInt32LE(0x4e4f534a, 16);
const bh = Buffer.alloc(8); bh.writeUInt32LE(bin.length, 0); bh.writeUInt32LE(0x004e4942, 4);
const glb = Buffer.concat([head, text, bh, bin]);
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, glb);
const full = meshes.reduce((s, m) => s + (m.index.length / 3) * (WHEEL_PARTS.has(m.name) ? 4 : m.single ? 1 : 2), 0);
log("wrote", out, (glb.length / 1024).toFixed(0) + " KB;", full, "triangles on screen");
for (const m of meshes) console.log(" ", m.name.padEnd(16), m.material.padEnd(12), m.index.length / 3);
