# BODY QUEST — 인체 속 우주 탐험 (통합판)

물리치료과 1학년용 해부생리 교육 웹게임. 4개 기관계 게임을 순서대로 이어서 플레이합니다.

| 순서 | 기관계 | 파일 |
|---|---|---|
| 1 | 소화계 (INSIDE RUSH) | `games/digestive.html` |
| 2 | 순환계 (순환 대탐험 · 하트 스파크) | `games/circulatory.html` |
| 3 | 호흡계 (LUNG PARKOUR) | `games/respiratory.html` |
| 4 | 배설계 | `games/urinary.html` |

- `index.html` — 통합 셸. 상단 🧭 탭으로 기관계 이동, 각 게임 엔딩 시 '다음 탐험' 카드 표시
- `games/bridge.js` — 각 게임의 완료 순간을 셸에 알려 주는 연결 스크립트
- 바로가기: `index.html#circulatory`, `#respiratory`, `#urinary`
