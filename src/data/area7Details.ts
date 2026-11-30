import {
  AREA7_STORES,
  PERIOD_SCALE,
  SALES_ID_TEAM,
  STRATEGY_COLORS,
  STRATEGY_NAMES,
  formatNumber,
  formatRp,
  type CustomDateRange,
  type PeriodKey,
  type RoleCode,
  type StoreRecord,
} from './area7Data';
import {
  getLiveCityMonthlyAch,
  getLiveDuniaModel,
  getLiveEmpDailySeries,
  getLiveForecastSummary,
  getLiveIncModel,
  getLiveInvModel,
  getLiveMetricDailySeries,
  getLivePeriodStorePerf,
  getLiveSalesIdModel,
  getLiveSegModel,
  getLiveStoreMonthlyAch,
  getLiveStratModel,
  getLiveUptModel,
  getLiveXmasModel,
} from './gasAdapter';

// Deterministic pseudo-random helper seeded by string
export function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export const MONTHS_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
] as const;

export const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
] as const;

// ---------------------------------------------------------------------------
// 3 DUNIA & DEPARTEMEN
// ---------------------------------------------------------------------------
export type DuniaZoneId = 'HL' | 'HB' | 'HI';

export interface DuniaZoneDef {
  id: DuniaZoneId;
  name: string;
  icon: string;
  share: number;
  color: string;
}

export const DUNIA_ZONES: DuniaZoneDef[] = [
  {id: 'HL', name: 'Home Living', icon: '🛋️', share: 42.5, color: '#14b8a6'},
  {id: 'HB', name: 'Hobbies & Lifestyle', icon: '🏕️', share: 29.8, color: '#3b82f6'},
  {id: 'HI', name: 'Home Improvement', icon: '🛠️', share: 27.7, color: '#f59e0b'},
];

export interface DeptDef {
  name: string;
  zone: DuniaZoneId;
  weight: number;
}

export const DUNIA_DEPTS: DeptDef[] = [
  {name: 'Kitchen & Dining', zone: 'HL', weight: 10.5},
  {name: 'Home Organization', zone: 'HL', weight: 9.2},
  {name: 'Cleaning & Laundry', zone: 'HL', weight: 8.6},
  {name: 'Bedding & Bath', zone: 'HL', weight: 7.4},
  {name: 'Furniture & Decor', zone: 'HL', weight: 6.8},
  {name: 'Outdoor & Garden', zone: 'HB', weight: 7.8},
  {name: 'Automotive', zone: 'HB', weight: 6.9},
  {name: 'Sporting & Fitness', zone: 'HB', weight: 5.7},
  {name: 'Pet Care', zone: 'HB', weight: 4.9},
  {name: 'Travel & Luggage', zone: 'HB', weight: 4.5},
  {name: 'Hardware & Tools', zone: 'HI', weight: 7.9},
  {name: 'Electrical', zone: 'HI', weight: 6.4},
  {name: 'Lighting', zone: 'HI', weight: 5.5},
  {name: 'Plumbing & Sanitary', zone: 'HI', weight: 4.3},
  {name: 'Paint & Sundries', zone: 'HI', weight: 3.6},
];

export function getStoreZoneAch(store: StoreRecord, zone: DuniaZoneId): number {
  if (zone === 'HL') return store.duniaHomeLivingAch;
  if (zone === 'HB') return store.duniaHobbiesAch;
  return store.duniaImprovementAch;
}

export function getDeptStoreStats(store: StoreRecord, dept: DeptDef, period: PeriodKey) {
  const mult = PERIOD_SCALE[period].mult;
  const seed = hashSeed(`${store.id}:${dept.name}`);
  const salesBase = store.salesMtd * mult * (dept.weight / 100) * (0.88 + seed * 0.24);
  const zoneAch = getStoreZoneAch(store, dept.zone);
  const ach = zoneAch * (0.92 + seed * 0.16);
  const target = salesBase / Math.max(0.5, ach / 100);
  const lm = store.lmGrowth + (seed - 0.5) * 6;
  const ly = store.lyGrowth + (seed - 0.45) * 7;
  return {
    sales: salesBase,
    target,
    ach,
    gap: salesBase - target,
    lm,
    ly,
  };
}

export function getZoneMonthlyTrend(stores: StoreRecord[]) {
  // Jan..Nov 2026 monthly achievement % per zone
  const labels = MONTHS_ID.slice(0, 11);
  const baseHL = stores.reduce((a, s) => a + s.duniaHomeLivingAch, 0) / Math.max(1, stores.length);
  const baseHB = stores.reduce((a, s) => a + s.duniaHobbiesAch, 0) / Math.max(1, stores.length);
  const baseHI = stores.reduce((a, s) => a + s.duniaImprovementAch, 0) / Math.max(1, stores.length);
  const wave = [-3.4, -1.8, 1.2, 2.5, -0.9, 1.6, -2.1, 0.8, 1.9, -0.5, 0];
  return {
    labels,
    HL: wave.map((w, i) => Number((baseHL + w + (i % 2 === 0 ? 0.6 : -0.4)).toFixed(1))),
    HB: wave.map((w, i) => Number((baseHB + w * 0.9 - (i % 3 === 0 ? 0.8 : -0.5)).toFixed(1))),
    HI: wave.map((w, i) => Number((baseHI + w * 1.1 + (i % 2 === 1 ? 0.7 : -0.3)).toFixed(1))),
  };
}

// ---------------------------------------------------------------------------
// SEGMENTASI
// ---------------------------------------------------------------------------
export interface SegBracketRow {
  idx: number;
  label: string;
  lo: number;
  hi: number;
  trx: number;
  trxShare: number;
  sales: number;
  salesShare: number;
  basket: number;
  qty: number;
  upt: number;
  singlePct: number;
  lw: number;
  lm: number;
  ly: number;
  offline: number;
  online: number;
  project: number;
}

