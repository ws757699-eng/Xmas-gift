# AI 토론방 (PC)

제미나이(아이디어) · GPT(허점 반박) · 클로드(근거 확인과 최종 정리)가 한 주제로 토론합니다.

## 쓰는 법
1. `debate/index.html` 을 PC 브라우저(크롬, 엣지)에서 더블클릭해 엽니다.
2. **설정**에서 각 AI의 API 키를 넣고 저장합니다. 모델 이름은 비워 두면 기본값을 씁니다.
   키 없이 화면만 보려면 **연습 모드**를 켭니다.
3. 주제를 쓰고 **토론 시작**을 누릅니다.

## 진행 규칙
- **1라운드**: 세 AI가 동시에 각자 답합니다.
- **2라운드**: 1라운드의 모든 답을 읽고 반박하고 자기 의견을 수정합니다.
- **최종 정리**: 클로드가 전체를 근거 기준으로 정리합니다.
- AI마다 `대기 / 작성 중 / 완료 / 미제출` 상태와 남은 시간을 보여 줍니다.
- 3분 안에 답하지 않거나 오류가 나면 **미제출**로 표시하고 나머지로 진행합니다.
  1라운드 미제출 AI는 2라운드에서 빠집니다.
- 끝나면 CSV(구글 시트에서 바로 열림), 글 복사, JSON으로 결과를 저장할 수 있습니다.

## 구조
```
js/core/registry.js    공급자·내보내기 등록소, 공통 HTTP
js/core/config.js      참가자, 역할, 3분 제한 같은 규칙
js/core/prompts.js     단계별 프롬프트
js/core/result.js      결과 데이터, 표(행) 변환 toRows()
js/core/engine.js      토론 진행 (화면과 분리)
js/providers/*.js      AI별 API 연결 (gemini, openai, claude, demo)
js/exporters/file.js   CSV / 글 복사 / JSON
js/ui/app.js           화면
```

### 다른 AI 추가
1. `js/providers/새AI.js` 에 `Debate.registerProvider({ id, label, defaultModel, keyHint, generate })` 작성
2. `js/core/config.js` 의 `PARTICIPANTS` 에 한 줄 추가 (역할은 `ROLES` 에서 고르거나 새로 정의)
3. `index.html` 에 `<script src="js/providers/새AI.js">` 한 줄 추가

### 구글 시트 공유 (다음 단계)
`js/exporters/sheets.js` 를 만들어 `Debate.registerExporter(...)` 로 등록하면 결과 버튼이 자동으로 생깁니다.
보낼 데이터는 `[Debate.ROW_HEADER, ...Debate.toRows(result)]` 로 이미 표 형태입니다.

## 시험용 주소 옵션
`index.html?demo=1&hang=openai&timeoutSec=5` → 연습 모드, GPT 무응답, 제한 5초.
