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
