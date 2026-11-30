/* =====================================================================
   DIAGNOSTIK - tempel sebagai file baru (Diagnostik.gs) di project Apps Script.
   Jalankan dari editor, lihat hasilnya di Lihat > Log eksekusi.
   Tidak mengubah data apa pun (hanya membaca cache JSON + sheet).
   ===================================================================== */

function dnToYmdStr_(dn, baseYear) {
  var d = new Date(Date.UTC(baseYear, 0, 1) + dn * DAYMS);
  return d.getUTCFullYear() + '-' + pad2_(d.getUTCMonth() + 1) + '-' + pad2_(d.getUTCDate());
}
function ymdToDn_(y, m, d, baseYear) {
  return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(baseYear, 0, 1)) / DAYMS);
}

/* 1) Total yang dipakai dashboard untuk periode tertentu.
      Bandingkan angkanya dengan Helios (Sales, Trx, Traffic) untuk periode yang sama.
      Ubah tanggal di bawah bila perlu. */
function cekSalesHelios() {
  var Y = 2026, M = 11, D1 = 1, D2 = 26;   // ubah D2 sesuai tanggal terakhir di Helios
  var dly = getJson_('daily.json'), meta = getJson_('meta.json');
  if (!dly) { Logger.log('daily.json belum ada - jalankan rebuild dulu'); return; }
  var baseYear = (meta && meta.baseYear) || (Y - 1);
  var a = ymdToDn_(Y, M, D1, baseYear), b = ymdToDn_(Y, M, D2, baseYear);
  var tot = { sv: 0, tg: 0, tr: 0, x: 0 }, rows = [], noData = [];
  Object.keys(dly.stores).sort().forEach(function (id) {
    var S = dly.stores[id], o = { sv: 0, tg: 0, tr: 0, x: 0 }, days = 0, i;
    for (i = a; i <= b; i++) {
      var v = S.sv ? S.sv[i] : 0; if (v > 0) days++;
      o.sv += v; o.tg += S.tg ? S.tg[i] : 0; o.tr += S.tr ? S.tr[i] : 0; o.x += S.x ? S.x[i] : 0;
    }
    if (days < (b - a + 1)) noData.push(id + ' (' + days + '/' + (b - a + 1) + ' hari ada sales)');
    ['sv', 'tg', 'tr', 'x'].forEach(function (k) { tot[k] += o[k]; });
    rows.push(id + '\tsales ' + Math.round(o.sv) + '\ttarget ' + Math.round(o.tg) + '\ttraffic ' + o.tr + '\ttrx ' + o.x);
  });
  Logger.log('PERIODE ' + dnToYmdStr_(a, baseYear) + ' s/d ' + dnToYmdStr_(b, baseYear));
  Logger.log('TOTAL AREA  sales=' + Math.round(tot.sv) + '  target=' + Math.round(tot.tg) + '  ach=' + (tot.tg ? (tot.sv / tot.tg * 100).toFixed(2) : '-') + '%');
  Logger.log('            traffic=' + tot.tr + '  trx=' + tot.x + '  conv=' + (tot.tr ? (tot.x / tot.tr * 100).toFixed(2) : '-') + '%  basket=' + (tot.x ? Math.round(tot.sv / tot.x) : '-'));
  Logger.log('--- per toko ---\n' + rows.join('\n'));
  if (noData.length) Logger.log('--- toko dengan hari kosong (kemungkinan selisih dgn Helios) ---\n' + noData.join('\n'));
  // sumber hari kosong diisi dari Form Responses 1 (input manual), bukan Helios:
  Logger.log('CATATAN: hari yang kosong di sheet bulanan S1 diisi dari "Form Responses 1" (input manual). Jika ada selisih dgn Helios, cek hari-hari tsb.');
}

/* 2) Cek isi sheet LAST YEAR (S2): berapa baris terbaca, per bulan 2025, dan
      berapa % dari sales harian (S1) tahun lalu yang tertutup. vs LY berbasis struk
      baru dianggap valid bila tertutup >= 90% per hari-toko. */
