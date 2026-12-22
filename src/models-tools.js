// Werkzeuge, Hände, Behälter und kleine Funde. Werkzeuge zeigen nach -Z, Griff im Ursprung.
import * as THREE from 'three';
import { Kit, panel, sweep, lathe, extrude, stone } from './kit.js';
import { TAU, rng } from './util.js';

const STEEL = '#c9d2d6', DARK = '#2b3238', WOOD = '#a5692f', WOOD2 = '#7d4a1f';
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

// Löffelschale: rx halbe Breite, rz halbe Länge, d Tiefe; Zentrum bei z
const bowl = (rx, rz, d, th = 0.004, egg = 0.18) => panel((u, v) => { const a = u * TAU, w = 1 - egg * Math.sin(a) * v; return [Math.cos(a) * rx * v * w, d * (v * v - 1), -Math.sin(a) * rz * v]; }, 36, 10, th, true);
function spoon(k, o) {
  const { rx, rz, d, len, col, mat = 'metal', w = 0.012, tipW = 0.02 } = o;
  k.add(bowl(rx, rz, d, o.th || 0.004), col, mat, [0, 0, -len]);
  k.add(sweep([[0, 0, -len + rz * 0.96], [0, d * 0.25, -len + rz * 1.35], [0, d * 0.75, -len * 0.45], [0, d * 0.2, -0.02], [0, 0, 0.11 * (o.hs || 1)]], t => { const e = t > 0.75 ? (t - 0.75) * 4 : 0; return [w * (1 - t * 0.25) + tipW * Math.sin(e * 1.5) * 0.9, w * 0.42]; }, 34, 10), col, mat);
}
const blade = (w, l, curve, tip = 0.5, th = 0.006) => panel((u, v) => { const x = (u - 0.5) * 2, end = 1 - tip * x * x; return [x * w * (1 - 0.12 * v), curve * x * x + 0.35 * curve * (1 - v) * (1 - v), -v * l * end]; }, 18, 12, th);

