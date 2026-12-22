// Geysir, Laden, Pyramide, große Funde, Deko, Helfer, Rakete.
import * as THREE from 'three';
import { Kit, MAT, panel, sweep, lathe, extrude, stone } from './kit.js';
import { TAU, rng } from './util.js';
import { buildTool, buildCarrier } from './models-tools.js';

const ROCK = ['#c98357', '#b96f48', '#d49a6c', '#a85f3f'];
export function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
const plane = (w, h, tex, opt = {}) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: .8, side: THREE.DoubleSide, ...opt }));

export function buildGeyser() {
  const k = new Kit(), R = rng(4);
  // Sinterterrassen
  const terr = (r0, r1, h, y, seed, c) => { const q = rng(seed), off = Array.from({ length: 24 }, () => .88 + q() * .24); k.add(panel((u, v) => { const a = u * TAU, i = u * 24, f = i % 1, o = off[i % 24 | 0] * (1 - f) + off[(i + 1) % 24 | 0] * f, r = (r1 + (r0 - r1) * v) * o; return [Math.cos(a) * r, y + h * Math.min(1, v * 2.2) + .06 * Math.sin(a * 9 + seed), Math.sin(a) * r]; }, 72, 8, .1, true), c, 'flat'); };
  terr(2.3, 3.5, .42, -.1, 2, '#e8c9a0'); terr(1.75, 2.7, .5, .28, 5, '#f0dcc0'); terr(1.15, 2.05, .62, .7, 9, '#f7ead8');
  for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + R() * .3, d = 3.1 + R() * 1.0; k.add(stone(.22 + R() * .38, i + 2, 1), ROCK[i % 4], 'flat', [Math.cos(a) * d, .05, Math.sin(a) * d], [R() * 3, R() * 3, 0]); }
  k.add(lathe([[1.2, 1.28], [.95, 1.05], [.75, .4], [.6, -2]], 36), (x, y) => y > .9 ? '#ffcf8a' : y > .3 ? '#27a9a0' : '#0b4a52', 'matte');
  const g = k.build();
  const w = new THREE.Mesh(new THREE.CircleGeometry(.86, 40), new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, f: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t,f; varying vec2 v; void main(){ float d=length(v); float s=sin(d*14.-t*3.)*.5+.5; vec3 c=mix(vec3(.02,.36,.42),vec3(.25,.86,.82),smoothstep(.2,1.,d)); c+=s*.08; vec3 sand=vec3(.72,.45,.2)*(.9+.15*s); c=mix(c,sand,f*(1.-smoothstep(.55,1.,d)*.6)); gl_FragColor=vec4(c,1.); }' })); w.rotation.x = -Math.PI / 2; w.position.y = .86; g.add(w); g.userData.water = w; return g;
}

export function buildCactusGuy() { // Herr Stachel, der Verkäufer
  const k = new Kit(), G = '#4e9a4c', G2 = '#3b7d3d';
  k.add(lathe([[0, 0], [.3, .02], [.36, .3], [.37, .8], [.3, 1.2], [.16, 1.38], [0, 1.42]], 24), (x, y, z) => Math.sin(Math.atan2(z, x) * 12) > .2 ? G : G2);
  for (const s of [-1, 1]) k.add(sweep([[s * .33, .6, 0], [s * .55, .62, -.03], [s * .62, .8, -.05], [s * .6, 1.0, -.06]], .1, 14, 12), G);
  const R = rng(8); for (let i = 0; i < 70; i++) { const a = R() * TAU, y = .15 + R() * 1.05; k.add(new THREE.ConeGeometry(.008, .06, 4), '#fff6d8', 'matte', [Math.cos(a) * .37, y, Math.sin(a) * .37], [0, -a, -Math.PI / 2]); }
  for (const s of [-1, 1]) { k.ball(.075, '#fff', [s * .12, 1.0, -.29], 1, 'plastic'); k.ball(.034, '#151a1d', [s * .11, .995, -.355], 1, 'plastic'); k.box(.13, .03, .04, '#2a4b2b', [s * .12, 1.095, -.31], [0, 0, s * .22]); k.add(sweep([[0, .84, -.37], [s * .1, .8, -.38], [s * .22, .86, -.33], [s * .26, .93, -.28]], t => .045 * (1 - t * .85), 14, 8), '#3a2415'); }
  k.ball(.05, '#e2705c', [0, .89, -.37], 1, 'plastic'); k.cyl(.52, .54, .035, '#e2b45c', [0, 1.3, 0], [.06, 0, 0], 'matte', 28); k.cyl(.23, .3, .26, '#e2b45c', [0, 1.43, .01], [.06, 0, 0], 'matte', 24); k.cyl(.292, .305, .06, '#c23a34', [0, 1.35, 0], [.06, 0, 0], 'matte', 24);
  k.ball(.07, '#ff6f9e', [.2, 1.5, -.12], [1, .7, 1]); return k.build();
}

