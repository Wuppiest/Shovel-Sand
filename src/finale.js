// Pyramidenkammer und Raketenflug
import * as THREE from 'three';
import { buildChamber, buildRocket } from './models-world.js';
import { rng, TAU, smooth, lerp } from './util.js';

export class Chamber {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#1d120c'); s.environment = env; s.environmentIntensity = .22; s.fog = new THREE.Fog('#2a190f', 12, 40); this.room = buildChamber(); s.add(this.room); this.rocket = buildRocket(); this.rocket.position.y = .35; s.add(this.rocket);
    s.add(new THREE.HemisphereLight('#ffd9a0', '#5a3520', .9)); this.L = this.room.userData.fires.map(([x, y, z]) => { const l = new THREE.PointLight('#ff9a3c', 60, 22, 1.8); l.position.set(x * .93, y + .7, z * .93); s.add(l); return l; });
    const k = new THREE.SpotLight('#fff2d4', 420, 40, .5, .7, 1.6); k.position.set(0, 21, 5); k.target = this.rocket; k.castShadow = true; k.shadow.mapSize.set(1024, 1024); k.shadow.bias = -.002; s.add(k); this.t = 0;
  }
  update(dt, fx) { this.t += dt; this.L.forEach((l, i) => l.intensity = 52 + 16 * Math.sin(this.t * 9 + i * 2) * Math.sin(this.t * 5.3 + i)); for (const [x, y, z] of this.room.userData.fires) if (Math.random() < dt * 34) { const c = Math.random(); fx.puff.add(x + (Math.random() - .5) * .3, y, z + (Math.random() - .5) * .3, 0, 1.1 + Math.random(), 0, [2.2, .7 + c * .8, .12], .5 + Math.random() * .4, .34, 0); } }
}

