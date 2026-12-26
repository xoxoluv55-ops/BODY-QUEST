/* ───────── 8. 타구 물리 ─────────
   중력 + 속도제곱 공기저항 + 백스핀 양력을 1/240초로 적분. 목표 비거리가 나오도록 초기 속도를 이분 탐색 */
const DRAG = .0021, LIFT = .00062, CONTACT = V3(0, 1, 0), DT = 1 / 240;
function flight(speed, launch, th, keep) {
  const p = V3(0, 1, 0), c = Math.cos(launch), v = V3(Math.sin(th) * c * speed, Math.sin(launch) * speed, -Math.cos(th) * c * speed), path = keep ? [p.clone()] : null; let t = 0, n = 0;
  while (p.y > .05 || v.y > 0) { const s = v.length(), h = Math.hypot(v.x, v.z), L = LIFT * s * s, nx = -v.x / h * v.y / s, nz = -v.z / h * v.y / s, ny = h / s; v.x += (-DRAG * s * v.x + L * nx) * DT; v.y += (-9.8 - DRAG * s * v.y + L * ny) * DT; v.z += (-DRAG * s * v.z + L * nz) * DT; p.addScaledVector(v, DT); t += DT; if (keep && ++n % 4 === 0) path.push(p.clone()); if (t > 40) break; }
  return { d: Math.hypot(p.x, p.z), t, path, v };
}
function solveFlight(dist, launch, th) { let a = 4, b = 420; for (let i = 0; i < 30; i++) { const m = (a + b) / 2; flight(m, launch, th).d < dist ? a = m : b = m; } return flight((a + b) / 2, launch, th, true); }
const standY = r => 3.2 + Math.floor((r - RF) / 2) * 1.05 + .5;
/* 비행 경로를 야구장과 충돌시켜 홈런 여부와 착지점을 결정 */
function buildHit(dist, launch, th) {
  const f = solveFlight(dist, launch, th), P = f.path; let hr = false, end = P.length - 1, wall = false;
  for (let i = 1; i < P.length; i++) { const r = radial(P[i]); if (!hr && r >= RF) { if (P[i].y > 3.3) hr = true; else { wall = true; end = i; break; } } if (hr && r < 90 && P[i].y <= standY(r)) { end = i; break; } }
  const path = P.slice(0, end + 1); let land = end;
  if (!hr) { // 바운드와 구르기
    const p = path[end].clone(), q = path[Math.max(0, end - 1)], v = p.clone().sub(q).multiplyScalar(60); if (wall) { const n = V3(p.x, 0, p.z - CZ).normalize(); v.addScaledVector(n, -1.6 * Math.max(0, v.dot(n))); p.addScaledVector(n, -.3); } else { v.y = Math.abs(v.y) * .42; v.x *= .55; v.z *= .55; }
    for (let i = 0; i < 80; i++) { v.y -= 9.8 / 60; p.addScaledVector(v, 1 / 60); if (p.y < .06) { p.y = .06; v.y = v.y < -1 ? -v.y * .4 : 0; v.x *= .8; v.z *= .8; } if (radial(p) > RF - .4) { const n = V3(p.x, 0, p.z - CZ).normalize(); const o = v.dot(n); if (o > 0) v.addScaledVector(n, -1.5 * o); } path.push(p.clone()); }
  }
  return { path, land, hr, wall, dist: hr || wall ? dist : Math.hypot(P[end].x, P[end].z), t: f.t };
}

/* ───────── 9. 경기 규칙 (화면과 분리된 순수 상태) ─────────
   R 하나만 저장하면 경기를 그대로 복원할 수 있고, 점수는 rules의 advance()에서만 오른다 */
const PITCH = { fast: { n: '직구', k: .94, b: [0, .12], col: 0xffffff }, change: { n: '체인지업', k: 1.22, b: [-.15, .5], col: 0x9dffc4 }, curve: { n: '커브', k: 1.1, b: [.35, 1.35], col: 0x9be0ff }, slider: { n: '슬라이더', k: 1.0, b: [-1.25, .35], col: 0xffc07a } };
const TIERS = ['MISS', 'GOOD', 'GREAT', 'EXCELLENT', 'PERFECT'], HITN = ['', '1루타', '2루타', '3루타', '홈런'], BASEN = ['', '1루', '2루', '3루', '홈'];
const INNINGS = 2, BATTERS = 5, SWING_LAG = .07;
const zonesOf = (b, gold) => { const p = 92 - (b.perf || 0) - (gold ? 5 : 0); return [30 - (b.good || 0), 60, Math.min(80, p - 6), p]; };
const tierOf = (p, z) => p < z[0] ? 0 : p < z[1] ? 1 : p < z[2] ? 2 : p < z[3] ? 3 : 4;
const wave = x => 100 * ((1 - Math.cos(x * Math.PI * 2)) / 2) ** 1.5;     // x: 주기 단위 경과. 0→100→0 왕복
/* 상대 팀 점수를 이닝별로 나눔. 합계(opp)와 승패 규칙은 그대로 */
const splitOpp = n => { const a = Array(INNINGS).fill(0); for (let i = 0; i < n; i++) a[Math.floor(Math.random() * INNINGS)]++; return a; };
const oppBy = r => { const a = r.oppBy; return Array.isArray(a) && a.length === INNINGS && a.every(x => Number.isInteger(x) && x >= 0) && a.reduce((x, y) => x + y, 0) === r.opp ? a : (r.oppBy = Array.from({ length: INNINGS }, (_, i) => Math.floor(r.opp / INNINGS) + (i < r.opp % INNINGS ? 1 : 0))); };
const oppNow = r => r.mode !== 'learn' ? 0 : r.finished ? r.opp : oppBy(r).slice(0, r.inning).reduce((a, b) => a + b, 0);
/* 학습 경기: 마지막 이닝 초에 상대가 1~3점 앞서게 해 역전 기회를 만듦. 학년 대항전은 서버가 정한 점수를 그대로 써서 제외 */
const chase = r => { if (r.mode !== 'learn' || r.lg || r.finished || r.inning !== INNINGS) return; const a = oppBy(r), first = a.slice(0, INNINGS - 1).reduce((x, y) => x + y, 0), gap = r.runs < 2 ? 1 : 1 + Math.floor(Math.random() * (r.runs < 5 ? 2 : 3)); a[INNINGS - 1] = Math.max(0, r.runs + gap - first); r.opp = first + a[INNINGS - 1]; };
/* 9칸 코스: 한가운데는 타이밍 여유가 크고 구석은 좁음. 높낮이는 타구 각도, 좌우는 타구 방향에 반영 */
const CELLS = [[0, 0, 3], [0, -1, 1.4], [0, 1, 1.4], [-1, 0, 1.4], [1, 0, 1.4], [-1, -1, .7], [1, -1, .7], [-1, 1, .7], [1, 1, .7]], cellEase = c => [1.15, 1.05, .95][Math.abs(c[0]) + Math.abs(c[1])];
const pickCell = () => { let s = rnd(CELLS.reduce((a, c) => a + c[2], 0)); for (const c of CELLS) if ((s -= c[2]) < 0) return [c[0], c[1]]; return [0, 0]; };
const Rules = {
  create(mode, cfg, opp) { return { v: 2, mode, cfg: cfg || null, inning: 1, outs: 0, strikes: 0, runs: 0, opp: opp || 0, oppBy: splitOpp(opp || 0), bases: [-1, -1, -1, -1], bat: 0, base: 0, left: 0, tier: 0, hitRuns: 0, stage: 'ready', qid: null, streak: 0, maxStreak: 0, hitStreak: 0, hrStreak: 0, maxHr: 0, ip: 0, ab: 0, pitches: 0, swings: 0, contacts: 0, powSum: 0, perfect: 0, hrHit: 0, hrRun: 0, gs: 0, coins: 0, qs: [], gold: 0, box: false, boxAt: 0, dist: 0, finished: false, paid: false, rec: false, limit: mode === 'free' ? 0 : mode === 'exam' ? cfg.lim : 15, qUsed: 0, bonus: 0, bonusXp: 0 }; },
  diff: r => clamp(((r.inning - 1) * 7 + Math.min(r.ip, 14)) / 21, 0, 1),
  hit(r, tier) { r.tier = tier; r.left = tier; r.base = 0; r.hitRuns = 0; r.stage = 'moved'; r.contacts++; r.hitStreak++; if (tier === 4) { r.perfect++; r.hrHit++; r.hrStreak++; r.maxHr = Math.max(r.maxHr, r.hrStreak); } else r.hrStreak = 0; r.coins += [0, 2, 4, 6, 10][tier]; if (r.gold) r.gold--; },
  /* 정답 1개 = 모든 주자와 타자가 한 베이스씩 */
  advance(r) {
    if (r.left <= 0 || r.base > 3) return []; const mv = []; let s = 0;
    for (let b = 3; b >= 1; b--) { const c = r.bases[b]; if (c < 0) continue; r.bases[b] = -1; if (b === 3) s++; else r.bases[b + 1] = c; mv.push({ c, from: b, to: b + 1 }); }
    mv.push({ c: r.bat, from: r.base, to: ++r.base, bat: true }); if (r.base === 4) { s++; if (r.tier === 4) r.hrRun++; }
    r.left--; r.runs += s; r.hitRuns += s; r.coins += s * 20; if (r.hitRuns === 4 && r.tier === 4 && r.base === 4) r.gs++; mv.scored = s; r.stage = 'moved'; r.qid = null; return mv;
  },
  /* 타석 종료: 주자 확정, 아웃, 이닝, 다음 타자 */
  settle(r, out) {
    const ev = { out, inning: false }, ht = r.tier, hb = r.base; if (out) { r.outs++; r.hitStreak = 0; r.hrStreak = 0; } else if (r.base >= 1 && r.base <= 3) r.bases[r.base] = r.bat;
    r.base = 0; r.left = 0; r.strikes = 0; r.stage = 'ready'; r.qid = null; r.tier = 0;
    r.ab++; if (r.outs >= 3 || (r.mode !== 'exam' && r.ab >= BATTERS)) { r.ab = 0; r.outs = 0; r.bases = [-1, -1, -1, -1]; r.ip = 0; ev.inning = true; if (r.mode !== 'exam' && r.inning >= INNINGS) r.finished = true; else { r.inning++; if (r.lg) { if (oppNow(r) > r.runs) r.trail = true; r.led = r.runs > oppNow(r); } } }
    if (!ev.inning && this.walk(r)) { r.finished = true; r.walk = ht === 4 && hb === 4 ? 2 : 1; }
    if (r.mode === 'exam' && r.qs.length >= r.cfg.n) r.finished = true;
    do r.bat = (r.bat + 1) % 6; while (r.bases.includes(r.bat)); return ev;
  },
  /* 끝내기: 마지막 이닝 말에 처음 앞서면 경기 끝 (홈런은 홈까지 도전) */
  walk: r => !!r.lg && r.inning === INNINGS && !r.led && r.runs > r.opp && !r.finished,
  strike(r) { r.strikes++; r.hitStreak = 0; r.hrStreak = 0; return r.strikes >= 3; }
};

