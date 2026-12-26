/* 올리기 전 자동 검사: node tests/smoke.mjs
   실제 브라우저로 첫 화면과 네 게임을 열어, 오류 없이 열리는지와 자주 깨지는 부분을 확인합니다.
   (게임을 끝까지 플레이하는 검사는 아닙니다.) */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { ROOT, serve, launch, sleep } from '../tools/browser.mjs';
import { extract, out, UNITS } from '../tools/extract-quiz.mjs';

const G = '/bodyquest/games/', PHONE = { width: 812, height: 375, mobile: true }, TALL = { width: 375, height: 812, mobile: true };
const PLAYER = { cheomdan_v1: { players: { '|시험': { name: '시험', cls: '', best: {} } }, current: '|시험', lastOwner: '|시험' } };
const shots = process.argv.includes('--shots') ? path.join(ROOT, 'test-shots') : null;
if (shots) fs.mkdirSync(shots, { recursive: true });

const srv = await serve(), br = await launch();
const clean = p => { assert.deepEqual(p.errors, [], '화면 오류'); assert.deepEqual(p.missing, [], '없는 파일'); };
const tests = [];
/* 이름에 들어간 말로 골라 돌리기: --only=소화계 / --skip=소화계 */
const arg = k => process.argv.find(a => a.startsWith(`--${k}=`))?.split('=')[1];
const test = (name, fn) => { if ((!arg('only') || name.includes(arg('only'))) && (!arg('skip') || !name.includes(arg('skip')))) tests.push([name, fn]); };

for (const [g, ready] of [['digestive', "document.querySelector('#root')?.children.length>0"], ['circulatory', "document.querySelectorAll('button').length>3"], ['respiratory', "[...document.querySelectorAll('button')].some(b=>/START/.test(b.textContent)&&b.offsetWidth)"], ['urinary', "document.querySelectorAll('#tocCards>*').length>=4"]])
  for (const [kind, size] of [['PC', {}], ['휴대폰 가로', PHONE]])
    test(`${g} 열림 (${kind})`, async () => {
      const p = await br.open(srv.url + G + g + '.html', size);
      await p.until(ready); await sleep(1500);
      if (shots) await p.shot(path.join(shots, `${g}-${kind === 'PC' ? 'pc' : 'phone'}.png`));
      clean(p); await p.close();
    });

test('호흡계: 외부 서버가 막혀도 3D 화면이 열림', async () => {
  const p = await br.open(srv.url + G + 'respiratory.html', { offline: true });
  await p.until("[...document.querySelectorAll('button')].some(b=>/START/.test(b.textContent)&&b.offsetWidth)"); await sleep(1500);
  if (shots) await p.shot(path.join(shots, 'respiratory-offline.png'));
  clean(p);
  const used = await p.eval("performance.getEntriesByType('resource').filter(r=>/three/.test(r.name)&&r.decodedBodySize).map(r=>new URL(r.name).pathname)");
  assert.deepEqual(used, [G + 'vendor/three-0.170.0.module.min.js']);
  await p.close();
});

test('첫 화면과 BODY QUEST 연결 화면 열림', async () => {
  const p = await br.open(srv.url + '/', { storage: PLAYER });
  await p.until("document.querySelectorAll('#mapGrid button').length===6"); clean(p); await p.close();
  const q = await br.open(srv.url + '/bodyquest/#urinary');
  await q.until("document.getElementById('game').contentDocument?.querySelectorAll('#tocCards>*').length>=4"); clean(q); await q.close();
});

test('소화계: 처음 받는 양 4MB 이하 (압축 전), 그림 파일이 모두 있음', async () => {
  const p = await br.open(srv.url + G + 'digestive.html');
  await p.until("document.querySelector('#root')?.children.length>0"); await sleep(2500);
  console.log(`    소화계 처음 받는 양 ${(p.bytes / 1e6).toFixed(2)}MB (압축 전)`);
  await p.close();
  const html = fs.readFileSync(path.join(ROOT, G, 'digestive.html'), 'utf8');
  const used = new Set(html.match(/art\/digestive\/[0-9a-f]{12}\.\w+/g));
  assert.ok(used.size > 100);
  for (const f of used) assert.ok(fs.existsSync(path.join(ROOT, G, f)), f);
  assert.equal(fs.readdirSync(path.join(ROOT, G, 'art/digestive')).length, used.size, '쓰지 않는 그림 파일');
  assert.ok(p.bytes < 4e6, `너무 큼: ${p.bytes}`);
});