const SEG_TRX_PROFILE = [0.32, 0.25, 0.19, 0.12, 0.075, 0.032, 0.013];
const SEG_BASKET_MULT = [0.16, 0.42, 0.86, 1.55, 2.95, 5.4, 10.8];
const SEG_SINGLE_PROFILE = [58.4, 38.2, 24.6, 16.5, 11.8, 8.4, 5.2];

export function formatSegLabel(lo: number, hi: number): string {
  const fmt = (v: number) =>
    v >= 1e6
      ? `${(v / 1e6).toLocaleString('id-ID', {maximumFractionDigits: 1})} jt`
      : `${Math.round(v / 1e3).toLocaleString('id-ID')} rb`;
  if (lo <= 0) return `< Rp ${fmt(hi)}`;
  if (!Number.isFinite(hi)) return `≥ Rp ${fmt(lo)}`;
  return `Rp ${fmt(lo)} – ${fmt(hi)}`;
}

export function getSegBrackets(
  stores: StoreRecord[],
  period: PeriodKey,
  thresholds: number[],
  channelFilter: 'ALL' | 'OFFLINE' | 'ONLINE' | 'PROJECT' = 'ALL',
  customRange?: CustomDateRange,
): SegBracketRow[] {
  const live = getLiveSegModel(
    period,
    stores.map((s) => s.id),
    thresholds,
    channelFilter,
    customRange,
  );
  if (live) {
    return live.brackets;
  }
  const mult = PERIOD_SCALE[period].mult;
  const sortedTh = Array.from(new Set(thresholds.filter((v) => v > 0))).sort((a, b) => a - b);
  const edges = sortedTh.length > 0 ? sortedTh : [100000, 250000, 500000, 1000000, 2500000, 5000000];
  const nBins = edges.length + 1;

  const totTrx = stores.reduce((a, s) => a + s.trx * mult, 0);
  const totSales = stores.reduce((a, s) => a + s.salesMtd * mult, 0);
  const avgOnlinePct =
    stores.reduce((a, s) => a + s.onlinePct * s.salesMtd, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.salesMtd, 0));
  const avgProjPct =
    stores.reduce((a, s) => a + s.projectPct * s.salesMtd, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.salesMtd, 0));
  const avgOffPct = Math.max(10, 100 - avgOnlinePct - avgProjPct);

  const chanScale =
    channelFilter === 'ONLINE'
      ? avgOnlinePct / 100
      : channelFilter === 'PROJECT'
        ? avgProjPct / 100
        : channelFilter === 'OFFLINE'
          ? avgOffPct / 100
          : 1;

  const avgLy =
    stores.reduce((a, s) => a + s.lyGrowth * s.salesMtd, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.salesMtd, 0));
  const avgLm =
    stores.reduce((a, s) => a + s.lmGrowth * s.salesMtd, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.salesMtd, 0));
  const avgLw =
    stores.reduce((a, s) => a + s.lwGrowth * s.salesMtd, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.salesMtd, 0));

  const rawRows = Array.from({length: nBins}, (_, i) => {
    const lo = i === 0 ? 0 : edges[i - 1];
    const hi = i === nBins - 1 ? Infinity : edges[i];
    const pIdx = Math.min(i, SEG_TRX_PROFILE.length - 1);
    const trxW = SEG_TRX_PROFILE[pIdx];
    const salesW = trxW * SEG_BASKET_MULT[pIdx];
    return {idx: i, lo, hi, trxW, salesW, pIdx};
  });

  const sumTrxW = rawRows.reduce((a, r) => a + r.trxW, 0);
  const sumSalesW = rawRows.reduce((a, r) => a + r.salesW, 0);

  return rawRows.map((r) => {
    const trxShare = (r.trxW / sumTrxW) * 100;
    const salesShare = (r.salesW / sumSalesW) * 100;
    const trx = Math.max(1, Math.round(totTrx * (r.trxW / sumTrxW) * chanScale));
    const sales = totSales * (r.salesW / sumSalesW) * chanScale;
    const basket = sales / Math.max(1, trx);
    const upt = 1.35 + r.idx * 0.36;
    const qty = Math.round(trx * upt);
    const onRatio = r.idx >= nBins - 2 ? (avgOnlinePct * 1.15) / 100 : avgOnlinePct / 100;
    const pjRatio = r.idx >= nBins - 2 ? (avgProjPct * 2.1) / 100 : (avgProjPct * 0.35) / 100;
    const offRatio = Math.max(0.1, 1 - onRatio - pjRatio);

    return {
      idx: r.idx,
      label: formatSegLabel(r.lo, r.hi),
      lo: r.lo,
      hi: r.hi,
      trx,
      trxShare,
      sales,
      salesShare,
      basket,
      qty,
      upt,
      singlePct: SEG_SINGLE_PROFILE[r.pIdx],
      lw: avgLw + (r.idx - 2) * 0.6,
      lm: avgLm + (r.idx - 2) * 0.7,
      ly: avgLy + (r.idx - 2) * 0.9,
      offline: sales * offRatio,
      online: sales * onRatio,
      project: sales * pjRatio,
    };
  });
}

// ---------------------------------------------------------------------------
// PERKIRAAN INSENTIF & ARTIKEL
// ---------------------------------------------------------------------------
export type DotType = 'HIJAU' | 'BIRU' | 'MERAH';

export interface IncentiveArticleItem {
  sku: string;
  name: string;
  dot: DotType;
  storeId: string;
  ruleType: 'pct' | 'nom';
  ruleLabel: string;
  needQty: number;
  soldQty: number;
  ok: boolean;
  shortQty: number;
  salesValue: number;
  incentiveRp: number;
  potentialRp: number;
}

