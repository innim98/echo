# 관전 대시보드 구현 계획

## 수정 파일
- `server/server.js` — 유일한 수정 대상

## 구현 단계

### 1. Room에 spectators 배열 추가
- `getOrCreateRoom`에서 `spectators: []` 추가
- `broadcast` 함수가 spectator에게도 전송

### 2. WebSocket `spectate` 메시지 처리
- `{"type":"spectate","room":"1"}` 수신 → `room.spectators`에 추가
- spectator는 `state`, `hit`, `gameover`, `start` 메시지 수신
- 접속 해제 시 spectators에서 제거

### 3. HTTP GET `/` → 인라인 HTML 대시보드
- 현재 JSON 응답을 HTML 페이지로 교체
- 페이지 구성:
  - 상단: 방 상태 (WAITING/PLAYING)
  - 플레이어 수
  - 스코어보드 (5점 dot 표시)
  - 2D 탑뷰 캔버스 (200x200 맵 → canvas)
  - 이벤트 로그
- WebSocket으로 서버에 `spectate` 접속 → 실시간 업데이트
