// 토론 참가자, 역할, 진행 규칙 설정.
// 다른 AI를 추가하려면: 공급자 파일을 만든 뒤 PARTICIPANTS 에 한 줄을 추가한다.
(function (D) {
  D.ROLES = {
    idea: {
      label: '아이디어',
      instruction: '당신은 아이디어 담당입니다. 주제에 대해 새롭고 구체적인 아이디어와 해법을 폭넓게 제시하세요. ' +
        '실현 방법도 짧게 붙이세요.',
    },
    critic: {
      label: '허점 반박',
      instruction: '당신은 허점 반박 담당입니다. 주장과 아이디어의 약점, 빠진 조건, 위험, 반례를 찾아 날카롭게 반박하세요. ' +
        '반박마다 왜 문제인지 이유를 대세요.',
    },
    verifier: {
      label: '근거 확인 · 최종 정리',
      instruction: '당신은 근거 확인 담당입니다. 주장마다 근거가 있는지, 사실과 추측이 섞이지 않았는지 확인하세요. ' +
        '확인된 것과 확인이 필요한 것을 구분해 적으세요.',
      finalizer: true, // 마지막에 최종 정리를 맡는다
    },
  };

  // order: 화면 표시 순서. provider: registry 에 등록된 공급자 id.
  D.PARTICIPANTS = [
    { id: 'gemini', name: '제미나이', provider: 'gemini', role: 'idea', color: '#4b7bec' },
    { id: 'openai', name: 'GPT', provider: 'openai', role: 'critic', color: '#10a37f' },
    { id: 'claude', name: '클로드', provider: 'claude', role: 'verifier', color: '#d97757' },
  ];

  D.RULES = {
    timeoutMs: 3 * 60 * 1000, // 한 AI가 이 시간 안에 답하지 않으면 미제출
    answerLength: '700자 안팎',
  };

  D.STATUS = { WAIT: '대기', WRITING: '작성 중', DONE: '완료', MISSED: '미제출' };
})(window.Debate);
