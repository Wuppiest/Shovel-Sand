import * as THREE from 'three';
import { noise2, rng, clamp, smooth, lerp, TAU } from './util.js';
import { LAYERS, layerAt } from './balance.js';

export const CELL = 0.3;
const CH = 64, REPOSE = 0.88;
const PYR = { half: 15, h: 15, base: -21 };
const COARSE = 2;

// depth = Grundtiefe, off = Verschiebung des Kessels Richtung Pyramide
const SHAPE = {
  easy:   { R: 56,  depth: 3.3, off: 26, pyr: 57, items: 620 },
  medium: { R: 98,  depth: 8.2, off: 22, pyr: 66, items: 1500 },
  hard:   { R: 125, depth: 10.2, off: 18, pyr: 84, items: 2400 },
};

export const SAND_COLORS = [[0.97, 0.62, 0.25], [0.87, 0.43, 0.15], [0.71, 0.29, 0.15], [0.44, 0.17, 0.19]];

export class World {
  constructor(diffId, seed) {
    this.diff = diffId; this.seed = seed;
    const S = this.shape = SHAPE[diffId];
    this.nz = noise2(seed); this.rand = rng(seed + 5);
    const a = this.pyrAngle = 0.62 + (seed % 7) * 0.05;
    this.pyr = { x: Math.sin(a) * S.pyr, z: -Math.cos(a) * S.pyr, y: PYR.base, half: PYR.half, h: PYR.h, a };
    this.center = { x: Math.sin(a) * S.off, z: -Math.cos(a) * S.off };
    this.group = new THREE.Group();
    this.buildFloor(); this.placeLandmarks(); this.buildSand(); this.placeItems();
  }
  // ---------- Fels ----------
  edgeAt(x, z) { // >0: außerhalb des Kessels
    const dx = x - this.center.x, dz = z - this.center.z, r = Math.hypot(dx, dz) || 1;
    const nx = dx / r * 2.2, nz = dz / r * 2.2;
    return r - this.shape.R * (1 + 0.13 * this.nz.fbm(nx + 40, nz + 40, 3));
  }
  floorFn(x, z) {
    const { nz, shape: S, pyr: P } = this, rd = Math.hypot(x, z);
    let f = -S.depth + 2.6 * nz.fbm(x / 26 + 3, z / 26 + 8, 3) + 0.35 * nz.n(x / 3.1, z / 3.1);
    const pd = Math.hypot(x - P.x, z - P.z);
    f = Math.min(f, P.y + Math.max(0, pd - 25) * 0.72);
    if (this.flats) for (const l of this.flats) { const d = Math.hypot(x - l.x, z - l.z); f = lerp(l.y, f, smooth(l.r, l.r + 6, d)); }
    const hill = 0.35 - Math.max(0, rd - 11) * 0.68 + (rd > 12 ? 0.5 * nz.n(x / 2.7 + 50, z / 2.7) : 0);
    f = Math.max(f, hill);
    const [lx, lz] = this.toPyr(x, z); if (lz > 0) f = Math.min(f, P.y + Math.max(0, Math.abs(lx) - 5, lz - P.half - 8) * 0.95); // Vorplatz der Pyramide
    const c = this.edgeAt(x, z);
    if (c > -14) {
      const T = 6, top = 15 + 11 * nz.fbm(x / 34 + 80, z / 34, 2) + (c > 22 ? 6 * nz.n(x / 15, z / 15) : 0);
      let h = -16 + (c + 9) * 2.1 + 2.4 * nz.n(x / 5 + 9, z / 5);
      const k = h / T, fr = k - Math.floor(k); h = T * (Math.floor(k) + smooth(0.25, 0.8, fr) * 0.75 + fr * 0.25);
      f = Math.max(f, Math.min(h, top + 0.8 * nz.n(x / 4, z / 4)));
    }
    return f;
  }
  buildFloor() {
    const R = this.shape.R + 62, cx = this.center.x, cz = this.center.z, n = Math.ceil(R * 2 / COARSE);
    this.cn = n; this.cx0 = Math.round((cx - R) / COARSE) * COARSE; this.cz0 = Math.round((cz - R) / COARSE) * COARSE;
    this.flats = null; this.placeSites();
    const h = this.ch = new Float32Array((n + 1) * (n + 1));
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) h[j * (n + 1) + i] = this.floorFn(this.cx0 + i * COARSE, this.cz0 + j * COARSE);
  }
  placeSites() { // Plätze für die großen Funde
    const r = rng(this.seed + 99), P = this.pyr, out = [];
    const kinds = ['skeleton', 'plane', 'ship', 'temple', 'ufo'];
    const maxR = this.shape.R - 13;
    for (const k of kinds) {
      let best = null, bs = -1e9;
      for (let t = 0; t < 400; t++) {
        const a = r() * TAU, d = Math.sqrt(r()) * maxR, x = this.center.x + Math.cos(a) * d, z = this.center.z + Math.sin(a) * d;
        if (Math.hypot(x, z) < 23 || Math.hypot(x - P.x, z - P.z) < 31 || this.edgeAt(x, z) > -11) continue;
        let near = 1e9; for (const o of out) near = Math.min(near, Math.hypot(o.x - x, o.z - z));
        const want = this.shape.R * { skeleton: 0.45, plane: 0.6, ship: 0.7, temple: 0.8, ufo: 0.95 }[k];
        const sc = Math.min(near, 45) - Math.abs(Math.hypot(x, z) - want) * 0.5;
        if (sc > bs) { bs = sc; best = { x, z }; }
      }
      best ??= { x: 26, z: 0 };
      const y = Math.min(-5.2, this.floorFn(best.x, best.z));
      out.push({ id: k, ...best, y, r: 6, rot: r() * TAU });
    }
    this.flats = out;
  }
  floorTri(x, z) {
    const n = this.cn, fx = clamp((x - this.cx0) / COARSE, 0, n - 0.001), fz = clamp((z - this.cz0) / COARSE, 0, n - 0.001);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, h = this.ch, a = j * (n + 1) + i, h00 = h[a], h10 = h[a + 1], h01 = h[a + n + 1], h11 = h[a + n + 2];
    return u + v < 1 ? h00 + u * (h10 - h00) + v * (h01 - h00) : h11 + (1 - u) * (h01 - h11) + (1 - v) * (h10 - h11);
  }
  toPyr(x, z) { const P = this.pyr, dx = x - P.x, dz = z - P.z, c = Math.cos(P.a), s = Math.sin(P.a); return [dx * c + dz * s, -dx * s + dz * c]; }
  structAt(x, z) {
    const [lx, lz] = this.toPyr(x, z), P = this.pyr;
    let y = -1e9; const m = Math.max(Math.abs(lx), Math.abs(lz));
    if (m < P.half) y = P.y + (P.half - m) * P.h / P.half;
    if (Math.abs(lx) < 3.1 && lz > 0 && lz < P.half + 2.4) y = Math.max(y, P.y + 5.2); // Eingang
    const rd = Math.hypot(x, z); if (rd < 3.7) y = Math.max(y, rd < 1.05 ? 0.86 : 1.36 - Math.max(0, rd - 1.3) * 0.42); // Geysirkegel
    return y;
  }
  // ---------- Sand ----------
  surface0(x, z) {
    const nz = this.nz, rd = Math.hypot(x, z), amp = smooth(13, 36, rd);
    const wx = x + 9 * nz.n(x / 30, z / 30), wz = z + 9 * nz.n(x / 28 + 40, z / 28);
    const t = (wx * 0.86 + wz * 0.5) / 24, fr = t - Math.floor(t);
    const ridge = fr < 0.68 ? fr / 0.68 : (1 - fr) / 0.32;               // Luv flach, Lee steil
    const r2 = ridge * ridge * (3 - 2 * ridge);
    return -0.2 + amp * (0.7 + 3.1 * r2 * (0.55 + 0.45 * nz.n(x / 38 + 7, z / 38)) + 1.2 * nz.fbm(x / 19, z / 19 + 30, 3));
  }
  buildSand() {
    const R = this.shape.R * 1.12 + 6;
    const n = this.n = Math.ceil(R * 2 / CELL / CH) * CH;
    this.x0 = this.center.x - n * CELL / 2; this.z0 = this.center.z - n * CELL / 2;
    const w = this.w = n + 1, N = w * w;
    this.F = new Float32Array(N); this.S = new Float32Array(N); this.S0 = new Float32Array(N); this.H0 = new Float32Array(N);
    let tot = 0;
    for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) {
      const x = this.x0 + i * CELL, z = this.z0 + j * CELL, k = j * w + i;
      const f = Math.max(this.floorTri(x, z), this.structAt(x, z)); this.F[k] = f;
      let s = 0;
      if (i > 2 && j > 2 && i < w - 3 && j < w - 3 && this.edgeAt(x, z) < 6) s = Math.max(0, this.surface0(x, z) - f);
      if (s < 0.03) s = 0;
      this.S[k] = this.S0[k] = s; this.H0[k] = f + s; tot += s;
    }
    this.total = tot * CELL * CELL; this.removed = 0;
    this.q = new Int32Array(1 << 20); this.qh = 0; this.qt = 0; this.inq = new Uint8Array(N);
  }
  placeLandmarks() { this.landmarks = this.flats.map(l => ({ ...l, y: l.y, exposed: 0 })); }
  applySave(S) { this.S.set(S); let t = 0; for (let k = 0; k < S.length; k++) t += S[k]; this.removed = Math.max(0, this.total - t * CELL * CELL); }
  get percent() { return this.removed / this.total; }

  idx(x, z) { const i = clamp(Math.round((x - this.x0) / CELL), 0, this.n), j = clamp(Math.round((z - this.z0) / CELL), 0, this.n); return j * this.w + i; }
  inGrid(x, z) { return x > this.x0 && z > this.z0 && x < this.x0 + this.n * CELL && z < this.z0 + this.n * CELL; }
  sandAt(x, z) { return this.inGrid(x, z) ? this.S[this.idx(x, z)] : 0; }
  height(x, z) { // bilinear
    const n = this.n, fx = (x - this.x0) / CELL, fz = (z - this.z0) / CELL;
    if (fx < 0 || fz < 0 || fx >= n || fz >= n) return this.floorTri(x, z);
    const i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, k = j * this.w + i, { F, S, w } = this;
    return (F[k] + S[k]) * (1 - u) * (1 - v) + (F[k + 1] + S[k + 1]) * u * (1 - v) + (F[k + w] + S[k + w]) * (1 - u) * v + (F[k + w + 1] + S[k + w + 1]) * u * v;
  }
  normal(x, z, e = 0.35) {
    return new THREE.Vector3(this.height(x - e, z) - this.height(x + e, z), 2 * e, this.height(x, z - e) - this.height(x, z + e)).normalize();
  }
  raycast(o, d, max) {
    let t = 0.2, pt = 0;
    while (t < max) {
      const x = o.x + d.x * t, z = o.z + d.z * t, y = o.y + d.y * t, h = this.height(x, z);
      if (y <= h) { let a = pt, b = t; for (let i = 0; i < 8; i++) { const m = (a + b) / 2; if (o.y + d.y * m <= this.height(o.x + d.x * m, o.z + d.z * m)) b = m; else a = m; }
        return new THREE.Vector3(o.x + d.x * b, o.y + d.y * b, o.z + d.z * b); }
      pt = t; t += clamp((y - h) * 0.45, 0.06, 1.5);
    }
    return null;
  }
  push(k) { if (this.inq[k]) return; const nt = (this.qt + 1) & 0xFFFFF; if (nt === this.qh) return; this.inq[k] = 1; this.q[this.qt] = k; this.qt = nt; }

  // Nimmt bis zu vol m³ rund um (x,z) weg. Rückgabe: {vol, value, layer}
  dig(x, z, r, vol) {
    const { w, F, S } = this, A = CELL * CELL; let got = 0, value = 0, ls = 0;
    for (let pass = 0; pass < 3 && got < vol * 0.92; pass++) {
      const R = r * (1 + pass * 0.45), ci = (x - this.x0) / CELL, cj = (z - this.z0) / CELL, cr = Math.ceil(R / CELL);
      const i0 = Math.max(1, Math.floor(ci - cr)), i1 = Math.min(this.n - 1, Math.ceil(ci + cr)), j0 = Math.max(1, Math.floor(cj - cr)), j1 = Math.min(this.n - 1, Math.ceil(cj + cr));
      let ws = 0, top = -1e9;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * w + i; if (S[k] <= 0) continue; const d2 = ((i - ci) ** 2 + (j - cj) ** 2) * A / (R * R); if (d2 >= 1) continue;
        ws += 1 - d2; if (F[k] + S[k] > top) top = F[k] + S[k];
      }
      if (ws <= 0) continue;
      const D = (vol - got) / (ws * A);
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        const k = j * w + i, s = S[k]; if (s <= 0) continue; const d2 = ((i - ci) ** 2 + (j - cj) ** 2) * A / (R * R); if (d2 >= 1) continue;
        let t = Math.min(s, D * (1 - d2)); if (s - t < 0.045) t = s;       // dünne Reste gleich mitnehmen
        const L = layerAt(F[k] + s); S[k] = s - t; got += t * A; value += t * A * LAYERS[L].mul; ls += L * t * A;
        this.push(k); this.push(k - 1); this.push(k + 1); this.push(k - w); this.push(k + w); this.mark(i, j);
      }
    }
    this.removed += got;
    return { vol: got, value, layer: got > 0 ? ls / got : 0 };
  }
  mark(i, j) {
    const c = this.nc; if (!c) return; const a = i / CH | 0, b = j / CH | 0, mi = i % CH, mj = j % CH;
    const f = (x, y) => { if (x >= 0 && y >= 0 && x < c && y < c) this.dirty[y * c + x] = 1; };
    f(a, b); if (mi <= 2) f(a - 1, b); if (mj <= 2) f(a, b - 1); if (mi <= 2 && mj <= 2) f(a - 1, b - 1); if (mi >= CH - 2) f(a + 1, b); if (mj >= CH - 2) f(a, b + 1);
  }
  // Nachrutschen: zelluläre Lawine, nur aktive Zellen
  slump(budget) {
    const { w, F, S, q, inq } = this, lim = REPOSE * CELL, limD = lim * 1.4142; let moved = 0;
    const off = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1];
    while (budget-- > 0 && this.qh !== this.qt) {
      const k = q[this.qh]; this.qh = (this.qh + 1) & 0xFFFFF; inq[k] = 0;
      const i = k % w, j = (k / w) | 0; if (i < 1 || j < 1 || i >= w - 1 || j >= w - 1) continue;
      let s = S[k]; if (s <= 0.004) continue;
      let ch = false; const st = (k * 7 + this.qh) & 7;
      for (let q1 = 0; q1 < 8; q1++) {
        const o = (q1 + st) & 7, m = k + off[o], h = F[k] + s, d = h - F[m] - S[m] - (o < 4 ? lim : limD);
        if (d > 0.012) { const t = Math.min(s, d * 0.4); s -= t; S[m] += t; ch = true; this.push(m); this.mark(m % w, (m / w) | 0); moved += t; if (s <= 0) break; }
      }
      if (ch) { S[k] = s; this.push(k); for (let o = 0; o < 4; o++) this.push(k + off[o]); this.mark(i, j); }
    }
    return moved;
  }
  // ---------- Meshes ----------
  buildMeshes(quality) {
    // Fels
    const n = this.cn, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * (n + 1) * 3), id = [];
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const a = j * (n + 1) + i; pos[a * 3] = this.cx0 + i * COARSE; pos[a * 3 + 1] = this.ch[a]; pos[a * 3 + 2] = this.cz0 + j * COARSE; if (i < n && j < n) id.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(id); g.computeVertexNormals();
    this.rock = new THREE.Mesh(g, rockMaterial()); this.rock.receiveShadow = true; this.rock.castShadow = true; this.group.add(this.rock);
    // Sand-Chunks
    this.nc = this.n / CH; this.dirty = new Uint8Array(this.nc * this.nc); this.chunks = [];
    this.lods = [1, 2, 4].map(st => skirtIndex(CH, st)); this.mat = sandMaterial();
    for (let b = 0; b < this.nc; b++) for (let a = 0; a < this.nc; a++) {
      let any = false; for (let j = b * CH; j <= (b + 1) * CH && !any; j += 1) for (let i = a * CH; i <= (a + 1) * CH; i += 1) if (this.S0[j * this.w + i] > 0) { any = true; break; }
      if (!any) { this.chunks.push(null); continue; }
      const V = (CH + 1) * (CH + 1) + 4 * (CH + 1), geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(V * 3), 3).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(V * 4), 4, true).setUsage(THREE.DynamicDrawUsage));
      geo.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(V * 4), 4, true).setUsage(THREE.DynamicDrawUsage));
      geo.setIndex(this.lods[0]);
      const m = new THREE.Mesh(geo, this.mat); m.receiveShadow = true; m.castShadow = true;
      m.userData = { a, b, cx: this.x0 + (a + .5) * CH * CELL, cz: this.z0 + (b + .5) * CH * CELL, lod: 0 };
      geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(m.userData.cx, -7, m.userData.cz), CH * CELL * 0.71 + 13);
      this.chunks.push(m); this.group.add(m); this.updateChunk(m);
    }
  }
  updateChunk(m) {
    const { a, b } = m.userData, { w, F, S, H0, n } = this, P = m.geometry.attributes.position.array, N = m.geometry.attributes.normal.array, X = m.geometry.attributes.aux.array;
    const HH = (i, j) => { i = i < 0 ? 0 : i > n ? n : i; j = j < 0 ? 0 : j > n ? n : j; const k = j * w + i; return F[k] + S[k]; };
    let v = 0, any = 0; const x0 = this.x0, z0 = this.z0;
    for (let jj = 0; jj <= CH; jj++) for (let ii = 0; ii <= CH; ii++, v++) {
      const i = a * CH + ii, j = b * CH + jj, k = j * w + i, s = S[k], h = F[k] + s; any += s;
      P[v * 3] = x0 + i * CELL; P[v * 3 + 1] = s < 0.14 ? h - 0.36 * (1 - s / 0.14) : h; P[v * 3 + 2] = z0 + j * CELL;
      const l = HH(i - 1, j), r = HH(i + 1, j), u = HH(i, j - 1), d = HH(i, j + 1);
      const nx = (l - r) / (2 * CELL), nz = (u - d) / (2 * CELL), q = 126 / Math.sqrt(nx * nx + nz * nz + 1);
      N[v * 4] = nx * q; N[v * 4 + 1] = q; N[v * 4 + 2] = nz * q;
      // Umgebungsverdeckung: wie tief liegt der Punkt gegenüber der Umgebung?
      const o1 = (HH(i - 5, j) + HH(i + 5, j) + HH(i, j - 5) + HH(i, j + 5)) * 0.25 - h, o2 = (HH(i - 16, j - 6) + HH(i + 16, j + 6) + HH(i - 6, j + 16) + HH(i + 6, j - 16)) * 0.25 - h;
      let ao = 1 - clamp(o1 * 0.42, -0.1, 0.42) - clamp(o2 * 0.11, -0.05, 0.4);
      X[v * 4] = clamp(ao, 0, 1) * 255; X[v * 4 + 1] = clamp((H0[k] - h) * 0.9, 0, 1) * 255; X[v * 4 + 2] = clamp(s * 2, 0, 1) * 255;
    }
    // Schürzen gegen LOD-Risse
    const W = CH + 1, skirt = src => { P[v * 3] = P[src * 3]; P[v * 3 + 1] = P[src * 3 + 1] - 1.1; P[v * 3 + 2] = P[src * 3 + 2]; for (let c = 0; c < 4; c++) { N[v * 4 + c] = N[src * 4 + c]; X[v * 4 + c] = X[src * 4 + c]; } v++; };
    for (let i = 0; i < W; i++) skirt(i); for (let i = 0; i < W; i++) skirt(CH * W + i); for (let i = 0; i < W; i++) skirt(i * W); for (let i = 0; i < W; i++) skirt(i * W + CH);
    const A = m.geometry.attributes; A.position.needsUpdate = A.normal.needsUpdate = A.aux.needsUpdate = true;
    m.visible = m.userData.any = any > 0.01;
  }
  update(cam, dt, lodScale = 1) {
    this.slump(26000);
    let n = 0;
    for (let c = 0; c < this.chunks.length; c++) if (this.dirty[c]) { this.dirty[c] = 0; if (this.chunks[c]) { this.updateChunk(this.chunks[c]); if (++n > 10) break; } }
    for (const m of this.chunks) if (m) {
      const d = Math.hypot(m.userData.cx - cam.x, m.userData.cz - cam.z) / lodScale, l = d < 34 ? 0 : d < 72 ? 1 : 2;
      if (l !== m.userData.lod) { m.userData.lod = l; m.geometry.setIndex(this.lods[l]); }
    }
  }
  // ---------- Kleine Funde ----------
  placeItems() {
    const r = rng(this.seed + 31), out = this.items = [];
    const T = this.shape.items; let guard = 0;
    while (out.length < T && guard++ < T * 40) {
      let x, z;
      if (out.length < 90) { const a = r() * TAU, d = 12 + Math.pow(r(), 0.8) * 20; x = Math.cos(a) * d; z = Math.sin(a) * d; }
      else { const a = r() * TAU, d = Math.sqrt(r()) * this.shape.R * 1.05; x = this.center.x + Math.cos(a) * d; z = this.center.z + Math.sin(a) * d; }
      const k = this.idx(x, z), s = this.S0[k]; if (s < 0.5) continue;
      const depth = out.length < 14 ? 0.15 + r() * 0.35 : 0.3 + r() * (s - 0.45);
      const y = this.F[k] + s - Math.min(depth, s - 0.1);
      out.push({ id: out.length, x, z, y, roll: r(), rot: r() * TAU, k, taken: false, mesh: null });
    }
  }
}

