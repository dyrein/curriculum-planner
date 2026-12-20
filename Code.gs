// 교육과정 구성: 구글 앱스 스크립트 웹 앱. 시트의 진도표 탭에서 날짜·교시·평가·고정·핵심성취기준·학습주제 열만 쓴다.
var APP_TAB = '앱설정', BASE_TAB = '기본시간표', HOURS_TAB = '연간시수', PLAN_TAB = '진도표', DAY_TAB = '계기교육';
// 2022 개정 성취기준 시트(과목 탭: 체크·학년·학기·단원·영역·성취기준 번호·내용). 읽기만 한다.
var STD_ID = '1Ex_GuEtodBpyFrbGx8tLRipjhqX9rRp0yqly_kyMqvA';

function doGet() {
  return HtmlService.createTemplateFromFile('index').evaluate().setTitle('교육과정 구성')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function include(name) { return HtmlService.createHtmlOutputFromFile(name).getContent(); }

function book_() {
  var id = PropertiesService.getUserProperties().getProperty('sheetId');
  return id ? SpreadsheetApp.openById(id) : null;
}
function connectSheet(url) {
  var ss = SpreadsheetApp.openByUrl(url);
  if (!ss.getSheetByName(PLAN_TAB)) throw new Error('이 시트에는 "' + PLAN_TAB + '" 탭이 없습니다.');
  PropertiesService.getUserProperties().setProperty('sheetId', ss.getId());
  return loadState();
}
function disconnectSheet() { PropertiesService.getUserProperties().deleteProperty('sheetId'); return { connected: false }; }

function norm_(v) { return String(v).replace(/\s/g, ''); }
function colLetter_(i) { var s = ''; for (i++; i > 0; i = Math.floor((i - 1) / 26)) s = String.fromCharCode(65 + (i - 1) % 26) + s; return s; }
// 머리글 행과 열 위치를 이름으로 찾는다(열을 지우거나 옮겨도 따라간다).
function head_(sh) {
  var top = sh.getRange(1, 1, Math.min(10, sh.getLastRow()), sh.getLastColumn()).getValues();
  var want = { 학기: /^학기$/, 주: /^주$/, 과목: /^과목$/, 날짜: /^날짜$/, 교시: /^교시$/, 담당: /^담당$/, 대단원: /^대단원/, 단원명: /^단원명/, 차시: /^차시$/, 평가: /^평가$/, 학습주제: /^학습주제$/, 쪽수: /^쪽수$/, 고정: /^고정$/, 성취기준: /성취기준$/ };
  for (var r = 0; r < top.length; r++) {
    var col = {};
    top[r].forEach(function (v, c) { var n = norm_(v); for (var k in want) if (col[k] === undefined && want[k].test(n)) col[k] = c; });
    if (col.과목 !== undefined && col.날짜 !== undefined && col.교시 !== undefined) return { row: r + 1, col: col, top: top };
  }
  throw new Error('진도표 탭에서 과목·날짜·교시 머리글을 찾지 못했습니다.');
}

function loadState() {
  var ss = book_();
  if (!ss) return { connected: false };
  var tz = ss.getSpreadsheetTimeZone(), sh = ss.getSheetByName(PLAN_TAB), h = head_(sh), c = h.col;
  var fmt = function (v) { return v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : ''; };
  var get = function (row, k) { return c[k] === undefined ? '' : row[c[k]]; };
  var n = sh.getLastRow() - h.row, lessons = [];
  var rows = n > 0 ? sh.getRange(h.row + 1, 1, n, sh.getLastColumn()).getValues() : [];
  rows.forEach(function (row, i) {
    if (!row[c.과목]) return;
    var d = fmt(row[c.날짜]);
    lessons.push([h.row + 1 + i, Number(get(row, '학기')) || 1, String(row[c.과목]), d, d ? Number(row[c.교시]) || 0 : 0, String(get(row, '담당')),
      String(get(row, '대단원')), String(get(row, '단원명')), String(get(row, '차시')), String(get(row, '학습주제')), String(get(row, '쪽수')), String(get(row, '평가')), String(get(row, '고정')).toUpperCase() === 'TRUE', String(get(row, '성취기준'))]);
  });
  // 머리글 위쪽의 기준 시수 표(과목 글자 행 + "기준" 행)
  var baseHours = null;
  h.top.slice(0, h.row - 1).forEach(function (row, r) {
    var at = row.map(norm_).indexOf('기준');
    if (at < 0 || r === 0) return;
    var m = {}; h.top[r - 1].forEach(function (v, i) { if (i > at && norm_(v).length === 1) m[norm_(v)] = Number(row[i]) || 0; });
    baseHours = { sem: Number(h.top[r - 1][0]) || 0, map: m };
  });
  var days = [], ds = ss.getSheetByName(DAY_TAB);
  if (ds && ds.getLastRow() > 1) {
    var dv = ds.getRange(1, 1, ds.getLastRow(), ds.getLastColumn()).getValues(), dh = dv[0].map(norm_);
    var cd = dh.indexOf('날짜'), cn = dh.indexOf('기념일'), ch = dh.indexOf('휴업일');
    if (cd >= 0) dv.slice(1).forEach(function (row) {
      var d = row[cd] instanceof Date ? fmt(row[cd]) : String(row[cd]).slice(0, 10), nm = cn >= 0 ? String(row[cn]) : '', hol = ch >= 0 && String(row[ch]).toUpperCase() === 'TRUE';
      if (/^\d{4}-\d\d-\d\d$/.test(d) && (nm || hol)) days.push([d, nm, hol]);
    });
  }
  var cfg = {}, as = ss.getSheetByName(APP_TAB);
  if (as && as.getLastRow() > 0) as.getRange(1, 1, as.getLastRow(), 2).getValues().forEach(function (r) { if (r[0]) try { cfg[r[0]] = JSON.parse(r[1]); } catch (e) {} });
  var base = {}, bs = ss.getSheetByName(BASE_TAB);
  if (bs && bs.getLastRow() > 1) bs.getRange(2, 2, bs.getLastRow() - 1, 5).getValues().forEach(function (r, p) { r.forEach(function (v, d) { if (v) base[d + '-' + (p + 1)] = String(v).charAt(0) + (String(v).indexOf('전') > 0 ? '전' : ''); }); });
  // 연간시수 탭: 1행 과목 이름, 2행 1학기, 3행 2학기
  var hours = null, hs = ss.getSheetByName(HOURS_TAB);
  if (hs && hs.getLastRow() >= 3) {
    var hv = hs.getRange(1, 1, 3, hs.getLastColumn()).getValues(); hours = { 1: {}, 2: {} };
    hv[0].forEach(function (name, i) { var k = String(name).charAt(0); if (i > 0 && k && k !== '계') { hours[1][k] = Number(hv[1][i]) || 0; hours[2][k] = Number(hv[2][i]) || 0; } });
  }
  var cols = {}; for (var k in c) cols[k] = colLetter_(c[k]);
  return { connected: true, name: ss.getName(), url: ss.getUrl(), cols: cols, headRow: h.row,
    tabs: { 진도표: true, 계기교육: !!ds, 기본시간표: !!bs, 연간시수: !!hs, 앱설정: !!as }, lessons: lessons, baseHours: baseHours, hours: hours, days: days, cfg: cfg, base: base };
}

// 성취기준 시트에서 한 과목 탭을 그대로 읽어 준다(없는 과목은 빈 목록).
function loadStandards(name) {
  var sh = SpreadsheetApp.openById(STD_ID).getSheetByName(name);
  return sh ? sh.getDataRange().getDisplayValues() : [];
}

// 이어진 행끼리 묶어 한 번에 쓴다.
function writeRuns_(sh, col, items) {
  items.sort(function (a, b) { return a[0] - b[0]; });
  for (var i = 0; i < items.length;) {
    var j = i; while (j + 1 < items.length && items[j + 1][0] === items[j][0] + 1) j++;
    sh.getRange(items[i][0], col + 1, j - i + 1, 1).setValues(items.slice(i, j + 1).map(function (x) { return [x[1]]; }));
    i = j + 1;
  }
}
// p = { changes: [{r, sig, d?, p?, ev?, pin?, std?, title?}], cfg: {키: 값}?, base: {'요일-교시': 과목 글자}?, hours: {names, rows}? }
function saveAll(p) {
  var ss = book_(); if (!ss) throw new Error('연결된 시트가 없습니다.');
  var lock = LockService.getUserLock(); lock.waitLock(20000);
  try {
    var ch = p.changes || [];
    if (ch.length) {
      var sh = ss.getSheetByName(PLAN_TAB), h = head_(sh), c = h.col, n = sh.getLastRow() - h.row;
      var subj = sh.getRange(h.row + 1, c.과목 + 1, n, 1).getValues(), ttl = c.학습주제 === undefined ? null : sh.getRange(h.row + 1, c.학습주제 + 1, n, 1).getValues();
      ch.forEach(function (x) {
        var i = x.r - h.row - 1, now = i >= 0 && i < n ? String(subj[i][0]) + '|' + (ttl ? String(ttl[i][0]) : '') : null;
        if (now !== x.sig) throw new Error('시트의 ' + x.r + '행이 앱이 읽은 뒤에 바뀌었습니다. 설정의 시트 연결에서 "다시 읽기"를 누른 뒤 다시 해 주세요. 시트에는 아무것도 쓰지 않았습니다.');
      });
      var has = function (k) { return function (x) { return x[k] !== undefined; }; };
      var dates = ch.filter(has('d')).map(function (x) { var a = x.d.split('-'); return [x.r, x.d ? new Date(+a[0], +a[1] - 1, +a[2]) : '']; });
      var pers = ch.filter(has('p')).map(function (x) { return [x.r, x.p || '']; });
      var evs = ch.filter(has('ev')).map(function (x) { return [x.r, x.ev]; });
      var pins = ch.filter(has('pin')).map(function (x) { return [x.r, x.pin ? true : '']; });
      var stds = ch.filter(has('std')).map(function (x) { return [x.r, x.std]; });
      var ttls = ch.filter(has('title')).map(function (x) { return [x.r, x.title]; });
      if (evs.length && c.평가 === undefined) throw new Error('진도표 탭에 "평가" 열이 없습니다.');
      if (stds.length && c.성취기준 === undefined) throw new Error('진도표 탭에 "핵심성취기준" 열이 없습니다.');
      if (pins.length && c.고정 === undefined) {
        c.고정 = sh.getLastColumn();
        if (c.고정 + 1 > sh.getMaxColumns()) sh.insertColumnAfter(sh.getMaxColumns());
        sh.getRange(h.row, c.고정 + 1).setValue('고정');
      }
      writeRuns_(sh, c.날짜, dates); writeRuns_(sh, c.교시, pers);
      if (evs.length) writeRuns_(sh, c.평가, evs);
      if (pins.length) writeRuns_(sh, c.고정, pins);
      if (stds.length) writeRuns_(sh, c.성취기준, stds);
      if (ttls.length) writeRuns_(sh, c.학습주제, ttls);
    }
    if (p.cfg) {
      var as = ss.getSheetByName(APP_TAB) || ss.insertSheet(APP_TAB, ss.getNumSheets());
      var keys = as.getLastRow() ? as.getRange(1, 1, as.getLastRow(), 1).getValues().map(function (r) { return r[0]; }) : [];
      for (var k in p.cfg) { var at = keys.indexOf(k); if (at < 0) { keys.push(k); at = keys.length - 1; } as.getRange(at + 1, 1, 1, 2).setValues([[k, JSON.stringify(p.cfg[k])]]); }
    }
    if (p.base) {
      var bs = ss.getSheetByName(BASE_TAB) || ss.insertSheet(BASE_TAB, ss.getNumSheets());
      var grid = [['교시', '월', '화', '수', '목', '금']];
      for (var per = 1; per <= 8; per++) { var row = [per]; for (var d = 0; d < 5; d++) row.push(p.base[d + '-' + per] || ''); grid.push(row); }
      bs.getRange(1, 1, 9, 6).setValues(grid);
    }
    if (p.hours) { // { names: [과목 이름], rows: [[1학기], [2학기]] }
      var hs = ss.getSheetByName(HOURS_TAB), nn = p.hours.names.length;
      if (!hs) {
        hs = ss.insertSheet(HOURS_TAB, ss.getNumSheets());
        var end = colLetter_(nn), sum = function (r) { return '=SUM(B' + r + ':' + end + r + ')'; };
        hs.getRange(1, 1, 4, nn + 2).setValues([['학기'].concat(p.hours.names, ['계']), ['1학기'].concat(p.hours.rows[0], [sum(2)]), ['2학기'].concat(p.hours.rows[1], [sum(3)]),
          ['연간'].concat(p.hours.names.map(function (x, i) { var L = colLetter_(i + 1); return '=' + L + '2+' + L + '3'; }), [sum(4)])]);
      } else {
        hs.getRange(1, 1, 1, hs.getLastColumn()).getValues()[0].forEach(function (name, i) {
          var at = p.hours.names.map(function (x) { return x.charAt(0); }).indexOf(String(name).charAt(0));
          if (i > 0 && at >= 0) hs.getRange(2, i + 1, 2, 1).setValues([[p.hours.rows[0][at]], [p.hours.rows[1][at]]]);
        });
      }
    }
    SpreadsheetApp.flush();
    return Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm');
  } finally { lock.releaseLock(); }
}