const ARTICLE_TEMPLATES: Array<{
  sku: string;
  name: string;
  dot: DotType;
  price: number;
  ruleType: 'pct' | 'nom';
  ruleVal: number;
}> = [
  {sku: '10142891', name: 'Krisbow Bor Cordless 12V Li-Ion', dot: 'HIJAU', price: 899000, ruleType: 'pct', ruleVal: 2.5},
  {sku: '10256104', name: 'Klaz Vacuum Cleaner Wet & Dry 18L', dot: 'HIJAU', price: 1299000, ruleType: 'pct', ruleVal: 3.0},
  {sku: '10319822', name: 'Krisbow Air Cooler Evaporative 12L', dot: 'HIJAU', price: 1699000, ruleType: 'pct', ruleVal: 2.5},
  {sku: '10421009', name: 'Stora Rak Besi 5 Susun Heavy Duty', dot: 'HIJAU', price: 949000, ruleType: 'nom', ruleVal: 25000},
  {sku: '10489120', name: 'Krisbow Tangga Aluminium Lipat 4x4', dot: 'BIRU', price: 1450000, ruleType: 'pct', ruleVal: 2.0},
  {sku: '10510234', name: 'Karcher High Pressure Washer K2', dot: 'BIRU', price: 1850000, ruleType: 'pct', ruleVal: 2.5},
  {sku: '10538811', name: 'Krisbow Smart Door Lock SYNC WiFi', dot: 'BIRU', price: 2150000, ruleType: 'pct', ruleVal: 3.5},
  {sku: '10567740', name: 'Soleil Kursi Lipat Outdoor Camping', dot: 'BIRU', price: 399000, ruleType: 'nom', ruleVal: 12000},
  {sku: '10612290', name: 'Krisbow Brankas Digital Safe Box 25L', dot: 'MERAH', price: 2490000, ruleType: 'pct', ruleVal: 3.0},
  {sku: '10644512', name: 'Noelle Pohon Natal Cemara 180 cm', dot: 'MERAH', price: 1590000, ruleType: 'pct', ruleVal: 2.5},
  {sku: '10681123', name: 'Krisbow Kipas Industri 18 Inch', dot: 'MERAH', price: 799000, ruleType: 'nom', ruleVal: 20000},
  {sku: '10709412', name: 'Klaz Coffee Maker Espresso 15 Bar', dot: 'HIJAU', price: 1990000, ruleType: 'pct', ruleVal: 3.0},
];

export function getIncentiveArticles(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
): IncentiveArticleItem[] {
  const live = getLiveIncModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live) {
    return live.items.map((it) => ({
      sku: it.sku,
      name: it.name,
      dot: it.dot,
      storeId: it.storeId,
      ruleType: it.ruleType,
      ruleLabel: it.ruleLabel,
      needQty: it.needQty,
      soldQty: it.soldQty,
      ok: it.ok,
      shortQty: it.shortQty,
      salesValue: it.salesValue,
      incentiveRp: it.incentiveRp,
      potentialRp: it.potentialRp,
    }));
  }
  const out: IncentiveArticleItem[] = [];
  stores.forEach((st) => {
    const storeScale = st.incentiveEst / 12000000;
    ARTICLE_TEMPLATES.forEach((tpl, idx) => {
      const seed = hashSeed(`${st.id}:${tpl.sku}`);
      const needQty = Math.max(4, st.size * 2 + (idx % 3));
      const hitChance = st.articlesOk / Math.max(1, st.articlesOk + st.articlesNo);
      const ok = seed < hitChance;
      const soldQty = ok
        ? needQty + Math.max(1, Math.round(seed * 6 * storeScale))
        : Math.max(1, needQty - Math.max(1, Math.round((1 - seed) * 3)));
      const shortQty = Math.max(0, needQty - soldQty);
      const salesValue = soldQty * tpl.price;
      const perUnitInc =
        tpl.ruleType === 'pct' ? tpl.price * (tpl.ruleVal / 100) : tpl.ruleVal;
      const incentiveRp = ok ? Math.round(soldQty * perUnitInc) : 0;
      const potentialRp = ok ? 0 : Math.round(needQty * perUnitInc);
      out.push({
        sku: tpl.sku,
        name: tpl.name,
        dot: tpl.dot,
        storeId: st.id,
        ruleType: tpl.ruleType,
        ruleLabel: tpl.ruleType === 'pct' ? `${tpl.ruleVal}%` : formatRp(tpl.ruleVal, 0) + '/pcs',
        needQty,
        soldQty,
        ok,
        shortQty,
        salesValue,
        incentiveRp,
        potentialRp,
      });
    });
  });
  return out;
}

export const ADHOC_CATS = ['PWP / Tebus Hemat', 'Krisbow SYNC', 'Seasonal Christmas'] as const;

export function getAdhocRows(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
) {
  const live = getLiveIncModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live && live.adhocRows.length > 0) {
    const storeMap = new Map(stores.map((s) => [s.id, s]));
    return live.adhocRows.map((r) => ({
      store:
        storeMap.get(r.storeId) ||
        AREA7_STORES.find((s) => s.id === r.storeId) ||
        ({...AREA7_STORES[0], id: r.storeId, name: r.storeName} as StoreRecord),
      cats: r.cats.map((c) => ({
        p100: c.t100,
        inc100: c.i100,
        p130: c.t130,
        inc130: c.i130,
      })),
    }));
  }
  return stores.map((st) => ({
    store: st,
    cats: [
      {p100: Math.round(st.targetMtd * 0.03), inc100: Math.round(st.incentiveEst * 0.14), p130: Math.round(st.targetMtd * 0.039), inc130: Math.round(st.incentiveEst * 0.22)},
      {p100: Math.round(st.syncSales * 1.05), inc100: Math.round(st.incentiveEst * 0.18), p130: Math.round(st.syncSales * 1.36), inc130: Math.round(st.incentiveEst * 0.26)},
      {p100: Math.round(st.xmasSales * 1.02), inc100: Math.round(st.incentiveEst * 0.2), p130: Math.round(st.xmasSales * 1.32), inc130: Math.round(st.incentiveEst * 0.3)},
    ],
  }));
}

