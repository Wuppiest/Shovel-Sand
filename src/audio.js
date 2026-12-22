// Musik und Sounds – alles im Browser synthetisiert, keine Dateien.
import { rng, clamp } from './util.js';
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

export class GameAudio {
  constructor() { this.ctx = null; this.vol = { music: 0.6, sfx: 0.8 }; this.loops = {}; }
  init(ctx) {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume?.(); return; }
    const c = this.ctx = ctx || new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' });
    const sr = c.sampleRate, comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 3.5; comp.attack.value = 0.004; comp.release.value = 0.22; comp.knee.value = 14;
    const lim = c.createDynamicsCompressor(); lim.threshold.value = -2.5; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.08; lim.knee.value = 0;
    this.master = c.createGain(); this.master.gain.value = 0.85; comp.connect(lim); lim.connect(this.master); this.master.connect(c.destination);
    this.music = c.createGain(); this.sfx = c.createGain(); this.duck = c.createGain(); this.music.connect(this.duck); this.duck.connect(comp); this.sfx.connect(comp);
    // Hall: weiter, warmer Raum
    const mkIR = (len, dec, lp) => { const n = len * sr | 0, b = c.createBuffer(2, n, sr), R = rng(77); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let y = 0; for (let i = 0; i < n; i++) { const t = i / n, k = lp * (1 - t * 0.75); y += ((R() * 2 - 1) - y) * k; d[i] = y * Math.pow(1 - t, dec) * (i < 0.012 * sr ? i / (0.012 * sr) : 1); } for (let e = 0; e < 9; e++) { const p = (0.011 + R() * 0.07) * sr | 0; d[p] += (R() - .5) * 0.9 * (1 - e / 12); } } return b; };
    this.rev = c.createConvolver(); this.rev.buffer = mkIR(3.2, 2.6, 0.55); const rg = c.createGain(); rg.gain.value = 0.55; this.rev.connect(rg); rg.connect(this.duck);
    this.revS = c.createConvolver(); this.revS.buffer = mkIR(1.7, 3, 0.4); const rs = c.createGain(); rs.gain.value = 0.4; this.revS.connect(rs); rs.connect(comp);
    this.mrev = c.createGain(); this.mrev.gain.value = 1; this.mrev.connect(this.rev); this.music.gain.value = 1;
    // Rauschen
    const R = rng(5), mk = (sec, f) => { const b = c.createBuffer(1, sec * sr | 0, sr), d = b.getChannelData(0); f(d); return b; };
    this.white = mk(2.5, d => { for (let i = 0; i < d.length; i++) d[i] = R() * 2 - 1; });
    this.brown = mk(5, d => { let y = 0; for (let i = 0; i < d.length; i++) { y = (y + (R() * 2 - 1) * 0.03) * 0.996; d[i] = y * 1.7; } const f = sr * .1 | 0; for (let i = 0; i < f; i++) d[i] = d[i] * i / f + d[d.length - f + i] * (1 - i / f); });
    // Sandkörner: viele winzige Klicks -> klingt körnig statt nach Rauschen
    this.grain = mk(2.5, d => { const n = d.length * 0.05 | 0; for (let g = 0; g < n; g++) { const p = R() * (d.length - 90) | 0, a = Math.pow(R(), 2.6) * 0.75, w = 0.25 + R() * 0.9, l = 18 + R() * 60 | 0; for (let i = 0; i < l; i++) d[p + i] += a * Math.sin(i * w) * Math.exp(-i / l * 5) * (R() * .5 + .5); } });
    this.buildInstruments(); this.setVol(); this.wind();
  }
  setVol(m = this.vol.music, s = this.vol.sfx) { this.vol = { music: m, sfx: s }; if (!this.ctx) return; const t = this.ctx.currentTime; this.duck.gain.setTargetAtTime(m * m * 1.15, t, 0.05); this.sfx.gain.setTargetAtTime(s * s * 1.2, t, 0.05); }

  // ---------- Instrumente ----------
  buildInstruments() {
    const c = this.ctx, sr = c.sampleRate, R = rng(9), mk = (sec, f) => { const b = c.createBuffer(1, sec * sr | 0, sr); f(b.getChannelData(0)); return b; };
    const norm = (d, a = .9) => { let m = 0; for (const v of d) m = Math.max(m, Math.abs(v)); for (let i = 0; i < d.length; i++) d[i] *= a / m; };
    // Gezupfte Saite (Karplus-Strong), doppelchörig wie eine Oud
    const pluck = (midi, sec, bright, damp) => mk(sec, d => {
      for (const det of [1, 1.0028]) { const P = sr / (mtof(midi) * det), N = Math.floor(P - .5), fr = P - .5 - N, buf = new Float32Array(N + 1); let lp = 0; for (let i = 0; i < N; i++) { lp += ((R() * 2 - 1) - lp) * bright; buf[i] = lp; }
        const pp = N * .17 | 0, ex = buf.slice(); for (let i = 0; i < N; i++) buf[i] = ex[i] - ex[(i - pp + N) % N] * .85; let k = 0, prev = 0, ap = 0, apx = 0; const s0 = det > 1 ? sr * .009 | 0 : 0;
        for (let i = s0; i < d.length; i++) { const x = buf[k]; const y = (x * (1 - .5 * .92) + prev * .5 * .92) * damp; prev = x; const z = fr * y + apx - fr * ap; apx = y; ap = z; buf[k] = z; k = (k + 1) % N; d[i] += x; } }
      let h = 0, b1 = 0, b2 = 0; const f = 2 * Math.sin(Math.PI * 210 / sr); for (let i = 0; i < d.length; i++) { h = d[i] - b2 - .7 * b1; b1 += f * h; b2 += f * b1; d[i] = d[i] * .8 + b1 * .9; } const fo = sr * .15 | 0; for (let i = 0; i < fo; i++) d[d.length - 1 - i] *= i / fo; norm(d); });
    this.oud = [38, 44, 50, 56, 62, 68, 74].map(m => ({ m, b: pluck(m, 2.6, .42, .9965 - (m > 60 ? .0015 : 0)) }));
    // Kalimba
    this.kal = [57, 64, 71, 78].map(m => ({ m, b: mk(2.4, d => { const f = mtof(m); for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = Math.sin(6.2832 * f * t) * Math.exp(-t * 2.6) + .32 * Math.sin(6.2832 * f * 2.0 * t) * Math.exp(-t * 4.5) + .22 * Math.sin(6.2832 * f * 5.43 * t) * Math.exp(-t * 15) + (R() * 2 - 1) * .16 * Math.exp(-t * 190); d[i] *= Math.min(1, i / 40); } norm(d, .8); }) }));
    // Trommeln
    this.dr = {
      dum: mk(.7, d => { let ph = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, f = 74 + 72 * Math.exp(-t * 34); ph += f / sr * 6.2832; d[i] = Math.sin(ph) * Math.exp(-t * 7.5) + .18 * Math.sin(ph * 2.3) * Math.exp(-t * 22) + (R() * 2 - 1) * .12 * Math.exp(-t * 120); } norm(d); }),
      tek: mk(.28, d => { let b = 0, l = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = R() * 2 - 1; l += (n - l) * .5; b = n - l; d[i] = b * Math.exp(-t * 55) * .8 + (Math.sin(6.2832 * 820 * t) * .5 + Math.sin(6.2832 * 1370 * t) * .35 + Math.sin(6.2832 * 2210 * t) * .2) * Math.exp(-t * 34); } norm(d); }),
      ka: mk(.16, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; d[i] = (Math.sin(6.2832 * 610 * t) * .5 + (R() * 2 - 1) * .45) * Math.exp(-t * 62); } norm(d, .7); }),
      shk: mk(.14, d => { let l = 0; for (let i = 0; i < d.length; i++) { const t = i / sr, n = R() * 2 - 1; l += (n - l) * .35; d[i] = (n - l) * Math.pow(Math.sin(Math.min(1, t / .13) * Math.PI), 1.6); } norm(d, .6); }),
      riq: mk(.5, d => { for (let i = 0; i < d.length; i++) { const t = i / sr; let v = 0; for (const f of [4210, 5380, 6610, 7930, 9120]) v += Math.sin(6.2832 * f * t + f); d[i] = v * Math.exp(-t * 13) * (.6 + .4 * Math.sin(t * 190)); } norm(d, .5); }),
    };
  }
  samp(set, midi, t, g, { pan = 0, wet = .3, lp = 0, dur = 0 } = {}) {
    const c = this.ctx, s = set.reduce((a, b) => Math.abs(b.m - midi) < Math.abs(a.m - midi) ? b : a), n = c.createBufferSource(); n.buffer = s.b; n.playbackRate.value = Math.pow(2, (midi - s.m) / 12);
    const v = c.createGain(); v.gain.value = g; let o = n; if (lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; n.connect(f); o = f; } o.connect(v); if (dur) { v.gain.setValueAtTime(g, t + dur); v.gain.exponentialRampToValueAtTime(.0008, t + dur + .15); n.stop(t + dur + .2); }
    this.out(v, pan, wet); n.start(t);
  }
  out(node, pan, wet) { const c = this.ctx, p = c.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(this.music); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.mrev); } }
  drum(b, t, g, pan = 0, rate = 1, wet = .16) { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.dr[b]; n.playbackRate.value = rate; const v = c.createGain(); v.gain.value = g; n.connect(v); this.out(v, pan, wet); n.start(t); }
  pad(notes, t, dur, g) {
    const c = this.ctx, f = c.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = .6; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(950, t + dur * .5); f.frequency.linearRampToValueAtTime(380, t + dur + 1.6);
    const v = c.createGain(); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + 1.7); v.gain.setValueAtTime(g, t + dur - .4); v.gain.linearRampToValueAtTime(0, t + dur + 1.9); f.connect(v); this.out(v, 0, .7);
    notes.forEach((m, i) => { for (const d of [-7, 6]) { const o = c.createOscillator(); o.type = i % 2 ? 'triangle' : 'sawtooth'; o.frequency.value = mtof(m); o.detune.value = d + i; const og = c.createGain(); og.gain.value = i % 2 ? .3 : .13; const p = c.createStereoPanner(); p.pan.value = d / 9; o.connect(og); og.connect(p); p.connect(f); o.start(t); o.stop(t + dur + 2); } });
  }
  bass(m, t, dur, g) { const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), h = c.createGain(); o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = o2.frequency.value = mtof(m); h.gain.value = .35; f.type = 'lowpass'; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(190, t + .25); o.connect(f); o2.connect(h); h.connect(f); f.connect(v); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(g * .45, t + dur * .7); v.gain.linearRampToValueAtTime(0, t + dur); this.out(v, 0, .04); for (const q of [o, o2]) { q.start(t); q.stop(t + dur + .05); } }
  ney(m, t, dur, g, from) { // gehauchte Flöte
    const c = this.ctx, v = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), h = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(), n = c.createBufferSource(), nf = c.createBiquadFilter(), ng = c.createGain(), F = mtof(m);
    o.type = 'triangle'; o2.type = 'sine'; h.gain.value = .22; for (const [q, k] of [[o, 1], [o2, 2]]) { q.frequency.setValueAtTime((from ? mtof(from) : F * .972) * k, t); q.frequency.exponentialRampToValueAtTime(F * k, t + (from ? .09 : .07)); lg.connect(q.frequency); }
    lfo.frequency.value = 4.9; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(F * .0075, t + Math.min(.6, dur * .7)); lfo.connect(lg); n.buffer = this.white; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = F * 2; nf.Q.value = 2.2; ng.gain.value = .22; n.connect(nf); nf.connect(ng); ng.connect(v); o.connect(v); o2.connect(h); h.connect(v);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .07); v.gain.linearRampToValueAtTime(g * .72, t + dur * .6); v.gain.linearRampToValueAtTime(0, t + dur + .12); const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2600; v.connect(lp); this.out(lp, .14, .85); for (const q of [o, o2, lfo, n]) { q.start(t); q.stop(t + dur + .2); }
  }

  // ---------- Komposition ----------
  // Vier Stücke. scale = Tonleiter, prog = Akkordstufen (je 2 Takte)
  startMusic(seed = Date.now() & 0xffff) {
    if (this.playing) return; this.playing = true; this.mr = rng(seed); this.songI = seed % 4; this.next = this.ctx.currentTime + .4; this.newSong();
    this.timer = setInterval(() => this.pump(), 120); this.pump();
  }
  pump(until) { const lim = until ?? this.ctx.currentTime + .7; if (until == null && this.next < this.ctx.currentTime - .5) this.next = this.ctx.currentTime + .1; while (this.playing && this.next < lim) { this.bar(this.next); this.next += this.barLen; } }
  newSong() {
    const S = [
      { bpm: 86, root: 50, scale: [0, 2, 3, 5, 7, 9, 10], prog: [0, 3, 5, 4], lead: 'kal', groove: 0 },          // D dorisch, sonnig
      { bpm: 78, root: 52, scale: [0, 1, 4, 5, 7, 8, 10], prog: [0, 1, 0, 6], lead: 'oud', groove: 1 },          // E Hidschas, orientalisch
      { bpm: 92, root: 45, scale: [0, 2, 3, 5, 7, 8, 10], prog: [0, 5, 2, 6], lead: 'oud', groove: 2 },          // A Moll, treibend
      { bpm: 72, root: 48, scale: [0, 2, 4, 5, 7, 9, 10], prog: [0, 6, 3, 0], lead: 'kal', groove: 0 },          // C mixolydisch, ruhig
    ][this.songI++ % 4], r = this.mr;
    this.S = S; this.barLen = 60 / S.bpm * 4; this.b = 0;
    // Motive: A, A', B – Rhythmus aus kuratierten Mustern, Töne als Weg über die Leiter
    const RH = [[0, 3, 6, 8, 11, 14], [0, 2, 3, 6, 10, 12], [0, 4, 6, 7, 10, 14], [0, 3, 4, 8, 10, 11], [2, 4, 6, 10, 12, 14], [0, 6, 8, 14]];
    const motif = (start) => { const out = []; let d = start; for (let b = 0; b < 2; b++) { const p = RH[r() * RH.length | 0]; for (const s of p) { if (out.length && r() < .16) continue; out.push({ s: b * 16 + s, d }); d += [-2, -1, -1, 1, 1, 2, 3, -3][r() * 8 | 0]; d = clamp(d, 2, 13); } } out[out.length - 1].d = [4, 7, 9, 11][r() * 4 | 0]; return out; };
    const A = motif(7), B = motif(9), A2 = A.map((n, i) => i > A.length - 4 ? { ...n, d: clamp(n.d + (r() < .5 ? 1 : -2), 2, 13) } : n); this.mel = [A, B, A2, motif(6)]; this.neyM = [0, 1].map(() => { const o = []; let d = 9 + (r() * 3 | 0), s = r() < .5 ? 0 : 4; while (s < 30) { const l = [4, 6, 8, 12][r() * 4 | 0]; if (r() < .78) o.push({ s, d, l: Math.min(l, 32 - s) }); s += l; d = clamp(d + [-2, -1, 1, 1, 2, -3][r() * 6 | 0], 6, 14); } return o; });
    this.arp = [0, 2, 4, 7, 4, 2, 6, 4].map(v => v + (r() < .2 ? 1 : 0));
    // Aufbau in 8-Takt-Blöcken: [pad, arp, bass, drums, melodie, ney]
    this.form = [[1, .5, 0, 0, 0, 0], [1, 1, 1, .5, 0, 0], [1, .8, 1, 1, 1, 0], [1, .6, 1, 1, 0, 1], [1, .4, .6, 0, .7, 0], [1, 1, 1, 1, 1, .5], [1, .6, 1, .6, 0, 1], [1, .5, 0, 0, 0, 0]];
  }
  deg(d) { const S = this.S.scale, o = Math.floor(d / 7); return this.S.root + S[((d % 7) + 7) % 7] + 12 * o; }
  bar(t) {
    const S = this.S, B = this.b, blk = B / 8 | 0; if (blk >= this.form.length) { this.newSong(); this.next += this.barLen * .0; return this.bar(t); }
    const [P, AR, BS, DR, ML, NY] = this.form[blk], s16 = this.barLen / 16, r = this.mr, ch = S.prog[(B / 2 | 0) % 4], sw = k => t + k * s16 + (k % 2 ? s16 * .13 : 0) + (r() - .5) * .008, two = B % 2;
    if (!two && P) this.pad([0, 2, 4, 6].map(q => this.deg(ch + q)), t, this.barLen * 2, .15 * P);
    if (AR) for (let k = 0; k < 16; k += 2) { if (r() > AR * .95) continue; const n = this.deg(ch + this.arp[(k / 2 + (two ? 3 : 0)) % 8]); S.lead === 'kal' ? this.samp(this.oud, n, sw(k), .13 + (k % 8 ? 0 : .07), { pan: -.3, wet: .3, lp: 2400 }) : this.samp(this.kal, n + 12, sw(k), .1 + (k % 8 ? 0 : .05), { pan: -.35, wet: .5 }); }
    if (BS) { const R0 = this.deg(ch) - 12, lo = R0 > 45 ? R0 - 12 : R0; const pat = [[0, 6, 10], [0, 7, 8], [0, 3, 6, 10, 14]][S.groove]; pat.forEach((k, i) => { if (i && r() > BS) return; this.bass(lo + (i === pat.length - 1 && r() < .5 ? 7 : 0), sw(k), s16 * 3.2, i ? .3 : .4); }); }
    if (DR) { const G = [[[0, 'dum', 1], [4, 'tek', .55], [6, 'dum', .6], [10, 'ka', .35], [12, 'tek', .8], [14, 'ka', .4]], [[0, 'dum', 1], [3, 'tek', .6], [6, 'tek', .7], [8, 'dum', .9], [12, 'tek', .8], [15, 'ka', .4]], [[0, 'dum', 1], [2, 'ka', .3], [3, 'tek', .55], [6, 'dum', .7], [8, 'dum', .5], [11, 'ka', .35], [12, 'tek', .85], [14, 'tek', .4]]][S.groove];
      for (const [k, b, g] of G) if (r() < .55 + DR * .45) this.drum(b, sw(k), g * .46 * (.6 + DR * .4) * (.88 + r() * .2), b === 'dum' ? 0 : .22, .97 + r() * .05); for (let k = 0; k < 16; k += DR >= 1 ? 1 : 2) this.drum('shk', sw(k), (k % 4 === 2 ? .13 : .06) * DR * (.7 + r() * .5), -.28, 1, .08); if (B % 4 === 3) this.drum('riq', sw(12), .12 * DR, .35, 1, .3); if (B % 8 === 7) for (const [k, b] of [[13, 'tek'], [14, 'ka'], [15, 'tek']]) this.drum(b, sw(k), .3, .2); }
    if (ML && r() < 2) { const m = this.mel[(B / 2 | 0) % 4]; for (const n of m) if ((n.s / 16 | 0) === two) { if (r() > .55 + ML * .45) continue; const nn = this.deg(n.d), g = .3 + (n.s % 8 ? 0 : .08); if (S.lead === 'oud') { this.samp(this.oud, nn, sw(n.s % 16), g * 1.1, { pan: .12, wet: .42 }); if (r() < .13) this.samp(this.oud, nn + (r() < .5 ? 0 : 1), sw(n.s % 16) - .07, g * .5, { pan: .12, wet: .3 }); } else this.samp(this.kal, nn + 12, sw(n.s % 16), g * .85, { pan: .15, wet: .55 }); } }
    if (NY && (B % 8 < 6)) { const m = this.neyM[(B / 2 | 0) % 2]; let prev = 0; for (const n of m) { const nn = this.deg(n.d); if ((n.s / 16 | 0) === two) this.ney(nn + (nn < 62 ? 12 : 0), t + (n.s % 16) * s16, n.l * s16 * .92, .085 * NY, prev); prev = nn + (nn < 62 ? 12 : 0); } }
    this.b++;
  }

  // ---------- Geräusche ----------
  noise(buf, t, dur, { type = 'bandpass', f = 1000, f2 = f, q = 1, g = .3, a = .01, pan = 0, rate = 1, wet = 0, curve = 1 }) {
    const c = this.ctx, n = c.createBufferSource(), fl = c.createBiquadFilter(), v = c.createGain(), p = c.createStereoPanner(); n.buffer = buf; n.loop = true; n.playbackRate.value = rate; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, t); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur);
    v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.setTargetAtTime(0, t + a + (dur - a) * .25 * (curve - .99), dur / 4.2); p.pan.value = pan; n.connect(fl); fl.connect(v); v.connect(p); p.connect(this.sfx); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.revS); } n.start(t, Math.random() * buf.duration * .7); n.stop(t + dur * 1.5 + .1);
  }
  tone(f, t, dur, { type = 'sine', f2 = f, g = .2, a = .005, pan = 0, wet = 0 } = {}) { const c = this.ctx, o = c.createOscillator(), v = c.createGain(), p = c.createStereoPanner(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(12, f2), t + dur); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0006, t + dur); p.pan.value = pan; o.connect(v); v.connect(p); p.connect(this.sfx); if (wet) { const w = c.createGain(); w.gain.value = wet; p.connect(w); w.connect(this.revS); } o.start(t); o.stop(t + dur + .05); }
  play(name, a = 1, b = 0) {
    if (!this.ctx || this.ctx.state === 'suspended') return; const t = this.ctx.currentTime + .005, r = Math.random, W = this.white, G = this.grain, Br = this.brown;
    switch (name) {
      case 'scoop': { const s = clamp(a, 0, 1), d = .16 + s * .34; this.noise(G, t, d, { f: 2600 - s * 1500, f2: 1200 - s * 700, q: .5, g: .9 + s * .5, a: .02, rate: 1.15 - s * .45 + r() * .1, pan: .15 }); this.noise(W, t, d * .9, { f: 3600 - s * 2200, f2: 900 - s * 400, q: .8, g: .1 + s * .1, a: .03, pan: .15 }); if (s > .3) this.noise(Br, t, d, { type: 'lowpass', f: 420, f2: 120, g: .35 * s, a: .02 }); if (b) this.tone(2400 + r() * 700, t + .01, .14, { g: .02, type: 'triangle' }); break; }
      case 'drop': { const s = clamp(a, 0, 1); this.noise(G, t, .22 + s * .3, { f: 1800 - s * 900, f2: 700, q: .5, g: .5 + s * .4, a: .03, rate: .9, pan: -.2 }); break; }
      case 'pour': { const s = clamp(a, 0, 1), d = .45 + s * 1.0; this.noise(G, t, d, { f: 1500, f2: 600, q: .4, g: .9 + .4 * s, a: .05, rate: .85, curve: 2.4, wet: .25 }); this.noise(W, t, d, { f: 1700, f2: 480, q: .6, g: .12 + .1 * s, a: .05, curve: 2.2, wet: .2 }); this.noise(Br, t, d, { type: 'lowpass', f: 240, f2: 90, g: .35 * s, a: .1 }); for (let i = 0; i < 3 + s * 5; i++) { const q = t + .15 + r() * d * .8; this.tone(210 + r() * 260, q, .11, { f2: 520 + r() * 400, g: .05, wet: .4 }); } break; }
      case 'clink': this.tone(1850 + r() * 300, t, .16, { type: 'triangle', g: .2, wet: .3 }); this.tone(3100 + r() * 500, t, .1, { g: .05 }); this.noise(W, t, .06, { f: 3500, q: 1, g: .1, a: .002 }); break;
      case 'step': if (b) { this.noise(Br, t, .1, { type: 'lowpass', f: 700, f2: 180, g: .38, a: .003 }); this.noise(W, t, .05, { f: 1900, q: 1, g: .035, a: .002 }); } else { this.noise(G, t, .16, { f: 1300 + r() * 500, f2: 600, q: .5, g: .3 * a, a: .018, rate: .8 + r() * .2, pan: (r() - .5) * .3 }); this.noise(W, t, .13, { f: 850, f2: 480, q: .7, g: .035 * a, a: .02 }); } break;
      case 'jump': this.noise(W, t, .16, { f: 500, f2: 1300, q: .8, g: .06, a: .03 }); break;
      case 'land': this.noise(Br, t, .18, { type: 'lowpass', f: 380, f2: 90, g: .6 * a, a: .004 }); this.noise(G, t, .2, { f: 1100, f2: 500, q: .5, g: .4 * a, a: .01, rate: .8 }); break;
      case 'coin': { const n = Math.round(clamp(2 + a * 7, 2, 11)); for (let i = 0; i < n; i++) { const q = t + i * .055 + r() * .02, f = [1318, 1568, 1760, 2093, 2349, 2637][Math.min(5, i % 6)] * (1 + r() * .004); this.tone(f, q, .3, { g: .1, wet: .35, pan: (r() - .5) * .5 }); this.tone(f * 2.76, q, .12, { g: .022 }); } break; }
      case 'pickup': [784, 988, 1175, 1568].forEach((f, i) => { this.tone(f, t + i * .065, .38, { g: .1, wet: .5 }); this.tone(f * 2, t + i * .065, .2, { g: .03, wet: .5 }); }); break;
      case 'new': [523, 659, 784, 1047, 1319].forEach((f, i) => { this.tone(f, t + i * .09, .7, { type: 'triangle', g: .11, wet: .6 }); this.tone(f * 1.5, t + i * .09 + .03, .5, { g: .035, wet: .6 }); }); break;
      case 'discover': [[293, 440, 587], [349, 523, 698], [392, 587, 784], [440, 659, 880, 1174]].forEach((c, i) => { for (const f of c) { this.tone(f, t + i * .2, i === 3 ? 2.2 : .45, { type: 'triangle', g: .085, wet: .7, a: .015 }); this.tone(f * 1.004, t + i * .2, i === 3 ? 2 : .4, { type: 'sawtooth', g: .014, wet: .7, a: .02 }); } }); this.noise(W, t + .6, 1.6, { type: 'highpass', f: 6500, g: .04, a: .02, wet: .4 }); break;
      case 'buy': this.noise(W, t, .05, { f: 2800, q: 1, g: .14, a: .002 }); this.tone(1180, t + .06, .5, { g: .1, wet: .35 }); this.tone(1770, t + .06, .55, { g: .08, wet: .35 }); this.tone(2360 * 1.01, t + .13, .6, { g: .05, wet: .4 }); this.noise(Br, t, .12, { type: 'lowpass', f: 500, f2: 120, g: .4, a: .004 }); break;
      case 'big': this.play('buy'); [392, 523, 659, 784].forEach((f, i) => this.tone(f, t + .16 + i * .1, .8, { type: 'triangle', g: .11, wet: .5 })); break;
      case 'no': this.tone(196, t, .13, { type: 'triangle', g: .26, f2: 175 }); this.tone(147, t + .11, .2, { type: 'triangle', g: .26, f2: 131 }); break;
      case 'ui': this.tone(620, t, .09, { type: 'triangle', g: .2, f2: 820 }); this.noise(W, t, .025, { f: 2600, q: 1, g: .12, a: .001 }); break;
      case 'full': this.tone(440, t, .11, { type: 'triangle', g: .1 }); this.tone(330, t + .1, .17, { type: 'triangle', g: .1 }); break;
      case 'lucky': [1568, 1976, 2349, 3136].forEach((f, i) => this.tone(f, t + i * .04, .3, { g: .05, wet: .5 })); break;
      case 'beep': this.tone(1400 + 700 * a, t, .06, { g: .05 + .05 * a }); break;
      case 'warp': this.tone(180, t, .7, { type: 'sawtooth', f2: 1500, g: .05, wet: .6, a: .1 }); this.tone(1900, t + .2, .7, { f2: 240, g: .09, wet: .7 }); this.noise(W, t, .8, { f: 400, f2: 4500, q: 2, g: .12, a: .25, wet: .5 }); break;
      case 'rumble': this.noise(Br, t, a, { type: 'lowpass', f: 70, f2: 220, g: 1.1 * b, a: a * .7, curve: 3 }); for (let i = 0; i < 12; i++) this.tone(120 + r() * 150, t + a * .25 + r() * a * .8, .14, { f2: 330 + r() * 330, g: .06 * b, wet: .4 }); break;
      case 'erupt': { const g = b, p = clamp(a, .1, 1), d = 2.6 + p * 5; this.noise(Br, t, .9, { type: 'lowpass', f: 260, f2: 45, g: 1.7 * g * (.5 + p * .5), a: .012, curve: 1.6, wet: .3 }); this.tone(74, t, 1.0, { f2: 27, g: .75 * g * (.4 + p * .6), a: .008 }); this.noise(W, t, d, { f: 950, f2: 2300, q: .35, g: .3 * g, a: .09, curve: 3.2, wet: .45 }); this.noise(W, t + .05, d * .9, { type: 'highpass', f: 4200, f2: 6200, g: .1 * g, a: .25, curve: 3 }); this.noise(G, t + .1, d, { f: 1400, f2: 2600, q: .4, g: .9 * g * p, a: .2, curve: 3, rate: 1.3, wet: .3 }); this.noise(Br, t + .1, d, { type: 'lowpass', f: 330, f2: 130, g: .8 * g, a: .3, curve: 3 }); break; }
      case 'whistle': this.tone(2300, t, a, { f2: 320, g: .09, a: .1, wet: .4 }); this.noise(W, t, a, { f: 3200, f2: 700, q: 3, g: .13, a: a * .6 }); break;
      case 'boom': this.noise(Br, t, 1.3, { type: 'lowpass', f: 700, f2: 50, g: 1.9, a: .004, wet: .5 }); this.tone(95, t, .8, { f2: 26, g: .8, a: .004 }); this.noise(W, t, .5, { f: 1500, f2: 260, q: .4, g: .45, a: .004, wet: .4 }); this.noise(G, t + .12, 1.3, { f: 1600, f2: 700, q: .4, g: .8, a: .1, curve: 2 }); break;
      case 'door': this.noise(Br, t, 4.5, { type: 'lowpass', f: 190, f2: 110, g: 1.2, a: .5, curve: 3.4, wet: .5 }); this.noise(G, t, 4.5, { f: 520, f2: 380, q: 1, g: .9, a: .4, curve: 3.4, rate: .5, wet: .4 }); break;
      case 'pop': this.tone(320, t, .16, { f2: 90, g: .3 }); this.noise(W, t, .07, { f: 1300, q: .7, g: .24, a: .002, wet: .3 }); break;
      case 'rocket': this.noise(Br, t, a, { type: 'lowpass', f: 260, f2: 520, g: 1.8, a: 1.4, curve: 3.5, wet: .3 }); this.noise(W, t, a, { f: 620, f2: 1100, q: .3, g: .34, a: 1.8, curve: 3.5 }); this.tone(42, t, a, { f2: 60, g: .35, a: 1.2 }); break;
    }
  }
  // Dauergeräusche mit weichem Ein-/Ausblenden
  loop(name, on, g = 1) {
    if (!this.ctx) return; let L = this.loops[name]; const c = this.ctx, t = c.currentTime;
    if (!L) { if (!on) return; const v = c.createGain(); v.gain.value = 0; v.connect(this.sfx); const nz = (b, type, f, q, gg, rate = 1) => { const n = c.createBufferSource(); n.buffer = b; n.loop = true; n.playbackRate.value = rate; const fl = c.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const x = c.createGain(); x.gain.value = gg; n.connect(fl); fl.connect(x); x.connect(v); n.start(); return fl; }, os = (f, type, gg) => { const o = c.createOscillator(); o.type = type; o.frequency.value = f; const x = c.createGain(); x.gain.value = gg; const l = c.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 900; o.connect(x); x.connect(l); l.connect(v); o.start(); return o; }, lf = (p, f, d) => { const o = c.createOscillator(); o.frequency.value = f; const x = c.createGain(); x.gain.value = d; o.connect(x); x.connect(p); o.start(); };
      if (name === 'vac') { os(118, 'sawtooth', .07); lf(os(236.5, 'sawtooth', .045).frequency, 11, 3); nz(this.white, 'bandpass', 1500, .7, .13); nz(this.grain, 'bandpass', 2100, .5, .9, 1.4); }
      if (name === 'tornado') { lf(nz(this.white, 'bandpass', 520, 1.6, .5).frequency, .7, 260); lf(nz(this.brown, 'lowpass', 260, 1, .9).frequency, 1.3, 90); nz(this.grain, 'bandpass', 1700, .5, .8, 1.1); }
      if (name === 'hole') { lf(os(46, 'sine', .55).frequency, .4, 4); lf(os(69.3, 'triangle', .22).frequency, .6, 3); lf(nz(this.white, 'bandpass', 340, 5, .55).frequency, .9, 170); nz(this.grain, 'bandpass', 1200, .5, .7, .7); }
      if (name === 'jet') { nz(this.white, 'bandpass', 760, .5, .34); nz(this.brown, 'lowpass', 340, .8, .9); }
      if (name === 'fire') { nz(this.brown, 'lowpass', 420, .7, .22); nz(this.grain, 'highpass', 1800, .5, .12, .35); }
      L = this.loops[name] = { v, on: false }; }
    if (L.on === on) return; v2(L.v.gain, on ? g * ({ hole: .42, tornado: .42, vac: .7, jet: .4 }[name] || 1) : 0, t, on ? .05 : .09); L.on = on;
    function v2(p, x, t0, k) { p.setTargetAtTime(x, t0, k); }
  }
  stopLoops() { for (const k in this.loops) this.loop(k, false); }
  wind() { const c = this.ctx, n = c.createBufferSource(); n.buffer = this.brown; n.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = .7; const v = c.createGain(); v.gain.value = .06; const l = c.createOscillator(), lg = c.createGain(), lg2 = c.createGain(); l.frequency.value = .07; lg.gain.value = 170; lg2.gain.value = .028; l.connect(lg); lg.connect(f.frequency); l.connect(lg2); lg2.connect(v.gain); n.connect(f); f.connect(v); v.connect(this.sfx); n.start(); l.start(); this.windG = v; }
}