export function buildShop() {
  const k = new Kit(), W = '#a9713c', W2 = '#8a5729', g0 = new THREE.Group();
  k.box(4.6, .12, 2.7, W2, [0, .02, 0], [0, 0, 0], 'matte', .1); for (let i = 0; i < 9; i++) k.box(.48, .05, 2.66, i % 2 ? W : '#b67d46', [-2.04 + i * .51, .1, 0], [0, 0, 0], 'matte', .1);
  for (const x of [-2.1, 2.1]) for (const z of [-1.15, 1.15]) k.box(.14, z < 0 ? 2.65 : 3.05, .14, W2, [x, z < 0 ? 1.4 : 1.6, z], [0, 0, 0], 'matte', .15);
  for (let i = 0; i < 9; i++) k.box(.44, .9, .07, i % 2 ? W : '#b67d46', [-1.92 + i * .48, .56, -1.02], [0, 0, (i % 3 - 1) * .008], 'matte', .15); k.box(4.5, .1, .7, '#c98b4e', [0, 1.06, -.92], [0, 0, 0], 'matte', .2);
  for (let i = 0; i < 9; i++) k.box(.5, 1.9, .06, i % 2 ? '#1c6f77' : '#1a656d', [-2 + i * .5, 1.35, 1.12], [0, 0, 0], 'matte', .1); for (const y of [1.3, 1.95]) k.box(4, .06, .4, W, [0, y, .92], [0, 0, 0], 'matte', .15);
  for (let i = 0; i < 12; i++) { const x = -2.42 + i * .44, c = i % 2 ? '#ffffff' : '#12a99b'; k.add(panel((u, v) => [(u - .5) * .44, -v * .6 - .16 * Math.sin(v * 3.14) * -1, -v * 3.2], 2, 10, .03), c, 'matte', [x, 3.22, 1.4]); k.add(panel((u, v) => [(u - .5) * .44, -v * .3 * (1 - Math.pow((u - .5) * 2, 2) * .55), 0], 8, 3, .02), c, 'matte', [x, 2.62, -1.8]); }
  // Ware
  k.push([-1.5, 1.98, .9]); k.add(lathe([[0, 0], [.13, 0], [.17, .28], [0, .28]], 20), '#e8483c', 'plastic'); k.pop(); k.push([-.95, 1.98, .9]); k.add(lathe([[0, 0], [.1, 0], [.15, .22], [0, .22]], 20), '#ffc928', 'plastic'); k.pop();
  for (let i = 0; i < 4; i++) k.box(.3, .2, .24, ['#e0a24a', '#3e8bbd', '#d66b3f', '#58a35a'][i], [.1 + i * .42, 1.43, .9], [0, (i - 1.5) * .12, 0], 'matte', .1); for (let i = 0; i < 5; i++) k.cyl(.06, .06, .22, ['#d8463c', '#f0c23a', '#2f9e8f'][i % 3], [.2 + i * .25, 2.09, .9], [0, 0, 0], 'plastic');
  k.add(stone(.2, 5, 1), '#d9b06c', 'flat', [-1.7, 1.42, .9]); k.cyl(.13, .13, .02, '#d9b48a', [1.7, 1.13, -.9]); k.cyl(.05, .04, .12, '#ffffff', [1.7, 1.2, -.9], [0, 0, 0], 'plastic'); k.box(.4, .28, .3, '#5a666e', [-1.6, 1.25, -.85], [0, 0, 0], 'plastic', .15); k.box(.32, .14, .02, '#a7e35c', [-1.6, 1.46, -.8], [-.4, 0, 0], 'glow', 0); for (let i = 0; i < 6; i++) k.box(.05, .02, .04, '#f2efe6', [-1.7 + (i % 3) * .08, 1.4, -.95 + (i / 3 | 0) * .06], [0, 0, 0], 'plastic');
  // Sandsäcke
  for (const [x, y, z, r] of [[2.65, .18, -.7, .2], [2.7, .18, -.15, -.1], [2.66, .5, -.42, .1]]) k.box(.5, .32, .62, '#d9bd8a', [x, y, z], [0, r, 0], 'matte', .48);
  g0.add(k.build());
  const sign = plane(3.5, .82, canvasTex(1024, 240, (c, w, h) => { c.fillStyle = '#ffc629'; rr(c, 6, 6, w - 12, h - 12, 40); c.fill(); c.lineWidth = 12; c.strokeStyle = '#0e3b43'; rr(c, 20, 20, w - 40, h - 40, 30); c.stroke(); c.fillStyle = '#0e3b43'; c.font = '120px "Lilita One"'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('SAND & SÖHNE', w / 2, h / 2 - 14); c.font = '600 34px Rubik'; c.fillText('Löffel  Schaufeln  Schwarze Löcher', w / 2, h - 52); }), { transparent: true }); sign.position.set(0, 3.42, -1.72); sign.rotation.set(-.08, Math.PI, 0); g0.add(sign); const bk = new Kit(); bk.box(3.5, .8, .06, '#0e3b43', [0, 3.42, -1.675], [.08, 0, 0], 'matte', .2); g0.add(bk.build());
  const guy = buildCactusGuy(); guy.position.set(.1, .12, .05); g0.add(guy); g0.userData.guy = guy;
  // Werkzeugwand
  [['spade', -.6, 1.9, 1], ['ladle', .0, 1.95, 1.3], ['tablespoon', .4, 1.95, 1.4]].forEach(([id, x, y, s]) => { const t = buildTool(id); t.scale.setScalar(s); t.position.set(x - 1.2, y + .5, 1.05); t.rotation.set(-Math.PI / 2, 0, 0); g0.add(t); });
  return g0;
}
export function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

