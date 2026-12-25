/**
 * Builds public/ppf/3d/<car>.glb from <car>.mjs.
 *   node scripts/ppf-3d/build.mjs <car> [cell size in mm] [output]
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
const cellMm = Number(process.argv[3] ?? 11);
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
const sceneD = (x, y, z) => Math.min(C.body(x, y, z), wheelD(x, y, z), z);
function occlusion(p, n) {
  let o = 0, w = 0;
  for (const [s, k] of [[0.02, 1], [0.05, 0.9], [0.11, 0.8], [0.22, 0.6], [0.42, 0.45]]) {
    const d = sceneD(p[0] + n[0] * s, p[1] + n[1] * s, p[2] + n[2] * s);
    o += k * M.clamp((s - d) / s, 0, 1);
    w += k;
  }
  return M.clamp(1 - 1.25 * (o / w), 0.08, 1);
}
const unit = (g) => {
  const l = Math.hypot(...g) || 1;
  return g.map((v) => v / l);
};

const REACH = 0.06;
function addSurface(f, label, box, h, materialOf, ratio = 1) {
  const net = M.polygonise(f, { ...box, h: h / 1000, half: true });
  log("cells", net.P.length, "triangles", net.T.length);
  const { P, parts, segments } = M.cutByLabel(net, f, label);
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
        ao.push(occlusion(p, unit(g)));
      }
      index.push(n);
    }
    meshes.push({ name, material, position, normal, edge, ao, index, ratio });
  }
}

const paint = new Set(C.PAINT);
addSurface(C.body, C.label, C.BOX, cellMm, (n) =>
  paint.has(n) ? "paint" : n.startsWith("glass") ? "glass" : n === "lamp-rear" ? "lamp-rear" : n === "plate" ? "metal" : n === "well" ? "well" : n.startsWith("bright") ? "silver" : "trim");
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
  const lab = (x, y, z) => (x < cx - mx + 0.026 ? "mirror-glass" : z < cz - mz + 0.03 ? "mirror-base" : "mirrors");
  const saved = meshes.length;
  const net = M.polygonise(f, { min: [cx - 0.12, cy - 0.17, cz - 0.13], max: [cx + 0.12, cy + 0.17, cz + 0.13], h: 0.009 });
  const { P, parts, segments } = M.cutByLabel(net, f, lab);
  const border = M.borderDistance(P, segments, REACH);
  for (const [name, idx] of parts) {
    const map = new Map();
    const m = { name, material: name === "mirrors" ? "paint" : name === "mirror-glass" ? "chrome" : "trim", position: [], normal: [], edge: [], ao: [], index: [], ratio: 1 };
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
const add = (name, material, geometries, ao = 1) => {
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
    name, material, position: P, normal: N, index, ratio: 1,
    edge: new Array(count).fill(REACH),
    ao: Array.from({ length: count }, (_, i) => (typeof ao === "function" ? ao(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]) : ao)),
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
/** A thin bar that follows the nose or the tail across the car (only the y >= 0 half). */
function crossBar({ z, half, to, from = 0, depth = 0.02, thick = 0.02, rear = false, steps = 28 }) {
  const pos = [], idx = [];
  const s = rear ? -1 : 1;
  const height = typeof z === "function" ? z : () => z;
  for (let i = 0; i <= steps; i++) {
    const y = from + ((to - from) * i) / steps;
    const h = height(y);
    const x = (rear ? rearX(y, h) : frontX(y, h)) - s * depth;
    pos.push([x, y, h - half], [x + s * thick * 0.35, y, h - half * 0.4], [x + s * thick * 0.35, y, h + half * 0.4], [x, y, h + half], [x - s * thick, y, h + half], [x - s * thick, y, h - half]);
  }
  for (let i = 0; i < steps; i++) for (let k = 0; k < 6; k++) {
    const a = i * 6 + k, b = i * 6 + ((k + 1) % 6), c = a + 6, d = b + 6;
    idx.push(...(rear ? [a, b, d, a, d, c] : [a, d, b, a, c, d]));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos.flat(), 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}
const box = (w, d, h, x, y, z) => new THREE.BoxGeometry(w, d, h).translate(x, y, z);
/** Lamp blocks set behind the lens, turned to face the way the nose faces there. */
function projectors(list, { size = [0.05, 0.066, 0.056], lens = 0.019, depth = 0.045 } = {}) {
  const housings = [], optics = [];
  for (const [y, z] of list) {
    const x = frontX(y, z) - depth;
    const yaw = Math.atan2(frontX(y - 0.03, z) - frontX(y + 0.03, z), 0.06);
    housings.push(new THREE.BoxGeometry(...size).rotateZ(yaw).translate(x, y, z));
    optics.push(new THREE.CylinderGeometry(lens, lens, 0.012, 20).rotateZ(Math.PI / 2).translate(size[0] * 0.6, 0, 0).rotateZ(yaw).translate(x, y, z));
  }
  add("lamp-housing", "satin", housings);
  add("lamp-optic", "optic", optics);
}
function handles(xs, z, material = "handle") {
  const list = [];
  for (const x of xs) {
    const h = typeof z === "function" ? z(x) : z;
    const y = sideY(x, h);
    list.push(new THREE.CapsuleGeometry(0.0115, 0.15, 6, 12).rotateZ(Math.PI / 2).scale(1, 0.8, 1.05).translate(x, y + 0.02, h), ...[-0.07, 0.07].map((o) => box(0.018, 0.03, 0.018, x + o, y + 0.007, h)));
  }
  add("handles", material, list);
}
function plates() {
  add("plate-front", "plate-blank", [box(0.012, 0.26, 0.112, frontX(0, C.SPEC.plates[0]) + 0.006, 0.13, C.SPEC.plates[0])]);
  add("plate-rear", "plate-blank", [box(0.012, 0.26, 0.112, march((x) => C.body(x, 0, C.SPEC.plates[1]), -2.98, 0.001, -1) - 0.008, 0.13, C.SPEC.plates[1])]);
}
C.fittings({ THREE, M, add, tube, box, crossBar, projectors, handles, plates, frontX, rearX, roofZ, sideY });

// ── interior: enough shape to read through tinted glass ──
{
  const soft = (hx, hy, hz, r, x, y, z, tilt = 0) => {
    const net = M.polygonise((a, b, c) => M.rbox3(a, b, c, hx, hy, hz, r), { min: [-hx - 0.05, -hy - 0.05, -hz - 0.05], max: [hx + 0.05, hy + 0.05, hz + 0.05], h: 0.045 });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(net.P.flat(), 3));
    g.setIndex(net.T.flat());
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
    box(...dash), box(...floor), box(...bulkhead),
  ]);
}

