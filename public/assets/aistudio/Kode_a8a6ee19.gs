/* =====================================================================
   AREA 7 DASHBOARD  -  Code.gs
   Web app Google Apps Script. Data dirangkum oleh trigger harian
   (rebuild) lalu disimpan sebagai JSON di Drive; dashboard membaca JSON.
   Cara pakai: lihat Setting > Data di dashboard, atau jalankan
   installTriggers() sekali dari editor Apps Script.
   ===================================================================== */
var CFG = {
  IDS: {
    S1: '1oDYEHxrvX75ZO8iBZrEReSml4HJQLgSQ5p5Q6Kco8qE', // DASHBOARD AREA 7 (harian, traffic, trx)
    S2: '1VdXlWHAtvDJ8EnBVR_QxTY46n3OAFlP5YtGIQCA5F6I', // Monitoring Insentive & 5 Strategy (Sales ID Personal s/d 7 Nov)
    S3: '137UL4uE-z6db0_xI2YuK3pL701c3b0edkr94vDLoeT4', // Input_Data_Toko_Area7 (Sales ID Personal lanjutan)
    S4: '1cBPEZ6-zzDC1AoI20mpNinH0Ntv6eObVQ60kbhT30Io', // Dashboard Departemen 3 Dunia
    S5: '1mPYN42V4y9Tc9ALAtqRTuDIGplmGJ3eqU9Au7ZPCq5w', // Monitoring Christmas / SYNC / Norium / Discontinue
    S6: '1JaHNHSnzfjy2OBcAKxwyKQGXukwcm-eoFZT1vv-mdfg'  // INVENTORY AREA07
  },
  FOLDER: 'AREA7_DASHBOARD_CACHE',
  TZ: 'Asia/Jakarta',
  BUDGET: 230000,          // ms per eksekusi rebuild (batas Apps Script 360 dtk)
  NDAY: 740,               // jumlah hari pada array harian (2 tahun)
  SOLD_DAYS: 84,           // jendela penjualan untuk laku / lambat / mati
  TRIGGER_HOUR: 5
};
var SEG_EDGES = [0, 50000, 100000, 150000, 200000, 250000, 300000, 350000, 400000, 500000, 600000, 700000, 800000, 900000, 1000000, 1500000, 2000000, 3000000, 4000000, 5000000, 7500000, 10000000, 15000000, 20000000, 30000000, 50000000];
var GROUPS = ['ADV', 'SPV', 'CS', 'CSH', 'SPC', 'OTH'];
var STRAT = ['Tebus Hemat / PWP', 'Tematik', 'Fokus Item', 'New Product', 'Proteksi'];
var XG = ['Christmas', 'Krisbow SYNC', 'Norium', 'Discontinue'];
var DAYMS = 86400000;
var MONTHS_ID = { jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3, apr: 4, april: 4, mei: 5, may: 5, jun: 6, juni: 6, jul: 7, juli: 7, agu: 8, agt: 8, agustus: 8, aug: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10, oct: 10, nov: 11, november: 11, des: 12, desember: 12, dec: 12 };

var DEFAULTS = {
  theme: 'aurora', font: 'Plus Jakarta Sans', sidebar: 'open',
  stratTarget: [3, 10, 10, 15, 1],
  chanTarget: { on: 11, off: 79, pj: 10 },
  seg: [200000, 300000, 400000, 500000, 600000, 700000, 800000, 1000000, 5000000, 10000000, 20000000, 50000000],
  onlineCode: '78', projectMin: 10000000,
  sidShare: { ADV: 70, SPV: 15, CS: 5, CSH: 5, SPC: 5, OTH: 0 },   // % target toko per jabatan
  protTarget: {},   // { A310: { ADV: 10, SPV: 5 ... } }  qty proteksi per orang per bulan
  basketTarget: 530000,                       // target basket size (Rp)
  convTarget: { MALL: 35, INDEPENDEN: 40 },   // target conversion rate (%) menurut tipe toko
  geo: {}           // { A310: [lat, lng] }
};

/* ---------------- util umum ---------------- */
function norm_(s) { return String(s == null ? '' : s).toLowerCase().replace(/[^a-z0-9]/g, ''); }
function num_(v) {
  if (typeof v === 'number') return isFinite(v) ? v : 0;
  if (v == null) return 0;
  var s = String(v).trim(); if (!s) return 0;
  var neg = s.charAt(0) === '-' || (s.charAt(0) === '(' && s.slice(-1) === ')');
  s = s.replace(/[^0-9.,]/g, ''); if (!s) return 0;
  var hasDot = s.indexOf('.') >= 0, hasCom = s.indexOf(',') >= 0;
  if (hasDot && hasCom) { s = s.lastIndexOf(',') > s.lastIndexOf('.') ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, ''); }
  else if (hasDot) { if (/^\d{1,3}(\.\d{3})+$/.test(s) && !/^0\./.test(s)) s = s.replace(/\./g, ''); }
  else if (hasCom) { s = /^\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.'); }
  var x = parseFloat(s); if (!isFinite(x)) x = 0;
  return neg ? -x : x;
}
function pad2_(n) { return (n < 10 ? '0' : '') + n; }
// -> yyyymmdd (angka) atau 0
function ymdOf_(v) {
  var y, m, d, x;
  if (v instanceof Date) {
    if (isNaN(v.getTime())) return 0;
    x = Utilities.formatDate(v, CFG.TZ, 'yyyy-MM-dd').split('-'); return (+x[0]) * 10000 + (+x[1]) * 100 + (+x[2]);
  }
  if (typeof v === 'number') {
    if (v >= 20000101 && v <= 21001231) return v;
    if (v > 30000 && v < 80000) { x = new Date(Math.round((v - 25569) * DAYMS)); return x.getUTCFullYear() * 10000 + (x.getUTCMonth() + 1) * 100 + x.getUTCDate(); }
    return 0;
  }
  var s = String(v == null ? '' : v).trim(); if (!s) return 0;
  if ((x = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/))) return (+x[1]) * 10000 + (+x[2]) * 100 + (+x[3]);
  if ((x = s.match(/^(\d{8})$/))) return +x[1];
  if ((x = s.match(/^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})/))) { y = +x[3]; if (y < 100) y += 2000; return y * 10000 + (+x[2]) * 100 + (+x[1]); }
  if ((x = s.match(/^(\d{1,2})[\s\-]+([A-Za-z]+)[\s\-]+(\d{2,4})/))) {
    m = MONTHS_ID[x[2].toLowerCase()]; if (!m) return 0; y = +x[3]; if (y < 100) y += 2000; return y * 10000 + m * 100 + (+x[1]);
  }
  return 0;
}
// tanggal dari nomor struk: A310.2.261108.1 atau 3L.1.20260101.2
function rcYmd_(rc) {
  var p = String(rc).split('.'); if (p.length < 3) return 0;
  var d = p[2];
  if (/^\d{8}$/.test(d)) return +d;
  if (/^\d{6}$/.test(d)) return 20000000 + (+d);
  return 0;
}
function pickMonthKey_(v) { var y = ymdOf_(v); return y ? Math.floor(y / 100) : 0; }
function empId_(v, nm) { var s = String(v == null ? '' : v).replace(/\D/g, '').replace(/^0+/, ''); return s || ('N:' + String(nm || '-').toUpperCase().trim()); }
function jobGroup_(title) {
  var t = String(title || '').toUpperCase().trim();
  if (t.indexOf('ADVISOR') === 0) return 'ADV';
  if (t.indexOf('STORE SUPERVISOR') === 0) return 'SPV';
  if (t.indexOf('CUSTOMER SERVICE') === 0) return 'CS';
  if (t.indexOf('CASHIER') === 0) return 'CSH';
  if (t.indexOf('SALES SPECIALIST') === 0 || t.indexOf('SALES PROJECT') === 0) return 'SPC';
  return 'OTH';
}
function titleClean_(t) { return String(t || '').replace(/\s*\(\d+\)\s*$/, '').replace(/\u00a0/g, ' ').trim(); }
function shortName_(s) {
  var t = String(s || '').replace(/^ST\s+/i, '').replace(/^AZKO\s+/i, '').replace(/\s+MALL$/i, '').trim().toLowerCase();
  return t.replace(/(^|\s)([a-z])/g, function (m, a, b) { return a + b.toUpperCase(); });
}
function round_(x) { return Math.round(x); }
function newArr_(n, v) { var a = new Array(n), i; for (i = 0; i < n; i++) a[i] = v || 0; return a; }

/* ---------------- Drive (cache JSON) ---------------- */
var FILE_IDX_ = {};
function folder_() {
  var props = PropertiesService.getScriptProperties(), id = props.getProperty('A7_FOLDER'), f;
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  var it = DriveApp.getFoldersByName(CFG.FOLDER);
  f = it.hasNext() ? it.next() : DriveApp.createFolder(CFG.FOLDER);
  props.setProperty('A7_FOLDER', f.getId());
  return f;
}
function findFile_(name) {
  var fo = folder_(), it = fo.getFilesByName(name), best = null, t = 0;
  while (it.hasNext()) { var f = it.next(), u = f.getLastUpdated().getTime(); if (u >= t) { best = f; t = u; } }
  return best;
}
function putStr_(name, str) {
  var f = findFile_(name);
  if (f) f.setContent(str); else folder_().createFile(name, str, 'text/plain');
}
function putJson_(name, obj) { putStr_(name, JSON.stringify(obj)); }
function getStr_(name) { var f = findFile_(name); return f ? f.getBlob().getDataAsString() : null; }
function getJson_(name) { var s = getStr_(name); return s ? JSON.parse(s) : null; }
function delFile_(name) { var f = findFile_(name); if (f) f.setTrashed(true); }