export function buildPyramid(P) {
  const g = new THREE.Group(), n = 30, st = P.h / n, k = new Kit();
  const tex = canvasTex(512, 256, (c, w, h) => { const R = rng(6); c.fillStyle = '#d6a765'; c.fillRect(0, 0, w, h); for (let j = 0; j < 2; j++) for (let i = -1; i < 5; i++) { const x = i * 112 + (j ? 50 : 0), v = 200 + R() * 40; c.fillStyle = `rgb(${v + 12},${v * .8},${v * .5})`; rr(c, x + 4, j * 128 + 4, 104, 120, 9); c.fill(); for (let q = 0; q < 10; q++) { c.fillStyle = `rgba(90,50,20,${R() * .13})`; c.fillRect(x + 6 + R() * 90, j * 128 + 8 + R() * 104, 4 + R() * 16, 2 + R() * 5); } } }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  const pos = [], nor = [], uv = [], quad = (a, b, c, d, N, u0, v0) => { for (const q of [a, b, c, a, c, d]) { pos.push(...q); nor.push(...N); } const L = Math.hypot(b[0] - a[0], b[2] - a[2]) / 4.4, H = Math.hypot(d[0] - a[0], d[1] - a[1], d[2] - a[2]) / 1.0; uv.push(u0, v0, u0 + L, v0, u0 + L, v0 + H, u0, v0, u0 + L, v0 + H, u0, v0 + H); };
  for (let i = 0; i < n - 3; i++) { const r = P.half - i * st, r2 = r - st, y0 = i * st - (i ? 0 : 1.5), y1 = (i + 1) * st, u = i * .37, v = i * .5; for (let s = 0; s < 4; s++) { const f = (x, y, z) => { for (let q = 0; q < s; q++) [x, z] = [z, -x]; return [x, y, z]; }; quad(f(-r, y0, r), f(r, y0, r), f(r, y1, r), f(-r, y1, r), f(0, 0, 1), u, v); quad(f(-r, y1, r), f(r, y1, r), f(r2, y1, r2), f(-r2, y1, r2), [0, 1, 0], u, v); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const body = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: .95 })); body.castShadow = body.receiveShadow = true; g.add(body);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(st * 3 * 1.4142, st * 3.4, 4), new THREE.MeshStandardMaterial({ color: '#ffc63a', metalness: .9, roughness: .22 })); tip.rotation.y = Math.PI / 4; tip.position.y = P.h - st * 1.4; tip.castShadow = true; g.add(tip); g.userData.tip = tip;
  // Eingang nach +Z (lokal)
  k.push([0, 0, P.half]); for (const s of [-1, 1]) { k.box(1.0, 5, 2.6, '#c99655', [s * 2.6, 2.4, .9], [0, 0, 0], 'matte', .05); for (let i = 0; i < 4; i++) k.box(1.03, .06, 2.63, '#a8763c', [s * 2.6, .9 + i * 1.05, .9], [0, 0, 0], 'matte', 0); k.box(.5, .55, .06, '#19a89b', [s * 2.6, 3.4, 2.22], [0, 0, .78], 'plastic', .1); k.ball(.16, '#ffc63a', [s * 2.6, 3.4, 2.26], [1, 1, .5], 'metal'); }
  k.box(6.6, .9, 2.9, '#d9a866', [0, 5.1, .95], [0, 0, 0], 'matte', .08); k.box(4.4, 3.8, .3, '#5a3a20', [0, 2.6, -.2], [0, 0, 0], 'matte', 0);
  k.ball(.42, '#ffc63a', [0, 5.15, 2.4], [1, 1, .3], 'metal'); for (const s of [-1, 1]) k.add(panel((u, v) => [s * (.4 + u * 1.7), .12 * Math.sin(u * 3) + (v - .5) * .42 * (1 - u * .75), 0], 14, 3, .06), '#19a89b', 'plastic', [0, 5.15, 2.44]);
  k.pop(); g.add(k.build());
  g.userData.doors = [-1, 1].map(s => { const d = new Kit(); d.box(1.95, 4.4, .24, '#b98246', [0, 2.2, 0], [0, 0, 0], 'matte', .04); d.box(.16, 4.2, .28, '#ffc63a', [-s * .8, 2.2, 0], [0, 0, 0], 'metal', .1); for (let i = 0; i < 4; i++) d.box(1.1, .12, .28, '#8c5b2b', [s * .1, .7 + i * 1.0, 0], [0, 0, 0], 'matte', .1); d.add(new THREE.TorusGeometry(.62, .09, 8, 24, Math.PI), '#19c5b5', 'glow', [-s * .96, 2.4, .13], [0, 0, s * Math.PI / 2]); const o = d.build(); o.position.set(s * .98, 0, P.half + .72); o.userData.x0 = s * .98; o.userData.s = s; g.add(o); return o; });
  g.position.set(P.x, P.y, P.z); g.rotation.y = -P.a; return g;
}