// ── wheel (one, reused four times) ──
{
  const R = C.WHEEL.radius, W = C.WHEEL.width / 2, rim = C.WHEEL.rim;
  const lathe = (pts, seg) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  // y is the axle here; +y faces outwards. Turned to the car's y at the end.
  const tyre = lathe([
    [rim - 0.012, -W * 0.8], [rim + 0.02, -W * 0.98], [R - 0.055, -W], [R - 0.018, -W * 0.93], [R - 0.003, -W * 0.78],
    [R, -W * 0.6], [R, -W * 0.36], [R - 0.009, -W * 0.34], [R - 0.009, -W * 0.28], [R, -W * 0.26], [R, -W * 0.04],
    [R - 0.009, -W * 0.02], [R - 0.009, W * 0.04], [R, W * 0.06], [R, W * 0.28], [R - 0.009, W * 0.3], [R - 0.009, W * 0.36], [R, W * 0.38],
    [R, W * 0.6], [R - 0.003, W * 0.78], [R - 0.018, W * 0.93], [R - 0.055, W], [rim + 0.02, W * 0.98], [rim - 0.002, W * 0.86], [rim - 0.012, W * 0.8],
  ], 72);
  add("tyre", "tyre", [tyre]);
  const barrel = lathe([[rim, W * 0.88], [rim - 0.012, W * 0.93], [rim - 0.024, W * 0.86], [rim - 0.03, W * 0.6], [rim - 0.045, 0], [rim - 0.04, -W * 0.8]], 64);
  const spokes = [];
  const { count: n = 7, spread = [0.028, 0.088], width: [w0, w1] = [0.022, 0.013], dish = 0.03 } = C.WHEEL.spokes ?? {};
  for (let i = 0; i < n; i++) {
    for (const side of [-1, 1]) {
      const s = new THREE.Shape();
      const a = side * spread[0], b = side * spread[1];
      s.moveTo(0.05, a - w0); s.lineTo(rim - 0.012, b - w1); s.lineTo(rim - 0.012, b + w1); s.lineTo(0.05, a + w0); s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.008, bevelSegments: 2, steps: 1 });
      // Shape lies in x-y with depth on z; lay it on the wheel face, dished inwards at the hub.
      const p = g.attributes.position;
      for (let k = 0; k < p.count; k++) p.setZ(k, p.getZ(k) + 0.075 + W - 0.1425 + dish * M.smoothstep(0.05, rim - 0.025, p.getX(k)));
      g.computeVertexNormals();
      spokes.push(g.rotateX(-Math.PI / 2).rotateY((i * 2 * Math.PI) / n));
    }
  }
  const hub = lathe([[0, 0.128], [0.03, 0.127], [0.036, 0.121], [0.04, 0.108], [0.078, 0.106], [0.086, 0.098], [0.086, 0.05]].map(([r, y]) => [r, y + W - 0.1425]), 40);
  add("rim", "rim", [barrel, ...spokes, hub]);
  const nuts = [];
  for (let i = 0; i < 6; i++) nuts.push(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 6).translate(0.059, 0.112 + W - 0.1425, 0).rotateY((i * Math.PI) / 3));
  add("nuts", "satin", nuts);
  add("disc", "disc", [lathe([[0.1, 0.012], [0.195, 0.012], [0.195, -0.014], [0.1, -0.014]], 48), lathe([[0, 0.05], [0.098, 0.05], [0.1, 0.012]], 32)]);
  {
    const s = new THREE.Shape();
    s.absarc(0, 0, 0.222, 0.35, 1.35, false); s.absarc(0, 0, 0.13, 1.35, 0.35, true); s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.07, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 10 });
    add("caliper", "caliper", [g.translate(0, 0, -0.03).rotateX(-Math.PI / 2)]);
  }
  add("wheel-back", "well", [lathe([[0, -0.03], [rim - 0.04, -0.03]], 32)]);
}
const WHEEL_PARTS = new Set(["tyre", "rim", "nuts", "disc", "caliper", "wheel-back"]);