/* 빠른 정답 보너스: 코인·경험치에만 적용, 중복 없음 */
const QCOIN = 10, QXP = 12, SPEED = [[3, 'LIGHTNING!', .5, 3], [5, 'AMAZING!', .3, 2], [10, 'GREAT!', .1, 1]];
const speedOf = (ms, lim) => (lim && SPEED.find(s => ms <= s[0] * 1000)) || [0, 'CORRECT!', 0, 0];
const recKey = r => `${r.lg ? 'league' : r.mode}:${r.limit}`, oppN = r => r.lg ? `${r.lg.og}학년 AI` : '래빗츠', bestRuns = (m, k) => (m.recs[k] || {}).runs || 0;
/* ───────── 9-0. 문제 타이머 ─────────
   실제 경과 시간(Date.now 차이)으로 계산하므로 프레임 속도나 탭 전환에 영향을 받지 않음. 타이머는 항상 하나만 존재 */
const QT = {
  now: () => Date.now(), id: 0, wait: 0, lim: 0, used: 0, t0: null, sec: 0, half: 0, live: false,
  arm(lim, used, onEnd) { this.clear(); this.lim = lim; this.used = used || 0; this.t0 = null; this.sec = this.half = 0; this.live = true; this.onEnd = onEnd; this.wait = setTimeout(() => this.go(), REDUCED ? 30 : 280); UI.timer(this.left(), lim); },   // 문제판 등장 애니메이션이 끝난 뒤 시작
  go() { if (!this.live || this.t0 !== null) return; this.t0 = this.now(); this.id = setInterval(() => this.tick(), 50); this.tick(); },
  ms() { return this.used + (this.t0 === null ? 0 : Math.max(0, this.now() - this.t0)); },
  left() { return this.lim ? Math.max(0, this.lim - this.ms() / 1000) : Infinity; },
  get ten() { return this.live && this.lim && this.t0 !== null ? clamp((6 - this.left()) / 5, 0, 1) : 0; },
  tick() {
    if (!this.live || this.t0 === null) return; const k = Math.floor(this.ms() / 1000); if (k !== this.kept) { this.kept = k; this.keep(); } if (!this.lim) { UI.timer(Infinity, 0, this.ms()); return; }
    const L = this.left(), s = Math.ceil(L), h = Math.ceil(L * 2); UI.timer(L, this.lim); if (L <= 0) { const f = this.onEnd; if (f) f(); return; }
    if (document.hidden) return; if (s !== this.sec) { this.sec = s; if (s <= 5) { Snd.heart(1 + (5 - s) * .1); Snd.duck(true); } if (s <= 3) Snd.tick(s); G.board(BASEN[Math.min(4, G.R.base + 1)] + ' 도전', String(s), `남은 진루 ${G.R.left}`, s > 10 ? '#7dffc6' : s > 5 ? '#ffe05c' : '#ff5d6e'); } if (h !== this.half) { this.half = h; if (s <= 3 && h % 2) Snd.heart(.9); }
  },
  /* 새로고침해도 남은 시간이 되살아나지 않게 사용한 시간을 저장 */
  keep() { const m = Store.me; if (!this.live || !G.R || G.R.stage !== 'quiz') return; G.R.qUsed = this.ms(); if (m && m.live) { m.live.qUsed = G.R.qUsed; Store.save(); } },
  stop() { const v = this.ms(); UI.timer(this.lim ? Math.max(0, this.lim - v / 1000) : Infinity, this.lim); this.clear(); return v; },
  clear() { clearInterval(this.id); clearTimeout(this.wait); this.id = this.wait = 0; if (this.live) Snd.duck(false); this.live = false; this.onEnd = null; this.kept = -1; UI.tense(0); }
};

/* ───────── 9-1. 주자 연출 ───────── */
const BL = 27.4 * Math.SQRT1_2, BASEP = [V3(0, 0, 0), V3(BL, .14, -BL), V3(0, .14, -2 * BL), V3(-BL, .14, -BL), V3(0, .05, 0)];
const Crew = {
  acts: new Map(), T: 0,
  set(i, a) { if (a) this.acts.set(i, { t: 0, ...a }); else { this.acts.delete(i); if (TEAM[i] !== hero || !batHolder.visible) TEAM[i].root.visible = false; } },
  /* 논리 상태 그대로 배치 (타석 시작, 복원 때) */
  sync(r) { this.slot = 0; TEAM.forEach((c, i) => { c.root.visible = false; }); this.acts.clear(); r.bases.forEach((c, b) => { if (b && c >= 0) this.stand(c, b); }); },
  stand(i, b) { const c = TEAM[i]; c.root.visible = true; c.root.position.copy(BASEP[b]); const n = BASEP[b + 1]; c.root.rotation.set(0, Math.atan2(n.x - c.root.position.x, n.z - c.root.position.z), 0); c.face('n'); this.set(i, { k: 'base', b }); },
  run(i, from, to, delay = 0, boost = 1) { const c = TEAM[i], a = c.root.position.clone(), z = BASEP[to].clone(), d = Math.hypot(z.x - a.x, z.z - a.z); c.root.visible = true; c.face('n'); this.set(i, { k: 'run', from, to, a, z, d, dur: d / (17 * boost) + .35, delay, boost, slide: to >= 3, f: 0 }); },
  busy() { for (const a of this.acts.values()) if (a.k === 'run') return true; return false; },
  update(dt) {
    this.T += dt; for (const [i, a] of this.acts) {
      const c = TEAM[i], P = c.root.position; a.t += dt;
      if (a.k === 'run') {
        if (a.t < a.delay) { c.pose(leadPose(this.T)); continue; }
        const u = clamp((a.t - a.delay) / a.dur, 0, 1), e = u < .16 ? u * u / .32 : u - .08, s = a.slide ? e / .92 : u > .9 ? lerp(e / .92, 1, (u - .9) * 10) : e / .92, k = clamp(s, 0, 1), dx = a.z.x - a.a.x, dz = a.z.z - a.a.z, L = a.d || 1, ox = -dz / L, oz = dx / L, bow = 1.5, px = P.x, pz = P.z;   // 바깥쪽으로 살짝 부푼 주루선
        P.set(a.a.x + dx * k + ox * Math.sin(k * Math.PI) * bow, lerp(a.a.y, a.z.y, smooth((k - .93) * 14)), a.a.z + dz * k + oz * Math.sin(k * Math.PI) * bow);
        const vx = P.x - px, vz = P.z - pz, sp = Math.hypot(vx, vz); if (sp > 1e-4) { const y = Math.atan2(vx, vz); let q = y - c.root.rotation.y; q = Math.atan2(Math.sin(q), Math.cos(q)); c.root.rotation.y += q * Math.min(1, dt * 11); }
        a.f += sp * 2.1; const rem = L * (1 - k), sl = a.slide && rem < 3.6; if (sl) { const m = smooth((3.6 - rem) / .9); c.pose(mix(runPose(a.f), SLIDE, m)); if (!a.sfx) { a.sfx = 1; Snd.hiss(.5, 700, .8, .35, 260); } if (Math.random() < .7) FX.emit(P.x, .1, P.z, rnd(-1, 1), rnd(.5, 2), rnd(-1, 1), 0xe8b98a, 1, .5, 3); } else { c.pose(runPose(a.f)); if (Math.floor(a.f / Math.PI) !== a.st) { a.st = Math.floor(a.f / Math.PI); for (let n = 0; n < 2; n++) FX.emit(P.x, .1, P.z, rnd(-.6, .6), rnd(.4, 1.1), rnd(-.6, .6), 0xf0cfa6, .55, .4, 3); if (a.lead) Snd.hiss(.035, 260, 1, .12, 160); } if (a.boost > 1.2) FX.emit(P.x + rnd(-.2, .2), P.y + rnd(.2, 1.2), P.z + rnd(-.2, .2), 0, .3, 0, pick([0xffe05c, 0x82e9ff, 0xffffff]), .5, .5, 0); }
        c.tails.forEach(t => t.rotation.x = -.9 + Math.sin(a.f * 2) * .2);
        if (u >= 1) { FX.burst(P, 12, [0xffffff, 0xffe08a], 3, .4, .5); shock(V3(P.x, .3, P.z), 0xffe08a, 1.6, .4); if (a.lead) Snd.base(); if (a.to < 4) this.stand(i, a.to); else { const n = this.slot = (this.slot || 0) + 1; c.face('happy'); this.set(i, { k: 'home', a: P.clone(), z: V3(1.9 + (n % 4) * .95, 0, 1.1 + (n % 2) * .8) }); } }
      } else if (a.k === 'home') { const k = clamp((a.t - .35) / .8, 0, 1); if (a.t < .35) c.pose(mix(SLIDE, cheerPose(this.T), smooth(a.t * 3))); else if (k < 1) { P.lerpVectors(a.a, a.z, k); c.root.rotation.y = Math.atan2(a.z.x - a.a.x, a.z.z - a.a.z); c.pose(runPose(this.T * 14, .8)); } else { c.root.rotation.y = Math.atan2(cam.position.x - P.x, cam.position.z - P.z); c.pose(cheerPose(this.T + i)); } }
      else if (a.k === 'base') { const g = smooth(a.t * 3); c.pose(mix(cheerPose(this.T + i), leadPose(this.T + i), a.t < .9 && a.b ? 0 : clamp((a.t - .9) * 4, 0, 1))); }
      else if (a.k === 'wait') c.pose(leadPose(this.T)); else if (a.k === 'cheer') c.pose(cheerPose(this.T + i)); else if (a.k === 'sad') c.pose(outPose(this.T));
      else if (a.k === 'in') { const k = clamp(a.t / .95, 0, 1); P.lerpVectors(a.a, BOX, k); c.root.rotation.y = k < .85 ? Math.atan2(BOX.x - a.a.x, BOX.z - a.a.z) : lerp(Math.atan2(BOX.x - a.a.x, BOX.z - a.a.z), Math.PI / 2, (k - .85) / .15); c.pose(runPose(this.T * 13, .75)); if (k >= 1) this.acts.delete(i); }
    }
  }
};

