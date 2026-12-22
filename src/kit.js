// Kleiner Baukasten: Formen mit Farben zusammenstecken -> wenige Meshes pro Modell.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { rng, TAU } from './util.js';

export const MAT = {
  matte: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 }),
  flat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }),
  plastic: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32 }),
  metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.24, metalness: 0.92 }),
  glow: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  glass: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.42 }),
};
MAT.matte.side = MAT.flat.side = THREE.DoubleSide;

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
export class Kit {
  constructor() { this.parts = {}; this.stack = [new THREE.Matrix4()]; }
  push(p = [0, 0, 0], r = [0, 0, 0], s = 1) { this.stack.push(this.top().clone().multiply(mat(p, r, s))); return this; }
  pop() { this.stack.pop(); return this; }
  top() { return this.stack[this.stack.length - 1]; }
  add(geo, color, m = 'matte', p, r, s) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
    g.applyMatrix4(this.top().clone().multiply(mat(p, r, s)));
    const n = g.attributes.position.count, C = new Float32Array(n * 3);
    if (typeof color === 'function') { const P = g.attributes.position; for (let i = 0; i < n; i++) { _c.set(color(P.getX(i), P.getY(i), P.getZ(i), i)); _c.toArray(C, i * 3); } }
    else { _c.set(color); for (let i = 0; i < n; i++) _c.toArray(C, i * 3); }
    g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.morphAttributes = {};
    (this.parts[m] ??= []).push(g); return this;
  }
  // Kurzformen
  box(w, h, d, color, p, r, m, rad = 0.12) { const R = Math.min(w, h, d) * rad; return this.add(rad ? new RoundedBoxGeometry(w, h, d, 2, R) : new THREE.BoxGeometry(w, h, d), color, m, p, r); }
  cyl(r1, r2, h, color, p, r, m, seg = 18) { return this.add(new THREE.CylinderGeometry(r1, r2, h, seg), color, m, p, r); }
  ball(rad, color, p, s, m, seg = 18) { return this.add(new THREE.SphereGeometry(rad, seg, Math.ceil(seg * 0.7)), color, m, p, undefined, s); }
  cap(rad, len, color, p, r, m) { return this.add(new THREE.CapsuleGeometry(rad, len, 5, 12), color, m, p, r); }
  torus(R, r, color, p, rot, m, arc = TAU, seg = 28) { return this.add(new THREE.TorusGeometry(R, r, 8, seg, arc), color, m, p, rot); }
  build(shadow = true) {
    const g = new THREE.Group();
    for (const [k, list] of Object.entries(this.parts)) { const mesh = new THREE.Mesh(mergeGeometries(list), MAT[k]); mesh.castShadow = shadow && k !== 'glow' && k !== 'glass'; mesh.receiveShadow = shadow; g.add(mesh); }
    return g;
  }
}
function mat(p = [0, 0, 0], r = [0, 0, 0], s = 1) {
  _p.set(...p); _e.set(...r); _q.setFromEuler(_e); typeof s === 'number' ? _s.set(s, s, s) : _s.set(...s);
  return new THREE.Matrix4().compose(_p, _q, _s);
}
// Gebogene Fläche mit Materialstärke. fn(u,v) -> [x,y,z]
export function panel(fn, nu, nv, th, closedU = false) {
  const top = [], nrm = []; const E = 1e-3, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = fn(u, v); top.push(p);
    const u2 = u + E > 1 && !closedU ? u - E : u + E, v2 = v + E > 1 ? v - E : v + E, su = u2 > u ? 1 : -1, sv = v2 > v ? 1 : -1;
    a.fromArray(fn(u2, v)).sub(c.fromArray(p)).multiplyScalar(su); b.fromArray(fn(u, v2)).sub(c).multiplyScalar(sv);
    a.cross(b); if (a.lengthSq() < 1e-28) a.set(0, 1, 0); a.normalize(); nrm.push(a.toArray());
  }
  const pos = [], nor = [], idx = [], W = nu + 1, N = top.length;
  for (let i = 0; i < N; i++) { pos.push(...top[i]); nor.push(...nrm[i]); }
  for (let i = 0; i < N; i++) { pos.push(top[i][0] - nrm[i][0] * th, top[i][1] - nrm[i][1] * th, top[i][2] - nrm[i][2] * th); nor.push(-nrm[i][0], -nrm[i][1], -nrm[i][2]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const A = j * W + i, B = A + 1, C = A + W, D = C + 1; idx.push(A, B, C, B, D, C, N + A, N + C, N + B, N + B, N + C, N + D); }
  const rim = (A, B) => { const k = pos.length / 3; for (const q of [A, B, N + A, N + B]) { pos.push(pos[q * 3], pos[q * 3 + 1], pos[q * 3 + 2]); nor.push(0, 1, 0); } idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3, k, k + 1, k + 2, k + 1, k + 3, k + 2); };
  for (let i = 0; i < nu; i++) { rim(i, i + 1); rim(nv * W + i, nv * W + i + 1); }
  if (!closedU) for (let j = 0; j < nv; j++) { rim(j * W, j * W + W); rim(j * W + nu, j * W + W + nu); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
// Schlauch entlang einer Kurve mit veränderlichem (elliptischem) Querschnitt
export function sweep(pts, rad, seg = 24, rs = 10, up = [0, 1, 0]) {
  const cv = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p))), pos = [], idx = [], U = new THREE.Vector3(...up);
  const s = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3(), t = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const k = i / seg; cv.getPoint(k, c); cv.getTangent(k, t); if (!i) { s.crossVectors(t, U); if (s.lengthSq() < 0.05) s.set(1, 0, 0); } s.addScaledVector(t, -s.dot(t)).normalize(); n.crossVectors(s, t).normalize();
    let r = typeof rad === 'function' ? rad(k) : rad; if (typeof r === 'number') r = [r, r];
    for (let j = 0; j < rs; j++) { const a = j / rs * TAU, x = Math.cos(a) * r[0], y = Math.sin(a) * r[1]; pos.push(c.x + s.x * x + n.x * y, c.y + s.y * x + n.y * y, c.z + s.z * x + n.z * y); }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < rs; j++) { const a = i * rs + j, b = i * rs + (j + 1) % rs; idx.push(a, b, a + rs, b, b + rs, a + rs); }
  const e0 = pos.length / 3; cv.getPoint(0, c); pos.push(c.x, c.y, c.z); cv.getPoint(1, c); pos.push(c.x, c.y, c.z);
  for (let j = 0; j < rs; j++) idx.push(e0, (j + 1) % rs, j, e0 + 1, seg * rs + j, seg * rs + (j + 1) % rs);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
export function lathe(pts, seg = 28) { return new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg); }
export function extrude(pts, depth, bevel = 0.01, holes) {
  const sh = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
  if (holes) for (const h of holes) sh.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(p[0], p[1]))));
  return new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 10 });
}
// Unregelmäßiger Stein
export function stone(r, seed = 1, detail = 1, amt = 0.28) {
  const g = new THREE.IcosahedronGeometry(r, detail), P = g.attributes.position, R = rng(seed), map = {};
  for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => v.toFixed(3)).join(); const f = map[k] ??= 1 + (R() - 0.5) * 2 * amt; P.setXYZ(i, P.getX(i) * f, P.getY(i) * f, P.getZ(i) * f); }
  g.computeVertexNormals(); return g;
}
