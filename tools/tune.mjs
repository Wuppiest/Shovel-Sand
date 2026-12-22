// Leitet alle Preise aus einem Wunsch-Zeitplan ab: Wann soll ein Spieler was besitzen?
// Preis = Anteil am Geld, das rund um diesen Zeitpunkt verdient wird.  -> src/prices.js
import fs from 'node:fs';
import * as B from '../src/balance.js';
import { rates } from './rates.mjs';
const ev = [];
const add = (id, t, w, fn) => ev.push({ id, t, w, fn });
[0, .02, .07, .20, .42, .80, 1.35, 2.0, 2.9, 3.8, 4.8, 5.7, 6.6, 11].forEach((t, i) => i && add(B.TOOLS[i].id, t, 9, p => p.tool = i));
[.045, .28, .62, 1.15, 2.4, 4.3, 7.1].forEach((t, i) => add(B.CARRIERS[i].id, t, 7, p => p.carrier = i));
const GT = { phone: .12, seismo: .35, radar: .7, detector: 1.2, teleport: 2.2, jetpack: 3.3 };
B.GADGETS.forEach(g => add(g.id, GT[g.id], 2.5, p => p.gadgets[g.id] = 1));
const START = { speed: .03, power: .05, swing: .08, carry: .1, price: .04, pressure: .15, throw: .03, reach: .1, luck: .25, magnet: .1, treasure: .3, jump: .12, hcap: .9, hspeed: 1.1 };
const END = { throw: 7, reach: 8, magnet: 9, jump: 6, treasure: 14, speed: 15, luck: 20, hcap: 20, hspeed: 20 };
for (const u of [...B.UPGRADES, ...B.HELPER_UPS]) for (let l = 0; l < u.max; l++) {
  const t = START[u.id] + ((END[u.id] || 23) - START[u.id]) * Math.pow(l / (u.max - 1), 2.0);
  add(u.id, t, 1 + 0.1 * (u.id === 'price'), p => (u.id in p.up ? p.up : p.helpers)[u.id] = l + 1);
}
const HT = { intern: [.22, .55, 1.0], robot: [1.6, 2.3, 3.2, 4.4, 6, 8], drone: [4.1, 5.2, 6.8, 9.5, 12.5, 16] };
for (const h of B.HELPERS) HT[h.id].forEach((t, i) => add(h.id, t, 3.5, p => p.helpers[h.id] = i + 1));
ev.sort((a, b) => a.t - b.t);

const p = B.newProgress(); let dug = 0, money = 0, k = 0; const M = [0]; const DT = 6; // Zeiten hier in Stunden bei PACE 1
const V = {};
for (let i = 1; i * DT <= 26 * 3600; i++) {
  const h = i * DT / 3600;
  while (k < ev.length && ev[k].t <= h) ev[k++].fn(p);
  const r = rates(p, dug); dug += r.vps * DT / B.PACE; money += r.inc * DT / B.PACE; M.push(money);
  if ([1, 2, 4, 6, 8, 12, 16, 20, 24].includes(+h.toFixed(4))) console.log(h + 'h', Math.round(dug), 'm³', r.vps.toFixed(2), 'm³/s  Helfer', (100 * r.h / r.vps).toFixed(0) + '%', 'Geld/h', Math.round(r.inc * 3600));
}
const mAt = h => M[Math.min(M.length - 1, Math.max(0, Math.round(h * 3600 / DT)))];
const nice = v => { const m = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / m) * m; };
const P = {};
for (const e of B.TOOLS.slice(0, 1)) P[e.id] = [0];
const SHARE = +(process.argv[2] || 1);
for (const e of ev) {
  const lo = e.t / 1.35 - 0.012, hi = e.t * 1.35 + 0.012;
  let w = 0; for (const f of ev) if (f.t >= lo && f.t <= hi) w += f.w;
  const v = nice(Math.max(5, SHARE * e.w * (mAt(hi) - mAt(lo)) / w));
  const L = P[e.id] ??= []; L.push(Math.max(v, L.length ? nice(L.at(-1) * 1.06) : 0));
}
fs.writeFileSync(new URL('../src/prices.js', import.meta.url), '// Erzeugt von tools/tune.mjs – nicht von Hand ändern.\nexport const PRICES = {\n' + Object.entries(P).map(([k, v]) => `  ${k}: [${v.join(', ')}],`).join('\n') + '\n};\n');
