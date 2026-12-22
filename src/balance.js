// Reine Spieldaten + Formeln. Wird vom Spiel UND von tools/sim.mjs benutzt.
// Volumen in m³, Geld in Talern. 1 m³ = 100 Taler Grundwert = 100.000 Körner.

import { PRICES } from './prices.js';

export const VALUE_PER_M3 = 100;
export const GRAINS_PER_M3 = 100000;
export const DOOR_PERCENT = 0.99;      // ab hier öffnet sich die Pyramide

// Tempo des ganzen Spiels: Sand pro Aktion, Traglast und Helfer. Doppelt so hoch = halb so lange Spielzeit.
export const PACE = 4;

// Einziger Unterschied zwischen den Schwierigkeiten: die Größe der Wüste.
export const DIFFS = {
  easy:   { R: 70,  hours: 2, seed: 1187 },
  medium: { R: 98,  hours: 4, seed: 2291 },
  hard:   { R: 122, hours: 6, seed: 3373 },
};

// vol = m³ pro Aktion (mal PACE), t = Sekunden pro Aktion, r = Radius des Lochs
export const TOOLS = [
  { id: 'teaspoon', kind: 'scoop',   vol: 0.010, t: 0.75, r: 0.42 },
  { id: 'tablespoon',kind:'scoop',   vol: 0.021, t: 0.75, r: 0.50 },
  { id: 'ladle',    kind: 'scoop',   vol: 0.042, t: 0.75, r: 0.58 },
  { id: 'toyshovel',kind: 'scoop',   vol: 0.080, t: 0.75, r: 0.68 },
  { id: 'trowel',   kind: 'scoop',   vol: 0.140, t: 0.70, r: 0.80 },
  { id: 'spade',    kind: 'scoop',   vol: 0.260, t: 0.80, r: 0.98 },
  { id: 'snow',     kind: 'scoop',   vol: 0.460, t: 0.85, r: 1.25 },
  { id: 'vacuum',   kind: 'vac',     vol: 0.080, t: 0.10, r: 1.30 },
  { id: 'excavator',kind: 'scoop',   vol: 1.450, t: 1.15, r: 1.75 },
  { id: 'giantspoon',kind:'scoop',   vol: 2.350, t: 1.30, r: 2.20 },
  { id: 'tornado',  kind: 'tornado', vol: 0.200, t: 0.10, r: 2.50 },
  { id: 'meteor',   kind: 'meteor',  vol: 3.500, t: 1.50, r: 3.20 },
  { id: 'blackhole',kind: 'hole',    vol: 0.280, t: 0.10, r: 3.40 },
  { id: 'goldspoon',kind: 'scoop',   vol: 2.900, t: 1.00, r: 4.20 },
];

export const UPGRADES = [
  { id: 'speed', max: 25 },
  { id: 'power',    max: 40 },
  { id: 'swing',    max: 40 },
  { id: 'carry',    max: 40 },
  { id: 'price',    max: 50 },
  { id: 'pressure', max: 40 },
  { id: 'throw',    max: 16 },
  { id: 'reach',    max: 12 },
  { id: 'luck',     max: 30 },
  { id: 'magnet',   max: 10 },
  { id: 'treasure', max: 20 },
  { id: 'jump',     max: 8 },
];

// Transportbehälter: immer nur der beste zählt.
export const CARRIERS = [
  { id: 'toybucket',  cap: 0.08 },
  { id: 'bucket',     cap: 0.28 },
  { id: 'backpack',   cap: 0.9,  price: 9500 },
  { id: 'wheelbarrow',cap: 3.0,  price: 60000 },
  { id: 'camel',      cap: 9,    price: 330000 },
  { id: 'truck',      cap: 32,   price: 2000000 },
  { id: 'wormhole',   cap: Infinity },
];

export const HELPERS = [
  { id: 'intern', cap: 0.02, speed: 2.2, max: 3 },
  { id: 'robot',  cap: 0.45, speed: 3.6, max: 6 },
  { id: 'drone',  cap: 1.3,  speed: 8.0, max: 6 },
];
export const HELPER_UPS = [
  { id: 'hcap',   max: 25 },
  { id: 'hspeed', max: 20 },
];
export const GADGETS = [
  { id: 'phone',   price: 350 },
  { id: 'seismo',  price: 2500 },
  { id: 'radar',   price: 9000 },
  { id: 'detector',price: 35000 },
  { id: 'teleport',price: 200000 },
  { id: 'jetpack' },
];

for (const x of TOOLS) { x.vol *= PACE; x.r *= Math.pow(PACE, 0.16); }
for (const x of [...CARRIERS, ...HELPERS]) x.cap *= PACE;

// Preise kommen aus tools/tune.mjs (npm run tune), siehe README.
export const levelPrice = (u, lvl) => PRICES[u.id][lvl];
for (const x of [...TOOLS, ...CARRIERS, ...GADGETS]) x.price = PRICES[x.id][0];

export function newProgress() {
  const up = {}; UPGRADES.forEach(u => up[u.id] = 0);
  const helpers = {}; HELPERS.forEach(h => helpers[h.id] = 0); HELPER_UPS.forEach(h => helpers[h.id] = 0);
  return { tool: 0, best: 0, carrier: -1, up, helpers, gadgets: {} };
}

// Alle abgeleiteten Werte an einer Stelle.
export function stats(p) {
  const u = p.up, T = TOOLS[p.tool];
  const power = 1 + 0.025 * u.power;
  const vol = T.vol * power;
  return {
    tool: T,
    vol,
    interval: T.t / (1 + 0.0125 * u.swing),
    radius: T.r * Math.pow(power, 0.4),
    speed: 4.6 * (1 + 0.045 * u.speed),
    capacity: Math.max(vol, p.carrier >= 0 ? CARRIERS[p.carrier].cap * (1 + 0.14 * u.carry) : 0),
    priceMul: 1 + 0.08 * u.price,
    pressure: 0.25 + 0.025 * u.pressure,
    dumpRange: 3.6 + 0.9 * u.throw,
    reach: 3.4 + 0.3 * u.reach + (p.tool >= 7 ? 1.5 : 0) + (p.tool >= 9 ? 3 : 0),
    luck: 0.01 * u.luck,
    magnet: 1.3 + 0.6 * u.magnet,
    treasure: 1 + 0.15 * u.treasure,
    jump: 5.2 * (1 + 0.1 * u.jump),
    hcap: 1 + 0.15 * p.helpers.hcap,
    hspeed: 1 + 0.05 * p.helpers.hspeed,
  };
}
// Je voller der Geysir (gemessen an der eigenen Traglast), desto höher der Bonus.
export const fullness = (stored, s) => {
  const ref = Math.max(s.vol * 12, Math.min(s.capacity, 400 * PACE) * 2.5);
  return Math.min(1, stored / ref);
};
// Tiefere Schichten sind mehr wert. y = Höhe über Null
export const LAYERS = [
  { y: -3.5,  mul: 1.0 },
  { y: -8.0,  mul: 1.2 },
  { y: -13.0, mul: 1.45 },
  { y: -999,  mul: 1.8 },
];
export const layerAt = y => y > LAYERS[0].y ? 0 : y > LAYERS[1].y ? 1 : y > LAYERS[2].y ? 2 : 3;