export function buildLandmark(id) {
  const k = new Kit(), g = new THREE.Group(); let pts = [];
  if (id === 'skeleton') {
    const B = '#efe3c8', D = '#d8c7a2', sp = t => [Math.sin(t * 3.4) * 1.3, 1.4 + 1.1 * Math.sin(t * 2.6) - t * .9, -5.2 + t * 12.5]; const c = []; for (let i = 0; i <= 12; i++) c.push(sp(i / 12));
    k.add(sweep(c, t => .17 * (1 - t * .8), 60, 8), D); for (let i = 0; i < 34; i++) { const t = i / 34, p = sp(t), s = 1 - t * .82; k.ball(.27 * s, B, p, [1, .8, .7], 'matte', 10); k.box(.09 * s, .55 * s, .2 * s, B, [p[0], p[1] + .32 * s, p[2]], [.4, 0, 0], 'matte', .3); }
    for (let i = 0; i < 9; i++) { const t = .1 + i * .042, p = sp(t), s = Math.sin((i + 1.6) / 10.5 * Math.PI) * 1.25 + .15; for (const q of [-1, 1]) k.add(sweep([p, [p[0] + q * 1.25 * s, p[1] + .1, p[2] + .1], [p[0] + q * 1.5 * s, p[1] - 1.0 * s, p[2] + .2], [p[0] + q * .65 * s, p[1] - 1.75 * s, p[2] + .1]], u => .1 * (1 - u * .55), 16, 7), i % 2 ? B : D); }
    k.push([0, 1.65, -5.6], [.18, 0, 0]); k.ball(.62, B, [0, .15, -.2], [.95, .8, 1.15]); k.add(sweep([[0, .2, -.3], [0, .1, -1.2], [0, -.1, -2.1]], t => [.52 - t * .24, .34 - t * .16], 14, 12), B); k.add(sweep([[0, -.35, -.2], [0, -.62, -1.0], [0, -.55, -1.95]], t => [.42 - t * .2, .12], 12, 10), D); for (const s of [-1, 1]) { k.ball(.2, '#2a1c14', [s * .4, .28, -.55], [.6, 1, 1]); k.ball(.07, '#2a1c14', [s * .15, .06, -2.02]); for (let i = 0; i < 7; i++) { k.add(new THREE.ConeGeometry(.055, .24, 6), '#fffaf0', 'matte', [s * (.42 - i * .03), -.2 - i * .018, -.8 - i * .19], [Math.PI, 0, 0]); k.add(new THREE.ConeGeometry(.05, .2, 6), '#fffaf0', 'matte', [s * (.36 - i * .025), -.46, -.85 - i * .17]); } k.add(sweep([[s * .35, .5, .1], [s * .6, .95, .4], [s * .55, 1.35, .3]], t => .12 * (1 - t * .8), 10, 8), D); } k.pop();
    for (const z of [.16, .5]) { const p = sp(z); for (const s of [-1, 1]) { k.add(sweep([[p[0] + s * .3, p[1] - .2, p[2]], [p[0] + s * 1.5, .5, p[2] - .5], [p[0] + s * 1.7, .05, p[2] - 1.4]], t => .15 - .05 * Math.sin(t * Math.PI), 14, 8), B); for (let i = -1; i <= 1; i++) k.add(new THREE.ConeGeometry(.07, .45, 6), D, 'matte', [p[0] + s * 1.7 + i * .17, .06, p[2] - 1.65], [-Math.PI / 2, 0, i * -.3]); } }
    pts = [[0, 2.4, -6], [0, 2.4, -3], [0, 2.6, -1], [0, 1.6, 2], [0, 1, 5]];
  } else if (id === 'plane') {
    g.rotation.set(.12, 0, .16); const R = '#d8433a', C = '#f3ead6'; k.push([0, 1.5, 0]);
    k.add(sweep([[0, 0, -3.4], [0, .02, -2.4], [0, .06, -.4], [0, .16, 2], [0, .36, 4.4]], t => t < .12 ? .55 + t * 1.6 : .75 * (1 - Math.pow((t - .12) / .88, 1.7) * .84), 40, 20), (x, y, z) => z < -2.35 ? '#4b565d' : Math.abs(y - 1.62) < .13 ? C : R, 'plastic');
    k.cyl(.62, .5, .3, '#39434a', [0, 0, -3.45], [Math.PI / 2, 0, 0], 'metal'); k.ball(.2, C, [0, 0, -3.65], [1, 1, 1.6], 'plastic'); for (const a of [.3, .3 + Math.PI]) k.add(panel((u, v) => { const l = v * 1.45; return [Math.cos(a) * l + (u - .5) * .22 * -Math.sin(a), Math.sin(a) * l + (u - .5) * .22 * Math.cos(a), (u - .5) * .1 + l * l * .22]; }, 3, 8, .03), '#5a3b22', 'matte', [0, 0, -3.72]);
    const wing = (sp, ch, x, y, z, rz) => k.add(panel((u, v) => { const s = (u - .5) * 2, c = ch * (1 - .25 * s * s); return [s * sp, .07 * Math.sin(v * 3.1), (v - .4) * c]; }, 18, 6, .09), (px) => Math.abs(Math.abs(px) - sp * .72) < .16 ? C : R, 'plastic', [x, y, z], [0, 0, rz]); wing(5.0, 1.55, 0, -.32, -1.0, 0); wing(4.7, 1.35, 0, 1.45, -1.15, 0); wing(1.7, .85, 0, .42, 4.0, 0);
    for (const s of [-1, 1]) for (const x of [1.1, 3.4]) for (const z of [-1.4, -.7]) k.cyl(.035, .035, 1.75, WOOD_, [s * x, .55, z], [0, 0, 0]); k.add(extrude([[0, 0], [1.0, 0], [1.05, 1.1], [.55, 1.35]], .06, .02), R, 'plastic', [.03, .4, 3.55], [0, -Math.PI / 2, 0]); k.cyl(.33, .33, .1, '#1d2429', [0, .68, -.2]); k.add(panel((u, v) => [(u - .5) * .7, v * .32, -.1 * v - .15 * (1 - 4 * (u - .5) * (u - .5))], 8, 3, .015), '#a9dff0', 'glass', [0, .68, -.5]);
    k.pop(); for (const s of [-1, 1]) { k.torus(.32, .1, '#22282c', [s * .8, .3, -1.8], [0, Math.PI / 2, 0]); k.add(sweep([[s * .8, .35, -1.8], [s * .35, 1.05, -1.5]], .04, 4, 6), '#5b666d', 'metal'); } pts = [[0, 2.9, -1], [3.5, 3, -1], [-3.5, 3, -1], [0, 2.2, 3], [0, 1.8, -3]];
  } else if (id === 'ship') {
    g.rotation.set(-.07, 0, .2); const W = '#8a5a30', W2 = '#6d4322'; const hw = z => 1.95 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(z / 6.4), z < 0 ? 2.1 : 5)), .6), sheer = z => 2.5 + .035 * z * z + (z > 3 ? .5 : 0) * 0;
    for (const s of [-1, 1]) k.add(panel((u, v) => { const z = -6.3 + u * 11.9, a = v * Math.PI / 2; return [s * hw(z) * Math.pow(Math.sin(a), .7) , (1 - Math.pow(Math.cos(a), 1.2)) * sheer(z), z]; }, 40, 14, .1), (x, y) => (Math.floor(y * 3.4) % 2 ? W : W2), 'matte');
    k.add(panel((u, v) => { const z = -5.6 + v * 11; return [(u - .5) * 2 * hw(z) * .97, sheer(z) - .5, z]; }, 8, 22, .08), (x) => Math.floor(x * 3.2 + 50) % 2 ? '#a87a48' : '#9a6c3c'); for (const s of [-1, 1]) k.add(sweep([-6, -4, -2, 0, 2, 4, 5.5].map(z => [s * hw(z), sheer(z), z]), .08, 40, 7), '#4c2d15');
    k.box(2.9, 1.5, 2.3, W, [0, 3.6, 4.2], [0, 0, 0], 'matte', .06); k.box(3.2, .14, 2.6, '#4c2d15', [0, 4.4, 4.2]); for (const x of [-.75, .75]) k.box(.5, .5, .06, '#ffd98a', [x, 3.75, 5.38], [0, 0, 0], 'glow', .2); k.box(.75, 1.15, .06, '#4c2d15', [0, 3.35, 3.04]);
    k.cyl(.13, .19, 6.8, '#5d3a1c', [0, 5.2, -.6], [.06, 0, -.05]); k.cyl(.1, .15, 4.2, '#5d3a1c', [0, 4.1, -3.7], [.03, 0, .1]); k.add(sweep([[0, 3.6, -5.6], [0, 4.3, -7.2], [0, 4.7, -8.2]], .1, 8, 8), '#5d3a1c'); k.cyl(.08, .08, 4.4, '#5d3a1c', [.1, 6.9, -.75], [0, 0, Math.PI / 2 + .1]);
    k.add(panel((u, v) => { const x = (u - .5) * 3.9, rag = v > .8 ? .35 * Math.sin(u * 23) : 0; return [x + .1, 6.85 - v * (2.7 + rag) + x * .1, -.85 - .75 * Math.sin(v * 3) * (1 - x * x * .12)]; }, 26, 12, .02), '#e9dfc8'); k.box(.95, .6, .02, '#1c2024', [.55, 8.35, -.8], [0, .1, .05], 'matte', 0); k.ball(.13, '#fff', [.55, 8.38, -.84], [1, 1, .3]); k.box(.42, .05, .03, '#fff', [.55, 8.2, -.83], [0, 0, .4]); k.box(.42, .05, .03, '#fff', [.55, 8.2, -.83], [0, 0, -.4]);
    for (const s of [-1, 1]) for (const z of [-2.2, 0, 2]) { k.cyl(.13, .17, .7, '#2b3136', [s * hw(z) * .98, 1.75, z], [0, 0, Math.PI / 2], 'metal'); } k.cyl(.3, .3, .5, W, [.7, 2.35, 1.6]); k.cyl(.3, .3, .5, W, [-.6, 2.35, 1.9]); pts = [[0, 4.5, 4.2], [0, 3, 0], [0, 3.6, -5], [1.8, 2.4, 1], [-1.8, 2.4, 1]];
  } else if (id === 'temple') {
    const S = '#e2c48f', S2 = '#cda76c'; for (let i = 0; i < 3; i++) k.box(9 - i, .35, 11 - i, i % 2 ? S2 : S, [0, .17 + i * .35, 0], [0, 0, 0], 'matte', .06); const col = (x, z, h, fallen) => { k.push([x, 1.05, z]); k.cyl(.55, .6, .22, S2, [0, .1, 0], [0, 0, 0], 'matte', 20); k.add(lathe([[.4, .2], [.44, .5], [.36, h - .4], [.38, h]], 20), (px, py) => (Math.floor(py * 1.3) % 3 === 0 ? '#19a89b' : S)); if (!fallen) { k.add(lathe([[.38, h], [.62, h + .35], [.62, h + .45], [0, h + .45]], 20), '#d8643c'); } else k.add(stone(.36, x * 9 + z, 1), S2, 'flat', [.2, h, 0]); k.pop(); };
    for (const z of [-3.6, -1.2, 1.2, 3.6]) { col(-2.9, z, 2.9, z === 1.2); col(2.9, z, z === 3.6 ? 1.4 : 2.9, z === 3.6); } k.box(7.2, .55, .9, S, [0, 4.7, -3.6], [0, 0, 0], 'matte', .06); k.box(.9, .55, 3.3, S, [2.9, 4.7, -2.4], [0, 0, 0], 'matte', .06); k.box(.9, .5, 2.6, S2, [-3.6, 1.4, 2.7], [.1, .4, .12], 'matte', .06); k.box(4.6, .1, .06, '#19a89b', [0, 4.72, -4.08], [0, 0, 0], 'plastic');
    // Der heilige Teelöffel
    k.box(1.5, .9, 1.5, S2, [0, 1.5, 0], [0, 0, 0], 'matte', .06); k.box(1.2, .2, 1.2, '#ffc63a', [0, 2.0, 0], [0, 0, 0], 'metal', .1); k.add(panel((u, v) => { const a = u * TAU; return [Math.cos(a) * .42 * v, Math.sin(a) * .62 * v, .22 * (v * v - 1)]; }, 32, 8, .05, true), '#ffc63a', 'metal', [0, 4.05, 0], [0, Math.PI, 0]); k.add(sweep([[0, 3.5, 0], [0, 3.0, .05], [0, 2.1, 0]], t => [.08 + .05 * t, .06], 14, 10), '#ffc63a', 'metal'); k.torus(.95, .035, '#fff2b8', [0, 4.0, .3], [0, 0, 0], 'glow'); pts = [[-2.9, 4, -3.6], [2.9, 4, -3.6], [0, 4.4, 0], [-2.9, 3, 3.6], [0, 1.3, 4.5]];
  } else if (id === 'ufo') {
    g.rotation.set(.2, 0, -.26); g.position.y = .6; const M = '#aebcc6'; k.add(lathe([[0, .2], [1.2, .3], [2.6, .85], [3.7, 1.25], [3.75, 1.4], [2.7, 1.85], [1.55, 2.15], [1.4, 2.15], [0, 2.1]], 44), (x, y, z) => { const r = Math.hypot(x, z); return Math.abs(r - 2.2) < .06 || Math.abs(r - 3.1) < .04 ? '#66757f' : M; }, 'metal'); k.torus(3.72, .1, '#6c7b85', [0, 1.33, 0], [Math.PI / 2, 0, 0], 'metal');
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.ball(.15, i % 2 ? '#6affc0' : '#ff5ad1', [Math.cos(a) * 3.2, 1.68, Math.sin(a) * 3.2], [1, .6, 1], 'glow'); } k.ball(1.5, '#9ff0e0', [0, 2.1, 0], [1, .95, 1], 'glass', 28); for (let i = 0; i < 3; i++) { const a = i / 3 * TAU; k.add(sweep([[Math.cos(a) * 1.7, .5, Math.sin(a) * 1.7], [Math.cos(a) * 2.5, -.5, Math.sin(a) * 2.5]], .08, 5, 8), '#5b6a74', 'metal'); }
    k.ball(.34, '#8bd45a', [0, 2.75, 0], [1.1, 1.25, 1], 'plastic'); k.cyl(.12, .2, .5, '#8bd45a', [0, 2.25, 0], [0, 0, 0], 'plastic'); for (const s of [-1, 1]) k.ball(.12, '#0c1210', [s * .16, 2.8, -.27], [.8, 1.25, .5], 'plastic'); k.box(.7, .06, .3, '#39454d', [0, 2.35, -.7], [.4, 0, 0], 'plastic'); k.box(.9, .32, .03, '#ffc629', [0, 1.02, 3.42], [-.9, 0, 0], 'plastic', .1); pts = [[0, 3.4, 0], [3, 1.6, 0], [-3, 1.6, 0], [0, 1.6, 3], [0, 1.6, -3]];
  }
  const b = k.build(); g.add(b); g.userData.pts = pts.map(p => new THREE.Vector3(...p)); return g;
}
const WOOD_ = '#8a5a30';

