// Ein Spielstand pro Schwierigkeit in IndexedDB. Sand wird als Höhenfeld komprimiert abgelegt.
const DB = 'shovel-sand', ST = 'saves'; let mem = {}, dbp = null; export const store = { ok: true };
function db() { return dbp ??= new Promise(res => { try { const r = indexedDB.open(DB, 1); r.onupgradeneeded = () => r.result.createObjectStore(ST); r.onsuccess = () => res(r.result); r.onerror = r.onblocked = () => { store.ok = false; res(null); }; } catch { store.ok = false; res(null); } }); }
const tx = async (mode, f) => { const d = await db(); if (!d) return null; return new Promise((res, rej) => { const T = d.transaction(ST, mode), q = f(T.objectStore(ST)); T.oncomplete = () => res(q?.result ?? null); T.onerror = T.onabort = () => rej(T.error); }); };
export async function load(id) { return (await tx('readonly', s => s.get(id)).catch(() => null)) || mem[id] || null; }
export async function put(id, v) { mem[id] = v; await tx('readwrite', s => s.put(v, id)); }
export async function del(id) { delete mem[id]; await tx('readwrite', s => s.delete(id)).catch(() => {}); }

const pipe = async (u8, S) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(S)).arrayBuffer());
export async function packSand(S, w) { // 0,5-mm-Schritte, zeilenweise Differenz, Bytes getrennt, gzip
  const n = S.length, b = new Uint8Array(n * 2); let p = 0; for (let i = 0; i < n; i++) { const q = Math.min(65535, Math.round(S[i] * 2000)), d = (q - (i % w ? p : 0)) & 0xffff; p = q; b[i] = d & 255; b[n + i] = d >> 8; }
  return typeof CompressionStream === 'undefined' ? { z: 0, b } : { z: 1, b: await pipe(b, new CompressionStream('gzip')) };
}
export async function unpackSand(o, n, w) {
  const b = o.z ? await pipe(o.b, new DecompressionStream('gzip')) : o.b; if (b.length !== n * 2) return null;
  const S = new Float32Array(n); let p = 0; for (let i = 0; i < n; i++) { p = ((i % w ? p : 0) + b[i] + (b[n + i] << 8)) & 0xffff; S[i] = p / 2000; } return S;
}
const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
export const toFile = v => JSON.stringify({ game: 'shovel-sand', ...v, sand: { z: v.sand.z, b: b64(v.sand.b) } });
export function fromFile(txt) { try { const o = JSON.parse(txt); if (o.game !== 'shovel-sand' || !['easy', 'medium', 'hard'].includes(o.diff) || !o.p || !o.sand) return null; o.sand.b = Uint8Array.from(atob(o.sand.b), c => c.charCodeAt(0)); delete o.game; return o; } catch { return null; } }