function skirtIndex(n, st) {
  const W = n + 1, id = [], base = W * W;
  for (let j = 0; j < n; j += st) for (let i = 0; i < n; i += st) { const a = j * W + i, b = a + st, c = a + st * W, d = c + st; if (((i + j) / st) & 1) id.push(a, c, b, b, c, d); else id.push(a, c, d, a, d, b); }
  const E = [[i => i, 0, 1], [i => n * W + i, 1, 0], [i => i * W, 2, 0], [i => i * W + n, 3, 1]];
  for (const [f, e, flip] of E) for (let i = 0; i < n; i += st) { const a = f(i), b = f(i + st), c = base + e * W + i, d = c + st; flip ? id.push(a, b, c, b, d, c) : id.push(a, c, b, b, c, d); }
  return new THREE.BufferAttribute(new Uint16Array(id), 1);
}

const GLSL_NOISE = `
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
`;
export function sandMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.95, metalness: 0 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aux; varying vec4 vAux; varying vec3 vW; varying vec3 vWN;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvAux=aux; vW=(modelMatrix*vec4(position,1.)).xyz; vWN=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vAux; varying vec3 vW; varying vec3 vWN;${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `
      float dst=length(vW-cameraPosition), near=1.-smoothstep(10.,45.,dst);
      float wob=vn(vW.xz*.16)*1.5+vn(vW.xz*.7)*.45-1.; float y=vW.y+wob;
      vec3 c0=vec3(${SAND_COLORS[0]}),c1=vec3(${SAND_COLORS[1]}),c2=vec3(${SAND_COLORS[2]}),c3=vec3(${SAND_COLORS[3]});
      vec3 c=mix(c1,c0,smoothstep(-3.9,-3.1,y)); c=mix(c2,c,smoothstep(-8.5,-7.5,y)); c=mix(c3,c,smoothstep(-13.6,-12.4,y));
      float steep=1.-smoothstep(.78,.97,normalize(vWN).y);
      c*=1.+steep*.10*sin(y*7.+vn(vW.xz*.5)*2.)*smoothstep(.05,.3,vAux.y);
      c*=mix(1.,.86,vAux.y*(1.-steep*.5));
      float big=vn(vW.xz*.045+3.); c*=.93+.14*big;
      c*=1.+(h21(floor(vW.xz*38.)+floor(vW.y*30.))-.5)*.16*near;
      c*=mix(vec3(.50,.40,.46),vec3(1.),vAux.x);
      diffuseColor.rgb=pow(c,vec3(1.55));`)
      .replace('#include <normal_fragment_maps>', `
      { float n2=1.-smoothstep(6.,38.,dst); float und=1.-smoothstep(.02,.16,vAux.y);
        vec2 p=vW.xz; float w=vn(p*.6)*3.2+vn(p*2.1)*.8; float ph=dot(p,vec2(.86,.5))*7.5+w; float rp=cos(ph)*.17*und*n2*(.35+.65*vn(p*.13+9.));
        vec2 gr=vec2(vn(p*9.)-vn(p*9.+vec2(.6,0.)),vn(p*9.+4.)-vn(p*9.+vec2(4.,4.6)))*.55*n2;
        vec3 wn=vec3(.86*rp+gr.x,0.,.5*rp+gr.y); normal=normalize(normal+(viewMatrix*vec4(wn,0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `
      { vec2 g=floor(vW.xz*55.); float r=h21(g); vec3 V=normalize(cameraPosition-vW); float tw=fract(r*17.+dot(V,vec3(5.3,3.1,4.7)));
        outgoingLight+=vec3(1.,.9,.7)*step(.988,r)*smoothstep(.9,1.,tw)*1.1*(1.-smoothstep(4.,16.,dst))*vAux.x; }
      #include <opaque_fragment>`);
  };
  return m;
}
export function rockMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.92, flatShading: true });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW;${GLSL_NOISE}`)
      .replace('#include <color_fragment>', `
      float y=vW.y+vn(vW.xz*.12)*2.4+vn(vW.xz*.5)*.6;
      vec3 a=vec3(.80,.47,.30), b=vec3(.66,.33,.23), d=vec3(.90,.66,.45), e=vec3(.45,.27,.26);
      float t=fract(y*.115); vec3 c=mix(a,b,smoothstep(.15,.22,t)); c=mix(c,d,smoothstep(.45,.5,t)*(1.-smoothstep(.62,.66,t))); c=mix(c,a*1.06,smoothstep(.8,.86,t));
      c=mix(e,c,smoothstep(-14.,-4.,vW.y)*.75+.25);
      c*=.88+.2*vn(vW.xz*1.7+vW.y); c*=.95+.1*h21(floor(vW.xz*7.)+floor(vW.y*7.));
      diffuseColor.rgb=pow(c,vec3(1.5));`);
  };
  return m;
}