export function buildTool(id) {
  const k = new Kit(); let tip = V3(0, 0, -0.4), pile = 0.05, extra = null, two = false, grip2 = null;
  switch (id) {
    case 'teaspoon': spoon(k, { rx: 0.036, rz: 0.054, d: 0.018, len: 0.30, col: '#c3cbd0', w: 0.008, tipW: 0.012 }); tip.set(0, 0.002, -0.30); pile = 0.034; break;
    case 'tablespoon': spoon(k, { rx: 0.056, rz: 0.084, d: 0.028, len: 0.38, col: '#e6e2d2', w: 0.011, tipW: 0.016 }); k.ball(0.011, '#c8443c', [0, 0.006, 0.09], [1, 0.6, 1.4], 'plastic'); tip.set(0, 0.002, -0.38); pile = 0.054; break;
    case 'ladle':
      k.add(bowl(0.085, 0.085, 0.075, 0.005, 0), STEEL, 'metal', [0, -0.03, -0.46]);
      k.add(sweep([[0, -0.03, -0.375], [0, 0.03, -0.36], [0, 0.055, -0.28], [0, 0.03, -0.1], [0, 0, 0.1]], t => [0.012, 0.006], 30, 10), STEEL, 'metal');
      k.cap(0.02, 0.16, '#1f2a30', [0, 0.004, 0.03], [Math.PI / 2, 0, 0], 'plastic'); k.torus(0.018, 0.005, STEEL, [0, 0, 0.145], [0, Math.PI / 2, 0], 'metal');
      tip.set(0, -0.03, -0.46); pile = 0.08; break;
    case 'toyshovel':
      k.add(blade(0.095, 0.22, 0.05, 0.35, 0.008), '#e8362e', 'plastic', [0, -0.02, -0.34]);
      k.add(sweep([[0, 0.02, -0.37], [0, 0.02, -0.25], [0, 0, 0.02]], [0.017, 0.015], 14, 10), '#ffc928', 'plastic');
      k.torus(0.05, 0.015, '#ffc928', [0, 0, 0.065], [Math.PI / 2, 0, 0], 'plastic'); k.add(extrude(star(0.028, 0.012), 0.006, 0.002), '#ffe27a', 'plastic', [0, 0.008, -0.44], [-Math.PI / 2 - 0.1, 0, 0]);
      tip.set(0, 0.0, -0.45); pile = 0.088; break;
    case 'trowel':
      k.add(panel((u, v) => { const x = (u - .5) * 2, w = 0.09 * Math.sqrt(Math.max(0, 1 - Math.pow(v, 2.4))) + 0.002; return [x * w, 0.035 * x * x, -v * 0.3]; }, 16, 16, 0.005), STEEL, 'metal', [0, -0.03, -0.24]);
      k.add(sweep([[0, -0.028, -0.29], [0, -0.01, -0.21], [0, 0.012, -0.17], [0, 0, -0.06]], [0.013, 0.013], 18, 10), '#9aa6ab', 'metal');
      k.add(lathe([[0, -.1], [.022, -.095], [.026, -.05], [.02, .02], [.026, .08], [.018, .105], [0, .11]], 18), WOOD, 'plastic', [0, 0, 0.01], [Math.PI / 2, 0, 0]); k.cyl(0.0225, 0.0225, 0.014, '#c43d2e', [0, 0, 0.06], [Math.PI / 2, 0, 0], 'plastic');
      tip.set(0, -0.02, -0.37); pile = 0.1; break;
    case 'spade':
      k.add(blade(0.13, 0.34, 0.06, 0.38, 0.007), '#8d9aa1', 'metal', [0, -0.04, -0.62]);
      k.add(sweep([[0, 0, -0.74], [0, 0.0, -0.6], [0, 0.0, -0.5]], t => 0.026 - t * 0.003, 12, 12), '#6f7c83', 'metal'); k.add(sweep([[0, 0, -0.56], [0, 0.012, -0.2], [0, 0, 0.18]], [0.0205, 0.0205], 16, 12), WOOD, 'matte');
      k.cyl(0.018, 0.018, 0.13, '#c43d2e', [0, 0, 0.3], [0, 0, Math.PI / 2], 'plastic'); for (const s of [-1, 1]) k.add(sweep([[0, 0, 0.17], [s * 0.03, 0, 0.21], [s * 0.06, 0, 0.3]], 0.011, 10, 8), WOOD2);
      tip.set(0, -0.01, -0.80); pile = 0.13; two = true; grip2 = V3(0, 0, -0.36); break;
    case 'snow':
      k.add(panel((u, v) => { const x = (u - .5) * 2; return [x * 0.25, 0.14 * Math.pow(1 - v, 2.6) + 0.018 * x * x * x * x, -v * 0.36]; }, 18, 14, 0.008), '#1f7ed0', 'plastic', [0, -0.05, -0.60]);
      for (const x of [-.15, -.05, .05, .15]) k.add(sweep([[x, 0.09, -0.605], [x, 0.0, -0.68], [x, -0.04, -0.82]], 0.006, 10, 6), '#5aa9ec', 'plastic');
      k.box(0.5, 0.008, 0.02, STEEL, [0, -0.052, -0.955], [0, 0, 0], 'metal'); k.add(sweep([[0, 0.0, -0.66], [0, 0.0, -0.3], [0, 0, 0.2]], 0.019, 14, 12), '#dfe5e8', 'metal');
      k.cap(0.02, 0.13, '#20262b', [0, 0, 0.29], [0, 0, Math.PI / 2], 'plastic'); for (const s of [-1, 1]) k.add(sweep([[0, 0, 0.19], [s * 0.05, 0, 0.22], [s * 0.075, 0, 0.29]], 0.011, 10, 8), '#20262b', 'plastic');
      tip.set(0, 0.0, -0.80); pile = 0.2; two = true; grip2 = V3(0, 0, -0.32); break;
    case 'vacuum':
      k.add(sweep([[0, 0, -0.62], [0, 0.0, -0.4], [0, 0.0, 0.0], [0.02, -0.05, 0.2]], t => 0.036 - 0.004 * t, 20, 14), DARK, 'plastic');
      for (let i = 0; i < 13; i++) k.torus(0.036, 0.0055, '#46515a', [0, 0, -0.12 - i * 0.035], [0, 0, 0], 'plastic', TAU, 18);
      k.add(lathe([[.04, 0], [.045, .04], [.1, .16], [.112, .18], [.104, .182], [.04, .05]], 28), '#ff7a1a', 'plastic', [0, 0, -0.60], [-Math.PI / 2, 0, 0]); k.torus(0.108, 0.009, '#ffd9b0', [0, 0, -0.78], [0, 0, 0], 'plastic');
      k.box(0.09, 0.1, 0.2, '#ff7a1a', [0, 0.05, -0.02], [0, 0, 0], 'plastic', .3); k.box(0.05, 0.02, 0.09, DARK, [0, 0.105, -0.02], [0, 0, 0], 'plastic'); k.ball(0.012, '#59ffb0', [0, 0.118, -0.045], 1, 'glow');
      k.add(sweep([[0.02, -0.05, 0.2], [0.1, -0.18, 0.3], [0.3, -0.35, 0.35]], 0.036, 16, 12), '#39434b', 'plastic');
      tip.set(0, 0, -0.80); pile = 0; two = true; grip2 = V3(0, -0.01, -0.3); break;
    case 'excavator':
      k.box(0.09, 0.1, 0.34, '#ffb81c', [0, 0.02, -0.05], [0, 0, 0], 'plastic', .2); k.box(0.07, 0.06, 0.12, DARK, [0, 0.085, 0.02], [0, 0, 0], 'plastic', .2);
      k.box(0.06, 0.075, 0.36, '#ffb81c', [0, 0.1, -0.36], [0.45, 0, 0], 'plastic', .2); k.box(0.055, 0.065, 0.3, '#ffb81c', [0, 0.09, -0.62], [-0.6, 0, 0], 'plastic', .2);
      k.cyl(0.013, 0.013, 0.3, STEEL, [0.048, 0.04, -0.28], [Math.PI / 2 + .4, 0, 0], 'metal'); k.cyl(0.021, 0.021, 0.16, DARK, [0.048, -0.005, -0.19], [Math.PI / 2 + .4, 0, 0], 'plastic'); k.cyl(0.012, 0.012, 0.24, STEEL, [-0.045, 0.14, -0.55], [Math.PI / 2 - .5, 0, 0], 'metal');
      for (const z of [-0.2, -0.51]) k.cyl(0.03, 0.03, 0.12, '#4b555c', [0, z === -0.2 ? 0.03 : 0.17, z], [0, 0, Math.PI / 2], 'metal'); k.box(0.066, 0.01, 0.12, DARK, [0, 0.142, -0.37], [0.45, 0, 0], 'plastic');
      k.add(panel((u, v) => { const x = (u - .5) * 2, a = v * 2.6; return [x * 0.19, -Math.sin(a) * 0.17, -0.02 - (1 - Math.cos(a)) * 0.13]; }, 6, 16, 0.012), '#5a656c', 'metal', [0, 0.03, -0.66]);
      for (const s of [-1, 1]) k.add(extrude([[0, 0], [-0.02, -0.12], [0.06, -0.18], [0.2, -0.16], [0.25, -0.06]], 0.01, 0.002), '#ffb81c', 'plastic', [s * 0.19 - 0.005, 0.03, -0.68], [0, Math.PI / 2, 0]);
      for (let i = -2; i <= 2; i++) k.add(new THREE.ConeGeometry(0.022, 0.08, 4), STEEL, 'metal', [i * 0.082, -0.05, -0.93], [-1.9, 0, 0]);
      tip.set(0, -0.02, -0.80); pile = 0.17; two = true; grip2 = V3(0, 0.0, -0.15); break;
    case 'giantspoon': spoon(k, { rx: 0.27, rz: 0.40, d: 0.13, len: 1.12, col: '#c3cbd0', w: 0.05, tipW: 0.05, th: 0.012, hs: 2.2 });
      k.torus(0.056, 0.012, '#d63c33', [0, 0.03, -0.38], [0, 0, 0], 'plastic'); k.torus(0.056, 0.012, '#d63c33', [0, 0.03, -0.34], [0, 0, 0], 'plastic');
      tip.set(0, 0.0, -1.12); pile = 0.26; two = true; grip2 = V3(0, 0.02, -0.26); break;
    case 'tornado': {
      k.push([0, 0.04, -0.16], [-0.9, 0, 0]);
      k.cyl(0.085, 0.085, 0.24, '#e9eef0', [0, 0, 0], [0, 0, 0], 'metal', 32); k.cyl(0.0865, 0.0865, 0.16, (x, y, z) => '#16b3a6', [0, -0.005, 0], [0, 0, 0], 'plastic', 32); for (const y of [.118, -.118]) k.torus(0.084, 0.007, STEEL, [0, y, 0], [Math.PI / 2, 0, 0], 'metal');
      for (let i = 0; i < 5; i++) k.torus(0.018 + i * 0.009, 0.0045, '#ffffff', [0, -0.045 + i * 0.022, 0.0865], [1.35, 0, 0], 'plastic', TAU, 18);
      k.cyl(0.08, 0.08, 0.006, STEEL, [0, 0.16, 0.085], [1.2, 0, 0], 'metal', 28); k.torus(0.02, 0.005, STEEL, [0, 0.18, 0.09], [1.2, 0, 0], 'metal'); k.cyl(0.074, 0.074, 0.004, '#3c5560', [0, 0.115, 0], [0, 0, 0], 'matte', 28);
      k.pop(); extra = swirl(); extra.position.set(0, 0.13, -0.27); extra.rotation.x = -0.9; tip.set(0, 0.2, -0.34); pile = 0; break; }
    case 'meteor':
      k.box(0.12, 0.05, 0.28, '#3b4650', [0, 0.02, -0.12], [0, 0, 0], 'plastic', .25); k.box(0.1, 0.012, 0.25, '#c9372c', [0, 0.046, -0.12], [0, 0, 0], 'plastic', .3);
      k.cyl(0.034, 0.036, 0.012, '#ffd23c', [0, 0.056, -0.08], [0, 0, 0], 'plastic', 24); k.cyl(0.025, 0.027, 0.025, '#ff2a1c', [0, 0.066, -0.08], [0, 0, 0], 'glow', 24);
      k.box(0.075, 0.006, 0.06, '#0c1d16', [0, 0.054, -0.185], [0, 0, 0], 'plastic'); for (let i = 0; i < 4; i++) k.box(0.009, 0.003, 0.012 + i * 0.009, '#6bff8d', [-0.024 + i * 0.016, 0.058, -0.182], [0, 0, 0], 'glow', 0);
      k.cyl(0.004, 0.006, 0.22, STEEL, [0.045, 0.13, -0.235], [-0.2, 0, -0.1], 'metal'); k.ball(0.013, '#ff5a2a', [0.056, 0.24, -0.258], 1, 'glow'); for (const x of [-.03, 0, .03]) k.ball(0.008, '#f4f1e6', [x, 0.053, -0.022], [1, .6, 1], 'plastic');
      tip.set(0.056, 0.24, -0.26); pile = 0; break;
    case 'blackhole': {
      k.cyl(0.045, 0.055, 0.2, '#e8ecef', [0, 0.0, -0.05], [Math.PI / 2, 0, 0], 'plastic', 24); k.cyl(0.062, 0.05, 0.05, '#6a4df0', [0, 0, -0.17], [Math.PI / 2, 0, 0], 'plastic', 24); for (const z of [0, -0.05, -0.1]) k.torus(0.054, 0.006, '#8f7bff', [0, 0, z], [0, 0, 0], 'glow');
      for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 6, c = Math.cos(a), s = Math.sin(a); k.add(sweep([[c * .05, s * .05, -.18], [c * .15, s * .15, -.26], [c * .16, s * .16, -.38], [c * .10, s * .10, -.46]], t => 0.014 - t * 0.007, 16, 8), '#dfe4ea', 'metal'); k.ball(0.014, '#b7a6ff', [c * .1, s * .1, -.46], 1, 'glow'); }
      extra = holeMesh(0.075); extra.position.set(0, 0, -0.33); tip.set(0, 0, -0.33); pile = 0; two = false; break; }
    case 'goldspoon': spoon(k, { rx: 0.21, rz: 0.31, d: 0.1, len: 0.98, col: '#ffc93c', w: 0.036, tipW: 0.05, th: 0.01, hs: 1.8 });
      k.ball(0.03, '#ff3d6e', [0, 0.03, 0.17], [1, .7, 1], 'glow'); for (let i = 0; i < 5; i++) k.torus(0.042 - i * 0.002, 0.005, '#fff0b0', [0, 0.05 - i * 0.004, -0.3 + i * 0.03], [0, 0, 0], 'metal');
      extra = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.006, 8, 60), new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.7, toneMapped: false })); extra.position.set(0, 0.16, -0.98); extra.rotation.x = Math.PI / 2; extra.userData.halo = true;
      tip.set(0, 0.0, -0.98); pile = 0.2; two = true; grip2 = V3(0, 0.02, -0.24); break;
  }
  const g = k.build(false); if (extra) { g.add(extra); g.userData.extra = extra; }
  Object.assign(g.userData, { tip, pile, two, grip2 }); return g;
}
function star(R, r) { const p = []; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.PI / 2, q = i % 2 ? r : R; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return p; }
// Wirbel (Tornado): Trichter aus transparenten Bändern
export function swirl(h = 0.3, r = 0.12) {
  const g = new THREE.CylinderGeometry(r, r * 0.12, h, 28, 14, true); g.translate(0, h / 2, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, a: { value: 1 }, col: { value: new THREE.Color('#e7c287') } },
    vertexShader: 'uniform float t; varying vec2 vU; void main(){ vU=uv; vec3 p=position; float k=uv.y; p.x+=sin(t*4.+k*7.)*.16*k*length(position.xz); p.z+=cos(t*3.3+k*6.)*.16*k*length(position.xz); gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform float t,a; uniform vec3 col; varying vec2 vU; void main(){ float s=sin((vU.x*3.+vU.y*5.-t*3.)*6.283); float s2=sin((vU.x*7.-vU.y*9.-t*5.)*6.283); float v=smoothstep(-.3,1.,s)*.55+smoothstep(.2,1.,s2)*.35+.12; v*=smoothstep(0.,.08,vU.y)*(1.-smoothstep(.82,1.,vU.y)); gl_FragColor=vec4(col*(.85+.3*s),v*a); }' });
  const o = new THREE.Mesh(g, m); o.userData.swirl = m; return o;
}
// Schwarzes Loch: schwarze Kugel + leuchtende Akkretionsscheibe
export function holeMesh(r) {
  const g = new THREE.Group(); g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 32, 20), new THREE.MeshBasicMaterial({ color: 0x000000 })));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } },
    vertexShader: 'varying vec2 vP; void main(){ vP=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform float t; varying vec2 vP; void main(){ float d=length(vP)/${r.toFixed(3)}; float a=atan(vP.y,vP.x); float k=smoothstep(1.05,1.25,d)*(1.-smoothstep(1.5,2.4,d)); float s=.6+.4*sin(a*3.-t*7.+d*9.); vec3 c=mix(vec3(1.,.85,.6),vec3(.55,.3,1.),smoothstep(1.2,2.1,d)); gl_FragColor=vec4(c*1.5*s,k*s); }` });
  const d = new THREE.Mesh(new THREE.RingGeometry(r, r * 2.5, 48, 4), m); d.rotation.set(-1.05, .22, 0); g.add(d);
  const h = new THREE.Mesh(new THREE.RingGeometry(r * 1.01, r * 1.1, 48), new THREE.MeshBasicMaterial({ color: '#ffd9a0', side: THREE.DoubleSide, transparent: true, opacity: .9, toneMapped: false })); g.add(h); h.userData.face = true;
  g.userData.hole = m; g.userData.halo = h; return g;
}

