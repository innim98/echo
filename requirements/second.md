# Tank Battle 3D — 클라이언트-서버 전환

## 목표
로컬 AI vs AI 탱크 게임을 WebSocket 기반 클라이언트-서버 구조로 전환.
서버가 게임 시뮬레이션을 담당하고, 클라이언트(봇)은 API로 명령만 전송.

## 요구사항
1. 서버가 물리/총알/점수/상태를 모두 관리 (headless, Three.js 없음)
2. WebSocket JSON 프로토콜로 클라이언트-서버 통신
3. 봇 클라이언트가 AI 모듈을 로드하여 자동 대전
4. 기존 index.html 로컬 게임은 그대로 유지
5. 포트 15001, Room 기반 매칭

## 프로토콜
- Client→Server: `join`, `action`
- Server→Client: `joined`, `map`, `start`, `state`, `hit`, `gameover`
