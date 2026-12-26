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
