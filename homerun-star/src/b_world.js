/* ───────── 5. 렌더러와 야구장 ───────── */
const canvas = $('gl');
/* 휴대폰·태블릿 여부. 화면을 칠하는 비용을 줄이는 데만 씀 */
const MOB = matchMedia('(pointer: coarse)').matches; document.body.classList.toggle('mob', MOB);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !MOB, alpha: true, powerPreference: 'high-performance' });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.setClearColor(0, 0);
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(46, 1, .1, 1600);
scene.fog = new THREE.Fog(0x4a4672, 130, 620);
const CZ = -52, RF = 60;                         // 경기장은 중심 (0, CZ), 반지름 RF의 원형. 홈플레이트는 원점
const fenceAt = th => -CZ * Math.cos(th) + Math.sqrt(RF * RF - (CZ * Math.sin(th)) ** 2);
const radial = p => Math.hypot(p.x, p.z - CZ);
const uT = { value: 0 }, uCheer = { value: .15 };
const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { tex: { value: null }, has: { value: 0 }, uT },
  vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform sampler2D tex;uniform float has,uT;varying vec3 p;void main(){float h=p.y,a=atan(p.x,-p.z)/6.28318+.5+uT*.0004;float u=abs(fract(a*1.5+.18)*2.-1.),v=clamp((h-.02)/.62,0.,1.);vec3 g=mix(vec3(.42,.34,.52),vec3(.075,.085,.21),smoothstep(-.02,.6,h));vec3 t=texture2D(tex,vec2(.02+.96*u,.42+.56*v)).rgb;vec3 c=mix(g,t*vec3(.50,.50,.70),has*smoothstep(-.02,.09,h)*(1.-smoothstep(.55,.72,h)));gl_FragColor=vec4(c,1.);}` });
{ // 하늘
  /* 시안의 하늘 그림을 하늘 돔에 입힘 (좌우로 거울처럼 이어 붙여 이음매가 없음) */
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1400, 48, 24), skyMat); 
  scene.add(sky);
  const n = 500, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const u = rnd(Math.PI * 2), y = rnd(.28, 1), r = Math.sqrt(1 - y * y); a.set([Math.cos(u) * r * 1300, y * 1300, Math.sin(u) * r * 1300], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, transparent: true, opacity: .8, fog: false })));
}
const hemi = new THREE.HemisphereLight(0xb9c4ff, 0x4a3f58, 1.45), sun = new THREE.DirectionalLight(0xffe2c4, 2.35); scene.add(hemi, sun, sun.target);
sun.position.set(13, 15, 7); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 60 }); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03; sun.target.position.set(0, 0, -2);
const rim = new THREE.DirectionalLight(0xffb98a, 2.1); rim.position.set(-12, 9, -16); scene.add(rim);
{ // 금속 반사용 환경
  const e = new THREE.Scene(); e.background = new THREE.Color(0x5a6296); const w = new THREE.MeshBasicMaterial({ color: 0xffffff, side: 2 }), p = new THREE.PlaneGeometry(6, 6);
  [[0, 6, 0], [6, 2, 3], [-6, 3, -2]].forEach((q, i) => { const m = add(e, p, i ? new THREE.MeshBasicMaterial({ color: i > 1 ? 0xff9ac8 : 0x9fe8ff, side: 2 }) : w, ...q); m.lookAt(0, 0, 0); }); add(e, p, new THREE.MeshBasicMaterial({ color: 0x3a2466, side: 2 }), 0, -5, 0, 4).rotation.x = Math.PI / 2;
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .04).texture; scene.environmentIntensity = .35; pm.dispose();
}
function drawField(c, s, x0, z0, w) { // 월드 좌표(m)로 잔디·흙·선을 그림
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2f5040'; c.fillRect(0, 0, w, w); c.setTransform(s, 0, 0, s, -x0 * s, -z0 * s);
  for (let i = -16; i < 16; i++) { c.fillStyle = i % 2 ? '#385f49' : '#2d4f3e'; c.fillRect(i * 4, -120, 4.02, 140); }
  c.globalAlpha = .12; for (let i = 0; i < 9000; i++) { c.fillStyle = i % 2 ? '#a9c48c' : '#1b3f2c'; c.fillRect(x0 + rnd(w / s), z0 + rnd(w / s), rnd(.03, .1), rnd(.1, .3)); } c.globalAlpha = 1;
  const dirt = '#74574f', L = 27.4 * Math.SQRT1_2;
  c.fillStyle = dirt; c.beginPath(); c.arc(0, CZ, RF, 0, 7); c.arc(0, CZ, RF - 4, 0, 7, true); c.fill();
  c.beginPath(); c.moveTo(0, 0); c.arc(0, -18.4, 28.5, Math.PI + .12, -.12); c.closePath(); c.fill();
  c.fillStyle = '#335643'; c.beginPath(); c.moveTo(0, -3.4); c.lineTo(L - 2.6, -L); c.lineTo(0, -2 * L + 3.4); c.lineTo(-L + 2.6, -L); c.fill();
  c.fillStyle = dirt; [[0, 0, 4.6], [0, -18.4, 2.9]].forEach(a => { c.beginPath(); c.arc(...a, 0, 7); c.fill(); });
  c.globalAlpha = .16; for (let i = 0; i < 2600; i++) { const a = rnd(7), r = Math.sqrt(rnd()) * 4.5; c.fillStyle = i % 2 ? '#5b3f38' : '#d9b8a4'; c.fillRect(Math.cos(a) * r, Math.sin(a) * r, .05, .05); } c.globalAlpha = 1;
  [[0, 0, L, -L], [L, -L, 0, -2 * L], [0, -2 * L, -L, -L], [-L, -L, 0, 0]].forEach(a => { c.strokeStyle = '#8a6a60'; c.lineWidth = 2.3; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(a[2], a[3]); c.stroke(); }); [[L, -L], [0, -2 * L], [-L, -L]].forEach(a => { c.fillStyle = dirt; c.beginPath(); c.arc(a[0], a[1], 3.2, 0, 7); c.fill(); });
  c.strokeStyle = '#fff'; c.lineWidth = .11; c.beginPath(); c.moveTo(-1, -1); c.lineTo(-47, -47); c.moveTo(1, -1); c.lineTo(47, -47); c.stroke();
  [-1, 1].forEach(k => c.strokeRect(k * 1.3 - .62, -.95, 1.24, 1.9));
}
{
  const f = canvasTex(2048, 2048, (c, w) => drawField(c, w / 124, -62, CZ - 62, w)); f.anisotropy = 8;
  const fl = add(scene, new THREE.CircleGeometry(62, 72), new THREE.MeshLambertMaterial({ map: f }), 0, 0, CZ); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true;
  const h = canvasTex(1024, 1024, (c, w) => drawField(c, w / 13, -6.5, -6.5, w)); h.anisotropy = 8;
  const hm = add(scene, new THREE.PlaneGeometry(13, 13), new THREE.MeshLambertMaterial({ map: h }), 0, .012, 0); hm.rotation.x = -Math.PI / 2; hm.receiveShadow = true;
  add(scene, new THREE.SphereGeometry(8, 28, 10, 0, 7, 0, .33), new THREE.MeshLambertMaterial({ color: 0x74574f }), 0, -7.56, -18.4);
  add(scene, new THREE.BoxGeometry(.6, .06, .15), std(0xffffff), 0, .45, -18.4);
  const pl = new THREE.Shape(); pl.moveTo(-.25, 0); pl.lineTo(.25, 0); pl.lineTo(.25, .22); pl.lineTo(0, .46); pl.lineTo(-.25, .22); const pm = add(scene, new THREE.ExtrudeGeometry(pl, { depth: .03, bevelEnabled: false }), std(0xffffff), 0, .045, -.2); pm.rotation.x = Math.PI / 2;
  const L = 27.4 * Math.SQRT1_2; [[L, -L], [0, -2 * L], [-L, -L]].forEach(p => { add(scene, new THREE.BoxGeometry(1, .14, 1), std(0xffffff, { emissive: 0xffffff, emissiveIntensity: .15 }), p[0], .07, p[1]).rotation.y = Math.PI / 4; add(scene, new THREE.BoxGeometry(1.12, .05, 1.12), std(0xd8b06a), p[0], .025, p[1]).rotation.y = Math.PI / 4; });
  const gr = add(scene, new THREE.CircleGeometry(900, 48), new THREE.MeshLambertMaterial({ color: 0x2b2c4c }), 0, -.3, CZ); gr.rotation.x = -Math.PI / 2;
}
{ // 펜스 · 관중석 · 조명탑
  const t = canvasTex(4096, 128, (c, w, h) => { const cs = ['#1b2550', '#222e62', '#1b2550', '#2a2558'], tx = ['HOME RUN STAR', '첨단 아케이드', '홈런 스타', 'BODY QUEST']; for (let i = 0; i < 8; i++) { c.fillStyle = cs[i % 4]; c.fillRect(i * w / 8, 0, w / 8, h); c.fillStyle = '#fff'; c.font = '700 64px "Black Han Sans","Noto Sans KR","Noto Sans CJK KR",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(tx[i % 4], (i + .5) * w / 8, h / 2 + 4, w / 8 - 50); } c.fillStyle = '#d8b06a'; c.fillRect(0, 0, w, 7); }); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -3;
  add(scene, new THREE.CylinderGeometry(RF, RF, 3.2, 96, 1, true), new THREE.MeshLambertMaterial({ map: t, side: THREE.BackSide, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .22 }), 0, 1.6, CZ);
  const pos = [], col = [], nor = [], N = 120, c1 = new THREE.Color(0x3c4478), c2 = new THREE.Color(0x2f3664), c3 = new THREE.Color(0x767aa4);
  const quad = (a, b, c, d, n, k) => { [a, b, c, a, c, d].forEach(p => { pos.push(...p); nor.push(...n); col.push(k.r, k.g, k.b); }); };
  for (let r = 0; r < 15; r++) for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, b = (i + 1) / N * Math.PI * 2, R = RF + r * 2, y = 3.2 + r * 1.05, k = i % 10 === 0 ? c3 : r % 2 ? c1 : c2, P = (an, q, yy) => [Math.cos(an) * q, yy, Math.sin(an) * q]; quad(P(a, R, y), P(b, R, y), P(b, R + 2, y), P(a, R + 2, y), [0, 1, 0], k); quad(P(a, R + 2, y), P(b, R + 2, y), P(b, R + 2, y + 1.05), P(a, R + 2, y + 1.05), [-Math.cos(a), .2, -Math.sin(a)], k); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  add(scene, g, new THREE.MeshLambertMaterial({ vertexColors: true, side: 2 }), 0, 0, CZ);
  add(scene, new THREE.CylinderGeometry(91, 93, 24, 72, 1, true), new THREE.MeshLambertMaterial({ color: 0x2a2f5a, side: 2 }), 0, 9, CZ);
  add(scene, new THREE.TorusGeometry(91, .55, 8, 96).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), 0, 21, CZ);
  [-1, 1].forEach(k => { const d = fenceAt(Math.PI / 4) * Math.SQRT1_2; add(scene, new THREE.CylinderGeometry(.16, .16, 15, 10), new THREE.MeshBasicMaterial({ color: 0xffe05c }), k * d, 7.5, -d); });
}
const glowTex = canvasTex(128, 128, (c, w) => { const g = c.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const lampMats = [];
for (let i = 0; i < 6; i++) {
  const a = -Math.PI / 2 + (i - 2.5) * .62, x = Math.cos(a) * 97, z = CZ + Math.sin(a) * 97, g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-x, CZ - z); scene.add(g);
  add(g, new THREE.CylinderGeometry(.7, 1.3, 40, 8), std(0x6a6f96), 0, 20); add(g, new THREE.BoxGeometry(14, 7.5, 1), std(0x23284c), 0, 42);
  const m = new THREE.MeshBasicMaterial({ color: 0xfffbe6 }); lampMats.push(m); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) add(g, new THREE.CylinderGeometry(1.35, 1.35, .4, 16).rotateX(Math.PI / 2), m, (k - 1.5) * 3.3, 40.3 + r * 3.4, .6);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: 0xfff0c8, transparent: true, opacity: .55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.scale.set(34, 24, 1); s.position.set(0, 42, 2); g.add(s);
}
{ // 도시
  const t = canvasTex(64, 128, (c, w, h) => { c.fillStyle = '#2b2f58'; c.fillRect(0, 0, w, h); for (let y = 6; y < h; y += 12) for (let x = 5; x < w; x += 12) { c.fillStyle = Math.random() < .55 ? '#ffd99a' : '#20244a'; c.fillRect(x, y, 6, 7); } });
  const m = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1).translate(0, .5, 0), new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .35 }), 170), x = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Color();
  for (let i = 0; i < 170; i++) { const a = -Math.PI / 2 + rnd(-1.9, 1.9), R = rnd(170, 430), h = rnd(9, 24) + R * .06; q.setFromAxisAngle(V3(0, 1, 0), rnd(3)); x.compose(V3(Math.cos(a) * R, -.3, CZ + Math.sin(a) * R), q, V3(rnd(10, 20), h, rnd(10, 20))); m.setMatrixAt(i, x); m.setColorAt(i, c.set(pick([0xffffff, 0xc9cdf0, 0xb9c4ea, 0xd3cbe8]))); } scene.add(m);
}
/* 관중: 인스턴싱 + 셰이더로 점프 */
const crowdMeshes = [];
{
  const N = 4400, jump = m => { m.onBeforeCompile = s => { s.uniforms.uT = uT; s.uniforms.uCheer = uCheer; s.vertexShader = 'uniform float uT;uniform float uCheer;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\nfloat ph=instanceMatrix[3].x*1.7+instanceMatrix[3].z*2.3;transformed.y+=abs(sin(uT*(4.5+fract(ph)*3.)+ph))*uCheer*.62;`); }; return m; };
  const B = new THREE.InstancedMesh(new THREE.CapsuleGeometry(.3, .4, 1, 6), jump(new THREE.MeshLambertMaterial()), N), H = new THREE.InstancedMesh(new THREE.SphereGeometry(.29, 8, 6), jump(new THREE.MeshLambertMaterial()), N), m = new THREE.Matrix4(), c = new THREE.Color();
  const cs = [0x3a4a96, 0x27336e, 0x5a4a86, 0xd9d6e4, 0xc79a5a, 0x4a5a8c, 0x8a5560], sk = [0xe0b79a, 0xcfa080, 0xa97a58, 0x7a563e];
  for (let i = 0; i < N; i++) { const r = Math.floor(Math.random() ** 1.25 * 15); let a; do a = Math.random() < .72 ? Math.PI * 1.5 + rnd(-1.15, 1.15) : rnd(Math.PI * 2); while (Math.floor(a / (Math.PI * 2) * 120) % 10 === 0); const R = RF + r * 2 + 1.1, y = 3.2 + r * 1.05, x = Math.cos(a) * R, z = CZ + Math.sin(a) * R; m.makeTranslation(x, y + .5, z); B.setMatrixAt(i, m); B.setColorAt(i, c.set(pick(cs))); m.makeTranslation(x, y + 1.18, z); H.setMatrixAt(i, m); H.setColorAt(i, c.set(pick(sk))); }
  scene.add(B, H); crowdMeshes.push(B, H); B.frustumCulled = H.frustumCulled = false;
}
/* 전광판 */
const board = { c: document.createElement('canvas') }; board.c.width = 1024; board.c.height = 448; board.t = new THREE.CanvasTexture(board.c); board.t.colorSpace = THREE.SRGBColorSpace;
{ const g = new THREE.Group(); g.position.set(0, 0, CZ - 89); scene.add(g); const fr = std(0x1c2348); add(g, new THREE.BoxGeometry(52, 24, 2), fr, 0, 33); add(g, new THREE.PlaneGeometry(49, 21.4), new THREE.MeshBasicMaterial({ map: board.t, fog: false }), 0, 33, 1.1); [-18, 18].forEach(x => add(g, new THREE.CylinderGeometry(1, 1, 26, 10), fr, x, 13)); }
function drawBoard(top, big, sub, col = '#ffe05c') { const c = board.c.getContext('2d'), F = '"Black Han Sans","Noto Sans KR","Noto Sans CJK KR",sans-serif'; c.fillStyle = '#0c1230'; c.fillRect(0, 0, 1024, 448); c.fillStyle = 'rgba(255,255,255,.05)'; for (let y = 0; y < 448; y += 8) c.fillRect(0, y, 1024, 3); c.textAlign = 'center'; c.fillStyle = '#a9c9ff'; c.font = '400 58px ' + F; c.fillText(top, 512, 82); c.fillStyle = col; c.font = '400 190px ' + F; c.fillText(big, 512, 278, 960); c.fillStyle = '#d9c9a4'; c.font = '400 62px ' + F; c.fillText(sub, 512, 390, 960); board.t.needsUpdate = true; }