export function buildHand(left = false) { // Arbeitshandschuh, umgreift einen Stiel entlang Z
  const k = new Kit(), s = left ? -1 : 1, G = '#d9973f', G2 = '#d08c37', C = '#157f86';
  k.box(0.058, 0.07, 0.085, G, [s * 0.034, -0.012, 0.01], [0, 0, s * 0.2], 'matte', .42);
  for (let i = 0; i < 4; i++) { const z = -0.03 + i * 0.022; k.add(sweep([[s * 0.04, 0.02, z], [s * 0.012, 0.034, z], [s * -0.022, 0.02, z], [s * -0.024, -0.012, z], [s * -0.002, -0.026, z]], t => 0.0135 - t * 0.002, 14, 9), i % 2 ? G : G2, 'matte'); }
  k.add(sweep([[s * 0.03, 0.02, 0.03], [s * 0.012, 0.038, 0.005], [s * -0.006, 0.036, -0.03]], t => 0.0145 - t * 0.003, 12, 9), G2, 'matte');
  k.add(sweep([[s * 0.04, -0.018, 0.04], [s * 0.055, -0.035, 0.09], [s * 0.075, -0.065, 0.17]], t => [0.034 + t * 0.012, 0.03 + t * 0.012], 10, 14), G, 'matte');
  k.add(sweep([[s * 0.068, -0.055, 0.145], [s * 0.12, -0.13, 0.34], [s * 0.2, -0.26, 0.62]], t => 0.05 + t * 0.022, 12, 16), C, 'matte'); k.add(sweep([[s * 0.066, -0.052, 0.14], [s * 0.073, -0.062, 0.165]], 0.055, 3, 16), '#f3ede0', 'matte');
  return k.build(false);
}

