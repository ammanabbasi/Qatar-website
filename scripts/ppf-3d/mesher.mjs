/**
 * Small modelling kit for the PPF studio's unbranded cars.
 *
 * A car is described as one smooth implicit function (negative inside), turned
 * into triangles here, and then cut along real panel gaps so every film panel
 * is its own mesh. No third-party model data is involved.
 */

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** Steps and blends keep their curvature continuous: polished paint shows every place where it jumps. */
export const smoothstep = (a, b, v) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
/** Smooth maximum: an intersection with a rounded edge of about k. */
export const smax = (a, b, k) => {
  const h = 1 - Math.abs(a - b) / (1.5 * k);
  return h > 0 ? Math.max(a, b) + (h * h * h * k) / 4 : Math.max(a, b);
};
export const smin = (a, b, k) => -smax(-a, -b, k);
export const pnorm = (a, b, p) => Math.pow(Math.pow(Math.abs(a), p) + Math.pow(Math.abs(b), p), 1 / p);

/** Signed distance to a rounded rectangle centred on (cx, cy). */
export function rbox2(x, y, cx, cy, hx, hy, r) {
  const qx = Math.abs(x - cx) - hx + r;
  const qy = Math.abs(y - cy) - hy + r;
  return Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - r;
}
export function rbox3(x, y, z, hx, hy, hz, r) {
  const a = Math.abs(x) - hx + r;
  const b = Math.abs(y) - hy + r;
  const c = Math.abs(z) - hz + r;
  return Math.min(Math.max(a, b, c), 0) + Math.hypot(Math.max(a, 0), Math.max(b, 0), Math.max(c, 0)) - r;
}
/** Signed distance to a polygon (negative inside). */
export function polygon2(px, py, pts) {
  let d = Infinity;
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [ax, ay] = pts[i];
    const [bx, by] = pts[j];
    const ex = bx - ax;
    const ey = by - ay;
    const wx = px - ax;
    const wy = py - ay;
    const t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey), 0, 1);
    d = Math.min(d, Math.hypot(wx - ex * t, wy - ey * t));
    if (ay > py !== by > py && px < ((bx - ax) * (py - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside ? -d : d;
}

export function gradient(f, x, y, z, e = 0.002) {
  return [
    (f(x + e, y, z) - f(x - e, y, z)) / (2 * e),
    (f(x, y + e, z) - f(x, y - e, z)) / (2 * e),
    (f(x, y, z + e) - f(x, y, z - e)) / (2 * e),
  ];
}
function project(f, p, keepY) {
  for (let i = 0; i < 4; i++) {
    const v = f(p[0], p[1], p[2]);
    if (Math.abs(v) < 1e-5) break;
    const g = gradient(f, p[0], p[1], p[2]);
    if (keepY) g[1] = 0;
    const l = g[0] * g[0] + g[1] * g[1] + g[2] * g[2] || 1;
    const s = clamp(v / l, -0.012, 0.012);
    p[0] -= g[0] * s;
    p[1] -= g[1] * s;
    p[2] -= g[2] * s;
  }
  return p;
}

/**
 * Surface nets over a box. With `half`, f must be symmetric in y and only the
 * y >= 0 side is returned, meeting exactly at y = 0.
 */
export function polygonise(f, { min, max, h, half = false }) {
  const y0 = half ? -h / 2 : min[1];
  const nx = Math.ceil((max[0] - min[0]) / h) + 1;
  const ny = Math.ceil((max[1] - y0) / h) + 1;
  const nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const at = (i, j, k) => i + nx * (j + ny * k);
  const val = new Float32Array(nx * ny * nz).fill(NaN);
  const X = (i) => min[0] + i * h;
  const Y = (j) => y0 + j * h;
  const Z = (k) => min[2] + k * h;
  const value = (i, j, k) => {
    const n = at(i, j, k);
    let v = val[n];
    if (v !== v) v = val[n] = f(X(i), Y(j), Z(k));
    return v;
  };
  const cell = new Int32Array(nx * ny * nz).fill(-1);
  const P = [];
  const B = 5;
  // Room for shapes whose value changes up to four times faster than the distance: a skipped block is a hole.
  const reach = h * B * 0.87 * 4;
  const cells = [];
  for (let bk = 0; bk < nz - 1; bk += B)
    for (let bj = 0; bj < ny - 1; bj += B)
      for (let bi = 0; bi < nx - 1; bi += B) {
        const c = f(X(bi + B / 2), Y(bj + B / 2), Z(bk + B / 2));
        if (Math.abs(c) > reach) continue;
        for (let k = bk; k < Math.min(bk + B, nz - 1); k++)
          for (let j = bj; j < Math.min(bj + B, ny - 1); j++)
            for (let i = bi; i < Math.min(bi + B, nx - 1); i++) {
              let sx = 0, sy = 0, sz = 0, n = 0;
              const v = [];
              for (let q = 0; q < 8; q++) v.push(value(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2)));
              for (let a = 0; a < 8; a++)
                for (let ax = 1; ax < 8; ax <<= 1) {
                  if (a & ax) continue;
                  const b = a | ax;
                  if (v[a] < 0 === v[b] < 0) continue;
                  const t = v[a] / (v[a] - v[b]);
                  sx += (a & 1) + (ax === 1 ? t : 0);
                  sy += ((a >> 1) & 1) + (ax === 2 ? t : 0);
                  sz += (a >> 2) + (ax === 4 ? t : 0);
                  n++;
                }
              if (!n) continue;
              const p = [X(i) + (sx / n) * h, Y(j) + (sy / n) * h, Z(k) + (sz / n) * h];
              const mid = half && j === 0;
              if (mid) p[1] = 0;
              project(f, p, mid);
              cell[at(i, j, k)] = P.length;
              P.push(p);
              cells.push([i, j, k]);
            }
      }
  const T = [];
  const quad = (a, b, c, d, flip) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    // Split along the shorter diagonal for a calmer surface.
    const len = (m, n) => (P[m][0] - P[n][0]) ** 2 + (P[m][1] - P[n][1]) ** 2 + (P[m][2] - P[n][2]) ** 2;
    const tris = len(a, c) <= len(b, d) ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
    for (const t of tris) T.push(flip ? [t[0], t[2], t[1]] : t);
  };
  for (const [i, j, k] of cells) {
    const v0 = value(i, j, k) < 0;
    if (j > 0 && k > 0 && v0 !== value(i + 1, j, k) < 0)
      quad(cell[at(i, j - 1, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i, j - 1, k)], !v0);
    if (i > 0 && k > 0 && v0 !== value(i, j + 1, k) < 0)
      quad(cell[at(i - 1, j, k - 1)], cell[at(i, j, k - 1)], cell[at(i, j, k)], cell[at(i - 1, j, k)], v0);
    if (i > 0 && j > 0 && v0 !== value(i, j, k + 1) < 0)
      quad(cell[at(i - 1, j - 1, k)], cell[at(i, j - 1, k)], cell[at(i, j, k)], cell[at(i - 1, j, k)], !v0);
  }
  return { P, T };
}

