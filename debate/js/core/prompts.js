// 단계별 프롬프트를 만든다. 화면·네트워크와 무관한 순수 함수만 둔다.
(function (D) {
  function who(p) { return p.name + ' (' + D.ROLES[p.role].label + ')'; }

  function answersBlock(stage, participants) {
    return participants.map((p) => {
      const e = stage.entries[p.id];
      const body = e.status === D.STATUS.DONE ? e.text : '(미제출: ' + (e.reason || '답 없음') + ')';
      return '### ' + who(p) + '\n' + body;
    }).join('\n\n');
  }

  D.prompts = {
    system(p) {
      return '당신은 여러 AI가 함께하는 토론에 참가한 "' + p.name + '"입니다. ' + D.ROLES[p.role].instruction +
        ' 한국어로, ' + D.RULES.answerLength + '로 답하고, 핵심을 항목으로 정리하세요.';
    },
    round1(topic, p) {
      return '[1라운드]\n토론 주제: ' + topic + '\n\n다른 참가자의 답은 아직 볼 수 없습니다. ' +
        '당신의 역할(' + D.ROLES[p.role].label + ')에 맞게 첫 의견을 내세요.';
    },
    round2(topic, p, r1, participants) {
      return '[2라운드]\n토론 주제: ' + topic + '\n\n아래는 1라운드의 모든 답입니다(당신의 답 포함).\n\n' +
        answersBlock(r1, participants) + '\n\n---\n' +
        '모든 답을 읽고 당신의 역할(' + D.ROLES[p.role].label + ')에 맞게 다른 참가자의 답을 반박하거나 보완하고, ' +
        '필요하면 당신의 1라운드 의견을 수정하세요. "반박", "수정한 내 의견" 두 부분으로 나눠 쓰세요.';
    },
    final(topic, p, r1, r2, participants) {
      return '[최종 정리]\n토론 주제: ' + topic + '\n\n## 1라운드\n' + answersBlock(r1, participants) +
        '\n\n## 2라운드\n' + answersBlock(r2, participants) + '\n\n---\n' +
        '토론 전체를 근거 기준으로 검토해 최종 정리하세요. 다음 순서로 쓰세요:\n' +
        '1. 결론\n2. 합의된 점\n3. 남은 쟁점\n4. 근거가 확인된 주장 / 확인이 필요한 주장\n5. 다음에 할 일';
    },
  };
})(window.Debate);
