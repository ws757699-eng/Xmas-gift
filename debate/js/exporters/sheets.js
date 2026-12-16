// 구글 시트 공유: 사용자의 시트에 붙인 Apps Script 웹 앱(google-apps-script/Code.gs)으로 결과를 보낸다.
// content-type 을 따로 주지 않아(text/plain) 브라우저 사전 요청 없이 file:// 에서도 보낼 수 있다.
(function (D) {
  function check(o) {
    const url = (o.url || '').trim();
    if (!/^https:\/\/script\.google(usercontent)?\.com\//.test(url)) throw new Error('설정에서 웹 앱 주소(https://script.google.com/…/exec)를 넣어 주세요');
    if (!o.secret) throw new Error('설정에서 비밀 문구를 넣어 주세요');
    return url;
  }

  async function readReply(res) {
    let data = null;
    try { data = await res.json(); } catch (_) { /* 아래에서 처리 */ }
    if (!data) throw new Error('응답을 읽지 못했어요. 웹 앱 액세스가 "모든 사용자"인지 확인해 주세요');
    if (!data.ok) throw new Error(data.error || '시트가 거절했어요');
    return data;
  }

  const netHelp = (err) => new Error(err.name === 'TypeError'
    ? '연결하지 못했어요. 웹 앱 주소와 배포 설정(액세스: 모든 사용자)을 확인해 주세요'
    : err.message);

  D.registerExporter({
    id: 'sheets',
    label: '구글 시트로 보내기',
    settingsTitle: '구글 시트 공유',
    settingsFields: [
      { key: 'url', label: '웹 앱 주소', placeholder: 'https://script.google.com/macros/s/…/exec' },
      { key: 'secret', label: '비밀 문구', type: 'password' },
      { key: 'auto', label: '토론이 끝나면 자동으로 보내기', type: 'checkbox' },
    ],
    help: [
      '공유할 구글 시트를 열고 [확장 프로그램] > [Apps Script]를 누릅니다.',
      '토론방 폴더의 google-apps-script/Code.gs 내용을 통째로 붙여 넣습니다.',
      '맨 위 SECRET 을 나만 아는 문구로 바꾸고 저장합니다.',
      '[배포] > [새 배포] > 유형 "웹 앱", 실행 사용자 "나", 액세스 "모든 사용자"로 배포하고 권한을 승인합니다.',
      '나온 웹 앱 주소와 비밀 문구를 아래에 넣고 [연결 시험]을 누릅니다.',
    ],

    async test(o) {
      const url = check(o);
      let res;
      try { res = await fetch(url + (url.includes('?') ? '&' : '?') + 'secret=' + encodeURIComponent(o.secret)); }
      catch (err) { throw netHelp(err); }
      const data = await readReply(res);
      return { message: '연결됐어요: ' + data.name, link: data.url };
    },

    async run(result, o) {
      const url = check(o || {});
      const body = {
        secret: o.secret,
        id: result.id,
        header: D.ROW_HEADER,
        rows: D.toRows(result),
        summaryHeader: D.SUMMARY_HEADER,
        summary: D.toSummaryRow(result),
      };
      let res;
      try { res = await fetch(url, { method: 'POST', body: JSON.stringify(body) }); }
      catch (err) { throw netHelp(err); }
      const data = await readReply(res);
      return {
        message: data.duplicate ? '이미 시트에 있는 토론이에요' : '시트에 ' + data.added + '줄 저장했어요',
        link: data.url,
      };
    },
  });
})(window.Debate);
