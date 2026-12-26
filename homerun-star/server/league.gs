/** @OnlyCurrentDoc */
/* HOME RUN STAR 학년 대항전 서버 (Google Apps Script)
   이 파일은 게임 코드와 같은 규칙에서 자동으로 만들어짐. 기존 BODY QUEST의 Code.gs와 ranking 시트는 전혀 쓰지 않음
   설치 방법은 README.md 참고 */
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const TIERS = ['MISS', 'GOOD', 'GREAT', 'EXCELLENT', 'PERFECT'];
const INNINGS = 2, BATTERS = 5, SWING_LAG = .07;
const splitOpp = n => { const a = Array(INNINGS).fill(0); for (let i = 0; i < n; i++) a[Math.floor(Math.random() * INNINGS)]++; return a; };
const oppBy = r => { const a = r.oppBy; return Array.isArray(a) && a.length === INNINGS && a.every(x => Number.isInteger(x) && x >= 0) && a.reduce((x, y) => x + y, 0) === r.opp ? a : (r.oppBy = Array.from({ length: INNINGS }, (_, i) => Math.floor(r.opp / INNINGS) + (i < r.opp % INNINGS ? 1 : 0))); };
const oppNow = r => r.mode !== 'learn' ? 0 : r.finished ? r.opp : oppBy(r).slice(0, r.inning).reduce((a, b) => a + b, 0);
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
/* ───────── 12. 학년 대항전 공통 규칙 (게임과 서버가 똑같이 사용) ─────────
   화면·저장·네트워크 코드가 전혀 없는 순수 계산만 둠. 서버는 이 코드로 경기 기록을 처음부터 다시 계산함 */