// ── simplify, compress, write ──
let tris = 0;
for (const m of meshes) {
  const P = new Float32Array(m.position), n = P.length / 3;
  let index = new Uint32Array(m.index);
  const surface = m.edge.some((e) => e < REACH * 0.99);
  if (surface && index.length > 600 && m.material !== "lens") {
    const A = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { A.set([m.normal[i * 3], m.normal[i * 3 + 1], m.normal[i * 3 + 2], Math.min(m.edge[i], 0.03) * 20], i * 4); }
    // Paint, glass and lamps draw lines from the border distance, so it must survive.
    const strict = m.material === "paint" || m.material === "glass" || m.material === "lamp-rear";
    const [si, err] = MeshoptSimplifier.simplifyWithAttributes(index, P, 3, A, 4, strict ? [0.05, 0.05, 0.05, 0.25] : [0.05, 0.05, 0.05, 0.08], null, 0, strict ? 0.00028 : 0.0012, ["ErrorAbsolute"]);
    index = si; m.err = err;
  }
  const [remap, unique] = MeshoptEncoder.reorderMesh(index, true, true);
  const pick = (src, w) => { const d = new Float32Array(unique * w); for (let i = 0; i < n; i++) if (remap[i] !== 0xffffffff) for (let k = 0; k < w; k++) d[remap[i] * w + k] = src[i * w + k]; return d; };
  Object.assign(m, { index, position: pick(m.position, 3), normal: pick(m.normal, 3), edge: pick(m.edge, 1), ao: pick(m.ao, 1), count: unique });
  tris += index.length / 3;
}
log("half-model triangles", tris);