/**
 * Cuts the triangles along the borders between labels, so each panel ends in
 * a clean line instead of a zigzag. Returns one mesh per label plus the border
 * segments used for the gap distance. A speck of one of the `panels` caught
 * inside others joins the panel around it.
 */
export function cutByLabel({ P, T }, f, label, panels) {
  const L = P.map((p) => label(p[0], p[1], p[2]));
  if (panels) absorbSpecks(L, T, panels);
  const out = new Map();
  const segments = [];
  const cuts = new Map();
  const push = (l, a, b, c) => {
    if (!out.has(l)) out.set(l, []);
    out.get(l).push(a, b, c);
  };
  const cut = (a, b) => {
    const key = a < b ? a * 4194304 + b : b * 4194304 + a;
    let v = cuts.get(key);
    if (v !== undefined) return v;
    const pa = P[a], pb = P[b];
    let lo = 0, hi = 1;
    for (let i = 0; i < 12; i++) {
      const m = (lo + hi) / 2;
      const l = label(pa[0] + (pb[0] - pa[0]) * m, pa[1] + (pb[1] - pa[1]) * m, pa[2] + (pb[2] - pa[2]) * m);
      if (l === L[a]) lo = m; else hi = m;
    }
    const t = clamp((lo + hi) / 2, 0.02, 0.98);
    const p = [0, 1, 2].map((i) => pa[i] + (pb[i] - pa[i]) * t);
    const mid = pa[1] === 0 && pb[1] === 0;
    project(f, p, mid);
    if (mid) p[1] = 0;
    v = P.length;
    P.push(p);
    cuts.set(key, v);
    return v;
  };
  for (const [a, b, c] of T) {
    const la = L[a], lb = L[b], lc = L[c];
    if (la === lb && lb === lc) { push(la, a, b, c); continue; }
    if (la !== lb && lb !== lc && la !== lc) {
      const ab = cut(a, b), bc = cut(b, c), ca = cut(c, a);
      const m = P.length;
      P.push(project(f, [0, 1, 2].map((i) => (P[ab][i] + P[bc][i] + P[ca][i]) / 3), false));
      push(la, a, ab, m); push(la, a, m, ca);
      push(lb, b, bc, m); push(lb, b, m, ab);
      push(lc, c, ca, m); push(lc, c, m, bc);
      segments.push([ab, m], [bc, m], [ca, m]);
      continue;
    }
    // One corner differs: rotate so it comes first.
    const [o, u, w] = lb === lc ? [a, b, c] : la === lc ? [b, c, a] : [c, a, b];
    const ou = cut(o, u), ow = cut(o, w);
    push(L[o], o, ou, ow);
    push(L[u], ou, u, w); push(L[u], ou, w, ow);
    segments.push([ou, ow]);
  }
  return { P, parts: out, segments };
}