/* ───────── 9-2. 차징 효과 ───────── */
const ZCOL = [0xff5a6e, 0xffd23f, 0x4aa9ff, 0xb06bff, 0xffc21a];
const Aura = {
  init() {
    const t = canvasTex(8, 128, (c, w, h) => { const g = c.createLinearGradient(0, h, 0, 0); g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, h); });
    this.c = [.62, .8].map(r => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.12, r, 2.3, 28, 1, true), new THREE.MeshBasicMaterial({ map: t, transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.position.set(BOX.x, 1.15, BOX.z); m.visible = false; scene.add(m); return m; });
    this.ring = new THREE.Mesh(new THREE.RingGeometry(.72, .95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending })); this.ring.position.set(BOX.x, .06, BOX.z); this.ring.visible = false; scene.add(this.ring);
    this.g = new THREE.BufferGeometry(); this.p = new Float32Array(20 * 6); this.g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); this.l = new THREE.LineSegments(this.g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); this.l.frustumCulled = false; this.l.visible = false; scene.add(this.l);
    this.glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.glow.visible = false; scene.add(this.glow); this.v = 0; this.st = 0;
  },
  update(dt, on, p, tier, bat, T) {
    this.v = lerp(this.v, on ? p / 100 : 0, 1 - Math.exp(-dt * (on ? 16 : 9))); const v = this.v, act = v > .02; const col = tier === 4 ? 0xffc21a : bat.id === 'wood' ? ZCOL[tier] : bat.trail, b = barrel();
    this.glow.visible = act; if (act) { this.glow.position.copy(b); this.glow.scale.setScalar(.35 + v * 1.25 + Math.sin(T * 30) * .06 * v); this.glow.material.color.set(col); this.glow.material.opacity = .2 + v * .42; }
    const a = clamp((v - .62) / .38, 0, 1); this.c.forEach((m, i) => { m.visible = a > .01; m.material.color.set(tier === 4 ? 0xffb300 : col); m.material.opacity = a * (.3 - i * .1); m.scale.set(1 + Math.sin(T * 17 + i) * .05, .5 + a * .6 + Math.sin(T * 23 + i * 2) * .06, 1 + Math.cos(T * 19) * .05); m.rotation.y = T * (i ? -2 : 2); });
    this.ring.visible = a > .01; if (this.ring.visible) { this.ring.material.color.set(col); this.ring.material.opacity = a * .7; this.ring.scale.setScalar(1 + (T * 1.8 % 1) * .8); }
    const sp = v > .6 && on; this.l.visible = sp; if (sp && (this.st -= dt) < 0) { this.st = .035; const n = Math.floor(6 + (v - .6) * 35); this.l.material.color.set(tier === 4 ? 0xfff0a0 : 0xbfe6ff); for (let i = 0; i < 20; i++) { if (i >= n) { this.p.fill(0, i * 6, i * 6 + 6); continue; } const f = i % 4 ? 1 : 0; if (!f) this.q = V3(b.x + rnd(-.16, .16), b.y + rnd(-.4, .25), b.z + rnd(-.16, .16)); const q = this.q, e = V3(q.x + rnd(-.2, .2), q.y + rnd(-.2, .2), q.z + rnd(-.2, .2)); this.p.set([q.x, q.y, q.z, e.x, e.y, e.z], i * 6); this.q = e; } this.g.attributes.position.needsUpdate = true; }
    if (!on) return; const N = Q.low ? .5 : 1;
    if (p > 30 && Math.random() < N * v) { const an = rnd(7), r = rnd(.5, .95); FX.emit(b.x + Math.cos(an) * r, b.y + rnd(-.5, .5), b.z + Math.sin(an) * r, -Math.cos(an) * r * 2.6, rnd(-.3, .3), -Math.sin(an) * r * 2.6, pick([col, 0xffffff]), .13, .38, 0); }
    if (p > 60 && Math.random() < N * .7) { const an = T * 12; FX.emit(BOX.x + Math.cos(an) * .85, .15 + rnd(.3), BOX.z + Math.sin(an) * .85, -Math.sin(an) * 3, 2.6, Math.cos(an) * 3, 0xdff3ff, .1, .5, 0); }
    if (p > 80 && Math.random() < N) FX.emit(BOX.x + rnd(-.6, .6), .1, BOX.z + rnd(-.6, .6), 0, rnd(2, 4.5), 0, col, .15, .6, -1);
    if (tier === 4) for (let i = 0; i < (Q.low ? 1 : 3); i++) { const an = T * 9 + i * 2.1; FX.emit(BOX.x + Math.cos(an) * 1.05, .5 + (T * 2 + i * .7) % 1.7, BOX.z + Math.sin(an) * 1.05, -Math.sin(an) * 1.5, .5, Math.cos(an) * 1.5, pick([0xffd84d, 0xfff3b0]), .24, .4, 0); }
    if (bat.id === 'ice' && Math.random() < .5 * v) FX.emit(b.x + rnd(-.1, .1), b.y + rnd(-.3, .3), b.z + rnd(-.1, .1), rnd(-.3, .3), rnd(-.9, -.2), rnd(-.3, .3), 0xd6f7ff, .12, .7, 1);
    if (bat.id === 'galaxy' && Math.random() < .8 * v) { const an = rnd(7); FX.emit(b.x + Math.cos(an) * .3, b.y + rnd(-.4, .3), b.z + Math.sin(an) * .3, Math.sin(an) * .8, .3, -Math.cos(an) * .8, pick([0xff9ae0, 0x9fd8ff, 0xffffff]), .12, .8, 0); }
    if (bat.id === 'secret' && Math.random() < v) { const an = T * -14; FX.emit(b.x + Math.cos(an) * .35, b.y, b.z + Math.sin(an) * .35, 0, rnd(-1, 1), 0, pick([0x7dffd4, 0xff7fae, 0x82a0ff]), .14, .5, 0); }
  }
};

/* ───────── 9-3. 경기 진행 ─────────
   phase: ready 준비 → pitch 차징·투구 → swing 스윙 → fly 비행 → judge 판정 → quiz 문제 → run 주루 → score 득점 → next 다음 타석 → inning 이닝 종료 → over 경기 종료 */
