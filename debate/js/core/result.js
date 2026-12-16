// 토론 결과 데이터 모델과 변환 함수.
// toRows() 는 표(행 배열) 형태라 나중에 구글 시트로 그대로 보낼 수 있다.
(function (D) {
  D.newResult = function (topic, participants) {
    const mkStage = (key, label, members) => ({
      key, label,
      entries: Object.fromEntries(members.map((p) => [p.id, { status: D.STATUS.WAIT, text: '', reason: '', startedAt: null, endedAt: null }])),
    });
    const finalizer = participants.find((p) => D.ROLES[p.role].finalizer) || participants[participants.length - 1];
    return {
      id: 'D' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), // 중복 저장 방지용
      topic,
      startedAt: new Date().toISOString(),
      endedAt: null,
      participants: participants.map((p) => ({ id: p.id, name: p.name, role: p.role, roleLabel: D.ROLES[p.role].label, provider: p.provider, model: p.model })),
      stages: [
        mkStage('r1', '1라운드', participants),
        mkStage('r2', '2라운드 (반박·수정)', participants),
        mkStage('final', '최종 정리', [finalizer]),
      ],
      finalizerId: finalizer.id,
    };
  };

  D.ROW_HEADER = ['토론 ID', '토론 시작', '주제', '단계', 'AI', '역할', '모델', '상태', '소요(초)', '미제출 사유', '내용'];

  D.toRows = function (result) {
    const rows = [];
    result.stages.forEach((s) => {
      Object.entries(s.entries).forEach(([pid, e]) => {
        const p = result.participants.find((x) => x.id === pid);
        const sec = e.startedAt && e.endedAt ? Math.round((e.endedAt - e.startedAt) / 1000) : '';
        rows.push([result.id, result.startedAt, result.topic, s.label, p.name, p.roleLabel, p.model, e.status, sec, e.reason, e.text]);
      });
    });
    return rows;
  };

  // 토론 한 건을 한 줄로 요약 (시트의 '토론 요약' 탭용)
  D.SUMMARY_HEADER = ['토론 ID', '토론 시작', '토론 끝', '주제', '참가 AI', '1라운드 완료', '2라운드 완료', '최종 정리'];

  D.toSummaryRow = function (result) {
    const doneCount = (s) => {
      const all = Object.values(s.entries);
      return all.filter((e) => e.status === D.STATUS.DONE).length + ' / ' + all.length;
    };
    const fin = result.stages[2].entries[result.finalizerId];
    return [
      result.id, result.startedAt, result.endedAt || '', result.topic,
      result.participants.map((p) => p.name + '(' + p.model + ')').join(', '),
      doneCount(result.stages[0]), doneCount(result.stages[1]),
      fin.status === D.STATUS.DONE ? fin.text : '미제출: ' + (fin.reason || '-'),
    ];
  };

  D.toMarkdown = function (result) {
    let md = '# AI 토론: ' + result.topic + '\n\n' + result.startedAt + '\n';
    result.stages.forEach((s) => {
      md += '\n## ' + s.label + '\n';
      Object.entries(s.entries).forEach(([pid, e]) => {
        const p = result.participants.find((x) => x.id === pid);
        md += '\n### ' + p.name + ' (' + p.roleLabel + ') · ' + e.status + '\n';
        md += (e.status === D.STATUS.DONE ? e.text : '미제출: ' + (e.reason || '-')) + '\n';
      });
    });
    return md;
  };
})(window.Debate);
