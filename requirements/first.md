# Tank Battle Game - Requirements

## Overview
2대의 AI 탱크가 전장에서 자유롭게 이동하며 사격하여 점수를 얻는 웹 게임.
먼저 목표 점수에 도달한 쪽이 승리한다. AI vs AI 관전 모드를 지원한다.

---

## FR-01: 게임 기본
- HTML5 Canvas (800x600) + vanilla JavaScript
- 60fps `requestAnimationFrame` 루프, 델타 타임 기반
- 게임 상태: MENU → PLAYING → GAME_OVER

## FR-02: 탱크
- 2대의 탱크: Player 1 (파랑), Player 2 (빨강)
- 탱크 모양: 앞이 뾰족한 삼각형 3꼭짓점 — 코(W/2+1, 0), 후좌(-W/2, -H/2), 후우(-W/2, H/2)
  - 렌더링과 충돌 판정 모두 동일한 삼각형 사용
- 회전 기반 이동 (전진/후진/좌회전/우회전)
- 이동 속도 150px/s, 회전 속도 180°/s
- 충돌: 캔버스 경계, 장애물, 상대 탱크와 통과 불가
- 코 슬라이딩: 전진 차단 시 ±15° 비껴서 미끄러짐

## FR-03: 사격
- 탱크 전방으로 직선 발사, 속도 400px/s
- 쿨다운 1초, 최대 동시 3발
- 벽/장애물/상대 탱크에 닿으면 소멸

## FR-04: 점수 & 승리
- 상대 피격 시 +1점, 5점 먼저 달성하면 승리
- 화면 상단에 점수 및 점수 도트 표시

## FR-05: 리스폰
- 피격 시 1.5초 비활성 후 안전한 랜덤 위치에 리스폰
- 리스폰 후 0.5초 무적 (깜빡임 표시)

## FR-06: 전장
- 5개 정적 장애물 (벽돌 패턴), 대칭 배치
- 어두운 배경 + 격자 라인

## FR-07: 충돌 감지
- 탱크: 삼각형 외형에 맞춘 3꼭짓점 (코, 후좌, 후우) 기반 충돌
  - `polyOverlapsRect()` — 탱크↔장애물
  - `polyOverlapsPoly()` — 탱크↔탱크
  - `circleOverlapsPoly()` — 총알↔탱크
- 총알↔장애물: `circleRect()`

## FR-08: Tank Stats HUD
- 각 탱크 하단에 실시간 스탯 패널 (반투명 박스)
- 3가지 정보:
  - **Wall**: 전방 레이캐스팅으로 벽/장애물까지 최소 거리
  - **Angle**: 전방 기준 상대방 각도 (−180°~+180°)
  - **Dist**: 상대방과의 직선 거리

## FR-09: AI 시스템
- 양쪽 탱크 모두 AI가 조종 (AI vs AI 관전 모드)
- AI는 사람과 동일한 5개 액션만 사용: `{ forward, backward, left, right, fire }`
- AI 입력: `{ map: {width, height, obstacles}, self: {x, y, angle, cooldown, dead}, stats: {wallDist, enemyAngle, enemyDist} }`
- 알고리즘은 별도 JS 파일로 분리, `tank.aiFunc`로 연결

## FR-10: AI 알고리즘 — alg1.js (Player 2)
- 함수명: `aiUpdate(info)`
- 전략: **Precision Hunter** — 추적 + 정밀 사격
- 벽 회피, 적 추적, ±12° 이내 사격
- 스턱/스핀 감지 후 회피 기동
- alg2 상대로 안정적 승리 가능

## FR-11: AI 알고리즘 — alg2.js (Player 1)
- 함수명: `ai2Update(info)`
- 전략: **Circle Strafe** — 원형 기동 + 측면 공격
- 중거리(200~350px) 유지, 적 주변 궤도 회전
- 히트 앤 런: 사격 후 궤도 방향 전환

## FR-12: 교착상태 감지
- 45초간 점수 변화 없으면 교착상태 판정
- `document.title`에 결과 표시 (WINNER:N 또는 STALEMATE)

## FR-13: 게임 화면
- **메뉴**: 타이틀, AI 알고리즘 소개, "Press Space to Start"
- **플레이**: 전장 + HUD + 스탯 패널
- **게임 오버**: 승자 발표, 최종 점수, "Press Space to Restart"
- 이펙트: 머즐 플래시, 폭발 효과

---

## Game Parameters

| Parameter         | Value      |
|-------------------|------------|
| Canvas            | 800×600    |
| Tank size         | 40×30 px   |
| Tank speed        | 150 px/s   |
| Rotation speed    | 180°/s     |
| Bullet speed      | 400 px/s   |
| Bullet radius     | 4 px       |
| Fire cooldown     | 1 s        |
| Max bullets       | 3          |
| Respawn delay     | 1.5 s      |
| Invincibility     | 0.5 s      |
| Win score         | 5          |
| Stalemate timeout | 45 s       |

## File Structure

```
echo/
├── index.html     # 게임 엔진 (렌더링, 물리, 충돌, HUD)
├── alg1.js        # AI 알고리즘 1 — Precision Hunter (P2)
├── alg2.js        # AI 알고리즘 2 — Circle Strafe (P1)
└── scripts/       # Playwright 테스트 스크립트
```
