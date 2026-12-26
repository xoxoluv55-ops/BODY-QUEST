/* ───────── 7. 캐릭터 (관절 IK 리그) ─────────
   지역 좌표: +z 정면, +x 왼손 쪽, y 위. 손·발 목표점만 주면 팔꿈치·무릎은 2관절 IK로 계산 */
function squircle(r, p = 3.2, w = 28, h = 20) { const g = new THREE.SphereGeometry(1, w, h), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const x = a.getX(i), y = a.getY(i), z = a.getZ(i), k = r / (Math.abs(x) ** p + Math.abs(y) ** p + Math.abs(z) ** p) ** (1 / p); a.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; }
const UP = V3(0, 1, 0);
class Limb {
  constructor(root, l1, l2, r1, r2, m1, m2, end) { this.l1 = l1; this.l2 = l2; this.a = add(root, new THREE.CapsuleGeometry(r1, l1 * .92, 5, 14), m1); this.b = add(root, new THREE.CapsuleGeometry(r2, l2 * .92, 5, 14), m2); this.e = end; root.add(end); this.J = V3(); this.d = V3(); this.t = V3(); }
  set(s, target, hint) {
    const { l1, l2, d, J, t } = this; d.subVectors(target, s); let L = clamp(d.length(), .06, (l1 + l2) * .995); d.normalize(); t.copy(s).addScaledVector(d, L);
    const c = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), h = hint.clone().addScaledVector(d, -hint.dot(d)).normalize(); J.copy(s).addScaledVector(d, l1 * c).addScaledVector(h, l1 * Math.sqrt(1 - c * c));
    this.seg(this.a, s, J); this.seg(this.b, J, t); this.e.position.copy(t);
  }
  seg(m, a, b) { m.position.addVectors(a, b).multiplyScalar(.5); m.quaternion.setFromUnitVectors(UP, V3().subVectors(b, a).normalize()); }
}
const TALL = .24;   // 성인 비율: 같은 자세 데이터에서 골반과 상체만 높임
const OPP = { shirt: 0x8b93ab, pants: 0xc9ccd8, accent: 0x4a2f63, hair: 0x241c22, cap: 0x4a2f63, numEdge: '#4a2f63' };
function makeChar(o) {
  const root = new THREE.Group(), M = c => std(c, { roughness: .62 }), skin = std(o.skin, { roughness: .7, emissive: o.skin, emissiveIntensity: .2 }), shirt = M(o.shirt), pants = M(o.pants), accent = M(o.accent), hair = M(o.hair), dark = std(0x2a1d3d, { roughness: .25 }), white = M(0xffffff);
  const hips = new THREE.Group(), torso = new THREE.Group(), head = new THREE.Group(); root.add(hips, torso); torso.add(head);
  add(hips, squircle(.21, 2.8), pants, 0, .0, 0, [.92, .8, .74]); add(hips, new THREE.CylinderGeometry(.165, .172, .055, 24), accent, 0, .13, 0, [1, 1, .74]);
  add(torso, squircle(.25, 2.5), shirt, 0, .33, 0, [.86, 1.16, .62]); add(torso, new THREE.CapsuleGeometry(.055, .1, 4, 12), skin, 0, .63); add(torso, new THREE.TorusGeometry(.072, .018, 10, 24).rotateX(Math.PI / 2), accent, 0, .55);
  const num = canvasTex(256, 256, c => { c.fillStyle = '#fff'; c.strokeStyle = o.numEdge || '#ff5d95'; c.lineWidth = 22; c.lineJoin = 'round'; c.font = '900 200px "Black Han Sans",Arial,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.strokeText(o.num, 128, 138); c.fillText(o.num, 128, 138); });
  const np = new THREE.PlaneGeometry(.3, .3, 6, 1); { const a = np.attributes.position; for (let i = 0; i < a.count; i++) a.setZ(i, -(a.getX(i) ** 2) * .55); np.computeVertexNormals(); }
  const nb = add(torso, np, new THREE.MeshStandardMaterial({ map: num, transparent: true, roughness: .7, polygonOffset: true, polygonOffsetFactor: -2 }), 0, .36, -.158); nb.rotation.y = Math.PI;
  head.position.y = .855; head.scale.setScalar(.48); add(head, squircle(.37, 2.9, 36, 26), skin, 0, 0, 0, [1, .93, .95]);
  [-1, 1].forEach(s => { add(head, new THREE.SphereGeometry(.07, 14, 10), skin, s * .365, -.04, 0, [.6, 1, 1]); add(head, new THREE.SphereGeometry(.045, 12, 8), new THREE.MeshBasicMaterial({ color: 0xff9ab0, transparent: true, opacity: .22 }), s * .21, -.115, .325, [1.25, .7, .25]); });
  const eyes = new THREE.Group(), happy = new THREE.Group(), sad = new THREE.Group(); head.add(eyes, happy, sad); happy.visible = sad.visible = false;
  [-1, 1].forEach(s => { add(eyes, new THREE.SphereGeometry(.058, 18, 14), dark, s * .135, -.005, .338, [.82, 1.25, .35]); add(eyes, new THREE.SphereGeometry(.02, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .135 + .017, .03, .358, [1, 1, .4]); add(eyes, new THREE.SphereGeometry(.01, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff }), s * .135 - .015, -.03, .358);
    add(happy, new THREE.TorusGeometry(.05, .014, 8, 18, Math.PI), dark, s * .135, -.02, .345); const x = add(sad, new THREE.TorusGeometry(.045, .013, 8, 18, Math.PI), dark, s * .135, .02, .345); x.rotation.z = Math.PI; });
  const mouth = add(head, new THREE.TorusGeometry(.036, .011, 8, 16, Math.PI), dark, 0, -.125, .345); mouth.rotation.z = Math.PI; const wow = add(head, new THREE.SphereGeometry(.045, 14, 10), std(0xb3324f), 0, -.14, .335, [1.1, .85, .35]); wow.visible = false;
  // 머리카락과 모자
  add(head, new THREE.SphereGeometry(.395, 28, 18, 0, 7, 0, 1.62), hair, 0, .015, -.03, [1, .97, 1]).rotation.x = -.34; [-1, 1].forEach(s => add(head, new THREE.CapsuleGeometry(.05, .13, 4, 10), hair, s * .325, -.05, .11));
  if (o.tail) { const t = new THREE.Group(); t.position.set(0, .02, -.37); t.rotation.x = -.5; add(t, new THREE.SphereGeometry(.07, 12, 8), accent); [[0, 1], [-.05, .84], [.055, .88]].forEach(([x, k]) => add(t, lathe([[0, 0], [.09, -.08], [.12, -.3], [.1, -.6], [.045, -.88], [0, -1.02]].map(q => [q[0] * k, q[1] * k]).reverse(), 14), hair, x, 0, -.03).rotation.z = x * 2.4); head.add(t); (o.tails ||= []).push(t); }
  const cap = new THREE.Group(); cap.position.set(0, .1, -.01); cap.rotation.x = -.08; head.add(cap); add(cap, new THREE.SphereGeometry(.405, 32, 16, 0, 7, 0, Math.PI / 2), M(o.cap), 0, 0, 0, [1, .82, 1]); add(cap, new THREE.TorusGeometry(.402, .022, 8, 40).rotateX(Math.PI / 2), accent); add(cap, new THREE.SphereGeometry(.03, 12, 8), M(o.cap), 0, .33);
  { const s = new THREE.Shape(); s.absellipse(0, .1, .3, .3, Math.PI, 0, true); s.lineTo(-.3, .1); add(cap, new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: true, bevelSize: .015, bevelThickness: .012, bevelSegments: 2, curveSegments: 24 }).rotateX(Math.PI / 2), accent, 0, .03, .26); }
  if (o.ears) [-1, 1].forEach(s => { const e = new THREE.Group(); e.position.set(s * .16, .27, -.02); e.rotation.z = -s * .22; add(e, new THREE.CapsuleGeometry(.07, .27, 6, 14), M(o.cap), 0, .17, 0, [1, 1, .6]); add(e, new THREE.CapsuleGeometry(.038, .2, 6, 12), M(0xffb3cf), 0, .17, .03, [1, 1, .5]); cap.add(e); });
  const hand = c => { const g = new THREE.Group(); add(g, squircle(.064, 2.6, 16, 12), M(c)); return g; }, foot = () => { const g = new THREE.Group(); add(g, squircle(.1, 3, 18, 12), accent, 0, .01, .05, [.76, .72, 1.4]); add(g, squircle(.104, 4, 18, 8), white, 0, -.055, .05, [.78, .22, 1.42]); return g; };
  const hl = hand(o.gloveL || o.accentHex || 0xffffff), hr = hand(o.gloveR || 0xffffff); if (o.mitt) { hl.children[0].visible = false; add(hl, squircle(.15, 2.5, 18, 14), M(0xb5673a), 0, .03, .03, [1, 1.1, .6]); }
  const AL = new Limb(root, .3, .29, .062, .046, shirt, skin, hl), AR = new Limb(root, .3, .29, .062, .046, shirt, skin, hr), LL = new Limb(root, .39, .4, .09, .066, pants, pants, foot()), LR = new Limb(root, .39, .4, .09, .066, pants, pants, foot());
  root.traverse(m => { if (m.isMesh) m.castShadow = !m.material.transparent; });
  const v = [V3(), V3(), V3(), V3()], ch = { root, head, torso, hips, AL, AR, hl, hr, tails: o.tails || [], LL, LR, faceParts: [eyes, happy, sad, mouth, wow],
    face(f) { eyes.visible = f === 'n' || f === 'wow'; happy.visible = f === 'happy'; sad.visible = f === 'sad'; wow.visible = f === 'happy' || f === 'wow'; mouth.visible = !wow.visible; mouth.rotation.z = f === 'sad' ? 0 : Math.PI; },
    // p: [hx,hy,hz, 골반yaw, 몸통yaw, 앞기울기, 옆기울기, 머리yaw, 왼손xyz, 오른손xyz, 왼발xyz, 오른발xyz]
    pose(p) {
      const up = TALL * clamp(p[1] / .56, 0, 1.2); p = p.slice(); [1, 9, 12].forEach(i => p[i] += up);
      hips.position.set(p[0], p[1], p[2]); hips.rotation.y = p[3] * RAD; torso.position.set(p[0], p[1] + .1, p[2]); torso.rotation.set(p[5] * RAD, p[4] * RAD, p[6] * RAD, 'YXZ'); head.rotation.y = (p[7] - p[4]) * RAD; head.rotation.x = -p[5] * RAD * .75; torso.updateMatrix(); hips.updateMatrix();
      const f = torso.rotation.y; AL.set(v[0].set(.225, .46, 0).applyMatrix4(torso.matrix), V3(p[8], p[9], p[10]), V3(Math.cos(f) * .6 - Math.sin(f) * .4, -1, -Math.sin(f) * .6 - Math.cos(f) * .4)); AR.set(v[1].set(-.225, .46, 0).applyMatrix4(torso.matrix), V3(p[11], p[12], p[13]), V3(-Math.cos(f) * .6 - Math.sin(f) * .4, -1, Math.sin(f) * .6 - Math.cos(f) * .4));
      const y = hips.rotation.y, kn = V3(Math.sin(y), 0, Math.cos(y)); LL.set(v[2].set(.115, -.03, 0).applyMatrix4(hips.matrix), V3(p[14], p[15], p[16]), kn.clone().add(V3(.25, 0, 0))); LR.set(v[3].set(-.115, -.03, 0).applyMatrix4(hips.matrix), V3(p[17], p[18], p[19]), kn.clone().add(V3(-.25, 0, 0))); LL.e.rotation.y = LR.e.rotation.y = y * .8;
    } };
  return ch;
}
/* 키프레임: 비균등 에르미트 보간 */
function track(keys) { const n = keys.length; return (t, out = []) => { if (t <= keys[0][0]) return keys[0][1].slice(); if (t >= keys[n - 1][0]) return keys[n - 1][1].slice(); let i = 0; while (t > keys[i + 1][0]) i++; const [t0, a] = keys[i], [t1, b] = keys[i + 1], h = t1 - t0, u = (t - t0) / h, pr = keys[i - 1], nx = keys[i + 2], u2 = u * u, u3 = u2 * u; for (let k = 0; k < a.length; k++) { const m0 = pr ? (b[k] - pr[1][k]) / (t1 - pr[0]) : 0, m1 = nx ? (nx[1][k] - a[k]) / (nx[0] - t0) : 0; out[k] = (2 * u3 - 3 * u2 + 1) * a[k] + (u3 - 2 * u2 + u) * h * m0 + (-2 * u3 + 3 * u2) * b[k] + (u3 - u2) * h * m1; } return out; }; }
const mix = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
/* 같은 뼈대에 붙은 조각을 한 덩어리로 합쳐 드로우콜을 줄임 (표정·머리끈 등 움직이는 부분은 제외) */
function bake(g, keep = []) {
  g.updateWorldMatrix(true, true); const inv = g.matrixWorld.clone().invert(), B = new Map(), rm = [];
  (function walk(o) { for (const c of o.children) { if (keep.includes(c)) continue; if (c.isMesh && c.visible) { const m = c.material, plain = m.isMeshStandardMaterial && !m.map && !m.transparent && m.emissive.getHex() === 0, k = plain ? 'v' : m; (B.get(k) || B.set(k, []).get(k)).push(c); rm.push(c); } walk(c); } })(g);
  const out = []; for (const [k, L] of B) {
    const P = [], N = [], C = [], U = [], I = []; let base = 0;
    for (const m of L) { const q = m.geometry.clone().applyMatrix4(inv.clone().multiply(m.matrixWorld)), n = q.attributes.position.count, c = m.material.color; P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array); if (q.attributes.uv) U.push(...q.attributes.uv.array); else for (let i = 0; i < n; i++) U.push(0, 0); if (k === 'v') for (let i = 0; i < n; i++) C.push(c.r, c.g, c.b); if (q.index) for (const i of q.index.array) I.push(i + base); else for (let i = 0; i < n; i++) I.push(i + base); base += n; }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); if (k === 'v') q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); q.setIndex(I);
    const mesh = new THREE.Mesh(q, k === 'v' ? new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }) : k); mesh.castShadow = !mesh.material.transparent; out.push(mesh);
  }
  rm.forEach(m => m.parent.remove(m)); out.forEach(m => g.add(m));
}
function bakeChar(c) { bake(c.head, [...c.faceParts, ...c.tails]); c.faceParts.forEach(f => f.isGroup && bake(f)); c.tails.forEach(t => bake(t)); bake(c.torso, [c.head]); bake(c.hips); [c.hl, c.hr, c.LL.e, c.LR.e].forEach(g => bake(g)); return c; }
/* 우리 팀 6명. 타순대로 돌아가며 타석에 섬 */
const TEAM = [0x4a3024, 0x3f2a20, 0x553828, 0x452c22, 0x4f3426, 0x3a271f].map(h => ({ num: '12', skin: 0xf0c4a4, hair: h, cap: 0x1f2c66, tail: true })).map(o => { const c = makeChar({ shirt: 0x1f2c66, pants: 0xe4e1ea, accent: 0x121a3c, accentHex: 0x121a3c, gloveL: 0xe9e6ee, gloveR: 0xe9e6ee, numEdge: '#0c1433', ...o }); scene.add(c.root); c.root.visible = false; return bakeChar(c); });
let hero = TEAM[0]; hero.root.visible = true;
/* 상대 팀 주자 (공격 장면용) */
const rival = bakeChar(makeChar({ ...OPP, skin: 0xd9a883, num: '7' })); rival.root.visible = false; scene.add(rival.root);
const BOX = V3(-1.12, 0, .06);
hero.root.position.copy(BOX); hero.root.rotation.y = Math.PI / 2;
const pitcher = makeChar({ ...OPP, skin: 0xd9a883, num: '1', mitt: true, gloveR: 0xd9a883 }); bakeChar(pitcher);
pitcher.root.position.set(0, .44, -18.4); scene.add(pitcher.root);
const fielders = [[-24, -62], [0, -84], [24, -62]].map(([x, z], i) => { const f = makeChar({ skin: [0xffd9bf, 0xd9a073, 0xf3c39c][i], ...OPP, num: String(i + 4), mitt: true, gloveR: 0xd9a883 }); f.root.position.set(x, 0, z); f.root.rotation.y = Math.atan2(-x, -z); f.root.scale.setScalar(1.25); f.pose([0, .56, 0, 0, 0, 14, 0, 0, .34, .72, .3, -.34, .72, .3, .22, .09, .05, -.22, .09, -.02]); scene.add(f.root); return bakeChar(f); });
/* 타자 포즈: [hx,hy,hz, 골반, 몸통, 앞, 옆, 머리, 왼발xyz, 오른발xyz, 손잡이xyz, 배트방위각, 배트고도각] */
const BP = {
  ready: [0, .57, 0, 2, -12, 6, 0, 74, .27, .09, .02, -.27, .09, 0, -.05, 1.0, .42, -14, 64],
  coil: [-.12, .5, -.02, -30, -56, 10, 3, 78, .22, .15, .04, -.3, .09, -.02, -.34, 1.1, .3, -84, 50],
  load: [-.07, .54, 0, -16, -34, 6, 2, 76, .24, .17, .02, -.28, .09, 0, -.2, 1.04, .42, -42, 58],
  hit: [.07, .53, .03, 58, 40, 12, -6, 62, .38, .09, .05, -.24, .11, .05, .06, .93, .47, 4, -7],
  thru: [.1, .55, .02, 84, 92, 6, -7, 66, .39, .09, .05, -.2, .16, .08, .4, 1.13, .12, 128, 14],
  end: [.1, .57, .01, 90, 108, 0, -8, 78, .39, .09, .05, -.18, .2, .1, .33, 1.28, -.14, 216, 22]
};
const swingTrack = track([[0, BP.load], [.07, BP.hit], [.16, BP.thru], [.34, BP.end], [1.2, BP.end]]);
const batHolder = new THREE.Group(); hero.root.add(batHolder);
function setHero(i) { hero = TEAM[i]; hero.root.visible = true; hero.root.add(batHolder); batHolder.visible = true; hero.root.position.copy(BOX); hero.root.rotation.set(0, Math.PI / 2, 0); hero.face('n'); }
/* 주루 자세 */
const runPose = (f, k = 1) => { const s = Math.sin(f), c = Math.cos(f); return [0, .55 + Math.abs(s) * .05, 0, s * 9, -s * 14, 16 * k, 0, 0, .3, .88 + s * .12, .12 - s * .3, -.3, .88 - s * .12, .12 + s * .3, .12, .09 + Math.max(0, c) * .27 * k, s * .36 * k, -.12, .09 + Math.max(0, -c) * .27 * k, -s * .36 * k]; };
const SLIDE = [0, .2, -.12, 14, 8, -38, 6, 0, .42, .5, -.42, -.36, .98, .12, .12, .13, .52, -.17, .1, .26];
const leadPose = t => { const b = Math.sin(t * 4) * .015; return [0, .48 + b, 0, 0, 0, 22, 0, 0, .3, .62 + b, .32, -.3, .62 + b, .32, .24, .09, .05, -.24, .09, -.05]; };
const cheerPose = t => { const h = Math.abs(Math.sin(t * 7)) * .22; return [0, .58 + h, 0, 0, Math.sin(t * 7) * 8, -6, 0, 0, .42, 1.62 + h, .1, -.42, 1.62 + h, .1, .16, .09 + h, 0, -.16, .09 + h, 0]; };
const outPose = t => [0, .56, 0, 0, 0, 24, 0, 0, .3, .62, .16, -.3, .62, .16, .16, .09, 0, -.16, .09, 0];
let curBat = null, curBatId = '', goldBat = null;
function equipModel(id) { if (id === curBatId) return; curBatId = id; if (curBat) batHolder.remove(curBat); curBat = makeBat(id); batHolder.add(curBat); }
const batDir = V3();
function poseHero(b) {
  const az = b[17] * RAD, e = b[18] * RAD; batDir.set(Math.sin(az) * Math.cos(e), Math.sin(e), Math.cos(az) * Math.cos(e)); const h = [b[14], b[15], b[16]];
  batHolder.position.set(h[0], h[1] + TALL * clamp(b[1] / .56, 0, 1.2), h[2]).addScaledVector(batDir, -.1); batHolder.quaternion.setFromUnitVectors(UP, batDir);
  hero.pose([...b.slice(0, 8), ...h, h[0] + batDir.x * .15, h[1] + batDir.y * .15, h[2] + batDir.z * .15, ...b.slice(8, 14)]);
}
const barrelWorld = V3(); function barrel() { return barrelWorld.set(0, .74, 0).applyMatrix4(batHolder.matrixWorld); }
/* 투수: 와인드업 → 다리 들기 → 스트라이드 → 코킹 → 릴리스 → 팔로스루. 릴리스는 REL초 */
const REL = 1.15;
const P0 = [0, .57, 0, 0, 0, 4, 0, 0, .05, .98, .3, -.05, .98, .3, .17, .09, 0, -.17, .09, 0];
const pitchTrack = track([[0, P0],
  [.42, [0, .6, -.03, -62, -72, -4, 0, 0, .1, 1.12, .24, .02, 1.12, .2, .13, .5, .27, -.12, .09, 0]],
  [.8, [.0, .5, .22, -50, -84, 4, 4, 0, .12, 1.08, .72, -.12, .92, -.5, .1, .16, .62, -.12, .09, -.05]],
  [1.02, [0, .47, .36, 10, -34, 2, 6, 0, .34, .86, .5, -.42, 1.5, -.12, .1, .09, .78, -.12, .09, -.05]],
  [REL, [0, .47, .44, 30, 28, 24, 8, 0, .4, .72, .42, -.24, 1.58, .78, .1, .09, .78, -.12, .13, -.12]],
  [1.38, [0, .48, .5, 48, 66, 48, 0, 0, .42, .72, .3, .34, .52, .82, .1, .09, .78, -.22, .34, -.2]],
  [1.8, [0, .55, .42, 10, 10, 14, 0, 0, .3, .8, .7, -.25, .75, .75, .16, .09, .72, -.2, .09, .32]],
  [2.4, P0]]);
