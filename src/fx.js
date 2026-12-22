import * as THREE from 'three';
import { rng, TAU, clamp } from './util.js';

// GPU-Partikel: Flugbahn wird komplett im Shader berechnet.
export class Particles {
  constructor(n, soft) {
    this.n = n; this.i = 0; this.t = 0; this.lo = n; this.hi = -1; this.wrap = false;
    const g = this.g = new THREE.BufferGeometry(); this.A = {};
    for (const [k, s] of [['position', 3], ['aV', 3], ['aC', 3], ['aP', 4]]) { const a = new THREE.BufferAttribute(new Float32Array(n * s), s).setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); this.A[k] = a; }
    this.A.aP.array.fill(-1);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, sc: { value: 600 }, fogC: { value: new THREE.Color('#f2cf9d') }, op: { value: 1 } }, transparent: soft, depthWrite: !soft,
      vertexShader: `attribute vec3 aV,aC; attribute vec4 aP; uniform float t,sc; varying vec3 vC; varying float vA; varying float vF;
      void main(){ float a=t-aP.x, k=a/aP.y; vC=aC; vA=k; if(k<0.||k>1.||aP.y<0.){ gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=0.; return; }
        vec3 p; if(aP.w>=100.){ float e=k*k*(1.6-.6*k); p=mix(position,aV,e); p.y+=(aP.w-100.)*4.*k*(1.-k); } else { float dr=${soft ? '1.4' : '.15'}; float q=(1.-exp(-dr*a))/dr; p=position+aV*q; p.y+=.5*aP.w*a*a; }
        vec4 m=viewMatrix*vec4(p,1.); gl_Position=projectionMatrix*m; float s=aP.z*${soft ? '(.45+1.9*k)' : '(1.-.35*k)'}; gl_PointSize=min(s*sc/max(.1,-m.z),${soft ? '520.' : '90.'}); vF=smoothstep(60.,240.,-m.z); }`,
      fragmentShader: soft ? `uniform vec3 fogC; uniform float op; varying vec3 vC; varying float vA,vF; void main(){ vec2 c=gl_PointCoord*2.-1.; float d=dot(c,c); if(d>1.) discard; float a=pow(1.-d,1.5)*smoothstep(0.,.12,vA)*(1.-smoothstep(.35,1.,vA))*.5*op; vec3 col=vC*(.86+.2*(-c.y)); gl_FragColor=vec4(mix(col,fogC,vF*.5),a);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`
        : `uniform vec3 fogC; varying vec3 vC; varying float vA,vF; void main(){ vec2 c=gl_PointCoord*2.-1.; if(dot(c,c)>1.) discard; vec3 col=vC*(.8+.32*(-c.y)+.12*(-c.x)); gl_FragColor=vec4(mix(col,fogC,vF*.6),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n }`,
    });
    this.mesh = new THREE.Points(g, this.mat); this.mesh.frustumCulled = false; if (soft) this.mesh.renderOrder = 5;
  }
  add(x, y, z, vx, vy, vz, c, life, size, w = -9.8, delay = 0) {
    const i = this.i, { position: P, aV: V, aC: C, aP: Q } = this.A;
    P.array[i * 3] = x; P.array[i * 3 + 1] = y; P.array[i * 3 + 2] = z; V.array[i * 3] = vx; V.array[i * 3 + 1] = vy; V.array[i * 3 + 2] = vz; C.array[i * 3] = c[0]; C.array[i * 3 + 1] = c[1]; C.array[i * 3 + 2] = c[2];
    Q.array[i * 4] = this.t + delay; Q.array[i * 4 + 1] = life; Q.array[i * 4 + 2] = size; Q.array[i * 4 + 3] = w;
    this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i); this.i = (i + 1) % this.n;
  }
  update(dt, h, fov) {
    this.t += dt; this.mat.uniforms.t.value = this.t; this.mat.uniforms.sc.value = h / (2 * Math.tan(fov * Math.PI / 360));
    if (this.hi >= 0) { for (const a of Object.values(this.A)) { if (a.updateRanges.length > 400) a.updateRanges.length = 0, a.addUpdateRange(0, a.array.length); a.addUpdateRange(this.lo * a.itemSize, (this.hi - this.lo + 1) * a.itemSize); a.needsUpdate = true; } this.lo = this.n; this.hi = -1; }
  }
}

const NOISE = `float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);} float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);} float fb(vec2 p){return n(p)*.5+n(p*2.1+3.)*.27+n(p*4.3+7.)*.15+n(p*8.7)*.08;}`;

