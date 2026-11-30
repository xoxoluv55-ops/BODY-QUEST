/**
 * 첨단 아케이드 온라인 순위 — Google Apps Script
 * 사용법은 같은 폴더의 README.md를 보세요.
 * 시트 'ranking'에 사람마다 한 줄씩, 게임별 최고 점수를 저장합니다.
 */
var SHEET = 'ranking';
var HEAD = ['key', 'name', 'cls', 'bodyquest', 'nerve', 'escape', 'total', 'updated'];
var MAX = 10000000;

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); }
  return sh;
}
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function clean_(s, n) { return String(s || '').replace(/[<>&"'`\\=+@]/g, '').replace(/\s+/g, ' ').trim().slice(0, n); }
function score_(v) { v = Math.round(Number(v)); return isFinite(v) && v > 0 ? Math.min(v, MAX) : 0; }

function doGet(e) {
  var values = sheet_().getDataRange().getValues().slice(1);
  var rows = values.filter(function (r) { return r[0]; }).map(function (r) {
    return { key: String(r[0]), name: String(r[1]), cls: String(r[2]), bodyquest: score_(r[3]), nerve: score_(r[4]), escape: score_(r[5]), total: score_(r[6]) };
  });
  return out_({ ok: true, rows: rows });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var d = JSON.parse(e.postData.contents || '{}');
    if (d.action !== 'submit') return out_({ ok: false, error: 'unknown action' });
    var name = clean_(d.name, 12), cls = clean_(d.cls, 16);
    if (!name) return out_({ ok: false, error: 'name required' });
    var key = cls + '|' + name;
    var sh = sheet_(), values = sh.getDataRange().getValues(), row = -1;
    for (var i = 1; i < values.length; i++) if (String(values[i][0]) === key) { row = i + 1; break; }
    var old = row > 0 ? values[row - 1] : [key, name, cls, 0, 0, 0, 0, ''];
    var bq = Math.max(score_(old[3]), score_(d.bodyquest));
    var nr = Math.max(score_(old[4]), score_(d.nerve));
    var ae = Math.max(score_(old[5]), score_(d.escape));
    var rec = [key, name, cls, bq, nr, ae, bq + nr + ae, new Date()];
    if (row > 0) sh.getRange(row, 1, 1, rec.length).setValues([rec]); else sh.appendRow(rec);
    return out_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