/* 소화계의 여덟 단계와 엔딩을 실제로 열어 그림·코드 오류를 확인 */
for (const id of ['mouthRush', 'esophagus', 'stomach', 'liver', 'gallbladder', 'pancreas', 'smallIntestine', 'largeIntestine', '엔딩'])
  test('소화계 단계: ' + id, async () => {
    const p = await br.open(srv.url + G + 'digestive.html');
    const click = (t, inFrame) => `(()=>{const d=${inFrame ? "document.querySelector('iframe').contentDocument" : 'document'};const e=[...d.querySelectorAll('button,a,[role=button]')].find(e=>e.offsetWidth&&(e.getAttribute('aria-label')||e.textContent).includes('${t}'));if(!e)return false;e.click();return true})()`;
    await p.until(click('소화계', true)); await p.until(click('식도')); await p.until('!!(window.__bqrGame&&window.__bqrGame.stage)');
    const before = p.bytes;
    if (id === '엔딩') await p.eval('__bqrGame.playEnding();1');
    else { await p.eval(`__bqrGame.stageId='${id}';__bqrGame.showIntro();1`); await sleep(800); await p.eval('__bqrGame.hideLayer();__bqrGame.startStage(0);1'); }
    await sleep(2500);
    if (shots) await p.shot(path.join(shots, 'stage-' + (id === '엔딩' ? 'ending' : id) + '.png'));
    assert.ok(await p.eval("performance.getEntriesByType('resource').filter(e=>e.name.includes('/art/')).length") > 0);
    assert.ok(p.bytes >= before); clean(p); await p.close();
  });

test('배설계: 무대가 찌그러지지 않고 화면 안에 들어옴', async () => {
  for (const size of [PHONE, TALL, { width: 1024, height: 768 }, {}]) {
    const p = await br.open(srv.url + G + 'urinary.html', size); await p.until("typeof wnInit==='function'");
    const r = await p.eval("(()=>{const e=document.getElementById('stage'),r=e.getBoundingClientRect();return{w:e.offsetWidth,l:r.left,t:r.top,r:innerWidth-r.right,b:innerHeight-r.bottom}})()");
    assert.equal(r.w, 1280); for (const k of ['l', 't', 'r', 'b']) assert.ok(r[k] > -1, k + ' ' + r[k]);
    await p.close();
  }
});

test('배설계: 세로 화면 안내가 나오고 닫힘', async () => {
  const p = await br.open(srv.url + G + 'urinary.html', TALL); await p.until("typeof wnInit==='function'");
  const on = () => p.eval("getComputedStyle(document.getElementById('turn')).display!=='none'");
  assert.equal(await on(), true); if (shots) await p.shot(path.join(shots, 'urinary-turn.png'));
  await p.eval("document.getElementById('turnGo').click()"); assert.equal(await on(), false); await p.close();
  const q = await br.open(srv.url + G + 'urinary.html'); await q.until("typeof wnInit==='function'");
  assert.equal(await q.eval("getComputedStyle(document.getElementById('turn')).display"), 'none'); await q.close();
});

for (const u of UNITS) test(u + ' 문제 자료가 게임과 같음', async () => {
  assert.equal(fs.readFileSync(out(u), 'utf8').replace(/\r\n/g, '\n'), await extract(u, br, srv.url), 'node tools/extract-quiz.mjs 를 다시 실행하세요');
});