/* ───────── 6. 파티클 · 궤적 · 충격파 ───────── */
const FX = {
  N: 1500, i: 0, list: [],
  init() {
    const n = this.N, g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(n * 3); this.v = new Float32Array(n * 3); this.c = new Float32Array(n * 4); this.s = new Float32Array(n); this.l = new Float32Array(n); this.m = new Float32Array(n); this.gr = new Float32Array(n); this.s0 = new Float32Array(n);
    g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 4)); g.setAttribute('size', new THREE.BufferAttribute(this.s, 1));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { h: { value: 800 } }, vertexShader: 'attribute vec4 col;attribute float size;varying vec4 c;uniform float h;void main(){c=col;vec4 m=modelViewMatrix*vec4(position,1.);gl_PointSize=min(size*h/max(.1,-m.z),160.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec4 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=pow(max(0.,1.-d),1.6);if(a<.01)discard;gl_FragColor=vec4(mix(c.rgb,vec3(1.),pow(a,4.)*.7),a*c.a);}' });
    const o = new THREE.Points(g, this.mat); o.frustumCulled = false; scene.add(o);
  },
  _c: new THREE.Color(),
  emit(x, y, z, vx, vy, vz, col, size, life, grav = 0) { const i = this.i = (this.i + 1) % this.N; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); const c = this._c.set(col); this.c.set([c.r, c.g, c.b, 1], i * 4); this.s0[i] = size; this.l[i] = this.m[i] = life; this.gr[i] = grav; },
  burst(p, n, cols, sp, size, life, grav = 9) { for (let k = 0; k < n; k++) { const u = rnd(-1, 1), a = rnd(7), r = Math.sqrt(1 - u * u), s = sp * rnd(.35, 1); this.emit(p.x, p.y, p.z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, pick(cols), size * rnd(.6, 1.2), life * rnd(.6, 1.1), grav); } },
  firework(p, big = 1) { const pal = pick([[0xff7fae, 0xffd36b, 0xffffff], [0x82e9ff, 0xb9a8ff, 0xffffff], [0xffd36b, 0xff9f5a, 0xfff2b0], [0x8ff0b8, 0x82e9ff, 0xffffff]]), n = Q.low ? 46 : 100; for (let k = 0; k < n; k++) { const u = rnd(-1, 1), a = rnd(7), r = Math.sqrt(1 - u * u), s = 17 * big * rnd(.86, 1); this.emit(p.x, p.y, p.z, Math.cos(a) * r * s, u * s, Math.sin(a) * r * s, pick(pal), 3.6 * big, rnd(1, 1.7), 7); } Snd.firework(); },
  update(dt) { const { p, v, l, m, c, s, gr } = this, dr = Math.exp(-1.3 * dt); for (let i = 0; i < this.N; i++) { if (l[i] <= 0) { s[i] = 0; continue; } l[i] -= dt; const j = i * 3; v[j] *= dr; v[j + 2] *= dr; v[j + 1] = v[j + 1] * dr - gr[i] * dt; p[j] += v[j] * dt; p[j + 1] += v[j + 1] * dt; p[j + 2] += v[j + 2] * dt; const k = Math.max(0, l[i] / m[i]); c[i * 4 + 3] = k; s[i] = this.s0[i] * (.4 + k * .6); } for (const k of ['position', 'col', 'size']) this.g.attributes[k].needsUpdate = true; },
  queue: [], later(t, f) { this.queue.push([t, f]); }, tick(dt) { for (const q of this.queue) q[0] -= dt; const r = this.queue.filter(q => q[0] <= 0); if (r.length) { this.queue = this.queue.filter(q => q[0] > 0); r.forEach(q => q[1]()); } }
};
const Trail = {
  n: 40, pts: [], w: .1, init() { const g = this.g = new THREE.BufferGeometry(); this.p = new Float32Array(this.n * 6); this.c = new Float32Array(this.n * 8); const ix = []; for (let i = 0; i < this.n - 1; i++) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); g.setIndex(ix); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.BufferAttribute(this.c, 4)); this.m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); this.m.frustumCulled = false; scene.add(this.m); this.col = new THREE.Color(0xffffff); },
  clear() { this.pts.length = 0; this.m.visible = false; },
  push(p) { this.pts.unshift(p.clone()); if (this.pts.length > this.n) this.pts.pop(); },
  draw() { const L = this.pts.length; this.m.visible = L > 2; if (L < 3) return; const a = V3(), b = V3(), s = V3(); for (let i = 0; i < this.n; i++) { const k = Math.min(i, L - 1), p = this.pts[k], q = this.pts[Math.min(k + 1, L - 1)]; if (k < L - 1) { a.subVectors(p, q); b.subVectors(cam.position, p); s.crossVectors(a, b); if (s.lengthSq() > 1e-9) s.normalize(); } const f = 1 - i / this.n, w = this.w * f; this.p.set([p.x + s.x * w, p.y + s.y * w, p.z + s.z * w, p.x - s.x * w, p.y - s.y * w, p.z - s.z * w], i * 6); const o = i < L ? f * .55 : 0; this.c.set([this.col.r, this.col.g, this.col.b, o, this.col.r, this.col.g, this.col.b, o], i * 8); } this.g.attributes.position.needsUpdate = this.g.attributes.color.needsUpdate = true; }
};
const waves = Array.from({ length: 4 }, () => { const m = new THREE.Mesh(new THREE.RingGeometry(.92, 1, 56), new THREE.MeshBasicMaterial({ transparent: true, side: 2, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); m.visible = false; m.userData = { t: 1, d: 1, s: 1 }; scene.add(m); return m; });
function shock(p, col, size, dur) { const m = waves.reduce((a, b) => a.userData.t / a.userData.d > b.userData.t / b.userData.d ? a : b); m.position.copy(p); m.material.color.set(col); m.userData = { t: 0, d: dur, s: size }; m.visible = true; }
function updWaves(dt) { for (const m of waves) { if (!m.visible) continue; const u = m.userData; u.t += dt; const k = u.t / u.d; if (k >= 1) { m.visible = false; continue; } m.scale.setScalar(.1 + u.s * (1 - (1 - k) ** 3)); m.material.opacity = (1 - k) * .9; m.quaternion.copy(cam.quaternion); } }
/* 그래픽 품질 */
const Q = { low: false, r: 1.5,
  ratio() { const d = devicePixelRatio || 1; return this.low ? Math.min(1, d) : MOB && Store.set.q !== 'high' ? Math.min(d, this.r) : Math.min(d, 2); },
  /* 휴대폰 자동 조절: 경기 화면에서 45프레임 평균을 보고 해상도를 한 단계씩 낮춤 */
  n: 0, sum: 0, skip: 30, tune(raw) {
    if (raw > .7) { this.skip = 30; this.n = this.sum = 0; return; } if (this.skip > 0) { this.skip--; return; } this.sum += raw; if (++this.n < 45) return; const a = this.sum / this.n; this.n = this.sum = 0;
    if (a > 1 / 50 && this.r > 1 || a > 1 / 27 && this.r > .8) { this.r = this.r > 1 ? this.r - .25 : .8; this.set(); } },
  set() { this.skip = 8; renderer.setPixelRatio(this.ratio()); resize(); },
  apply(low) { this.low = low; renderer.setPixelRatio(this.ratio()); renderer.shadowMap.enabled = !low; sun.castShadow = !low; crowdMeshes.forEach(m => m.count = low ? 1500 : 4400); scene.traverse(o => { if (o.material && !Array.isArray(o.material)) o.material.needsUpdate = true; }); resize(); } };
/* 휴대폰용 그리기: 흐릿한 배경과 빛 효과는 작은 화면에 먼저 그려 늘려 붙이고, 선수·공·글자는 선명하게 그림. 안 보이는 층은 건너뜀 */
const Fast = {
  init() {
    const rt = () => new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false, generateMipmaps: false }); this.a = rt(); this.b = rt(); this.cam = new THREE.OrthographicCamera(0, 1, 1, 0, -1, 1);
    const q = add => { const s = new THREE.Scene(), u = { x: { value: null }, o: { value: 1 } }, m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 v;uniform sampler2D x;uniform float o;void main(){gl_FragColor=vec4(texture2D(x,v).rgb*o,o);}', depthTest: false, depthWrite: false, transparent: add > 0, blending: add ? THREE.CustomBlending : THREE.NoBlending, blendSrc: THREE.OneFactor, blendDst: add === 1 ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor })); m.frustumCulled = false; s.add(m); return { s, u }; };
    this.qa = q(0); this.qb = q(1); this.qf = q(2); this.fade = 0; this.v = new THREE.Vector2();
  },
  /* 지금 화면을 그래픽 메모리 안에서 복사해 두었다가 겹쳐서 사라지게 함 (장면 전환) */
  grab(d) { renderer.getDrawingBufferSize(this.v); if (!this.f || this.f.image.width !== this.v.x || this.f.image.height !== this.v.y) { this.f?.dispose(); this.f = new THREE.FramebufferTexture(this.v.x, this.v.y); } renderer.copyFramebufferToTexture(this.f); this.fade = this.fd = d; },
  size(t, k) { const w = Math.max(2, Math.round(this.v.x * k)), h = Math.max(2, Math.round(this.v.y * k)); if (t.width !== w || t.height !== h) t.setSize(w, h); },
  draw(sc, cam, dt = 0, q = .6) {
    if (!this.a) this.init(); const L = sc.userData.L || (sc.userData.L = (() => { const o = []; sc.traverse(m => { if (m.isMesh || m.isPoints) o.push(m); }); return o; })()); let A = 0, B = 0;
    for (const m of L) { const d = m.userData, u = m.material.uniforms, off = u.op && u.op.value <= .003 || d.add && u.pw && u.pw.value <= .003; let vis = !off; for (let p = m; vis && p; p = p.parent) vis = p.visible; m.layers.mask = off ? 0 : d.k || 1; if (vis) { if (d.k === 2) A++; if (d.k === 4) B++; } }
    renderer.getDrawingBufferSize(this.v); renderer.autoClear = false; const go = (mask, t) => { cam.layers.mask = mask; renderer.setRenderTarget(t); renderer.clear(); renderer.render(sc, cam); };
    if (A) { this.size(this.a, q); go(2, this.a); } if (B) { this.size(this.b, .4); go(4, this.b); } renderer.setRenderTarget(null); renderer.clear(); if (A) { this.qa.u.x.value = this.a.texture; renderer.render(this.qa.s, this.cam); }
    cam.layers.mask = 1; renderer.render(sc, cam); if (B) { this.qb.u.x.value = this.b.texture; renderer.render(this.qb.s, this.cam); }
    if (this.fade > 0) { this.fade -= dt; this.qf.u.x.value = this.f; const k = clamp(this.fade / this.fd, 0, 1); this.qf.u.o.value = k * k; renderer.render(this.qf.s, this.cam); } renderer.autoClear = true;
  }
};
function resize() { const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); cam.aspect = w / h; cam.fov = w < h ? 64 : 46; cam.updateProjectionMatrix(); FX.mat.uniforms.h.value = h * renderer.getPixelRatio() * .9; }
FX.init(); Trail.init(); addEventListener('resize', () => { resize(); if (typeof UI !== 'undefined') UI.layout(); });
