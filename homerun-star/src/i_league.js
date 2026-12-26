/* ───────── 10-3. 학년 대항전 (CLASS LEAGUE) ─────────
   상대는 항상 AI이고 화면에 AI라고 표시함. 학년 순위·MVP는 서버가 연결됐을 때 서버가 준 값만 보여줌 (가짜 학생·가짜 순위 없음) */
const TEAMC = {
  1: { n: '네이비', c: '#3560c4', d: '#101c48', l: '#a9c8ff', t: [.05, .12, .42], fx: [0x7fb0ff, 0xffffff, 0xffd36b, 0x3f6fe0], ch: '기초가 가장 강하다!', cue: [523, 659, 784] },
  2: { n: '버건디', c: '#b02c50', d: '#3a0b1c', l: '#ffb6c6', t: [.42, .04, .14], fx: [0xff6d8f, 0xffffff, 0xffd36b, 0xc22c55], ch: '움직임을 읽는 2학년!', cue: [587, 740, 880] },
  3: { n: '딥 퍼플', c: '#7b42cc', d: '#230f45', l: '#dcbcff', t: [.24, .06, .44], fx: [0xb884ff, 0xffffff, 0xffd36b, 0x7a3ce0], ch: '임상으로 증명한다!', cue: [659, 831, 988] }
};
/* 화면용 유니폼 그림 (몸 + 묶은 머리) */
function uniEl(g, cls = '') { const b = BOX2['uni' + g], h = BOX2[`uni${g}_h`], P = (a, n) => (a / n * 100).toFixed(2) + '%'; return `<span class="uni ${cls}"><i><img class="mh2" src="${ART[`uni${g}_h`]}" alt="" style="left:${P(h[0] - b[0], b[2])};top:${P(h[1] - b[1], b[3])};width:${P(h[2], b[2])}"><img src="${ART['uni' + g]}" alt=""></i></span>`; }
const gName = g => `${g}학년 ${TEAMC[g].n}`;
/* 엠블럼: 1학년 뼈, 2학년 관절각도계, 3학년 신경세포 */
let crestN = 0;
function crest(g, cls = '') {
  const T = TEAMC[g], u = `cr${++crestN}_`, bone = 'M-24-5a7 7 0 1 1 6-8 7 7 0 0 1 4 6h28a7 7 0 1 1 9 7 7 7 0 1 1-9 7h-28a7 7 0 1 1-10-5z';
  const m = { 1: `<g transform="translate(60 52)" fill="#fff4dc" stroke="${T.d}" stroke-width="1.500"><path transform="rotate(38)" d="${bone}"/><path transform="rotate(-38)" d="${bone}"/></g>`,
    2: `<g fill="none" stroke="#fff4dc" stroke-width="4" stroke-linecap="round"><path d="M33 66a27 27 0 0 1 54 0z"/><path d="M60 66 90 34" stroke-width="5.500"/><path d="M60 66H28" stroke-width="5.500"/><path d="M60 45v5M44 51l3 4M76 51l-3 4" stroke-width="2.500"/></g><circle cx="60" cy="66" r="5.500" fill="#ffcf7a" stroke="${T.d}" stroke-width="1.500"/>`,
    3: `<g fill="none" stroke="#fff4dc" stroke-width="3.600" stroke-linecap="round"><path d="M54 50 38 38l-3-9M38 38l-11 1M66 48l8-15 10-4M74 33l-2-9M66 58l15 5 10-4M81 63l3 10M53 58 41 68l-10-1M41 68l-2 9M60 60c2 9-3 12 1 20"/></g><circle cx="60" cy="54" r="11" fill="#fff4dc"/><circle cx="60" cy="54" r="5" fill="${T.c}"/><circle cx="35" cy="28" r="3" fill="#ffcf7a"/><circle cx="85" cy="29" r="3" fill="#ffcf7a"/><circle cx="92" cy="59" r="3" fill="#ffcf7a"/><circle cx="30" cy="67" r="3" fill="#ffcf7a"/>` }[g];
  return `<svg class="crest ${cls}" viewBox="0 0 120 140" role="img" aria-label="${gName(g)} 엠블럼"><defs><linearGradient id="${u}a" x1="0" y1="0" x2=".6" y2="1"><stop stop-color="${T.l}"/><stop offset=".3" stop-color="${T.c}"/><stop offset="1" stop-color="${T.d}"/></linearGradient><linearGradient id="${u}b" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#fff3cf"/><stop offset=".45" stop-color="#e9b45f"/><stop offset=".6" stop-color="#9c6428"/><stop offset="1" stop-color="#ffe2a0"/></linearGradient></defs><path d="M60 3c14 9 32 13 52 12v53c0 34-20 54-52 69C28 122 8 102 8 68V15C28 16 46 12 60 3z" fill="url(#${u}b)"/><path d="M60 12c13 8 28 11 44 11v45c0 29-16 46-44 60-28-14-44-31-44-60V23c16 0 31-3 44-11z" fill="url(#${u}a)" stroke="#1a1020" stroke-opacity=".5" stroke-width="1.500"/><path d="M60 12c13 8 28 11 44 11v20C78 40 40 48 16 66V23c16 0 31-3 44-11z" fill="#fff" opacity=".1"/>${m}<path d="M4 84c18 6 38 8 56 8s38-2 56-8v21c-18 6-38 8-56 8s-38-2-56-8z" fill="url(#${u}b)" stroke="#3c2410" stroke-width="1.200"/><text x="60" y="108.500" text-anchor="middle" font-size="17" fill="#2a1420" style="font-family:var(--d)">${g}학년</text></svg>`;
}
const LGBADGE = [
  { id: 'tro1', n: '브론즈 트로피', d: '대항전 첫 승', f: t => [t.w, 1], c: '#d99a63' }, { id: 'tro5', n: '실버 트로피', d: '대항전 5승', f: t => [t.w, 5], c: '#d6dcea' }, { id: 'tro20', n: '골드 트로피', d: '대항전 20승', f: t => [t.w, 20], c: '#ffcf62' },
  { id: 'bat', n: '챔피언스 리그 방망이', d: '대항전 5승', f: t => [t.w, 5], bat: 'league' }, { id: 'border', n: '황금 프로필 테두리', d: '대항전 한 경기 10연속 정답', f: t => [t.st, 10], c: '#ffe08a' }
];
const LG = {
  url: '', net: 'off', board: null, tab: 'play', per: 'week', cat: 'score',
  get lg() { const m = Store.me; return m && m.lg; }, get g() { return this.pickG || (this.lg ? this.lg.g : 0); },
  init() {
    const v = document.querySelector('meta[name="league-server"]').content.trim(); if (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(v)) this.url = v; this.bank = Object.fromEntries(QIDS.map(i => { const q = BANK.questions[i]; return [i, { t: q.t, lv: q.lv, ai: q.o.indexOf(q.a) }]; }));
    $('lgArt').innerHTML = [1, 3, 2].map(g => `<span class="tri" data-g="${g}">${uniEl(g)}${crest(g)}</span>`).join(''); const X = (id, f) => $(id).onclick = () => { Snd.init(); Snd.click(); f(); }; X('lgX', () => { this.pickG = 0; Stage.team(0, 0); UI.modes(); }); X('chX', () => this.open('hall')); X('lgNet', () => this.netInfo()); $('cer').onclick = () => this.cerOff(); $('vs').onclick = () => { if (G.t > .4) G.vsEnd(); };
  },
  /* ── 서버 통신: 실패하면 실패라고 표시하고, 보내지 못한 경기는 보관했다가 다시 보냄 ── */
  async call(a, d = {}) {
    if (!this.url) throw Error('서버가 연결되지 않았어요'); const c = new AbortController(), t = setTimeout(() => c.abort(), 15000), l = this.lg;
    try { const r = await fetch(this.url, { method: 'POST', body: JSON.stringify({ a, v: LGC.VER, tok: l && l.url === this.url ? l.tok : '', ...d }), signal: c.signal, redirect: 'follow' }), j = await r.json(); if (!j || !j.ok) { const e = Error((j && j.err) || '서버 오류'); e.srv = true; if (j && j.auth) this.lg.tok = ''; throw e; } this.net = 'on'; return j; }
    catch (e) { if (!e.srv) { this.net = 'err'; throw Error('서버에 연결하지 못했어요'); } throw e; } finally { clearTimeout(t); }
  },
  get joined() { const l = this.lg; return !!(this.url && l && l.tok && l.url === this.url); },
  async sync() {
    if (!this.url) { this.net = 'off'; this.draw(); return; } if (this.net !== 'on') this.net = 'wait'; this.draw(); const l = this.lg;
    try { if (this.joined) while (l.pend.length) { const p = l.pend[0]; try { this.applied(p.mid, await this.call('submit', { mid: p.mid, log: p.log })); } catch (e) { if (!e.srv) throw e; this.applied(p.mid, null, e.message); } l.pend.shift(); Store.save(); } this.board = await this.call('board'); const me = this.board.me; if (me && l) { if (me.g !== l.g) { l.g = me.g; } l.nick = me.nick; this.honor(me.honors || []); Store.save(); } } catch (e) { this.msg = e.message; }
    this.draw(); this.seasonEnd();
  },
  applied(mid, res, err) { const x = this.lg.games.find(q => q.mid === mid); if (!x) return; if (res) { x.sent = 1; x.sc = res.score; x.rev = res.state === 'check' ? 1 : 0; } else x.err = err; },
  honor(h) { const l = this.lg; h.forEach(k => { if (!l.items.includes(k)) { l.items.push(k); Store.me.coins += k.startsWith('mvp') ? 300 : 500; } }); },
  /* ── 대항전 화면 ── */
  open(tab = 'play') { if (!Store.me) return UI.profile(); G.quit(); const l = this.lg; this.pickG = 0; this.tab = tab; this.og = l ? l.g % 3 + 1 : 0; if (this.og === this.lastOg && l) this.og = this.og % 3 + 1 === l.g ? this.og : this.og % 3 + 1; UI.show('league'); Stage.team(this.g, 0); this.sync(); },
  draw() {
    if (UI.cur !== 'league') return; const l = this.lg, T = $('lgTabs'), B = $('lgBody'), n = $('lgNet'); n.textContent = { off: '서버 미연결', wait: '서버 확인 중', on: this.joined ? `${l.nick} · 연결됨` : '서버 연결됨', err: '서버 연결 실패' }[this.net]; n.dataset.s = this.net; T.innerHTML = B.innerHTML = ''; B.className = this.tab; T.hidden = !l; $('league').dataset.g = this.g || '';
    if (!l) return this.drawPick(B); [['play', '경기'], ['rank', '랭킹'], ['hall', '명예의 전당'], ['rew', '보상'], ['how', '규칙']].forEach(([k, t]) => { const b = btn('', t, () => { this.tab = k; this.draw(); }); b.setAttribute('aria-pressed', k === this.tab); T.append(b); }); B.scrollTop = 0; this['d_' + this.tab](B);
  },
  drawPick(B) {
    B.className = 'pick'; B.append(el('p', 'lead', '어느 학년을 대표할까요?')); const w = el('div', 'gsel'); [1, 2, 3].forEach(g => { const b = btn('gc', null, () => { this.pickG = g; Stage.team(g, 0); this.draw(); }); b.dataset.g = g; b.setAttribute('aria-pressed', this.pickG === g); b.innerHTML = uniEl(g) + crest(g); b.append(el('b', '', TEAMC[g].n), el('small', '', ['', '해부학 · 생리학 · 기초 운동학', '기능해부학 · 임상운동학 · 평가', '임상추론 · 질환별 물리치료'][g])); w.append(b); }); B.append(w);
    const go = btn('main', this.pickG ? `${this.pickG}학년으로 시작하기` : '학년을 골라 주세요', () => { const g = this.pickG; Store.me.lg = fixLg({ g, sea: LGC.season(LGC.week(Date.now())) }); this.pickG = 0; Store.save(); Snd.rare(); this.open(); }); go.disabled = !this.pickG; B.append(go, el('p', 'fine', '첫 경기를 하면 이번 학기 동안 학년을 바꿀 수 없어요.'));
  },
  rows(a) { const d = el('dl', 'rec'); a.forEach(([k, v]) => { const e = el('div'); e.append(el('dt', '', k), el('dd', '', String(v))); d.append(e); }); return d; },
  mine() { const l = this.lg, w = LGC.week(Date.now()), a = l.games.filter(x => x.w === w && x.sc); return { a, score: LGC.player(a.map(x => x.sc.total)) }; },
  d_play(B) {
    const l = this.lg, t = l.tot, me = this.mine(), h = el('div', 'pcard' + (l.items.includes('border') ? ' gold' : '')); h.dataset.g = l.g; h.innerHTML = uniEl(l.g, 'pu') + crest(l.g); const i = el('div'); i.append(el('small', '', gName(l.g)), el('b', '', this.joined ? l.nick : Store.me.name)); const ti = this.title(); if (ti) i.append(el('em', '', ti)); i.append(el('span', '', t.g ? `${t.g}경기 ${t.w}승 ${t.d}무 ${t.g - t.w - t.d}패 · 이번 주 ${me.score}점` : '첫 경기를 시작해 보세요')); h.append(i); if (l.items.some(x => x.startsWith('cham'))) { const p = el('span', 'patch', '우승 패치'); h.append(p); } B.append(h);
    B.append(el('h3', '', '상대 학년')); const w = el('div', 'osel'); [1, 2, 3].filter(g => g !== l.g).forEach(g => { const b = btn('opc', null, () => { this.og = g; this.draw(); }); b.dataset.g = g; b.setAttribute('aria-pressed', this.og === g); b.innerHTML = crest(g); const d = el('div'); d.append(el('b', '', gName(g)), el('span', 'ai', 'AI 상대')); b.append(d); w.append(b); }); B.append(w);
    const go = btn('main play', l.pend.length > 4 ? '보내지 못한 경기가 있어요' : `${l.g}학년 대 ${this.og}학년 경기 시작`, () => this.start()); this.goB = go; B.append(go);
    B.append(el('p', 'note', this.joined ? `이 경기는 ${l.g}학년 점수에 들어가요. 하루 10경기까지예요.` : this.net === 'on' ? '참가 등록을 하면 내 점수가 학년 점수에 들어가요.' : '아직 학년 점수에는 들어가지 않고, 이 기기에만 기록돼요.')); if (this.net === 'on' && !this.joined) B.append(btn('sub', '참가 등록 · 로그인', () => this.join()));
    if (this.net === 'err') B.append(btn('sub', '서버에 다시 연결하기', () => this.sync())); if (l.pend.length) B.append(el('p', 'note', `아직 서버에 보내지 못한 경기 ${l.pend.length}개는 연결되면 자동으로 보내요.`));
    const lg = l.games.slice(-6).reverse(); if (lg.length) { B.append(el('h3', '', '내 최근 대항전')); const u = el('ul', 'recs'); lg.forEach(x => { const li = el('li', x.r === 'w' ? 'w' : ''), D = new Date(x.at); li.append(el('b', '', `${D.getMonth() + 1}/${D.getDate()} ${x.og}학년 AI ${{ w: '승', d: '무', l: '패', x: '중단' }[x.r]}`), el('span', '', `${x.runs}:${x.opp}${x.sc ? ` · ${x.sc.total}점` : ''} · ${x.sent ? (x.rev ? '확인 대기' : '반영됨') : x.err ? '반영 안 됨: ' + x.err : '이 기기 기록'}`)); u.append(li); }); B.append(u); }
  },
  title() { const l = this.lg; return l.items.some(x => x.startsWith('mvp')) ? '주간 MVP' : ''; },
  /* 연결 안 됨: 순위 자리에 이유만 보여줌 */
  noRank(B, what) { const d = el('div', 'nosrv'); d.append(el('b', '', this.net === 'wait' ? '서버에서 불러오고 있어요' : `${what} 아직 볼 수 없어요`)); if (this.net !== 'wait') d.append(el('p', '', this.net === 'off' ? '랭킹 서버가 연결되지 않았어요. 서버를 연결하면 실제 참가자의 기록만 여기에 나와요.' : this.msg || '서버에 연결하지 못했어요.')); if (this.net === 'err') d.append(btn('sub', '다시 연결하기', () => this.sync())); B.append(d); },
  d_rank(B) {
    if (this.board && this.net === 'on') {
      const P = this.board[this.per]; const s = el('div', 'seg'); [['week', '이번 주'], ['month', '이번 달'], ['season', '시즌']].forEach(([k, n]) => { const b = btn('', n, () => { this.per = k; this.draw(); }); b.setAttribute('aria-pressed', this.per === k); s.append(b); }); B.append(s, el('p', 'note', `${P.name} · 참가자 ${P.grades.reduce((a, g) => a + g.n, 0)}명 · ${new Date(this.board.at).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })} 기준`));
      if (!P.players.length) B.append(el('div', 'nosrv', '아직 끝난 경기가 없어요. 첫 경기의 주인공이 되어 보세요!')); else {
        const u = el('ol', 'gr'); P.grades.forEach(x => { const li = el('li'); li.dataset.g = x.g; const no = x.n < 1; li.append(el('i', 'rk', no ? '-' : String(x.rank))); const c = el('span', 'cw'); c.innerHTML = crest(x.g); const d = el('div'); d.append(el('b', '', gName(x.g)), el('span', '', no ? '아직 참가자가 없어요' : `평균 ${x.avg} · 참여 ${x.n}/${x.roster || '?'}명 · 정답률 ${x.acc}% · 승률 ${x.win}%`), el('span', '', no ? '' : `홈런 ${x.hr} · 역전승 ${x.cb} · 최장 연속 정답 ${x.st}`)); li.append(c, d, el('strong', '', no ? '-' : this.per === 'week' ? String(x.total) : `${x.pts}점`)); u.append(li); }); B.append(u);
        if (this.per !== 'week') B.append(el('p', 'note', '승점: 주간 1위 3점, 2위 2점, 3위 1점')); if (P.mvp) { const m = el('div', 'mvp'); m.innerHTML = crest(P.mvp.g); const d = el('div'); d.append(el('small', '', this.per === 'week' ? '현재 주간 MVP 후보' : 'MVP 후보'), el('b', '', P.mvp.nick), el('span', '', `${P.mvp.score}점 · ${P.mvp.n}경기`)); m.append(d); B.append(m); }
        const C = { score: ['점수', p => p.score + '점'], acc: ['정답률', p => p.acc + '%'], hr: ['홈런', p => p.hr + '개'], st: ['연속 정답', p => p.st + '개'], cb: ['역전승', p => p.cb + '회'] }; B.append(el('h3', '', '개인 랭킹')); const g = el('div', 'chips'); Object.keys(C).forEach(k => { const b = btn('', C[k][0], () => { this.cat = k; this.draw(); }); b.setAttribute('aria-pressed', k === this.cat); g.append(b); }); B.append(g); const o = el('ol', 'prk'); P.players.slice().sort((a, b) => b[this.cat] - a[this.cat] || b.score - a.score).slice(0, 20).forEach((p, i) => { const li = el('li', p.me ? 'me' : ''); li.dataset.g = p.g; li.append(el('i', 'rk', String(i + 1)), el('b', '', p.nick), el('span', '', `${p.g}학년 · ${p.n}경기`), el('strong', '', C[this.cat][1](p))); o.append(li); }); B.append(o);
      }
    } else this.noRank(B, '학년 순위를');
    const l = this.lg, t = l.tot, me = this.mine(); B.append(el('h3', '', '내 기록 (이 기기)')); B.append(t.g ? this.rows([['이번 주 점수', me.a.length ? me.score + '점' : '-'], ['승률', Math.round(t.w / t.g * 100) + '%'], ['정답률', t.n ? Math.round(t.ok / t.n * 100) + '%' : '-'], ['홈런', t.hr + '개'], ['역전승', t.cb + '회'], ['최장 연속 정답', t.st + '개']]) : el('p', 'none', '대항전을 한 경기 하면 여기에 쌓여요.'));
  },
  d_hall(B) {
    if (!(this.board && this.net === 'on')) return this.noRank(B, '명예의 전당을'); const H = this.board.hall; if (!H.length) { B.append(el('div', 'nosrv', '아직 끝난 주간 리그가 없어요. 첫 주가 끝나면 우승 학년과 MVP가 기록돼요.')); return; }
    [['season', '시즌 챔피언'], ['month', '월간 챔피언십'], ['week', '주간 리그']].forEach(([k, n]) => { const a = H.filter(x => x.k === k); if (!a.length) return; B.append(el('h3', '', n)); const u = el('ul', 'hall'); a.forEach(x => { const li = el('li'); if (x.g) { li.dataset.g = x.g; li.innerHTML = crest(x.g); } const d = el('div'); d.append(el('small', '', x.name), el('b', '', x.g ? `${gName(x.g)} 우승` : '우승 없음'), el('span', '', [x.g ? '' : '두 학년 이상, 학년마다 3명 이상 참가해야 우승을 정해요', x.mvp ? `MVP ${x.mvp.nick} (${x.mvp.g}학년, ${x.mvp.score}점)` : ''].filter(Boolean).join(' · '))); li.append(d); if (x.g && k !== 'week') li.append(btn('sub', '우승 장면', () => this.champ(x))); u.append(li); }); B.append(u); });
  },
  d_rew(B) {
    const l = this.lg; B.append(el('h3', '', '경기 보상')); const u = el('ul', 'ach rw'), trophy = c => `<svg viewBox="0 0 48 44"><path d="M12 8H4c0 9 4 13 11 14M36 8h8c0 9-4 13-11 14" fill="none" stroke="${c}" stroke-width="3"/><path d="M12 3h24c0 15-3 24-12 26C15 27 12 18 12 3zM22 29h4v6h-4zM15 36h18v5H15z" fill="${c}"/></svg>`; LGBADGE.forEach(a => { const [v, g] = a.f(l.tot), ok = l.items.includes(a.id), li = el('li', ok ? 'ok' : ''), p = el('span', 'pic'); if (a.bat) { const im = el('img'); im.src = UI.thumbs[a.bat]; im.alt = ''; p.append(im); } else if (a.id === 'border') p.innerHTML = '<i class="bd"></i>'; else p.innerHTML = trophy(a.c); li.append(p, el('b', '', a.n), el('span', '', a.d), el('em', '', ok ? '획득' : `${Math.min(v, g)} / ${g}`)); u.append(li); }); B.append(u);
    B.append(el('h3', '', '리그 보상')); const w = el('ul', 'ach rw'); [['mvp', '주간 MVP 칭호', '한 주 동안 3경기 이상 하고 개인 점수 1위', 300], ['cham', '우승 기념 유니폼 패치', '월간 또는 시즌 우승 학년의 참가자', 500]].forEach(([k, n, d, c]) => { const c1 = l.items.filter(x => x.startsWith(k)).length, li = el('li', c1 ? 'ok' : ''), p = el('span', 'pic'); p.innerHTML = k === 'mvp' ? trophy('#ffcf62') : crest(l.g); li.append(p, el('b', '', n), el('span', '', `${d} · ${c}코인`), el('em', '', c1 ? `${c1}회` : this.joined ? '도전 중' : '서버 연결 후')); w.append(li); }); B.append(w, el('p', 'fine', '경기 코인: 승리 60, 무승부 30, 역전승 30, 끝내기 30, 만루홈런 40. 모두 게임 안에서만 쓰는 보상이에요.'));
  },
  d_how(B) {
    const n = g => QIDS.filter(i => LGC.inPool(g, BANK.questions[i])).length, S = (t, a) => { B.append(el('h3', '', t)); const u = el('ul', 'how'); a.forEach(x => u.append(el('li', '', x))); B.append(u); };
    S('경기', ['2이닝이고 상대 AI가 먼저 공격해요. 우리는 마지막에 따라잡아요.', '안타를 쳐도 15초 안에 문제를 맞혀야 한 베이스씩 가요.', '2회말에 처음 앞서면 그 순간 끝내기 승리예요. 홈런은 홈까지 도전할 수 있어요.', '상대는 실제 학생이 아니라 AI예요.']);
    S('경기 점수 (100점)', ['학습 60점: 문제 난이도로 계산한 예상 정답률과 비교해요. 어려운 문제가 많은 학년도 불리하지 않아요.', '득점 25점: 문제가 어려울수록 목표 득점이 낮아져요. 목표를 채우면 만점이에요.', '승리 15점(무승부 7.5점). 상대 AI의 세기는 내 최근 득점에 맞춰져요.', '추가 점수: 연속 정답 2 또는 4(보통 5연속·10연속부터, 문제가 어려우면 더 적게), 만루홈런 3, 역전승 2, 끝내기 1. 합계는 100점까지예요.']);
    S('학년 점수', ['참가자 평균 점수 80%와 참여율 20%를 더해요. 단순 합계가 아니라서 인원이 많다고 유리하지 않아요.', '개인 점수는 경기 평균이고, 경기 수가 적으면 50점 쪽으로 조정돼요.', '월간과 시즌은 주간 순위 승점(3·2·1점)으로 정해요.']);
    S('학년별 문제', [`1학년 ${n(1)}문제: 해부학, 신경생리, 기초 운동학`, `2학년 ${n(2)}문제: 기능해부학, 임상운동학, 평가`, `3학년 ${n(3)}문제: 임상추론, 질환별 물리치료, 전 범위 심화`, '문제는 AI가 공개 자료와 대조했고 교수 검수는 받지 않았어요. 학년 배정도 실제 교육과정과 맞는지 확인이 필요해요.']);
    S('개인정보', ['서버에는 별명, 학년, 경기 기록만 저장해요. 이름과 학번은 보내지 않아요.', '탈퇴하면 별명과 비밀번호가 바로 지워져요.']); const l = this.lg; if (this.joined) B.append(btn('sub', '학년 변경 신청', () => this.chg()), btn('sub', '로그아웃', () => { l.tok = ''; Store.save(); this.draw(); }), btn('sub', '대항전 탈퇴', () => this.leave())); else if (!l.tot.g || l.sea !== LGC.season(LGC.week(Date.now()))) B.append(btn('sub', '학년 다시 고르기', () => { Store.me.lg = l.tot.g ? l : null; if (l.tot.g) this.regrade(); else { Store.save(); this.open(); } })); else B.append(el('p', 'fine', '학년은 다음 학기에 다시 고를 수 있어요.'));
  },
  regrade() { const l = this.lg; UI.modal(s => { UI.head(s, '새 학기 학년', () => UI.close()); [1, 2, 3].forEach(g => s.append(btn(g === l.g ? 'main' : 'sub', gName(g), () => { l.g = g; l.sea = LGC.season(LGC.week(Date.now())); Store.save(); UI.close(); this.open(); }))); }, () => UI.close()); },
  netInfo() { UI.modal(s => { UI.head(s, '랭킹 서버', () => UI.close()); s.append(el('p', '', { off: '아직 서버가 연결되지 않았어요. 경기는 할 수 있고, 기록은 이 기기에만 저장돼요. 학년 순위와 MVP는 서버를 연결한 뒤부터 나와요.', wait: '서버를 확인하고 있어요.', on: this.joined ? '참가 등록이 끝났어요. 경기 결과가 학년 점수에 들어가요.' : '서버가 연결됐어요. 참가 등록을 하면 학년 점수에 들어가요.', err: '서버에 연결하지 못했어요. 이 화면이 외부 접속을 막는 곳이거나 인터넷이 끊겼을 수 있어요. 기록은 이 기기에 남아요.' }[this.net])); if (this.net === 'on' && !this.joined && this.lg) s.append(btn('main', '참가 등록 · 로그인', () => this.join())); if (this.net === 'err') s.append(btn('main', '다시 연결하기', () => { UI.close(); this.sync(); })); }, () => UI.close()); },
  field(f, id, t, o = {}) { const l = el('label', '', t), i = el('input'); l.htmlFor = i.id = id; i.autocomplete = 'off'; Object.assign(i, o); f.append(l, i); return i; },
  join(neu = true) {
    const l = this.lg; UI.modal(s => {
      UI.head(s, neu ? '대항전 참가 등록' : '대항전 로그인', () => UI.close()); const f = el('div'), n = this.field(f, 'jN', '별명 (한글·영문·숫자 2~10자, 모두에게 보여요)', { maxLength: 10, value: l.nick }), c = neu ? this.field(f, 'jC', `${l.g}학년 참가 코드 (과대표나 운영자에게 받아요)`, { maxLength: 12 }) : null, p = this.field(f, 'jP', '비밀번호 (숫자 6자리)', { maxLength: 6, type: 'password', inputMode: 'numeric' }), e = el('p', 'err');
      const go = btn('main', neu ? '등록하기' : '로그인', async () => { if (!/^[가-힣A-Za-z0-9]{2,10}$/.test(n.value.trim())) { e.textContent = '별명은 한글, 영문, 숫자 2~10자로 써 주세요.'; return; } if (!/^\d{6}$/.test(p.value)) { e.textContent = '비밀번호는 숫자 6자리예요.'; return; } go.disabled = true; e.textContent = '확인하고 있어요.'; try { const r = await this.call(neu ? 'join' : 'login', { nick: n.value.trim(), pin: p.value, g: l.g, code: c ? c.value.trim() : '' }); Object.assign(l, { tok: r.tok, nick: r.nick, url: this.url, g: r.g }); Store.save(); UI.close(); Stage.team(l.g, 0); if (this.og === l.g) this.og = l.g % 3 + 1; this.sync(); } catch (x) { e.textContent = x.message; go.disabled = false; } });
      s.append(f, e, go, btn('sub', neu ? '이미 등록했어요' : '처음 등록해요', () => this.join(!neu)), el('p', 'fine', '이름과 학번은 받지 않아요. 다른 곳에서 쓰는 비밀번호는 쓰지 마세요.'));
    }, () => UI.close());
  },
  chg() { const l = this.lg; UI.modal(s => { UI.head(s, '학년 변경 신청', () => UI.close()); const e = el('p', 'err'); s.append(el('p', '', '운영자가 승인하면 바뀌어요. 이미 한 경기는 원래 학년 기록으로 남아요.')); [1, 2, 3].filter(g => g !== l.g).forEach(g => s.append(btn('sub', `${gName(g)}로 신청`, async () => { try { await this.call('chg', { g }); e.textContent = '신청했어요. 승인을 기다려 주세요.'; } catch (x) { e.textContent = x.message; } }))); s.append(e); }, () => UI.close()); },
  leave() { const l = this.lg; UI.modal(s => { UI.head(s, '대항전 탈퇴', () => UI.close()); const e = el('p', 'err'); s.append(el('p', '', '별명과 비밀번호가 서버에서 바로 지워지고 되돌릴 수 없어요. 경기 숫자 기록은 이름 없이 학년 통계에만 남아요.'), btn('main', '탈퇴하기', async () => { try { await this.call('leave'); l.tok = l.nick = ''; l.pend = []; Store.save(); UI.close(); this.sync(); } catch (x) { e.textContent = x.message; } }), e); }, () => UI.close()); },
  /* ── 경기 ── */
  async start() {
    if (this.busy) return; const l = this.lg, og = this.og; let M = null; this.lastOg = og;
    if (this.joined) { this.busy = true; this.goB.disabled = true; this.goB.textContent = '경기를 준비하고 있어요'; try { M = await this.call('start', { og }); } catch (e) { this.busy = false; this.draw(); if (!this.joined) return this.join(false); UI.modal(s => { UI.head(s, '학년 점수에 넣을 수 없어요', () => UI.close()); s.append(el('p', '', e.message), btn('main', '이 기기 기록으로 경기하기', () => { UI.close(); this.begin(og, null); }), btn('sub', '돌아가기', () => UI.close())); }, () => UI.close()); return; } this.busy = false; if (UI.cur !== 'league') return; }
    this.begin(og, M);
  },
  begin(og, M) { const l = this.lg, o = M || LGC.opp(l.avg), r = G.R = Rules.create('learn', null, o.opp); r.oppBy = o.oppBy.slice(); r.lg = { g: l.g, og, mid: M ? M.mid : '', log: [] }; G.tuto = Store.me.stats.games === 0; G.begin(); },
  pool(g, b, used) { const all = QIDS.filter(i => LGC.inPool(g, BANK.questions[i])), left = all.filter(i => !used.has(i)), T = [0, 1.2, 2, 2.6, 3.2][b], d = i => Math.abs(BANK.questions[i].lv - T), a = (left.length ? left : all).slice().sort((x, y) => d(x) - d(y)), k = a.length > 8 ? d(a[7]) : 9; return a.filter(i => d(i) <= k); },
  skin(l) { const s = $('sb').style, c = document.body; c.dataset.lg = l ? l.g : ''; if (!l) return; s.setProperty('--ta', TEAMC[l.g].c); s.setProperty('--tb', TEAMC[l.og].c); },
  /* 역전·끝내기 연출 */
  turn(r, hr, on, slam) { const w = Rules.walk(r) && (r.tier < 4 || r.base === 4); if (!w && !(on > 0)) return; UI.shout(w ? (hr ? '끝내기 홈런!' : '끝내기!') : '역전!', true); if (w) { Snd.cheer(2.4); Snd.slam(); } this.cue(r.lg.g); const f = $('flash'); f.style.setProperty('--fc', TEAMC[r.lg.g].l); },
  cue(g) { TEAMC[g].cue.forEach((f, i) => { Snd.tone(f, .3, 'square', .06, f, i * .14); Snd.tone(f / 2, .3, 'triangle', .16, f / 2, i * .14); }); [.55, .8, 1.05, 1.17, 1.3].forEach(t => Snd.hiss(.06, 1500, .8, .4, 900, .002, t)); },
  /* ── VS 입장 ── */
  VST: () => calm() ? 2.8 : 7, shot: t => calm() ? 3 : t < 1.35 ? 0 : t < 2.75 ? 1 : t < 4.15 ? 2 : 3,
  vs(l) {
    const v = $('vs'); v.hidden = false; v.innerHTML = ''; v.dataset.k = -1; this.vk = -1; const P = (cls, g, sub) => { const d = el('div', 'vp ' + cls); d.dataset.g = g; d.innerHTML = crest(g); const i = el('div'); i.append(el('small', '', sub), el('b', '', `${g}학년`), el('span', '', TEAMC[g].n)); d.append(i); return d; };
    v.append(P('a', l.g, '우리 학년 대표'), P('b', l.og, 'AI 상대')); const c = el('div', 'vc'), x = el('div', 'vx'); c.innerHTML = crest(l.g, 'ca') + crest(l.og, 'cb'); x.append(el('b', '', 'VS')); c.append(x); const n = el('div', 'vn'); [[l.g, Store.me.lg.nick || Store.me.name], [l.og, 'AI 대표']].forEach(([g, t]) => { const d = el('div'); d.dataset.g = g; d.append(el('b', '', gName(g)), el('span', '', t)); n.append(d); }); v.append(c, n, el('p', 'sk', '화면을 누르면 건너뛰어요')); this.lamp = 0;
  },
  vsTick(t) {
    if (!calm()) while (this.lamp < 4 && t > .22 + this.lamp * .26) { this.lamp++; Snd.tone(72, .28, 'sine', .7, 44); Snd.hiss(.12, 2600, 1, .35, 700); } const k = this.shot(t); if (k !== this.vk) { this.vk = k; $('vs').dataset.k = k; if (k === 1 || k === 2) { Snd.hiss(.4, 500, .7, .5, 2200, .03); this.cue(k === 1 ? G.R.lg.g : G.R.lg.og); } if (k === 3) { Snd.hiss(.35, 300, .7, .6, 2400, .1); this.boom = 0; } }
    if (k === 3 && !this.boom && t > (calm() ? .2 : 4.75)) { this.boom = 1; $('vs').classList.add('hit'); Snd.crack(1); Snd.slam(); Snd.cheer(2); G.shake = .6; Stage.sh = calm() ? 0 : .5 * Store.set.shake; }
  },
  vsOff() { const v = $('vs'); v.hidden = true; v.innerHTML = ''; v.classList.remove('hit'); },
  hide() { this.vsOff(); this.cerOff(); this.skin(null); $('oGame').parentNode.classList.remove('lgx'); },
  /* ── 결과: 서버와 같은 계산식으로 다시 확인 ── */
  finish(r, win) {
    const l = this.lg, L = r.lg, at = Date.now(), x = { at, w: LGC.week(at), og: L.og, runs: r.runs, opp: r.opp, r: !r.finished ? 'x' : win ? 'w' : r.runs === r.opp ? 'd' : 'l' }; if (L.mid) x.mid = L.mid; let coins = 0; r.lgs = null; if (!l) return { coins };
    const v = LGC.replay({ g: L.g, og: L.og, opp: r.opp, oppBy: oppBy(r) }, L.log, this.bank);
    if (r.finished && !v.err && v.r.runs === r.runs) { const s = LGC.score(v), t = l.tot; x.sc = s; r.lgs = { s, v }; coins = (v.win ? 60 : v.draw ? 30 : 0) + (v.comeback ? 30 : 0) + (v.walk ? 30 : 0) + (v.slam ? 40 : 0); t.g++; if (v.win) t.w++; if (v.draw) t.d++; t.n += v.n; t.ok += v.ok; t.hr += v.hr; if (v.comeback) t.cb++; if (v.walk) t.wk++; t.gs += v.slam; t.st = Math.max(t.st, v.streak); l.avg = l.avg ? l.avg * .6 + r.runs * .4 : r.runs; if (L.mid) { l.pend.push({ mid: L.mid, log: L.log }); } } else if (r.finished) { console.warn('league replay', v.err || v.r.runs); x.err = '기록 확인 실패'; }
    l.games.push(x); l.games = l.games.slice(-60); r.lgNew = LGBADGE.filter(a => { const [p, q] = a.f(l.tot); if (l.items.includes(a.id) || p < q) return false; l.items.push(a.id); if (a.bat && !Store.me.bats.includes(a.bat)) Store.me.bats.push(a.bat); return true; }); return { coins };
  },
  result(r, win) {
    const L = r.lg, S = r.lgs, v = S && S.v; $('oT').textContent = !r.finished ? '경기 중단' : win ? `${L.g}학년 승리!` : r.runs === r.opp ? '무승부' : `${L.og}학년 AI 승리`; $('oL').textContent = `${L.g}학년 : ${L.og}학년 AI`; $('oSub').textContent = S ? `대항전 점수 ${S.s.total}점` : '끝까지 하지 않은 경기는 점수에 들어가지 않아요'; const X = $('oX'); r.lgNew.forEach(a => X.append(el('li', '', `대항전 보상: ${a.n}`))); if (S && (v.comeback || v.walk)) X.append(el('li', '', [v.walk ? (v.walk === 2 ? '끝내기 홈런' : '끝내기') : '', v.comeback ? '역전승' : ''].filter(Boolean).join(' · ')));
    const st = el('p', 'lgst', S ? (L.mid ? '학년 점수에 보내고 있어요' : '서버에 연결되지 않아 이 기기에만 기록했어요') : ''); if (S) { $('oGame').prepend(this.rows([['학습 (60점)', S.s.know], [`득점 (목표 ${S.s.goal}점)`, S.s.run], ['승리 (15점)', S.s.win], ['추가 점수', S.s.bonus]])); $('oGame').prepend(st); }
    if (S && L.mid) this.send(st); if (win && r.finished) this.ceremony(r, v);
  },
  async send(st) { const l = this.lg; try { while (l.pend.length) { const p = l.pend[0]; try { const R = await this.call('submit', { mid: p.mid, log: p.log }); this.applied(p.mid, R); st.textContent = R.state === 'check' ? '운영자 확인 뒤 학년 점수에 들어가요' : `학년 점수에 반영됐어요 (${R.score.total}점)`; } catch (e) { if (!e.srv) throw e; this.applied(p.mid, null, e.message); st.textContent = '반영되지 않았어요: ' + e.message; } l.pend.shift(); Store.save(); } } catch (e) { st.textContent = '서버에 연결하지 못해 보관했어요. 다음에 자동으로 보내요'; Store.save(); } },
  ceremony(r, v) { const g = r.lg.g, c = $('cer'); c.innerHTML = crest(g); c.dataset.g = g; c.append(el('b', '', `${g}학년 승리!`), el('span', '', TEAMC[g].ch), el('small', '', v && v.walk ? (v.walk === 2 ? '끝내기 홈런으로 이겼어요' : '끝내기로 이겼어요') : v && v.comeback ? '역전승이에요' : `${r.runs} : ${r.opp}`)); c.hidden = false; $('over').classList.add('wait'); this.cue(g); Snd.cheer(2); clearTimeout(this.ct); this.ct = setTimeout(() => this.cerOff(), calm() ? 1600 : 3600); },
  cerOff() { clearTimeout(this.ct); $('cer').hidden = true; $('over').classList.remove('wait'); },
  /* ── 시즌 우승 화면: 서버가 확정한 우승만 ── */
  seasonEnd() { const l = this.lg, s = this.board && this.net === 'on' && this.board.hall.find(x => x.k === 'season' && x.g); if (!s || !l || l.seen === s.name || UI.cur !== 'league' || $('modal').classList.contains('on')) return; l.seen = s.name; Store.save(); this.champ(s); },
  champ(x) { this.cg = x.g; Stage.team(x.g, 0); UI.show('champ'); const B = $('chB'); B.dataset.g = x.g; B.innerHTML = '<div class="flag">' + crest(x.g) + '</div>'; const d = el('div', 'ct'); d.append(el('small', '', x.name + (x.k === 'season' ? ' 시즌' : '') + ' 챔피언'), el('b', '', gName(x.g)), el('span', '', TEAMC[x.g].ch)); if (x.mvp) d.append(el('p', '', `MVP ${x.mvp.nick} · ${x.mvp.score}점`)); if (x.pts) d.append(el('p', '', `승점 ${x.pts}점`)); d.append(btn('main', '계속하기', () => this.open('hall'))); B.append(d); Snd.slam(); Snd.cheer(2); this.cue(x.g); }
};
/* VS 무대 */
Object.assign(Stage, {
  tC: { value: new THREE.Vector4() },
  initVs(T, grp, back) {
    const s = this.sV = new THREE.Scene(), V = this.V = { s }; V.u = { asp: { value: 1.7 }, li: { value: new THREE.Vector4() }, sp: { value: 0 }, pt: { value: 0 }, ca: { value: new THREE.Color() }, cb: { value: new THREE.Color() }, sm: { value: 0 }, fu: { value: 0 } };
    V.back = this.layer(grp(s), [0, 0, 1, 1], -10, `uniform float asp,sp,pt,sm,fu;uniform vec4 li;uniform vec3 ca,cb;
      float lamp(vec2 a,vec2 c,float on,out float g){vec2 d=a-c;vec2 k=d/vec2(.021,.021);vec2 id=floor(k+vec2(2.5,1.5));vec2 f=fract(k+vec2(2.5,1.5))-.5;float in1=step(0.,id.x)*step(id.x,4.)*step(0.,id.y)*step(id.y,2.);g=on*(exp(-length(d*vec2(1.,1.35))/.10)+.45*exp(-abs(d.y)/.012)*exp(-abs(d.x)/.3));return in1*exp(-dot(f,f)*22.)*on*1.4;}
      void main(){vec2 a=vec2(q.x*asp,q.y);float ta=1.5;vec2 u=asp>ta?vec2(q.x,(q.y-.5)*ta/asp+.42):vec2((q.x-.5)*asp/ta+.55,q.y);vec3 c=texture2D(tex,vec2(u.x,1.-u.y)).rgb;float al=dot(li,vec4(.25));c*=mix(.10,.92,al)*mix(1.,.72,sp);
      float side=pt>.5?(.5-q.y)*1.+(q.x-.5)*-.22:(q.x-.5)*asp*1.+(q.y-.5)*.34;if(pt>.5)side=-side*-1.;float me=step(side,0.);vec3 tc=mix(cb,ca,me);float w=abs(side);float st=pow(n1((a.x*.9+a.y*(me>.5?1.:-1.))*16.+t*(me>.5?2.2:-2.2)),6.)+.6*pow(n1((a.x+a.y*(me>.5?1.2:-1.2))*34.+t*(me>.5?3.6:-3.6)),9.);float fl=clamp(sp,0.,1.);c=mix(c,c*.35+tc*(.42+.5*st)*(1.1-.7*q.y),fl*.86);
      c+=fl*vec3(1.,.82,.45)*(exp(-w/.006)*1.3+exp(-w/.045)*(.55+.25*sin(t*17.+q.y*30.))+sm*exp(-w/.25)*1.2);
      if(fu>.5){vec3 k=fu>1.5?cb:ca;float s2=pow(n1((a.x*.8+a.y*(fu>1.5?1.:-1.))*13.+t*(fu>1.5?1.8:-1.8)),6.);c=mix(c,c*.5+k*(.55+.7*s2)*(1.15-.7*q.y),.82);}float px=pt>.5?.13:.12;float yy=pt>.5?.07:.10;float g0,g1,g2,g3;float L=lamp(a,vec2(asp*px,yy),li.x,g0)+lamp(a,vec2(asp*(px+.25),yy-.025),li.y,g1)+lamp(a,vec2(asp*(1.-px-.25),yy-.025),li.z,g2)+lamp(a,vec2(asp*(1.-px),yy),li.w,g3);c+=(L*vec3(1.,.97,.9)+(g0+g1+g2+g3)*vec3(.62,.66,.85)*.6);c*=1.-.35*S(.55,1.05,q.y);gl_FragColor=vec4(c,1.);}`, { ...T('so_bg'), ...V.u }, { solid: true });
    V.f = this.mkUni(T, grp, s);
    V.sp = this.sparks(s, 160, 8); const u = this.sU = new THREE.Scene(), U = this.U = { s: u }; U.back = back(u); U.f = this.mkUni(T, grp, u); U.sp = this.sparks(u, 90, 8);
  },
  /* 학년별 청암 유니폼 전신 (몸 / 묶은 머리 분리, 숨쉬기와 바람) */
  mkUni(T, grp, s) {
    const f = {}; [1, 2, 3].forEach(g => { const o = f[g] = grp(s); o.visible = false; o.u = { fade: { value: new THREE.Vector2(9e3, 9e4) }, rc: { value: new THREE.Color(...TEAMC[g].t) }, gu: { value: 1 } };
      const mv = 'float br=.5-.5*cos(t*1.9);float up=smoothstep(2500.,700.,q.y);P.x+=up*5.*sin(t*.85)*gu;float ch=exp(-pow((q.y-900.)/170.,2.));P.x+=ch*(q.x-630.)*.010*br*gu;P.y-=smoothstep(1300.,820.,q.y)*4.5*br*gu;';
      const fs = 'uniform vec3 rc;uniform vec2 fade;void main(){vec4 c=T(q);float e=S(1500.,380.,q.y);c.rgb+=c.a*rc*(.05+.10*e*(.6+.4*sin(t*1.3)));gl_FragColor=c*op*(1.-S(fade.x,fade.y,q.y));}';
      o.hair = this.layer(o, BOX2['uni' + g + '_h'], 1.9, fs, { ...T('uni' + g + '_h'), ...o.u }, { sx: 26, sy: 30, vd: 'uniform float gu;', vs: mv + 'float d=distance(q,vec2(735.,590.));float w=smoothstep(25.,230.,d);float r=d*.017;P+=w*gu*vec2(8.*sin(t*2.1-r*1.5)+4.*sin(t*4.7-r*2.6),13.*sin(t*2.5-r*1.7)+5.*sin(t*5.3-r*3.));' });
      o.body = this.layer(o, BOX2['uni' + g], 2, fs, { ...T('uni' + g), ...o.u }, { sx: 14, sy: 50, vd: 'uniform float gu;', vs: mv + 'float lk=smoothstep(505.,470.,q.x)*smoothstep(560.,680.,q.y)*smoothstep(760.,720.,q.y);P.x+=lk*5.*sin(t*2.3+q.y*.02)*gu;' }); }); return f;
  },
  put(o, s, cx, top, f0 = 9e3, f1 = 9e4) { o.visible = true; o.scale.set(s, s, 1); o.position.set(cx - 628 * s, -(top - 372 * s), 0); o.u.fade.value.set(f0, f1); o.u.gu.value = calm() ? .3 : 1; },
  /* 대항전 화면·우승 화면의 학년 대표 */
  uUni(dt, nw) {
    const U = this.U, ch = UI.cur === 'champ', g = ch ? LG.cg : LG.g, w = innerWidth, h = innerHeight, port = w < h, W = port ? 900 : 900 * w / h, H = port ? 900 * h / w : 900; if (nw) U.sp.clear(); if (nw || this.ug !== g) { this.ug = g; this.uT = 0; } this.uT += dt; this.fvs = [W, H]; this.port = port; this.fit('uni'); this.full(U.back); [1, 2, 3].forEach(k => { U.f[k].visible = false; });
    const e = calm() ? 1 : 1 - Math.pow(1 - clamp(this.uT / .55, 0, 1), 3), o = U.f[g]; if (ch) port ? this.put(o, .82, W * .5, 150 + 60 * (1 - e), 1250, 1500) : this.put(o, .80, W * .27 - 120 * (1 - e), 60); else this.put(o, .90, W * .815 + 160 * (1 - e), 62); [o.hair, o.body].forEach(m => { m.material.uniforms.op.value = clamp(this.uT / .25, 0, 1); });
    const b = U.back.material.uniforms; b.asp.value = w / h; b.pu.value = lerp(b.pu.value, 1, .1); b.tint.value.lerp(new THREE.Color(...TEAMC[g].t), 1 - Math.exp(-dt * 8)); const F = ch ? TEAMC[g].fx : [0xffb46b, 0xb79cff]; if (Math.random() < (calm() ? .04 : ch ? .7 : .14)) U.sp.add(rnd(W), ch ? -10 : H + 10, rnd(-50, 50), ch ? rnd(120, 300) : rnd(-140, -50), rnd(6, ch ? 20 : 12), rnd(2.4, 4.5), pick(F), 0, 0); U.sp.sc.value = this.k; U.sp.tick(dt);
  },
  uVs(dt, nw) {
    const V = this.V, k = this.vk, x = this.vt, L = G.R.lg, c = calm(), port = innerWidth < innerHeight, w = innerWidth, h = innerHeight; if (nw && k !== 3) V.sp.clear(); if (nw && k === 0) V.sp.clear(); this.port = port; const W = port ? 900 : 900 * w / h, H = port ? 900 * h / w : 900; this.fvs = [W, H]; this.zoom = c ? 1 : k === 0 ? 1.1 - .06 * G.t : k === 2 ? 1.1 - x * .05 : 1.05 - .05 * smooth(x / .5) + .012 * Math.max(0, x - .6); this.fit('vs'); this.full(V.back);
    const u = V.u; u.asp.value = w / h; u.pt.value = port ? 1 : 0; u.ca.value.set(...TEAMC[L.g].t); u.cb.value.set(...TEAMC[L.og].t); const on = i => k ? 1 : clamp((G.t - .22 - i * .26) / .05, 0, 1) * (G.t - .22 - i * .26 < .16 ? .65 + .35 * Math.sin(G.t * 120) : 1); u.li.value.set(on(0), on(1), on(2), on(3)).multiplyScalar(k === 3 ? .8 : k === 2 ? .35 : 1); const e = 1 - Math.pow(1 - clamp(x / .55, 0, 1), 3); u.sp.value = k === 3 ? e : 0; u.fu.value = k === 1 ? 1 : k === 2 ? 2 : 0; const hit = k === 3 && LG.boom ? (this.bt2 = (this.bt2 || 0) + dt) : (this.bt2 = 0); u.sm.value = hit ? Math.exp(-hit * 3.2) : 0;
    [1, 2, 3].forEach(g => { V.f[g].visible = false; }); const me = V.f[L.g], op = V.f[L.og], pan = c ? 1 : 1 - Math.pow(1 - clamp(x / 1.05, 0, 1), 3), dr = c ? 0 : x;   // 허리에서 얼굴로 올라가는 카메라
    if (k === 1 || k === 2) { const o = k === 1 ? me : op, s = port ? 1.22 : 1.06, tp = (port ? H * .10 : 46) - (1 - pan) * (port ? 760 : 620) - dr * 6; this.put(o, s, (port ? W * .5 : k === 1 ? W * .66 : W * .34) + (k === 1 ? -1 : 1) * dr * 9, tp); }
    if (k === 3) { const m = c ? 0 : 1; if (port) { this.put(op, .74, W * .64 + 760 * (1 - e) * m, H * .145, 1090, 1360); this.put(me, .80, W * .36 - 760 * (1 - e) * m, H * .545); } else { this.put(me, .56, W * .24 - 760 * (1 - e) * m + x * 4 * m, H * .13); this.put(op, .56, W * .76 + 760 * (1 - e) * m - x * 4 * m, H * .13); } op.renderOrder = 0; [me, op].forEach((o, i) => { o.hair.renderOrder = i ? 1.5 : 2.5; o.body.renderOrder = i ? 1.6 : 2.6; }); }
    const R = (n, p) => { for (let i = 0; i < n; i++) if (Math.random() < p) V.sp.add(rnd(W), H + 10, rnd(-20, 20), rnd(-260, -90), rnd(6, 16), rnd(1.6, 3), pick([0xffd36b, 0xffb457, 0xfff0c0]), 0, .1); }; if (k) R(Q.low ? 1 : 2, c ? .05 : .4); if (hit && hit <= dt * 1.01 && !c) for (let i = 0; i < 120; i++) { const a = rnd(7), v = rnd(160, 1200); V.sp.add(W / 2, H * (port ? .5 : .46), Math.cos(a) * v, Math.sin(a) * v, rnd(8, 26), rnd(.7, 1.9), pick([0xffd36b, 0xffffff, 0xffb457, ...TEAMC[L.g].fx.slice(0, 1), ...TEAMC[L.og].fx.slice(0, 1)]), 160, 1.5); } V.sp.sc.value = this.k; V.sp.tick(dt);
  }
});
