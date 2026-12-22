// Simuliert einen Spieler, der immer das lohnendste Upgrade kauft, und meldet,
// nach wie vielen Stunden wie viel Sand weg ist.  EFF=0.72 node tools/sim.mjs [-v]
import * as B from '../src/balance.js';
import { rates } from './rates.mjs';
const verbose = process.argv.includes('-v');
const p = B.newProgress();
const clone = p => JSON.parse(JSON.stringify(p));
function options(p) {
  const o = [];
  for (let i = p.tool + 1; i <= Math.min(p.tool + 1, B.TOOLS.length - 1); i++) o.push([B.TOOLS[i].id, B.TOOLS[i].price, q => q.tool = i]);
  if (p.carrier + 1 < B.CARRIERS.length) o.push([B.CARRIERS[p.carrier + 1].id, B.CARRIERS[p.carrier + 1].price, q => q.carrier++]);
  for (const u of B.UPGRADES) if (p.up[u.id] < u.max) o.push([u.id, B.levelPrice(u, p.up[u.id]), q => q.up[u.id]++]);
  for (const u of [...B.HELPERS, ...B.HELPER_UPS]) if (p.helpers[u.id] < u.max) o.push([u.id, B.levelPrice(u, p.helpers[u.id]), q => q.helpers[u.id]++]);
  for (const g of B.GADGETS) if (!p.gadgets[g.id]) o.push([g.id, g.price, q => q.gadgets[g.id] = 1, true]);
  return o;
}
let t = 0, dug = 0, money = 0; const log = []; const at = {}; let longest = 0, last = 0, nbuy = 0;
const marks = [1, 2, 4, 6, 8, 12, 16, 20, 24, 28];
const res = {};
while (t < 28 * 3600) {
  const dt = t < 3600 ? 5 : 20;
  const r = rates(p, dug); dug += r.vps * dt; money += r.inc * dt; t += dt;
  for (const m of marks) if (!res[m] && t >= m * 3600) { res[m] = dug; console.log(`${m}h  ${Math.round(dug)} m³  ${r.vps.toFixed(2)} m³/s (Helfer ${(100*r.h/r.vps).toFixed(0)}%)  Tool ${B.TOOLS[p.tool].id}, ${p.carrier>=0?B.CARRIERS[p.carrier].id:'-'}  Käufe ${nbuy}`); }
  for (let guard = 0; guard < 20; guard++) {
    // bestes Preis/Leistungs-Verhältnis; "Luxus" (Gadgets, Sprung...) wenn günstig
    let best = null, bestScore = 0;
    for (const [id, price, fn, lux] of options(p)) {
      const q = clone(p); if (q.up == null) continue; fn(q);
      let gain = rates(q, dug).inc / r.inc - 1; if (lux || gain < 0.002) gain = 0.006;
      const score = gain / Math.max(price, 1e-9);
      if (score > bestScore) { bestScore = score; best = [id, price, fn]; }
    }
    if (best && money >= best[1]) { money -= best[1]; best[2](p); nbuy++;
      if (t > 600) longest = Math.max(longest, t - last); last = t;
      if (verbose || B.TOOLS.some(x => x.id === best[0]) || B.CARRIERS.some(x => x.id === best[0])) log.push(`${(t / 3600).toFixed(2)}h ${best[0]} (${best[1]})`);
    } else break;
  }
}
console.log(log.join('\n')); console.log('längste Kaufpause (min):', (longest / 60).toFixed(1), 'Restgeld', Math.round(money));
