import * as THREE from "three";
/* ───────── 1. 공통 도구 ───────── */
const $ = id => document.getElementById(id);
const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const RAD = Math.PI / 180;
const fmt = n => Math.round(n).toLocaleString('ko-KR');
function el(tag, cls, text) { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ───────── 2. 저장 (사용자별 분리 · 버전 관리 · 손상 복구) ─────────
   기존 첨단 아케이드의 'cheomdan_v1'은 읽기만 하고 절대 쓰지 않습니다. */
const SAVE_KEY = 'homerunstar.save.v1';
const Store = {
  db: null, ok: true,
  num(v, max = 1e9) { v = Number(v); return Number.isFinite(v) && v > 0 ? Math.min(v, max) : 0; },
  fresh() { return { v: 1, current: null, players: {}, set: { bgm: .45, sfx: .8, q: 'auto', shake: 1, flash: true, tense: true, snd: true, calm: false, look: 'f', mode: 'learn', exam: { subj: [], lv: [], n: 10, lim: 15 } } }; },
  load() {
    let raw = null; const base = this.fresh();
    try { raw = localStorage.getItem(SAVE_KEY); } catch (e) { this.ok = false; }
    if (raw) try {
      const d = JSON.parse(raw);
      if (!d || typeof d !== 'object' || typeof d.players !== 'object') throw 0;
      Object.assign(base.set, d.set || {}); if (typeof base.set.shake === 'boolean') base.set.shake = +base.set.shake; if (!LIMITS.includes(base.set.exam.lim)) base.set.exam.lim = 15;
      for (const k in d.players) { const p = this.fix(d.players[k]); if (p) base.players[p.uid] = p; }
      base.current = base.players[d.current] ? d.current : null;
    } catch (e) { try { localStorage.setItem(SAVE_KEY + '.broken', raw); } catch (_) {} }
    this.db = base; this.linkHub();
  },
  fix(p) {
    if (!p || typeof p !== 'object' || !p.uid) return null;
    const n = this.num, b = p.best || {}, s = p.stats || {}, l = p.learn || {};
    const bats = Array.isArray(p.bats) ? p.bats.filter(x => BATS.some(y => y.id === x)) : [];
    if (!bats.includes('wood')) bats.unshift('wood');
    return { uid: String(p.uid), name: String(p.name || '선수').slice(0, 12), cls: String(p.cls || '').slice(0, 16), hub: p.hub || null,
      coins: Math.floor(n(p.coins)), xp: Math.floor(n(p.xp)), bats: [...new Set(bats)], eq: bats.includes(p.eq) ? p.eq : 'wood',
      best: { dist: n(b.dist, 9999), combo: n(b.combo), score: n(b.score), streak: n(b.streak), runs: n(b.runs, 999), free: n(b.free, 999), qs: n(b.qs, 9999) },
      stats: { runs: n(s.runs), hits: n(s.hits), hr: n(s.hr), perfect: n(s.perfect), pitches: n(s.pitches), games: n(s.games), wins: n(s.wins), runs: n(s.runs2 || 0), gs: n(s.gs), runs2: n(s.runs2) }, inn: 2, avg: n(p.avg, 99) * (p.inn === 2 || !p.avg ? 1 : 2 / 3), log: Array.isArray(p.log) ? p.log.slice(-30) : [], live: fixLive(p.live),
      ach: p.ach && typeof p.ach === 'object' ? p.ach : {}, learn: { rec: l.rec && typeof l.rec === 'object' ? l.rec : {}, wrong: l.wrong && typeof l.wrong === 'object' ? l.wrong : {}, fav: Array.isArray(l.fav) ? [...new Set(l.fav.map(String))].slice(0, 500) : [], time: { n: n(l.time?.n), ms: n(l.time?.ms, 1e12), fast: n(l.time?.fast), to: n(l.time?.to) } }, recs: fixRecs(p), lg: fixLg(p.lg, p.inn === 2),
      created: p.created || Date.now() };
  },
  uid() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s; do { s = Array.from({ length: 6 }, () => pick([...a])).join(''); } while (this.db.players[s]); return s; },
  create(name, cls, hub = null) { const u = this.uid(); this.db.players[u] = this.fix({ uid: u, name, cls, hub }); this.db.current = u; this.save(); return this.db.players[u]; },
  linkHub() {   // 첨단 아케이드에 로그인되어 있으면 그 사람의 기록을 자동으로 씀
    try {
      const h = JSON.parse(localStorage.getItem('cheomdan_v1') || 'null'), k = h && h.current, hp = k && h.players && h.players[k];
      if (!hp || !hp.name) return;
      const f = Object.values(this.db.players).find(p => p.hub === k);
      if (f) this.db.current = f.uid; else this.create(String(hp.name).slice(0, 12), String(hp.cls || '').slice(0, 16), k);
    } catch (e) {}
  },
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.db)); this.ok = true; } catch (e) { this.ok = false; } },
  get me() { return this.db.players[this.db.current] || null; },
  get set() { return this.db.set; }
};
/* 모드·제한 시간별 기록. 예전(시간제한 없던) 최고 득점은 'learn:0'으로 옮겨 새 15초 기록과 섞이지 않게 함 */
const LIMITS = [10, 15, 20, 30, 0], limName = l => l ? `${l}초` : '제한 없음';
function fixRecs(p) { const o = {}, r = p.recs && typeof p.recs === 'object' ? p.recs : null; if (r) for (const k in r) { if (/^(learn|exam|league):(0|10|15|20|30)$/.test(k) && r[k]) o[k] = { runs: Store.num(r[k].runs, 999), acc: Store.num(r[k].acc, 100), n: Store.num(r[k].n) }; } else if (p.best && p.best.runs > 0) o['learn:0'] = { runs: Store.num(p.best.runs, 999), acc: 0, n: 1 }; return o; }
/* 학년 대항전: 학년과 이 기기에서 실제로 한 경기 기록 */
function fixLg(l, two = true) {
  if (!l || ![1, 2, 3].includes(l.g)) return null; const n = Store.num, S = v => String(v || '').slice(0, 80);
  return { g: l.g, sea: S(l.sea), url: String(l.url || '').slice(0, 300), tok: S(l.tok), nick: S(l.nick).slice(0, 10), avg: n(l.avg, 99) * (two ? 1 : 2 / 3), pend: Array.isArray(l.pend) ? l.pend.filter(x => x && x.mid && Array.isArray(x.log)).slice(-5) : [], seen: S(l.seen), items: Array.isArray(l.items) ? [...new Set(l.items.map(S))].slice(0, 60) : [], games: Array.isArray(l.games) ? l.games.filter(x => x && typeof x === 'object').slice(-60) : [],
    tot: Object.fromEntries(['g', 'w', 'd', 'n', 'ok', 'hr', 'cb', 'wk', 'gs', 'st'].map(k => [k, n(l.tot && l.tot[k])])) };
}
/* 진행 중인 경기 검증: 형식이 어긋나면 버리고 새 경기로 시작 */
function fixLive(r) {
  try {
    if (!r || r.v !== 2 || r.paid || !['learn', 'free', 'exam'].includes(r.mode) || !Array.isArray(r.bases) || r.bases.length !== 4 || !Array.isArray(r.qs)) return null;
    for (const k of ['inning', 'outs', 'strikes', 'runs', 'bat', 'base', 'left', 'coins', 'streak', 'ab']) if (!Number.isInteger(r[k]) || r[k] < 0) return null;
    if (r.lg && !(r.mode === 'learn' && [1, 2, 3].includes(r.lg.g) && [1, 2, 3].includes(r.lg.og) && r.lg.g !== r.lg.og && Array.isArray(r.lg.log) && Array.isArray(r.oppBy) && r.oppBy.length === INNINGS)) return null; if (r.outs > 2 || r.strikes > 2 || r.base > 4 || r.left > 4 || r.bat > 5) return null;
    const on = r.bases.slice(1).filter(x => x >= 0); if (new Set(on).size !== on.length || on.some(x => x > 5)) return null; return r;
  } catch (e) { return null; }
}
const levelOf = xp => Math.floor(Math.sqrt(xp / 120)) + 1;
const xpFor = lv => (lv - 1) ** 2 * 120;

