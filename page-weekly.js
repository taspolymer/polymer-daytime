var WK = { from: '', to: '', data: null };
var EN_M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
var EN_D = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

var WK_CSS = [
  '.wk-title{font-weight:700;font-size:16px;margin:6px 0}',
  '.wk-wrap{overflow-x:auto}',
  'table.wk{border-collapse:collapse;background:#fff;font-size:13px;width:100%}',
  '.wk th{border:1px solid #222;padding:4px 6px;text-align:center;font-weight:600}',
  '.wk td{border:0;border-left:1px solid #222;border-right:1px solid #222;border-bottom:1px solid #e3e3e3;padding:3px 6px;vertical-align:middle}',
  '.wk td.end{border-bottom:1px solid #222}',
  '.wk .c{text-align:center}',
  '.wk .h-job{background:#00b0f0}',
  '.wk .h-next{background:#46e8f2}',
  '.wk .h-rcy{background:#ffff00}',
  '.wk .h-mdi{background:#dbe5f1}',
  '.wk .h-raw{background:#b4c6e7}',
  '.wk .h-g{background:#d9d9d9}',
  '.wk .d-next{background:#46e8f2;text-align:center}',
  '.wk .g-rcy{background:#92d050;text-align:center}',
  '.wk .ok{color:#00b050;text-align:center;font-weight:700}',
  '.wk .no{color:#ff0000;text-align:center;font-weight:700}',
  '.wk .gray{color:#8a8a8a}',
  '@media print{',
  '@page{size:A4 landscape;margin:8mm}',
  'body{background:#fff}',
  'header,.noprint,#errbox,.toast{display:none!important}',
  'main{padding:0;max-width:none}',
  '.wk-wrap{overflow:visible}',
  'table.wk{font-size:9px}',
  '.wk,.wk *{-webkit-print-color-adjust:exact;print-color-adjust:exact}',
  '}'
].join('\n');

(function () {
  var s = document.createElement('style');
  s.textContent = WK_CSS;
  document.head.appendChild(s);
})();

