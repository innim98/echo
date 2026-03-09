# 관전 대시보드 — 브라우저 실시간 관전

## 목표
브라우저로 `http://localhost:15001` 접속 시 방 상태를 보여주고, 대전 중이면 실시간 관전 가능.

## 요구사항
1. 서버 HTTP GET `/` → 인라인 HTML 대시보드 응답
2. WebSocket `spectate` 메시지로 관전자 접속
3. 관전자는 `state`, `hit`, `gameover`, `start` 메시지 수신
4. 대시보드 UI:
   - 방 상태 (WAITING/PLAYING)
   - 플레이어 수 (0/2, 1/2, 2/2)
   - 스코어보드 (P1 vs P2 점수, 5점 dot)
   - 2D 탑뷰 캔버스 (200x200 맵, 탱크 위치+방향+총알 실시간)
   - 이벤트 로그 (hit, gameover)

## 프로토콜
- Client→Server: `{"type":"spectate","room":"1"}`
- Server→Client: `state`, `hit`, `gameover`, `start` (기존 프로토콜 재사용)
