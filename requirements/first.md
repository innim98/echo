# Tank Battle 3D - Requirements

## Overview
2대의 AI 탱크가 3D 랜덤 지형 위에서 자유롭게 이동하며 사격하여 점수를 얻는 웹 게임.
먼저 목표 점수에 도달한 쪽이 승리한다.

---

## FR-01: 기술 스택
- Three.js (WebGL) 기반 3D 렌더링
- vanilla JavaScript, 외부 빌드 도구 없음
- `index.html` + Three.js CDN + 알고리즘 파일

## FR-02: 지형
- Simplex/Perlin 노이즈 기반 랜덤 높이맵
- 완만한 산과 계곡 (너무 거칠지 않은 지형)
- 지형 크기: 200×200 유닛, 격자 해상도 128×128
- 잔디/흙 느낌의 색상 (높이에 따라 그라데이션)
- 경사 제한: 약 35° 이상이면 탱크 등반 불가

## FR-03: 탱크 모델링
탱크는 상층(포탑)과 하층(차체+궤도)으로 구성된다.

### 하층 — 차체 & 궤도
- **차체**: 납작한 육면체 (가운데 본체)
- **궤도**: 차체 양옆에 부착된 긴 육면체 2개 (왼쪽/오른쪽 트랙)
- 차체는 지형 노멀에 맞춰 기울어짐

### 상층 — 포탑 & 포신
- **포탑**: 차체 위에 올려진 둥근 원통형 또는 돔 형태
- **포신**: 포탑 전면에서 돌출된 가는 원통
- 포탑: 차체 기준 좌우 ±20° 회전 가능
- 포신: 포탑 기준 위 40°, 아래 10° 회전 가능 (비대칭)

### 색상
- Player 1: 파랑 계열
- Player 2: 빨강 계열

## FR-04: 탱크 이동
- 회전 기반 이동 (전진/후진/좌회전/우회전)
- 지형 위를 따라 이동 (Raycaster로 높이 추적)
- 경사면에서 자연스럽게 기울어짐
- 급경사(35°↑) 등반 불가
- 이동 속도: 15 유닛/s, 회전 속도: 90°/s

## FR-05: 포탑 & 포신 제어
- 포탑 좌우 회전: ±20° (차체 기준), 회전 속도 45°/s
- 포신 상하 회전: ±10° (포탑 기준), 회전 속도 30°/s
- AI가 제어하는 액션에 포탑/포신 추가 (총 7개 액션)

## FR-06: 사격
- 포신 끝에서 직선 발사 (3D 방향)
- 탄속: 80 유닛/s
- 쿨다운 1.5초, 최대 동시 3발
- 지형 또는 상대 탱크에 충돌 시 소멸 + 폭발 이펙트

## FR-07: 점수 & 승리
- 상대 피격 시 +1점
- 5점 먼저 달성하면 승리
- 45초간 점수 변화 없으면 교착상태 판정

## FR-08: 리스폰
- 피격 시 2초 대기 후 랜덤 위치 리스폰
- 리스폰 후 1초 무적

## FR-09: AI 시스템
- 양쪽 모두 AI 제어 (AI vs AI 관전)
- 7개 액션: forward, backward, left, right, turretLeft, turretRight, fire
  - (포신 상하는 AI가 자동 조준 시 내부 계산)
- AI 입력: map 정보, self 상태 (위치, 각도, 포탑각, 높이), 상대 정보 (거리, 각도)
- alg1.js (P2), alg2.js (P1) 별도 파일

## FR-10: 카메라
- OrbitControls로 관전자 자유 시점
- 마우스 드래그로 회전, 스크롤로 줌
- 기본 시점: 전장을 내려다보는 탑뷰

## FR-11: HUD
- HTML 오버레이로 점수 표시 (Canvas 위에)
- Player 1 좌측, Player 2 우측
- 게임 상태: MENU / PLAYING / GAME_OVER

## FR-12: 이펙트
- 발사 시 머즐 플래시 (포인트 라이트 순간 점멸)
- 피격 시 폭발 파티클
- 포탄 궤적: 작은 구체

---

## Game Parameters

| Parameter         | Value       |
|-------------------|------------|
| Terrain size      | 200×200    |
| Grid resolution   | 128×128    |
| Max slope         | 35°        |
| Tank speed        | 15 u/s     |
| Rotation speed    | 90°/s      |
| Turret yaw range  | ±20°       |
| Turret yaw speed  | 45°/s      |
| Gun pitch range   | +40° / -10° |
| Gun pitch speed   | 30°/s      |
| Bullet speed      | 80 u/s     |
| Fire cooldown     | 1.5 s      |
| Max bullets       | 3          |
| Respawn delay     | 2 s        |
| Invincibility     | 1 s        |
| Win score         | 5          |
| Stalemate timeout | 45 s       |

## File Structure

```
echo/
├── index.html     # 3D 게임 (Three.js + HUD + 게임 로직)
├── alg1.js        # AI 알고리즘 1 (P2)
├── alg2.js        # AI 알고리즘 2 (P1)
└── scripts/       # 테스트 스크립트
```