PAGES.weekly = {
  title: 'Daytime Weekly report',
  render: function (main) {
    if (!WK.from) {
      var t = todayStr();
      var back = (pd(t).getUTCDay() + 6) % 7;
      WK.from = addD(t, -back);
      WK.to = addD(WK.from, 6);
    }
    resetHandlers(main);
    main.innerHTML = '<div class="noprint"><h3>Daytime Weekly report</h3>'
      + '<div class="filters">'
      + '<div><div class="muted">วันเริ่มต้น</div><input type="date" id="wk-from" value="' + esc(WK.from) + '"></div>'
      + '<div><div class="muted">วันสิ้นสุด</div><input type="date" id="wk-to" value="' + esc(WK.to) + '"></div></div>'
      + '<div class="bar">'
      + '<button type="button" class="btn sec" data-act="prev">◀ สัปดาห์ก่อน</button>'
      + '<button type="button" class="btn sec" data-act="next">สัปดาห์ถัดไป ▶</button>'
      + '<button type="button" class="btn" data-act="show">แสดงรายงาน</button><span class="sp"></span>'
      + '<button type="button" class="btn ok" data-act="pdf">Export PDF</button>'
      + '<button type="button" class="btn ok" data-act="xls">Export Excel</button></div></div>'
      + '<div id="wk-out"></div>';
    bindClick(main, {
      show: function (t) { wkRead(); return busy(t, wkLoad); },
      prev: function () { return wkShift(-7); },
      next: function () { return wkShift(7); },
      pdf: function (t) {
        return busy(t, function () {
          return wkEnsure().then(function (d) {
            var old = document.title;
            document.title = 'Daytime Weekly report ' + rangeText(d.from, d.to).replace(/\//g, '-');
            window.print();
            setTimeout(function () { document.title = old; }, 1000);
          });
        });
      },
      xls: function (t) {
        return busy(t, function () {
          return wkEnsure().then(function (d) {
            return wkExcel(d).catch(function (e) {
              console.error(e);
              wkXlsHtml(d);
              toast('สร้าง .xlsx ไม่ได้ (' + e.message + ') จึงสร้างไฟล์สำรอง .xls แทน', true);
            });
          });
        });
      }
    });
    return wkLoad();
  }
};

function wkRead() {
  var f = $('wk-from').value, t = $('wk-to').value;
  if (!f || !t) throw new Error('กรุณาเลือกวันเริ่มต้นและวันสิ้นสุด');
  if (t < f) throw new Error('วันสิ้นสุดต้องไม่ก่อนวันเริ่มต้น');
  if (dayDiff(t, f) > 31) throw new Error('เลือกช่วงวันที่ได้ไม่เกิน 32 วัน');
  WK.from = f;
  WK.to = t;
}
function wkShift(n) {
  wkRead();
  WK.from = addD(WK.from, n);
  WK.to = addD(WK.to, n);
  $('wk-from').value = WK.from;
  $('wk-to').value = WK.to;
  return wkLoad();
}
function wkEnsure() {
  wkRead();
  if (WK.data && WK.data.from === WK.from && WK.data.to === WK.to) return Promise.resolve(WK.data);
  return wkLoad();
}
function wkLoad() {
  var out = $('wk-out');
  if (out) out.innerHTML = '<p class="muted">กำลังโหลด...</p>';
  return api('weekly.get', { from: WK.from, to: WK.to }).then(function (d) {
    WK.data = d;
    var o = $('wk-out');
    if (o) o.innerHTML = wkHtml(d);
    return d;
  });
}

// ---------- ตัวช่วยวันที่ ----------
function enDate(s) { var x = pd(s); return pad(x.getUTCDate()) + '-' + EN_M[x.getUTCMonth()]; }
function enDow(s) { return EN_D[pd(s).getUTCDay()]; }
function rangeText(a, b) {
  var x = pd(a), y = pd(b), yy = String(y.getUTCFullYear()).slice(2);
  if (x.getUTCMonth() === y.getUTCMonth() && x.getUTCFullYear() === y.getUTCFullYear()) {
    return x.getUTCDate() + '-' + y.getUTCDate() + '/' + (y.getUTCMonth() + 1) + '/' + yy;
  }
  return x.getUTCDate() + '/' + (x.getUTCMonth() + 1) + '-' + y.getUTCDate() + '/' + (y.getUTCMonth() + 1) + '/' + yy;
}

// ---------- โครงข้อมูลที่ใช้ร่วมกันทั้งหน้าจอและ Excel ----------
function wkBlocks(d) {
  return d.days.map(function (day) {
    var n = Math.max(day.jobs.length, day.next.jobs.length, 1);
    var rows = [];
    for (var i = 0; i < n; i++) rows.push({ job: day.jobs[i] || null, next: day.next.jobs[i] || '' });
    return { day: day, n: n, rows: rows };
  });
}

// ---------- ตารางบนหน้าจอ / พิมพ์ PDF ----------
function wkHtml(d) {
  var rng = rangeText(d.from, d.to), nrng = rangeText(addD(d.from, 7), addD(d.to, 7));
  var h = '<div class="wk-title">Daytime work plan ' + esc(rng) + '</div><div class="wk-wrap"><table class="wk">';
  h += '<thead><tr>'
    + '<th rowspan="3" style="width:70px">Date</th>'
    + '<th rowspan="3" class="ok">✓</th><th rowspan="3" class="no">×</th>'
    + '<th rowspan="3" class="h-job">Job Daytime ' + esc(rng) + '</th>'
    + '<th rowspan="3" colspan="2" class="h-next">Job on next week ' + esc(nrng) + '</th>'
    + '<th rowspan="3" class="h-rcy">RCY#1</th><th rowspan="3" class="h-rcy">RCY#3</th>'
    + '<th colspan="3" class="h-g">MDI</th><th colspan="2" class="h-g">CE / GA</th></tr>'
    + '<tr><th class="h-mdi">#1</th><th class="h-mdi">#2</th><th class="h-mdi">#3</th><th class="h-raw">CE</th><th class="h-raw">GA</th></tr>'
    + '<tr><th colspan="3" class="h-mdi">MDI Fill/Batch</th><th colspan="2" class="h-raw">Fill/Drum</th></tr></thead><tbody>';
  wkBlocks(d).forEach(function (b) {
    var day = b.day, rs = ' rowspan="' + b.n + '"';
    b.rows.forEach(function (r, i) {
      var end = i === b.n - 1 ? ' end' : '';
      h += '<tr>';
      if (i === 0) h += '<td class="c end"' + rs + '>' + enDate(day.date) + '<br>' + enDow(day.date) + '</td>';
      h += '<td class="ok' + end + '">' + (r.job && r.job.mark === 'ok' ? '✓' : '') + '</td>';
      h += '<td class="no' + end + '">' + (r.job && r.job.mark === 'x' ? '×' : '') + '</td>';
      h += '<td class="' + (r.job && r.job.state === 'planned' ? 'gray' : '') + end + '">' + (r.job ? esc(r.job.text) : '') + '</td>';
      if (i === 0) h += '<td class="d-next end"' + rs + '>' + enDate(day.next.date) + '</td>';
      h += '<td class="' + end.trim() + '">' + esc(r.next) + '</td>';
      if (i === 0) {
        h += '<td class="' + (day.rcy1 ? 'g-rcy' : 'c') + ' end"' + rs + '>' + esc(day.rcy1) + '</td>';
        h += '<td class="' + (day.rcy3 ? 'g-rcy' : 'c') + ' end"' + rs + '>' + esc(day.rcy3) + '</td>';
        for (var k = 0; k < 3; k++) h += '<td class="c end"' + rs + '>' + esc(day.mdi[k]) + '</td>';
        h += '<td class="c end"' + rs + '>' + esc(day.ce) + '</td>';
        h += '<td class="c end"' + rs + '>' + esc(day.ga) + '</td>';
      }
      h += '</tr>';
    });
  });
  h += '</tbody></table></div>'
    + '<p class="muted">✓ = ตรวจแล้วผ่าน · × = ยังไม่ตรวจ / ผิดปกติ / ส่งกลับ · ตัวอักษรสีเทา = งานตามแผนที่ยังไม่ได้ทำ</p>';
  return h;
}

// ---------- Excel (.xlsx ด้วย ExcelJS) ----------
function loadExcelJs() {
  if (window.ExcelJS) return Promise.resolve(window.ExcelJS);
  return new Promise(function (resolve, reject) {
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/exceljs@4.4.0/dist/exceljs.min.js';
    s.onload = function () { if (window.ExcelJS) resolve(window.ExcelJS); else reject(new Error('โหลดตัวสร้าง Excel ไม่สำเร็จ')); };
    s.onerror = function () { reject(new Error('โหลดตัวสร้าง Excel ไม่สำเร็จ')); };
    document.head.appendChild(s);
  });
}

function wkDownload(blob, name) {
  var a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 5000);
}