export function buildCarrier(id) { // gibt Gruppe mit userData.sand (Mesh, y-skalierbar)
  const k = new Kit(); let sand = null, u = {};
  const heap = (r, h, sx = 1, sz = 1) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 10, 0, TAU, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#dfae66', roughness: .95 })); m.scale.set(sx, h / r, sz); m.userData.h = h / r; m.castShadow = true; return m; };
  const bucketShape = (r1, r2, h) => [[0, 0], [r2, 0], [r1, h], [r1 + .008, h], [r1 + .008, h - .012], [r1 - .006, h - .016], [r2 - .008, .012], [0, .012]];
  if (id === 'toybucket' || id === 'bucket') {
    const toy = id === 'toybucket', r1 = toy ? .095 : .13, r2 = toy ? .07 : .095, h = toy ? .16 : .23, c = toy ? '#1f9bd8' : '#8e9ba1', mt = toy ? 'plastic' : 'metal';
    k.add(lathe(bucketShape(r1, r2, h), 32), c, mt); if (toy) { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; k.add(extrude(star(.024, .01), .005, .001), '#ffc928', 'plastic', [Math.sin(a) * .086, .085, Math.cos(a) * .086], [-.14, a, 0]); } } else for (const y of [.06, .16]) k.torus(r2 + (r1 - r2) * y / h + .002, .005, '#77848a', [0, y, 0], [Math.PI / 2, 0, 0], 'metal');
    k.torus(r1, .006, toy ? '#ffc928' : '#c4ced2', [0, h, 0], [0, 0, 0], mt, Math.PI, 24); sand = heap(r1 * .93, .05); sand.position.y = h - .02;
    u.handleY = h + r1;
  } else if (id === 'wheelbarrow') {
    const c = '#2e9e57'; k.add(panel((a, v) => { const t = a * TAU, sx = Math.sign(Math.cos(t)) * Math.pow(Math.abs(Math.cos(t)), .55), sz = Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), .55), r = .55 + .45 * v; return [sx * .42 * r, .32 + v * .32, sz * .56 * r + (1 - v) * .06]; }, 40, 6, .02, true), c, 'plastic', [0, 0, 0]); k.box(.44, .03, .6, c, [0, .33, .05], [0, 0, 0], 'plastic');
    for (const s of [-1, 1]) { k.add(sweep([[s * .1, .2, -.72], [s * .24, .3, -.2], [s * .3, .38, .4], [s * .32, .56, 1.0]], .022, 20, 8), WOOD); k.cap(.03, .12, DARK, [s * .322, .545, .95], [1.35, 0, 0], 'plastic'); k.add(sweep([[s * .24, .32, .25], [s * .27, .02, .36]], .018, 6, 8), '#5b666d', 'metal'); }
    const w = new Kit(); w.torus(.17, .05, '#262b30', [0, 0, 0], [0, Math.PI / 2, 0], 'matte'); w.cyl(.12, .12, .05, '#d7dee1', [0, 0, 0], [0, 0, Math.PI / 2], 'metal'); u.wheel = w.build(); u.wheel.position.set(0, .22, -.78);
    sand = heap(.45, .3, .88, 1.15); sand.position.y = .56;
  } else if (id === 'camel') {
    const F = '#cf9a55', D = '#a8743a', L = '#e6bd80'; k.push([0, 0, 0], [0, 0, 0], 1.15);
    k.ball(.42, F, [0, 1.22, 0], [.86, .82, 1.5]); k.ball(.24, D, [0, 1.62, .32], [.9, 1.15, .95]); k.ball(.24, D, [0, 1.62, -.26], [.9, 1.15, .95]);
    k.add(sweep([[0, 1.25, -.55], [0, 1.12, -.85], [0, 1.45, -1.08], [0, 1.86, -1.1]], t => .17 - t * .07, 18, 12), F); k.ball(.15, F, [0, 1.95, -1.2], [.85, .85, 1.2]); k.ball(.105, L, [0, 1.89, -1.37], [.95, .8, 1.15]); for (const s of [-1, 1]) { k.ball(.05, F, [s * .11, 2.07, -1.1], [.6, 1.2, .5]); k.ball(.036, '#ffffff', [s * .098, 1.99, -1.29], 1, 'plastic'); k.ball(.02, '#111', [s * .113, 1.99, -1.315], 1, 'plastic'); k.box(.075, .018, .03, D, [s * .1, 2.025, -1.3], [0, 0, s * -.3]); k.ball(.012, '#6b3f22', [s * .035, 1.9, -1.485]); }
    k.add(sweep([[0, 1.3, .6], [0, 1.1, .74], [0, .85, .76]], .025, 8, 7), D); k.ball(.05, WOOD2, [0, .82, .76], [1, 1.6, 1]);
    k.box(.95, .04, .62, '#c23a4a', [0, 1.5, .03], [0, 0, 0], 'matte', .3); for (const s of [-1, 1]) { k.box(.2, .5, .7, '#8b5a2c', [s * .47, 1.12, .03], [0, 0, 0], 'matte', .3); k.box(.03, .3, .5, '#d9a441', [s * .575, 1.12, .03], [0, 0, 0], 'matte', .3); for (let i = 0; i < 4; i++) k.ball(.03, '#19b5a5', [s * .58, .98, -.15 + i * .12], [.5, 1, 1], 'plastic'); }
    k.ball(.1, '#d8463c', [0, 2.13, -1.1], [1, .5, 1]); k.cyl(.07, .08, .09, '#d8463c', [0, 2.18, -1.1], [0, 0, .1]); k.ball(.02, '#ffd23c', [.03, 2.24, -1.1]); k.pop();
    u.legs = []; for (const [x, z] of [[-.2, -.42], [.2, -.42], [-.2, .42], [.2, .42]]) { const l = new Kit(); l.add(sweep([[0, 0, 0], [0, -.5, .03], [0, -1.1, 0]], t => .1 - t * .045, 10, 9), F); l.ball(.07, D, [0, -.55, .02]); l.ball(.09, WOOD2, [0, -1.17, -.03], [1, .55, 1.3]); const L2 = l.build(); L2.position.set(x * 1.15, 1.2, z * 1.15); u.legs.push(L2); }
    sand = heap(.36, .28, 1.15, .95); sand.position.set(0, 1.74, .03);
  } else if (id === 'truck') {
    const Y = '#ffb31a'; k.box(1.7, .35, 3.6, '#454f57', [0, .75, .1], [0, 0, 0], 'matte', .1); k.box(1.7, 1.1, 1.05, Y, [0, 1.45, -1.35], [0, 0, 0], 'plastic', .12); k.box(1.5, .5, .06, '#7fd0e8', [0, 1.66, -1.875], [-.05, 0, 0], 'glass', .2); k.box(1.56, .56, .05, '#1b262d', [0, 1.66, -1.86], [-.05, 0, 0], 'plastic', .1);
    for (const s of [-1, 1]) { k.box(.05, .4, .6, '#1b262d', [s * .845, 1.68, -1.4], [0, 0, 0], 'plastic'); k.ball(.13, '#fff6c8', [s * .55, 1.12, -1.87], [1, 1, .4], 'glow'); k.cyl(.15, .15, .05, '#cfd6da', [s * .55, 1.12, -1.86], [Math.PI / 2, 0, 0], 'metal'); k.cyl(.05, .05, 1.0, STEEL, [s * .72, 2.0, -.76], [0, 0, 0], 'metal'); }
    k.box(1.72, .2, .14, STEEL, [0, .72, -1.9], [0, 0, 0], 'metal'); k.add(extrude([[-.36, -.0], [-.2, .12], [.2, .12], [.36, 0], [.2, -.08], [-.2, -.08]], .02, .004), '#232b31', 'plastic', [0, 1.08, -1.9]); k.cyl(.07, .09, .1, '#ff7a1a', [0, 2.05, -1.35], [0, 0, 0], 'glow');
    u.bed = new THREE.Group(); const b = new Kit(); b.add(panel((a, v) => { const x = (a - .5) * 2; return [x * (.82 + .1 * v * 0), 0, (v - .5) * 2.5]; }, 2, 2, .06), Y, 'plastic'); for (const s of [-1, 1]) { b.box(.07, .75, 2.55, Y, [s * .86, .36, 0], [0, 0, s * -.08], 'plastic', .2); for (let i = 0; i < 5; i++) b.box(.06, .7, .1, '#e29512', [s * .92, .34, -1 + i * .5], [0, 0, s * -.08], 'plastic', .1); } b.box(1.75, .95, .07, Y, [0, .46, -1.26], [.08, 0, 0], 'plastic', .2); b.box(1.75, .6, .07, '#e29512', [0, .3, 1.26], [-.1, 0, 0], 'plastic', .2);
    u.bed.add(b.build()); u.bed.position.set(0, 1.02, .55); sand = heap(.95, .7, .84, 1.25); sand.position.set(0, .3, 0); u.bed.add(sand);
    u.wheels = []; for (const z of [-1.15, .55, 1.35]) for (const s of [-1, 1]) { const w = new Kit(); w.cyl(.42, .42, .34, '#22282d', [0, 0, 0], [0, 0, Math.PI / 2], 'matte', 26); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; w.box(.36, .07, .07, '#191e22', [0, Math.cos(a) * .42, Math.sin(a) * .42], [a, 0, 0], 'matte', .1); } w.cyl(.2, .2, .36, '#e8ecee', [0, 0, 0], [0, 0, Math.PI / 2], 'metal', 18); w.cyl(.08, .08, .4, Y, [0, 0, 0], [0, 0, Math.PI / 2], 'plastic', 12); const W = w.build(); W.position.set(s * .82, .42, z); u.wheels.push(W); }
  } else if (id === 'wormhole') {
    k.torus(.62, .05, '#dfe5ea', [0, 1.3, 0], [0, 0, 0], 'metal'); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; k.box(.13, .09, .15, '#3f4b8f', [Math.cos(a) * .64, 1.3 + Math.sin(a) * .64, 0], [0, 0, a], 'plastic', .2); k.ball(.028, '#7df3ff', [Math.cos(a) * .72, 1.3 + Math.sin(a) * .72, 0], 1, 'glow'); }
    const m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float t; varying vec2 v; void main(){ float d=length(v), a=atan(v.y,v.x); float s=sin(a*4.+log(d+.02)*9.-t*5.); float s2=sin(a*7.-log(d+.02)*14.-t*8.); vec3 c=mix(vec3(.05,.02,.2),vec3(.2,.75,1.),smoothstep(-.2,1.,s)*d); c+=vec3(.7,.4,1.)*smoothstep(.4,1.,s2)*d*.7; c+=vec3(1.)*smoothstep(.85,1.,d)*.5; c*=smoothstep(0.,.35,d); gl_FragColor=vec4(c,1.); }' });
    const p = new THREE.Mesh(new THREE.CircleGeometry(.6, 48), m); p.position.y = 1.3; u.portal = m; u.p = p;
  } else if (id === 'backpack') {
    k.box(.36, .46, .2, '#3d7a4e', [0, .3, 0], [0, 0, 0], 'matte', .4); k.box(.28, .2, .1, '#2f6440', [0, .2, .12], [0, 0, 0], 'matte', .4); k.box(.37, .14, .23, '#2f6440', [0, .48, .01], [.1, 0, 0], 'matte', .45); for (const s of [-1, 1]) { k.box(.035, .24, .03, '#d99a3c', [s * .09, .4, .125], [0, 0, 0]); k.box(.05, .04, .035, STEEL, [s * .09, .3, .175], [0, 0, 0], 'metal'); k.add(sweep([[s * .1, .5, -.1], [s * .14, .35, -.2], [s * .12, .12, -.1]], [.03, .012], 12, 8), '#d99a3c'); } k.cyl(.06, .06, .4, '#c8643c', [0, .59, 0], [0, 0, Math.PI / 2]);
    sand = heap(.15, .1, 1.05, .6); sand.position.y = .5; sand.visible = false;
  }
  const g = k.build(); if (sand && !sand.parent) g.add(sand); if (u.wheel) g.add(u.wheel); u.legs?.forEach(l => g.add(l)); u.wheels?.forEach(l => g.add(l)); if (u.bed) g.add(u.bed); if (u.p) g.add(u.p);
  Object.assign(g.userData, u, { sand }); return g;
}