// ---------- Deko ----------
export function buildCactus(seed) {
  const k = new Kit(), R = rng(seed), h = 1.6 + R() * 1.6, G = '#5a9e52', G2 = '#467f43', col = (x, y, z) => Math.sin(Math.atan2(z, x) * 9) > .1 ? G : G2;
  k.add(lathe([[0, -.6], [.2, -.6], [.23, .3], [.25, h * .6], [.2, h * .92], [.09, h], [0, h + .02]], 18), col);
  const n = 1 + (R() * 3 | 0); for (let i = 0; i < n; i++) { const a = i / n * TAU + R(), y = h * (.35 + R() * .25), u = .35 + R() * .5, c = Math.cos(a), s = Math.sin(a); k.add(sweep([[c * .15, y, s * .15], [c * .5, y + .04, s * .5], [c * .6, y + .25, s * .6], [c * .6, y + .25 + u, s * .6]], t => .13 * (t > .93 ? .55 : 1), 18, 12), G); if (R() < .6) k.ball(.07, '#ff5f93', [c * .6, y + .3 + u, s * .6], [1, .8, 1]); }
  if (R() < .7) k.ball(.09, '#ff5f93', [0, h + .03, 0], [1, .8, 1]); return k.build();
}
export function buildBush(seed) { const k = new Kit(), R = rng(seed); for (let i = 0; i < 22; i++) { const a = R() * TAU, l = .35 + R() * .5; k.add(sweep([[0, 0, 0], [Math.cos(a) * l * .4, l * .6, Math.sin(a) * l * .4], [Math.cos(a) * l, l * (.5 + R() * .5), Math.sin(a) * l]], t => .018 * (1 - t * .8), 5, 4), R() < .5 ? '#b08a4a' : '#8f6c38'); } return k.build(); }
export function buildTumble() { const k = new Kit(), R = rng(12); for (let i = 0; i < 26; i++) k.torus(.34 + R() * .1, .011, R() < .5 ? '#b08a4a' : '#8a6836', [0, 0, 0], [R() * 6, R() * 6, 0], 'matte', TAU * (.5 + R() * .4), 18); return k.build(); }
export function buildPalm(seed) {
  const k = new Kit(), R = rng(seed), h = 4 + R() * 1.4, b = .5 + R() * .7; k.add(sweep([[0, -.4, 0], [b * .15, h * .4, 0], [b, h, 0]], t => .19 - t * .08 + .018 * Math.sin(t * 90), 60, 9), (x, y) => Math.sin(y * 13) > 0 ? '#9c6e40' : '#85592f');
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + R() * .3, l = 1.9 + R() * .7, dr = .7 + R() * .8; k.add(panel((u, v) => { const x = (u - .5) * 2, w = .3 * Math.sin(Math.min(1, v * 1.15 + .1) * 3) * (.72 + .28 * Math.sin(v * 60)); return [x * w, .55 * Math.sin(v * 2.3) - v * v * dr - Math.abs(x) * .12, -v * l]; }, 4, 16, .012), i % 2 ? '#4c9a4f' : '#3d8544', 'matte', [b, h, 0], [0, a, 0]); }
  for (let i = 0; i < 4; i++) k.ball(.12, '#6b4423', [b + Math.cos(i * 1.7) * .17, h - .12, Math.sin(i * 1.7) * .17]); return k.build();
}
export function buildSignpost(lang) {
  const k = new Kit(); k.box(.12, 1.9, .12, '#8a5729', [0, .9, 0], [0, 0, .04]); const g = k.build();
  const mk = (txt, y, r, col) => {
    const tex = flip => canvasTex(512, 128, (x) => { if (flip) { x.translate(512, 0); x.scale(-1, 1); } x.fillStyle = col; x.beginPath(); x.moveTo(4, 8); x.lineTo(430, 8); x.lineTo(506, 64); x.lineTo(430, 120); x.lineTo(4, 120); x.closePath(); x.fill(); if (flip) return; x.fillStyle = '#fff'; x.font = '66px "Lilita One"'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, 215, 68); });
    const q = new THREE.Group(); for (const f of [0, 1]) { const p = new THREE.Mesh(new THREE.PlaneGeometry(1.3, .325), new THREE.MeshStandardMaterial({ map: tex(f), alphaTest: .5, roughness: .8 })); p.position.set(.35, 0, .08); p.rotation.y = f * Math.PI; if (!f) p.castShadow = true; q.add(p); } q.position.y = y; q.rotation.y = r; g.add(q);
  };
  const T = lang === 'en' ? ['Outer space', 'Sand', 'More sand'] : ['Weltall', 'Sand', 'Mehr Sand'];
  mk(T[0], 1.68, .25, '#12a99b'); mk(T[1], 1.32, -.3, '#d8643c'); mk(T[2], .96, .1, '#c98a2c'); return g;
}