const RELP = V3();
const G = {
  mode: 'menu', phase: '', hitT: 0, hitDur: 0, enterT: 9, cell: [0, 0], sk: false, whiff: false, bad: false, joy: false, isHr: false, slK: '', slT: 0, hot: false, p0: 0, t: 0, ts: 1, slow: 0, stop: 0, clock: 0, shake: 0, camMode: 'menu', paused: false, charging: false, power: 0, tier: 0, pt: 0, R: null, swingT: -1,
  get state() { return this.phase === 'pitch' && this.charging ? 'charge' : this.phase; },
  get bat() { return BAT[(Store.me || {}).eq || 'wood']; },
  enter(p) { this.phase = p; this.t = 0; $('hud').dataset.p = p; },
  snap() { const m = Store.me; if (!this.R || !m) return; m.live = JSON.parse(JSON.stringify(this.R)); Store.save(); },
  start(mode = Store.set.mode, cfg) {
    const m = Store.me, opp = mode === 'learn' ? clamp(Math.round((m.avg || 1) * .8 + rnd(0, 1.2)), 1, 12) : 0; this.R = Rules.create(mode, cfg, opp); this.tuto = m.stats.games === 0; this.begin(); UI.banner(mode === 'free' ? '자유 연습' : mode === 'exam' ? '시험 경기' : `1회초 · 래빗츠 ${oppBy(this.R)[0]}점`, mode === 'free' ? '퀴즈 없이 타격과 주루를 연습해요' : mode === 'exam' ? `${cfg.n}문제를 풀면 경기가 끝나요` : `상대가 먼저 공격해요. 우리 공격은 한 이닝에 타자 ${BATTERS}명!`);
  },
  resume() { const m = Store.me; this.R = fixLive(m.live); if (this.R && !LIMITS.includes(this.R.limit)) Object.assign(this.R, { limit: this.R.mode === 'learn' ? 15 : 0, qUsed: 0, bonus: 0, bonusXp: 0 }); if (!this.R) { m.live = null; Store.save(); UI.menu(); return; } this.tuto = false; this.begin(true); },
  begin(res) {
    this.ev = null;
    Stage.team(this.R.lg ? this.R.lg.g : 0, this.R.lg ? this.R.lg.og : 0); LG.skin(this.R.lg);
    QT.clear(); this.mode = 'play'; this.paused = false; this.over_ = null; equipModel(this.bat.id); UI.show('hud'); FX.queue = []; Snd.cheer(.6); const r = this.R; Crew.sync(r); this.board();
    if (res && r.finished) { this.over(); return; }
    if (res && r.stage !== 'ready') { this.placeBatter(); this.hit = null; this.snap(); this.afterRun(); } else if (!res && r.lg) this.versus(); else if (!res && r.mode === 'learn') this.oppTurn(); else this.plate(true);
  },
  /* 학년 대항전 VS 입장. 누르면 건너뜀 */
  versus() { this.camMode = 'opp'; hero.root.visible = batHolder.visible = false; ball.visible = ring.visible = held.visible = false; this.vsN = -1; this.enter('vs'); this.snap(); UI.hud(); LG.vs(this.R.lg); },
  vsEnd() { if (this.phase !== 'vs') return; LG.vsOff(); const r = this.R; this.oppTurn(); UI.banner(`1회초 · ${oppN(r)} ${oppBy(r)[0]}점`, `상대는 AI예요. 먼저 공격하고, 우리가 따라잡아요`); },
  /* 이닝 초: 상대 팀 공격. 득점한 만큼 주자가 홈으로 들어옴 */
  oppTurn() { const r = this.R, n = oppBy(r)[r.inning - 1]; this.opT = { n, i: -1 }; Crew.sync(r); setHero(r.bat); hero.root.visible = batHolder.visible = false; this.swingT = -1; ball.visible = ring.visible = false; this.camMode = 'opp'; this.enter('inning'); this.snap(); UI.hud(); this.board(`${r.inning}회초`, `${oppN(r)} +${n}`, n ? '상대 팀 득점' : '무실점!', '#c9b2ff'); if (n) Snd.cheer(.4); else Snd.base(); },
  /* 타자가 이미 베이스에 나가 있는 중간 상태 복원 */
  placeBatter() { const r = this.R; hero = TEAM[r.bat]; batHolder.visible = false; hero.root.visible = true; if (r.base) Crew.stand(r.bat, r.base); else { hero.root.position.set(-1.12, 0, .06); hero.root.rotation.y = Math.atan2(BL, -BL); Crew.set(r.bat, { k: 'wait' }); } },
  plate(first) {
    const r = this.R; Crew.sync(r); setHero(r.bat); this.ts = 1; this.slow = 0; Trail.clear(); this.hit = null; this.sk = this.bad = this.joy = this.whiff = this.isHr = false; this.slK = ''; this.enterT = 0; rival.root.visible = false; this.swingT = -1; this.charging = false; this.power = 0; ball.visible = ring.visible = false; pitcher.face('n'); this.camMode = 'bat'; if (first) hero.root.position.copy(BOX); else { hero.root.position.set(-6, 0, 3); Crew.set(r.bat, { k: 'in', a: V3(-6, 0, 3) }); }
    this.enter('ready'); this.snap(); UI.hud(); UI.gaugeZones(zonesOf(this.bat, r.gold > 0)); UI.gauge(0, 0); UI.distance(null); this.hint(); this.situation();
  },
  hint() { const r = this.R; UI.tip(this.tuto && r.pitches < 3 ? '꾹 누르면 투수가 던져요. 공이 올 때 바늘이 높으면 놓으세요!' : ''); UI.btn(true); },
  situation() { const r = this.R, n = r.bases.filter(x => x >= 0).length; if (n === 3) UI.toast('만루 찬스!'); else if (r.mode === 'learn' && r.ab === BATTERS - 1 && !r.strikes) UI.toast('이번 이닝 마지막 타자!'); else if (r.mode === 'learn' && r.inning === INNINGS && r.runs <= r.opp && r.outs === 2) UI.toast('마지막 기회! 역전을 노려요'); },
  board(top, big, sub, col) { const r = this.R; drawBoard(top || (r.mode === 'exam' ? `시험 ${r.qs.length}/${r.cfg.n}` : `${r.inning}회`), big || `${r.runs}${r.mode === 'learn' ? ' : ' + this.oppSeen() : '점'}`, sub || `${r.outs} OUT · ${r.strikes} STRIKE`, col); },
  /* ── 입력 ── */
  press() {
    if (this.phase === 'vs' && !this.paused) { if (this.t > .4) this.vsEnd(); return; } if (this.mode !== 'play' || this.paused || this.phase !== 'ready' || this.charging || this.t < .15 || Crew.acts.get(this.R.bat)) return; Snd.init();
    const r = this.R, d = Rules.diff(r), b = this.bat, pool = [['fast', 5], ['change', 1 + d * 2]]; if (d > .2) pool.push(['curve', 1 + d * 2]); if (d > .45) pool.push(['slider', d * 3]);
    let s = rnd(pool.reduce((a, q) => a + q[1], 0)), k = 'fast'; for (const [n, w] of pool) if ((s -= w) < 0) { k = n; break; }
    const T = lerp(1.55, 1.05, d) * PITCH[k].k, P = this.period = lerp(1.5, .7, d) * (b.slow || 1); this.p = { k, ...PITCH[k], T, tgt: V3((this.cell = pickCell())[0] * .08, 1 - this.cell[1] * .08, 0) }; const ez = cellEase(this.cell); this.early = lerp(.3, .17, d) * ez; this.late = lerp(.15, .11, d) * ez; this.hot = false; this.zones = zonesOf(b, r.gold > 0);
    // 공이 도착하는 순간이 바늘 정점 근처가 되도록 투구 시작을 맞춤 (난이도가 오르면 어긋남이 커짐)
    const jit = rnd(-1, 1) * lerp(.015, .1, d), need = REL + T - SWING_LAG, wait = ((P / 2 + jit - need) % P + P) % P; this.pt = -REL - wait; this.ct = 0; this.charging = true; this.power = 0; this.tier = 0; r.pitches++; r.ip++; this.enter('pitch'); $('banner').classList.remove('go'); $('toast').classList.remove('go'); UI.btn(true, true); UI.tip(''); Snd.chargeOn(); UI.gaugeZones(this.zones);
  },
  release(ts) {
    if (!this.charging || this.phase !== 'pitch' || this.paused) return; const lag = ts ? clamp((performance.now() - ts) / 1000, 0, .06) : 0; this.pt -= lag; this.ct -= lag; this.charging = false; Snd.chargeOff(); this.power = wave(Math.max(0, this.ct) / this.period);
    if (this.pt < 0) { this.cancel('공이 날아올 때까지 꾹 누르고 있어요!'); return; }
    const r = this.R, ideal = this.p.T - SWING_LAG, dt = this.dt = this.pt - ideal, inWin = dt >= -this.early && dt <= this.late, z = tierOf(this.power, this.zones), sweet = Math.abs(dt) <= (dt < 0 ? this.early : this.late) * .55; r.swings++; r.powSum += this.power;
    this.zone = z; this.tier = !inWin || !z ? 0 : sweet ? z : Math.max(1, z - 1); this.down = inWin && z > 1 && !sweet; this.why = !inWin ? (dt < 0 ? '너무 빨랐어요' : '너무 늦었어요') : !z ? '힘이 부족했어요' : this.down ? (dt < 0 ? '조금 빨라서 한 단계 내려갔어요' : '조금 늦어서 한 단계 내려갔어요') : '';
    this.p0 = this.pt; this.from = ball.position.clone(); poseHero(BP.hit); hero.root.updateMatrixWorld(true); this.aim = barrel().clone(); this.aim.y = clamp(this.p.tgt.y, this.aim.y - .06, this.aim.y + .06); poseHero(this.pose); this.swing = track([[0, this.pose.slice()], [.035, mix(this.pose, BP.hit, .45)], [SWING_LAG, BP.hit], [.16, BP.thru], [.34, BP.end], [1.2, BP.end]]); this.swingT = 0; this.ts = calm() ? .8 : .4; this.touch = false; Snd.swing(); if (this.power > 60) Snd.hiss(.22, 300, .8, .4, 1500, .02); ring.visible = false; this.enter('swing'); UI.gauge(this.power, z, true); UI.btn(false);
  },
  /* 터치 취소·창 전환·너무 이른 놓기: 벌칙 없이 다시 준비 */
  cancel(msg) { if (this.phase !== 'pitch') return; Snd.chargeOff(); this.charging = false; const r = this.R; r.pitches--; r.ip--; this.power = 0; ball.visible = ring.visible = false; Trail.clear(); this.enter('ready'); UI.gauge(0, 0); UI.btn(true); UI.tip(msg || ''); },
  /* ── 결과 ── */
  contact() {
    const r = this.R, b = this.bat, t = this.tier, th0 = clamp(this.dt / (this.dt < 0 ? this.early : this.late), -1, 1) * 26 * RAD + rnd(-8, 8) * RAD + this.cell[0] * 6 * RAD, F = fenceAt(th0); let d, la;
    if (t === 4) { d = Math.max(F + 14, rnd(126, 148) * b.pow); la = rnd(29, 35); } else if (t === 3) { d = F + rnd(2, 5); la = rnd(17, 20); } else if (t === 2) { d = rnd(70, 84); la = rnd(18, 24); } else { d = rnd(40, 56); la = rnd(12, 18); } la -= this.cell[1] * 1.6;
    let H = buildHit(d, la * RAD, th0); for (let i = 0; i < 12 && t < 4 && H.hr; i++) H = buildHit(d *= .95, la * RAD, th0); for (let i = 0; i < 8 && t === 4 && !H.hr; i++) H = buildHit(d += 6, 33 * RAD, th0);
    this.hit = H; H.th = th0; H.tier = t; H.star = H.hr && H.dist >= 200; H.i = 0; H.speed = Math.max(1.05, H.path.length / 60 / (H.hr ? 3 : 1.9)); H.done = false; const gold = r.gold > 0; Rules.hit(r, t); if (r.lg) r.lg.log.push({ t, a: [] }); if (t === 4 && b.pcoin) r.coins += b.pcoin; r.dist = Math.max(r.dist, H.dist); this.auto = r.mode === 'free'; if (r.mode === 'exam') r.left = Math.min(r.left, r.cfg.n - r.qs.length); this.snap();
    this.enter('fly'); this.skip = false; const pw = [0, .3, .55, .8, 1][t], P = ball.position; Trail.clear(); Trail.col.set(t === 4 && b.id === 'wood' ? 0xffd34d : b.trail); Trail.w = .1 + pw * .16; Snd.crack(pw); Snd.bat(b.id, pw); if (t === 4) { Snd.tone(55, .9, 'sine', 1, 28); Snd.hiss(1.1, 160, .5, .6, 60); }
    this.shake = pw * .62; const col = t === 4 ? 0xffc21a : b.trail; shock(P, col, 1 + pw * 1.5, .45); if (pw > .5) shock(P, 0xffffff, .5 + pw * .5, .28); if (b.wave && pw > .5) { shock(P, 0x9aa8ff, 3.4, .8); shock(P, 0x82e9ff, 2.4, .6); }
    FX.burst(P, 20 + pw * (Q.low ? 30 : 80), t === 4 ? [0xffc21a, 0xfff3b0, b.trail] : [b.trail, 0xffffff, 0xffe08a], 5 + pw * 10, .1 + pw * .07, .6, 5); if (b.id === 'ice') FX.burst(P, 26, [0xd6f7ff, 0x9be8ff], 5, .13, .9, 9); if (b.id === 'cotton') FX.burst(P, 20, [0xffc5e6, 0xbfe0ff], 2.5, .3, .9, 0);
    this.hitT = 0; this.hitDur = calm() ? .3 : [0, .4, .5, .62, .9][t]; this.stop = REDUCED ? 0 : .045 + pw * .05; this.slow = this.hitDur - this.stop; this.ts = .03; this.camMode = 'fly';   // 접촉 장면이 끝날 때까지 타구를 거의 멈춤
    UI.judge(TIERS[t], t); if (this.why) UI.note(this.why); hero.face(t > 1 ? 'happy' : 'n'); pitcher.face(t > 2 ? 'wow' : 'n'); navigator.vibrate?.([0, 20, 35, 50, 80][t]);
  },
  land() {
    const H = this.hit, r = this.R; if (H.done) return; H.done = true; const p = H.path[Math.min(H.land, H.path.length - 1)]; this.camMode = H.hr ? 'land' : 'fly';
    if (H.hr) { UI.distance(H.dist, `HOME RUN CHANCE!`, true); Snd.cheer(1.6); uCheer.value = 1.4; pitcher.face('sad'); if (H.star) { ball.visible = false; FX.burst(ball.position, 90, [0xffffff, 0xffe08a, 0xffb0e0], 26, 5, 1.3, 0); } else FX.burst(p, 40, [this.bat.trail, 0xffffff], 9, .7, .8); this.fireworks(H.star ? H.path[Math.floor(H.path.length * .45)] : p, 5, H.th); if (r.hrStreak > 1) UI.toast(`${r.hrStreak}연속 홈런 타격!`); }
    else { UI.distance(H.dist, `${HITN[H.tier]} 찬스!`); Snd.pop(); Snd.cheer(.5); FX.burst(p, 12, [0xffe2b8, 0xffffff], 3, .5, .5); if (r.hitStreak > 2) UI.toast(`${r.hitStreak}타석 연속 안타!`); }
    this.enter('judge'); UI.hud();
  },
  fireworks(c, n, th = 0) { const dir = V3(Math.sin(th), 0, -Math.cos(th)), side = V3(-dir.z, 0, dir.x); for (let i = 0; i < n; i++) FX.later(.06 + i * .14, () => FX.firework(V3(c.x, Math.max(20, c.y), c.z).addScaledVector(side, rnd(-26, 26)).addScaledVector(dir, rnd(2, 20)).add(V3(0, rnd(2, 17), 0)), rnd(.75, 1.3))); },
  strike() {
    this.ts = 1; const r = this.R, so = Rules.strike(r); ball.visible = false; hero.face('sad'); pitcher.face('happy'); this.sk = true; this.whiff = this.swingT >= 0; Snd.pop(); Snd.miss(); if (this.whiff) Snd.whiff(); uCheer.value = .05; UI.judge(so ? '삼진 아웃!' : this.whiff ? 'MISS!' : 'STRIKE', 0); UI.note(this.why || '공이 지나갔어요'); if (r.lg) r.lg.log.push('s'); this.ev = so ? this.settle(true) : null; this.snap(); this.enter('next'); this.wait = so ? 1.9 : 1.35; this.again = !so; UI.hud(); this.board(so ? 'STRIKE OUT' : this.p.n, so ? 'OUT' : 'STRIKE', `${r.outs} OUT`, '#ff9dbd');
  },
  ask() {
    const r = this.R; if (!r.qid || !BANK.questions[r.qid]) { r.qid = Learn.next(r); r.qUsed = 0; } if (!r.qid) { this.closePlate(false); return; } r.stage = 'quiz'; this.snap(); this.answered = false; ball.visible = false; Trail.clear(); if (batHolder.visible) { batHolder.visible = false; this.swingT = -1; hero.root.rotation.y = Math.atan2(BL, -BL); Crew.set(r.bat, { k: 'wait' }); } this.qTo = r.base + 1; this.camMode = 'quiz'; this.enter('quiz'); UI.distance(null); UI.hud(); UI.quiz(r.qid);
  },
  answer(a) {
    const r = this.R; if (this.phase !== 'quiz' || this.answered) return null; this.answered = true; const ms = Math.round(QT.stop()), to = a === null || (r.limit > 0 && ms >= r.limit * 1000), id = r.qid, res = Learn.answer(id, to ? null : a, { ms, to }), sp = res.ok ? speedOf(ms, r.limit) : null, bc = sp ? Math.round(QCOIN * sp[2]) : 0; r.qUsed = 0; r.qs.push({ id, ok: res.ok, to, ms }); if (r.lg) r.lg.log[r.lg.log.length - 1].a.push([id, to ? -1 : BANK.questions[id].o.indexOf(a), ms]); if (res.ok) { r.coins += QCOIN + bc; r.bonus += bc; r.bonusXp += QXP * sp[2]; } this.boost = sp ? 1 + sp[3] * .1 : 1; const got = []; this.lastOk = res.ok; if (bc) got.push(`빠른 정답 보너스 +${bc}코인`); if (res.fixed) { r.coins += 10; got.push('오답 복습 성공 +10코인'); }
    if (res.ok) { r.streak++; r.maxStreak = Math.max(r.maxStreak, r.streak); if (r.streak % 3 === 0) { r.gold = 3; got.push('황금 방망이 효과: 3타석 동안 PERFECT 구간 확대'); } if (r.streak === 5 && !r.box) { r.box = true; got.push('희귀 방망이 상자 획득! 경기 후 열 수 있어요'); } this.moves = Rules.advance(r); if (Rules.walk(r) && r.tier < 4) r.left = 0; this.snap(); }
    else { r.streak = 0; this.wasOut = r.base === 0; this.keep = r.base; this.ev = this.settle(this.wasOut); this.moves = null; this.snap(); }
    return { ...res, got, to, ms, sp, bc };
  },
  /* 정답 화면 뒤에 호출 */
  go() { if (this.phase !== 'quiz' || !this.moves) return; UI.quizClose(); this.runNow(); },
  /* 오답 해설을 닫은 뒤 */
  stopHere() { if (this.phase !== 'quiz' || this.moves) return; UI.quizClose(); const out = this.wasOut; UI.judge(out ? 'OUT!' : `${BASEN[this.keep]} 확보!`, out ? 0 : 2); if (out) { Snd.miss(); hero.face('sad'); Crew.set(TEAM.indexOf(hero), { k: 'sad' }); } else Snd.base(); this.sk = false; this.bad = out; this.enter('next'); this.wait = 1.35; this.again = false; UI.hud(); this.board(); },
  runNow() {
    const mv = this.moves; this.moves = null; this.scored = mv.scored; batHolder.visible = false; this.swingT = -1; hero.root.visible = true;
    mv.forEach((m, i) => Crew.run(m.c, m.from, m.to, m.bat ? .12 : 0, this.boost || 1)); this.leadC = mv.find(m => m.bat).c; const a = Crew.acts.get(this.leadC); a.lead = true; this.slK = mv.scored && a.to < 4 ? 'sl4' : a.to === 2 || a.to === 3 ? 'sl' + a.to : ''; this.slT = -1; this.camMode = 'run'; this.runTo = a.to; this.enter('run'); UI.shout('RUN!'); Snd.cheer(.5); uCheer.value = .8; UI.hud(true);
  },
  afterMove() {
    const r = this.R, s = this.scored; UI.hud(); this.board(); if (!s) { UI.shout('SAFE!'); this.enter('score'); this.wait = .75; return; }
    const hr = r.tier === 4 && r.base === 4, slam = hr && r.hitRuns === 4; Snd.score(); Snd.cheer(slam ? 2 : 1.3); uCheer.value = 1.5; this.camMode = hr ? 'party' : 'homecam'; const on = oppNow(r), over = r.mode === 'learn' && r.runs > on && r.runs - s <= on,  rec = r.mode === 'learn' && !r.rec && bestRuns(Store.me, recKey(r)) > 0 && r.runs > bestRuns(Store.me, recKey(r)); if (rec) r.rec = true;
    UI.shout(slam ? 'GRAND SLAM!' : hr ? 'HOME RUN SUCCESS!' : `득점! +${s}`, true); if (slam) Snd.slam(); if (hr || s) this.fireworks(V3(0, 24, -70), slam ? 14 : hr ? 8 : 3); if (over) UI.toast(on ? '역전 성공!' : '앞서 나갑니다!'); if (r.lg && over) LG.turn(r, hr, on, slam); else if (rec) UI.toast('개인 최고 득점!'); this.board(slam ? 'GRAND SLAM!' : hr ? 'HOME RUN!' : '득점!', String(r.runs) + '점', hr ? 'SUCCESS' : 'SAFE', '#ffe05c'); this.joy = hr || over; this.isHr = hr; this.enter('score'); this.wait = (slam ? 3.6 : hr ? 2.9 : 1.7) + (over && !hr ? .9 : 0) + (Rules.walk(r) && (r.tier < 4 || r.base === 4) ? .8 : 0);
  },
  afterRun() { const r = this.R; if (r.stage === 'quiz' || (r.left > 0 && r.base < 4)) { if (r.mode === 'free') { this.moves = Rules.advance(r); this.snap(); this.runNow(); } else this.ask(); return; } this.closePlate(false); },
  settle(out) { const ev = Rules.settle(this.R, out); if (ev.inning) chase(this.R); return ev; },
  /* 상대의 새 이닝 점수는 상대 공격 장면이 나올 때 보여 줌 */
  oppSeen() { const r = this.R; return r.mode === 'learn' && !r.finished && this.ev && this.ev.inning ? oppBy(r).slice(0, r.inning - 1).reduce((a, b) => a + b, 0) : oppNow(r); },
  closePlate(out) { this.ev = this.settle(out); this.snap(); this.again = false; this.sk = this.bad = false; this.enter('next'); this.wait = .1; },
  nextUp() {
    const r = this.R, ev = this.ev; if (this.again) { this.ev = null; this.retake(); return; } this.ev = null; if (r.finished) { this.over(); return; }
    if (ev && ev.inning && r.mode === 'learn') { Snd.end(); this.oppTurn(); const n = this.opT.n; UI.banner(`${r.inning}회초 · ${oppN(r)} ${n}점`, `${r.runs} : ${oppNow(r)}${r.inning === INNINGS ? ' · 마지막 이닝' : ''}${!r.lg && r.inning === INNINGS && r.opp > r.runs ? ` · ${r.opp - r.runs}점 차, 역전해 봐요!` : ''}`); return; } if (ev && ev.inning) { this.enter('inning'); this.camMode = 'party'; Crew.sync(r); setHero(r.bat); this.swingT = -1; UI.banner(r.mode === 'exam' ? '공수 교대' : `${r.inning}회`, r.mode === 'learn' ? `${r.runs} : ${r.opp}${r.inning === INNINGS ? ' · 마지막 이닝' : ''}` : `지금까지 ${r.runs}점`); Snd.end(); UI.hud(); this.board(); return; } this.plate();
  },
  retake() { this.sk = this.whiff = false; this.enterT = 9; setHero(this.R.bat); Crew.acts.delete(this.R.bat); this.swingT = -1; this.power = 0; this.camMode = 'bat'; pitcher.face('n'); this.enter('ready'); this.t = .1; UI.gauge(0, 0); UI.hud(); this.hint(); this.board(); },
  over() {
    const r = this.R, m = Store.me; if (!r || r.paid) return; QT.clear(); r.paid = true; const real = r.mode !== 'free', win = r.mode === 'learn' && r.runs > r.opp, ok = r.qs.filter(q => q.ok).length, l0 = levelOf(m.xp); r.total = Math.round((r.coins + (win ? 50 : 0)) * (real ? 1 : .25)); r.xp = real ? r.runs * 15 + ok * QXP + Math.round(r.bonusXp) + r.contacts * 3 + (win ? 40 : 0) : 0; const key = recKey(r), old = bestRuns(m, key);
    const lgr = r.lg ? LG.finish(r, win) : null; if (lgr) r.total += lgr.coins;
    const rec = { runs: r.mode === 'learn' && r.runs > old, dist: r.dist > m.best.dist, qs: r.maxStreak > m.best.qs }; m.coins += r.total; m.xp += r.xp; m.best.dist = Math.max(m.best.dist, Math.round(r.dist * 10) / 10); if (r.mode === 'learn' && !r.lg) { m.best.runs = Math.max(m.best.runs, r.runs); m.avg = m.avg ? m.avg * .6 + r.runs * .4 : r.runs; } if (r.mode === 'free') m.best.free = Math.max(m.best.free, r.runs); m.best.qs = Math.max(m.best.qs, r.maxStreak);
    if (real) { const q = m.recs[key] || (m.recs[key] = { runs: 0, acc: 0, n: 0 }); q.runs = Math.max(q.runs, r.runs); if (r.qs.length >= 5) q.acc = Math.max(q.acc, Math.round(ok / r.qs.length * 100)); q.n++; } const s = m.stats; if (real) { m.best.streak = Math.max(m.best.streak, r.maxHr); s.games++; if (win) s.wins++; s.hits += r.contacts; s.hr += r.hrHit; s.perfect += r.perfect; s.runs2 += r.runs; s.gs += r.gs; } s.pitches += r.pitches; m.log.push({ at: Date.now(), mode: r.mode, lg: r.lg ? r.lg.og : 0, lim: r.limit, to: r.qs.filter(q => q.to).length, ms: r.qs.reduce((a, q) => a + (q.ms || 0), 0), runs: r.runs, opp: r.opp, q: r.qs.length, ok, coins: r.total }); m.log = m.log.slice(-30); const l1 = levelOf(m.xp); r.lvUp = l1 > l0 ? l1 : 0; if (r.lvUp) m.coins += (l1 - l0) * 50; const got = checkAch(); m.live = null; Store.save();
    this.mode = 'over'; this.enter('over'); this.camMode = 'cele'; Snd.chargeOff(); Snd.end(); Crew.acts.clear(); TEAM.forEach(c => c.root.visible = false); setHero(0); rival.root.visible = false; this.won = win; this.good = win || (r.mode !== 'learn' && (r.mode === 'free' || !r.qs.length || ok / r.qs.length >= .6)); this.swingT = -1; ball.visible = ring.visible = false; hero.face(win || r.runs ? 'happy' : 'n'); UI.over(r, rec, got, win); if (win) this.fireworks(V3(0, 24, -60), 8); if (r.lvUp || got.length) Snd.rare(); if (r.lg) LG.result(r, win); drawBoard('GAME SET', r.mode === 'learn' ? `${r.runs} : ${r.opp}` : `${r.runs}점`, win ? 'WIN!' : '수고했어요');
    try { if (window.parent !== window) window.parent.postMessage({ cd: 'progress', game: 'homerun' }, '*'); } catch (e) {}
  },
  quit() { QT.clear(); Stage.team(0, 0); LG.hide(); rival.root.visible = false; Snd.chargeOff(); this.mode = 'menu'; this.phase = ''; this.R = null; this.charging = false; this.paused = false; this.ts = 1; this.slow = this.stop = 0; this.camMode = 'menu'; this.hit = null; this.swingT = -1; Crew.acts.clear(); TEAM.forEach(c => c.root.visible = false); setHero(0); ball.visible = ring.visible = false; Trail.clear(); FX.queue = []; pitcher.face('n'); equipModel(this.bat.id); drawBoard('HOME RUN STAR', '홈런 스타', '첨단 아케이드'); uCheer.value = .15; },
  /* ── 프레임 ── */
  ballAt(t, out) { const p = this.p, u = t / p.T, br = u * (1 - Math.min(u, 1)) * 4; out.lerpVectors(RELP, p.tgt, u); out.x += p.b[0] * br * (.4 + .6 * u); out.y += p.b[1] * br; return out; },
  update(real) {
    this.clock += real; if (this.phase === 'fly') this.hitT += real; if (this.phase === 'ready') this.enterT += real; if (this.stop > 0) { this.stop -= real; this.camera(real); return; } let dt = real; if (this.slow > 0) { this.slow -= real; if (this.slow <= 0) { this.ts = 1; if (this.phase === 'fly') this.camMode = 'fly'; } } dt *= this.ts; this.t += dt; if (this.swingT >= 0) this.swingT += dt; const p = this.p, r = this.R;
    if (this.mode === 'play') switch (this.phase) {
      case 'pitch': {
        this.ct += dt; const was = this.pt; this.pt += dt; this.power = wave(this.ct / this.period); const z = tierOf(this.power, this.zones); if (z === 4 && this.tier !== 4) Snd.zone(); this.tier = z; Snd.charge(this.power / 100);
        if (was < 0 && this.pt >= 0) { pitcher.pose(pitchTrack(REL)); pitcher.root.updateMatrixWorld(true); RELP.set(-.1, .02, .08).applyMatrix4(pitcher.hr.matrixWorld); ball.visible = true; Trail.clear(); Trail.col.set(p.col); Trail.w = .055; Snd.hiss(.14, 500, 1, .1, 1300); }
        const hot = this.pt >= p.T - SWING_LAG - this.early && this.pt <= p.T - SWING_LAG + this.late; this.hot = hot; UI.gauge(this.power, z, false, hot);
        if (this.pt >= 0) { this.ballAt(this.pt, ball.position); Trail.push(ball.position); const u = (p.T - SWING_LAG - this.pt) / p.T; ring.visible = u > -.1; if (ring.visible) { ring.position.copy(p.tgt); ring.quaternion.copy(cam.quaternion); rOut.scale.setScalar(.36 + Math.max(0, u) * 1.5); rOut.material.color.set(hot ? 0xffe05c : 0xff8ec0); rIn.material.color.set(hot ? 0xffe05c : 0xffffff); rOut.material.opacity = .85; } if (this.pt > p.T - SWING_LAG + this.late + .06) { this.charging = false; Snd.chargeOff(); ring.visible = false; UI.btn(false); this.why = '놓는 순간 스윙해요!'; this.strike(); } }
        break; }
      case 'swing': {
        if (this.tier) { // 배트 선분과 공의 최단거리로 충돌 확인. 공은 타이밍 보정으로 스윙 궤적에 이끌림
          // 프레임이 느려도 지나치지 않게 1/250초 간격으로 나눠 검사
          this.gap = 9; for (let u = Math.max(0, this.swingT - dt); u <= this.swingT + 1e-6; u += .004) { ball.position.lerpVectors(this.from, this.aim, clamp(u / SWING_LAG, 0, 1)); poseHero(this.swing(u)); hero.root.updateMatrixWorld(true); const a = V3(0, .4, 0).applyMatrix4(batHolder.matrixWorld), z = V3(0, .97, 0).applyMatrix4(batHolder.matrixWorld), g = new THREE.Line3(a, z).closestPointToPoint(ball.position, true, V3()).distanceTo(ball.position); this.gap = Math.min(this.gap, g); if (u > .045 && g < .16) { this.swingT = u; this.touch = true; break; } }
          Trail.push(ball.position); if (this.touch || this.swingT > .13) this.contact();
        } else { if (this.swingT > .1) this.ts = 1; this.pt += dt; this.ballAt(this.pt, ball.position); Trail.push(ball.position); if (this.pt > p.T + .2 && this.t > .3) this.strike(); }
        break; }
      case 'fly': { const H = this.hit; H.i = Math.min(H.path.length - 1, H.i + dt * 60 * (this.t < .25 ? lerp(.8, H.speed, this.t * 4) : H.speed)); const e = H.star ? H.path.length * .66 : H.land; if (this.skip && H.i < e) H.i = e; const i = Math.floor(H.i), n = Math.min(i + 1, H.path.length - 1); ball.position.lerpVectors(H.path[i], H.path[n], H.i - i); Trail.push(ball.position); this.tail(H.tier); UI.meter(Math.min(H.dist, Math.hypot(ball.position.x, ball.position.z))); if (H.i >= e) { ball.position.copy(H.path[Math.floor(e)]); this.land(); } break; }
      case 'judge': { const H = this.hit; if (!H.hr) { H.i = Math.min(H.path.length - 1, H.i + dt * 60); ball.position.copy(H.path[Math.floor(H.i)]); } if (this.t > (H.hr ? 1.7 : 1)) { ball.visible = false; Trail.clear(); UI.distance(null); this.afterRun(); } break; }
      case 'run': { const a = Crew.acts.get(this.leadC), near = !a || a.k !== 'run' || (a.t - a.delay) / a.dur > .82; if (this.slK && near) { if (this.slT < 0) { this.slT = 0; Snd.hiss(.75, 620, .7, .55, 240); } else this.slT += dt; } if (!Crew.busy() && (!this.slK || this.slT >= SLIDE_T)) { this.slK = ''; this.afterMove(); } break; }
      case 'score': if (this.t > this.wait) this.afterRun(); break;
      case 'next': if (this.t > this.wait) this.nextUp(); break;
      case 'vs': LG.vsTick(this.t); if (this.t > LG.VST()) this.vsEnd(); break;
      case 'inning': if (this.camMode === 'opp') { const o = this.opT, D = .62, i = Math.floor((this.t - .5) / D), k = (this.t - .5) / D % 1, q = rival.root; if (o.n && i >= 0 && i < Math.min(o.n, 3)) { q.visible = true; q.position.lerpVectors(BASEP[3], BASEP[4], k); q.position.y = 0; q.rotation.y = Math.atan2(BASEP[4].x - BASEP[3].x, BASEP[4].z - BASEP[3].z); rival.pose(runPose(k * 22)); rival.tails.forEach(t => t.rotation.x = -.9); if (i !== o.i) { o.i = i; Snd.base(); } } else if (o.n) { q.position.set(-1.2, 0, .6); q.rotation.y = 2.6; rival.pose(cheerPose(this.t)); } else { q.visible = true; q.position.set(-1.12, 0, .3); q.rotation.y = 2.3; rival.pose(outPose(this.t)); } if (this.t > .8 + Math.min(o.n, 3) * D + 1) { q.visible = false; this.plate(true); UI.toast(`${r.inning}회말 · 우리 공격!`); } } else if (this.t > 2.3) this.plate(); break;
    }
    // 타자
    const T = this.clock, br = Math.sin(T * 2.6); let b; const atBat = batHolder.visible && !Crew.acts.has(TEAM.indexOf(hero));
    if (atBat) {
      if (this.camMode === 'cele') { const h = this.R && !this.R.runs ? 0 : Math.abs(Math.sin(T * 7)) * .16; b = [0, .58 + h, 0, -20, -8, -4, br * 3, 0, .2, .09 + h, .02, -.2, .09 + h, 0, -.28 + br * .03, 1.42 + h, .22, -120, 72]; }
      else if (this.mode === 'menu') b = [0, .58 + br * .006, 0, -12, -8 + br, 2, 0, 4, .19, .09, .03, -.19, .09, 0, -.34, 1.02 + br * .01, .2, -96 + br * 3, 66];
      else if (this.swingT >= 0 && this.swing) b = this.swing(this.swingT);
      else { const k = this.phase === 'pitch' ? smooth(this.ct * 3) * (.3 + this.power / 100 * .7) : 0; this.cv = lerp(this.cv || 0, k, 1 - Math.exp(-dt * 14)); b = mix(BP.ready, BP.coil, this.cv); const w = 1 - this.cv, q = this.cv * this.power / 100; b[1] += br * .006; b[17] += Math.sin(T * 5) * 5 * w + (REDUCED ? 0 : rnd(-1, 1) * q * 2.2); b[18] += Math.cos(T * 5) * 4 * w; }
      this.pose = b; poseHero(b); hero.root.rotation.y = Math.PI / 2 + (this.bat.spin && this.swingT > .16 ? smooth((this.swingT - .16) / .5) * Math.PI * 2 : 0);
      hero.tails.forEach((t, i) => { t.rotation.x = Math.sin(T * 3 + i) * .1 + (this.swingT > 0 && this.swingT < .5 ? -.7 : 0) - (this.cv || 0) * .25; });
    }
    Crew.update(dt); if (curBat) curBat.userData.anim(T);
    // 투수·수비
    const pit = this.phase === 'pitch' ? REL + this.pt : (this.phase === 'swing' || this.phase === 'fly') && p ? REL + p.T + Math.max(0, this.swingT) : -1; if (pit >= 0) pitcher.pose(pitchTrack(Math.max(0, pit))); else { const q = P0.slice(); q[1] += br * .006; if (this.phase === 'next' && !this.hit) { const h = Math.abs(Math.sin(T * 8)) * .14; [1, 9, 12, 15, 18].forEach(i => q[i] += h); q[9] += .4; q[12] += .4; q[8] = .4; q[11] = -.4; } pitcher.pose(q); }
    if (this.phase === 'fly' || this.phase === 'judge') { const q = ball.position; pitcher.head.rotation.y = lerp(0, Math.atan2(q.x, q.z + 18.4), smooth(this.t * 2)); fielders.forEach(f => { f.head.rotation.y = clamp(Math.atan2(q.x - f.root.position.x, q.z - f.root.position.z) - f.root.rotation.y, -1.6, 1.6); }); }
    held.visible = this.phase === 'ready' || (this.phase === 'pitch' && this.pt < 0) || this.mode === 'menu'; if (held.visible) { pitcher.root.updateMatrixWorld(true); held.position.set(-.06, .02, .1).applyMatrix4(pitcher.hr.matrixWorld); }
    if (atBat) hero.root.updateMatrixWorld(true); Aura.update(real, this.charging, this.power, this.tier, this.bat, T);
    if (this.bat.id === 'fire' && atBat && Math.random() < .4) { const q = barrel(); FX.emit(q.x, q.y, q.z, rnd(-.2, .2), rnd(.5, 1.1), rnd(-.2, .2), pick([0xff6a1a, 0xffb52a]), .11, .45, -1.5); } if (r && r.gold && atBat && Math.random() < .3) { const q = barrel(); FX.emit(q.x + rnd(-.08, .08), q.y + rnd(-.3, .2), q.z, 0, rnd(.3, .9), 0, 0xffd34d, .13, .6, 0); }
    const st = r ? r.streak : 0; const tn = Store.set.tense ? QT.ten : 0; lampMats.forEach((m, i) => tn > 0 ? m.color.setRGB(1, .95 - tn * .6, .85 - tn * .65) : st >= 5 ? m.color.setHSL((T * .35 + i / 6) % 1, 1, .78) : m.color.set(0xfffbe6)); uCheer.value = lerp(uCheer.value, tn > 0 ? .03 : .12 + Math.min(.4, st * .05), 1 - Math.exp(-real * .7)); uT.value = T; if (Snd.crowd) Snd.crowd.gain.value = .015 + uCheer.value * .03;
    FX.tick(dt); FX.update(dt); updWaves(real); Trail.draw(); shadowBlob(); this.camera(real);
  },
  tail(t) { const q = ball.position, id = this.bat.id, n = t === 4 ? 3 : t === 3 ? 1 : 0, C = { fire: [0xff6a1a, 0xffb52a, 0xffe08a], galaxy: [0xff9ae0, 0x9fd8ff, 0xffffff], ice: [0xd6f7ff, 0x9be8ff], rainbow: [0xff5f7a, 0xffe05c, 0x6fe08a, 0x5cc8ff, 0xc77dff], berry: [0xff5d7e, 0x8fe07a], secret: [0x7dffd4, 0xff7fae, 0x82a0ff] }[id] || [0xffc21a, 0xfff3b0, this.bat.trail]; for (let i = 0; i < n + (id === 'fire' || id === 'galaxy' ? 1 : 0); i++) FX.emit(q.x + rnd(-.2, .2), q.y + rnd(-.2, .2), q.z + rnd(-.2, .2), rnd(-1.4, 1.4), rnd(-1.4, 1.4), rnd(-1.4, 1.4), pick(C), rnd(.4, .9), rnd(.5, 1), id === 'ice' ? 4 : 0); },
  cp: V3(0, 3, 6), cl: V3(0, 1, -10),
  camera(dt) {
    const port = cam.aspect < 1, T = this.clock, P = V3(), L = V3(); let k = 6, fov = port ? 64 : 46, ox = 0, oy = 0; const m = this.camMode, w = innerWidth, h = innerHeight, side = !port;
    if (m === 'menu') { const a = .5 + Math.sin(T * .25) * .18, d = port ? 5.2 : 4.3; P.set(-1.12 + Math.cos(a) * d, port ? 1.5 : 1.35, -Math.sin(a) * d * .55); L.set(-1.12, port ? .72 : 1.05, 0); k = 3; if (side) ox = -.2; }
    else if (m === 'bat') { const c = this.charging && !REDUCED ? this.power / 100 : 0; P.set(port ? .05 : .95, port ? 2.35 : 2.05, (port ? 5.9 : 5.2) - c * .5); L.set(port ? -.75 : -.1, 1.1, -8); k = 7; fov -= c * 4; oy = port ? .07 : .09; }
    else if (m === 'impact') { P.set(1.75, 1.05, -2.5); L.set(-.45, 1.12, 0); k = 40; fov = port ? 62 : 44; }
    else if (m === 'fly') { const H = this.hit, b = ball.position, s = this.phase === 'judge' ? 1 : smooth(this.t * 1.6), d = V3(Math.sin(H.th), 0, -Math.cos(H.th)), far = lerp(5, port ? 15 : 12, s); P.copy(b).addScaledVector(d, -far); P.y = Math.max(1.8, b.y + lerp(1, 2.6, s)); L.copy(b).addScaledVector(d, 10 * s); L.y = b.y - 1.5 * s; k = 5 + s * 6; fov += 8; }
    else if (m === 'land') { const H = this.hit, d = V3(Math.sin(H.th), 0, -Math.cos(H.th)), e = H.path[Math.floor(H.star ? H.path.length * .45 : H.land)], g = Math.min(H.star ? 40 : 62, Math.hypot(e.x, e.z) * .6); P.copy(e).addScaledVector(d, -g); P.y = H.star ? e.y + 4 : Math.max(7, e.y * .6); L.copy(e); L.y = H.star ? e.y + 8 : Math.max(14, e.y + 7); k = 3.2; fov += 6; }
    else if (m === 'run' || m === 'quiz') { const c = m === 'run' ? TEAM[this.leadC] : hero, q = c.root.position, o = V3(q.x, 0, q.z + BL), n = m === 'run' ? this.runTo : this.qTo || 1, z = BASEP[Math.min(4, n)], d = V3(z.x - q.x, 0, z.z - q.z); if (d.length() < 1.5) d.set(Math.sin(c.root.rotation.y), 0, Math.cos(c.root.rotation.y)); d.normalize(); o.normalize(); if (m === 'run') { const e = port ? 1.25 : 1; P.copy(q).addScaledVector(o, 4 * e).addScaledVector(d, -2.7 * e); P.y = 2.2; L.copy(q).addScaledVector(d, 2.6); L.y = 1; k = 5.5; fov += 6; } else { P.copy(q).addScaledVector(o, 2.6).addScaledVector(d, port ? 5 : 4.4); P.y = 1.7; L.copy(q); L.y = 1; k = 4; if (Store.set.tense && !REDUCED) { P.lerp(L, QT.ten * .2); fov -= QT.ten * 3; } if (side) ox = .22; else oy = .27; } const R0 = RF - 1.5, rr = Math.hypot(P.x, P.z - CZ); if (rr > R0) { P.x *= R0 / rr; P.z = CZ + (P.z - CZ) * R0 / rr; } }
    else if (m === 'opp') { P.set(port ? -1.2 : 1.2 - this.t * .25, 1.75, 5.2); L.set(-2.6, 1.05, -3.2); k = 4; fov += 4; }
    else if (m === 'homecam') { P.set(-4.6, 2, 2.6); L.set(.9, .9, -.6); k = 4; }
    else if (m === 'party') { const a = T * .25; P.set(2.6 + Math.sin(a) * .8, 1.7, -4.6); L.set(2.4, 1.6, 2); P.z = port ? -5.6 : -4.6; k = 3; }
    else { const a = .32 + Math.sin(T * .6) * .25, d = port ? 4.6 : 3.7; P.set(-1.12 + Math.cos(a) * d, 1.2, -Math.sin(a) * d); L.set(-1.12, 1.12, 0); k = 5; if (this.mode === 'over') { if (side) ox = .24; else oy = .24; } }
    if (['run', 'quiz', 'party', 'homecam', 'cele'].includes(m)) { L.y += .22; P.y += .12; } const cut = m !== this.lastM && (['bat', 'cele', 'menu', 'quiz', 'homecam', 'party'].includes(m) || (m === 'run' && this.lastM !== 'quiz') || this.lastM === 'impact'), e = m === 'impact' ? 1 : 1 - Math.exp(-dt * k); if (cut) { this.cp.copy(P); this.cl.copy(L); this.ox = ox; this.oy = oy; } this.lastM = m; this.cp.lerp(P, e); this.cl.lerp(L, e); this.shake = Math.max(0, this.shake - dt * 1.5); const S = REDUCED ? 0 : Store.set.shake, sh = (this.shake ** 2 * .9 + (this.charging && this.power > 80 ? (this.power - 80) * .0009 : 0)) * S;
    cam.position.copy(this.cp).add(V3(rnd(-sh, sh), rnd(-sh, sh), rnd(-sh, sh))); cam.lookAt(this.cl); cam.fov = lerp(cam.fov, fov, m === 'impact' ? 1 : 1 - Math.exp(-dt * 5)); this.ox = lerp(this.ox || 0, ox, 1 - Math.exp(-dt * 6)); this.oy = lerp(this.oy || 0, oy, 1 - Math.exp(-dt * 6)); cam.setViewOffset(w, h, this.ox * w, this.oy * h, w, h); cam.updateProjectionMatrix();
    const f = m === 'run' || m === 'quiz' ? (m === 'run' ? TEAM[this.leadC] : hero).root.position : V3(0, 0, -2); sun.target.position.set(f.x, 0, f.z); sun.position.set(f.x + 13, 15, f.z + 7);
  }
};
/* 공 · 타이밍 링 · 공 그림자 */
function makeBall() { const g = new THREE.Group(); add(g, new THREE.SphereGeometry(.09, 22, 16), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: .35 })); const m = new THREE.MeshBasicMaterial({ color: 0xff4d6d }); [-1, 1].forEach(s => { const t = add(g, new THREE.TorusGeometry(.062, .006, 6, 28), m, s * .064); t.rotation.y = Math.PI / 2; }); scene.add(g); return g; }
const ball = makeBall(), held = makeBall(); ball.visible = false; held.scale.setScalar(.85);
const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.scale.setScalar(.55); ball.add(halo);
const ring = new THREE.Group(), rm = (o) => new THREE.MeshBasicMaterial({ transparent: true, opacity: o, side: 2, depthTest: false, depthWrite: false, fog: false }), rIn = new THREE.Mesh(new THREE.RingGeometry(.33, .37, 48), rm(.9)), rOut = new THREE.Mesh(new THREE.RingGeometry(.94, 1.03, 64), rm(.9)); rIn.renderOrder = rOut.renderOrder = 9; ring.add(rIn, rOut); scene.add(ring); ring.visible = false;
const blob = new THREE.Mesh(new THREE.CircleGeometry(1, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1c1038, transparent: true, opacity: .4, depthWrite: false })); scene.add(blob);
function shadowBlob() { const b = ball.position; blob.visible = ball.visible && radial(b) < RF && b.z < 3; if (blob.visible) { blob.position.set(b.x, .05, b.z); blob.scale.setScalar(.11 + Math.min(1.2, b.y * .03)); } const far = cam.position.distanceTo(b); ball.scale.setScalar(clamp(far / 13, 1, 9)); ball.rotation.x -= .3; ball.rotation.y += .1; }