/* ---------------- Setting ---------------- */
function mergeDeep_(a, b) {
  var o = {}, k;
  for (k in a) o[k] = a[k];
  for (k in b) {
    if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = mergeDeep_(a[k], b[k]);
    else o[k] = b[k];
  }
  return o;
}
function getSettings() {
  var s = getJson_('settings.json') || {};
  return mergeDeep_(DEFAULTS, s);
}
function saveSettings(patch) {
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var cur = getJson_('settings.json') || {}, p = typeof patch === 'string' ? JSON.parse(patch) : patch;
    var next = mergeDeep_(cur, p || {});
    if (p && p.seg) next.seg = (Array.isArray(p.seg) ? p.seg : String(p.seg).split(/[,;\s]+/)).map(Number).filter(function (x) { return x > 0; }).sort(function (a, b) { return a - b; });
    putJson_('settings.json', next);
    return mergeDeep_(DEFAULTS, next);
  } finally { lock.releaseLock(); }
}
function resetSettings() { putJson_('settings.json', {}); return getSettings(); }

/* ---------------- web app ---------------- */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index').setTitle('Area 7 Dashboard').addMetaTag('viewport', 'width=device-width, initial-scale=1').setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function getBoot() {
  var meta = getJson_('meta.json');
  return { meta: meta, settings: getSettings(), photos: getPhotos(), state: rebuildStatus() };
}
var SECTIONS_ = ['core', 'daily', 'dept', 'upt', 'seg', 'sid', 'inc', 'xm', 'inv', 'a84'];
function getSection(name) {
  if (SECTIONS_.indexOf(name) < 0) throw new Error('Section tidak dikenal: ' + name);
  var s = getStr_(name + '.json');
  return s || '';
}
function getPhotos() {
  var a = getJson_('photos_src.json') || {}, b = getJson_('photos_user.json') || {}, k, o = {};
  for (k in a) o[k] = a[k];
  for (k in b) o[k] = b[k];
  return o;
}
function savePhoto(key, dataUrl) {
  if (!/^[SE]:[A-Za-z0-9]+$/.test(key)) throw new Error('Kunci foto tidak valid');
  if (String(dataUrl).length > 120000) throw new Error('Foto terlalu besar (maks ~90 KB setelah dikompres)');
  var lock = LockService.getScriptLock(); lock.waitLock(20000);
  try {
    var b = getJson_('photos_user.json') || {};
    if (dataUrl) b[key] = dataUrl; else delete b[key];
    putJson_('photos_user.json', b);
  } finally { lock.releaseLock(); }
  return getPhotos();
}
/* ================= helper spreadsheet ================= */
var SS_ = {};
function ss_(k) { return SS_[k] || (SS_[k] = SpreadsheetApp.openById(CFG.IDS[k])); }
function sheet_(k, name) {
  var s = ss_(k).getSheetByName(name); if (s) return s;
  var all = ss_(k).getSheets(), n = norm_(name), i;
  for (i = 0; i < all.length; i++) if (norm_(all[i].getName()) === n) return all[i];
  return null;
}
function vals_(k, name) {
  var sh = sheet_(k, name); if (!sh) return null;
  var lr = sh.getLastRow(), lc = sh.getLastColumn();
  if (lr < 1 || lc < 1) return [];
  return sh.getRange(1, 1, lr, lc).getValues();
}
// peta kolom berdasar judul: spec = { kunci: [alias ternormalisasi] }; cocok persis dulu, lalu mengandung (>=5 huruf)
function hmap_(row, spec) {
  var H = row.map(function (x) { var n = norm_(x); return n.length > 60 ? '' : n; }), map = {}, used = {}, k, a, i, j;
  for (k in spec) for (a = 0; a < spec[k].length && map[k] === undefined; a++) for (i = 0; i < H.length; i++) if (!used[i] && H[i] === spec[k][a]) { map[k] = i; used[i] = 1; break; }
  for (k in spec) if (map[k] === undefined) for (a = 0; a < spec[k].length && map[k] === undefined; a++) { if (spec[k][a].length < 5) continue; for (i = 0; i < H.length; i++) if (!used[i] && H[i].indexOf(spec[k][a]) >= 0) { map[k] = i; used[i] = 1; break; } }
  return map;
}
function findRow_(v, test, max) { var i, n = Math.min(v.length, max || 40); for (i = 0; i < n; i++) if (v[i] && test(v[i])) return i; return -1; }
function artId_(v) { return String(v == null ? '' : v).trim().replace(/\.0+$/, ''); }
function isStoreId_(s) { return /^A\d{3}$/.test(String(s || '').trim().toUpperCase()); }
function cell_(r, i) { return i === undefined || i < 0 || i >= r.length ? '' : r[i]; }

var SPEC_SID = {
  st: ['storeidname', 'storeid', 'kodetoko', 'store'], emp: ['employeeid', 'nik', 'salesid'], en: ['employeename', 'namakaryawan', 'nama'],
  ti: ['jobtitle', 'jabatan'], rc: ['noreceive', 'noreceipt', 'receiptno', 'nostruk'], d: ['receivedate', 'tanggal', 'date'],
  art: ['productid', 'idartikel', 'articleid', 'article'], pn: ['productname', 'namaartikel'], dp: ['deptgroup', 'dept', 'department'],
  q: ['qtysid', 'qty', 'quantity'], v: ['valuesid', 'value', 'nilai']
};

