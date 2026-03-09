# Tank Battle Game - Implementation Plan

## Overview
requirements/first.md의 모든 요구사항을 구현하기 위한 통합 계획.

---

## Phase 1: 게임 엔진 기초

### Step 1 — HTML 구조 & 게임 루프
- `index.html`에 Canvas(800×600) 생성
- `requestAnimationFrame` + 델타 타임 루프
- 게임 상태 머신: MENU / PLAYING / GAME_OVER
- keydown/keyup 입력 핸들러

### Step 2 — 장애물 & 배경
- 5개 정적 장애물 정의 (대칭 배치)
- 격자 배경 + 벽돌 패턴 장애물 렌더링

---

## Phase 2: 탱크 & 충돌

### Step 3 — 탱크 생성 & 렌더링
- `createTank()` — id, 위치, 각도, 색상, controls, score, cooldown, bullets
- 앞이 뾰족한 삼각형 렌더링 (충돌 형태와 동일한 3꼭짓점)
  - 꼭짓점: 코(W/2+1, 0), 후좌(-W/2, -H/2), 후우(-W/2, H/2)
  - 포신: 코에서 짧은 선, 후방 악센트

### Step 4 — 충돌 시스템 (convex polygon)
- `HULL_LOCAL` — 삼각형 외형에 맞춘 3꼭짓점 정의: 코(W/2+1, 0), 후좌(-W/2, -H/2), 후우(-W/2, H/2)
- `getTankVerts(x, y, angle)` — 월드 좌표 변환
- `pointInConvex()` — 볼록 다각형 내부 판정
- `segsCross()` — 선분 교차 판정
- `polyOverlapsRect()` — 탱크↔장애물
- `polyOverlapsPoly()` — 탱크↔탱크
- `circleOverlapsPoly()` — 총알↔탱크
- `circleRect()` — 총알↔장애물

### Step 5 — 이동 & 코 슬라이딩
- `canMoveTo(tank, nx, ny, otherTank)` — 5꼭짓점 기반 이동 가능 판정
- 이동 우선순위: 전체 → X축만 → Y축만 → ±15° 슬라이딩

---

## Phase 3: 사격 & 점수

### Step 6 — 총알
- 발사: 탱크 코 위치에서 전방으로 생성
- 쿨다운 1초, 최대 3발
- 매 프레임 이동, 경계/장애물 충돌 시 소멸

### Step 7 — 피격 & 점수
- `circleOverlapsPoly()`로 총알↔탱크 히트 판정
- 히트 시: +1점, 폭발 이펙트, 대상 dead 상태
- 5점 도달 시 GAME_OVER, `document.title = 'WINNER:N'`

### Step 8 — 리스폰
- `respawnPosition()` — 장애물/상대방과 겹치지 않는 랜덤 위치
- 1.5초 대기 후 리스폰, 0.5초 무적 (깜빡임)

---

## Phase 4: HUD & UI

### Step 9 — 점수 HUD
- 상단 좌/우에 플레이어별 점수 + 도트 표시

### Step 10 — 스탯 패널
- `raycast(ox, oy, angle)` — 캔버스 경계 + 장애물 4변 레이 교차
- `calcStats(self, enemy)` — wallDist, enemyAngle, enemyDist 계산
- `drawStatsPanel(tank, enemy, alignRight)` — 하단 좌/우 반투명 패널

### Step 11 — 게임 화면
- **메뉴**: 타이틀, AI 알고리즘명, "Press Space to Start"
- **게임 오버**: 승자, 최종 점수, "Press Space to Restart"
- 이펙트: `addExplosion()`, `addMuzzleFlash()`

---

## Phase 5: AI 시스템

### Step 12 — AI 프레임워크
- `tank.ai = true`, `tank.aiFunc = function` 속성 추가
- `updateTank()`에서 AI/키보드 입력을 통합 `input` 객체로 추상화
- AI 입력: `{ map, self, stats }` → 출력: `{ forward, backward, left, right, fire }`

### Step 13 — alg1.js (Precision Hunter)
- `aiUpdate(info)` — Player 2용
- 핵심 로직:
  - 스턱/스핀 감지 → 회피 기동
  - 벽 < 45px → 후진 + 적 방향 회전
  - 적 방향 회전 (±2°~4° 임계값)
  - ±12° 이내 사격
  - 거리별 전진/정지 전략
  - 적이 뒤에 있으면 (>90°) 빠른 회전

### Step 14 — alg2.js (Circle Strafe)
- `ai2Update(info)` — Player 1용
- 핵심 로직:
  - 내부 상태: strafeDir, switchTimer
  - 벽 < 60px → 후진 + 회전
  - 거리 200~350px 유지 (가까우면 후진, 멀면 전진)
  - 목표 각도 ~40° 유지하며 원형 기동
  - ±10° 이내 사격 → 궤도 방향 전환 (히트 앤 런)
  - 적이 뒤에 있으면 (>120°) 공격적 회전

---

## Phase 6: 교착상태 & 테스트

### Step 15 — 교착상태 감지
- 45초간 점수 변화 없으면 STALEMATE
- `document.title`로 결과 보고

### Step 16 — Playwright 자동 테스트
- `scripts/with_server.py` — HTTP 서버 관리
- `scripts/test_match.py` — 단일 매치 실행 & 결과 수집
- `scripts/test_streak.py` — 연속 승리 검증

---

## Modified Files

| 파일 | 역할 |
|------|------|
| `index.html` | 게임 엔진 (렌더링, 물리, 충돌, HUD, AI 통합) |
| `alg1.js` | AI — Precision Hunter (P2) |
| `alg2.js` | AI — Circle Strafe (P1) |
| `scripts/with_server.py` | 서버 라이프사이클 관리 |
| `scripts/test_match.py` | 단일 매치 자동 테스트 |
| `scripts/test_streak.py` | 연속 승리 검증 테스트 |

## Key Functions

| 함수 | 파일 | 역할 |
|------|------|------|
| `createTank()` | index.html | 탱크 객체 생성 |
| `getTankVerts()` | index.html | 오각형 월드 좌표 계산 |
| `canMoveTo()` | index.html | 이동 가능 판정 |
| `raycast()` | index.html | 전방 레이캐스팅 |
| `calcStats()` | index.html | 스탯 3종 계산 |
| `updateTank()` | index.html | 입력 처리 + 이동 + 사격 |
| `updateBullets()` | index.html | 총알 이동 + 충돌 |
| `aiUpdate()` | alg1.js | P2 AI 의사결정 |
| `ai2Update()` | alg2.js | P1 AI 의사결정 |