const N = `float h3(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));} float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);} float fb(vec3 p){return n3(p)*.5+n3(p*2.1)*.26+n3(p*4.3)*.14+n3(p*9.)*.1;}`;
export class Space {
  constructor() {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color('#0b1030'); this.sun = new THREE.Vector3(-.75, .35, .55).normalize(); this.t = 0; const U = this.U = { t: { value: 0 }, sun: { value: this.sun } };
    const planet = (r, code) => new THREE.Mesh(new THREE.SphereGeometry(r, 96, 64), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 n,o,w; void main(){ o=normalize(position); n=normalize(mat3(modelMatrix)*normal); w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform float t; uniform vec3 sun; varying vec3 n,o,w; ${N} void main(){ vec3 c; ${code} float l=max(dot(n,sun),0.); float rim=pow(1.-max(dot(n,normalize(cameraPosition-w)),0.),2.6); c*=.10+1.15*smoothstep(-.12,1.,dot(n,sun)); c+=rim*mix(vec3(.25,.2,.45),vec3(1.,.72,.42),l)*.55; gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n }` }));
    this.home = planet(10, 'float a=fb(o*3.2+2.), b=fb(o*9.+a*3.); c=mix(vec3(.30,.12,.07),vec3(.62,.29,.15),smoothstep(.3,.65,a)); c=mix(c,vec3(.78,.46,.26),smoothstep(.5,.72,b)*.7); c*=.8+.35*sin(o.y*24.+a*9.)*.35+.2*b; float cr=fb(o*20.); c*=.85+.3*smoothstep(.35,.55,cr);'); s.add(this.home);
    this.next = planet(4.6, 'float a=fb(o*4.+vec3(0.,t*.01,0.)), d=sin(o.y*30.+a*14.)*.5+.5; c=mix(vec3(.93,.45,.52),vec3(1.,.78,.70),d*.7+a*.4); c=mix(c,vec3(.98,.92,.86),smoothstep(.75,.95,abs(o.y)));'); this.next.position.set(52, 25, -76); s.add(this.next);
    const ringG = new THREE.RingGeometry(13.2, 23.5, 180, 1); this.ring = new THREE.Group(); this.ring.rotation.set(-1.28, .24, 0); s.add(this.ring);
    this.ring.add(new THREE.Mesh(ringG, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { ...U, gro: this.gro = { value: 0 } }, vertexShader: 'varying vec3 w; varying vec2 p; void main(){ p=position.xy; w=(modelMatrix*vec4(position,1.)).xyz; gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }', fragmentShader: `uniform float t,gro; uniform vec3 sun; varying vec3 w; varying vec2 p; ${N} void main(){ float r=(length(p)-13.2)/10.3; float b=.42+.32*sin(r*38.+1.)+.2*sin(r*91.)+.3*n3(vec3(r*60.,0.,0.)); b*=smoothstep(0.,.05,r)*(1.-smoothstep(.93,1.,r)); b*=1.-.85*smoothstep(.028,.0,abs(r-.64)); float an=atan(p.y,p.x); b*=smoothstep(0.,.12,gro*1.15-(an+3.1416)/6.2832); float al=dot(w,sun); vec3 q=w-sun*al; float sh=al<0.?smoothstep(9.3,10.6,length(q)):1.; vec3 c=mix(vec3(.80,.48,.22),vec3(1.,.83,.55),r*.6+.4*b)*(.12+1.05*sh); gl_FragColor=vec4(c,clamp(b,0.,1.)*.88);\n#include <colorspace_fragment>\n }` })));
    const R = rng(3), n = 9000, P = new Float32Array(n * 3), C = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * TAU, r = 13 + Math.pow(R(), .8) * 10.8; P.set([Math.cos(a) * r, Math.sin(a) * r, (R() - .5) * .28], i * 3); const v = .55 + R() * .6; C.set([v, v * .74, v * .43], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); this.grains = new THREE.Points(g, new THREE.PointsMaterial({ size: .085, vertexColors: true })); this.ring.add(this.grains);
    const m = 2600, S = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const u = R() * 2 - 1, a = R() * TAU, q = Math.sqrt(1 - u * u); S.set([q * Math.cos(a) * 480, u * 480, q * Math.sin(a) * 480], i * 3); } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(S, 3)); s.add(new THREE.Points(sg, new THREE.PointsMaterial({ color: '#fdf3e0', size: 1.7, sizeAttenuation: true })));
    this.rocket = buildRocket(); this.rocket.scale.setScalar(.17); s.add(this.rocket); s.add(new THREE.HemisphereLight('#8fa4ff', '#3a2140', .8)); const d = new THREE.DirectionalLight('#fff0d8', 3.4); d.position.copy(this.sun).multiplyScalar(50); s.add(d);
    this.path = new THREE.CatmullRomCurve3([[2, 9, 6], [8, 14, 17], [17, 13, 22], [27, 10, 10], [34, 14, -16], [43, 20, -50]].map(p => new THREE.Vector3(...p)));
  }
  update(dt, cam, fx) {
    this.t += dt; const t = this.t; this.U.t.value = t; this.home.rotation.y = t * .02; this.next.rotation.y = -t * .03; this.grains.rotation.z = t * .012; this.gro.value = Math.min(1, t / 5);
    const k = Math.min(.9, 1 - Math.exp(-t * .1)), p = this.path.getPoint(k), d = this.path.getTangent(k); this.rocket.position.copy(p); this.rocket.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d); this.rocket.rotateY(t * .4);
    if (Math.random() < .9) { const q = Math.random; fx.puff.add(p.x - d.x * .1, p.y - d.y * .1, p.z - d.z * .1, -d.x * 2.4 + (q() - .5) * .3, -d.y * 2.4 + (q() - .5) * .3, -d.z * 2.4 + (q() - .5) * .3, [2, 1.1 + q() * .6, .5], .8, .32, 0); }
    const e = smooth(0, 9, t); cam.position.set(lerp(5, -14, e) + t * .05, lerp(12, 20, e), lerp(27, 48, e)); const wide = cam.aspect > 1.1; cam.lookAt(lerp(5, wide ? -15 : 4, e), lerp(8, wide ? 3 : -8, e), lerp(4, 0, e));
  }
}