/* ================= UNIT: MASTER ================= */
function unitMaster_(P) {
  var meta = { stores: [], notes: [] }, i, j, r, v, hr, H, T = { strat: {}, prot: {}, inc: {}, incR: [], xg: {}, batch: {} };
  // --- toko, target bulanan, kota, tipe
  v = vals_('S2', 'TARGET BULANAN');
  hr = findRow_(v, function (r) { return norm_(r[0]) === 'site'; });
  if (hr < 0) throw new Error('TARGET BULANAN: baris judul SITE tidak ditemukan');
  H = v[hr]; var months = [], iKota = -1, iType = -1;
  for (j = 2; j < H.length; j++) { var yy = ymdOf_(H[j]); if (yy) months.push([j, Math.floor(yy / 100)]); else if (norm_(H[j]) === 'kota') iKota = j; else if (norm_(H[j]).indexOf('type') === 0) iType = j; }
  for (i = hr + 1; i < v.length; i++) {
    r = v[i]; var id = String(r[0] || '').trim().toUpperCase(); if (!isStoreId_(id)) continue;
    var tg = {}; months.forEach(function (m) { var x = num_(r[m[0]]); if (x) tg[m[1]] = x; });
    var nm = String(r[1] || '').trim();
    meta.stores.push({ id: id, name: shortName_(nm), full: nm, city: String(cell_(r, iKota) || '-').trim(), type: String(cell_(r, iType) || '-').trim().toUpperCase().replace('INDEPENDENT', 'INDEPENDEN'), size: 0, tg: tg });
  }
  if (!meta.stores.length) throw new Error('TARGET BULANAN: tidak ada toko terbaca');
  var byId = {}; meta.stores.forEach(function (s) { byId[s.id] = s; });

  // --- size toko + target insentif ad hoc
  v = vals_('S2', 'TARGET AREA INSENTIF 7') || [];
  hr = findRow_(v, function (r) { return norm_(r[0]) === 'site'; });
  var adhoc = { cats: [], rows: [], p100: 0.03, p130: 0.05 };
  if (hr >= 0) {
    H = v[hr].map(norm_); var iSz = H.indexOf('sizetoko');
    for (i = 0; i < hr; i++) { var lb = norm_(v[i][1]); if (lb.indexOf('capai100') >= 0 && num_(v[i][2]) > 0) adhoc.p100 = num_(v[i][2]); if (lb.indexOf('capai130') >= 0 && num_(v[i][2]) > 0) adhoc.p130 = num_(v[i][2]); }
    for (j = 0; j < H.length; j++) if (H[j].indexOf('target100') === 0 && hr > 0 && String(v[hr - 1][j] || '').trim()) adhoc.cats.push({ n: String(v[hr - 1][j]).trim(), c: j });
    for (i = hr + 1; i < v.length; i++) {
      r = v[i]; var sid = String(r[0] || '').trim().toUpperCase(); if (!isStoreId_(sid)) continue;
      var sz = iSz >= 0 ? Math.round(num_(r[iSz])) : 0; if (byId[sid] && sz >= 1 && sz <= 5) byId[sid].size = sz;
      adhoc.rows.push({ id: sid, cats: adhoc.cats.map(function (k) { return [num_(r[k.c]), num_(r[k.c + 1]), num_(r[k.c + 2]), num_(r[k.c + 3])]; }) });
    }
    adhoc.cats = adhoc.cats.map(function (k) { return k.n; });
  } else meta.notes.push('Sheet TARGET AREA INSENTIF 7 tidak terbaca: size toko diisi 1');
  meta.stores.forEach(function (s) { if (!s.size) s.size = 1; });

  // --- artikel 5 strategi
  v = vals_('S2', 'ART 5 STRATEGI') || [];
  hr = findRow_(v, function (r) { return norm_(r[0]) === 'strategi'; });
  if (hr < 0) throw new Error('ART 5 STRATEGI: baris judul STRATEGI tidak ditemukan');
  var sIdx = { 'tebushemat': 0, 'pwp': 0, 'tebushematpwp': 0, 'tematik': 1, 'thematic': 1, 'fokusitem': 2, 'focusitem': 2, 'newproduct': 3 }, nStr = [0, 0, 0, 0, 0], miss = 0;
  var iProt = v[hr].map(norm_).indexOf('proteksiperlindungan');
  for (i = hr + 1; i < v.length; i++) {
    r = v[i]; var sk = sIdx[norm_(r[0])], aid = artId_(r[1]);
    if (sk !== undefined && aid) {
      var st = String(r[3] || '').trim().toUpperCase(); if (st && !isStoreId_(st)) st = '';
      (T.strat[aid] = T.strat[aid] || []).push([sk, st, ymdOf_(r[4]), ymdOf_(r[5])]); nStr[sk]++;
    } else if (r[0] && sk === undefined && String(r[0]).trim()) miss++;
    if (iProt >= 0 && i > hr + 1) { var pid = artId_(r[iProt]); if (/^\d{6,}$/.test(pid)) { T.prot[pid] = 1; nStr[4]++; } }
  }
  meta.stratCount = nStr;
  if (miss) meta.notes.push(miss + ' baris ART 5 STRATEGI dengan nama strategi tidak dikenal diabaikan');

  // --- syarat insentif
  v = vals_('S2', 'SYARAT INSENTIF') || [];
  hr = findRow_(v, function (r) { return norm_(r[0]) === 'idartikel'; });
  if (hr < 0) throw new Error('SYARAT INSENTIF: baris judul ID ARTIKEL tidak ditemukan');
  var HI = hmap_(v[hr], { id: ['idartikel'], nm: ['namaartikel'], pct: ['insentif'], nom: ['insentifrppcs'], s1: ['syaratsize1pcs'], s2: ['syaratsize2pcs'], s3: ['syaratsize3pcs'], s4: ['syaratsize4pcs'], s5: ['syaratsize5pcs'], f: ['berlakudari'], t: ['berlakusampai'], ket: ['keterangan'], dot: ['dotinsentif'] });
  var dotN = {};
  for (i = hr + 1; i < v.length; i++) {
    r = v[i]; var ia = artId_(r[HI.id]); if (!ia) continue;
    var pc = num_(r[HI.pct]); pc = pc > 0 && pc <= 1 ? pc : 0;     // persen disimpan sebagai pecahan; nilai > 1 = salah isi (bukan persen)
    var dt = String(cell_(r, HI.dot) || '').trim().toUpperCase();
    T.incR.push([ia, String(r[HI.nm] || '').replace(/\u00a0/g, ' ').trim(), dt, pc, num_(r[HI.nom]), num_(cell_(r, HI.s1)), num_(cell_(r, HI.s2)), num_(cell_(r, HI.s3)), num_(cell_(r, HI.s4)), num_(cell_(r, HI.s5)), ymdOf_(cell_(r, HI.f)), ymdOf_(cell_(r, HI.t)), String(cell_(r, HI.ket) || '').trim()]);
    T.inc[ia] = T.incR.length - 1; if (dt) dotN[dt] = (dotN[dt] || 0) + 1;
  }
  meta.dotN = dotN; meta.incCount = T.incR.length;

  // --- master Christmas / SYNC / Norium / Discontinue + target
  v = vals_('S5', 'Master Artikel') || [];
  var xnames = {}, cnt = [0, 0, 0, 0];
  var cols = [[0, 1, 1], [3, 4, 2], [6, 7, 4], [9, 10, 8]];
  for (i = 2; i < v.length; i++) {
    r = v[i];
    cols.forEach(function (c, k) {
      var a = artId_(r[c[0]]); if (!a || !/^\d+$/.test(a)) return;
      T.xg[a] = (T.xg[a] || 0) | c[2]; cnt[k]++;
      if (!xnames[a]) xnames[a] = String(r[c[1]] || '').trim();
      if (k === 3 && r[11]) T.batch[a] = String(r[11]).trim();
    });
  }
  meta.xgCount = cnt;
  v = vals_('S5', 'Target') || [];
  var xmT = { xmas: {}, sync: {} };
  hr = findRow_(v, function (r) { return norm_(r[0]) === 'site' && norm_(r[2]) === 'november'; });
  if (hr >= 0) for (i = hr + 2; i < v.length; i++) { r = v[i]; var cs = String(r[0] || '').trim().toUpperCase(); if (norm_(cs) === 'total') break; if (isStoreId_(cs)) xmT.xmas[cs] = [num_(r[2]), num_(r[5])]; }
  hr = findRow_(v, function (r) { return norm_(r[9]) === 'site' && norm_(r[11]) === 'jan'; });
  if (hr >= 0) for (i = hr + 1; i < v.length; i++) { r = v[i]; var cs2 = String(r[9] || '').trim().toUpperCase(); if (norm_(cs2) === 'contribution' || norm_(cs2) === 'total' || norm_(cs2) === 'site') break; if (isStoreId_(cs2) && !xmT.sync[cs2]) { var arr = []; for (j = 11; j < 23; j++) arr.push(num_(r[j])); xmT.sync[cs2] = arr; } }
  meta.xmT = xmT;

  // --- foto (kunci -> id file Drive)
  v = vals_('S2', 'FOTO') || []; var fotos = [];
  for (i = 1; i < v.length; i++) { r = v[i]; var key = String(r[0] || '').trim(); if (/^[SE]:\S+$/.test(key) && r[1]) fotos.push([key, String(r[1]).trim(), String(ymdOf_(r[2]))]); }
  meta.fotoRows = fotos.length;

  putJson_('tables.json', T);
  putJson_('xnames.json', xnames);
  putJson_('master_tmp.json', { meta: meta, adhoc: adhoc, fotos: fotos, incR: T.incR });
  return 'toko ' + meta.stores.length + ', strategi ' + nStr.join('/') + ', aturan insentif ' + T.incR.length + ', master xmas/sync/norium/disc ' + cnt.join('/');
}
/* ================= util hari ================= */
function baseInfo_(P) { return { ms: Date.UTC(P.baseYear, 0, 1), nday: CFG.NDAY }; }
function dnOf_(ymd, B) {
  if (!ymd) return -1;
  var y = Math.floor(ymd / 10000), m = Math.floor(ymd / 100) % 100, d = ymd % 100;
  var n = Math.round((Date.UTC(y, m - 1, d) - B.ms) / DAYMS);
  return n >= 0 && n < B.nday ? n : -1;
}
function ensure_(obj, name, n) { var a = obj[name]; if (!a) { a = newArr_(n, 0); obj[name] = a; } return a; }
function rndObj_(o) { var k, i, a; for (k in o) { a = o[k]; for (i = 0; i < a.length; i++) a[i] = Math.round(a[i]); } return o; }

/* ================= UNIT: DAILY (sheet DASHBOARD AREA 7) ================= */
function unitDaily_(P, meta) {
  var B = baseInfo_(P), N = B.nday, stores = {}, ids = meta.stores.map(function (s) { return s.id; });
  ids.forEach(function (id) { stores[id] = {}; });
  var closed = {}, spec = { d: ['periode', 'tanggal'], id: ['sitecode', 'site', 'kodetoko'], nm: ['storename'], tg: ['salestarget'], sv: ['salesvalue'], trT: ['traffictarget'], tr: ['traffic'], xT: ['trxtarget'], x: ['trx'] };
  var nMonthRows = 0, notes = [], sheetsNames = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember', 'vs LY'];
  sheetsNames.forEach(function (nm) {
    var v = vals_('S1', nm); if (!v || !v.length) { notes.push('sheet ' + nm + ' kosong/tidak ada'); return; }
    var hr = findRow_(v, function (r) { return norm_(r[0]) === 'periode'; }, 10); if (hr < 0) { notes.push('sheet ' + nm + ': judul tidak ditemukan'); return; }
    var H = hmap_(v[hr], spec), i, r;
    for (i = hr + 1; i < v.length; i++) {
      r = v[i]; if (!r || !r.length) continue;
      var id = String(r[H.id] || '').trim().toUpperCase();
      if (!stores[id]) { if (!isStoreId_(id)) continue; stores[id] = {}; closed[id] = shortName_(String(cell_(r, H.nm) || id)); }
      var dn = dnOf_(ymdOf_(r[H.d]), B); if (dn < 0) continue;
      var S = stores[id];
      ensure_(S, 'tg', N)[dn] = num_(r[H.tg]); ensure_(S, 'sv', N)[dn] = num_(r[H.sv]);
      ensure_(S, 'trT', N)[dn] = num_(r[H.trT]); ensure_(S, 'tr', N)[dn] = num_(r[H.tr]);
      ensure_(S, 'xT', N)[dn] = num_(r[H.xT]); ensure_(S, 'x', N)[dn] = num_(r[H.x]); nMonthRows++;
    }
  });
  // form: isi hari yang kosong di sheet bulanan
  var f = vals_('S1', 'Form Responses 1') || [], fill = 0;
  if (f.length > 1) {
    var HF = hmap_(f[0], { d: ['tanggalsbd'], id: ['codestore'], s: ['salesstore'], x: ['transaksistore'], t: ['trafficstore'] });
    if (HF.d !== undefined && HF.id !== undefined) {
      var last = {};
      for (var i = 1; i < f.length; i++) {
        var r = f[i], id2 = String(r[HF.id] || '').trim().toUpperCase(); if (!stores[id2]) continue;
        var dn2 = dnOf_(ymdOf_(r[HF.d]), B); if (dn2 < 0) continue; last[id2 + '|' + dn2] = r;
      }
      Object.keys(last).forEach(function (k) {
        var p = k.split('|'), S = stores[p[0]], dn3 = +p[1], r = last[k];
        if (!(S.sv && S.sv[dn3] > 0) && num_(r[HF.s]) > 0) { ensure_(S, 'sv', N)[dn3] = num_(r[HF.s]); ensure_(S, 'x', N)[dn3] = num_(r[HF.x]); ensure_(S, 'tr', N)[dn3] = num_(r[HF.t]); fill++; }
      });
    }
  }
  // arsip kanal & UPT (dipakai sebagai sumber utama; hari tanpa arsip diisi dari Sales ID saat merge)
  var arch = { oR: 0, oS: 0, pR: 0, pS: 0, fR: 0, fS: 0 };
  var v1 = vals_('S1', 'ARSIP_PILAR') || [], r1, i1;
  if (v1.length > 1) {
    var HP = hmap_(v1[0], { d: ['tanggalyyyymmdd', 'tanggal'], id: ['site'], oR: ['onlinerp'], oS: ['onlinestruk'], pR: ['projectrp'], pS: ['projectstruk'], fR: ['offlinerp'], fS: ['offlinestruk'] });
    for (i1 = 1; i1 < v1.length; i1++) {
      r1 = v1[i1]; var id3 = String(r1[HP.id] || '').trim().toUpperCase(); if (!stores[id3]) continue;
      var dn4 = dnOf_(ymdOf_(r1[HP.d]), B); if (dn4 < 0) continue;
      ['oR', 'oS', 'pR', 'pS', 'fR', 'fS'].forEach(function (k) { ensure_(stores[id3], 'a_' + k, N)[dn4] = num_(r1[HP[k]]); });
      ensure_(stores[id3], 'a_has', N)[dn4] = 1;
    }
  }
  var v2 = vals_('S1', 'ARSIP_UPT_AUR') || [];
  if (v2.length > 1) {
    var HU = hmap_(v2[0], { d: ['tanggalyyyymmdd', 'tanggal'], id: ['site'], x: ['transaksi'], q: ['qty'], v: ['nilairp', 'nilai'] });
    for (var i2 = 1; i2 < v2.length; i2++) {
      var r2 = v2[i2], id4 = String(r2[HU.id] || '').trim().toUpperCase(); if (!stores[id4]) continue;
      var dn5 = dnOf_(ymdOf_(r2[HU.d]), B); if (dn5 < 0) continue;
      ensure_(stores[id4], 'a_uX', N)[dn5] = num_(r2[HU.x]); ensure_(stores[id4], 'a_uQ', N)[dn5] = num_(r2[HU.q]); ensure_(stores[id4], 'a_uV', N)[dn5] = num_(r2[HU.v]);
    }
  }
  var lastDn = -1;
  Object.keys(stores).forEach(function (id) { rndObj_(stores[id]); var a = stores[id].sv; if (a) for (var k = N - 1; k > lastDn; k--) if (a[k] > 0) { lastDn = k; break; } });
  var cl = Object.keys(closed).filter(function (id) { return ids.indexOf(id) < 0; }).map(function (id) { return { id: id, name: closed[id] }; });
  putJson_('daily_tmp.json', { stores: stores, lastDn: lastDn, closed: cl });
  return 'baris harian ' + nMonthRows + ', isi dari form ' + fill + ', toko tutup/lain ' + cl.length + ', data terakhir hari ke-' + lastDn + (notes.length ? ' | ' + notes.join('; ') : '');
}

