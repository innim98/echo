# Tank Battle 3D — 클라이언트-서버 전환 구현 계획

## 파일 구조
- `server/terrain.js` — 순수 수학 지형 (noise2D, getHeight, getNormal, getSlopeAngle)
- `server/engine.js` — 게임 엔진 (Tank, Game 클래스, 물리, 총알, 점수)
- `server/server.js` — WebSocket 서버 + Room 관리
- `server/package.json` — ws 의존성
- `client/bot.js` — 봇 클라이언트 (AI 로드 → WS 접속 → 대전)
- `client/package.json` — ws 의존성
- `alg1_bot.js` — alg1.js Node.js 모듈 버전
- `alg2_bot.js` — alg2.js Node.js 모듈 버전

## 구현 순서
1. server/terrain.js
2. server/engine.js
3. server/server.js
4. alg1_bot.js, alg2_bot.js
5. client/bot.js
