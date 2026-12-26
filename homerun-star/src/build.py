import json,re,sys
URL=sys.argv[1] if len(sys.argv)>1 else 'https://script.google.com/macros/s/AKfycbzE8xvnZbxcCGhIX-CKQhysJarSIpYGsHAHTaKc6GxvesNwvx4RgeURUzexgqyGHWeK/exec'
assert URL=='' or re.fullmatch(r'https://script\.google\.com/macros/s/[\w-]+/exec',URL)
r=lambda f:open(f,encoding='utf-8').read()
js='\n'.join(r(f) for f in ['a_core.js','c_bats.js','b_world.js','d_chars.js','e_game.js','lg_core.js','g_lobby.js','h_stage.js','i_league.js','f_ui.js'])
import base64
ART={n:'data:image/webp;base64,'+base64.b64encode(open(f'../art/{n}.webp','rb').read()).decode() for n in ['bg','body','hair','map','logo','play','resume','laurel','i_bat','i_cup','n_bat','n_book','n_bar','n_gear']}
U=lambda n:'data:image/webp;base64,'+base64.b64encode(open(f'../art2/out/{n}.webp','rb').read()).decode()
BATN=['wood','berry','cotton','rainbow','ice','fire','gold','space','galaxy','secret','league']
ART2={n:U(n) for n in ['field','b_body','b_body_h','b_arm','ball','ball2','hit','hit_h','hitbg','win','win_h','winbg','cup','c1','c3']}
ART3={n:U(n) for n in ['pit0','pit1','pit2']+[a+b for a in('so','hr','sl2','sl3','sl4') for b in('_bg','','_h')]+['bat_'+b for b in BATN]+[f'uni{g}{h}' for g in(1,2,3) for h in('','_h')]}
BOX=json.load(open('../art2/out/box.json')); BOX['b_arm']=[370,360,470,250]; BOX={k:[round(x,1) for x in v] for k,v in BOX.items()}
LART={n:U(n) for n in ['sky','dome','flag1','flag2']}
bank=json.dumps(json.loads(r('quiz.json')),ensure_ascii=False,indent=0).replace('</','<\\/')
html=f'''<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8">
<title>홈런 스타</title>
<meta name="claude:search" content="홈런 스타(HOME RUN STAR)는 힘을 모아 공을 치고 물리치료 문제를 맞히며 베이스를 도는 3D 아케이드 야구 게임입니다. 2이닝 경기, 자유 연습, 시험 경기를 고를 수 있고 방망이 11종을 모읍니다. 메인 화면은 네이비와 금빛의 시네마틱 야구장이고, 야구 선수 캐릭터가 바람 속에서 살아 움직입니다.">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<!-- 학년 대항전 서버 주소: league.gs를 배포한 뒤 나온 https://script.google.com/macros/s/.../exec 주소를 content에 넣으세요 -->
<meta name="league-server" content="{URL}">
<meta name="theme-color" content="#0a0f20">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Black+Han+Sans&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css">
<script type="importmap">{{"imports":{{"three":"https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js"}}}}</script>
<style>
{r('style.css')}{r('style2.css')}{r('style3.css')}</style>
</head>
<body>
{r('loading.html').replace('__LART__',json.dumps(LART))}<script>LD.set(.08)</script>
{r('body.html')}<script id="art">/* 메인 화면 그림 레이어 (시안에서 누끼로 분리) */
const ART={json.dumps(ART)};LD.set(.18)</script>
<script id="art2">/* 경기·타격·결과·카드용 투명 레이어 */
Object.assign(ART,{json.dumps(ART2)});LD.set(.24)</script>
<script id="art3">/* 투수·슬라이딩·삼진·홈런 장면 레이어 */
const BOX2={json.dumps(BOX)};Object.assign(ART,{json.dumps(ART3)});LD.set(.34);document.querySelectorAll('[data-fit]').forEach(e=>{{const b=BOX2[e.dataset.fit];e.style.cssText=`left:${{(b[0]-140)/8.2}}%;top:${{(b[1]-130)/12.14}}%;width:${{b[2]/8.2}}%;height:${{b[3]/12.14}}%`}});document.querySelectorAll('[data-art]').forEach(e=>e.src=ART[e.dataset.art]);document.documentElement.style.setProperty('--logo','url('+ART.logo+')')</script>
<script type="application/json" id="bank">{bank}</script>
<script>setTimeout(function(){{if(!window.HRS)document.getElementById('loadT').textContent='시작하지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요.'}},15000)</script>
<script type="module">
{js}</script>
</body>
</html>
'''
open('../index.html','w',encoding='utf-8').write(html);print(len(html)//1024,'KB')