export function getAdhocMeta(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
) {
  const live = getLiveIncModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  return {
    cats: live?.adhocCats?.length ? live.adhocCats : [...ADHOC_CATS],
    p100: live?.p100 || 0,
    p130: live?.p130 || 0,
    rows: getAdhocRows(stores, period, customRange),
  };
}

// ---------------------------------------------------------------------------
// CHRISTMAS · SYNC · NORIUM · DISCONTINUE
// ---------------------------------------------------------------------------
export interface FocusArticleRow {
  sku: string;
  name: string;
  catIdx: 0 | 1 | 2 | 3; // 0 Christmas, 1 SYNC, 2 Norium, 3 Discontinue
  batch?: string;
  qty: number;
  sales: number;
  topStoreId: string;
}

const FOCUS_ARTICLE_MASTER: Array<{
  sku: string;
  name: string;
  catIdx: 0 | 1 | 2 | 3;
  batch?: string;
  unitPrice: number;
}> = [
  {sku: '10644512', name: 'Noelle Pohon Natal Cemara Salju 180cm', catIdx: 0, unitPrice: 1590000},
  {sku: '10644519', name: 'Noelle Lampu Hias Natal LED Warm White 10m', catIdx: 0, unitPrice: 249000},
  {sku: '10644530', name: 'Noelle Set Ornamen Bola Natal Isi 36', catIdx: 0, unitPrice: 199000},
  {sku: '10644545', name: 'Noelle Karangan Bunga Pintu Natal Wreath', catIdx: 0, unitPrice: 329000},
  {sku: '10538811', name: 'Krisbow Smart Lock SYNC Fingerprint WiFi', catIdx: 1, unitPrice: 2150000},
  {sku: '10538824', name: 'Krisbow Smart Bulb RGBW 9W SYNC', catIdx: 1, unitPrice: 149000},
  {sku: '10538839', name: 'Krisbow Smart IP Camera Indoor Pan-Tilt SYNC', catIdx: 1, unitPrice: 499000},
  {sku: '10538852', name: 'Krisbow Smart Plug Power Monitor SYNC', catIdx: 1, unitPrice: 179000},
  {sku: '10710011', name: 'Norium Lemari Kabinet Modular 3 Pintu', catIdx: 2, unitPrice: 1890000},
  {sku: '10710028', name: 'Norium Rak Sepatu Minimalis Nordic', catIdx: 2, unitPrice: 749000},
  {sku: '10710044', name: 'Norium Meja Kerja Kayu Oak 120cm', catIdx: 2, unitPrice: 1350000},
  {sku: '10201105', name: 'Set Peralatan Taman Lipat 5 Pcs (Batch 1)', catIdx: 3, batch: 'Batch 1', unitPrice: 249000},
  {sku: '10201498', name: 'Dispenser Sabun Sensor Otomatis (Batch 2)', catIdx: 3, batch: 'Batch 2', unitPrice: 199000},
  {sku: '10201822', name: 'Lampu Meja Belajar LED Touch (Batch 3)', catIdx: 3, batch: 'Batch 3', unitPrice: 289000},
  {sku: '10202190', name: 'Kotak Penyimpanan Lipat Kain 40L (Batch 4)', catIdx: 3, batch: 'Batch 4', unitPrice: 149000},
];

export function getFocusArticles(
  stores: StoreRecord[],
  catFilter?: 0 | 1 | 2 | 3,
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
): FocusArticleRow[] {
  const live = getLiveXmasModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live) {
    return live.articles.filter((a) => catFilter === undefined || a.catIdx === catFilter);
  }
  const mult = stores.length / AREA7_STORES.length;
  const topStore = [...stores].sort((a, b) => b.xmasSales - a.xmasSales)[0] || AREA7_STORES[0];
  return FOCUS_ARTICLE_MASTER.filter((a) => catFilter === undefined || a.catIdx === catFilter).map(
    (a, idx) => {
      const s = hashSeed(`${a.sku}:${stores.length}`);
      const baseQty = Math.max(12, Math.round((48 + s * 140 - idx * 3) * mult));
      return {
        sku: a.sku,
        name: a.name,
        catIdx: a.catIdx,
        batch: a.batch,
        qty: baseQty,
        sales: baseQty * a.unitPrice,
        topStoreId: stores[idx % stores.length]?.id || topStore.id,
      };
    },
  );
}

export interface DiscontinueBatchRow {
  batch: string;
  sales: number;
  soldQty: number;
  soldSkus: number;
  remQty: number;
  remValue: number;
  sellThrough: number;
}

export function getDiscontinueBatches(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
): DiscontinueBatchRow[] {
  const live = getLiveXmasModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live) {
    return live.batches;
  }
  const totalDiscSales = stores.reduce((a, s) => a + s.discSales, 0);
  const weights = [0.34, 0.28, 0.22, 0.16];
  const sellTh = [78.4, 64.2, 48.5, 31.8];
  const skuCounts = [42, 56, 68, 54];
  return ['Batch 1', 'Batch 2', 'Batch 3', 'Batch 4'].map((batch, i) => {
    const sales = Math.round(totalDiscSales * weights[i]);
    const soldQty = Math.max(25, Math.round(sales / 215000));
    const st = sellTh[i];
    const remQty = Math.max(12, Math.round(soldQty * ((100 - st) / st)));
    const remValue = remQty * 215000;
    return {
      batch,
      sales,
      soldQty,
      soldSkus: Math.round(skuCounts[i] * (stores.length / AREA7_STORES.length)),
      remQty,
      remValue,
      sellThrough: st,
    };
  });
}

// ---------------------------------------------------------------------------
// INVENTORI DETAIL (SLOC, KONDISI, OPER, STOK MATI, MINUS, NO MASTER)
// ---------------------------------------------------------------------------
export interface StoreInventoryDetail {
  store: StoreRecord;
  luasSqm: number;
  avgSalesMonth: number;
  ytdSales: number;
  slocs: Record<'1000' | '1001' | '1002' | '1005' | '2000', {sku: number; qty: number; val: number}>;
  cond: {
    laku: {sku: number; qty: number; val: number};
    sedang: {sku: number; qty: number; val: number};
    lambat: {sku: number; qty: number; val: number};
    mati: {sku: number; qty: number; val: number};
  };
}