export const SUN = new THREE.Vector3(-0.52, 0.66, -0.54).normalize();
export function buildSky() {
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: { value: 0 }, sun: { value: SUN }, ring: { value: 0 } },
    vertexShader: 'varying vec3 d; void main(){ d=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform float t,ring; uniform vec3 sun; varying vec3 d; ${NOISE}
    void main(){ vec3 v=normalize(d); float y=v.y; vec3 c=mix(vec3(.98,.80,.56),vec3(.50,.78,.86),smoothstep(-.02,.30,y)); c=mix(c,vec3(.10,.42,.68),smoothstep(.18,.95,y)); c=mix(c,vec3(.93,.66,.42),smoothstep(.02,-.12,y));
      float s=max(dot(v,sun),0.); c+=vec3(1.,.72,.38)*pow(s,7.)*.22+vec3(1.,.85,.6)*pow(s,60.)*.35; 
      // Sandring: wächst mit jedem Ausbruch
      vec3 nr=normalize(vec3(.34,.50,.80)); float q=dot(v,nr); float r=(q-.16)/.30; float along=dot(v,normalize(cross(nr,vec3(0,1,0)))); float band=smoothstep(0.,.05,r)*(1.-smoothstep(.95,1.,r)); float str=.45+.35*sin(r*42.)+.25*sin(r*97.+1.)+.25*n(vec2(r*70.,along*3.)); float gap=1.-.8*smoothstep(.03,.0,abs(r-.62)); float vis=band*clamp(str,0.,1.)*gap*smoothstep(.02,.35,y)*ring; float dust=step(1.-.012*ring,h(floor(vec2(r*190.,along*420.))))*band*smoothstep(.02,.3,y)*step(.001,ring);
      c=mix(c,vec3(1.,.86,.62),vis*.62); c+=dust*vec3(1.,.85,.6)*.6;
      c+=vec3(1.,.95,.82)*smoothstep(.9988,.9994,s)*3.;
      if(y>.015){ vec2 p=v.xz/(y+.12); float w=fb(p*vec2(.8,1.5)+vec2(t*.006,t*.002)); float cl=smoothstep(.55,.82,w)*smoothstep(.02,.22,y); float lit=fb(p*vec2(.8,1.5)+vec2(t*.006,t*.002)+sun.xz*.09); vec3 cc=mix(vec3(1.,.97,.92),vec3(.90,.74,.62),smoothstep(-.02,.1,lit-w+.04)); c=mix(c,cc,cl*.8); }
      gl_FragColor=vec4(pow(c,vec3(1.25)),1.);\n#include <colorspace_fragment>
    }` });
  const o = new THREE.Mesh(new THREE.SphereGeometry(10, 40, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

// Ferne Tafelberge hinter dem Kessel
export function buildHorizon(cx, cz, R, seed, mat) {
  const g = new THREE.Group(), r = rng(seed);
  for (let i = 0; i < 26; i++) {
    const a = i / 26 * TAU + r() * .2, d = R + 90 + r() * 260, w = 24 + r() * 55, h = 24 + r() * 70 + d * .05, geo = new THREE.CylinderGeometry(w * .62, w, h, 11, 5), P = geo.attributes.position; const J = {};
    for (let q = 0; q < P.count; q++) { const x = P.getX(q), y = P.getY(q), z = P.getZ(q), k = Math.round(Math.atan2(z, x) * 5) + ':' + Math.round(y); const f = J[k] ??= .82 + r() * .36; P.setXYZ(q, x * f, y + (Math.abs(y) < h / 2 - 1 ? (f - 1) * 8 : 0), z * f); }
    const m = new THREE.Mesh(geo, mat); m.position.set(cx + Math.cos(a) * d, h / 2 - 14, cz + Math.sin(a) * d); m.rotation.y = r() * 6; g.add(m);
  }
  const f = new THREE.Mesh(new THREE.RingGeometry(R + 40, 1200, 48, 1), new THREE.MeshStandardMaterial({ color: '#d99a5e', roughness: 1 })); f.rotation.x = -Math.PI / 2; f.position.set(cx, -6, cz); g.add(f); return g;
}

// Wasser-/Dampfsäule des Geysirs
export class Jet {
  constructor() {
    const mk = (r, r2, a, c1, c2) => { const g = new THREE.CylinderGeometry(r2, r, 1, 28, 24, true); g.translate(0, .5, 0); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, p: { value: 0 }, sand: { value: 0 }, A: { value: a }, c1: { value: new THREE.Color(c1) }, c2: { value: new THREE.Color(c2) } },
      vertexShader: `uniform float t,p; varying vec2 u; varying float fr; ${NOISE} void main(){ u=uv; vec3 q=position; float w=n(vec2(uv.y*9.-t*7.,uv.x*4.)); q.xz*=(.55+.75*w)*(.35+.65*p)*(1.+uv.y*1.1); q.x+=sin(t*2.+uv.y*4.)*.5*uv.y*uv.y; vec3 nn=normalize(normalMatrix*normal); vec4 m=modelViewMatrix*vec4(q,1.); fr=abs(dot(nn,normalize(-m.xyz))); gl_Position=projectionMatrix*m; }`,
      fragmentShader: `uniform float t,p,A,sand; uniform vec3 c1,c2; varying vec2 u; varying float fr; ${NOISE} void main(){ float s=n(vec2(u.x*26.,u.y*22.-t*17.))*.6+n(vec2(u.x*60.,u.y*50.-t*30.))*.4; float a=smoothstep(.2,.75,s+.25*(1.-u.y))*smoothstep(0.,.5,fr)*(1.-smoothstep(.55,1.,u.y))*smoothstep(0.,.25,p)*A; vec3 c=mix(c1,c2,s); c=mix(c,mix(vec3(.62,.36,.13),vec3(.95,.70,.34),s),sand); gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n }` }); const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.visible = false; o.renderOrder = 6; return o; };
    this.group = new THREE.Group(); this.a = mk(.62, 1.1, .95, '#7fd9dc', '#ffffff'); this.b = mk(1.05, 2.6, .42, '#cfeef0', '#ffffff'); this.group.add(this.b, this.a); this.p = 0;
  }
  set(p, h, sand, t) { for (const o of [this.a, this.b]) { o.visible = p > .01; o.scale.set(1, Math.max(.01, h), 1); const U = o.material.uniforms; U.t.value = t; U.p.value = p; U.sand.value = sand; } }
}
