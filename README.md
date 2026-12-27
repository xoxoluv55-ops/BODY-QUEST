# 첨단 아케이드

물리치료학과 팀 **첨단**이 만든 해부·생리 학습 게임 모음입니다.

- 주소: https://xoxoluv55-ops.github.io/BODY-QUEST/
- 로그인(이름·반) → 게임 고르기 → 점수가 순위표에 반영

| 게임 | 위치 |
|---|---|
| BODY QUEST — 인체 속 우주 탐험 (소화→순환→호흡→배설) | `bodyquest/` (이 저장소) |
| NERVE RUNNER | `../jejutest/` (xoxoluv55-ops/jejutest 저장소의 GitHub Pages) |
| ANATOMY ESCAPE | `../jejutest/anatomy/` (같은 곳) |
| HOME RUN STAR (홈런 스타) — 물리치료 야구 게임, 종합 순위에는 미포함 | `homerun-star/` (이 저장소) |

- 점수는 각 게임이 브라우저에 저장한 기록을 읽어 계산합니다. 계산 방법은 사이트의 '점수는 이렇게 계산해요'에 있습니다.
- 여러 기기 순위를 하나로 모으려면 `apps-script/README.md`를 따라 구글 시트를 연결하세요.
- NERVE RUNNER와 ANATOMY ESCAPE는 jejutest 저장소의 페이지 설정을 그대로 사용합니다. 그쪽 Pages 설정을 바꾸면 링크도 함께 바꿔야 합니다.
- 호흡계의 3D 부품 Three.js r170은 `bodyquest/games/vendor/`에 넣어 두었습니다. 수정하지 않은 원본이며 사용 허락(MIT)은 같은 폴더의 `LICENSE-three.txt`에 있습니다.

## 고친 뒤 자동 검사

Node 22 이상과 Chrome(또는 Edge)이 있으면 바로 실행할 수 있습니다. PR을 올리면 GitHub에서도 자동으로 돌아갑니다.

- `node tests/smoke.mjs` : 첫 화면과 네 게임이 오류 없이 열리는지, 소화계 단계와 엔딩이 열리는지, 틀린 문제가 첫 화면에 연결되는지 확인합니다. (끝까지 플레이하는 검사는 아닙니다.)
- `node tools/extract-quiz.mjs` : 순환계·배설계 문제를 고친 뒤 실행하면 첫 화면 복습 자료를 다시 만듭니다.
- `node tools/extract-art.mjs bodyquest/games/digestive.html` : 소화계 파일에 새로 들어간 큰 그림을 `bodyquest/games/art/`로 분리합니다.