// ---------- Helfer ----------
export function buildHelper(id) {
  const k = new Kit(), u = {};
  if (id === 'intern') {
    k.box(.4, .5, .26, '#f6f7f8', [0, .98, 0], [0, 0, 0], 'matte', .35); k.box(.07, .3, .02, '#d8322a', [0, .98, -.135], [0, 0, 0]); k.box(.42, .16, .28, '#2f4a6b', [0, .73, 0], [0, 0, 0], 'matte', .3); k.ball(.19, '#e9ad84', [0, 1.44, 0], [.95, 1.05, .95]); k.ball(.2, '#5b3b20', [0, 1.5, .03], [1, .85, 1]); k.ball(.035, '#e39a70', [0, 1.42, -.19]); for (const s of [-1, 1]) { k.ball(.035, '#fff', [s * .07, 1.47, -.16], 1, 'plastic'); k.ball(.018, '#111', [s * .07, 1.47, -.19], 1, 'plastic'); k.torus(.045, .008, '#222', [s * .07, 1.47, -.185], [0, 0, 0], 'plastic'); }
    k.cyl(.26, .27, .02, '#ffc629', [0, 1.6, 0]); k.ball(.19, '#ffc629', [0, 1.6, 0], [1, .75, 1], 'plastic'); u.legs = [-1, 1].map(s => { const l = new Kit(); l.cap(.065, .42, '#2f4a6b', [0, -.3, 0]); l.box(.11, .08, .22, '#3a2a1e', [0, -.62, -.04], [0, 0, 0], 'matte', .3); const o = l.build(); o.position.set(s * .11, .67, 0); return o; });
    u.arms = [-1, 1].map(s => { const l = new Kit(); l.cap(.05, .36, '#f6f7f8', [0, -.2, 0]); l.ball(.06, '#e9ad84', [0, -.45, 0]); const o = l.build(); if (s > 0) { const t = buildTool('teaspoon'); t.position.set(0, -.47, -.02); t.scale.setScalar(1.6); o.add(t); } o.position.set(s * .26, 1.18, 0); return o; });
  } else if (id === 'robot') {
    const Y = '#ff9d1c'; for (const s of [-1, 1]) { k.box(.18, .3, .95, '#262c31', [s * .4, .17, 0], [0, 0, 0], 'matte', .45); for (let i = 0; i < 3; i++) k.cyl(.1, .1, .2, '#8b98a0', [s * .4, .17, -.3 + i * .3], [0, 0, Math.PI / 2], 'metal', 14); } k.box(.62, .42, .74, Y, [0, .52, 0], [0, 0, 0], 'plastic', .25); k.box(.5, .1, .5, '#2a3238', [0, .76, .06], [0, 0, 0], 'plastic', .3); k.cyl(.06, .08, .16, '#8b98a0', [0, .85, -.08], [0, 0, 0], 'metal');
    k.box(.46, .3, .32, '#eef2f3', [0, 1.05, -.08], [0, 0, 0], 'plastic', .35); k.box(.38, .2, .02, '#10191e', [0, 1.05, -.245], [0, 0, 0], 'plastic', .2); for (const s of [-1, 1]) k.ball(.042, '#5ff0ff', [s * .09, 1.06, -.258], [1, 1.25, .4], 'glow'); k.cyl(.008, .008, .2, '#8b98a0', [.14, 1.28, 0], [0, 0, 0], 'metal'); k.ball(.03, '#ff4b3a', [.14, 1.39, 0], 1, 'glow'); u.arms = [(() => { const l = new Kit(); l.box(.09, .09, .5, '#8b98a0', [0, 0, -.25], [0, 0, 0], 'metal'); l.add(panel((a, v) => { const x = (a - .5) * 2; return [x * .26, .14 * (1 - v) * (1 - v), -v * .32]; }, 6, 8, .02), '#6b7880', 'metal', [0, -.05, -.45]); const o = l.build(); o.position.set(0, .45, -.3); return o; })()];
  } else {
    k.box(.7, .22, .7, '#f3f5f6', [0, 0, 0], [0, 0, 0], 'plastic', .45); k.box(.44, .1, .44, '#12a99b', [0, .13, 0], [0, 0, 0], 'plastic', .4); k.ball(.12, '#10191e', [0, -.06, -.32], 1, 'plastic'); k.ball(.05, '#ff4b3a', [0, -.05, -.42], 1, 'glow'); u.rotors = []; for (const x of [-1, 1]) for (const z of [-1, 1]) { k.add(sweep([[x * .25, .02, z * .25], [x * .75, .08, z * .75]], .045, 5, 8), '#39434a', 'plastic'); k.cyl(.07, .08, .14, '#39434a', [x * .75, .1, z * .75], [0, 0, 0], 'plastic'); const r = new Kit(); r.box(.95, .012, .07, '#2a3238', [0, 0, 0], [0, 0, 0], 'plastic', 0); r.box(.07, .012, .95, '#2a3238', [0, 0, 0], [0, 0, 0], 'plastic', 0); const o = r.build(); o.position.set(x * .75, .19, z * .75); u.rotors.push(o); }
    for (const x of [-.3, .3]) k.cyl(.012, .012, .8, '#8b98a0', [x, -.5, 0], [0, 0, x * .4], 'metal'); k.add(lathe([[0, -1.35], [.3, -1.3], [.42, -.9], [.4, -.9], [.28, -1.25], [0, -1.3]], 22), '#ff9d1c', 'plastic');
  }
  const load = new THREE.Mesh(new THREE.SphereGeometry(id === 'drone' ? .38 : .16, 14, 8, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dfae66', roughness: .95 })); load.scale.y = .8; load.position.set(...({ intern: [.26, .8, -.42], robot: [0, .8, .1], drone: [0, -.98, 0] })[id]); load.visible = false;
  const g = new THREE.Group(); g.add(k.build(), load); for (const a of ['legs', 'arms', 'rotors']) u[a]?.forEach(o => g.add(o)); Object.assign(g.userData, u, { load }); return g;
}

export function buildRocket() {
  const k = new Kit(), W = '#f3efe4', R = '#d8392f', T = '#12a99b';
  k.add(lathe([[0, .9], [.95, .9], [1.25, 1.6], [1.5, 3.2], [1.5, 5.0], [1.25, 6.6], [.8, 7.9], [.3, 8.8], [0, 9.1]], 40), (x, y) => y > 7.1 ? R : y > 6.9 ? '#ffc63a' : (y > 2.1 && y < 2.5) ? T : (y > 1.75 && y < 1.95) ? '#ffc63a' : W, 'plastic');
  k.torus(.62, .1, '#ffc63a', [0, 5.2, -1.38], [-.03, 0, 0], 'metal'); k.ball(.58, '#1d4654', [0, 5.2, -1.36], [1, 1, .22], 'plastic'); k.ball(.2, '#bdeef5', [-.18, 5.4, -1.46], [1, .6, .3], 'plastic'); k.torus(.3, .06, '#ffc63a', [0, 3.6, -1.52], [0, 0, 0], 'metal'); k.ball(.27, '#1d4654', [0, 3.6, -1.5], [1, 1, .22], 'plastic');
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + Math.PI / 4; k.push([0, 0, 0], [0, a, 0]); k.add(extrude([[1.15, 2.9], [1.45, 3.1], [2.6, 1.3], [2.7, -.1], [2.35, 0], [1.9, .9], [1.0, 1.3]], .14, .04), R, 'plastic', [0, 0, -.07]); k.ball(.17, '#ffc63a', [2.52, 0, 0], 1, 'metal'); k.pop(); }
  k.add(lathe([[.4, 1.0], [.55, .8], [.85, .25], [.78, .25], [.48, .8]], 28), '#4b555c', 'metal'); k.torus(1.0, .06, '#ffc63a', [0, 1.05, 0], [Math.PI / 2, 0, 0], 'metal'); k.cyl(.02, .04, 1.1, '#cfd6da', [0, 9.5, 0], [0, 0, 0], 'metal'); k.ball(.09, '#ff5a3c', [0, 10.05, 0], 1, 'glow');
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; k.ball(.05, '#9aa6ab', [Math.cos(a) * 1.5, 4.55, Math.sin(a) * 1.5], 1, 'metal'); } return k.build();
}

