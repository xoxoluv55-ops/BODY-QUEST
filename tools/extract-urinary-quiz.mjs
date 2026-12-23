/* 배설계 게임의 문제를 첫 화면 '오답 복습'용 자료(hub/data/urinary-quiz.json)로 뽑습니다.
   배설계 문제를 고친 뒤에는 다시 실행하세요: node tools/extract-urinary-quiz.mjs */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT, serve, launch } from './browser.mjs';

export const OUT = path.join(ROOT, 'hub/data/urinary-quiz.json');
export async function extract(browser, base) {
  const page = await browser.open(base + '/bodyquest/games/urinary.html');
  await page.until("typeof WN_Q==='object'&&Object.keys(WN_Q).length>0");
  const data = await page.eval(`(()=>{
    const topics={},questions={},LV={'기초':1,'보통':2,'심화':3};
    ZDEF.forEach(d=>topics['urinary_'+d.id]=RK_ZN[d.id]);
    for(const k in WN_Q){const q=WN_Q[k];
      const a=q.type==='mcq'?q.choices.find(c=>c.id===q.answer).text:q.type==='ox'?q.answer:q.type==='match'?q.pairs.map(p=>p.left+' → '+p.right).join(' / '):q.items.join(' → ');
      questions[k]={t:'urinary_'+q._st,lv:LV[q.difficulty]||0,q:q.prompt,a,exp:q.explanation}}
    return {source:'bodyquest/games/urinary.html 에서 자동 추출 (tools/extract-urinary-quiz.mjs)',topics,questions}})()`);
  await page.close();
  return JSON.stringify(data, null, 1) + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const s = await serve(), b = await launch();
  try { const t = await extract(b, s.url); fs.writeFileSync(OUT, t); console.log('문제', Object.keys(JSON.parse(t).questions).length, '개 저장'); }
  finally { await b.close(); s.close(); }
}