/* ───────── 3. 소리 (전부 코드로 합성, 외부 음원 없음) ───────── */
const Snd = {
  ctx: null,
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const c = this.ctx = new C(), comp = c.createDynamicsCompressor(); comp.connect(c.destination);
    this.sfx = c.createGain(); this.bgm = c.createGain(); this.sfx.connect(comp); this.bgm.connect(comp);
    const n = c.sampleRate * 2, b = this.noise = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    this.vol(); this.ambience(); this.next = c.currentTime + .1; this.step = 0;
    setInterval(() => this.music(), 60);
  },
  vol() { if (!this.ctx) return; const on = Store.set.snd === false ? 0 : 1; this.sfx.gain.value = Store.set.sfx * on; this.bgm.gain.value = Store.set.bgm * .5 * on; },
  env(g, t, a, peak, d) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); },
  tone(f, d, type = 'sine', vol = .3, f2 = f, at = 0, out) {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + d);
    this.env(g, t, .004, vol, d); o.connect(g); g.connect(out || this.sfx); o.start(t); o.stop(t + d + .05);
  },
  hiss(d, f, q = 1, vol = .3, f2 = f, a = .004, at = 0, type = 'bandpass') {
    const c = this.ctx; if (!c) return; const t = c.currentTime + at, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(f2, t + a + d);
    this.env(g, t, a, vol, d); s.connect(b); b.connect(g); g.connect(this.sfx); s.start(t, rnd(1)); s.stop(t + a + d + .05);
  },
  ambience() { const c = this.ctx, s = c.createBufferSource(), b = c.createBiquadFilter(), g = this.crowd = c.createGain(); s.buffer = this.noise; s.loop = true; b.type = 'bandpass'; b.frequency.value = 620; b.Q.value = .6; g.gain.value = .018; s.connect(b); b.connect(g); g.connect(this.sfx); s.start(); },
  swing() { this.hiss(.16, 700, 1.2, .35, 2400, .03); },
  crack(p) { this.hiss(.05, 2600, .7, .9); this.tone(1150, .07, 'triangle', .7, 420); this.tone(210, .16 + p * .1, 'sine', .75, 70); if (p > .6) { this.tone(90, .5, 'sine', .9, 32); this.hiss(.5, 900, .5, .35, 180); } if (p >= 1) [1568, 2093, 2637, 3136].forEach((f, i) => this.tone(f, .5, 'sine', .12, f, i * .035)); },
  /* 차징음: 수치에 따라 높낮이와 세기가 변함 */
  chargeOn() { const c = this.ctx; if (!c || this.co) return; const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 400; g.gain.value = .0001; o.connect(f); o2.connect(f); f.connect(g); g.connect(this.sfx); o.start(); o2.start(); this.co = { o, o2, f, g }; this.tone(180, .12, 'triangle', .25, 420); },
  charge(p) { const k = this.co, c = this.ctx; if (!k) return; const t = c.currentTime + .03, f = 90 + p * p * 520; k.o.frequency.linearRampToValueAtTime(f, t); k.o2.frequency.linearRampToValueAtTime(f * 1.505, t); k.f.frequency.linearRampToValueAtTime(300 + p * 2600, t); k.g.gain.linearRampToValueAtTime(.012 + p * .075, t); },
  chargeOff() { const k = this.co; if (!k) return; this.co = null; k.g.gain.cancelScheduledValues(0); k.g.gain.setTargetAtTime(.0001, this.ctx.currentTime, .02); k.o.stop(this.ctx.currentTime + .15); k.o2.stop(this.ctx.currentTime + .15); },
  zone() { this.tone(1568, .16, 'sine', .16, 1568); this.tone(2349, .22, 'sine', .12, 2349, .05); },
  bat(id, p) { const T = (f, d, ty, v, f2, at) => this.tone(f, d, ty, v * (.5 + p * .5), f2, at); ({ berry: () => { this.hiss(.09, 700, 2, .4, 260); T(520, .1, 'sine', .3, 190); }, cotton: () => { this.hiss(.24, 380, .6, .5, 220, .02); T(300, .2, 'sine', .25, 480); }, rainbow: () => [784, 988, 1175, 1568, 1976].forEach((f, i) => T(f, .2, 'triangle', .16, f, i * .04)), ice: () => [2093, 2794, 3520, 4186].forEach((f, i) => T(f, .3, 'sine', .13, f * .98, i * .025)), fire: () => { this.hiss(.7, 260, .6, .7, 1400, .03); T(110, .5, 'sawtooth', .2, 45); }, gold: () => [1047, 1319, 2093].forEach(f => T(f, .9, 'sine', .16, f)), space: () => { T(1800, .4, 'sawtooth', .16, 120); T(60, .7, 'sine', .6, 30); }, galaxy: () => { for (let i = 0; i < 9; i++) T(1200 + i * 260, .35, 'sine', .08, 1500 + i * 260, i * .045); }, secret: () => { [220, 277, 330, 415].forEach(f => T(f, .8, 'sawtooth', .09, f * 2)); this.hiss(.5, 3000, 3, .25, 600); } })[id]?.(); },
  /* 퀴즈 타이머 */
  heart(k = 1) { this.tone(68, .13, 'sine', .75 * k, 44); this.tone(58, .16, 'sine', .55 * k, 38, .17); this.hiss(.05, 120, 1, .25 * k, 80); },
  tick(s) { this.tone([0, 1480, 1175, 988][s] || 988, .09, 'square', .09); this.tone(([0, 1480, 1175, 988][s] || 988) / 2, .12, 'triangle', .2); },
  timeout() { this.tone(196, .5, 'sawtooth', .2, 92); this.tone(185, .5, 'square', .1, 87); this.hiss(.4, 300, .6, .35, 90); },
  fast(l) { [784, 988, 1175, 1568, 1976, 2349].slice(0, 2 + l).forEach((f, i) => this.tone(f, .2, 'square', .06, f, i * .05)); if (l === 3) this.hiss(.35, 5000, 1.5, .3, 900); },
  duck(on) { if (this.ctx) this.bgm.gain.setTargetAtTime((Store.set.snd === false ? 0 : 1) * Store.set.bgm * (on ? .1 : .5), this.ctx.currentTime, .15); },
  base() { this.hiss(.1, 900, 1, .4, 300); this.tone(659, .1, 'triangle', .25, 659); this.tone(988, .18, 'triangle', .25, 988, .08); },
  score() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => this.tone(f, .22, 'square', .07, f, i * .085)); this.tone(131, .7, 'sine', .4, 131); },
  slam() { [392, 523, 659, 784, 1047, 1319, 1568].forEach((f, i) => { this.tone(f, .5, 'square', .07, f, i * .12); this.tone(f / 2, .5, 'triangle', .16, f / 2, i * .12); }); [1047, 1319, 1568].forEach(f => this.tone(f, 1.6, 'triangle', .12, f, .9)); },
  end() { [784, 659, 523, 659, 784, 1047].forEach((f, i) => this.tone(f, .3, 'triangle', .2, f, i * .16)); },
  miss() { this.tone(330, .16, 'triangle', .25, 230); this.tone(220, .3, 'triangle', .25, 120, .14); },
  pop() { this.hiss(.07, 420, 1, .5, 200); },
  cheer(k = 1) { this.hiss(1.4 + k, 900, .5, .28 * k, 1300, .25); this.hiss(1 + k, 1900, .9, .12 * k, 2300, .3); for (let i = 0; i < 6 * k; i++) this.tone(rnd(700, 1200), .3, 'sine', .03, rnd(1200, 1900), rnd(.1, 1)); },
  firework() { const at = rnd(.12); this.hiss(.5, 500, .5, .5, 120, .002, at); this.hiss(.7, 4200, 2, .1, 6000, .1, at + .1); },
  click() { this.tone(660, .06, 'triangle', .2, 900); },
  count() { this.tone(1245, .03, 'square', .035); }, grade() { [659, 988, 1319].forEach((f, i) => this.tone(f, .5, 'triangle', .2, f, i * .06)); this.hiss(.5, 6000, 1.4, .16, 2400, .02); }, whiff() { this.hiss(.3, 900, .9, .5, 260, .03); },
  coin() { this.tone(988, .07, 'square', .07); this.tone(1319, .22, 'square', .07, 1319, .07); },
  good() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .25, 'triangle', .2, f, i * .07)); },
  bad() { this.tone(262, .22, 'sine', .22, 240); this.tone(208, .35, 'sine', .22, 190, .16); },
  rare() { [523, 659, 784, 1047, 1319, 1568, 2093].forEach((f, i) => { this.tone(f, .6, 'triangle', .16, f, i * .08); this.tone(f * 2, .4, 'sine', .06, f * 2, i * .08 + .03); }); },
  music() {  // 직접 만든 4마디 반복 멜로디
    const c = this.ctx; if (!c || c.state !== 'running' || Store.set.bgm <= 0) { if (c) this.next = c.currentTime + .1; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + .05;
    const mel = [76, 0, 79, 0, 83, 81, 79, 0, 76, 0, 74, 76, 0, 71, 0, 0, 72, 0, 76, 0, 79, 78, 76, 0, 74, 0, 76, 78, 79, 0, 0, 0], ch = [[52, 59, 64], [48, 55, 64], [45, 52, 60], [50, 57, 66]];
    const f = m => 440 * 2 ** ((m - 69) / 12), q = 60 / 124 / 2;
    while (this.next < c.currentTime + .2) {
      const at = this.next - c.currentTime, s = this.step % 32, k = ch[Math.floor(this.step / 8) % 4];
      if (mel[s]) this.tone(f(mel[s]), .2, 'triangle', .22, f(mel[s]), at, this.bgm);
      this.tone(f(k[s % 3] + 12), .12, 'square', .035, f(k[s % 3] + 12), at, this.bgm);
      if (s % 4 === 0) this.tone(f(k[0] - 12), .24, 'sine', .4, f(k[0] - 12), at, this.bgm);
      if (s % 4 === 2) this.tone(6000, .03, 'square', .02, 3000, at, this.bgm);
      this.next += q; this.step++;
    }
  }
};