/* ================= UNIT: DEPT 3 DUNIA ================= */
function unitDept_(P, meta) {
  var B = baseInfo_(P), N = B.nday, out = {}, zones = {}, depts = {}, rows = 0, notes = [];
  var spec = { d: ['period', 'periode'], st: ['storeid'], z: ['zoning'], dp: ['deptgroup', 'dept'], s: ['salesvalue'], t: ['target'] };
  var names = meta.stores.map(function (s) { return s.id; }).concat(['Last year']);
  names.forEach(function (nm) {
    var v = vals_('S4', nm); if (!v || v.length < 2) { notes.push('sheet ' + nm + ' tidak ada'); return; }
    var H = hmap_(v[0], spec), i, r;
    for (i = 1; i < v.length; i++) {
      r = v[i]; if (!r || !r.length) continue;
      var id = String(r[H.st] || '').trim().toUpperCase(); if (!id) continue;
      var dn = dnOf_(ymdOf_(r[H.d]), B); if (dn < 0) continue;
      var dp = String(r[H.dp] || '').trim().toUpperCase(); if (!dp) continue;
      var z = String(r[H.z] || 'OTHER').trim().toUpperCase() || 'OTHER';
      depts[dp] = z; zones[z] = 1;
      var S = out[id] || (out[id] = {}), D = S[dp] || (S[dp] = { s: newArr_(N, 0), t: newArr_(N, 0) });
      D.s[dn] += num_(r[H.s]); D.t[dn] += num_(r[H.t]); rows++;
    }
  });
  Object.keys(out).forEach(function (id) { Object.keys(out[id]).forEach(function (dp) { rndObj_(out[id][dp]); }); });
  var order = ['HOME LIVING', 'HOBBIES & LIFESTYLE', 'HOME IMPROVEMENT', 'OTHER'], zl = order.filter(function (z) { return zones[z]; });
  Object.keys(zones).forEach(function (z) { if (zl.indexOf(z) < 0) zl.push(z); });
  var dl = Object.keys(depts).sort().map(function (n) { return [n, depts[n]]; });
  putJson_('dept.json', { zones: zl, depts: dl, stores: out });
  return 'baris dept ' + rows + ', departemen ' + dl.length + (notes.length ? ' | ' + notes.join('; ') : '');
}
/* ================= UNIT: SALES ID PERSONAL ================= */
function newAgg_() { return { d: {}, seg: {}, sid: {}, inc: {}, xm: {}, a84: {}, du: {}, R: {}, seen: {} }; }
function addD_(ag, name, dn, v, N) { var a = ag.d[name]; if (!a) { a = newArr_(N, 0); ag.d[name] = a; } a[dn] += v; }
function segBin_(v) {            // indeks 0..SEG_EDGES.length-1 ; retur = SEG_EDGES.length
  if (v < 0) return SEG_EDGES.length;
  var lo = 0, hi = SEG_EDGES.length - 1;
  while (lo < hi) { var mid = (lo + hi + 1) >> 1; if (v >= SEG_EDGES[mid]) lo = mid; else hi = mid - 1; }
  return lo;
}
function classify_(v, on, projMin) { if (v >= projMin) return 2; return on ? 1 : 0; }   // 0 offline, 1 online, 2 project (project diutamakan)

function procRows_(rows, H, T, aggs, hint, P, emps) {
  var B = P.B, N = B.nday, n = rows.length, i, k, cntRows = 0, skipped = 0, noDate = 0, fixN = 0;
  for (i = 1; i < n; i++) {
    var r = rows[i]; if (!r || r.length < 11) continue;
    var rc = String(r[H.rc] == null ? '' : r[H.rc]).trim(); if (!rc) continue;
    var sid = String(r[H.st] == null ? '' : r[H.st]).trim().toUpperCase().split(/\s+/)[0];
    if (!isStoreId_(sid)) sid = hint; if (!sid) { skipped++; continue; }
    var ymd = rcYmd_(rc) || ymdOf_(r[H.d]); if (!ymd) { noDate++; continue; }
    var dn = dnOf_(ymd, B); if (dn < 0) { skipped++; continue; }
    var vr = r[H.v], v, q = num_(r[H.q]);
    // nilai "bertitik": Rp 99.009 yang terbaca Sheets sebagai angka 99,009 (atau 90.000 menjadi 90) dikoreksi x1000
    if (typeof vr === 'number' && vr !== 0 && (Math.abs(vr - Math.round(vr)) > 1e-9 || Math.abs(vr) < 1000)) { v = Math.round(vr * 1000); fixN++; }
    else v = num_(vr);
    var ag = aggs[sid] || (aggs[sid] = newAgg_());
    var art = artId_(r[H.art]), dp = String(r[H.dp] || '').trim().toUpperCase();
    var en = String(r[H.en] || '').trim(), emp = empId_(r[H.emp], en), grp = jobGroup_(r[H.ti]);
    cntRows++;
    // struk
    var R = ag.R[rc];
    if (!R) { var seg2 = rc.split('.')[1]; R = ag.R[rc] = { dn: dn, v: 0, q: 0, on: seg2 === P.onlineCode, ds: {} }; }
    R.v += v; R.q += q; if (dp) R.ds[dp] = 1;
    // penjualan, jabatan
    addD_(ag, 's', dn, v, N);
    addD_(ag, 'j_' + grp + '_s', dn, v, N); addD_(ag, 'j_' + grp + '_q', dn, q, N);
    var sk = 'g' + dn + '|' + grp + '|' + rc; if (!ag.seen[sk]) { ag.seen[sk] = 1; addD_(ag, 'j_' + grp + '_r', dn, 1, N); }
    // 5 strategi
    var hit = 0, rs = T.strat[art], ymdOk;
    if (rs) for (k = 0; k < rs.length; k++) {
      var x = rs[k]; if (x[1] && x[1] !== sid) continue; if (x[2] && ymd < x[2]) continue; if (x[3] && ymd > x[3]) continue; hit |= (1 << x[0]);
    }
    if (T.prot[art]) hit |= 16;
    for (k = 0; k < 5; k++) if (hit & (1 << k)) { addD_(ag, 'p' + k + 's', dn, v, N); addD_(ag, 'p' + k + 'q', dn, q, N); }
    // sales id per hari
    var ek = dn + '|' + emp, sr = ag.sid[ek];
    if (!sr) sr = ag.sid[ek] = [grp, 0, 0, 0, 0, 0];
    sr[1] += v; sr[3] += q; if (hit & 16) { sr[4] += q; sr[5] += v; }
    var rk = 'e' + ek + '|' + rc; if (!ag.seen[rk]) { ag.seen[rk] = 1; sr[2] += 1; }
    if (!emps[emp]) emps[emp] = [en, grp, titleClean_(r[H.ti])]; else if (en) { emps[emp][0] = en; emps[emp][1] = grp; emps[emp][2] = titleClean_(r[H.ti]); }
    // produk berinsentif
    var ri = T.inc[art];
    if (ri !== undefined) {
      var rule = T.incR[ri];
      if (!(rule[10] && ymd < rule[10]) && !(rule[11] && ymd > rule[11])) {
        var ik = dn + '|' + emp + '|' + ri, ir = ag.inc[ik] || (ag.inc[ik] = [0, 0]); ir[0] += q; ir[1] += v; addD_(ag, 'ins', dn, v, N);
      }
    }
    // christmas / sync / norium / discontinue
    var mask = T.xg[art];
    if (mask) for (k = 0; k < 4; k++) if (mask & (1 << k)) {
      addD_(ag, 'x' + k + 's', dn, v, N); addD_(ag, 'x' + k + 'q', dn, q, N);
      var xk = dn + '|' + k + '|' + art, xr = ag.xm[xk] || (ag.xm[xk] = [0, 0]); xr[0] += q; xr[1] += v;
    }
    // UPT per departemen (qty), laku/lambat/mati
    if (dp) { var du = ag.du[dp] || (ag.du[dp] = { q: newArr_(N, 0), r: newArr_(N, 0) }); du.q[dn] += q; }
    if (dn >= P.cut84 && art) ag.a84[art] = (ag.a84[art] || 0) + q;
  }
  return { rows: cntRows, skipped: skipped, noDate: noDate, fix: fixN };
}

