import * as THREE from 'three';
import { t, I, DICT } from './i18n.js';
import { fmt, fmtTime, clamp } from './util.js';
import * as B from './balance.js';
import { buildTool, buildCarrier, buildFind, FINDS } from './models-tools.js';
import { buildLandmark, buildHelper, buildPyramid } from './models-world.js';
import { buildIcon } from './models-icons.js';

export const $ = s => document.querySelector(s);
export function el(html) { const d = document.createElement('template'); d.innerHTML = html.trim(); return d.content.firstElementChild; }
export const thumbs = {};
export const BIG = ['skeleton', 'plane', 'ship', 'temple', 'ufo', 'pyramid'];
const item = id => DICT[I.lang].item[id];
const pct = v => { const p = v * 100, d = p < 1 ? 3 : p < 10 ? 2 : 1; return (Math.floor(p * 10 ** d) / 10 ** d).toLocaleString(I.lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: d, maximumFractionDigits: d }); };
export const F = v => fmt(v, I.lang);

// Alle Laden- und Sammlungsbilder kommen direkt aus den 3D-Modellen
export async function makeThumbs(env, tick) {
  const W = 352, H = 292, cv = document.createElement('canvas'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W, H, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1;
  const s = new THREE.Scene(), pm = new THREE.PMREMGenerator(r); s.environment = pm.fromScene(env, .03).texture; s.environmentIntensity = .75; const l = new THREE.DirectionalLight('#fff1d8', 2.8); l.position.set(-2, 4, -3); s.add(l, new THREE.HemisphereLight('#cfeefa', '#c98a50', .7));
  const jobs = []; B.TOOLS.forEach(x => jobs.push([x.id, () => buildTool(x.id), [1, .85, .35]])); B.CARRIERS.forEach(x => jobs.push([x.id, () => buildCarrier(x.id), [.8, .5, -1]])); B.HELPERS.forEach(x => jobs.push([x.id, () => buildHelper(x.id), [.6, .4, -1]]));
  [...B.UPGRADES, ...B.HELPER_UPS, ...B.GADGETS].forEach(x => jobs.push([x.id, () => buildIcon(x.id), [.6, .55, -1]])); FINDS.forEach(x => jobs.push(['f_' + x.id, () => buildFind(x.id), [.7, .6, -1]]));
  BIG.forEach(x => jobs.push(['b_' + x, () => x === 'pyramid' ? buildPyramid({ x: 0, y: 0, z: 0, a: 0, h: 15, half: 15 }) : buildLandmark(x), x === 'pyramid' ? [.5, .45, 1] : [.85, .5, -1]]));
  const box = new THREE.Box3(), c = new THREE.Vector3(), q = new THREE.Vector3(), cam = new THREE.PerspectiveCamera(26, W / H, .01, 400);
  let n = 0; for (const [id, f, d] of jobs) {
    const o = f(); s.add(o); if (o.userData.sand) o.userData.sand.visible = false; o.updateMatrixWorld(true); box.setFromObject(o); box.getCenter(c); const R = box.getSize(q).length() / 2; cam.position.copy(c).addScaledVector(q.set(...d).normalize(), R * 4.05); cam.lookAt(c); cam.updateMatrixWorld();
    // passgenau heranzoomen
    let m = 0; const v = new THREE.Vector3(); o.traverse(k => { if (!k.isMesh) return; const P = k.geometry.attributes.position, st = Math.max(1, P.count / 400 | 0); for (let i = 0; i < P.count; i += st) { v.fromBufferAttribute(P, i).applyMatrix4(k.matrixWorld).project(cam); m = Math.max(m, Math.abs(v.x), Math.abs(v.y)); } }); cam.zoom = clamp(.93 / (m || 1), .5, 4); cam.updateProjectionMatrix();
    r.render(s, cam); thumbs[id] = cv.toDataURL('image/webp', .86); s.remove(o); o.traverse(k => k.geometry?.dispose()); cam.zoom = 1; cam.updateProjectionMatrix(); if (++n % 8 === 0) { tick?.(n / jobs.length); await new Promise(x => setTimeout(x)); }
  }
  pm.dispose(); r.dispose(); r.forceContextLoss();
}

// Reagiert schon beim Berühren: Solange ein Finger den Stick hält, löst ein zweiter auf dem Handy keinen Klick aus
export const press = (b, f) => { b.onpointerdown = e => { e.preventDefault(); f(); }; b.ontouchstart = e => e.preventDefault(); };
export class UI {
  constructor(app) { this.app = app; this.root = $('#ui'); this.tab = 'tools'; this.moneyShown = 0; this.build(); }
  build() {
    this.root.innerHTML = `<div id="hud" class="hide">
      <div id="money" class="disp"><i></i><span class="st" id="mV">0</span></div>
      <div id="dz"><div class="row"><span class="st">${t('desert')}</span><span class="st" id="pV"></span></div><div class="track"><b id="pB"></b></div></div>
      <div id="toasts"></div><div id="hint" class="hide"></div><div id="mid" class="disp st"></div><div id="pops" class="disp"></div>
      <svg id="cross" viewBox="0 0 30 30"><circle class="d" cx="15" cy="15" r="3"/><circle class="p" id="cP" cx="15" cy="15" r="11" stroke-dasharray="0 100"/></svg>
      <div id="det" class="hide"><svg viewBox="0 0 34 34"><path d="M17 3 29 25 17 20 5 25z" fill="#ffc629" stroke="#08262c" stroke-width="3" stroke-linejoin="round"/></svg></div>
      <div id="prompt" class="hide"></div>
      <div id="bars"><div class="bar" id="lbar"><div class="row"><span class="st">${t('load')}</span><span class="st" id="lV"></span></div><div class="track"><b id="lB"></b></div></div><div class="bar" id="gbar"><div class="row"><span class="st" id="gN">${t('inGeyser')}</span><span class="st" id="gV"></span></div><div class="track"><b id="gB"></b></div></div></div>
      <div id="bar"></div><canvas id="radar" class="hide" width="380" height="380"></canvas><div id="radarN" class="st hide"></div>
      <div id="touch"><div id="stick"><i><b></b></i></div><button id="tDig">${t('bDig')}</button><button id="tJump">${t('bJump')}</button><button id="tUse">${t('bUse')}</button><button id="tShop">${t('bShop')}</button><button id="tTele" class="hide">${t('bTele')}</button><button id="tPause">${t('bPause')}</button></div></div><div id="layer"></div>`;
    this.H = {}; for (const e of this.root.querySelectorAll('[id]')) this.H[e.id] = e; this.layer = this.H.layer; this.app.bindTouch?.(this.H); if (this.app.G) this.toolbar();
  }
  hud(on) { this.H.hud.classList.toggle('hide', !on); }
  set(k, v) { const e = this.H[k]; if (e._v !== v) { e._v = v; e.textContent = v; } }
  width(k, v) { const e = this.H[k], s = (clamp(v, 0, 1) * 100).toFixed(1) + '%'; if (e._w !== s) { e._w = s; e.style.width = s; } }
  cls(k, c, on) { const e = this.H[k]; if (e.classList.contains(c) !== on) e.classList.toggle(c, on); }
  frame(dt) {
    const G = this.app.G, s = G.s, H = this.H; const d = G.money - this.moneyShown; this.moneyShown = Math.abs(d) < 1 || d < 0 ? G.money : this.moneyShown + d * (1 - Math.exp(-7 * dt)); this.set('mV', F(this.moneyShown));
    const p = G.w.percent; this.set('pV', t('emptyPct', { x: pct(p) })); this.width('pB', p);
    const inf = s.capacity === Infinity; this.set('lV', inf ? '∞' : `${F(G.load * B.GRAINS_PER_M3)} / ${F(s.capacity * B.GRAINS_PER_M3)}`); this.width('lB', inf ? 0 : G.load / s.capacity); this.cls('lbar', 'full', !inf && G.load >= s.capacity * .995); this.cls('lbar', 'hide', inf);
    const g = G.gey, hot = g.t < 3.2 || !!g.er; this.set('gN', hot ? t('soon') : G.p.gadgets.seismo ? t('nextIn', { x: Math.ceil(g.t) }) : t('inGeyser')); this.set('gV', F(G.stored * B.GRAINS_PER_M3)); this.width('gB', B.fullness(G.stored, s)); this.cls('gbar', 'hot', hot);
    this.cls('money', 'afford', false);
  }
  mid(txt) { const e = this.H.mid; e.textContent = txt; e.style.opacity = 1; clearTimeout(this.midT); this.midT = setTimeout(() => e.style.opacity = 0, 1100); }
  pop(txt) { const e = el('<div class="st"></div>'); e.textContent = txt; this.H.pops.append(e); setTimeout(() => e.remove(), 2400); this.H.money.classList.remove('up'); void this.H.money.offsetWidth; this.H.money.classList.add('up'); }
  toast(txt, { img, sub, gold } = {}) { const e = el('<div class="toast"><div></div></div>'), b = e.firstChild; b.textContent = txt; if (sub) { const s = document.createElement('small'); s.textContent = sub; b.append(s); } if (img && thumbs[img]) { const i = new Image(); i.src = thumbs[img]; i.alt = ''; e.prepend(i); } if (gold) e.classList.add('gold'); const T = this.H.toasts; T.append(e); while (T.children.length > 4) T.firstChild.remove(); setTimeout(() => { e.classList.add('out'); setTimeout(() => e.remove(), 400); }, gold ? 5500 : 3600); }
  hint(txt) { this.H.hint.classList.toggle('hide', !txt); if (txt) this.H.hint.textContent = txt; }
  prompt(key, txt) { const v = txt ? key + '|' + txt : ''; if (this.pv === v) return; this.pv = v; const e = this.H.prompt; e.classList.toggle('hide', !txt); if (txt) { e.innerHTML = '<kbd></kbd><span></span>'; e.firstChild.textContent = key; e.lastChild.textContent = txt; } }
  cross(mode, prog) { const c = this.H.cross; if (c._m !== mode) { c._m = mode; c.setAttribute('class', mode); } this.H.cP.setAttribute('stroke-dasharray', `${(prog * 69.1).toFixed(1)} 100`); }
  banner(id, reward) { document.getElementById('banner')?.remove(); const [n, d] = DICT[I.lang].big[id], b = el(`<div id="banner"><img alt=""><h2 class="disp"></h2><p></p><div class="r"></div></div>`); b.querySelector('img').src = thumbs['b_' + id] || ''; b.querySelector('h2').textContent = n; b.querySelector('p').textContent = d; b.querySelector('.r').textContent = t('bonus', { x: F(reward) }); this.H.hud.append(b); setTimeout(() => b.remove(), 6500); }
  toolbar() { // nur die letzten Werkzeuge
    const p = this.app.G.p, b = this.H.bar; b.innerHTML = ''; const n = p.best + 1, from = Math.max(0, n - 6); for (let i = from; i < n; i++) { const e = el(`<button aria-label="${item(B.TOOLS[i].id)[0]}"><img alt="" src="${thumbs[B.TOOLS[i].id] || ''}"><span>${i - from + 1}</span></button>`); if (i === p.tool) e.classList.add('on'); press(e, () => this.app.equip(i)); b.append(e); } this.barFrom = from; b.classList.toggle('hide', n < 2);
    this.H.tTele.classList.toggle('hide', !p.gadgets.teleport); this.H.radar.classList.toggle('hide', !p.gadgets.radar); this.H.radarN.classList.toggle('hide', !p.gadgets.radar);
  }
  // ---------- Laden ----------
  openShop() { this.layer.innerHTML = `<div class="over"><div class="panel" id="shop" role="dialog" aria-label="${t('shop')}"><header><div><h2 class="disp">${t('shop')}</h2><p>${t('shopSub')}</p></div><button class="btn red" id="cheat">${t('cheat')}</button><div class="cash disp"><i></i><span id="cash"></span></div><button class="x" aria-label="${t('close')}">✕</button></header><div class="tabs" role="tablist">${['tools', 'upgrades', 'extras'].map(k => `<button role="tab" data-t="${k}">${t(k)}</button>`).join('')}</div><div class="wall scroll"></div></div></div>`; const o = this.layer.firstChild; o.onpointerdown = e => { if (e.target === o) this.app.closeUI(); }; o.querySelector('.x').onclick = () => this.app.closeUI(); $('#cheat').onclick = () => this.app.cheat(); o.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { this.tab = b.dataset.t; this.app.A.play('ui'); this.drawShop(true); }); this.drawShop(true); }
  setTab(i) { this.tab = ['tools', 'upgrades', 'extras'][i]; this.drawShop(true); }
  cash() { const c = $('#cash'); if (c) c.textContent = F(this.app.G.money); this.layer.querySelectorAll('[data-p]').forEach(b => { b.disabled = +b.dataset.p > this.app.G.money; }); }
  drawShop(top) {
    const G = this.app.G, p = G.p, w = this.layer.querySelector('.wall'); if (!w) return; const sc = w.scrollTop; this.layer.querySelectorAll('[data-t]').forEach(b => { b.classList.toggle('on', b.dataset.t === this.tab); b.setAttribute('aria-selected', b.dataset.t === this.tab); });
    const price = (v, id) => `<button class="btn" data-p="${v}" data-buy="${id}"><i class="c"></i>${F(v)}</button>`, gr = v => F(v * B.GRAINS_PER_M3), st = B.stats(p);
    const card = (id, o) => o.sec ? `<div class="good sec"><div class="pic"><img alt="" src="${thumbs[id] || ''}"></div><div class="tagc"><h4>${t('secret')}</h4><p>${t('secretD')}</p></div></div>` : `<div class="good ${o.own ? 'own' : ''}"><div class="pic"><img alt="" src="${thumbs[id] || ''}"></div><div class="tagc"><h4>${item(id)[0]}</h4><p>${item(id)[1]}</p>${o.spec ? `<div class="spec">${o.spec}</div>` : ''}${o.btn}</div></div>`;
    const row = (u, lv, now, next) => { const mx = lv >= u.max; return `<div class="up ${mx ? 'maxed' : ''}"><img alt="" src="${thumbs[u.id] || ''}"><div><h4>${item(u.id)[0]}</h4><p>${item(u.id)[1]}</p><div class="spec">${mx ? now : now + ' → ' + next}</div><div class="pips" title="${t('lvl', { x: lv, y: u.max })}"><b style="width:${lv / u.max * 100}%"></b></div></div>${mx ? `<button class="btn" disabled>${t('max')}</button>` : price(B.levelPrice(u, lv), u.id)}</div>`; };
    const n2 = v => v.toLocaleString(I.lang === 'de' ? 'de-DE' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const n1 = v => v.toLocaleString(I.lang === 'de' ? 'de-DE' : 'en-US', { maximumFractionDigits: 1 }), ownB = `<button class="btn alt" disabled>${t('owned')}</button>`;
    let h = '';
    if (this.tab === 'tools') h = `<div class="goods">${B.TOOLS.map((T, i) => { const q = { ...p, tool: i }, s = B.stats(q), spec = T.t < .2 ? t('perSec', { x: gr(s.vol / s.interval) }) : t('perScoop', { x: gr(s.vol) }); return card(T.id, { own: i <= p.best, sec: i > p.best + 3, spec, btn: i <= p.best ? (i === p.tool ? `<button class="btn alt" disabled>${t('equipped')}</button>` : `<button class="btn alt" data-eq="${i}">${t('equip')}</button>`) : price(T.price, T.id) }); }).join('')}</div>`;
    else if (this.tab === 'upgrades') { const val = { speed: s => n1(s.speed) + ' m/s', power: s => gr(s.vol), swing: s => '×' + n2(s.tool.t / s.interval), carry: s => '×' + n1(1 + .14 * (s._u.carry)), price: s => '+' + Math.round((s.priceMul - 1) * 100) + ' %', pressure: s => '+' + Math.round(s.pressure * 1000) / 10 + ' %', throw: s => n1(s.dumpRange) + ' m', reach: s => n1(s.reach) + ' m', luck: s => Math.round(s.luck * 100) + ' %', magnet: s => n1(s.magnet) + ' m', treasure: s => '×' + n1(s.treasure), jump: s => n1(s.jump * s.jump / 26) + ' m' };
      h = `<div class="ups">${B.UPGRADES.map(u => { const l = p.up[u.id], a = { ...st, _u: p.up }, q = { ...p, up: { ...p.up, [u.id]: l + 1 } }, b = { ...B.stats(q), _u: q.up }; return row(u, l, val[u.id](a), val[u.id](b)); }).join('')}</div>`; }
    else { h = `<h3>${t('transport')}</h3><div class="goods">${B.CARRIERS.map((c, i) => card(c.id, { own: i <= p.carrier, sec: i > p.carrier + 2, spec: c.cap === Infinity ? t('capInf') : t('capacity', { x: gr(B.stats({ ...p, carrier: i, tool: 0, up: { ...p.up, power: 0 } }).capacity) }), btn: i <= p.carrier ? ownB : price(c.price, c.id) })).join('')}</div>`;
      h += `<h3>${t('helpers')}</h3><div class="goods">${B.HELPERS.map((c, i) => { const n = p.helpers[c.id], sec = i > 0 && !n && p.carrier < i * 2, mx = n >= c.max; return card(c.id, { own: n > 0, sec, spec: t('count', { x: n, y: c.max }), btn: mx ? ownB : price(B.levelPrice(c, n), c.id) }); }).join('')}</div><div class="ups" style="margin-top:20px">${B.HELPER_UPS.map(u => { const l = p.helpers[u.id], k = u.id === 'hcap' ? .15 : .05; return row(u, l, '×' + n2(1 + k * l), '×' + n2(1 + k * (l + 1))); }).join('')}</div>`;
      h += `<h3>${t('gadgets')}</h3><div class="goods">${B.GADGETS.map(g => card(g.id, { own: p.gadgets[g.id], btn: p.gadgets[g.id] ? ownB : price(g.price, g.id) })).join('')}</div>`; }
    w.innerHTML = h; w.scrollTop = top ? 0 : sc; w.querySelectorAll('[data-buy]').forEach(b => b.onclick = () => this.app.buy(b.dataset.buy)); w.querySelectorAll('[data-eq]').forEach(b => b.onclick = () => { this.app.equip(+b.dataset.eq); this.drawShop(); }); this.cash();
  }
  // ---------- Menüs ----------
  menu(saves) {
    this.hud(false); const dune = { easy: ['0 0 200 58', 'M0 58Q50 26 110 44T200 40V58z', 'M0 58Q90 40 200 58z'], medium: ['0 0 236 80', 'M0 80Q60 14 130 42T236 30V80z', 'M0 80Q100 40 236 80z'], hard: ['0 0 280 112', 'M0 112Q70 -2 150 36T280 14V112z', 'M0 112Q120 48 280 112z'] };
    this.layer.innerHTML = `<div id="menu"><div class="top"><button class="btn alt" id="mLang">${I.lang === 'de' ? 'English' : 'Deutsch'}</button><button class="btn alt" id="mSet">${t('settings')}</button></div><div><h1 class="disp"><span>Shovel</span><span>Sand</span></h1><div class="tag">${t('tagline')}</div></div><div class="slots">${['easy', 'medium', 'hard'].map(d => { const s = saves[d], q = dune[d]; return `<div class="slot panel" style="overflow:visible"><svg viewBox="${q[0]}" aria-hidden="true"><path d="${q[1]}" fill="#e9ad5c"/><path d="${q[2]}" fill="#c98440"/></svg><h2 class="disp">${t(d)}</h2><p>${t(d + 'D')}</p>${s ? `<div class="pct disp">${t('leer', { x: pct(s.pct) })}</div><div class="track"><b style="width:${s.pct * 100}%"></b></div><p>${t('played', { x: fmtTime(s.time) })}</p>` : `<p>${t('empty')}</p>`}<div class="act"><button class="btn" data-go="${d}">${s ? t('cont') : t('newGame')}</button>${s ? `<button class="link" data-exp="${d}">${t('exp')}</button><button class="link" data-del="${d}">${t('del')}</button>` : `<button class="link" data-imp="${d}">${t('imp')}</button>`}</div></div>`; }).join('')}</div></div>`;
    const a = this.app, L = this.layer; L.querySelectorAll('[data-go]').forEach(b => b.onclick = () => a.play(b.dataset.go)); L.querySelectorAll('[data-exp]').forEach(b => b.onclick = () => a.exportSave(b.dataset.exp)); L.querySelectorAll('[data-imp]').forEach(b => b.onclick = () => a.importSave()); L.querySelectorAll('[data-del]').forEach(b => b.onclick = () => this.confirm(t('delQ', { x: t(b.dataset.del) }), t('yesDel'), () => a.deleteSave(b.dataset.del)));
    $('#mLang').onclick = () => a.setLang(I.lang === 'de' ? 'en' : 'de'); $('#mSet').onclick = () => this.settings(() => a.showMenu());
  }
  confirm(q, yes, f) { const o = el(`<div class="over"><div class="panel box" role="alertdialog"><p style="font-size:20px"></p><div style="display:flex;gap:12px;margin-top:22px"><button class="btn red">${yes}</button><button class="btn alt">${t('cancel')}</button></div></div></div>`); o.querySelector('p').textContent = q; const [y, n] = o.querySelectorAll('button'); y.onclick = () => { o.remove(); f(); }; n.onclick = () => o.remove(); this.layer.append(o); n.focus(); }
  pause() {
    this.layer.innerHTML = `<div class="over"><div class="panel box scroll" style="display:block"><h2 class="disp">${t('paused')}</h2><div class="col"><button class="btn" id="pR">${t('resume')}</button><button class="btn alt" id="pA">${t('album')}</button><button class="btn alt" id="pS">${t('settings')}</button><button class="btn alt" id="pU">${t('unstuck')}</button><button class="btn red" id="pC">${t('cheat')}</button><button class="btn alt" id="pM">${t('toMenu')}</button></div><div class="keys">${DICT[I.lang][document.body.matches('.touch:not(.keys)') ? 'ctlT' : 'ctl'].map(([a, b]) => `<b>${a}</b><span>${b}</span>`).join('')}</div></div></div>`;
    const a = this.app; $('#pR').onclick = () => a.closeUI(); $('#pA').onclick = () => a.openUI('album'); $('#pS').onclick = () => this.settings(() => a.openUI('pause')); $('#pC').onclick = () => a.cheat(); $('#pU').onclick = () => a.unstuck(); $('#pM').onclick = () => a.quit();
  }
  settings(back) {
    const S = this.app.S, seg = (id, o, v) => `<div class="seg" id="${id}">${o.map(([k, n]) => `<button data-v="${k}" class="${k === v ? 'on' : ''}">${n}</button>`).join('')}</div>`, rg = (id, a, b, st, v) => `<input type="range" id="${id}" min="${a}" max="${b}" step="${st}" value="${v}" aria-label="${id}">`;
    this.layer.innerHTML = `<div class="over"><div class="panel box scroll" style="display:block"><h2 class="disp">${t('settings')}</h2><div class="set"><span>${t('music')}</span>${rg('sMu', 0, 1, .05, S.music)}<span>${t('sfx')}</span>${rg('sSf', 0, 1, .05, S.sfx)}<span>${t('sens')}</span>${rg('sSe', .2, 3, .05, S.sens)}<span>${t('fov')}</span>${rg('sFo', 60, 100, 1, S.fov)}<span>${t('quality')}</span>${seg('sQu', [['low', t('qLow')], ['mid', t('qMid')], ['high', t('qHigh')]], S.quality)}<span>${t('lang')}</span>${seg('sLa', [['de', 'Deutsch'], ['en', 'English']], I.lang)}<span>${t('invert')}</span><div><input type="checkbox" id="sIn" style="width:26px;height:26px;accent-color:#ffc629" ${S.invert ? 'checked' : ''} aria-label="${t('invert')}"></div></div><button class="btn" id="sX" style="margin-top:26px;width:100%">${t('close')}</button></div></div>`;
    const a = this.app, on = (id, k, f = parseFloat) => $('#' + id).oninput = e => { S[k] = f(e.target.value); a.applySettings(); }; on('sMu', 'music'); on('sSf', 'sfx'); on('sSe', 'sens'); on('sFo', 'fov'); $('#sSf').onchange = () => a.A.play('coin', .3); $('#sIn').onchange = e => { S.invert = e.target.checked; a.applySettings(); };
    $('#sQu').querySelectorAll('button').forEach(b => b.onclick = () => { S.quality = b.dataset.v; a.applySettings(true); this.settings(back); }); $('#sLa').querySelectorAll('button').forEach(b => b.onclick = () => { a.setLang(b.dataset.v, true); this.settings(back); }); $('#sX').onclick = back;
  }
  album() {
    const G = this.app.G, D = DICT[I.lang], c = G.album, big = BIG.filter(b => G.big[b]).length, sm = FINDS.filter(f => c[f.id]).length; const cell = (img, ok, n, d, x) => `<div class="fd ${ok ? '' : 'no'}"><img alt="" src="${thumbs[img] || ''}"><b>${ok ? n : t('secret')}</b><small>${ok ? d : t('notFound')}${ok && x ? `<br><b>${x}</b>` : ''}</small></div>`;
    this.layer.innerHTML = `<div class="over"><div class="panel" id="album"><header><h2 class="disp">${t('album')}</h2><button class="x" aria-label="${t('close')}">✕</button></header><div class="scroll"><p>${t('albumSub', { x: big + sm, y: BIG.length + FINDS.length })}</p><h3>${t('albumBig')}</h3><div class="finds">${BIG.map(b => cell('b_' + b, G.big[b], ...D.big[b])).join('')}</div><h3>${t('albumSmall')}</h3><div class="finds">${FINDS.map(f => cell('f_' + f.id, c[f.id], ...D.find[f.id], t('times', { x: c[f.id] }))).join('')}</div></div></div></div>`; this.layer.querySelector('.x').onclick = () => this.app.closeUI();
  }
  end(st) {
    this.layer.innerHTML = `<div id="end"><h2 class="disp">${t('endTitle')}</h2><p>${t('endText', { v: F(st.vol * B.GRAINS_PER_M3) })}</p><dl>${[['endTime', fmtTime(st.time)], ['endScoops', F(st.scoops)], ['endErupt', F(st.erupts)], ['endMoney', F(st.earned)], ['endFinds', F(st.finds)]].map(([k, v]) => `<div><dt>${t(k)}</dt><dd>${v}</dd></div>`).join('')}</dl><p>${t('endNext')}</p><div class="act"><button class="btn" id="eB">${t('endBack')}</button><button class="btn alt" id="eM">${t('toMenu')}</button></div></div>`; $('#eB').onclick = () => this.app.endBack(); $('#eM').onclick = () => this.app.quit();
  }
  clickToPlay() { this.layer.innerHTML = `<div id="click" class="disp">${t('clickPlay')}</div>`; $('#click').onclick = () => this.app.closeUI(); }
  clear() { this.layer.innerHTML = ''; }
}
