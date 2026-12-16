// 연습 모드: API 키 없이 화면 흐름(상태 표시, 3분 제한 등)을 확인하는 가짜 공급자.
// 주소 뒤에 ?hang=openai 처럼 붙이면 그 AI는 끝까지 답하지 않아 미제출 처리를 시험할 수 있다.
Debate.registerProvider({
  id: 'demo',
  label: '연습 모드',
  defaultModel: 'demo',
  keyHint: '',
  generate({ prompt, signal, participant }) {
    const hang = new URLSearchParams(location.search).get('hang');
    return new Promise((resolve, reject) => {
      if (signal) signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
      if (hang && participant && hang.split(',').includes(participant.id)) return; // 영원히 대기
      const ms = 800 + Math.random() * 1700;
      setTimeout(() => {
        const stage = (prompt.match(/^\[([^\]]+)\]/) || [, '?'])[1];
        resolve('[연습 모드 · ' + (participant ? participant.name : '') + ' · ' + stage + ']\n' +
          '실제 AI 답변 대신 들어가는 예시 문장입니다.\n- 요점 1\n- 요점 2');
      }, ms);
    });
  },
});
