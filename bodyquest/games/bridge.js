/* BODY QUEST 통합 브리지
   - 각 기관계 게임(iframe 안)이 '탐험 완료' 순간을 상위 셸(index.html)에 알려 줍니다.
   - 게임 코드는 건드리지 않고, 화면 상태만 관찰합니다. 단독 실행(iframe 밖)일 때는 아무 일도 하지 않습니다. */
(function () {
  'use strict';
  var me = document.currentScript;
  var ch = me && me.getAttribute('data-ch');

  // 틀린 문제를 기기에 남겨 첫 화면 '오답 복습'에서 보여 줍니다. 다시 맞히면 지웁니다. (순환계가 채점할 때 호출)
  window.__bqWrong = function (id, ok) {
    try {
      var KEY = 'bq_wrong_v1', all = JSON.parse(localStorage.getItem(KEY) || '{}') || {}, k = ch + ':' + id;
      if (ok) delete all[k]; else all[k] = { n: ((all[k] && all[k].n) || 0) + 1, ts: Date.now() };
      localStorage.setItem(KEY, JSON.stringify(all));
    } catch (e) {}
  };

  if (!ch || window.parent === window) { window.__bqComplete = function () {}; return; }

  var last = 0;
  function post(msg) { try { window.parent.postMessage(msg, '*'); } catch (e) {} }
  function done() {
    var now = Date.now();
    if (now - last < 4000) return;      // 같은 완료 신호 중복 방지
    last = now;
    post({ bq: 'complete', ch: ch });
  }
  window.__bqComplete = done;

  // 셸이 포커스를 요청하면 게임 창이 키보드 입력을 받도록
  window.addEventListener('message', function (e) {
    if (e.data && e.data.bq === 'focus') { try { window.focus(); } catch (er) {} }
  });

  // 특정 요소에 클래스가 '붙는 순간'을 완료로 봅니다.
  function watchClass(id, cls) {
    function attach() {
      var el = document.getElementById(id);
      if (!el) return false;
      var on = el.classList.contains(cls);
      new MutationObserver(function () {
        var now = el.classList.contains(cls);
        if (now && !on) done();
        on = now;
      }).observe(el, { attributes: true, attributeFilter: ['class'] });
      return true;
    }
    if (!attach()) document.addEventListener('DOMContentLoaded', attach);
  }

  function ready(fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn();
  }

  if (ch === 'circulatory') {
    // 순환 대탐험: 최종 결과 화면(#ov-result)이 열리면 완료
    ready(function () {
      watchClass('ov-result', 'show');
      // 첨단 아케이드에 로그인한 이름을 팀 이름 칸에 미리 넣어 줌 (비어 있을 때만)
      try {
        var st = JSON.parse(localStorage.getItem('cheomdan_v1') || 'null');
        var p = st && st.current && st.players && st.players[st.current];
        var inp = document.getElementById('teamName');
        if (p && p.name && inp && !inp.value) inp.value = p.name;
      } catch (e) {}
    });
  } else if (ch === 'respiratory') {
    // LUNG PARKOUR: 전체 엔딩(#ending, ALL CLEAR)이 열리면 완료
    ready(function () { watchClass('ending', 'show'); });
  } else if (ch === 'urinary') {
    // 배설계: 4개 구역 완성 후 피날레(finalFlow) 연출이 끝나면 완료
    ready(function () {
      // 목차의 '← 기관계 선택' 버튼 → BODY QUEST 처음(기관계 선택) 화면으로
      var tb = document.getElementById('tocBack');
      if (tb) tb.onclick = function () { post({ bq: 'go', ch: 'digestive' }); };
      if (typeof window.finalFlow === 'function') {
        var orig = window.finalFlow;
        window.finalFlow = function () {
          var r = orig.apply(this, arguments);
          setTimeout(done, 6500);
          return r;
        };
      }
    });
  }
  // digestive(INSIDE RUSH)는 게임 코드의 showFinal()에서 window.__bqComplete()를 직접 호출합니다.
})();