function cekLastYear() {
  var meta = getJson_('meta.json'), baseYear = (meta && meta.baseYear) || 2025;
  var sh = sheet_('S2', 'LAST YEAR');
  if (!sh) { Logger.log('Sheet LAST YEAR TIDAK ditemukan di S2 (' + CFG.IDS.S2 + ')'); return; }
  Logger.log('Sheet LAST YEAR: ' + sh.getLastRow() + ' baris x ' + sh.getLastColumn() + ' kolom (batas Google Sheets 10 juta sel)');
  var core = getJson_('core.json'), dly = getJson_('daily.json');
  if (!core || !dly) { Logger.log('core.json / daily.json belum ada - jalankan rebuild dulu'); return; }
  var perM = {}, m, id, i;
  for (m = 1; m <= 12; m++) perM[m] = { sid: 0, helios: 0, hariOk: 0, hariToko: 0 };
  Object.keys(dly.stores).forEach(function (id) {
    var S = dly.stores[id], C = (core.stores[id] || {}).s;
    for (var dn = 0; dn < 365; dn++) {
      var s1 = S.sv ? S.sv[dn] : 0; if (!(s1 > 0)) continue;
      var mm = new Date(Date.UTC(baseYear, 0, 1) + dn * DAYMS).getUTCMonth() + 1, c = C ? C[dn] : 0;
      perM[mm].helios += s1; perM[mm].sid += c; perM[mm].hariToko++; if (c >= 0.9 * s1) perM[mm].hariOk++;
    }
  });
  Logger.log('Bulan ' + baseYear + ' | sales S1 (Helios) | sales dari LAST YEAR + Sales ID | tertutup | hari-toko lolos >=90%');
  for (m = 1; m <= 12; m++) {
    var x = perM[m]; if (!x.helios) continue;
    Logger.log(('0' + m).slice(-2) + ' | ' + Math.round(x.helios) + ' | ' + Math.round(x.sid) + ' | ' + (x.sid / x.helios * 100).toFixed(1) + '% | ' + x.hariOk + '/' + x.hariToko);
  }
  Logger.log('Jika bulan Oktober-Desember tertutup < 90%, vs LY akan n/a. Penyebab umum: baris LAST YEAR terpotong / kolom Receive Date tidak terbaca / toko tidak ada di sheet.');
}

/* 3) Sales harian per toko untuk 5 hari terakhir (mencari hari yang kosong atau baru terisi sebagian).
      Bandingkan dengan Helios per toko/hari. Tanda * = hari kosong di S1/Form yang diisi dari Sales ID. */
function cekHariTerakhir() {
  var Y = 2026, M = 11, D2 = 26, N = 5;
  var dly = getJson_('daily.json'), meta = getJson_('meta.json'), core = getJson_('core.json');
  if (!dly || !meta) { Logger.log('daily.json belum ada - jalankan rebuild dulu'); return; }
  var baseYear = meta.baseYear, b = ymdToDn_(Y, M, D2, baseYear), a = b - N + 1, i, tot = [];
  for (i = 0; i < N; i++) tot.push(0);
  var head = ['toko'];
  for (i = a; i <= b; i++) head.push(dnToYmdStr_(i, baseYear).slice(5));
  Logger.log(head.join('\t'));
  (meta.stores ? meta.stores.map(function (s) { return s.id || s; }) : Object.keys(dly.stores)).forEach(function (id) {
    var S = dly.stores[id]; if (!S) return;
    var row = [id], C = core && core.stores[id] ? core.stores[id].s : null;
    for (i = a; i <= b; i++) {
      var v = S.sv ? S.sv[i] : 0, f = S.fl && S.fl[i] ? '*' : '', c = C ? C[i] : 0;
      row.push(Math.round(v / 1e6) + 'jt' + f + (c ? ' (SID ' + Math.round(c / 1e6) + ')' : ''));
      tot[i - a] += v;
    }
    Logger.log(row.join('\t'));
  });
  Logger.log('TOTAL AREA per hari (jt): ' + tot.map(function (x) { return Math.round(x / 1e6); }).join(' | '));
  Logger.log('Cari toko yang angka hari terakhirnya jauh lebih kecil dari hari-hari sebelumnya: kemungkinan baru terisi sebagian. SID = nilai dari Sales ID bila ada.');
}
