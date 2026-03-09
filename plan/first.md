# Tank Battle 3D - Implementation Plan

## Phase 1: 기본 3D 씬

### Step 1 — HTML + Three.js 셋업
- `index.html`에 Three.js CDN (importmap 또는 script 태그)
- `Scene`, `PerspectiveCamera`, `WebGLRenderer` 생성
- `OrbitControls`로 카메라 조작
- `DirectionalLight` + `AmbientLight` 조명
- `requestAnimationFrame` 루프

### Step 2 — 지형 생성
- Simplex 노이즈 함수 구현 (또는 간단한 sin 조합)
- `PlaneGeometry(200, 200, 128, 128)` 생성
- 각 vertex의 y값을 노이즈로 설정 (높이 범위 약 0~15)
- 높이에 따른 vertex color (낮은 곳: 초록, 높은 곳: 갈색)
- `MeshLambertMaterial({ vertexColors: true })` 적용
- geometry.computeVertexNormals()로 부드러운 셰이딩

---

## Phase 2: 탱크 모델

### Step 3 — 탱크 조립 (Group 계층 구조)
```
tankGroup (루트 — 월드 위치/회전)
├── hullGroup (차체 — 지형 기울기)
│   ├── bodyMesh      — 납작한 Box (4×1.2×3)
│   ├── leftTrack     — 긴 Box (0.8×1×4) — x:-2.0
│   ├── rightTrack    — 긴 Box (0.8×1×4) — x:+2.0
│   └── turretGroup (포탑 — 좌우 ±20° 회전)
│       ├── turretMesh — Cylinder (반지름 1.2, 높이 0.8)
│       └── gunPivot (포신 — 상하 ±10° 회전)
│           └── gunMesh — Cylinder (반지름 0.15, 길이 3)
```

### Step 4 — createTank() 함수
- id, color, position, turretAngle, gunPitch 등 속성
- Three.js Group 조립 후 scene에 add
- Player 1: 파랑(0x4a9eff), Player 2: 빨강(0xff4a4a)

---

## Phase 3: 지형 위 이동

### Step 5 — 지형 높이 & 노멀 조회
- `getTerrainHeight(x, z)` — Raycaster 또는 높이맵 보간으로 y값 계산
- `getTerrainNormal(x, z)` — 인접 4점으로 노멀 벡터 계산
- 경사각 = acos(normal.y), 35° 이상이면 이동 불가

### Step 6 — 탱크 이동 로직
- 전진/후진: 탱크 forward 방향 × speed × dt
- 좌/우 회전: tankGroup의 y축 회전
- 매 프레임: 탱크 위치의 지형 높이로 y 갱신
- hullGroup을 지형 노멀에 맞춰 기울이기 (lookAt 또는 quaternion)
- canMoveTo(): 목표 위치의 경사각 체크

---

## Phase 4: 포탑 & 사격

### Step 7 — 포탑/포신 제어
- turretGroup: y축 로컬 회전 (±20° 클램프)
- gunPivot: x축 로컬 회전 (위 40°, 아래 10° 비대칭 클램프)
  - gunPitch < 0 = 위, gunPitch > 0 = 아래
  - clamp: Math.max(-40°, Math.min(+10°, gunPitch))
- AI 액션: turretLeft, turretRight → turretAngle 조절
- 포신 pitch: AI가 적과의 고도차로 자동 계산

### Step 8 — 포탄 발사
- 포신 끝 월드 좌표 계산 (gunMesh의 끝점 → localToWorld)
- 포신 방향 벡터 계산
- 포탄: 작은 Sphere, 매 프레임 방향 × bulletSpeed × dt 이동
- 충돌: Raycaster로 지형 충돌 + 상대 탱크 바운딩박스 충돌
- 피격 시: +1점, 폭발 이펙트, 대상 리스폰

---

## Phase 5: AI

### Step 9 — AI 인터페이스 변경
```js
// 입력
info = {
  map: { size, getHeight(x,z) },
  self: { x, y, z, angle, turretAngle, gunPitch, cooldown, dead },
  enemy: { x, y, z, distance, angleH, angleV },
}
// 출력 (7개 액션)
{ forward, backward, left, right, turretLeft, turretRight, fire }
```

### Step 10 — alg1.js / alg2.js 재작성
- 기존 2D 전략을 3D로 변환
- 고도차 고려한 사격 각도 계산
- 지형 경사 회피 로직 추가

---

## Phase 6: UI & 완성

### Step 11 — HUD (HTML 오버레이)
- `position: absolute` div로 점수 표시
- 메뉴 화면 / 게임 오버 화면
- Space로 시작/재시작

### Step 12 — 이펙트
- 머즐 플래시: PointLight (0.1초 점멸)
- 폭발: SphereGeometry 확대 후 소멸 (또는 Sprite)
- 포탄: 작은 노란 구체

### Step 13 — 교착상태 & 리포팅
- 45초 점수 무변화 → STALEMATE
- document.title로 결과 보고

---

## File Changes

| 파일 | 변경 |
|------|------|
| `index.html` | 전면 재작성 — Three.js 3D 게임 |
| `alg1.js` | 재작성 — 3D AI (7개 액션) |
| `alg2.js` | 재작성 — 3D AI (7개 액션) |