test('순환계: 두 가지 퀴즈에서 틀리면 첫 화면 복습에 나오고, 다시 맞히면 사라짐', async () => {
  const p = await br.open(srv.url + G + 'circulatory.html', { storage: PLAYER });
  await p.until("typeof answerQuiz==='function'&&typeof __bqWrong==='function'");
  // 게임의 실제 채점 함수를 부름: 체크포인트(answerQuiz)와 갈림길(resolveFork)
  const cp = ok => p.eval(`(()=>{const q=QUIZ_BANK.find(q=>q.id==='s1c1');G.stage=G.stage||CONFIG.stages[0];G.chart=G.chart||{beatLen:.5,notes:[],events:[]};G.quiz={q,answered:false,final:false};answerQuiz(${ok}?q.answer:1);return 1})()`);
  const fork = ok => p.eval(`(()=>{const q=QUIZ_BANK.find(q=>q.id==='s1f1');G.stage=G.stage||CONFIG.stages[0];G.chart=G.chart||{beatLen:.5,notes:[],events:[]};G.fork={q,slot:0,correctLane:0,notes:[]};resolveFork({fork:0,lane:${ok}?0:3,label:'왼심방'},false);return 1})()`);
  await cp(false); await fork(false); await fork(false);
  const go = u => p.eval(`location.href=${JSON.stringify(srv.url + u)}`);
  const list = "[...document.querySelectorAll('#wList .qq')].map(e=>e.parentNode.textContent)";
  await go('/'); await p.until(list + '.length===2');
  assert.match((await p.eval(list))[0], /2번 틀림순환계 · 심장.*오른심방/s);
  await go(G + 'circulatory.html'); await p.until("typeof answerQuiz==='function'&&typeof __bqWrong==='function'");
  await cp(true); await fork(true);
  assert.equal(await p.eval("localStorage.getItem('bq_wrong_v1')"), '{}');
  clean(p); await p.close();
});

test('배설계에서 틀리면 첫 화면 복습에 나오고, 다시 맞히면 사라짐', async () => {
  const p = await br.open(srv.url + G + 'urinary.html', { storage: { ...PLAYER, 'lungParkour.save.v1': { quiz: { results: { an1: { correct: 0 } }, wrong: { an1: { count: 1, at: 5, resolved: false } } } } } });
  await p.until("typeof wnRecord==='function'");
  // 게임의 실제 기록 함수로 틀린 답을 두 번 남김
  await p.eval("wnRecord(WN_Q['kidney:mcq-filter'],false,'포도당');wnRecord(WN_Q['kidney:mcq-filter'],false,'요소')");
  const go = u => p.eval(`location.href=${JSON.stringify(srv.url + u)}`);
  const list = "[...document.querySelectorAll('#wList .qq')].map(e=>e.parentNode.textContent)";
  await go('/'); await p.until(list + '.length===2');
  const t = await p.eval(list); // 많이 틀린 것이 먼저
  assert.match(t[0], /2번 틀림.*배설계.*콩팥.*알부민/s); assert.match(t[1], /호흡계/);
  assert.match(await p.eval("document.getElementById('nextBox').textContent"), /호흡계·배설계 문제가 2개/);
  if (shots) { await p.eval("document.querySelector('[data-more=map]').click();document.querySelector('#review').scrollIntoView()"); await p.shot(path.join(shots, 'home-review.png')); }
  await go(G + 'urinary.html'); await p.until("typeof wnRecord==='function'");
  await p.eval("wnRecord(WN_Q['kidney:mcq-filter'],true,'',true)");
  await go('/'); await p.until(list + '.length===1');
  clean(p); await p.close();
});

let bad = 0, i = 0;
async function worker() {
  while (i < tests.length) {
    const [name, fn] = tests[i++];
    try { await fn(); console.log('✔', name); } catch (e) { bad++; console.log('✘', name, '\n   ', e.message); }
  }
}
try { await Promise.all([worker(), worker(), worker()]); } finally { await br.close(); srv.close(); }
if (!tests.length) { console.log('돌릴 검사가 없습니다.'); process.exit(1); }
console.log(bad ? `\n실패 ${bad}개` : `\n모두 통과 (${tests.length}개)`);
process.exit(bad ? 1 : 0);
