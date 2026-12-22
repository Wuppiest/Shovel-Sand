// Gemeinsames Modell: wie schnell gräbt ein echter Mensch (EFF = Anteil der perfekten Leistung)?
import * as B from '../src/balance.js';
export const EFF = +(process.env.EFF || 0.72);
const AVG_DEPTH = 8.5;
export function rates(p, dug) {
  const s = B.stats(p);
  const dist = Math.max(2, Math.sqrt(64 + dug / (AVG_DEPTH * Math.PI)) * 0.8 + 1 - s.dumpRange);
  const own = s.vol * (1 + s.luck) / s.interval * (s.tool.kind === 'scoop' ? 0.92 : 0.95);
  let vps;
  if (s.capacity === Infinity) vps = own * 0.95;
  else { const c = s.capacity; vps = c / (Math.max(c / own, s.interval) + 2 * dist / (s.speed * 1.3) + 1.2); }
  vps *= EFF;
  let h = 0;
  for (const H of B.HELPERS) h += p.helpers[H.id] * H.cap * s.hcap / (2 * (dist + 5) / (H.speed * s.hspeed) + 4);
  const layer = 1.0 + Math.min(0.2, dug / 100000 * 0.2);
  const val = B.VALUE_PER_M3 * s.priceMul * (1 + s.pressure * 0.7) * layer * (1 + 0.10 * s.treasure);
  return { vps: vps + h, h, inc: (vps + h) * val };
}