/* ───────── 10. 업적과 문제은행 ───────── */
const ACH = [
  { id: 'hr1', n: '첫 홈런 타격', d: 'PERFECT 홈런 타격 1회', c: 50, f: m => [m.stats.hr, 1] }, { id: 'win1', n: '첫 승리', d: '학습 경기에서 승리', c: 80, f: m => [m.stats.wins, 1] }, { id: 'd150', n: '150m 클럽', d: '비거리 150m', c: 80, f: m => [m.best.dist, 150] },
  { id: 'cb15', n: '정답 행진', d: '한 경기 10연속 정답', c: 150, f: m => [m.best.qs, 10] }, { id: 'gs1', n: '만루 홈런', d: '만루에서 홈런 득점 성공', c: 300, f: m => [m.stats.gs, 1] }, { id: 'd260', n: '별이 된 공', d: '비거리 200m', c: 200, f: m => [m.best.dist, 200] },
  { id: 'st5', n: '불방망이', d: '한 경기 5연속 홈런 타격', c: 200, f: m => [m.best.streak, 5] }, { id: 'pf50', n: '완벽주의자', d: '누적 PERFECT 50회', c: 250, f: m => [m.stats.perfect, 50] }, { id: 'q10', n: '공부하는 타자', d: '서로 다른 문제 30개 정답', c: 200, f: m => [Object.values(m.learn.rec).filter(r => r.c > 0).length, 30] },
  { id: 'hr100', n: '???', d: `누적 홈런 타격 ${SECRET_HR}회`, c: 0, bat: 'secret', f: m => [m.stats.hr, SECRET_HR] }
];
function checkAch() { const me = Store.me, out = []; for (const a of ACH) { const [v, g] = a.f(me); if (!me.ach[a.id] && v >= g) { me.ach[a.id] = Date.now(); me.coins += a.c; if (a.bat && !me.bats.includes(a.bat)) me.bats.push(a.bat); out.push(a); } } return out; }
const BANK = JSON.parse($('bank').textContent), QIDS = Object.keys(BANK.questions);
const Learn = {
  scope(cfg) { return QIDS.filter(i => { const q = BANK.questions[i]; return (!cfg.subj.length || cfg.subj.includes(q.subj)) && (!cfg.lv.length || cfg.lv.includes(q.lv)); }); },
  /* 다음 베이스에 맞는 문제. 시험 모드는 고른 범위만. 이번 경기에 나온 문제는 피하고, 틀렸던 문제 → 새 문제 → 오래된 문제 순 */
  next(r) {
    const L = Store.me.learn, b = Math.min(4, r.base + 1), used = new Set(r.qs.map(q => q.id)), all = r.mode === 'exam' ? this.scope(r.cfg) : r.lg ? LG.pool(r.lg.g, b, used) : QIDS.filter(i => BANK.questions[i].base === b); let p = all.filter(i => !used.has(i)); if (!p.length) { if (r.mode === 'exam') return null; const last = r.qs.slice(-6).map(q => q.id); p = all.filter(i => !last.includes(i)); } if (!p.length) p = all; if (r.mode === 'exam') return pick(p);
    const wrong = p.filter(i => L.wrong[i] && !L.wrong[i].ok), fresh = p.filter(i => !L.rec[i]); if (wrong.length && Math.random() < .35) return pick(wrong); if (fresh.length) return pick(fresh); return pick(p.sort((x, y) => (L.rec[x]?.at || 0) - (L.rec[y]?.at || 0)).slice(0, Math.max(4, p.length >> 1)));
  },
  open() { const w = Store.me.learn.wrong; return Object.keys(w).filter(i => BANK.questions[i] && !w[i].ok).sort((a, b) => w[b].at - w[a].at); },
  answer(id, a, tm) { // 기록만 담당. 복습 성공이면 true
    const q = BANK.questions[id], L = Store.me.learn, ok = a === q.a, r = L.rec[id] || (L.rec[id] = { c: 0, w: 0 }); r[ok ? 'c' : 'w']++; r.at = Date.now(); if (tm) { const T = L.time; T.n++; T.ms += tm.ms; if (tm.to) { T.to++; r.to = (r.to || 0) + 1; } if (ok) { T.fast = T.fast ? Math.min(T.fast, tm.ms) : tm.ms; r.ms = r.ms ? Math.min(r.ms, tm.ms) : tm.ms; } } let fixed = false; if (!ok) { const w = L.wrong[id] || (L.wrong[id] = { n: 0 }); w.n++; w.at = Date.now(); w.ok = false; w.pick = a; w.last = tm && tm.to ? 'timeout' : 'wrong'; if (tm && tm.to) w.to = (w.to || 0) + 1; } else if (L.wrong[id] && !L.wrong[id].ok) { L.wrong[id].ok = true; fixed = true; } Store.save(); return { ok, fixed };
  },
  stats() { const o = {}; for (const [i, r] of Object.entries(Store.me.learn.rec)) { const q = BANK.questions[i]; if (!q) continue; const s = o[q.t] || (o[q.t] = { c: 0, n: 0 }); s.c += r.c; s.n += r.c + r.w; } return o; }
};
const ODDS = { 희귀: 45, 에픽: 32, 전설: 17, 신화: 5, 시크릿: 1 };
function openBox() { const me = Store.me, left = BATS.filter(b => ODDS[b.rar] && !me.bats.includes(b.id)); if (!left.length) { me.coins += 1500; Store.save(); return null; } const rs = [...new Set(left.map(b => b.rar))]; let s = rnd(rs.reduce((a, r) => a + ODDS[r], 0)), R = rs[0]; for (const r of rs) if ((s -= ODDS[r]) < 0) { R = r; break; } const b = pick(left.filter(x => x.rar === R)); me.bats.push(b.id); Store.save(); return b; }

Aura.init();