const LGC = {
  VER: 1, LIM: 15000,
  /* 학년별 출제 범위. 실제 교육과정이 정해지면 여기 주제만 바꾸면 됨 */
  TOPICS: { 1: ['bone', 'joint', 'term', 'neuro', 'role', 'plane'], 2: ['shoulder', 'elbow', 'trunk', 'leg', 'chain', 'arthro', 'torque', 'exam'], 3: ['clinic', 'exam', 'sports'] },
  inPool(g, q) { return this.TOPICS[g].includes(q.t) || (+g === 3 && q.lv >= 3); },   // 3학년: 임상 + 전 범위 심화(국가고시 대비)
  PRIOR: { 1: .8, 2: .65, 3: .5, 4: .4 }, PW: 8,
  /* 문제별 기대 정답률: 난이도 기본값에서 시작해 실제 응답이 쌓일수록 실제 정답률로 이동 */
  expect(lv, st) { const p = this.PRIOR[lv] || .6; return ((st ? st.c : 0) + this.PW * p) / ((st ? st.n : 0) + this.PW); },
  /* 경기 기록 재연. bank: {id:{t,lv,ai(정답 번호)}}. 형식이나 규칙에 어긋나면 err */
  replay(meta, log, bank, stats = {}) {
    const bad = err => ({ err }), r = Rules.create('learn', null, 0); r.lg = { g: meta.g, og: meta.og }; r.opp = meta.opp; r.oppBy = meta.oppBy.slice();
    if (!Array.isArray(log) || log.length > 120) return bad('기록 형식'); let n = 0, ok = 0, ms = 0, ex = 0, fast = 0, slam = 0; const seen = {}, qs = [];
    for (let i = 0; i < log.length; i++) {
      const e = log[i]; if (r.finished) return bad('끝난 뒤의 기록'); if (e === 's') { if (Rules.strike(r)) Rules.settle(r, true); continue; }
      if (!e || ![1, 2, 3, 4].includes(e.t) || !Array.isArray(e.a) || e.a.length > e.t) return bad('타격 기록'); Rules.hit(r, e.t); let end = false;
      for (const a of e.a) {
        if (end || r.left <= 0 || r.base > 3 || !Array.isArray(a) || a.length !== 3) return bad('문제 기록'); const [id, c, t] = a, q = Object.prototype.hasOwnProperty.call(bank, id) ? bank[id] : null;
        if (!q || !this.inPool(meta.g, q)) return bad('출제 범위 밖 문제'); if (!Number.isInteger(c) || c < -1 || c > 5 || !Number.isInteger(t) || t < 0 || t > 6e5) return bad('답 형식'); if ((seen[id] = (seen[id] || 0) + 1) > 4) return bad('같은 문제 반복');
        const good = c === q.ai && t < this.LIM; n++; ms += Math.min(t, this.LIM); ex += this.expect(q.lv, stats[id]); if (good && t < 700) fast++; qs.push([id, good]);
        if (good) { ok++; r.streak++; r.maxStreak = Math.max(r.maxStreak, r.streak); const g0 = r.gs; Rules.advance(r); slam += r.gs - g0; if (Rules.walk(r) && r.tier < 4) r.left = 0; } else { r.streak = 0; Rules.settle(r, r.base === 0); end = true; }
      }
      if (!end) { if (r.left > 0 && r.base < 4) { if (i < log.length - 1) return bad('끝나지 않은 타석'); } else Rules.settle(r, false); }
    }
    return { r, n, ok, ms, ex: n ? ex / n : 0, fast, qs, done: r.finished, win: r.finished && r.runs > r.opp, draw: r.finished && r.runs === r.opp, comeback: r.finished && r.runs > r.opp && !!r.trail, walk: r.walk || 0, slam, streak: r.maxStreak, hr: r.hrRun };
  },
  /* 목표 득점: 문제가 어려우면 진루도 어려우므로 예상 정답률에 맞춰 낮춤 (모의 경기 1,200판으로 맞춘 식) */
  goal: ex => clamp(13 * Math.pow(ex, 2.8), 1.5, 6),
  /* 경기 점수 0~100. 학습 60 + 득점 25 + 승리 15 + 특별 플레이(최대 10), 합계 100점까지 */
  score(v) {
    if (!v.n) return { total: 0, know: 0, run: 0, win: 0, bonus: 0, exp: 0 }; const acc = (v.ok + 3 * v.ex) / (v.n + 3), know = clamp(60 + (acc - v.ex) * 100, 0, 100), goal = this.goal(v.ex), rare = v.streak * -Math.log(clamp(v.ex, .05, .95)), rp = Math.max(Math.min(v.r.runs / goal, 1), v.walk ? .75 : 0), bonus = Math.min(10, (rare >= 4.3 ? 4 : rare >= 2.15 ? 2 : 0) + (v.slam ? 3 : 0) + (v.comeback ? 2 : 0) + (v.walk ? 1 : 0)), R = x => Math.round(x * 10) / 10;
    const o = { know: R(know * .6), run: R(rp * 25), win: v.win ? 15 : v.draw ? 7.5 : 0, bonus, need: Math.ceil(2.15 / -Math.log(clamp(v.ex, .05, .95))), goal: Math.round(goal * 10) / 10, exp: Math.round(v.ex * 100) }; o.total = R(Math.min(100, o.know + o.run + o.win + o.bonus)); return o;
  },
  /* 개인 주간 점수: 경기 평균. 경기 수가 적으면 50점 쪽으로 당겨 한 판 운으로 1등이 되지 않게 함 */
  player(a) { return a.length ? Math.round((a.reduce((x, y) => x + y, 0) + 100) / (a.length + 2) * 10) / 10 : 0; },
  /* 학년 점수: 참가자 평균 80% + 참여율 20%. 인원이 많다고 유리하지 않음 */
  grade(ps, roster) { if (!ps.length) return { avg: 0, part: 0, total: 0 }; const avg = ps.reduce((a, b) => a + b, 0) / ps.length, part = clamp(ps.length / Math.max(roster, ps.length), 0, 1), R = x => Math.round(x * 10) / 10; return { avg: R(avg), part: Math.round(part * 100), total: R(avg * .8 + part * 20) }; },
  /* 상대 AI 득점: 내 최근 평균에 맞춰 학년·실력과 관계없이 비슷한 난이도 */
  opp(avg, rand = Math.random) { const n = clamp(Math.round((avg || 1.1) * (.65 + rand() * .55)), 1, 12), a = Array(INNINGS).fill(0); for (let i = 0; i < n; i++) a[Math.floor(rand() * INNINGS)]++; return { opp: n, oppBy: a }; },
  /* 기간 이름. 한국 시간 월요일 0시에 새 주가 시작 */
  week(ms) { const d = new Date(ms + 9 * 36e5), k = (d.getUTCDay() + 6) % 7; d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - k); return d.toISOString().slice(0, 10); },
  weekEnd: w => Date.parse(w + 'T00:00:00+09:00') + 7 * 864e5,
  month: w => w.slice(0, 7), season(w) { let y = +w.slice(0, 4); const m = +w.slice(5, 7); if (m >= 3 && m <= 8) return y + '-1'; if (m < 3) y--; return y + '-2'; },
  nextSeason: s => s.endsWith('-1') ? s.slice(0, 4) + '-2' : (+s.slice(0, 4) + 1) + '-1',
  weekName(w) { const d = new Date(w + 'T00:00:00Z'); return `${d.getUTCMonth() + 1}월 ${Math.ceil(d.getUTCDate() / 7)}주`; }, monthName: m => `${m.slice(0, 4)}년 ${+m.slice(5, 7)}월`, seasonName: s => `${s.slice(0, 4)} ${s.slice(5)}학기`
};
var BANKQ = {"hrs_shoulder1":{"t":"shoulder","lv":1,"ai":0},"hrs_shoulder2":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder3":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder4":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder5":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder6":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder7":{"t":"shoulder","lv":2,"ai":0},"hrs_shoulder8":{"t":"shoulder","lv":1,"ai":0},"hrs_shoulder9":{"t":"shoulder","lv":3,"ai":0},"hrs_shoulder10":{"t":"shoulder","lv":3,"ai":0},"hrs_shoulder11":{"t":"shoulder","lv":2,"ai":0},"hrs_elbow1":{"t":"elbow","lv":1,"ai":0},"hrs_elbow2":{"t":"elbow","lv":2,"ai":0},"hrs_elbow3":{"t":"elbow","lv":2,"ai":0},"hrs_elbow4":{"t":"elbow","lv":2,"ai":0},"hrs_elbow5":{"t":"elbow","lv":2,"ai":0},"hrs_elbow6":{"t":"elbow","lv":3,"ai":0},"hrs_elbow7":{"t":"elbow","lv":4,"ai":0},"hrs_elbow8":{"t":"elbow","lv":3,"ai":0},"hrs_trunk1":{"t":"trunk","lv":3,"ai":0},"hrs_trunk2":{"t":"trunk","lv":2,"ai":0},"hrs_trunk3":{"t":"trunk","lv":3,"ai":0},"hrs_chain1":{"t":"chain","lv":3,"ai":0},"hrs_chain2":{"t":"chain","lv":2,"ai":0},"hrs_chain3":{"t":"chain","lv":4,"ai":0},"hrs_plane1":{"t":"plane","lv":2,"ai":0},"hrs_plane2":{"t":"plane","lv":2,"ai":0},"hrs_arthro1":{"t":"arthro","lv":3,"ai":0},"hrs_arthro2":{"t":"arthro","lv":4,"ai":0},"hrs_torque1":{"t":"torque","lv":1,"ai":0},"hrs_torque2":{"t":"torque","lv":2,"ai":0},"hrs_torque3":{"t":"torque","lv":2,"ai":0},"hrs_torque4":{"t":"torque","lv":3,"ai":0},"hrs_neuro1":{"t":"neuro","lv":1,"ai":0},"hrs_neuro2":{"t":"neuro","lv":2,"ai":0},"hrs_neuro3":{"t":"neuro","lv":2,"ai":0},"hrs_neuro4":{"t":"neuro","lv":3,"ai":0},"hrs_neuro5":{"t":"neuro","lv":2,"ai":0},"hrs_neuro6":{"t":"neuro","lv":3,"ai":0},"hrs_sports1":{"t":"sports","lv":3,"ai":0},"hrs_sports2":{"t":"sports","lv":4,"ai":0},"hrs_sports3":{"t":"sports","lv":4,"ai":0},"hrs_bone1":{"t":"bone","lv":1,"ai":0},"hrs_bone2":{"t":"bone","lv":1,"ai":0},"hrs_bone3":{"t":"bone","lv":1,"ai":0},"hrs_bone4":{"t":"bone","lv":1,"ai":0},"hrs_bone5":{"t":"bone","lv":1,"ai":0},"hrs_bone6":{"t":"bone","lv":2,"ai":0},"hrs_bone7":{"t":"bone","lv":2,"ai":0},"hrs_bone8":{"t":"bone","lv":2,"ai":0},"hrs_bone9":{"t":"bone","lv":1,"ai":0},"hrs_bone10":{"t":"bone","lv":1,"ai":0},"hrs_bone11":{"t":"bone","lv":1,"ai":0},"hrs_bone12":{"t":"bone","lv":2,"ai":0},"hrs_bone13":{"t":"bone","lv":2,"ai":0},"hrs_joint1":{"t":"joint","lv":1,"ai":0},"hrs_joint2":{"t":"joint","lv":1,"ai":0},"hrs_joint3":{"t":"joint","lv":2,"ai":0},"hrs_joint4":{"t":"joint","lv":2,"ai":0},"hrs_joint5":{"t":"joint","lv":2,"ai":0},"hrs_joint6":{"t":"joint","lv":2,"ai":0},"hrs_term1":{"t":"term","lv":1,"ai":0},"hrs_term2":{"t":"term","lv":1,"ai":0},"hrs_term3":{"t":"term","lv":1,"ai":0},"hrs_term4":{"t":"term","lv":1,"ai":0},"hrs_term5":{"t":"term","lv":1,"ai":0},"hrs_term6":{"t":"term","lv":1,"ai":0},"hrs_role1":{"t":"role","lv":1,"ai":0},"hrs_role2":{"t":"role","lv":2,"ai":0},"hrs_role3":{"t":"role","lv":2,"ai":0},"hrs_role4":{"t":"role","lv":2,"ai":0},"hrs_role5":{"t":"role","lv":2,"ai":0},"hrs_leg1":{"t":"leg","lv":2,"ai":0},"hrs_leg2":{"t":"leg","lv":2,"ai":0},"hrs_leg3":{"t":"leg","lv":2,"ai":0},"hrs_leg4":{"t":"leg","lv":2,"ai":0},"hrs_leg5":{"t":"leg","lv":2,"ai":0},"hrs_plane3":{"t":"plane","lv":2,"ai":0},"hrs_plane4":{"t":"plane","lv":2,"ai":0},"hrs_plane5":{"t":"plane","lv":2,"ai":0},"hrs_arthro3":{"t":"arthro","lv":3,"ai":0},"hrs_arthro4":{"t":"arthro","lv":3,"ai":0},"hrs_exam1":{"t":"exam","lv":2,"ai":0},"hrs_exam2":{"t":"exam","lv":2,"ai":0},"hrs_exam3":{"t":"exam","lv":1,"ai":0},"hrs_exam4":{"t":"exam","lv":3,"ai":0},"hrs_exam5":{"t":"exam","lv":3,"ai":0},"hrs_exam6":{"t":"exam","lv":2,"ai":0},"hrs_clinic1":{"t":"clinic","lv":2,"ai":0},"hrs_clinic2":{"t":"clinic","lv":3,"ai":0},"hrs_clinic3":{"t":"clinic","lv":2,"ai":0},"hrs_clinic4":{"t":"clinic","lv":2,"ai":0},"hrs_clinic5":{"t":"clinic","lv":3,"ai":0},"hrs_clinic6":{"t":"clinic","lv":3,"ai":0},"hrs_clinic7":{"t":"clinic","lv":4,"ai":0},"hrs_clinic8":{"t":"clinic","lv":2,"ai":0},"hrs_clinic9":{"t":"clinic","lv":3,"ai":0},"hrs_clinic10":{"t":"clinic","lv":3,"ai":0},"hrs_clinic11":{"t":"clinic","lv":3,"ai":0},"hrs_clinic12":{"t":"clinic","lv":2,"ai":0},"hrs_clinic13":{"t":"clinic","lv":3,"ai":0},"hrs_clinic14":{"t":"clinic","lv":2,"ai":0},"hrs_clinic15":{"t":"clinic","lv":3,"ai":0},"hrs_clinic16":{"t":"clinic","lv":4,"ai":0},"hrs_clinic17":{"t":"clinic","lv":4,"ai":0},"hrs_clinic18":{"t":"clinic","lv":3,"ai":0},"hrs_clinic19":{"t":"clinic","lv":2,"ai":0},"hrs_clinic20":{"t":"clinic","lv":3,"ai":0},"hrs_clinic21":{"t":"clinic","lv":3,"ai":0},"hrs_clinic22":{"t":"clinic","lv":4,"ai":0}};
/* ───────── 서버 ───────── */
var ROSTER_KEY = ['인원_1학년', '인원_2학년', '인원_3학년'], CODE_KEY = ['코드_1학년', '코드_2학년', '코드_3학년'];
var MAX_DAY = 10, OPEN_MS = 3 * 36e5, MIN_CHAMP = 3, MIN_MVP = 3, FREE_DROP = 2;
var H = {
  '회원': ['uid', 'nick', 'grade', 'salt', 'pin', 'tok', 'made', 'state'],
  '경기': ['mid', 'uid', 'grade', 'og', 'opp', 'oppBy', 'at', 'done', 'week', 'state', 'score', 'know', 'run', 'runs', 'win', 'n', 'ok', 'ex', 'hr', 'st', 'gs', 'cb', 'wk', 'qs'],
  '문제통계': ['id', 'n', 'c'], '결산': ['key', 'json'], '신청': ['at', 'uid', 'nick', 'from', 'to', 'state'], '설정': ['key', 'value']
};
function now_() { return Date.now(); }
function sh_(n) { var ss = SpreadsheetApp.getActiveSpreadsheet(), s = ss.getSheetByName(n); if (!s) { s = ss.insertSheet(n); s.getRange(1, 1, 1, H[n].length).setValues([H[n]]); s.setFrozenRows(1); s.getRange(1, 1, s.getMaxRows(), H[n].length).setNumberFormat('@'); } return s; }
function all_(n) { var s = sh_(n), l = s.getLastRow(), h = H[n]; if (l < 2) return []; return s.getRange(2, 1, l - 1, h.length).getValues().map(function (r, i) { var o = { _r: i + 2 }; h.forEach(function (k, j) { o[k] = Object.prototype.toString.call(r[j]) === '[object Date]' ? Utilities.formatDate(r[j], 'Asia/Seoul', 'yyyy-MM-dd') : r[j]; }); return o; }); }
function add_(n, o) { sh_(n).appendRow(H[n].map(function (k) { return o[k] === undefined ? '' : String(o[k]); })); }
function put_(n, o) { sh_(n).getRange(o._r, 1, 1, H[n].length).setValues([H[n].map(function (k) { return o[k] === undefined ? '' : String(o[k]); })]); }
function conf_() { var o = {}; all_('설정').forEach(function (r) { o[String(r.key)] = String(r.value).trim(); }); return o; }
function rand_(n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '', h = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); for (var i = 0; i < n; i++) s += a[parseInt(h.substr(i * 2, 2), 16) % 32]; return s; }
function hash_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, s, Utilities.Charset.UTF_8).map(function (b) { return ((b + 256) % 256).toString(16).padStart(2, '0'); }).join(''); }
function pin_(salt, p) { var h = salt + ':' + p; for (var i = 0; i < 300; i++) h = hash_(h + salt); return h; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function fail_(m, auth) { var e = new Error(m); e.user = true; e.auth = auth; throw e; }
function limit_(k, max, sec) { var c = CacheService.getScriptCache(), n = +(c.get(k) || 0) + 1; c.put(k, String(n), sec); if (n > max) fail_('너무 여러 번 시도했어요. 잠시 뒤에 다시 해 주세요.'); }

/* 처음 한 번 실행: 시트와 참가 코드 만들기 */
function setup() {
  Object.keys(H).forEach(sh_); var c = conf_(); CODE_KEY.forEach(function (k) { if (!c[k]) add_('설정', { key: k, value: rand_(8) }); }); ROSTER_KEY.forEach(function (k) { if (c[k] === undefined) add_('설정', { key: k, value: 0 }); }); return '설정 시트에서 학년별 인원을 적고, 참가 코드를 학년별로 나눠 주세요.';
}
/* 관리 메뉴는 이 스프레드시트를 열 수 있는 사람만 쓸 수 있음 (웹에는 관리자 기능이 없음) */
function onOpen() { SpreadsheetApp.getUi().createMenu('대항전 관리').addItem('처음 설정', 'setup').addItem('학년 변경 신청 처리', 'adminGrade').addItem('확인 대기 경기 처리', 'adminCheck').addItem('지난 리그 결산하기', 'adminClose').addToUi(); }
function adminGrade() { var ui = SpreadsheetApp.getUi(), L = all_('신청').filter(function (r) { return r.state === '대기'; }); if (!L.length) { ui.alert('대기 중인 신청이 없어요.'); return; } L.forEach(function (r) { var a = ui.alert(r.nick + ': ' + r.from + '학년 → ' + r.to + '학년', '승인할까요?', ui.ButtonSet.YES_NO_CANCEL); if (a === ui.Button.YES) setGrade_(r, true); else if (a === ui.Button.NO) setGrade_(r, false); }); }
function setGrade_(r, ok) { return lock_(function () { if (ok) { var m = all_('회원').filter(function (x) { return x.uid === r.uid; })[0]; if (m) { m.grade = r.to; put_('회원', m); } } r.state = ok ? '승인' : '거절'; put_('신청', r); clear_(); }); }
function adminCheck() { var ui = SpreadsheetApp.getUi(), L = all_('경기').filter(function (r) { return r.state === 'check'; }); if (!L.length) { ui.alert('확인할 경기가 없어요.'); return; } L.forEach(function (r) { var a = ui.alert('확인이 필요한 경기', r.grade + '학년 ' + r.uid + ' · ' + r.score + '점 · 정답 ' + r.ok + '/' + r.n + '\n너무 빠른 정답이 많아 멈춰 둔 기록이에요. 인정할까요?', ui.ButtonSet.YES_NO_CANCEL); if (a === ui.Button.YES || a === ui.Button.NO) lock_(function () { r.state = a === ui.Button.YES ? 'ok' : 'void'; put_('경기', r); clear_(); }); }); }
function adminClose() { lock_(function () { close_(); clear_(); }); }

function lock_(f) { var l = LockService.getScriptLock(); if (!l.tryLock(20000)) fail_('지금 접속이 많아요. 잠시 뒤에 다시 해 주세요.'); try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); } }
function clear_() { CacheService.getScriptCache().remove('board'); }
function doGet() { return out_({ ok: true, app: 'homerun-league', v: LGC.VER }); }
function doPost(e) {
  try {
    var t = e && e.postData && e.postData.contents; if (!t || t.length > 60000) fail_('요청 형식이 맞지 않아요.'); var d = JSON.parse(t), f = API[String(d.a)]; if (!f || !Object.prototype.hasOwnProperty.call(API, String(d.a))) fail_('알 수 없는 요청이에요.'); if (d.v !== LGC.VER) fail_('게임을 새로고침해 주세요.');
    var r = f(d) || {}; r.ok = true; return out_(r);
  } catch (x) { if (!x.user) console.error(x); return out_({ ok: false, err: x.user ? x.message : '서버 오류가 났어요.', auth: x.auth ? 1 : 0 }); }
}
function who_(d, soft) { var t = typeof d.tok === 'string' && d.tok.length === 40 ? hash_(d.tok) : '', m = t && all_('회원').filter(function (x) { return x.tok === t && x.state === 'on'; })[0]; if (!m && !soft) fail_('다시 로그인해 주세요.', true); return m || null; }
function cred_(d) { var n = String(d.nick || ''), p = String(d.pin || ''); if (!/^[가-힣A-Za-z0-9]{2,10}$/.test(n)) fail_('별명은 한글, 영문, 숫자 2~10자로 써 주세요.'); if (!/^\d{6}$/.test(p)) fail_('비밀번호는 숫자 6자리예요.'); return [n, p]; }
var API = {
  join: function (d) {
    var c = cred_(d), g = d.g; if ([1, 2, 3].indexOf(g) < 0) fail_('학년을 골라 주세요.'); limit_('join' + g, 60, 600); var code = conf_()[CODE_KEY[g - 1]]; if (!code) fail_('서버 설정이 끝나지 않았어요.'); if (String(d.code || '').toUpperCase() !== code.toUpperCase()) fail_(g + '학년 참가 코드가 맞지 않아요.');
    return lock_(function () { if (all_('회원').some(function (m) { return String(m.nick).toLowerCase() === c[0].toLowerCase(); })) fail_('이미 쓰고 있는 별명이에요.'); var tok = rand_(32) + rand_(8), s = rand_(12); add_('회원', { uid: rand_(10), nick: c[0], grade: g, salt: s, pin: pin_(s, c[1]), tok: hash_(tok), made: now_(), state: 'on' }); clear_(); return { tok: tok, nick: c[0], g: g }; });
  },
  login: function (d) { var c = cred_(d); limit_('in' + c[0].toLowerCase(), 5, 900); return lock_(function () { var m = all_('회원').filter(function (x) { return String(x.nick).toLowerCase() === c[0].toLowerCase() && x.state === 'on'; })[0]; if (!m || pin_(String(m.salt), c[1]) !== m.pin) fail_('별명이나 비밀번호가 맞지 않아요.'); var tok = rand_(32) + rand_(8); m.tok = hash_(tok); put_('회원', m); CacheService.getScriptCache().remove('in' + c[0].toLowerCase()); return { tok: tok, nick: m.nick, g: +m.grade }; }); },
  chg: function (d) { var m = who_(d); if ([1, 2, 3].indexOf(d.g) < 0 || d.g === +m.grade) fail_('바꿀 학년을 골라 주세요.'); return lock_(function () { if (all_('신청').some(function (r) { return r.uid === m.uid && r.state === '대기'; })) fail_('이미 신청해서 승인을 기다리고 있어요.'); add_('신청', { at: now_(), uid: m.uid, nick: m.nick, from: m.grade, to: d.g, state: '대기' }); }); },
  leave: function (d) { return lock_(function () { var m = who_(d), n = m.nick; m.nick = '탈퇴' + m.uid; m.tok = m.pin = m.salt = ''; m.state = 'off'; put_('회원', m); all_('신청').forEach(function (r) { if (r.uid === m.uid) { r.nick = '탈퇴'; put_('신청', r); } }); all_('결산').forEach(function (r) { var j = JSON.parse(r.json); if (j.mvp && j.mvp.uid === m.uid) { j.mvp.nick = '탈퇴한 선수'; r.json = JSON.stringify(j); put_('결산', r); } }); clear_(); }); },
  /* 경기 번호와 상대 AI 득점은 서버가 정함. 한 번에 한 경기만 열림 */
  start: function (d) {
    var og = d.og; return lock_(function () {
      var m = who_(d), g = +m.grade; if ([1, 2, 3].indexOf(og) < 0 || og === g) fail_('상대 학년을 다시 골라 주세요.'); var t = now_(), day = Math.floor((t + 9 * 36e5) / 864e5), mine = all_('경기').filter(function (x) { return x.uid === m.uid; }); if (mine.filter(function (x) { return Math.floor((+x.at + 9 * 36e5) / 864e5) === day; }).length >= MAX_DAY) fail_('오늘 학년 점수에 넣을 수 있는 ' + MAX_DAY + '경기를 모두 했어요. 내일 다시 도전해 주세요.');
      mine.forEach(function (x) { if (x.state === 'open') { x.state = 'drop'; put_('경기', x); } }); var last = mine.filter(function (x) { return x.state === 'ok'; }).slice(-6), avg = last.length ? last.reduce(function (a, x) { return a + +x.runs; }, 0) / last.length : 1.1, o = LGC.opp(avg), mid = rand_(16);
      add_('경기', { mid: mid, uid: m.uid, grade: g, og: og, opp: o.opp, oppBy: JSON.stringify(o.oppBy), at: t, week: LGC.week(t), state: 'open' }); return { mid: mid, opp: o.opp, oppBy: o.oppBy };
    });
  },
  /* 화면에서 보낸 점수는 받지 않음. 타격과 답 기록을 서버가 처음부터 다시 계산 */
  submit: function (d) {
    return lock_(function () {
      var m = who_(d), x = all_('경기').filter(function (r) { return r.mid === String(d.mid) && r.uid === m.uid; })[0]; if (!x) fail_('없는 경기예요.'); if (x.state === 'ok' || x.state === 'check') return { score: { total: +x.score, know: +x.know, run: +x.run }, state: x.state, dup: 1 }; if (x.state !== 'open') fail_('다른 경기를 시작해서 닫힌 경기예요.');
      var t = now_(), Q = all_('문제통계'), st = {}; Q.forEach(function (q) { st[q.id] = q; q.n = +q.n; q.c = +q.c; }); if (t - x.at > OPEN_MS) { x.state = 'void'; put_('경기', x); fail_('시작한 지 3시간이 지난 경기예요.'); }
      var v = LGC.replay({ g: +x.grade, og: +x.og, opp: +x.opp, oppBy: JSON.parse(x.oppBy) }, d.log, BANKQ, st); if (v.err || !v.done) { x.state = 'void'; put_('경기', x); fail_('경기 기록이 규칙과 맞지 않아요.'); } if (t - x.at < v.ms + d.log.length * 1200) { x.state = 'void'; put_('경기', x); fail_('경기 시간이 맞지 않아요.'); }
      var s = LGC.score(v); x.state = v.fast >= 5 && v.fast > v.ok * .6 ? 'check' : 'ok'; Object.assign(x, { done: t, score: s.total, know: s.know, run: s.run, runs: v.r.runs, win: v.win ? 1 : v.draw ? .5 : 0, n: v.n, ok: v.ok, ex: v.ex.toFixed(3), hr: v.hr, st: v.streak, gs: v.slam, cb: v.comeback ? 1 : 0, wk: v.walk }); put_('경기', x);
      if (x.state === 'ok') { var up = {}; v.qs.forEach(function (q) { var o = up[q[0]] || (up[q[0]] = [0, 0]); o[0]++; if (q[1]) o[1]++; }); var fresh = []; Object.keys(up).forEach(function (id) { var q = st[id]; if (q) { q.n += up[id][0]; q.c += up[id][1]; } else fresh.push({ id: id, n: up[id][0], c: up[id][1] }); }); if (Q.length) sh_('문제통계').getRange(2, 1, Q.length, 3).setValues(Q.map(function (q) { return [q.id, String(q.n), String(q.c)]; })); if (fresh.length) sh_('문제통계').getRange(Q.length + 2, 1, fresh.length, 3).setValues(fresh.map(function (q) { return [q.id, String(q.n), String(q.c)]; })); }
      clear_(); return { score: s, state: x.state };
    });
  },
  board: function (d) {
    var c = CacheService.getScriptCache(), j = c.get('board'), B; if (j) B = JSON.parse(j); else { B = lock_(function () { close_(); return board_(); }); j = JSON.stringify(B); if (j.length < 95000) c.put('board', j, 60); }
    var m = who_(d, true), id = m && m.uid, me = null; if (m) { var hon = []; B.hall.forEach(function (h) { if (h.k === 'week' && h.mvp && h.mvp.uid === id) hon.push('mvp:' + h.key); if (h.k !== 'week' && h.g && h.team && h.team.indexOf(id) >= 0) hon.push('cham:' + h.key); }); me = { nick: m.nick, g: +m.grade, honors: hon }; }
    ['week', 'month', 'season'].forEach(function (p) { B[p].players.forEach(function (x) { if (x.uid === id) x.me = 1; delete x.uid; }); if (B[p].mvp) delete B[p].mvp.uid; }); B.hall.forEach(function (h) { delete h.team; if (h.mvp) delete h.mvp.uid; }); B.me = me; return B;
  }
};
/* 한 주 집계 */
function agg_(rows, mem, ros) {
  var P = {}; rows.forEach(function (x) { if (x.state !== 'ok' && x.state !== 'drop') return; var k = x.uid + '|' + x.grade, p = P[k] || (P[k] = { uid: x.uid, g: +x.grade, sc: [], drop: 0, q: 0, ok: 0, w: 0, hr: 0, st: 0, cb: 0 }); if (x.state === 'drop') { p.drop++; return; } p.sc.push(+x.score); p.q += +x.n; p.ok += +x.ok; p.w += +x.win; p.hr += +x.hr; p.st = Math.max(p.st, +x.st); p.cb += +x.cb; });
  var L = Object.keys(P).map(function (k) { return P[k]; }).filter(function (p) { return p.sc.length; }); L.forEach(function (p) { p.n = p.sc.length; p.score = LGC.player(p.sc.concat(Array(Math.max(0, p.drop - FREE_DROP)).fill(0))); p.acc = p.q ? Math.round(p.ok / p.q * 100) : 0; p.nick = mem[p.uid] || '탈퇴한 선수'; });
  var G = [1, 2, 3].map(function (g) { var a = L.filter(function (p) { return p.g === g; }), S = function (k) { return a.reduce(function (s, p) { return s + p[k]; }, 0); }, r = LGC.grade(a.map(function (p) { return p.score; }), ros[g]), games = S('n'); return { g: g, n: a.length, roster: ros[g], total: r.total, avg: r.avg, part: r.part, acc: S('q') ? Math.round(S('ok') / S('q') * 100) : 0, win: games ? Math.round(S('w') / games * 100) : 0, hr: S('hr'), cb: S('cb'), st: a.reduce(function (s, p) { return Math.max(s, p.st); }, 0), games: games }; });
  rank_(G, 'total'); var mv = L.filter(function (p) { return p.n >= MIN_MVP; }).sort(function (a, b) { return b.score - a.score || b.acc - a.acc || b.n - a.n; })[0]; L.sort(function (a, b) { return b.score - a.score; }); return { grades: G, players: L.map(pub_), mvp: mv ? pub_(mv) : null };
}
function pub_(p) { return { uid: p.uid, nick: p.nick, g: p.g, n: p.n, score: p.score, acc: p.acc, hr: p.hr, st: p.st, cb: p.cb, w: p.w }; }
function rank_(G, k) { G.forEach(function (x) { x.rank = x.n ? 1 + G.filter(function (y) { return y.n && (y[k] > x[k] || (k === 'pts' && y.pts === x.pts && y.total > x.total)); }).length : 4; }); G.sort(function (a, b) { return a.rank - b.rank || a.g - b.g; }); }
/* 월간·시즌: 주간 순위 승점 합계 */
function span_(rows, mem, ros) { var W = {}; rows.forEach(function (x) { (W[x.week] = W[x.week] || []).push(x); }); var R = agg_(rows, mem, ros), pts = { 1: 0, 2: 0, 3: 0 }; Object.keys(W).forEach(function (w) { agg_(W[w], mem, ros).grades.forEach(function (g) { if (g.n) pts[g.g] += 4 - g.rank; }); }); R.grades.forEach(function (g) { g.pts = pts[g.g]; }); rank_(R.grades, 'pts'); return R; }
function base_() { var c = conf_(), mem = {}, ros = {}; all_('회원').forEach(function (m) { if (m.state === 'on') mem[m.uid] = m.nick; }); [1, 2, 3].forEach(function (g) { ros[g] = Math.max(0, Math.floor(+c[ROSTER_KEY[g - 1]] || 0)); }); return { mem: mem, ros: ros, rows: all_('경기') }; }
function champ_(R) { var ok = R.grades.filter(function (g) { return g.n >= MIN_CHAMP; }), top = R.grades.filter(function (g) { return g.rank === 1; }); return ok.length >= 2 && top.length === 1 && top[0].n >= MIN_CHAMP ? top[0] : null; }
/* 끝난 주·달·시즌을 한 번만 확정 */
function close_() {
  var B = base_(), done = {}, t = now_(), w = LGC.week(t), K = {}; all_('결산').forEach(function (r) { done[r.key] = 1; }); B.rows.forEach(function (x) { if (x.week >= w) return; K['week:' + x.week] = ['week', x.week, LGC.weekName(x.week)]; var m = LGC.month(x.week), s = LGC.season(x.week); if (m !== LGC.month(w)) K['month:' + m] = ['month', m, LGC.monthName(m)]; if (s !== LGC.season(w)) K['season:' + s] = ['season', s, LGC.seasonName(s)]; });
  Object.keys(K).sort().forEach(function (k) { if (done[k]) return; var q = K[k], R = B.rows.filter(function (x) { return x.week < w && (q[0] === 'week' ? x.week : LGC[q[0]](x.week)) === q[1]; }), A = q[0] === 'week' ? agg_(R, B.mem, B.ros) : span_(R, B.mem, B.ros); if (!A.players.length) return; var c = champ_(A); add_('결산', { key: k, json: JSON.stringify({ k: q[0], key: q[1], name: q[2], g: c ? c.g : 0, pts: c && c.pts || 0, total: c ? c.total : 0, mvp: A.mvp, team: c && q[0] !== 'week' ? A.players.filter(function (p) { return p.g === c.g; }).map(function (p) { return p.uid; }) : [] }) }); });
}
function board_() {
  var B = base_(), t = now_(), w = LGC.week(t), f = function (k) { return B.rows.filter(function (x) { return LGC[k](x.week) === LGC[k](w); }); }, W = agg_(B.rows.filter(function (x) { return x.week === w; }), B.mem, B.ros), M = span_(f('month'), B.mem, B.ros), S = span_(f('season'), B.mem, B.ros); W.name = LGC.weekName(w); M.name = LGC.monthName(LGC.month(w)); S.name = LGC.seasonName(LGC.season(w)); [W, M, S].forEach(function (x) { x.players = x.players.slice(0, 120); });
  var hall = all_('결산').map(function (r) { return JSON.parse(r.json); }).sort(function (a, b) { return a.key < b.key ? 1 : -1; }), n = { week: 0, month: 0, season: 0 }; return { at: t, week: W, month: M, season: S, hall: hall.filter(function (h) { return ++n[h.k] <= 12; }) };
}
