/* =====================================================================
   HELIOS.gs  -  tempel sebagai file BARU di project Apps Script dashboard ke-2.
   Mengambil data HARIAN (sales, traffic, trx) langsung dari sheet bulanan + "vs LY"
   dengan cara yang SAMA PERSIS seperti dashboard "Performa Sales Area 7"
   (buildMain_ di Kode_Performa_sales_area_7.gs). Dipakai untuk 3 kartu besar
   (Harian / MTD / YTD) dan kartu Traffic, Transaksi, Basket Size, Conversion Rate.
   Tidak memakai Form Responses 1 dan tidak mengisi hari kosong dari Sales ID.
   ===================================================================== */
var HX = {
  LY_SHEET: 'vs LY',
  MONTHS: ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'],
  TTL: 1800    // cache 30 menit (jadi paling lama 30 menit tertinggal walau jadwal per jam belum terpasang)
};

function hxPutBig_(obj) {
  try {
    var s = JSON.stringify(obj), N = 90000, parts = Math.ceil(s.length / N), kv = {}, i;
    for (i = 0; i < parts; i++) kv['hx:' + i] = s.substr(i * N, N);
    kv['hx:n'] = String(parts); kv['hx:u'] = String(obj.updated || '');
    CacheService.getScriptCache().putAll(kv, HX.TTL);
  } catch (e) { /* cache gagal: abaikan, data tetap dikirim */ }
}
function hxGetBig_() {
  var cache = CacheService.getScriptCache(), n = Number(cache.get('hx:n')), ks = [], i;
  if (!n) return null;
  for (i = 0; i < n; i++) ks.push('hx:' + i);
  var got = cache.getAll(ks), parts = [];
  for (i = 0; i < n; i++) { var p = got['hx:' + i]; if (p == null) return null; parts.push(p); }
  try { return JSON.parse(parts.join('')); } catch (e) { return null; }
}

/* dipanggil index.html. force=true -> abaikan cache */
function hxGet(force) {
  var c = force ? null : hxGetBig_();
  if (c) return c;
  var d = hxBuild_();
  hxPutBig_(d);
  return d;
}
/* boleh dijalankan manual dari editor, juga dipanggil hourlyRefresh */
function hxRefresh() { var d = hxGet(true); return 'Helios OK: data s/d hari ke-' + d.last + ', ' + d.stores.length + ' toko'; }

function hxBuild_() {
  var ss = SpreadsheetApp.openById(CFG.IDS.S1);
  var Y = +Utilities.formatDate(new Date(), CFG.TZ, 'yyyy'), DAY = 864e5, base = Date.UTC(Y, 0, 1);
  var tz = ss.getSpreadsheetTimeZone() || CFG.TZ;
  var cur = {}, ly = {}, dmemo = {};
  var num = function (v) { return (v === '' || v === null || isNaN(v)) ? null : Math.round(Number(v)); };

  function load(sheetName, store) {
    var sh = ss.getSheetByName(sheetName);
    if (!sh || sh.getLastRow() < 2) return;
    sh.getRange(1, 1, sh.getLastRow(), 9).getValues().forEach(function (r) {
      if (!(r[0] instanceof Date) || !r[1]) return;
      var tk = r[0].getTime();
      var p = dmemo[tk] || (dmemo[tk] = Utilities.formatDate(r[0], tz, 'yyyy-MM-dd').split('-').map(Number));
      var t = new Date(Date.UTC(Y, p[1] - 1, p[2]));          // tanggal dipetakan ke kalender tahun berjalan (LY: tanggal & bulan sama)
      if (t.getUTCMonth() !== p[1] - 1) return;                // 29 Feb tanpa padanan
      var i = Math.round((t.getTime() - base) / DAY), c = String(r[1]).trim();
      var row = [num(r[3]), num(r[4]), num(r[5]), num(r[6]), num(r[7]), num(r[8])];
      if (row[0] === null) return;                              // tanpa target = baris kosong / toko belum buka
      (store[c] = store[c] || new Array(366).fill(0))[i] = row;
    });
  }
  HX.MONTHS.forEach(function (m) { load(m, cur); });
  load(HX.LY_SHEET, ly);

  var last = 0;
  Object.keys(cur).forEach(function (c) { cur[c].forEach(function (r, i) { if (r && r[1] !== null && i > last) last = i; }); });
  var stores = Object.keys(cur).sort().map(function (c) { return { c: c }; });
  stores.forEach(function (s) { if (!ly[s.c]) ly[s.c] = new Array(366).fill(0); });
  return { year: Y, stores: stores, cur: cur, ly: ly, last: last, updated: new Date().toISOString() };
}