export function buildChamber() { // Inneres der Pyramide
  const g = new THREE.Group(), wall = canvasTex(1024, 512, (c, w, h) => { const R = rng(21); c.fillStyle = '#b98a4e'; c.fillRect(0, 0, w, h); for (let j = 0; j < 5; j++) for (let i = -1; i < 9; i++) { const v = 170 + R() * 34; c.fillStyle = `rgb(${v + 14},${v * .77},${v * .46})`; rr(c, i * 128 + (j % 2 ? 60 : 0) + 3, j * 103 + 3, 122, 97, 7); c.fill(); }
    c.fillStyle = 'rgba(70,35,15,.75)'; c.font = '84px "Lilita One"'; for (let i = 0; i < 8; i++) { const x = 64 + i * 128, y = 250; c.save(); c.translate(x, y); c.lineWidth = 9; c.strokeStyle = 'rgba(70,35,15,.72)'; c.lineCap = 'round'; const d = [() => { c.beginPath(); c.ellipse(0, -36, 19, 27, 0, 0, 7); c.stroke(); c.beginPath(); c.moveTo(0, -8); c.lineTo(0, 62); c.stroke(); }, () => { c.beginPath(); c.moveTo(-42, 0); c.quadraticCurveTo(0, -38, 42, 0); c.quadraticCurveTo(0, 32, -42, 0); c.stroke(); c.beginPath(); c.arc(0, -2, 11, 0, 7); c.fill(); }, () => { for (let q = 0; q < 3; q++) { c.beginPath(); for (let x2 = -40; x2 <= 40; x2 += 8) c.lineTo(x2, -28 + q * 28 + (x2 / 8 % 2 ? 7 : -7)); c.stroke(); } }, () => { c.beginPath(); c.moveTo(-28, 58); c.lineTo(0, -40); c.lineTo(28, 58); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(0, -48); c.lineTo(0, -78); c.stroke(); for (let q = -2; q <= 2; q++) { c.beginPath(); c.arc(q * 20, -92 + Math.abs(q) * 6, 5, 0, 7); c.fill(); } }]; d[i % 4](); c.restore(); } });
  wall.wrapS = THREE.RepeatWrapping; const W = 22, H = 16, k = new Kit();
  for (let s = 0; s < 4; s++) { const t = wall.clone(); t.repeat.set(2, 2.4); t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; const p = plane(W, H * 1.12, t); p.rotation.order = 'YXZ'; p.rotation.set(.32, s * Math.PI / 2, 0); const d = W / 2 - 2.6; p.position.set(-Math.sin(s * Math.PI / 2) * d, H / 2 - .1, -Math.cos(s * Math.PI / 2) * d); p.receiveShadow = true; g.add(p); }
  const fl = plane(W + 2, W + 2, (() => { const t = canvasTex(512, 512, (c, w) => { const R = rng(2); c.fillStyle = '#6b4a2a'; c.fillRect(0, 0, w, w); for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const v = 140 + R() * 40; c.fillStyle = `rgb(${v + 10},${v * .78},${v * .5})`; rr(c, i * 128 + 3, j * 128 + 3, 122, 122, 8); c.fill(); } }); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(3, 3); return t; })()); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; g.add(fl);
  k.cyl(3.3, 3.7, .35, '#d9a866', [0, .17, 0], [0, 0, 0], 'matte', 40); k.torus(3.3, .1, '#ffc63a', [0, .36, 0], [Math.PI / 2, 0, 0], 'metal'); k.torus(2.4, .06, '#19c5b5', [0, .37, 0], [Math.PI / 2, 0, 0], 'glow');
  const fires = []; for (const [x, z] of [[-6.2, -6.2], [6.2, -6.2], [-6.2, 6.2], [6.2, 6.2]]) { k.add(lathe([[0, 0], [.5, 0], [.25, .3], [.18, 1.4], [.55, 1.8], [.6, 2.0], [.5, 2.0], [0, 1.75]], 20), '#b8863c', 'metal', [x, 0, z]); fires.push([x, 2.05, z]); }
  const R = rng(5); for (let i = 0; i < 90; i++) { const a = R() * TAU, d = 6.6 + R() * 1.6; k.cyl(.12, .12, .03, '#ffc63a', [Math.cos(a) * d, .03 + R() * .15, Math.sin(a) * d * .98], [R() * .8, 0, R() * .8], 'metal', 12); } for (const [x, z, r] of [[7, 0, 1.5], [-7, .6, -1.6], [-6.9, -2.2, -1.4]]) { k.push([x, 0, z], [0, r, 0], 2.4); k.box(.46, .22, .3, '#8a5426', [0, .12, 0], [0, 0, 0], 'matte', .08); k.add(new THREE.CylinderGeometry(.15, .15, .46, 16, 1, false, 0, Math.PI), '#9c6230', 'matte', [0, .23, 0], [0, 0, Math.PI / 2]); for (const q of [-.18, .18]) k.box(.035, .24, .312, '#c99a3a', [q, .12, 0], [0, 0, 0], 'metal', .1); k.pop(); }
  for (const s of [-1, 1]) { k.push([s * 3.2, 0, 7.3]); k.box(1, 4.6, .8, '#c99655', [0, 2.3, 0], [0, 0, 0], 'matte', .05); k.pop(); } k.box(7.6, .9, .9, '#d9a866', [0, 4.9, 7.3], [0, 0, 0], 'matte', .06); k.box(5.4, 4.6, .2, '#fff1cf', [0, 2.3, 7.75], [0, 0, 0], 'glow', 0);
  g.add(k.build()); g.userData.fires = fires; return g;
}