export function getStoreInventoryDetails(stores: StoreRecord[]): StoreInventoryDetail[] {
  const live = getLiveInvModel(stores.map((s) => s.id));
  if (live && live.storeDetails.length > 0) {
    return live.storeDetails;
  }
  return stores.map((s) => {
    const luasSqm = s.size === 5 ? 2400 : s.size === 4 ? 1650 : 1150;
    const avgSalesMonth = s.salesMtd * 0.96;
    const ytdSales = s.salesMtd * 10.6;
    const p1000 = s.sloc1000Pct / 100;
    const rem = Math.max(0.05, 1 - p1000);
    const qtyTot = Math.round(s.skuCount * 7.4);

    const s1000 = {sku: Math.round(s.skuCount * 0.89), qty: Math.round(qtyTot * p1000), val: Math.round(s.stockValue * p1000)};
    const s1001 = {sku: Math.round(s.skuCount * 0.04), qty: Math.round(qtyTot * rem * 0.38), val: Math.round(s.stockValue * rem * 0.42)};
    const s1002 = {sku: Math.round(s.skuCount * 0.03), qty: Math.round(qtyTot * rem * 0.25), val: Math.round(s.stockValue * rem * 0.24)};
    const s1005 = {sku: Math.round(s.skuCount * 0.02), qty: Math.round(qtyTot * rem * 0.22), val: Math.round(s.stockValue * rem * 0.2)};
    const s2000 = {sku: Math.round(s.skuCount * 0.02), qty: Math.round(qtyTot * rem * 0.15), val: Math.round(s.stockValue * rem * 0.14)};

    const matiVal = s.deadStockValue;
    const live1000 = Math.max(0, s1000.val - matiVal);
    const lakuVal = Math.round(live1000 * 0.54);
    const sedangVal = Math.round(live1000 * 0.31);
    const lambatVal = Math.max(0, live1000 - lakuVal - sedangVal);

    return {
      store: s,
      luasSqm,
      avgSalesMonth,
      ytdSales,
      slocs: {'1000': s1000, '1001': s1001, '1002': s1002, '1005': s1005, '2000': s2000},
      cond: {
        laku: {sku: Math.round(s1000.sku * 0.56), qty: Math.round(s1000.qty * 0.58), val: lakuVal},
        sedang: {sku: Math.round(s1000.sku * 0.26), qty: Math.round(s1000.qty * 0.25), val: sedangVal},
        lambat: {sku: Math.round(s1000.sku * 0.11), qty: Math.round(s1000.qty * 0.1), val: lambatVal},
        mati: {sku: Math.max(18, Math.round(s1000.sku * 0.07)), qty: Math.max(60, Math.round(s1000.qty * 0.07)), val: matiVal},
      },
    };
  });
}

export interface OperProposalRow {
  sku: string;
  name: string;
  dept: string;
  fromId: string;
  fromStock: number;
  toId: string;
  toStock: number;
  toAvgMonth: number;
  qty: number;
  value: number;
}

export const OPER_PROPOSALS: OperProposalRow[] = [
  {sku: '10142891', name: 'Krisbow Bor Cordless 12V Li-Ion', dept: 'Hardware & Tools', fromId: 'A369', fromStock: 42, toId: 'A313', toStock: 4, toAvgMonth: 11.2, qty: 18, value: 16182000},
  {sku: '10256104', name: 'Klaz Vacuum Cleaner Wet & Dry 18L', dept: 'Cleaning & Laundry', fromId: 'A459', fromStock: 29, toId: 'A377', toStock: 2, toAvgMonth: 8.5, qty: 14, value: 18186000},
  {sku: '10421009', name: 'Stora Rak Besi 5 Susun Heavy Duty', dept: 'Home Organization', fromId: 'A333', fromStock: 36, toId: 'A346', toStock: 3, toAvgMonth: 9.8, qty: 16, value: 15184000},
  {sku: '10538811', name: 'Krisbow Smart Lock SYNC WiFi', dept: 'Electrical', fromId: 'A626', fromStock: 18, toId: 'A518', toStock: 1, toAvgMonth: 5.4, qty: 9, value: 19350000},
  {sku: '10319822', name: 'Krisbow Air Cooler Evaporative 12L', dept: 'Kitchen & Dining', fromId: 'A378', fromStock: 21, toId: 'A323', toStock: 2, toAvgMonth: 6.2, qty: 10, value: 16990000},
  {sku: '10612290', name: 'Krisbow Brankas Digital Safe Box 25L', dept: 'Hardware & Tools', fromId: 'A369', fromStock: 15, toId: 'A310', toStock: 1, toAvgMonth: 4.1, qty: 7, value: 17430000},
  {sku: '10489120', name: 'Krisbow Tangga Aluminium Lipat 4x4', dept: 'Hardware & Tools', fromId: 'A333', fromStock: 22, toId: 'A476', toStock: 2, toAvgMonth: 6.0, qty: 10, value: 14500000},
  {sku: '10710011', name: 'Norium Lemari Kabinet Modular 3 Pintu', dept: 'Furniture & Decor', fromId: 'A459', fromStock: 14, toId: 'A694', toStock: 1, toAvgMonth: 3.8, qty: 6, value: 11340000},
];

export interface DeadOrMinusItem {
  storeId: string;
  sku: string;
  name: string;
  dept: string;
  qty: number;
  value: number;
}

