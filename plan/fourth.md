# 코디 거울 구현 계획

## 파일
- `outfit/index.html` — 단일 HTML (CSS·JS 포함, 빌드 없음)
- `scripts/test_outfit.js` — 가짜 카메라·음성·Claude로 전체 흐름을 검증하는 Playwright 스크립트

## 구현 단계
### 1. 상태
`off → listening → countdown → thinking → speaking → listening`. 음성 인식은 `listening`에서만 켠다.

### 2. 카메라
- `getUserMedia({video})`, 전면 기본·전환 가능. 미리보기는 좌우 반전, 촬영본은 반전하지 않음
- canvas로 긴 변 1280px JPEG 생성

### 3. 음성 명령
- `webkitSpeechRecognition` (ko-KR, interim). 명령이 잡히면 1초 동안 말이 더 없을 때 실행해 "이거 어때, 결혼식 가는데"의 뒷부분도 전달
- iOS에서 인식이 끊기면 자동 재시작, 연속 실패 시 중단하고 다시 켜기 안내

### 4. Claude
- `sample.json` + 이미지, 응답 형식 `{headline, say, good[], change[]}`
- 비교는 최근 사진 여러 장을 번호와 함께 전달

### 5. 음성 답변
- `tts` 사용, 불가하면 `speechSynthesis`

### 6. 게시
- 권한: `camera`, `speech`, `sample{images}`, `tts`. 비공개 아티팩트

## 검증 기준
- 음성 → 촬영 → 평가 → 낭독 → 재대기 흐름, 비교, 추가 질문, 취소, 무관한 말 무시, 권한 거부 시 대체 경로, 360px에서 가로 넘침 없음, 콘솔 오류 없음