function absorbSpecks(L, T, panels) {
  const near = L.map(() => new Set());
  for (const t of T) for (const a of t) for (const b of t) if (a !== b) near[a].add(b);
  const seen = new Uint8Array(L.length);
  for (let i = 0; i < L.length; i++) {
    if (seen[i] || !panels.has(L[i])) continue;
    const speck = [i], round = new Map();
    seen[i] = 1;
    for (let n = 0; n < speck.length; n++) for (const b of near[speck[n]]) {
      if (L[b] !== L[i]) round.set(L[b], (round.get(L[b]) ?? 0) + 1);
      else if (!seen[b]) { seen[b] = 1; speck.push(b); }
    }
    if (speck.length > 40 || !round.size || [...round.keys()].some((l) => !panels.has(l))) continue;
    const [to] = [...round].sort((a, b) => b[1] - a[1])[0];
    for (const v of speck) L[v] = to;
  }
}

/** Distance from any point to the nearest panel border, up to `reach` metres. */
export function borderDistance(P, segments, reach) {
  const size = reach;
  const grid = new Map();
  const key = (i, j, k) => (i + 512) * 1048576 + (j + 512) * 1024 + (k + 512);
  const q = (v) => Math.floor(v / size);
  segments.forEach(([a, b], n) => {
    const A = P[a], B = P[b];
    for (let i = q(Math.min(A[0], B[0])); i <= q(Math.max(A[0], B[0])); i++)
      for (let j = q(Math.min(A[1], B[1])); j <= q(Math.max(A[1], B[1])); j++)
        for (let k = q(Math.min(A[2], B[2])); k <= q(Math.max(A[2], B[2])); k++) {
          const id = key(i, j, k);
          if (!grid.has(id)) grid.set(id, []);
          grid.get(id).push(n);
        }
  });
  return (p) => {
    let best = reach;
    const ci = q(p[0]), cj = q(p[1]), ck = q(p[2]);
    for (let i = ci - 1; i <= ci + 1; i++)
      for (let j = cj - 1; j <= cj + 1; j++)
        for (let k = ck - 1; k <= ck + 1; k++)
          for (const n of grid.get(key(i, j, k)) ?? []) {
            const A = P[segments[n][0]], B = P[segments[n][1]];
            const ex = B[0] - A[0], ey = B[1] - A[1], ez = B[2] - A[2];
            const wx = p[0] - A[0], wy = p[1] - A[1], wz = p[2] - A[2];
            const t = clamp((wx * ex + wy * ey + wz * ez) / (ex * ex + ey * ey + ez * ez || 1), 0, 1);
            best = Math.min(best, Math.hypot(wx - ex * t, wy - ey * t, wz - ez * t));
          }
    return best;
  };
}