// akhir pemrosesan satu sumber: hitung kanal / UPT / segmentasi dari struk, lalu keluarkan partial
function finishAgg_(ag, P) {
  var B = P.B, N = B.nday, rc, R, k, cls, bc, key, srec, one;
  for (rc in ag.R) {
    R = ag.R[rc]; cls = classify_(R.v, R.on, P.projectMin);
    var cn = ['o', 'n', 'p'][cls];       // off/on/project
    addD_(ag, 'c' + cn + 's', R.dn, R.v, N); addD_(ag, 'c' + cn + 'r', R.dn, 1, N);
    addD_(ag, 'ur', R.dn, 1, N); addD_(ag, 'uq', R.dn, R.q, N);
    var qb = R.q <= 0 ? 0 : (R.q >= 5 ? 5 : Math.round(R.q)); addD_(ag, 'b' + qb, R.dn, 1, N);
    bc = segBin_(R.v) * 3 + cls; key = R.dn + '|' + bc; srec = ag.seg[key] || (ag.seg[key] = [0, 0, 0, 0]);
    one = R.q > 0 && R.q <= 1 ? 1 : 0; srec[0]++; srec[1] += R.v; srec[2] += R.q; srec[3] += one;
    for (k in R.ds) { var du = ag.du[k]; if (du) du.r[R.dn] += 1; }
  }
  var out = { d: rndObj_(ag.d), seg: [], sid: [], inc: [], xm: [], a84: {}, du: {} }, a, p;
  for (k in ag.seg) { p = k.split('|'); a = ag.seg[k]; out.seg.push([+p[0], +p[1], a[0], Math.round(a[1]), Math.round(a[2]), a[3]]); }
  for (k in ag.sid) { p = k.split('|'); a = ag.sid[k]; out.sid.push([+p[0], p[1], a[0], Math.round(a[1]), a[2], Math.round(a[3]), Math.round(a[4]), Math.round(a[5])]); }
  for (k in ag.inc) { p = k.split('|'); a = ag.inc[k]; out.inc.push([+p[0], p[1], +p[2], Math.round(a[0]), Math.round(a[1])]); }
  for (k in ag.xm) { p = k.split('|'); a = ag.xm[k]; out.xm.push([+p[0], +p[1], p[2], Math.round(a[0]), Math.round(a[1])]); }
  for (k in ag.a84) if (ag.a84[k] !== 0) out.a84[k] = Math.round(ag.a84[k]);
  for (k in ag.du) { out.du[k] = rndObj_(ag.du[k]); }
  return out;
}

// unit = 'S2:A310' | 'S3:A310' | 'S2:LY'
function unitSid_(P, unit, runId) {
  var p = unit.split(':'), key = p[0], tab = p[1], T = getJson_('tables.json');
  var v = tab === 'LY' ? vals_('S2', 'LAST YEAR') : vals_(key, tab);
  if (!v || v.length < 2) return 'sheet ' + unit + ' tidak ada / kosong (dilewati)';
  var hr = findRow_(v, function (r) { return norm_(r[0]).indexOf('storeid') === 0; }, 5); if (hr < 0) hr = 0;
  var H = hmap_(v[hr], SPEC_SID), miss = ['st', 'emp', 'rc', 'art', 'q', 'v'].filter(function (k) { return H[k] === undefined; });
  if (miss.length) throw new Error('Sheet ' + unit + ': kolom tidak ditemukan: ' + miss.join(', '));
  if (H.en === undefined) H.en = H.emp; if (H.ti === undefined) H.ti = H.emp; if (H.dp === undefined) H.dp = H.pn || H.art; if (H.d === undefined) H.d = H.rc;
  var aggs = {}, emps = {}, rows = v.slice(hr);
  var res = procRows_(rows, H, T, aggs, tab === 'LY' ? '' : tab, P, emps);
  var out = { stores: {}, emps: emps };
  Object.keys(aggs).forEach(function (id) { out.stores[id] = finishAgg_(aggs[id], P); });
  putJson_('p_' + runId + '_' + unit.replace(':', '_') + '.json', out);
  return 'baris ' + res.rows + (res.skipped ? ', dilewati ' + res.skipped : '') + (res.noDate ? ', tanpa tanggal ' + res.noDate : '') + (res.fix ? ', nilai bertitik dikoreksi ' + res.fix : '') + ', toko ' + Object.keys(aggs).length;
}
/* ================= UNIT: MERGE (gabung partial jadi file section) ================= */
function addDense_(dst, src) { var k, i, a, b; for (k in src) { a = dst[k]; b = src[k]; if (!a) { dst[k] = b.slice(); continue; } for (i = 0; i < b.length; i++) a[i] += b[i]; } }
/* rakit daily.json: S1 + Form Responses jadi sumber utama (paling dekat dengan Helios);
   hari yang kosong diisi dari Sales ID (sales + jumlah struk). Hari yang diisi ditandai di o.fl. Traffic tidak diisi. */
