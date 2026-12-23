/* 게임 안의 문제를 첫 화면 '오답 복습'용 자료(hub/data/*-quiz.json)로 뽑습니다.
   순환계·배설계 문제를 고친 뒤에는 다시 실행하세요: node tools/extract-quiz.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, serve, launch } from './browser.mjs';

export const UNITS = ['circulatory', 'urinary'];
export const out = u => path.join(ROOT, `hub/data/${u}-quiz.json`);
const LV = { 기초: 1, 보통: 2, 심화: 3 };
/* 문제 유형(객관식·OX·연결·순서)에 맞춘 정답 글 */
export const answerText = q => q.type === 'mcq' ? q.choices.find(c => c.id === q.answer).text : q.type === 'ox' ? q.answer
  : q.pairs ? q.pairs.map(p => p.left + ' → ' + p.right).join(' / ') : q.items.join(' → ');
const toHub = (t, q) => ({ t, lv: LV[q.difficulty] || 0, q: q.prompt, a: answerText(q), exp: q.explanation });

/* 게임 원본의 문제를 그대로 읽음 */
export async function raw(u, browser, base) {
  const page = await browser.open(`${base}/bodyquest/games/${u}.html`);
  const [ready, get] = u === 'urinary'
    ? ["typeof WN_Q==='object'&&Object.keys(WN_Q).length>0", '({q:WN_Q,z:Object.fromEntries(ZDEF.map(d=>[d.id,RK_ZN[d.id]]))})']
    : ["typeof QUIZ_BANK==='object'&&QUIZ_BANK.length>0", 'QUIZ_BANK'];
  await page.until(ready); const d = await page.eval(get); await page.close();
  return d;
}

export async function extract(u, browser, base) {
  const topics = {}, questions = {}, d = await raw(u, browser, base);
  if (u === 'urinary') {
    for (const k in d.z) topics['urinary_' + k] = d.z[k];
    for (const k in d.q) questions[k] = toHub('urinary_' + d.q[k]._st, d.q[k]);
  }
  if (u === 'circulatory') {
    ['심장 기초', '허파순환', '온몸순환', '심장순환', '통합 순환'].forEach((n, i) => { topics['circulatory_' + (i + 1)] = n; });
    for (const q of d) questions[q.id] = { t: 'circulatory_' + q.stage, lv: 0, q: q.q, a: q.options[q.answer], exp: q.exp };
  }
  return JSON.stringify({ source: `bodyquest/games/${u}.html 에서 자동 추출 (tools/extract-quiz.mjs)`, topics, questions }, null, 1) + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await serve(), b = await launch();
  try { await Promise.all(UNITS.map(async u => { const t = await extract(u, b, s.url); fs.writeFileSync(out(u), t); console.log(u, Object.keys(JSON.parse(t).questions).length, '문제 저장'); })); }
  finally { await b.close(); s.close(); }
}