export const DEAD_STOCK_ITEMS: DeadOrMinusItem[] = [
  {storeId: 'A369', sku: '10190811', name: 'Generator Silent Inverter 2000W', dept: 'Hardware & Tools', qty: 4, value: 34800000},
  {storeId: 'A459', sku: '10388402', name: 'Tenda Gazebo Lipat Heavy Duty 3x3m', dept: 'Outdoor & Garden', qty: 9, value: 24300000},
  {storeId: 'A333', sku: '10440129', name: 'Kursi Kantor Ergonomis Mesh Pro', dept: 'Furniture & Decor', qty: 11, value: 21890000},
  {storeId: 'A378', sku: '10520911', name: 'Kompresor Angin Oil-Less 50L', dept: 'Hardware & Tools', qty: 6, value: 18600000},
  {storeId: 'A626', sku: '10290441', name: 'Pemanggang BBQ Gas Stainless 4 Burner', dept: 'Outdoor & Garden', qty: 3, value: 16470000},
  {storeId: 'A323', sku: '10601922', name: 'Lampu Gantung Chandelier Kristal', dept: 'Lighting', qty: 5, value: 15950000},
  {storeId: 'A313', sku: '10311092', name: 'Sepeda Statis Spinning Bike Pro', dept: 'Sporting & Fitness', qty: 4, value: 14800000},
  {storeId: 'A348', sku: '10412008', name: 'Air Purifier HEPA Large Room 60m²', dept: 'Cleaning & Laundry', qty: 5, value: 13450000},
];

export const MINUS_STOCK_ITEMS: DeadOrMinusItem[] = [
  {storeId: 'A369', sku: '10221004', name: 'Kabel Roll Box 15 Meter Krisbow', dept: 'Electrical', qty: -7, value: -1393000},
  {storeId: 'A459', sku: '10110567', name: 'Selang Air Elastis 10 Meter + Nozzle', dept: 'Outdoor & Garden', qty: -5, value: -945000},
  {storeId: 'A333', sku: '10500981', name: 'Baterai Alkaline AA Pack 12 Pcs', dept: 'Electrical', qty: -14, value: -826000},
  {storeId: 'A323', sku: '10409112', name: 'Gembok Besi Anti Maling 50mm', dept: 'Hardware & Tools', qty: -4, value: -716000},
  {storeId: 'A313', sku: '10308711', name: 'Keset Dapur Microfiber Anti Slip', dept: 'Bedding & Bath', qty: -8, value: -680000},
  {storeId: 'A378', sku: '10612003', name: 'Lap Kanebo Jumbo Synthetics', dept: 'Automotive', qty: -9, value: -531000},
];

export const NO_MASTER_ITEMS: Array<{sku: string; name: string; storesWithStock: number; qtyStock: number; sold90d: number}> = [
  {sku: '10990124', name: 'Aksesoris Display Seasonal Bundle', storesWithStock: 4, qtyStock: 18, sold90d: 6},
  {sku: '10990451', name: 'Promo Gift Box Packaging Set', storesWithStock: 6, qtyStock: 42, sold90d: 19},
  {sku: '10990788', name: 'Sparepart Nozzle Jet Cleaner Legacy', storesWithStock: 3, qtyStock: 11, sold90d: 4},
];

export function getLiveOrFallbackOperProposals(stores: StoreRecord[]): OperProposalRow[] {
  const live = getLiveInvModel(stores.map((s) => s.id));
  if (live) return live.proposals;
  const ids = new Set(stores.map((s) => s.id));
  return OPER_PROPOSALS.filter((p) => ids.has(p.fromId) || ids.has(p.toId));
}

export function getLiveOrFallbackDeadStock(stores: StoreRecord[]): DeadOrMinusItem[] {
  const live = getLiveInvModel(stores.map((s) => s.id));
  if (live) return live.deadItems;
  const ids = new Set(stores.map((s) => s.id));
  return DEAD_STOCK_ITEMS.filter((d) => ids.has(d.storeId));
}

export function getLiveOrFallbackMinusStock(stores: StoreRecord[]): DeadOrMinusItem[] {
  const live = getLiveInvModel(stores.map((s) => s.id));
  if (live) return live.minusItems;
  const ids = new Set(stores.map((s) => s.id));
  return MINUS_STOCK_ITEMS.filter((m) => ids.has(m.storeId));
}

export function getLiveOrFallbackNoMaster(stores: StoreRecord[]) {
  const live = getLiveInvModel(stores.map((s) => s.id));
  if (live) return live.noMasterItems;
  return NO_MASTER_ITEMS;
}

// ---------------------------------------------------------------------------
// UPT DETAIL & ANALISA PASAR
// ---------------------------------------------------------------------------
export function getUptWeekdayPattern(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
) {
  const live = getLiveUptModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live) {
    return live.weekdayPattern;
  }
  const baseUpt =
    stores.reduce((a, s) => a + s.upt * s.trx, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.trx, 0));
  const baseAur =
    stores.reduce((a, s) => a + s.aur * s.trx, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.trx, 0));
  const totTrx = stores.reduce((a, s) => a + s.trx, 0);

  const days = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];
  const uptMult = [0.91, 0.93, 0.95, 0.97, 1.02, 1.11, 1.14];
  const aurMult = [0.98, 1.01, 0.99, 1.02, 1.0, 0.97, 0.96];
  const trxShare = [0.1, 0.1, 0.11, 0.12, 0.15, 0.21, 0.21];

  return days.map((d, i) => ({
    day: d,
    upt: Number((baseUpt * uptMult[i]).toFixed(2)),
    aur: Math.round(baseAur * aurMult[i]),
    trx: Math.round(totTrx * trxShare[i]),
  }));
}