function buildDailyFinal_(dly, core, baseYear) {
  var N = CFG.NDAY, out = { lastDn: dly.lastDn, closed: dly.closed || [], stores: {}, filled: 0 }, firstSid = -1, lastSid = -1;
  var cy0 = Math.round((Date.UTC(baseYear + 1, 0, 1) - Date.UTC(baseYear, 0, 1)) / DAYMS);   // hari ke-0 tahun berjalan
  Object.keys(dly.stores).forEach(function (id) {
    var D = dly.stores[id] || {}, C = core[id] || {}, o = {}, n, fl = null;
    ['tg', 'sv', 'trT', 'tr', 'xT', 'x'].forEach(function (k) { o[k] = D[k] || newArr_(N, 0); });
    ['onV', 'onN', 'pjV', 'pjN', 'ofV', 'ofN', 'uN', 'uQ', 'uV'].forEach(function (k) { o[k] = newArr_(N, 0); });
    var has = D.a_has || [], g = function (a, i) { return a ? a[i] : 0; };
    for (n = 0; n < N; n++) {
      // hari kosong di S1/Form -> isi sales & transaksi dari Sales ID (hanya tahun berjalan, tidak mengubah hari yang sudah ada)
      if (n >= cy0 && !(o.sv[n] > 0) && g(C.s, n) > 0) {
        o.sv[n] = g(C.s, n); if (!(o.x[n] > 0) && g(C.ur, n) > 0) o.x[n] = g(C.ur, n);
        if (!fl) fl = newArr_(N, 0); fl[n] = 1; out.filled++;
      }
      if (has[n]) { o.onV[n] = D.a_oR[n]; o.onN[n] = D.a_oS[n]; o.pjV[n] = D.a_pR[n]; o.pjN[n] = D.a_pS[n]; o.ofV[n] = D.a_fR[n]; o.ofN[n] = D.a_fS[n]; }
      else { o.onV[n] = g(C.cns, n); o.onN[n] = g(C.cnr, n); o.pjV[n] = g(C.cps, n); o.pjN[n] = g(C.cpr, n); o.ofV[n] = g(C.cos, n); o.ofN[n] = g(C.cor, n); }
      if (D.a_uX && D.a_uX[n] > 0) { o.uN[n] = D.a_uX[n]; o.uQ[n] = D.a_uQ[n]; o.uV[n] = D.a_uV[n]; }
      else { o.uN[n] = g(C.ur, n); o.uQ[n] = g(C.uq, n); o.uV[n] = g(C.s, n); }
      if (g(C.s, n) !== 0 || g(C.ur, n) > 0) { if (firstSid < 0 || n < firstSid) firstSid = n; if (n > lastSid) lastSid = n; }
    }
    if (fl) o.fl = fl;
    out.stores[id] = o;
  });
  return { out: out, firstSid: firstSid, lastSid: lastSid };
}
function unitMerge_(P, runId, units) {
  var meta = getJson_('master_tmp.json').meta, ids = meta.stores.map(function (s) { return s.id; });
  var core = {}, upt = {}, a84 = {}, emps = {}, sec = { seg: {}, sid: {}, inc: {}, xm: {} }, used = [], counts = { seg: 0, sid: 0, inc: 0, xm: 0 };
  ids.forEach(function (id) { core[id] = {}; upt[id] = {}; sec.seg[id] = []; sec.sid[id] = []; sec.inc[id] = []; sec.xm[id] = []; });
  units.forEach(function (u) {
    if (u.indexOf('S2:') !== 0 && u.indexOf('S3:') !== 0) return;
    var nm = 'p_' + runId + '_' + u.replace(':', '_') + '.json', part = getJson_(nm);
    if (!part) return; used.push(nm);
    var k; for (k in part.emps) { if (!emps[k] || part.emps[k][0]) emps[k] = part.emps[k]; }
    ids.forEach(function (id) {
      var s = part.stores[id]; if (!s) return;
      addDense_(core[id], s.d);
      var dk; for (dk in s.du) { var U = upt[id][dk] || (upt[id][dk] = { q: newArr_(CFG.NDAY, 0), r: newArr_(CFG.NDAY, 0) }); addDense_(U, s.du[dk]); }
      ['seg', 'sid', 'inc', 'xm'].forEach(function (f) { if (s[f].length) { sec[f][id].push(JSON.stringify(s[f]).slice(1, -1)); counts[f] += s[f].length; } });
      var ak; a84[id] = a84[id] || {}; for (ak in s.a84) a84[id][ak] = (a84[id][ak] || 0) + s.a84[ak];
    });
  });
  var asObj = function (f) { return '{' + ids.map(function (id) { return JSON.stringify(id) + ':[' + sec[f][id].join(',') + ']'; }).join(',') + '}'; };
  // --- daily final: arsip dipakai bila ada, selain itu dari Sales ID
  var dly = getJson_('daily_tmp.json'), fin = buildDailyFinal_(dly, core, P.baseYear), out = fin.out, firstSid = fin.firstSid, lastSid = fin.lastSid;
  putJson_('daily.json', out);
  putStr_('core.json', JSON.stringify({ stores: core }));
  putStr_('upt.json', JSON.stringify({ stores: upt }));
  putStr_('seg.json', '{"edges":' + JSON.stringify(SEG_EDGES) + ',"stores":' + asObj('seg') + '}');
  putStr_('sid.json', '{"emps":' + JSON.stringify(emps) + ',"stores":' + asObj('sid') + '}');
  // --- insentif & xm
  var tmp = getJson_('master_tmp.json'), xn = getJson_('xnames.json') || {}, T = getJson_('tables.json');
  putStr_('inc.json', '{"rules":' + JSON.stringify(tmp.incR) + ',"adhoc":' + JSON.stringify(tmp.adhoc) + ',"stores":' + asObj('inc') + '}');
  var seen = {}; ids.forEach(function (id) { sec.xm[id].forEach(function (chunk) { JSON.parse('[' + chunk + ']').forEach(function (r) { seen[r[2]] = 1; }); }); });
  var names = {}; Object.keys(seen).forEach(function (a) { names[a] = [xn[a] || a, T.batch[a] || '']; });
  putStr_('xm.json', '{"names":' + JSON.stringify(names) + ',"stores":' + asObj('xm') + '}');
  putJson_('a84.json', a84);
  P.firstSid = firstSid; P.lastSid = lastSid;
  used.forEach(delFile_);
  return 'seg ' + counts.seg + ', sid ' + counts.sid + ', inc ' + counts.inc + ', xm ' + counts.xm + ', hari diisi dari Sales ID ' + out.filled + ', hari Sales ID ' + firstSid + '-' + lastSid + ', karyawan ' + Object.keys(emps).length;
}

/* ================= UNIT: INVENTORY ================= */
function unitInv_(P, meta) {
  var ids = meta.stores.map(function (s) { return s.id; }), idx = {}, a84 = getJson_('a84.json') || {};
  ids.forEach(function (id, i) { idx[id] = i; });
  var sh = sheet_('S6', 'zmb52'); if (!sh) throw new Error('Sheet zmb52 tidak ada');
  var lr = sh.getLastRow(), lc = Math.min(sh.getLastColumn(), 14), hdr = sh.getRange(1, 1, 1, lc).getValues()[0];
  var H = hmap_(hdr, { art: ['article'], ds: ['articledescription'], site: ['site'], q: ['stokqty'], sl: ['storagelocation'], dp: ['dept'], pr: ['price'], tv: ['totalvalue'] });
  if (H.art === undefined || H.site === undefined || H.q === undefined || H.tv === undefined) throw new Error('zmb52: kolom Article/Site/Stok Qty/Total Value tidak lengkap');
  var st = {}, dept = {}, byArt = {}, noMaster = {}, minusList = [], skuSet = {}, rowsN = 0, CH = 40000, r0, i, r;
  ids.forEach(function (id) { st[id] = { sloc: {}, minus: [0, 0, 0], sku: 0, qty: 0, val: 0, noM: [0, 0, 0] }; skuSet[id] = {}; });
  var rate = function (id, art) { return (a84[id] && a84[id][art] > 0 ? a84[id][art] : 0) / CFG.SOLD_DAYS * 30; };
  for (r0 = 2; r0 <= lr; r0 += CH) {
    var n = Math.min(CH, lr - r0 + 1), rows = sh.getRange(r0, 1, n, lc).getValues();
    for (i = 0; i < n; i++) {
      r = rows[i]; var site = String(r[H.site] || '').trim().toUpperCase(); if (!st[site]) continue;
      var art = artId_(r[H.art]); if (!art) continue; rowsN++;
      var q = num_(r[H.q]), v = num_(r[H.tv]), sl = String(r[H.sl] == null ? '' : r[H.sl]).trim(), dp = String(r[H.dp] || '').trim().toUpperCase(), S = st[site];
      var sc = S.sloc[sl] || (S.sloc[sl] = [0, 0, 0]); sc[0]++; sc[1] += q; sc[2] += v;
      S.qty += q; S.val += v; if (!skuSet[site][art]) { skuSet[site][art] = 1; S.sku++; }
      var dk = dp || '(TIDAK ADA DI MASTER)', DD = dept[dk] || (dept[dk] = {}), dd = DD[site] || (DD[site] = [0, 0, 0]); dd[0]++; dd[1] += q; dd[2] += v;
      if (q < 0) { S.minus[0]++; S.minus[1] += q; S.minus[2] += v; minusList.push([site, art, String(r[H.ds] || ''), dp, sl, q, v]); }
      if (!dp) { S.noM[0]++; S.noM[1] += q; S.noM[2] += v; var nm = noMaster[art] || (noMaster[art] = [String(r[H.ds] || ''), 0, 0, 0, 0]); nm[1]++; nm[2] += q; nm[3] += v; nm[4] += (a84[site] && a84[site][art]) || 0; }
      if (sl === '1000' && q > 0) { var A = byArt[art] || (byArt[art] = { d: String(r[H.ds] || ''), dp: dp, p: q ? v / q : 0, s: {} }); A.s[site] = [q, v]; }
    }
  }
  // klasifikasi laku / sedang / lambat / mati (sloc 1000)
  var cls = {}, matiList = [], proposals = [];
  ids.forEach(function (id) { cls[id] = { laku: [0, 0, 0], sedang: [0, 0, 0], lambat: [0, 0, 0], mati: [0, 0, 0] }; });
  Object.keys(byArt).forEach(function (art) {
    var A = byArt[art], donors = [], recv = [], s;
    for (s in A.s) {
      var q = A.s[s][0], v = A.s[s][1], rt = rate(s, art), c, k;
      if (rt <= 0) c = 'mati'; else { var cov = q / rt; c = cov <= 2 ? 'laku' : (cov > 6 ? 'lambat' : 'sedang'); }
      k = cls[s][c]; k[0]++; k[1] += q; k[2] += v;
      if (c === 'mati' && v > 0) matiList.push([s, art, A.d, A.dp, q, v]);
      if (c === 'mati') donors.push({ s: s, ex: q }); else if (c === 'lambat') { var keep = Math.ceil(rt * 3); if (q > keep) donors.push({ s: s, ex: q - keep }); }
      else if (c === 'laku') { var need = Math.ceil(rt * 3) - q; if (need > 0) recv.push({ s: s, nd: need, rt: rt }); }
    }
    // toko yang tidak punya stok tetapi menjual artikel ini juga penerima
    ids.forEach(function (s) { if (!A.s[s]) { var rt2 = rate(s, art); if (rt2 > 0) recv.push({ s: s, nd: Math.ceil(rt2 * 3), rt: rt2 }); } });
    if (!donors.length || !recv.length) return;
    donors.sort(function (a, b) { return b.ex - a.ex; }); recv.sort(function (a, b) { return b.nd - a.nd; });
    var di = 0, ri = 0;
    while (di < donors.length && ri < recv.length) {
      var m = Math.min(donors[di].ex, recv[ri].nd); if (m <= 0) break;
      if (m * A.p >= 300000) proposals.push([art, A.d, A.dp, donors[di].s, A.s[donors[di].s][0], recv[ri].s, (A.s[recv[ri].s] || [0])[0], Math.round(recv[ri].rt * 10) / 10, m, Math.round(m * A.p)]);
      donors[di].ex -= m; recv[ri].nd -= m; if (donors[di].ex <= 0) di++; if (recv[ri].nd <= 0) ri++;
    }
  });
  proposals.sort(function (a, b) { return b[9] - a[9]; }); matiList.sort(function (a, b) { return b[5] - a[5]; }); minusList.sort(function (a, b) { return a[6] - b[6]; });
  var nmList = Object.keys(noMaster).map(function (a) { var x = noMaster[a]; return [a, x[0], x[1], x[2], Math.round(x[3]), x[4]]; }).sort(function (a, b) { return b[5] - a[5] || b[4] - a[4]; });
  // sumber lain: sheet ringkasan, penjualan YTD, discontinue
  var sv = vals_('S6', 'Store Area7') || [], info = {};
  var hr = findRow_(sv, function (r) { return norm_(r[0]) === 'site'; }, 5);
  if (hr >= 0) { var HS = hmap_(sv[hr], { id: ['site'], lu: ['luasan'], av: ['avgsales'], mos: ['mos'] }); for (i = hr + 1; i < sv.length; i++) { var id = String(sv[i][HS.id] || '').trim().toUpperCase(); if (st[id]) info[id] = { luas: num_(sv[i][HS.lu]), avg: num_(sv[i][HS.av]), mos: num_(sv[i][HS.mos]) }; } }
  var sl2 = vals_('S6', 'Sales') || [], ytd = {};
  for (i = 1; i < sl2.length; i++) { var sid = String(sl2[i][0] || '').trim().toUpperCase(); if (st[sid]) ytd[sid] = num_(sl2[i][4]); }
  var disc = { stores: {}, batch: {} }, dv = vals_('S6', 'Discontinue') || [];
  if (dv.length > 1) {
    var hd = dv[0], c0 = -1; for (i = 0; i < hd.length; i++) if (String(hd[i]).trim().toUpperCase() === ids[0]) { c0 = i; break; }
    if (c0 >= 0) {
      var c1 = -1; for (i = c0 + ids.length; i < hd.length; i++) if (String(hd[i]).trim().toUpperCase() === ids[0]) { c1 = i; break; }
      for (i = 1; i < dv.length; i++) {
        var row = dv[i]; var bt = String(row[0] || '').trim(); if (!bt) continue; bt = 'Batch ' + (+(bt.match(/\d+/) || [0])[0]);
        var B2 = disc.batch[bt] || (disc.batch[bt] = {});
        for (var j = 0; j < ids.length; j++) {
          var qq = num_(row[c0 + j]); if (!qq) continue; var vv = c1 >= 0 ? num_(row[c1 + j]) : qq * num_(row[6]);
          var X = B2[ids[j]] || (B2[ids[j]] = [0, 0, 0]); X[0]++; X[1] += qq; X[2] += vv;
        }
      }
    }
  }
  var out = {
    asof: Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HH:mm'), soldDays: CFG.SOLD_DAYS, rows: rowsN,
    stores: ids.map(function (id) {
      var S = st[id], o = info[id] || {}, c = cls[id];
      var avg = o.avg || (ytd[id] ? ytd[id] / Math.max(1, P.monthsDone) : 0);
      return { id: id, sku: S.sku, qty: Math.round(S.qty), val: Math.round(S.val), avg: Math.round(avg), mos: avg ? S.val / avg : 0, luas: o.luas || 0, ytd: Math.round(ytd[id] || 0),
        sloc: S.sloc, minus: [S.minus[0], Math.round(S.minus[1]), Math.round(S.minus[2])], noM: [S.noM[0], Math.round(S.noM[1]), Math.round(S.noM[2])],
        cls: { laku: c.laku.map(Math.round), sedang: c.sedang.map(Math.round), lambat: c.lambat.map(Math.round), mati: c.mati.map(Math.round) } };
    }),
    dept: Object.keys(dept).sort().map(function (k) { return [k, ids.map(function (id) { var x = dept[k][id]; return x ? [x[0], Math.round(x[1]), Math.round(x[2])] : [0, 0, 0]; })]; }),
    minusList: minusList.slice(0, 300), matiList: matiList.slice(0, 300), noMaster: nmList.slice(0, 300), noMasterN: nmList.length,
    proposals: proposals.slice(0, 400), proposalN: proposals.length, proposalVal: Math.round(proposals.reduce(function (a, b) { return a + b[9]; }, 0)),
    disc: disc
  };
  putJson_('inv.json', out);
  return 'baris stok ' + rowsN + ', usulan oper ' + proposals.length + ', tidak ada di master ' + nmList.length;
}
/* ================= UNIT: FOTO ================= */
function unitPhotos_(P) {
  var tmp = getJson_('master_tmp.json'), cur = getJson_('photos_src.json') || {}, stamp = getJson_('photos_stamp.json') || {}, n = 0, fail = 0, t0 = Date.now();
  (tmp.fotos || []).forEach(function (f) {
    if (Date.now() - t0 > 150000) return;
    if (cur[f[0]] && stamp[f[0]] === f[2]) return;
    try {
      var blob = DriveApp.getFileById(f[1]).getThumbnail(); if (!blob) { fail++; return; }
      cur[f[0]] = 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes()); stamp[f[0]] = f[2]; n++;
    } catch (e) { fail++; }
  });
  putJson_('photos_src.json', cur); putJson_('photos_stamp.json', stamp);
  return 'foto baru ' + n + (fail ? ', gagal ' + fail : '') + ', total ' + Object.keys(cur).length;
}

