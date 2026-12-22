export const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const TAU = Math.PI * 2;

export function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// 2D-Value-Noise mit weicher Interpolation, -1..1
export function noise2(seed) {
  const r = rng(seed), P = new Float32Array(65536);
  for (let i = 0; i < 65536; i++) P[i] = r() * 2 - 1;
  const at = (x, y) => P[((y & 255) << 8) | (x & 255)];
  const n = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi;
    u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
  const fbm = (x, y, o = 4) => { let s = 0, a = 0.5, k = 0; for (let i = 0; i < o; i++) { s += a * n(x, y); k += a; x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s / k; };
  return { n, fbm };
}
const SUF = { de: ['', ' Tsd.', ' Mio.', ' Mrd.', ' Bio.', ' Brd.'], en: ['', 'K', 'M', 'B', 'T', 'Qa'] };
export function fmt(v, lang = 'de') {
  if (!isFinite(v)) return '∞';
  const loc = lang === 'de' ? 'de-DE' : 'en-US';
  if (v < 10000) return Math.floor(v + 1e-6).toLocaleString(loc);
  let i = Math.floor(Math.log10(v) / 3 + 1e-9); i = Math.min(i, 5);
  const x = Math.floor(v / Math.pow(1000, i) * 100) / 100;
  return x.toLocaleString(loc, { maximumFractionDigits: x >= 100 ? 0 : x >= 10 ? 1 : 2 }) + SUF[lang][i];
}
export function fmtTime(s) {
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60;
  return h ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}