function wkExcel(d) {
  return loadExcelJs().then(function (X) {
    var wb = new X.Workbook();
    var ws = wb.addWorksheet('Weekly', { pageSetup: { orientation: 'landscape', paperSize: 9, fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
    var widths = [11, 5, 5, 55, 11, 40, 11, 11, 7, 7, 7, 12, 12];
    ws.columns = widths.map(function (w) { return { width: w }; });
    var rng = rangeText(d.from, d.to), nrng = rangeText(addD(d.from, 7), addD(d.to, 7));

    function side(st) { return { style: st, color: { argb: st === 'hair' ? 'FF999999' : 'FF000000' } }; }
    function box(r1, c1, r2, c2, v, o) {
      o = o || {};
      for (var r = r1; r <= r2; r++) {
        for (var c = c1; c <= c2; c++) {
          var cell = ws.getCell(r, c);
          if (o.fill) cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: o.fill } };
          cell.font = { name: 'Tahoma', size: 10, bold: !!o.bold, color: { argb: o.color || 'FF000000' } };
          cell.alignment = { vertical: 'middle', horizontal: o.left ? 'left' : 'center', wrapText: true };
          cell.border = { top: side('thin'), left: side('thin'), right: side('thin'), bottom: side(o.bottom || 'thin') };
        }
      }
      if (v !== '' && v !== null && v !== undefined) ws.getCell(r1, c1).value = v;
      if (r2 > r1 || c2 > c1) ws.mergeCells(r1, c1, r2, c2);
    }

    var t = ws.getCell(1, 1);
    t.value = 'Daytime work plan ' + rng;
    t.font = { name: 'Tahoma', size: 14, bold: true };

    box(2, 1, 4, 1, 'Date', { bold: true });
    box(2, 2, 4, 2, '✓', { bold: true, color: 'FF00B050' });
    box(2, 3, 4, 3, '×', { bold: true, color: 'FFFF0000' });
    box(2, 4, 4, 4, 'Job Daytime ' + rng, { bold: true, fill: 'FF00B0F0' });
    box(2, 5, 4, 6, 'Job on next week ' + nrng, { bold: true, fill: 'FF46E8F2' });
    box(2, 7, 4, 7, 'RCY#1', { bold: true, fill: 'FFFFFF00' });
    box(2, 8, 4, 8, 'RCY#3', { bold: true, fill: 'FFFFFF00' });
    box(2, 9, 2, 11, 'MDI', { bold: true, fill: 'FFD9D9D9' });
    box(2, 12, 2, 13, 'CE / GA', { bold: true, fill: 'FFD9D9D9' });
    box(3, 9, 3, 9, '#1', { bold: true, fill: 'FFDBE5F1' });
    box(3, 10, 3, 10, '#2', { bold: true, fill: 'FFDBE5F1' });
    box(3, 11, 3, 11, '#3', { bold: true, fill: 'FFDBE5F1' });
    box(3, 12, 3, 12, 'CE', { bold: true, fill: 'FFB4C6E7' });
    box(3, 13, 3, 13, 'GA', { bold: true, fill: 'FFB4C6E7' });
    box(4, 9, 4, 11, 'MDI Fill/Batch', { fill: 'FFDBE5F1' });
    box(4, 12, 4, 13, 'Fill/Drum', { fill: 'FFB4C6E7' });

    var r = 5;
    wkBlocks(d).forEach(function (b) {
      var day = b.day, last = r + b.n - 1;
      box(r, 1, last, 1, enDate(day.date) + '\n' + enDow(day.date));
      box(r, 5, last, 5, enDate(day.next.date), { fill: 'FF46E8F2' });
      box(r, 7, last, 7, day.rcy1, day.rcy1 ? { fill: 'FF92D050' } : {});
      box(r, 8, last, 8, day.rcy3, day.rcy3 ? { fill: 'FF92D050' } : {});
      for (var k = 0; k < 3; k++) box(r, 9 + k, last, 9 + k, day.mdi[k]);
      box(r, 12, last, 12, day.ce);
      box(r, 13, last, 13, day.ga);
      b.rows.forEach(function (row, i) {
        var rr = r + i, bt = i === b.n - 1 ? 'thin' : 'hair';
        box(rr, 2, rr, 2, row.job && row.job.mark === 'ok' ? '✓' : '', { bold: true, color: 'FF00B050', bottom: bt });
        box(rr, 3, rr, 3, row.job && row.job.mark === 'x' ? '×' : '', { bold: true, color: 'FFFF0000', bottom: bt });
        box(rr, 4, rr, 4, row.job ? row.job.text : '', { left: true, bottom: bt, color: row.job && row.job.state === 'planned' ? 'FF8A8A8A' : 'FF000000' });
        box(rr, 6, rr, 6, row.next, { left: true, bottom: bt });
      });
      r = last + 1;
    });

    ws.getCell(r + 1, 1).value = '✓ = ตรวจแล้วผ่าน · × = ยังไม่ตรวจ / ผิดปกติ / ส่งกลับ · ตัวอักษรสีเทา = งานตามแผนที่ยังไม่ได้ทำ';
    return wb.xlsx.writeBuffer().then(function (buf) {
      wkDownload(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), 'Daytime_Weekly_' + d.from + '_' + d.to + '.xlsx');
    });
  });
}

// ---------- ไฟล์สำรอง .xls (กรณีโหลด ExcelJS ไม่ได้) ----------
function wkXlsHtml(d) {
  var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel">'
    + '<head><meta charset="utf-8"><style>' + WK_CSS + '</style></head><body>' + wkHtml(d) + '</body></html>';
  wkDownload(new Blob(['\ufeff' + html], { type: 'application/vnd.ms-excel' }), 'Daytime_Weekly_' + d.from + '_' + d.to + '.xls');
}