/* ================= UNIT: FINAL (meta.json) ================= */
function unitFinal_(P) {
  var tmp = getJson_('master_tmp.json'), meta = tmp.meta, dl = getJson_('daily.json'), dp = getJson_('dept.json');
  meta.v = 1; meta.built = Utilities.formatDate(new Date(), CFG.TZ, "yyyy-MM-dd'T'HH:mm:ss"); meta.baseYear = P.baseYear; meta.nday = CFG.NDAY;
  meta.lastDn = dl.lastDn; meta.closed = dl.closed || []; meta.firstSid = P.firstSid; meta.lastSid = P.lastSid;
  meta.zones = dp.zones; meta.depts = dp.depts; meta.segEdges = SEG_EDGES; meta.strat = STRAT; meta.xg = XG; meta.groups = GROUPS;
  meta.onlineCode = P.onlineCode; meta.projectMin = P.projectMin;
  putJson_('meta.json', meta);
  delFile_('master_tmp.json'); delFile_('daily_tmp.json');
  return 'meta.json ditulis (' + meta.built + ')';
}

/* ================= ORKESTRASI REBUILD ================= */
function getState_() { var s = PropertiesService.getScriptProperties().getProperty('A7_STATE'); return s ? JSON.parse(s) : null; }
function setState_(s) { PropertiesService.getScriptProperties().setProperty('A7_STATE', JSON.stringify(s)); }
function nowIso_() { return Utilities.formatDate(new Date(), CFG.TZ, "yyyy-MM-dd'T'HH:mm:ss"); }
function rebuildStatus() {
  var s = getState_(); if (!s) return { status: 'none' };
  return { run: s.run, status: s.status, i: s.i, n: s.q.length, cur: s.q[s.i] || null, log: s.log.slice(-60), started: s.started, finished: s.finished || null, warn: s.warn || [] };
}
function startRebuild() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(10000)) return rebuildStatus();
  try {
    var cur = getState_();
    if (cur && cur.status === 'running' && (Date.now() - new Date(cur.started.replace(' ', 'T')).getTime()) < 40 * 60000) return rebuildStatus();
    var set = getSettings(), today = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd').split('-').map(Number);
    var baseYear = today[0] - 1, B = { ms: Date.UTC(baseYear, 0, 1), nday: CFG.NDAY };
    var todayDn = Math.round((Date.UTC(today[0], today[1] - 1, today[2]) - B.ms) / DAYMS);
    var s = { run: Utilities.formatDate(new Date(), CFG.TZ, 'yyyyMMddHHmmss'), status: 'running', i: 0, q: ['master'], log: [], warn: [], started: nowIso_(),
      P: { baseYear: baseYear, cut84: todayDn - CFG.SOLD_DAYS + 1, projectMin: +set.projectMin || 10000000, onlineCode: String(set.onlineCode || '78'), monthsDone: Math.max(1, today[1] - 1), firstSid: -1, lastSid: -1 } };
    setState_(s);
  } finally { lock.releaseLock(); }
  return rebuildStep();
}
function continueRebuild() { var s = getState_(); if (!s || s.status !== 'running') return rebuildStatus(); return rebuildStep(); }

function runUnit_(u, s) {
  var P = s.P; P.B = baseInfo_(P);
  var meta = (u === 'master') ? null : getJson_('master_tmp.json').meta, msg;
  if (u === 'master') {
    msg = unitMaster_(P);
    var ids = getJson_('master_tmp.json').meta.stores.map(function (x) { return x.id; });
    s.q = ['master', 'daily', 'dept'].concat(ids.map(function (id) { return 'S2:' + id; })).concat(ids.map(function (id) { return 'S3:' + id; })).concat(['S2:LY', 'merge', 'inv', 'photos', 'final']);
  }
  else if (u === 'daily') msg = unitDaily_(P, meta);
  else if (u === 'dept') msg = unitDept_(P, meta);
  else if (u === 'merge') msg = unitMerge_(P, s.run, s.q);
  else if (u === 'inv') msg = unitInv_(P, meta);
  else if (u === 'photos') msg = unitPhotos_(P);
  else if (u === 'final') msg = unitFinal_(P);
  else msg = unitSid_(P, u, s.run);
  delete P.B;
  return msg;
}
var CRITICAL_ = { master: 1, daily: 1, dept: 1, merge: 1, final: 1 };
function rebuildStep() {
  var lock = LockService.getScriptLock(); if (!lock.tryLock(5000)) return rebuildStatus();
  try {
    var s = getState_(); if (!s || s.status !== 'running') return rebuildStatus();
    var t0 = Date.now();
    while (s.i < s.q.length && Date.now() - t0 < CFG.BUDGET) {
      var u = s.q[s.i], ts = Date.now();
      try {
        var msg = runUnit_(u, s);
        s.log.push((u + ': ' + msg + ' (' + Math.round((Date.now() - ts) / 1000) + ' dtk)').slice(0, 170)); if (s.log.length > 45) s.log = s.log.slice(-45);
      } catch (e) {
        s.log.push((u + ': GAGAL - ' + (e && e.message ? e.message : e)).slice(0, 170));
        if (CRITICAL_[u] || u === 'inv') { if (CRITICAL_[u]) { s.status = 'error'; s.finished = nowIso_(); setState_(s); return rebuildStatus(); } s.warn.push((u + ': ' + e.message).slice(0, 170)); }
        else s.warn.push((u + ': ' + e.message).slice(0, 170));
      }
      s.i++; setState_(s);
    }
    if (s.i >= s.q.length) { s.status = s.warn.length ? 'done_warn' : 'done'; s.finished = nowIso_(); setState_(s); }
    return rebuildStatus();
  } finally { lock.releaseLock(); }
}