// ---------- Funde ----------
// w = Häufigkeit, k = Wert in "Schaufelladungen"
export const FINDS = [
  { id: 'coin', w: 20, k: 6 }, { id: 'bone', w: 16, k: 4 }, { id: 'sock', w: 11, k: 3 }, { id: 'bottle', w: 11, k: 7 }, { id: 'duck', w: 8, k: 10 }, { id: 'key', w: 8, k: 9 },
  { id: 'phone', w: 7, k: 12 }, { id: 'ammonite', w: 7, k: 14 }, { id: 'vase', w: 6, k: 16 }, { id: 'gnome', w: 5, k: 18 }, { id: 'toaster', w: 4, k: 20 }, { id: 'scarab', w: 4, k: 26 }, { id: 'gem', w: 3.4, k: 34 }, { id: 'goldbar', w: 2.6, k: 45 }, { id: 'crown', w: 1.8, k: 65 }, { id: 'chest', w: 1.6, k: 90 },
];
const FW = FINDS.reduce((a, f) => a + f.w, 0);
export function findType(roll) { let r = roll * FW; for (let i = 0; i < FINDS.length; i++) { r -= FINDS[i].w; if (r <= 0) return i; } return 0; }
export function buildFind(id) {
  const k = new Kit(), GOLD = '#ffc53a', BONE = '#efe4cb';
  switch (id) {
    case 'coin': for (const [x, y, z, a] of [[0, .03, 0, 0], [.09, .035, .05, .3], [-.06, .06, .06, -.2]]) { k.cyl(.09, .09, .02, GOLD, [x, y, z], [a, 0, a], 'metal', 24); k.torus(.078, .008, '#ffe08a', [x, y + .01, z], [Math.PI / 2 + a, a, 0], 'metal'); } break;
    case 'bone': k.cap(.03, .26, BONE, [0, .05, 0], [0, 0, Math.PI / 2]); for (const s of [-1, 1]) for (const z of [-1, 1]) k.ball(.045, BONE, [s * .17, .05, z * .032]); break;
    case 'sock': k.add(sweep([[0, .34, 0], [0, .18, 0], [0, .08, -.03], [0, .055, -.2]], t => .065 - .008 * Math.sin(t * 5), 20, 12), (x, y, z) => Math.floor((y - z) * 16) % 2 ? '#e2483d' : '#f6f0e4'); k.ball(.066, '#2b7fb8', [0, .06, .0]); k.ball(.062, '#2b7fb8', [0, .055, -.2]); break;
    case 'bottle': k.push([0, .07, 0], [Math.PI / 2, 0, .3]); k.add(lathe([[0, -.15], [.065, -.145], [.07, .05], [.03, .12], [.025, .2], [.032, .205], [.032, .22], [0, .22]], 22), '#5fbf8f', 'glass'); k.cyl(.02, .024, .05, WOOD, [0, .23, 0]); k.cyl(.026, .026, .18, '#f4e6bd', [0, -.03, 0], [0, 0, .12]); k.torus(.028, .006, '#c8372c', [0, -.03, 0], [Math.PI / 2, .12, 0]); k.pop(); break;
    case 'duck': k.ball(.13, '#ffd21f', [0, .11, 0], [.9, .75, 1.15], 'plastic'); k.ball(.085, '#ffd21f', [0, .24, -.07], 1, 'plastic'); k.ball(.04, '#ff7a1a', [0, .23, -.155], [1.2, .45, 1], 'plastic'); for (const s of [-1, 1]) { k.ball(.014, '#111', [s * .045, .265, -.135], 1, 'plastic'); k.ball(.06, '#f2bd0d', [s * .11, .13, .02], [.4, .7, 1.2], 'plastic'); } k.ball(.05, '#ffd21f', [0, .17, .14], [.8, .6, 1], 'plastic'); break;
    case 'key': k.push([0, .04, 0], [Math.PI / 2, 0, .4]); k.torus(.06, .016, '#b98a3a', [0, .13, 0], [0, 0, 0], 'metal'); k.cyl(.014, .014, .24, '#b98a3a', [0, -.04, 0], [0, 0, 0], 'metal'); for (const y of [-.14, -.1]) k.box(.06, .02, .014, '#b98a3a', [.03, y, 0], [0, 0, 0], 'metal', 0); k.pop(); break;
    case 'phone': k.box(.14, .05, .3, '#27435c', [0, .05, 0], [0, .3, 0], 'plastic', .4); k.push([0, .076, 0], [0, .3, 0]); k.box(.1, .006, .085, '#a7d35c', [0, 0, -.06], [0, 0, 0], 'glow', 0); for (let i = 0; i < 12; i++) k.box(.024, .01, .018, '#dfe6ea', [(i % 3 - 1) * .034, 0, .02 + (i / 3 | 0) * .027], [0, 0, 0], 'plastic'); k.pop(); break;
    case 'ammonite': { const p = []; for (let i = 0; i <= 60; i++) { const a = i / 60 * TAU * 2.3, r = .012 * Math.exp(a * .185); p.push([Math.cos(a) * r, Math.sin(a) * r + .19, 0]); } k.add(sweep(p, t => .006 + .056 * Math.pow(t, 1.9) * (1 + .1 * Math.sin(t * 110)), 150, 10, [0, 0, 1]), (x, y) => Math.sin(Math.atan2(y - .19, x) * 14) > 0 ? '#b88a5e' : '#8c6240', 'matte', [0, 0, 0], [-.5, 0, 0]); break; }
    case 'vase': k.add(lathe([[0, 0], [.07, 0], [.13, .1], [.14, .19], [.08, .3], [.055, .34], [.085, .39], [.07, .39], [.045, .34]], 28), (x, y) => (y > .17 && y < .2) || (y > .11 && y < .125) ? '#22303a' : y > .125 && y <= .17 ? '#e9c994' : '#c65f35', 'matte', [0, .02, 0], [.25, 0, .15]); for (const s of [-1, 1]) k.add(sweep([[s * .1, .28, 0], [s * .17, .32, 0], [s * .13, .38, 0], [s * .06, .37, 0]], .012, 12, 8), '#c65f35', 'matte', [0, .02, 0], [.25, 0, .15]); break;
    case 'gnome': k.cyl(.07, .1, .18, '#2b6cb0', [0, .1, 0]); k.ball(.07, '#f0b48c', [0, .24, 0]); k.add(new THREE.ConeGeometry(.08, .2, 18), '#d8322a', 'plastic', [0, .37, .01], [.12, 0, 0]); k.add(new THREE.ConeGeometry(.056, .15, 14), '#f7f3ea', 'matte', [0, .155, -.05], [Math.PI + .2, 0, 0]); k.ball(.02, '#e88f6e', [0, .245, -.072]); for (const s of [-1, 1]) { k.ball(.01, '#111', [s * .028, .262, -.06]); k.ball(.045, '#43301f', [s * .045, .02, -.03], [1, .6, 1.5]); } k.torus(.094, .011, '#222', [0, .09, 0], [Math.PI / 2, 0, 0]); k.cyl(.01, .01, .3, WOOD, [.11, .16, -.03]); break;
    case 'toaster': k.box(.34, .24, .2, '#d5dde0', [0, .13, 0], [0, 0, 0], 'metal', .35); for (const z of [-.04, .04]) { k.box(.25, .02, .03, '#1a1f23', [0, .245, z], [0, 0, 0], 'matte', 0); } k.box(.2, .16, .025, '#d39a55', [0, .28, -.04], [0, 0, 0], 'matte', .4); k.box(.17, .13, .027, '#f0cd92', [0, .275, -.04], [0, 0, 0], 'matte', .4); k.box(.03, .03, .05, '#222', [.18, .17, 0], [0, 0, 0], 'plastic'); break;
    case 'scarab': k.ball(.12, '#1b9e9a', [0, .07, .03], [.85, .55, 1.15], 'metal'); k.ball(.07, '#14706e', [0, .06, -.11], [1.1, .6, .7], 'metal'); k.box(.008, .01, .2, GOLD, [0, .135, .04], [0, 0, 0], 'metal', 0); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.add(sweep([[s * .08, .05, -.05 + i * .06], [s * .16, .08, -.07 + i * .08], [s * .19, 0, -.09 + i * .1]], .01, 8, 6), GOLD, 'metal'); k.ball(.045, '#ff5d3c', [0, .07, -.2], 1, 'metal'); break;
    case 'gem': k.add(new THREE.CylinderGeometry(.07, .13, .05, 8), '#ff4f8b', 'plastic', [0, .175, 0]); k.add(new THREE.ConeGeometry(.13, .15, 8), '#e02a6e', 'plastic', [0, .075, 0], [Math.PI, 0, 0]); k.add(new THREE.CylinderGeometry(.069, .069, .004, 8), '#ffb3d0', 'plastic', [0, .202, 0]); break;
    case 'goldbar': for (const [x, y, r] of [[0, .05, 0], [.02, .14, .5]]) k.add(extrude([[-.09, -.045], [.09, -.045], [.065, .045], [-.065, .045]], .3, .006), GOLD, 'metal', [x + Math.sin(r) * -.15, y, -.15 * Math.cos(r)], [0, r, 0]); break;
    case 'crown': k.push([0, .02, 0], [.2, 0, .1]); k.add(panel((u, v) => { const a = u * TAU, sp = v * (.55 + .45 * Math.abs(Math.cos(a * 3))); return [Math.cos(a) * (.14 + .025 * v), sp * .2, Math.sin(a) * (.14 + .025 * v)]; }, 60, 5, .01, true), GOLD, 'metal'); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; k.ball(.02, i % 2 ? '#e0315a' : '#1fa8e0', [Math.cos(a) * .165, .212, Math.sin(a) * .165], 1, 'plastic'); k.ball(.016, '#fff', [Math.cos(a + .52) * .152, .06, Math.sin(a + .52) * .152], 1, 'plastic'); } k.torus(.143, .013, '#fff0b8', [0, .01, 0], [Math.PI / 2, 0, 0], 'metal'); k.pop(); break;
    case 'chest': k.box(.46, .22, .3, '#8a5426', [0, .12, 0], [0, 0, 0], 'matte', .08); k.add(new THREE.CylinderGeometry(.15, .15, .46, 18, 1, false, 0, Math.PI), '#9c6230', 'matte', [0, .24, .05], [.75, 0, Math.PI / 2]); for (const x of [-.18, 0, .18]) { k.box(.035, .235, .312, '#c99a3a', [x, .12, 0], [0, 0, 0], 'metal', .1); } k.box(.07, .08, .03, GOLD, [0, .2, -.16], [0, 0, 0], 'metal'); const R = rng(3); for (let i = 0; i < 16; i++) k.cyl(.035, .035, .01, GOLD, [(R() - .5) * .36, .235 + R() * .03, -.03 + (R() - .5) * .2], [R(), 0, R()], 'metal', 12); break;
  }
  return k.build();
}
