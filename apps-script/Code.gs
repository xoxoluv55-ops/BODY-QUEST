/**
 * 첨단 아케이드 온라인 순위 — Google Apps Script
 * 사용법은 같은 폴더의 README.md를 보세요.
 * 시트 'ranking'에 사람마다 한 줄씩, 게임별 최고 점수를 저장합니다.
 */
var SHEET = 'ranking';
var HEAD = ['key', 'name', 'cls', 'bodyquest', 'nerve', 'escape', 'total', 'updated', 'weak'];
/* 선배 노트(학생 제보). 상태 칸을 '승인'으로 바꾸고 '정리' 칸에 설명을 적으면 사이트 게시판에 공개됩니다. */
var NOTE_SHEET = 'notes';
var NOTE_HEAD = ['id', '받은 시각', '종류', '범위', '학년', '내용', '학생 설명', '상태', '정리', '검토자'];
var NOTE_TYPES = ['confuse', 'idea', 'error', 'review', 'wish'];
var NOTE_UNITS = ['', 'digestive', 'circulatory', 'respiratory', 'urinary', 'nerve', 'skeleton', 'muscle', 'etc'];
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

function noteSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(NOTE_SHEET);
  if (!sh) { sh = ss.insertSheet(NOTE_SHEET); sh.appendRow(NOTE_HEAD); sh.setFrozenRows(1); }
  return sh;
}
function text_(s, n) { return String(s || '').replace(/[<>]/g, '').replace(/^[=+\-@]+/, '').trim().slice(0, n); }
function weak_(w) {
  var o = {};
  if (w && typeof w === 'object') Object.keys(w).slice(0, 40).forEach(function (k) {
    var kk = String(k).replace(/[^a-z0-9_]/gi, '').slice(0, 24), v = Math.round(Number(w[k]));
    if (kk && isFinite(v) && v > 0) o[kk] = Math.min(v, 999);
  });
  return o;
}

function doGet(e) {
  var action = e && e.parameter && e.parameter.action;
  if (action === 'notes') {
    // 승인된 제보만, 최신순으로
    var nv = noteSheet_().getDataRange().getValues().slice(1);
    var notes = nv.filter(function (r) { return String(r[7]).trim() === '승인'; }).reverse().slice(0, 50).map(function (r) {
      return { type: String(r[2]), unit: String(r[3]), year: String(r[4]), text: String(r[5]), fix: String(r[8]), reviewer: String(r[9]) };
    });
    return out_({ ok: true, notes: notes });
  }
  if (action === 'stats') {
    // 교수자용: 이름 없이 숫자만
    var rv = sheet_().getDataRange().getValues().slice(1).filter(function (r) { return r[0]; });
    var topics = {}, weakPlayers = 0;
    rv.forEach(function (r) {
      var w = {}; try { w = JSON.parse(r[8] || '{}') || {}; } catch (er) {}
      var any = false;
      Object.keys(w).forEach(function (k) { var v = Number(w[k]) || 0; if (v > 0) { topics[k] = (topics[k] || 0) + v; any = true; } });
      if (any) weakPlayers++;
    });
    var ns = {}, nAll = noteSheet_().getDataRange().getValues().slice(1).filter(function (r) { return r[0]; });
    nAll.forEach(function (r) { var st = String(r[7] || '검토대기'); ns[st] = (ns[st] || 0) + 1; });
    return out_({ ok: true, players: rv.length, weakPlayers: weakPlayers, topics: topics, notesTotal: nAll.length, notesByStatus: ns });
  }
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
    if (d.action === 'note') {
      var t = text_(d.text, 500);
      if (t.length < 5) return out_({ ok: false, error: 'text required' });
      var id = String(d.id || '').replace(/[^a-z0-9]/gi, '').slice(0, 24);
      var nsh = noteSheet_();
      if (id && nsh.getRange(1, 1, nsh.getLastRow(), 1).getValues().some(function (r) { return String(r[0]) === id; })) return out_({ ok: true, dup: true });
      nsh.appendRow([id || Utilities.getUuid().slice(0, 8), new Date(),
        NOTE_TYPES.indexOf(d.type) >= 0 ? d.type : 'confuse', NOTE_UNITS.indexOf(d.unit) >= 0 ? d.unit : '',
        text_(d.year, 8), t, text_(d.how, 500), '검토대기', '', '']);
      return out_({ ok: true });
    }
    if (d.action !== 'submit') return out_({ ok: false, error: 'unknown action' });
    var name = clean_(d.name, 12), cls = clean_(d.cls, 16);
    if (!name) return out_({ ok: false, error: 'name required' });
    var key = cls + '|' + name;
    var sh = sheet_(), values = sh.getDataRange().getValues(), row = -1;
    for (var i = 1; i < values.length; i++) if (String(values[i][0]) === key) { row = i + 1; break; }
    var old = row > 0 ? values[row - 1] : [key, name, cls, 0, 0, 0, 0, '', ''];
    var bq = Math.max(score_(old[3]), score_(d.bodyquest));
    var nr = Math.max(score_(old[4]), score_(d.nerve));
    var ae = Math.max(score_(old[5]), score_(d.escape));
    var wk = d.weak ? JSON.stringify(weak_(d.weak)) : String(old[8] || '');
    var rec = [key, name, cls, bq, nr, ae, bq + nr + ae, new Date(), wk];
    if (row > 0) sh.getRange(row, 1, 1, rec.length).setValues([rec]); else sh.appendRow(rec);
    return out_({ ok: true });
  } finally {
    lock.releaseLock();
  }
}
