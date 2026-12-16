/**
 * AI 토론방 → 구글 시트 저장용 Apps Script
 *
 * 설치: 공유할 구글 시트에서 [확장 프로그램] > [Apps Script] 를 열고
 *       이 파일 내용을 통째로 붙여 넣은 뒤, 아래 SECRET 을 바꾸고
 *       [배포] > [새 배포] > 유형 "웹 앱", 실행 사용자 "나", 액세스 "모든 사용자" 로 배포하세요.
 *       나온 웹 앱 주소(…/exec)와 SECRET 을 토론방 설정에 넣으면 됩니다.
 */

// 아무 문구나 정해서 바꾸세요. 토론방 설정의 '비밀 문구'와 똑같아야 저장됩니다.
const SECRET = '여기를-나만-아는-문구로-바꾸세요';

const LOG_SHEET = '토론 기록';     // 단계별·AI별 답이 한 줄씩 쌓이는 탭
const SUMMARY_SHEET = '토론 요약'; // 토론 한 건이 한 줄로 쌓이는 탭
const MAX_CELL = 49000;           // 구글 시트 한 칸 최대 글자 수(50,000) 아래로 자름

// 연결 시험: 토론방 설정의 [연결 시험] 버튼이 부른다. 아무것도 쓰지 않는다.
function doGet(e) {
  const p = (e && e.parameter) || {};
  const bad = secretError_(p.secret);
  if (bad) return bad;
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return json_({ ok: true, name: ss.getName(), url: ss.getUrl() });
}

// 토론 결과 저장
function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return json_({ ok: false, error: '데이터를 읽지 못했어요' }); }
  const bad = secretError_(body.secret);
  if (bad) return bad;
  if (!body.id || !Array.isArray(body.rows) || !Array.isArray(body.header)) return json_({ ok: false, error: '데이터 형식이 맞지 않아요' });

  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const log = sheet_(ss, LOG_SHEET, body.header);
    const sum = sheet_(ss, SUMMARY_SHEET, body.summaryHeader);
    const link = ss.getUrl() + '#gid=' + sum.getSheetId();

    // 같은 토론을 두 번 보내면 다시 쓰지 않는다
    if (sum.getLastRow() > 1) {
      const found = sum.getRange(2, 1, sum.getLastRow() - 1, 1)
        .createTextFinder(String(body.id)).matchEntireCell(true).findNext();
      if (found) return json_({ ok: true, duplicate: true, url: link });
    }

    const rows = body.rows.map((r) => body.header.map((_, i) => safe_(r[i])));
    if (rows.length) log.getRange(log.getLastRow() + 1, 1, rows.length, body.header.length).setValues(rows);
    sum.appendRow(body.summaryHeader.map((_, i) => safe_(body.summary[i])));
    return json_({ ok: true, added: rows.length, url: link });
  } finally {
    lock.releaseLock();
  }
}

const PLACEHOLDER = '여기를-나만-아는-문구로-바꾸세요';

// 통과하면 null, 아니면 오류 응답
function secretError_(s) {
  if (!SECRET || SECRET === PLACEHOLDER) return json_({ ok: false, error: 'Apps Script 맨 위 SECRET 을 먼저 바꾸고 다시 배포해 주세요' });
  if (s !== SECRET) return json_({ ok: false, error: '비밀 문구가 맞지 않아요' });
  return null;
}

function sheet_(ss, name, header) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, header.length).setValues([header]).setFontWeight('bold');
    sh.setFrozenRows(1);
  }
  return sh;
}

// AI 답이 = + - @ 로 시작하면 수식으로 실행되지 않게 글자로 저장하고, 너무 긴 글은 자른다
function safe_(v) {
  if (v === null || v === undefined) return '';
  if (typeof v !== 'string') return v;
  if (v.length > MAX_CELL) v = v.slice(0, MAX_CELL) + ' …(잘림)';
  return /^[=+\-@]/.test(v) ? "'" + v : v;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
