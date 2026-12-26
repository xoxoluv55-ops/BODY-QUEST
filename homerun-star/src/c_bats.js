/* ───────── 4. 방망이 10종 ─────────
   pow 비거리 배율 · good/perf 구간 확대(%p) · slow 게이지 주기 배율 */
const BATS = [
  { id: 'wood', name: '기본 나무 방망이', rar: '일반', price: 0, pow: 1, fx: '표준 차징 게이지', trail: 0xffe3a0 },
  { id: 'berry', name: '딸기 방망이', rar: '일반', price: 150, pow: 1.03, good: 12, fx: 'GOOD 구간이 넓어져 헛스윙이 줄어요', trail: 0xff5d7e },
  { id: 'cotton', name: '솜사탕 방망이', rar: '희귀', price: 400, pow: 1.03, slow: 1.18, fx: '게이지 속도 15% 감소', trail: 0xffb3e6 },
  { id: 'rainbow', name: '무지개 방망이', rar: '희귀', price: 800, pow: 1.08, perf: 5, fx: 'PERFECT 구간 확대 (92% → 87%)', trail: 0x8ef0ff },
  { id: 'ice', name: '얼음 방망이', rar: '에픽', price: 1300, pow: 1.1, slow: 1.33, fx: '차징 바늘 25% 감속, 얼음 결정 효과', trail: 0x9be8ff },
  { id: 'fire', name: '불꽃 방망이', rar: '에픽', price: 2000, pow: 1.28, fx: '비거리 증가, 불꽃 타구', trail: 0xff7a2b },
  { id: 'gold', name: '황금 방망이', rar: '전설', price: 3000, pow: 1.18, pcoin: 15, perf: 2, fx: 'PERFECT 타격마다 코인 +15', trail: 0xffd34d },
  { id: 'space', name: '우주 방망이', rar: '전설', price: 4500, pow: 1.32, wave: 1, slow: 1.1, fx: '우주 에너지 충격파, 게이지 9% 감속', trail: 0x9aa8ff },
  { id: 'galaxy', name: '은하수 방망이', rar: '신화', price: 7000, pow: 1.4, perf: 4, slow: 1.1, fx: '별빛 차징과 은하수 비행 궤적, PERFECT 구간 확대', trail: 0xd08bff },
  { id: 'secret', name: '시크릿 방망이', rar: '시크릿', price: 0, pow: 1.5, perf: 6, slow: 1.15, spin: 1, fx: '고유 차징과 회전 스윙, PERFECT 구간 확대', trail: 0x7dffd4 },
  { id: 'league', name: '챔피언스 리그 방망이', rar: '한정', price: 0, pow: 1.22, perf: 3, slow: 1.08, lock: '학년 대항전 5승 보상', fx: '학년 대항전 5승 한정 방망이, PERFECT 구간 확대', trail: 0xffd98a }
];
const BAT = Object.fromEntries(BATS.map(b => [b.id, b]));
const RAR_COLOR = { 일반: '#d9d4f2', 희귀: '#82e9ff', 에픽: '#c79bff', 전설: '#ffd36b', 신화: '#ff7fae', 시크릿: '#7dffd4', 한정: '#ffcf7a' };
const SECRET_HR = 100;
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
function std(color, o = {}) { return new THREE.MeshStandardMaterial({ color, roughness: .55, ...o }); }
function add(p, geo, mat, x = 0, y = 0, z = 0, s = 1) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); Array.isArray(s) ? m.scale.set(...s) : m.scale.setScalar(s); p.add(m); return m; }
const lathe = (pts, seg = 28) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);
const PROFILE = [[0, 0], [.036, .002], [.046, .014], [.044, .03], [.024, .05], [.021, .1], [.022, .32], [.03, .45], [.048, .6], [.058, .72], [.06, .86], [.055, .92], [.036, .95], [0, .957]];
function star(r1, r2, d) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? r2 : r1; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: true, bevelSize: d * .4, bevelThickness: d * .4, bevelSegments: 2 }).translate(0, 0, -d / 2); }
function makeBat(id) {
  const g = new THREE.Group(), body = lathe(PROFILE), tape = c => add(g, new THREE.CylinderGeometry(.027, .025, .24, 16), std(c, { roughness: .9 }), 0, .18);
  g.userData.anim = () => {};
  if (id === 'wood') {
    add(g, body, new THREE.MeshStandardMaterial({ roughness: .5, map: canvasTex(128, 512, (c, w, h) => { c.fillStyle = '#d9a066'; c.fillRect(0, 0, w, h); for (let i = 0; i < 46; i++) { c.strokeStyle = `rgba(122,70,28,${rnd(.08, .35)})`; c.lineWidth = rnd(.6, 2.6); const x = rnd(w); c.beginPath(); c.moveTo(x, 0); c.bezierCurveTo(x + rnd(-9, 9), h * .3, x + rnd(-9, 9), h * .6, x, h); c.stroke(); } }) }));
    tape(0xe8557f); add(g, new THREE.TorusGeometry(.0585, .004, 8, 28).rotateX(Math.PI / 2), std(0xe8557f), 0, .74);
  } else if (id === 'berry') {
    add(g, lathe([[0, 0], [.04, .004], [.045, .02], [.022, .05], [.021, .42], [0, .43]]), std(0x7fc45a));
    add(g, lathe([[0, .4], [.075, .43], [.1, .5], [.098, .62], [.078, .77], [.045, .9], [.016, .955], [0, .96]], 32), std(0xff3b5f, { roughness: .28 }));
    const seed = new THREE.SphereGeometry(.0085, 8, 6), sm = std(0xffe48a);
    for (let r = 0; r < 7; r++) for (let i = 0; i < 9; i++) { const y = .48 + r * .06, R = y < .62 ? .1 : lerp(.1, .045, ((y - .62) / .28) ** 1.35), a = (i + (r % 2) * .5) / 9 * Math.PI * 2; add(g, seed, sm, Math.cos(a) * R, y, Math.sin(a) * R, [.8, 1.5, .8]); }
    const leaf = new THREE.ConeGeometry(.034, .13, 5), lm = std(0x4faa3c);
    for (let i = 0; i < 7; i++) { const p = new THREE.Group(); p.rotation.y = i / 7 * Math.PI * 2; p.position.y = .42; const m = add(p, leaf, lm, .075, .03, 0, [1, 1, .4]); m.rotation.z = -.85; g.add(p); }
  } else if (id === 'cotton') {
    add(g, lathe([[0, 0], [.036, .004], [.04, .02], [.019, .045], [.017, .5], [0, .5]]), std(0xfff3df));
    const pg = new THREE.IcosahedronGeometry(1, 3), cs = [0xffb5dc, 0xffcdea, 0xa8d8ff, 0xc9e6ff, 0xe3c4ff];
    for (let i = 0; i < 34; i++) { const h = i / 34, a = i * 2.4, R = .055 * Math.sin(Math.PI * clamp(h * .9 + .08, 0, 1)); add(g, pg, std(cs[i % 5], { roughness: 1, emissive: cs[i % 5], emissiveIntensity: .12 }), Math.cos(a) * R, .42 + h * .5, Math.sin(a) * R, rnd(.045, .066)); }
  } else if (id === 'rainbow') {
    const cols = ['#ff5f7a', '#ff9d4d', '#ffe05c', '#6fe08a', '#5cc8ff', '#7d8bff', '#c77dff'];
    const t = canvasTex(64, 512, (c, w, h) => { for (let i = 0; i < 28; i++) { c.fillStyle = cols[i % 7]; c.beginPath(); c.moveTo(0, i * h / 14 - h * .5); c.lineTo(w, i * h / 14 - h * .5 + h / 8); c.lineTo(w, i * h / 14 - h * .5 + h / 8 + h / 13); c.lineTo(0, i * h / 14 - h * .5 + h / 13); c.fill(); } }); t.wrapT = THREE.RepeatWrapping;
    add(g, body, new THREE.MeshStandardMaterial({ map: t, roughness: .25, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .25 })); tape(0xffffff);
    const cl = std(0xffffff, { roughness: 1, emissive: 0xffffff, emissiveIntensity: .25 }), sp = new THREE.SphereGeometry(1, 14, 10);
    [[0, 0, .05], [.05, .004, .036], [-.05, .004, .036], [.02, .01, .04], [0, .005, -.045]].forEach(p => add(g, sp, cl, p[0], p[1], p[2] > 0 ? 0 : p[2], Math.abs(p[2])));
    g.userData.anim = t2 => { t.offset.y = t2 * .25 % 1; };
  } else if (id === 'ice') {
    const ice = new THREE.MeshPhysicalMaterial({ color: 0xa9ecff, roughness: .08, metalness: .1, transparent: true, opacity: .82, emissive: 0x3aa8ff, emissiveIntensity: .35, flatShading: true });
    add(g, lathe([[0, 0], [.045, .01], [.02, .05], [.022, .34], [.055, .52], [.07, .74], [.062, .88], [0, 1]], 6), ice); tape(0x3f7fd6);
    add(g, lathe([[0, .4], [.02, .5], [.028, .75], [0, .92]], 6), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    const c = new THREE.ConeGeometry(.02, .14, 5); for (let i = 0; i < 12; i++) { const p = new THREE.Group(); p.rotation.y = i * 2.4; p.position.y = .5 + i * .033; const m = add(p, c, ice, .075, .03, 0, rnd(.7, 1.15)); m.rotation.z = -.9; g.add(p); }
  } else if (id === 'fire') {
    const t = canvasTex(256, 512, (c, w, h) => { c.fillStyle = '#1c0f14'; c.fillRect(0, 0, w, h); c.lineCap = 'round'; for (let i = 0; i < 26; i++) { let x = rnd(w), y = rnd(h * .75); c.strokeStyle = pick(['#ff4a12', '#ff8a1f', '#ffd24a']); c.lineWidth = rnd(2, 7); c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 5; k++) c.lineTo(x += rnd(-26, 26), y += rnd(8, 34)); c.stroke(); } });
    add(g, body, new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 1.5, roughness: .7 })); tape(0x5a1420);
    const fl = [], fg = lathe([[0, 0], [.03, .03], [.034, .07], [.018, .14], [0, .2]], 10);
    for (let i = 0; i < 11; i++) { const a = i * 2.4, m = add(g, fg, new THREE.MeshBasicMaterial({ color: [0xff5a1a, 0xff9a2a, 0xffdc5a][i % 3], transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false }), Math.cos(a) * .045, .56 + (i % 6) * .065, Math.sin(a) * .045); m.userData.s = rnd(6); fl.push(m); }
    g.userData.anim = t2 => fl.forEach(m => { const k = 1 + Math.sin(t2 * 13 + m.userData.s) * .3; m.scale.set(1.15 - k * .15, k, 1.15 - k * .15); });
  } else if (id === 'gold') {
    const au = std(0xffc93c, { metalness: 1, roughness: .2, emissive: 0x6a3d00, emissiveIntensity: .3 }); add(g, body, au); tape(0x7a2150);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; add(g, new THREE.CapsuleGeometry(.0065, .2, 4, 8), au, Math.cos(a) * .059, .76, Math.sin(a) * .059); }
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; add(g, new THREE.ConeGeometry(.018, .06, 4), au, Math.cos(a) * .042, .965, Math.sin(a) * .042); add(g, new THREE.SphereGeometry(.0095, 10, 8), std(i % 2 ? 0xff4f86 : 0x5ad1ff, { emissive: i % 2 ? 0xff4f86 : 0x5ad1ff, emissiveIntensity: .6 }), Math.cos(a) * .06, .64, Math.sin(a) * .06); }
    add(g, star(.05, .023, .018), au, 0, -.02);
  } else if (id === 'space') {
    const wh = std(0xf4f3ff, { roughness: .3, metalness: .2 }), pk = std(0xff6fa5, { roughness: .35 }), nb = std(0x3f49b8, { roughness: .4 });
    add(g, lathe([[0, 0], [.036, .002], [.04, .02], [.021, .05], [.022, .3], [.046, .36], [.06, .44], [.066, .62], [.062, .78], [0, .78]]), wh);
    add(g, lathe([[.063, .77], [.052, .86], [.028, .94], [0, .98]]), pk);
    [.42, .72].forEach(y => add(g, new THREE.TorusGeometry(y > .5 ? .065 : .058, .006, 8, 28).rotateX(Math.PI / 2), pk, 0, y));
    for (let i = 0; i < 4; i++) { const p = new THREE.Group(); p.rotation.y = i * Math.PI / 2; const s = new THREE.Shape(); s.moveTo(.05, .52); s.lineTo(.13, .36); s.lineTo(.12, .3); s.lineTo(.03, .36); add(p, new THREE.ExtrudeGeometry(s, { depth: .012, bevelEnabled: false }), nb, 0, 0, -.006); g.add(p); }
    [0, 1].forEach(i => { const z = i ? -1 : 1; add(g, new THREE.TorusGeometry(.026, .007, 8, 20), nb, 0, .6, z * .062); add(g, new THREE.SphereGeometry(.024, 14, 10), std(0x82e9ff, { emissive: 0x4cc8ff, emissiveIntensity: .8, roughness: .1 }), 0, .6, z * .06, [1, 1, .4]); });
    const f = add(g, new THREE.ConeGeometry(.024, .13, 12).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0x8fd8ff, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false }), 0, -.06);
    g.userData.anim = t => { f.scale.y = 1 + Math.sin(t * 22) * .25; };
  } else if (id === 'galaxy') {
    const t = canvasTex(256, 512, (c, w, h) => { const gr = c.createLinearGradient(0, 0, w * .6, h); gr.addColorStop(0, '#2a0f5e'); gr.addColorStop(.4, '#7a2bbd'); gr.addColorStop(.6, '#e060c0'); gr.addColorStop(1, '#141052'); c.fillStyle = gr; c.fillRect(0, 0, w, h); for (let i = 0; i < 240; i++) { c.fillStyle = `rgba(255,255,255,${rnd(.3, 1)})`; c.beginPath(); c.arc(rnd(w), rnd(h), rnd(.4, 2.1), 0, 7); c.fill(); } }); t.wrapS = THREE.RepeatWrapping;
    add(g, body, new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: .9, roughness: .2 })); tape(0x120b3a);
    const rs = [.6, .74, .87].map((y, i) => { const m = add(g, new THREE.TorusGeometry(.1 - i * .008, .0035, 6, 48), new THREE.MeshBasicMaterial({ color: [0xffb0f0, 0x9fe8ff, 0xffe08a][i] }), 0, y); m.rotation.x = Math.PI / 2 + (i - 1) * .35; const pl = add(m, new THREE.SphereGeometry(.014, 12, 10), std([0xff8ad0, 0x7fd8ff, 0xffd060][i], { emissive: [0xff8ad0, 0x7fd8ff, 0xffd060][i], emissiveIntensity: .6 }), .1 - i * .008); return m; });
    g.userData.anim = t2 => { t.offset.x = t2 * .08 % 1; rs.forEach((r, i) => r.rotation.z = t2 * (1.4 + i * .5) * (i % 2 ? -1 : 1)); };
  } else {
    const bk = std(0x120e24, { roughness: .15, metalness: .7 }), co = new THREE.MeshNormalMaterial(); tape(0x7dffd4);
    add(g, lathe([[0, 0], [.036, .004], [.044, .02], [.022, .05], [.022, .38], [0, .4]], 8), bk); add(g, lathe([[0, .36], [.022, .42], [.03, .7], [0, .95]], 8), co);
    const sh = []; for (let i = 0; i < 5; i++) { const r = .05 + i * .005, m = add(g, new THREE.CylinderGeometry(r + .007, r, .075, 6, 1, false), bk, 0, .47 + i * .1); add(m, new THREE.TorusGeometry(r + .006, .004, 4, 6).rotateX(Math.PI / 2).rotateY(Math.PI / 6), new THREE.MeshBasicMaterial({ color: 0x7dffd4 }), 0, .038); sh.push(m); }
    const q = add(g, new THREE.OctahedronGeometry(.04), co, 0, 1.02);
    g.userData.anim = t => { sh.forEach((m, i) => { m.rotation.y = t * (i % 2 ? -1.6 : 1.6); m.position.y = .47 + i * .1 + Math.sin(t * 3 + i) * .008; }); q.rotation.y = t * 3; q.position.y = 1.02 + Math.sin(t * 4) * .012; };
  }
  g.traverse(o => { if (o.isMesh) o.castShadow = true; });
  return g;
}
