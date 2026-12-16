// 화면 담당. 설정 저장, 토론 시작/중단, 상태 보드 그리기만 한다.
(function (D) {
  const $ = (id) => document.getElementById(id);
  const STORE = 'aiDebate.settings.v1';
  const params = new URLSearchParams(location.search);

  function loadSettings() {
    let s = {};
    try { s = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (_) { /* 무시 */ }
    s.keys = s.keys || {}; s.models = s.models || {}; s.exporters = s.exporters || {};
    if (params.get('demo') === '1') s.demo = true;
    return s;
  }
  let settings = loadSettings();
  const saveSettings = () => localStorage.setItem(STORE, JSON.stringify(settings));

  // 실제로 쓰일 공급자 목록(참가자 기준, 중복 제거)
  const usedProviders = () => [...new Set(D.PARTICIPANTS.map((p) => p.provider))].map(D.getProvider).filter(Boolean);

  function buildParticipants() {
    return D.PARTICIPANTS.map((p) => {
      const prov = D.getProvider(p.provider);
      if (settings.demo) return Object.assign({}, p, { provider: 'demo', model: 'demo', apiKey: '' });
      return Object.assign({}, p, {
        model: settings.models[p.provider] || (prov && prov.defaultModel) || '',
        apiKey: settings.keys[p.provider] || '',
      });
    });
  }

  function missingKeys() {
    if (settings.demo) return [];
    return usedProviders().filter((p) => !settings.keys[p.id]).map((p) => p.label);
  }

  function refreshModeNote() {
    const miss = missingKeys();
    $('modeNote').textContent = settings.demo ? '연습 모드: 실제 AI를 부르지 않아요.'
      : miss.length ? '키가 없는 AI는 미제출로 표시돼요: ' + miss.join(', ') : '';
  }

  // ---------- 설정 창 ----------
  function openSettings() {
    $('demo').checked = !!settings.demo;
    $('providerFields').innerHTML = '';
    usedProviders().forEach((p) => {
      const box = document.createElement('div');
      box.className = 'field';
      box.innerHTML = '<strong></strong><label>API 키<input type="password" autocomplete="off" data-k="key"></label>' +
        '<label>모델<input type="text" data-k="model"></label>';
      box.querySelector('strong').textContent = p.label;
      const key = box.querySelector('[data-k=key]');
      const model = box.querySelector('[data-k=model]');
      key.placeholder = p.keyHint; key.value = settings.keys[p.id] || ''; key.dataset.p = p.id;
      model.placeholder = p.defaultModel; model.value = settings.models[p.id] || ''; model.dataset.p = p.id;
      $('providerFields').appendChild(box);
    });
    renderExporterSettings();
    $('settings').showModal();
  }
  $('openSettings').onclick = openSettings;
  $('settings').addEventListener('close', () => {
    if ($('settings').returnValue !== 'save') return;
    settings.demo = $('demo').checked;
    $('providerFields').querySelectorAll('input').forEach((i) => {
      const bag = i.dataset.k === 'key' ? settings.keys : settings.models;
      const v = i.value.trim();
      if (v) bag[i.dataset.p] = v; else delete bag[i.dataset.p];
    });
    $('exporterFields').querySelectorAll('input').forEach((i) => {
      const bag = settings.exporters[i.dataset.x] = settings.exporters[i.dataset.x] || {};
      bag[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim();
    });
    saveSettings();
    refreshModeNote();
  });

  // 설정 칸이 있는 내보내기(예: 구글 시트)의 설정 영역을 그린다
  const exporterOpts = (x) => settings.exporters[x.id] || {};
  function renderExporterSettings() {
    const wrap = $('exporterFields');
    wrap.innerHTML = '';
    D.listExporters().filter((x) => x.settingsFields).forEach((x) => {
      const box = document.createElement('fieldset');
      box.className = 'xfield';
      const legend = document.createElement('legend');
      legend.textContent = x.settingsTitle || x.label;
      box.appendChild(legend);
      if (x.help) {
        const det = document.createElement('details');
        const sum = document.createElement('summary');
        sum.textContent = '처음 연결하는 법';
        const ol = document.createElement('ol');
        x.help.forEach((t) => { const li = document.createElement('li'); li.textContent = t; ol.appendChild(li); });
        det.append(sum, ol);
        box.appendChild(det);
      }
      const o = exporterOpts(x);
      x.settingsFields.forEach((f) => {
        const label = document.createElement('label');
        const input = document.createElement('input');
        input.type = f.type || 'text';
        input.dataset.x = x.id; input.dataset.k = f.key;
        if (f.type === 'checkbox') { input.checked = !!o[f.key]; label.className = 'check'; label.append(input, f.label); }
        else {
          input.placeholder = f.placeholder || ''; input.value = o[f.key] || ''; input.autocomplete = 'off';
          label.append(f.label, input);
        }
        box.appendChild(label);
      });
      if (x.test) {
        const row = document.createElement('div');
        row.className = 'row';
        const msg = document.createElement('span');
        msg.className = 'note';
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'ghost'; btn.textContent = '연결 시험';
        btn.onclick = async () => {
          const cur = {};
          box.querySelectorAll('input').forEach((i) => { cur[i.dataset.k] = i.type === 'checkbox' ? i.checked : i.value.trim(); });
          btn.disabled = true; showMsg(msg, { message: '확인하는 중…' });
          try { showMsg(msg, await x.test(cur)); } catch (err) { showMsg(msg, { message: '실패: ' + err.message, bad: true }); }
          btn.disabled = false;
        };
        row.append(msg, btn);
        box.appendChild(row);
      }
      wrap.appendChild(box);
    });
  }

  // 내보내기 결과 표시: 문자열 또는 { message, link, bad }
  function showMsg(el, r) {
    el.textContent = '';
    if (!r) return;
    if (typeof r === 'string') r = { message: r };
    el.classList.toggle('bad', !!r.bad);
    el.append(r.message || '');
    if (r.link) {
      const a = document.createElement('a');
      a.href = r.link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = '시트 열기';
      el.append(' ', a);
    }
  }
  async function runExporter(x, label) {
    const out = $('exportMsg');
    showMsg(out, { message: label + ' 중…' });
    try { showMsg(out, await x.run(current, exporterOpts(x))); }
    catch (err) { showMsg(out, { message: label + ' 실패: ' + err.message, bad: true }); }
  }

  // ---------- 상태 보드 ----------
  let current = null;
  const fmtSec = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

  function render(result) {
    current = result;
    const board = $('board');
    board.innerHTML = '';
    result.stages.forEach((stage) => {
      const sec = document.createElement('div');
      sec.className = 'stage ' + stage.key;
      const h = document.createElement('h2');
      h.textContent = stage.label;
      const done = Object.values(stage.entries).filter((e) => e.status === D.STATUS.DONE || e.status === D.STATUS.MISSED).length;
      const small = document.createElement('small');
      small.textContent = done + ' / ' + Object.keys(stage.entries).length + ' 마침';
      h.appendChild(small);
      sec.appendChild(h);
      const cards = document.createElement('div');
      cards.className = 'cards';
      Object.entries(stage.entries).forEach(([pid, e]) => cards.appendChild(card(result, pid, e)));
      sec.appendChild(cards);
      board.appendChild(sec);
    });
  }

  function card(result, pid, e) {
    const p = result.participants.find((x) => x.id === pid);
    const conf = D.PARTICIPANTS.find((x) => x.id === pid) || {};
    const el = document.createElement('article');
    el.className = 'card';
    el.style.setProperty('--c', conf.color || '#ccc');
    el.innerHTML = '<header><span class="name"></span><span class="role"></span><span class="badge"></span></header>' +
      '<div class="meta"></div><div class="text"></div>';
    el.querySelector('.name').textContent = p.name;
    el.querySelector('.role').textContent = p.roleLabel;
    const badge = el.querySelector('.badge');
    badge.textContent = e.status; badge.dataset.s = e.status;
    const meta = el.querySelector('.meta');
    if (e.status === D.STATUS.WRITING) { meta.dataset.start = e.startedAt; tickMeta(meta); }
    else if (e.startedAt && e.endedAt) meta.textContent = fmtSec(e.endedAt - e.startedAt) + ' 걸림 · ' + p.model;
    const text = el.querySelector('.text');
    if (e.status === D.STATUS.DONE) text.textContent = e.text;
    else if (e.status === D.STATUS.MISSED) { text.textContent = e.reason; text.className += ' reason'; }
    return el;
  }

  let timeoutMs = D.RULES.timeoutMs;
  function tickMeta(meta) {
    const used = Date.now() - Number(meta.dataset.start);
    meta.textContent = fmtSec(used) + ' 경과 · 남은 시간 ' + fmtSec(timeoutMs - used);
  }
  setInterval(() => document.querySelectorAll('.meta[data-start]').forEach(tickMeta), 500);

  // ---------- 진행 ----------
  let engine = null;
  async function start() {
    const topic = $('topic').value.trim();
    if (!topic) { $('topic').focus(); return; }
    const ts = Number(params.get('timeoutSec'));
    timeoutMs = ts > 0 ? ts * 1000 : D.RULES.timeoutMs;
    engine = new D.DebateEngine({ participants: buildParticipants(), timeoutMs, onChange: render });
    $('start').disabled = true; $('topic').disabled = true; $('stop').hidden = false;
    $('exports').hidden = true; $('exportMsg').textContent = '';
    try {
      await engine.run(topic);
      $('exports').hidden = false;
      // 자동 전송이 켜진 내보내기 실행 (연습 모드 결과는 보내지 않음)
      if (!settings.demo) {
        for (const x of D.listExporters()) if (exporterOpts(x).auto) await runExporter(x, x.label);
      }
    } finally {
      $('start').disabled = false; $('topic').disabled = false; $('stop').hidden = true;
      $('start').textContent = '새 토론 시작';
    }
  }
  $('start').onclick = start;
  $('stop').onclick = () => engine && engine.cancel();

  D.listExporters().forEach((x) => {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = x.label;
    b.onclick = () => runExporter(x, x.label);
    $('exportBtns').appendChild(b);
  });

  refreshModeNote();
  if (!settings.demo && missingKeys().length === usedProviders().length) openSettings();
})(window.Debate);
