import json,re
r=lambda f:open(f,encoding='utf-8').read(); e=r('e_game.js'); a=r('a_core.js')
g=lambda p,s:re.search(p,s,re.S|re.M).group(0)
q=json.loads(r('quiz.json'))['questions']; bank={k:{'t':v['t'],'lv':v['lv'],'ai':v['o'].index(v['a'])} for k,v in q.items()}
out='/** @OnlyCurrentDoc */\n/* HOME RUN STAR 학년 대항전 서버 (Google Apps Script)\n   이 파일은 게임 코드와 같은 규칙에서 자동으로 만들어짐. 기존 BODY QUEST의 Code.gs와 ranking 시트는 전혀 쓰지 않음\n   설치 방법은 README.md 참고 */\n'+g(r'^const clamp = .*?$',a)+'\n'+g(r'^const TIERS = .*?$',e).split(', HITN')[0]+';\n'+g(r'^const INNINGS = .*?$',e)+'\n'+g(r'^const splitOpp = .*?$',e)+'\n'+g(r'^const oppBy = .*?$',e)+'\n'+g(r'^const oppNow = .*?$',e)+'\n'+g(r'^const Rules = \{.*?^\};',e)+'\n'+r('lg_core.js')+'var BANKQ = '+json.dumps(bank,separators=(',',':'))+';\n'+r('lg_server.js')
open('../server/league.gs','w',encoding='utf-8').write(out); print(len(out)//1024,'KB')