/* ================= TRIGGER ================= */
function installTriggers() {
  ScriptApp.getProjectTriggers().forEach(function (t) { var h = t.getHandlerFunction(); if (h === 'dailyRebuild' || h === 'hourlyRefresh') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('dailyRebuild').timeBased().everyDays(1).atHour(CFG.TRIGGER_HOUR).create();
  ScriptApp.newTrigger('hourlyRefresh').timeBased().everyHours(1).create();
  return 'Jadwal terpasang: rangkum penuh jam ' + CFG.TRIGGER_HOUR + ':00 + data harian tiap 1 jam (' + CFG.TZ + ')';
}
/* refresh ringan tiap jam: baca ulang S1 (sheet bulanan + Form + arsip) lalu rakit ulang daily.json
   memakai core.json dari rangkum penuh terakhir. Sales ID & bagian lain tetap dari rangkum penuh. */
function hourlyRefresh() {
  // data kartu besar & Traffic/Trx/Basket/Conversion (sama dengan dashboard Performa Sales Area 7) - selalu diperbarui lebih dulu
  try { hxGet(true); } catch (e) { Logger.log('Helios gagal: ' + e); }
  var lock = LockService.getScriptLock(); if (!lock.tryLock(20000)) return 'sibuk, dilewati';
  try {
    var st = getState_();
    // status 'running' yang macet > 40 menit dianggap basi (sebelumnya membuat refresh per jam dilewati selamanya)
    if (st && st.status === 'running' && (Date.now() - new Date(String(st.started).replace(' ', 'T')).getTime()) < 40 * 60000) return 'rangkum penuh sedang berjalan, dilewati';
    var meta = getJson_('meta.json'), core = getJson_('core.json');
    if (!meta || !core) return 'belum ada rangkuman penuh - jalankan rebuild dulu';
    var P = { baseYear: meta.baseYear }; P.B = baseInfo_(P);
    var msg = unitDaily_(P, meta);
    var dly = getJson_('daily_tmp.json'), fin = buildDailyFinal_(dly, core.stores, meta.baseYear);
    putJson_('daily.json', fin.out);
    meta.lastDn = fin.out.lastDn; meta.closed = fin.out.closed || []; meta.dailyBuilt = nowIso_();
    putJson_('meta.json', meta); delFile_('daily_tmp.json');
    return 'ok - ' + msg + ', hari diisi dari Sales ID ' + fin.out.filled;
  } finally { lock.releaseLock(); }
}
function getBuilt() { var m = getJson_('meta.json'); return m ? { built: m.built || '', dailyBuilt: m.dailyBuilt || '', hx: CacheService.getScriptCache().get('hx:u') || '' } : null; }
function dailyRebuild() { startRebuild(); scheduleContinue_(); }
function continueTrigger() {
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'continueTrigger') ScriptApp.deleteTrigger(t); });
  continueRebuild(); scheduleContinue_();
}
function scheduleContinue_() {
  var s = getState_(); if (!s || s.status !== 'running') return;
  ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getHandlerFunction() === 'continueTrigger') ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('continueTrigger').timeBased().after(60 * 1000).create();
}
function triggerInfo() {
  var tr = ScriptApp.getProjectTriggers();
  var d = tr.filter(function (x) { return x.getHandlerFunction() === 'dailyRebuild'; }), h = tr.filter(function (x) { return x.getHandlerFunction() === 'hourlyRefresh'; });
  return { daily: d.length > 0, hourly: h.length > 0, hour: CFG.TRIGGER_HOUR };
}
/* ================= ANALISA PASAR: cuaca (Open-Meteo) + berita (Google News RSS) ================= */
var CITY_XY = { 'JAKARTA SELATAN': [-6.2615, 106.8106], 'KOTA DEPOK': [-6.4025, 106.7942], 'DEPOK': [-6.4025, 106.7942], 'JAKARTA PUSAT': [-6.1862, 106.8341], 'JAKARTA BARAT': [-6.1683, 106.7588], 'JAKARTA TIMUR': [-6.2250, 106.9004], 'JAKARTA UTARA': [-6.1384, 106.8638], 'TANGERANG': [-6.1783, 106.6319], 'TANGERANG SELATAN': [-6.2886, 106.7179], 'BEKASI': [-6.2383, 106.9756], 'BOGOR': [-6.5950, 106.8166] };
var NEWS_TAGS = [
  ['cuaca', /hujan|banjir|cuaca|angin kencang|badai|longsor|genangan/i],
  ['mobilitas', /macet|demo|unjuk rasa|kecelakaan|jalan ditutup|ambles|rekayasa lalu lintas|kerusuhan|bencana/i],
  ['makro', /inflasi|suku bunga|bi-rate|bi rate|kurs|rupiah|daya beli|konsumsi|phk|harga bbm|ekonomi|pertumbuhan|upah/i],
  ['ritel', /ritel|mal |mall|pusat perbelanjaan|diskon|promo|harbolnas|belanja|pasar/i]
];
function tagNews_(t) { for (var i = 0; i < NEWS_TAGS.length; i++) if (NEWS_TAGS[i][1].test(t)) return NEWS_TAGS[i][0]; return 'umum'; }
function newsFetch_(q, limit) {
  var url = 'https://news.google.com/rss/search?q=' + encodeURIComponent(q + ' when:7d') + '&hl=id&gl=ID&ceid=ID:id', out = [];
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true, followRedirects: true });
    if (res.getResponseCode() !== 200) return out;
    var doc = XmlService.parse(res.getContentText()), items = doc.getRootElement().getChild('channel').getChildren('item');
    for (var i = 0; i < items.length && out.length < limit; i++) {
      var it = items[i], title = it.getChildText('title') || '', src = it.getChild('source') ? it.getChild('source').getText() : '', d = it.getChildText('pubDate') || '';
      var dd = d ? Utilities.formatDate(new Date(d), CFG.TZ, 'yyyy-MM-dd') : '';
      if (src && title.lastIndexOf(' - ' + src) > 0) title = title.slice(0, title.lastIndexOf(' - ' + src));
      out.push({ t: title, s: src, d: dd, u: it.getChildText('link') || '', g: tagNews_(title) });
    }
  } catch (e) { }
  return out;
}
function weatherFetch_(xy) {
  var url = 'https://api.open-meteo.com/v1/forecast?latitude=' + xy[0] + '&longitude=' + xy[1] + '&daily=precipitation_sum,precipitation_probability_max,temperature_2m_max&past_days=31&forecast_days=7&timezone=Asia%2FJakarta';
  try {
    var res = UrlFetchApp.fetch(url, { muteHttpExceptions: true });
    if (res.getResponseCode() !== 200) return null;
    var j = JSON.parse(res.getContentText()).daily;
    return { t: j.time, r: j.precipitation_sum, p: j.precipitation_probability_max, c: j.temperature_2m_max };
  } catch (e) { return null; }
}
// cities: ['Jakarta Selatan','Kota Depok']; hasil di-cache 1 jam
function getMarket(cities, force) {
  var cache = CacheService.getScriptCache(), out = { at: nowIso_(), cities: {}, macro: [], errors: [] }, i;
  (cities || []).forEach(function (c) {
    var key = 'mk_' + norm_(c), hit = force ? null : cache.get(key);
    if (hit) { out.cities[c] = JSON.parse(hit); return; }
    var xy = CITY_XY[String(c).toUpperCase()] || CITY_XY['JAKARTA SELATAN'];
    var w = weatherFetch_(xy), nws = newsFetch_(c + ' (banjir OR macet OR hujan OR demo OR cuaca)', 8);
    if (!w) out.errors.push('cuaca ' + c + ' tidak merespons');
    if (!nws.length) out.errors.push('berita ' + c + ' kosong / tidak merespons');
    var o = { w: w, news: nws }; out.cities[c] = o;
    try { cache.put(key, JSON.stringify(o), 3600); } catch (e) { }
  });
  var mk = force ? null : cache.get('mk_macro');
  if (mk) out.macro = JSON.parse(mk);
  else {
    out.macro = newsFetch_('ekonomi Indonesia daya beli ritel inflasi', 6).concat(newsFetch_('kurs rupiah harga BBM suku bunga BI', 5));
    try { cache.put('mk_macro', JSON.stringify(out.macro), 3600); } catch (e) { }
    if (!out.macro.length) out.errors.push('berita makro kosong / tidak merespons');
  }
  return out;
}
// cari koordinat toko dari nama (opsional; hasil bisa disunting di Setting)
function geocodeStores(items) {
  var res = {};
  (items || []).forEach(function (it) {
    try {
      var r = Maps.newGeocoder().setRegion('id').geocode(it.q);
      if (r && r.results && r.results.length) { var l = r.results[0].geometry.location; res[it.id] = [Math.round(l.lat * 1e6) / 1e6, Math.round(l.lng * 1e6) / 1e6]; }
    } catch (e) { }
  });
  return res;
}
