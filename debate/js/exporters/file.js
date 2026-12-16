// 결과 내보내기: 파일 저장과 복사.
// 구글 시트 공유는 나중에 js/exporters/sheets.js 를 만들어 같은 방식으로 등록하면 된다.
//   Debate.registerExporter({ id: 'sheets', label: '구글 시트로 보내기',
//     async run(result) { const rows = [Debate.ROW_HEADER, ...Debate.toRows(result)]; /* Sheets API append */ } });
(function (D) {
  function download(name, text, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const stamp = (r) => r.startedAt.slice(0, 16).replace(/[:T]/g, '-');
  const csvCell = (v) => '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"';

  D.registerExporter({
    id: 'csv', label: 'CSV 저장 (시트에서 열기)',
    run(r) {
      const lines = [D.ROW_HEADER, ...D.toRows(r)].map((row) => row.map(csvCell).join(','));
      download('토론-' + stamp(r) + '.csv', '﻿' + lines.join('\r\n'), 'text/csv;charset=utf-8');
    },
  });
  D.registerExporter({
    id: 'md', label: '글로 복사',
    async run(r) { await navigator.clipboard.writeText(D.toMarkdown(r)); return '복사했어요'; },
  });
  D.registerExporter({
    id: 'json', label: 'JSON 저장',
    run(r) { download('토론-' + stamp(r) + '.json', JSON.stringify(r, null, 2), 'application/json'); },
  });
})(window.Debate);