const SCALE = 3; // int16 positions cover ±3 m, i.e. about 0.1 mm steps
const json = { asset: { version: "2.0", generator: "ABK ppf-3d", copyright: "ABK Trading & Service. Original unbranded model." }, extensionsUsed: ["KHR_mesh_quantization", "EXT_meshopt_compression"], extensionsRequired: ["KHR_mesh_quantization", "EXT_meshopt_compression"], scene: 0, scenes: [{ nodes: [], extras: { car: { ...C.SPEC, axles: C.AXLES, wheelZ: C.WHEEL.z, track: C.WHEEL.track } } }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }, { byteLength: 0, extensions: { EXT_meshopt_compression: { fallback: true } } }] };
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
  const pos = new Int16Array(m.count * 4), nor = new Int8Array(m.count * 4), extra = new Uint8Array(m.count * 4);
  const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
  for (let i = 0; i < m.count; i++) {
    for (let k = 0; k < 3; k++) {
      const q = Math.round((m.position[i * 3 + k] / SCALE) * 32767);
      pos[i * 4 + k] = q; lo[k] = Math.min(lo[k], q); hi[k] = Math.max(hi[k], q);
      nor[i * 4 + k] = Math.round(M.clamp(m.normal[i * 3 + k], -1, 1) * 127);
    }
    extra[i * 4] = Math.round(M.clamp(m.edge[i] / REACH, 0, 1) * 255);
    extra[i * 4 + 1] = Math.round(M.clamp(m.ao[i], 0, 1) * 255);
  }
  const acc = (o) => json.accessors.push(o) - 1;
  const attributes = {
    POSITION: acc({ bufferView: view(pos, m.count, 8, "ATTRIBUTES", 34962), componentType: 5122, normalized: true, count: m.count, type: "VEC3", min: lo, max: hi }),
    NORMAL: acc({ bufferView: view(nor, m.count, 4, "ATTRIBUTES", 34962), componentType: 5120, normalized: true, count: m.count, type: "VEC3" }),
    _SURFACE: acc({ bufferView: view(extra, m.count, 4, "ATTRIBUTES", 34962), componentType: 5121, normalized: true, count: m.count, type: "VEC2" }),
  };
  const small = m.count < 65536;
  const idx = small ? new Uint16Array(m.index) : m.index;
  const indices = acc({ bufferView: view(idx, idx.length, small ? 2 : 4, "TRIANGLES", 34963), componentType: small ? 5123 : 5125, count: idx.length, type: "SCALAR" });
  json.meshes.push({ name: m.name, primitives: [{ attributes, indices, material: materials.indexOf(m.material) }] });
  json.nodes.push({ name: m.name, mesh: json.meshes.length - 1, scale: [SCALE, SCALE, SCALE], extras: { group: WHEEL_PARTS.has(m.name) ? "wheel" : "body" } });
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
const full = meshes.reduce((s, m) => s + (m.index.length / 3) * (WHEEL_PARTS.has(m.name) ? 4 : 2), 0);
log("wrote", out, (glb.length / 1024).toFixed(0) + " KB;", full, "triangles on screen");
for (const m of meshes) console.log(" ", m.name.padEnd(16), m.material.padEnd(12), m.index.length / 3);
