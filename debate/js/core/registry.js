// AI 공급자(Provider)와 결과 내보내기(Exporter)를 등록하는 곳.
// 새 AI를 추가하려면 js/providers/ 에 파일 하나를 만들고 Debate.registerProvider(...)를 부르면 된다.
// 공급자 규약:
//   { id, label, defaultModel, keyHint,
//     generate({ system, prompt, apiKey, model, signal }) -> Promise<string> }
// 내보내기 규약:
//   { id, label, run(result) -> Promise|void }
window.Debate = window.Debate || {};
(function (D) {
  const providers = new Map();
  const exporters = new Map();

  D.registerProvider = function (p) {
    if (!p || !p.id || typeof p.generate !== 'function') throw new Error('잘못된 공급자 정의');
    providers.set(p.id, p);
  };
  D.getProvider = (id) => providers.get(id);
  D.listProviders = () => [...providers.values()];

  D.registerExporter = function (e) {
    if (!e || !e.id || typeof e.run !== 'function') throw new Error('잘못된 내보내기 정의');
    exporters.set(e.id, e);
  };
  D.listExporters = () => [...exporters.values()];

  // 공급자들이 같이 쓰는 HTTP 도우미: 응답 오류를 읽기 쉬운 메시지로 바꾼다.
  D.postJSON = async function (url, headers, body, signal) {
    const res = await fetch(url, {
      method: 'POST',
      headers: Object.assign({ 'content-type': 'application/json' }, headers),
      body: JSON.stringify(body),
      signal,
    });
    let data = null;
    try { data = await res.json(); } catch (_) { /* 본문 없음 */ }
    if (!res.ok) {
      const msg = (data && data.error && (data.error.message || data.error.type)) || res.statusText;
      throw new Error('API 오류 ' + res.status + ': ' + msg);
    }
    return data;
  };
})(window.Debate);