export function getUptByChannelAndRole(
  stores: StoreRecord[],
  period: PeriodKey = 'MTD',
  customRange?: CustomDateRange,
) {
  const live = getLiveUptModel(
    period,
    stores.map((s) => s.id),
    customRange,
  );
  if (live) {
    return {
      channels: live.chUpt,
      roles: live.roleUpt,
    };
  }
  const baseUpt =
    stores.reduce((a, s) => a + s.upt * s.trx, 0) /
    Math.max(1, stores.reduce((a, s) => a + s.trx, 0));
  const totTrx = stores.reduce((a, s) => a + s.trx, 0);

  return {
    channels: [
      {name: 'Offline Store', upt: Number((baseUpt * 0.96).toFixed(2)), trx: Math.round(totTrx * 0.82), color: '#14b8a6'},
      {name: 'Online / Omni', upt: Number((baseUpt * 1.12).toFixed(2)), trx: Math.round(totTrx * 0.12), color: '#ef4444'},
      {name: 'Project / B2B', upt: Number((baseUpt * 1.54).toFixed(2)), trx: Math.round(totTrx * 0.06), color: '#f59e0b'},
    ],
    roles: [
      {code: 'ADV' as RoleCode, name: 'Advisor', upt: Number((baseUpt * 1.08).toFixed(2)), color: '#6a4cff'},
      {code: 'SPC' as RoleCode, name: 'Sales Specialist', upt: Number((baseUpt * 1.24).toFixed(2)), color: '#ec4899'},
      {code: 'SPV' as RoleCode, name: 'Store Supervisor', upt: Number((baseUpt * 1.04).toFixed(2)), color: '#3b82f6'},
      {code: 'CS' as RoleCode, name: 'Customer Service', upt: Number((baseUpt * 0.95).toFixed(2)), color: '#10b981'},
      {code: 'CSH' as RoleCode, name: 'Cashier', upt: Number((baseUpt * 0.88).toFixed(2)), color: '#f59e0b'},
    ],
  };
}

export interface MarketPlanItem {
  level: 'high' | 'med';
  area: string;
  title: string;
  detail: string;
  evidence: string[];
}

export function getMarketStoreAnalysis(store: StoreRecord, period: PeriodKey) {
  const mult = PERIOD_SCALE[period].mult;
  const sales = store.salesMtd * mult;
  const lySales = sales / Math.max(0.4, 1 + store.lyGrowth / 100);
  const diff = sales - lySales;
  const ach = (store.salesMtd / store.targetMtd) * 100;
  const conv = (store.trx / store.traffic) * 100;
  const basket = store.salesMtd / store.trx;

  // Variance shares (Traffic vs Conversion vs Basket)
  const trShare = store.lyGrowth < 0 ? 48 : 38;
  const cvShare = store.lyGrowth < 0 ? 31 : 34;
  const bkShare = 100 - trShare - cvShare;

  const dominant = trShare >= cvShare && trShare >= bkShare ? 'Traffic' : cvShare >= bkShare ? 'Conversion' : 'Basket';

  const plans: MarketPlanItem[] = [];
  if (store.traffic < store.trafficTarget) {
    plans.push({
      level: 'high',
      area: 'Traffic & Akuisisi',
      title: 'Dongkrak kunjungan & aktivasi omnichannel',
      detail: `Traffic turun ${formatNumber(store.trafficTarget - store.traffic)} pengunjung dari target. Dorong promo Tebus Hemat / PWP di area masuk toko & WhatsApp broadcast member area ${store.district}.`,
      evidence: [
        `Traffic ${formatNumber(store.traffic)} vs target ${formatNumber(store.trafficTarget)}`,
        `Online share ${store.onlinePct.toFixed(1)}%`,
      ],
    });
  }
  if (conv < (store.type === 'M' ? 35 : 40)) {
    plans.push({
      level: 'high',
      area: 'Conversion Rate',
      title: 'Pendekatan aktif Advisor di lantai penjualan',
      detail: `Conversion rate ${conv.toFixed(1)}% masih di bawah benchmark tipe ${store.type}. Fokuskan greeting di zona Home Living dan demo produk Krisbow SYNC.`,
      evidence: [
        `Conv. ${conv.toFixed(1)}% (target ${store.type === 'M' ? '35%' : '40%'})`,
        `Transaksi ${formatNumber(store.trx)} struk`,
      ],
    });
  }
  plans.push({
    level: 'med',
    area: 'UPT & Stok Lambat',
    title: 'Cross-selling multi-item & percepat stok MOS tinggi',
    detail: `Tingkatkan UPT dari ${store.upt.toFixed(2)} menuju 2,50+ dengan bundling PWP di kasir serta prioritas display stok dengan MOS ${store.mos.toFixed(1)} bulan.`,
    evidence: [
      `UPT ${store.upt.toFixed(2)} · AUR Rp ${formatNumber(store.aur)}`,
      `Stok mati ${formatRp(store.deadStockValue, 1)}`,
    ],
  });

  return {
    store,
    sales,
    lySales,
    diff,
    ach,
    conv,
    basket,
    trShare,
    cvShare,
    bkShare,
    dominant,
    plans,
  };
}

// ---------------------------------------------------------------------------
// MONTHLY HEATMAP & FORECAST HELPERS
// ---------------------------------------------------------------------------
export function getStoreMonthlyAch(store: StoreRecord): Array<number | null> {
  const live = getLiveStoreMonthlyAch(store.id);
  if (live) return live;
  const base = (store.salesMtd / store.targetMtd) * 100;
  const offsets = [-4.2, -2.5, 1.4, 2.8, -1.6, 0.9, -3.1, 1.2, 2.4, -0.8, 0];
  return [
    ...offsets.map((off, idx) => {
      const jitter = (hashSeed(`${store.id}:m${idx}`) - 0.5) * 6;
      return Number(Math.max(72, Math.min(122, base + off + jitter)).toFixed(1));
    }),
    null, // Dec not completed yet
  ];
}

export function getForecastSummary(stores: StoreRecord[]) {
  const live = getLiveForecastSummary(stores.map((s) => s.id));
  if (live) return live;
  const mtd = stores.reduce((a, s) => a + s.salesMtd, 0);
  const fullTarget = stores.reduce((a, s) => a + s.targetMtd, 0);
  const elapsedDays = 28;
  const remainingDays = 2; // 29-30 Nov
  const dailyPace = mtd / elapsedDays;
  const proj = mtd + dailyPace * remainingDays * 1.05;
  const projAch = fullTarget > 0 ? (proj / fullTarget) * 100 : 0;
  const doneAch = fullTarget > 0 ? (mtd / fullTarget) * 100 : 0;
  const needPerDay = remainingDays > 0 ? Math.max(0, fullTarget - mtd) / remainingDays : 0;

  const perStore = stores
    .map((s) => {
      const sDone = (s.salesMtd / s.targetMtd) * 100;
      const sProj = s.salesMtd + (s.salesMtd / elapsedDays) * remainingDays * 1.05;
      const sProjAch = (sProj / s.targetMtd) * 100;
      const sNeed = Math.max(0, s.targetMtd - s.salesMtd) / remainingDays;
      const sPace = s.salesMtd / elapsedDays;
      return {
        store: s,
        doneAch: sDone,
        proj: sProj,
        projAch: sProjAch,
        needPerDay: sNeed,
        pacePerDay: sPace,
      };
    })
    .sort((a, b) => a.projAch - b.projAch);

  return {
    mtd,
    fullTarget,
    proj,
    projAch,
    doneAch,
    dailyPace,
    needPerDay,
    remainingDays,
    elapsedDays,
    perStore,
  };
}

export function getMetricDailySeries(
  metric: 'sales' | 'traffic' | 'trx' | 'basket' | 'conv' | 'upt' | 'aur' | 'online' | 'offline' | 'project',
  stores: StoreRecord[],
  period: PeriodKey,
  customRange?: CustomDateRange,
): Array<{label: string; actual: number; target: number; ly?: number | null}> {
  const live = getLiveMetricDailySeries(
    metric,
    stores.map((s) => s.id),
    period,
    customRange,
  );
  if (live) return live;
  const daysCount = Math.min(28, Math.max(7, PERIOD_SCALE[period].days));
  const weights = [0.88, 0.94, 0.91, 1.04, 1.18, 1.24, 1.09, 0.92, 0.96, 1.02, 1.08, 1.21, 1.27, 1.05];
  const totSales = stores.reduce((a, s) => a + s.salesMtd, 0);
  const totTarget = stores.reduce((a, s) => a + s.targetMtd, 0);
  const totTraffic = stores.reduce((a, s) => a + s.traffic, 0);
  const totTrafficT = stores.reduce((a, s) => a + s.trafficTarget, 0);
  const totTrx = stores.reduce((a, s) => a + s.trx, 0);
  const totTrxT = stores.reduce((a, s) => a + s.trxTarget, 0);
  const avgUpt = stores.reduce((a, s) => a + s.upt * s.trx, 0) / Math.max(1, totTrx);
  const avgAur = stores.reduce((a, s) => a + s.aur * s.trx, 0) / Math.max(1, totTrx);

  return Array.from({length: daysCount}, (_, i) => {
    const w = weights[i % weights.length];
    const dayNum = 28 - daysCount + i + 1;
    const label = `${dayNum} Nov`;
    let actual = 0;
    let target = 0;
    if (metric === 'sales') {
      actual = (totSales / 28) * w;
      target = (totTarget / 30) * (w > 1.15 ? 1.12 : 0.98);
    } else if (metric === 'traffic') {
      actual = Math.round((totTraffic / 28) * w);
      target = Math.round((totTrafficT / 30) * (w > 1.15 ? 1.1 : 0.98));
    } else if (metric === 'trx') {
      actual = Math.round((totTrx / 28) * w);
      target = Math.round((totTrxT / 30) * (w > 1.15 ? 1.1 : 0.98));
    } else if (metric === 'basket') {
      actual = (totSales / Math.max(1, totTrx)) * (0.94 + (w - 0.9) * 0.25);
      target = totTarget / Math.max(1, totTrxT);
    } else if (metric === 'conv') {
      actual = (totTrx / Math.max(1, totTraffic)) * 100 * (0.96 + (w - 0.9) * 0.14);
      target = (totTrxT / Math.max(1, totTrafficT)) * 100;
    } else if (metric === 'upt') {
      actual = Number((avgUpt * (0.95 + (w - 0.9) * 0.18)).toFixed(2));
    } else if (metric === 'aur') {
      actual = Math.round(avgAur * (0.97 + (w - 0.9) * 0.1));
    } else if (metric === 'online') {
      actual = (stores.reduce((a, s) => a + s.salesMtd * (s.onlinePct / 100), 0) / 28) * w;
    } else if (metric === 'project') {
      actual = (stores.reduce((a, s) => a + s.salesMtd * (s.projectPct / 100), 0) / 28) * w;
    } else {
      actual =
        (stores.reduce((a, s) => a + s.salesMtd * ((100 - s.onlinePct - s.projectPct) / 100), 0) /
          28) *
        w;
    }
    return {label, actual, target};
  });
}

export function getEmpDailySeries(
  empId: string,
  baseSales: number,
  baseProt: number,
  period: PeriodKey,
  storeIds?: string[],
  customRange?: CustomDateRange,
) {
  const live = getLiveEmpDailySeries(
    empId,
    period,
    storeIds ?? AREA7_STORES.map((s) => s.id),
    customRange,
  );
  if (live) return live;
  const days = Math.min(28, Math.max(7, PERIOD_SCALE[period].days));
  const avgS = baseSales / days;
  const avgP = baseProt / days;
  return Array.from({length: days}, (_, i) => {
    const seed = hashSeed(`${empId}:d${i}`);
    return {
      label: `${28 - days + i + 1} Nov`,
      sales: Math.round(avgS * (0.6 + seed * 0.85)),
      prot: Math.max(0, Math.round(avgP * (0.4 + seed * 1.4))),
    };
  });
}

export {
  STRATEGY_COLORS,
  STRATEGY_NAMES,
  SALES_ID_TEAM,
  formatNumber,
  formatRp,
  getLiveCityMonthlyAch,
  getLiveDuniaModel,
  getLiveIncModel,
  getLiveInvModel,
  getLivePeriodStorePerf,
  getLiveSalesIdModel,
  getLiveSegModel,
  getLiveStratModel,
  getLiveUptModel,
  getLiveXmasModel,
};
