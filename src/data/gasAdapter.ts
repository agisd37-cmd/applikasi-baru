import {
  AREA7_STORES,
  PERIOD_SCALE,
  ROLE_LIST,
  SALES_ID_TEAM,
  registerLivePeriodTotalsProvider,
  type AppSettings,
  type CustomDateRange,
  type PeriodKey,
  type RoleCode,
  type SalesIdMember,
  type StoreRecord,
} from './area7Data';

export const DEFAULT_GAS_URL =
  'https://script.google.com/macros/s/AKfycby9xFDTt4q6xE9f-8-tfIkIBDPm2uLKgfnqKIuxqobrt-LHQD6jFnxlzNRGeIdBv4s/exec';

export const GAS_URL_STORAGE_KEY = 'azko_area7_gas_url_v1';
export const GAS_BUNDLE_STORAGE_KEY = 'azko_area7_gas_bundle_v1';

export interface GasStoreMeta {
  id: string;
  name: string;
  city?: string;
  type?: string;
  size?: number;
  closed?: boolean;
  tg?: Record<string, number>;
}

export interface GasInvStoreRaw {
  id: string;
  sku: number;
  qty: number;
  val: number;
  avg: number;
  mos: number;
  luas: number;
  ytd: number;
  sloc?: Record<string, [number, number, number]>;
  minus?: [number, number, number];
  noM?: [number, number, number];
  cls?: {
    laku: [number, number, number];
    sedang: [number, number, number];
    lambat: [number, number, number];
    mati: [number, number, number];
  };
  deadVal?: number;
  dead?: number;
  minN?: number;
  minVal?: number;
  s1000?: number;
}

export interface GasBundle {
  boot?: {
    meta?: {
      baseYear: number;
      nday: number;
      lastDn: number;
      built?: string;
      dailyBuilt?: string;
      stores: GasStoreMeta[];
      closed?: Array<{id: string; name: string}>;
      xmT?: {
        xmas?: Record<string, [number, number]>;
        sync?: Record<string, number[]>;
      };
      dotN?: Record<string, number>;
    };
    settings?: Record<string, unknown>;
    photos?: Record<string, string>;
  };
  daily?: {
    stores: Record<string, Record<string, number[]>>;
  };
  core?: {
    stores: Record<string, Record<string, number[]>>;
  };
  dept?: {
    zones: string[];
    depts: Array<[string, string]>;
    stores: Record<string, Record<string, {s: number[]; t: number[]}>>;
  };
  upt?: {
    stores: Record<string, Record<string, {q: number[]; r: number[]} | number[]>>;
  };
  seg?: {
    edges: number[];
    stores: Record<string, Array<[number, number, number, number, number, number]>>;
  };
  sid?: {
    emps: Record<string, [string, string?, string?]>;
    stores: Record<
      string,
      Array<[number, string, string | number, number, number, number, number?, number?]>
    >;
  };
  inc?: {
    rules?: Array<
      [string, string, string, number, number, number, number, number, number, number, number, number, string?]
    >;
    adhoc?: {
      cats?: string[];
      rows?: Array<{id: string; cats: Array<[number, number, number, number]>}>;
      p100?: number;
      p130?: number;
    };
    stores?: Record<string, Array<[number, string, number, number, number]>>;
  };
  xm?: {
    names?: Record<string, [string, string?]>;
    stores?: Record<string, Array<[number, number, string, number, number]>>;
  };
  inv?: {
    asof?: string;
    soldDays?: number;
    stores: Array<GasInvStoreRaw>;
    dept?: Array<[string, Array<[number, number, number]>]>;
    minusList?: Array<[string, string, string, string, string, number, number]>;
    matiList?: Array<[string, string, string, string, number, number]>;
    noMaster?: Array<[string, string, number, number, number, number]>;
    noMasterN?: number;
    proposals?: Array<[string, string, string, string, number, string, number, number, number, number]>;
    proposalN?: number;
    proposalVal?: number;
    disc?: {batch?: Record<string, Record<string, [number, number, number]>>};
  };
  hx?: {
    year: number;
    last: number;
    updated?: string;
    stores?: Array<{c: string; n?: string}>;
    cur?: Record<string, Array<[number | null, number | null, number?, number?, number?, number?] | null>>;
    ly?: Record<string, Array<[number | null, number | null, number?, number?, number?, number?] | null>>;
  };
}

export interface MissingStoreEntry {
  id: string;
  name: string;
  days: number[];
  daysCount: number;
  datesLabel: string;
}

export interface MissingScanResult {
  sales: MissingStoreEntry[];
  sid: MissingStoreEntry[];
  periodLabel: string;
}

const MON_SHORT_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const BASE_STORE_MAP = new Map<string, StoreRecord>(
  AREA7_STORES.map((s) => [s.id, {...s, stratPct: [...s.stratPct] as StoreRecord['stratPct']}]),
);
const ROLE_CODES: RoleCode[] = ['ADV', 'SPV', 'CS', 'CSH', 'SPC', 'OTH'];

let activeGasBundle: GasBundle | null = null;

export function getActiveGasBundle(): GasBundle | null {
  return activeGasBundle;
}

const IDB_DB_NAME = 'azko_area7_live_db';
const IDB_STORE_NAME = 'bundles';

function openGasCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE_NAME)) {
          db.createObjectStore(IDB_STORE_NAME);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveCachedGasBundle(bundle: GasBundle): Promise<void> {
  const db = await openGasCacheDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readwrite');
      tx.objectStore(IDB_STORE_NAME).put(bundle, GAS_BUNDLE_STORAGE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    } catch {
      db.close();
      resolve();
    }
  });
}

export async function loadCachedGasBundle(): Promise<GasBundle | null> {
  const db = await openGasCacheDb();
  if (!db) return null;
  return new Promise<GasBundle | null>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE_NAME, 'readonly');
      const req = tx.objectStore(IDB_STORE_NAME).get(GAS_BUNDLE_STORAGE_KEY);
      req.onsuccess = () => {
        db.close();
        const val = req.result as GasBundle | undefined;
        resolve(val && typeof val === 'object' ? val : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function getStoredGasUrl(): string {
  try {
    const v = localStorage.getItem(GAS_URL_STORAGE_KEY);
    if (v && v.startsWith('https://script.google.com/')) return v;
  } catch {
    // ignore storage errors
  }
  return DEFAULT_GAS_URL;
}

export function setStoredGasUrl(url: string): string {
  const trimmed = url.trim();
  try {
    localStorage.setItem(GAS_URL_STORAGE_KEY, trimmed);
  } catch {
    // ignore storage errors
  }
  return trimmed;
}

export function ymdToDn(baseYear: number, y: number, m: number, d: number): number {
  const baseMs = Date.UTC(baseYear, 0, 1);
  return Math.round((Date.UTC(y, m - 1, d) - baseMs) / 86400000);
}

export function dnToYmd(baseYear: number, dn: number): [number, number, number] {
  const baseMs = Date.UTC(baseYear, 0, 1);
  const dt = new Date(baseMs + dn * 86400000);
  return [dt.getUTCFullYear(), dt.getUTCMonth() + 1, dt.getUTCDate()];
}

export function dnDow(baseYear: number, dn: number): number {
  const baseMs = Date.UTC(baseYear, 0, 1);
  return new Date(baseMs + dn * 86400000).getUTCDay();
}

export function formatDnShort(baseYear: number, dn: number): string {
  const [, m, d] = dnToYmd(baseYear, dn);
  return `${d} ${MON_SHORT_ID[m - 1] ?? ''}`.trim();
}

export function formatDnFull(baseYear: number, dn: number): string {
  const [y, m, d] = dnToYmd(baseYear, dn);
  return `${d} ${MON_SHORT_ID[m - 1] ?? ''} ${y}`.trim();
}

export function getTodayWibDn(baseYear: number): number {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
    .format(new Date())
    .split('-');
  return ymdToDn(baseYear, Number(parts[0]), Number(parts[1]), Number(parts[2]));
}

export function monStartDn(baseYear: number, dn: number): number {
  const [y, m] = dnToYmd(baseYear, dn);
  return ymdToDn(baseYear, y, m, 1);
}

export function monEndDn(baseYear: number, dn: number): number {
  const [y, m] = dnToYmd(baseYear, dn);
  return ymdToDn(baseYear, y, m + 1, 0);
}

export function yrStartDn(baseYear: number, dn: number): number {
  const [y] = dnToYmd(baseYear, dn);
  return ymdToDn(baseYear, y, 1, 1);
}

export function shiftMonthDn(baseYear: number, dn: number, deltaMonths: number): number {
  const [y, m, d] = dnToYmd(baseYear, dn);
  const targetFirst = new Date(Date.UTC(y, m - 1 + deltaMonths, 1));
  const ty = targetFirst.getUTCFullYear();
  const tm = targetFirst.getUTCMonth() + 1;
  const maxDay = new Date(Date.UTC(ty, tm, 0)).getUTCDate();
  return ymdToDn(baseYear, ty, tm, Math.min(d, maxDay));
}

export function shiftYearDn(baseYear: number, dn: number, deltaYears: number): number {
  const [y, m, d] = dnToYmd(baseYear, dn);
  const maxDay = new Date(Date.UTC(y + deltaYears, m, 0)).getUTCDate();
  return ymdToDn(baseYear, y + deltaYears, m, Math.min(d, maxDay));
}

function getCompBounds(baseYear: number, a: number, b: number) {
  const wa = b - a + 1 >= 7 ? b - 6 : a;
  const wb = b;
  const pwa = Math.max(0, wa - 7);
  const pwb = Math.max(0, wb - 7);
  const lma = Math.max(0, shiftMonthDn(baseYear, a, -1));
  const lmb = Math.max(lma, shiftMonthDn(baseYear, b, -1));
  const lya = Math.max(0, shiftYearDn(baseYear, a, -1));
  const lyb = Math.max(lya, shiftYearDn(baseYear, b, -1));
  return {wa, wb, pwa, pwb, lma, lmb, lya, lyb};
}

function growthVal(cur: number, prev: number): number | null {
  return prev > 0 ? ((cur - prev) / prev) * 100 : null;
}

export function formatGapRange(baseYear: number, dns: number[]): string {
  if (!dns.length) return '';
  const out: string[] = [];
  let i = 0;
  while (i < dns.length) {
    let j = i;
    while (j + 1 < dns.length && dns[j + 1] === dns[j] + 1) j++;
    const [, m1, d1] = dnToYmd(baseYear, dns[i]);
    const [, m2, d2] = dnToYmd(baseYear, dns[j]);
    if (i === j) {
      out.push(`${d1} ${MON_SHORT_ID[m1 - 1]}`);
    } else if (m1 === m2) {
      out.push(`${d1}–${d2} ${MON_SHORT_ID[m1 - 1]}`);
    } else {
      out.push(`${d1} ${MON_SHORT_ID[m1 - 1]} – ${d2} ${MON_SHORT_ID[m2 - 1]}`);
    }
    i = j + 1;
  }
  return out.join(', ');
}

function sumRange(arr: number[] | undefined, a: number, b: number): number {
  if (!arr || !arr.length) return 0;
  let total = 0;
  const start = Math.max(0, a);
  const end = Math.min(arr.length - 1, b);
  for (let i = start; i <= end; i++) {
    total += arr[i] || 0;
  }
  return total;
}

function csumStores(
  stores: Record<string, Record<string, number[]>> | undefined,
  ids: string[],
  field: string,
  a: number,
  b: number,
): number {
  if (!stores) return 0;
  let total = 0;
  for (const id of ids) {
    total += sumRange(stores[id]?.[field], a, b);
  }
  return total;
}

function normalizeRoleCode(raw: string | number | undefined): RoleCode {
  const s = String(raw || '').trim().toUpperCase();
  if (s === 'ADV' || s === 'SPV' || s === 'CS' || s === 'CSH' || s === 'SPC' || s === 'OTH') return s;
  return 'ADV';
}

function resolveStoreName(bundle: GasBundle | null, id: string): string {
  const fromMeta = bundle?.boot?.meta?.stores?.find((s) => s.id === id)?.name;
  if (fromMeta) return fromMeta;
  const fromClosed = bundle?.boot?.meta?.closed?.find((s) => s.id === id)?.name;
  if (fromClosed) return fromClosed;
  return AREA7_STORES.find((s) => s.id === id)?.name ?? BASE_STORE_MAP.get(id)?.name ?? id;
}

function resolveStoreSize(bundle: GasBundle | null, id: string): number {
  const fromMeta = bundle?.boot?.meta?.stores?.find((s) => s.id === id)?.size;
  if (fromMeta && fromMeta >= 1 && fromMeta <= 5) return fromMeta;
  return AREA7_STORES.find((s) => s.id === id)?.size ?? BASE_STORE_MAP.get(id)?.size ?? 3;
}

export function getPeriodBounds(
  bundle: GasBundle,
  period: PeriodKey,
  customRange?: CustomDateRange,
): {a: number; b: number; baseYear: number} {
  const meta = bundle.boot?.meta;
  const baseYear = meta?.baseYear ?? bundle.hx?.year ?? new Date().getFullYear();
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;
  const hxLast =
    bundle.hx?.cur && typeof bundle.hx.last === 'number' ? hxOff + bundle.hx.last : null;
  const t = meta?.lastDn ?? hxLast ?? getTodayWibDn(baseYear) - 1;
  if (period === 'DAY') return {a: t, b: t, baseYear};
  if (period === 'MTD') return {a: monStartDn(baseYear, t), b: t, baseYear};
  if (period === '7D') return {a: Math.max(0, t - 6), b: t, baseYear};
  if (period === 'LM') {
    const end = Math.max(0, monStartDn(baseYear, t) - 1);
    return {a: monStartDn(baseYear, end), b: end, baseYear};
  }
  if (period === 'CUSTOM' && customRange?.from && customRange?.to) {
    const parseYmd = (iso: string): number | null => {
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
      if (!m) return null;
      return ymdToDn(baseYear, Number(m[1]), Number(m[2]), Number(m[3]));
    };
    const dnA = parseYmd(customRange.from);
    const dnB = parseYmd(customRange.to);
    if (dnA !== null && dnB !== null) {
      const a = Math.max(0, Math.min(dnA, dnB));
      const b = Math.max(a, Math.min(t, Math.max(dnA, dnB)));
      return {a, b, baseYear};
    }
  }
  return {a: yrStartDn(baseYear, t), b: t, baseYear};
}

// Exact port of incEngine(ids, a, b) from Index.html
export interface LiveIncItem {
  storeId: string;
  ym: number;
  ri: number;
  sku: string;
  name: string;
  dot: 'HIJAU' | 'BIRU' | 'MERAH';
  ruleType: 'pct' | 'nom';
  ruleLabel: string;
  pct: number;
  nom: number;
  needQty: number;
  soldQty: number;
  ok: boolean;
  adhoc: boolean;
  shortQty: number;
  salesValue: number;
  incentiveRp: number;
  potentialRp: number;
  ket?: string;
}

export interface LiveIncResult {
  items: LiveIncItem[];
  emp: Record<string, {empId: string; inc: number; stores: Record<string, number>; items: number}>;
  store: Record<string, {id: string; inc: number; pot: number; sales: number; qOk: number; nOk: number; nAll: number}>;
  dot: Record<
    string,
    {
      dot: 'HIJAU' | 'BIRU' | 'MERAH';
      artsCount: number;
      masterCount: number;
      q: number;
      v: number;
      qOk: number;
      short: number;
      inc: number;
      pot: number;
      nOk: number;
      nNo: number;
    }
  >;
  inc: number;
  pot: number;
  nOk: number;
  nNo: number;
  qOk: number;
  sales: number;
}

export function computeLiveIncEngine(
  storeIds: string[],
  a: number,
  b: number,
  bundleOverride?: GasBundle | null,
): LiveIncResult | null {
  const bundle = bundleOverride ?? activeGasBundle;
  const incSec = bundle?.inc;
  const rules = incSec?.rules;
  const storesMap = incSec?.stores;
  const baseYear = bundle?.boot?.meta?.baseYear ?? new Date().getFullYear();
  if (!incSec || !rules || !storesMap) return null;

  const pool = new Map<
    string,
    {id: string; ym: number; ri: number; q: number; v: number; e: Record<string, [number, number]>}
  >();

  storeIds.forEach((id) => {
    const rows = storesMap[id];
    if (!rows) return;
    rows.forEach((r) => {
      const [dn, empId, ri, q, v] = r;
      if (dn < a || dn > b) return;
      const [y, m] = dnToYmd(baseYear, dn);
      const ym = y * 100 + m;
      const key = `${id}|${ym}|${ri}`;
      let obj = pool.get(key);
      if (!obj) {
        obj = {id, ym, ri, q: 0, v: 0, e: {}};
        pool.set(key, obj);
      }
      obj.q += q || 0;
      obj.v += v || 0;
      const em = obj.e[empId] || (obj.e[empId] = [0, 0]);
      em[0] += q || 0;
      em[1] += v || 0;
    });
  });

  const items: LiveIncItem[] = [];
  const emp: LiveIncResult['emp'] = {};
  const store: LiveIncResult['store'] = {};
  const dotMap: Record<
    string,
    {
      dot: 'HIJAU' | 'BIRU' | 'MERAH';
      arts: Set<string>;
      q: number;
      v: number;
      qOk: number;
      short: number;
      inc: number;
      pot: number;
      nOk: number;
      nNo: number;
    }
  > = {};

  let totalInc = 0;
  let totalPot = 0;
  let nOk = 0;
  let nNo = 0;
  let qOk = 0;
  let totalSales = 0;

  pool.forEach((o) => {
    const r = rules[o.ri];
    if (!r || o.q <= 0) return;
    const size = Math.min(5, Math.max(1, resolveStoreSize(bundle, o.id)));
    const need = Number(r[4 + size] || 0);
    const ok = o.q > 0 && o.q >= need;
    const uv = o.q > 0 ? o.v / o.q : 0;
    const pct = Number(r[3] || 0);
    const nom = Number(r[4] || 0);
    const val = pct > 0 ? pct * o.v : nom * o.q;
    const adhoc = !(pct > 0) && !(nom > 0);
    const shortQty = ok ? 0 : Math.max(0, need - o.q);
    const potVal = !ok ? (pct > 0 ? pct * uv * need : nom * need) : 0;
    const dotRaw = String(r[2] || 'HIJAU').trim().toUpperCase();
    const dotKey: 'HIJAU' | 'BIRU' | 'MERAH' =
      dotRaw === 'BIRU' || dotRaw === 'MERAH' ? dotRaw : 'HIJAU';

    const ruleLabel =
      pct > 0
        ? `${(pct * 100).toLocaleString('id-ID', {minimumFractionDigits: 2, maximumFractionDigits: 2})}%`
        : nom > 0
          ? `Rp ${Math.round(nom).toLocaleString('id-ID')}/pcs`
          : 'ad hoc';

    items.push({
      storeId: o.id,
      ym: o.ym,
      ri: o.ri,
      sku: String(r[0] || ''),
      name: String(r[1] || r[0] || ''),
      dot: dotKey,
      ruleType: pct > 0 ? 'pct' : 'nom',
      ruleLabel,
      pct,
      nom,
      needQty: need,
      soldQty: o.q,
      ok,
      adhoc,
      shortQty,
      salesValue: o.v,
      incentiveRp: ok ? val : 0,
      potentialRp: potVal,
      ket: r[12] ? String(r[12]) : undefined,
    });

    const stObj =
      store[o.id] ||
      (store[o.id] = {id: o.id, inc: 0, pot: 0, sales: 0, qOk: 0, nOk: 0, nAll: 0});
    stObj.sales += o.v;
    stObj.nAll++;

    const dObj =
      dotMap[dotKey] ||
      (dotMap[dotKey] = {
        dot: dotKey,
        arts: new Set<string>(),
        q: 0,
        v: 0,
        qOk: 0,
        short: 0,
        inc: 0,
        pot: 0,
        nOk: 0,
        nNo: 0,
      });
    dObj.arts.add(String(r[0] || ''));
    dObj.q += o.q;
    dObj.v += o.v;
    totalSales += o.v;

    if (ok) {
      if (val > 0) {
        totalInc += val;
        nOk++;
        stObj.nOk++;
        dObj.nOk++;
      }
      stObj.inc += val;
      stObj.qOk += o.q;
      qOk += o.q;
      dObj.qOk += o.q;
      dObj.inc += val;

      Object.keys(o.e).forEach((en) => {
        const eTuple = o.e[en];
        const share = pct > 0 ? (o.v > 0 ? eTuple[1] / o.v : 0) : o.q > 0 ? eTuple[0] / o.q : 0;
        const eObj = emp[en] || (emp[en] = {empId: en, inc: 0, stores: {}, items: 0});
        const allocated = val * share;
        eObj.inc += allocated;
        eObj.stores[o.id] = (eObj.stores[o.id] || 0) + allocated;
        eObj.items++;
      });
    } else {
      totalPot += potVal;
      nNo++;
      stObj.pot += potVal;
      dObj.short += shortQty;
      dObj.pot += potVal;
      dObj.nNo++;
    }
  });

  const dotMetaN = bundle?.boot?.meta?.dotN ?? {};
  const dot: LiveIncResult['dot'] = {};
  (['HIJAU', 'BIRU', 'MERAH'] as const).forEach((dk) => {
    const d = dotMap[dk];
    dot[dk] = {
      dot: dk,
      artsCount: d ? d.arts.size : 0,
      masterCount: Number(dotMetaN[dk] || 0),
      q: d ? d.q : 0,
      v: d ? d.v : 0,
      qOk: d ? d.qOk : 0,
      short: d ? d.short : 0,
      inc: d ? d.inc : 0,
      pot: d ? d.pot : 0,
      nOk: d ? d.nOk : 0,
      nNo: d ? d.nNo : 0,
    };
  });

  return {items, emp, store, dot, inc: totalInc, pot: totalPot, nOk, nNo, qOk, sales: totalSales};
}

// Exact port of gapScan() from Google Apps Script
export function scanMissingInputs(bundle: GasBundle | null, stores: StoreRecord[]): MissingScanResult {
  const meta = bundle?.boot?.meta;
  const daily = bundle?.daily?.stores;

  if (meta && daily) {
    const baseYear = meta.baseYear;
    const y = Math.min(getTodayWibDn(baseYear) - 1, meta.lastDn || getTodayWibDn(baseYear) - 1);
    const a = monStartDn(baseYear, y);
    const sales: MissingStoreEntry[] = [];
    const sid: MissingStoreEntry[] = [];

    for (const metaStore of meta.stores) {
      const o = daily[metaStore.id];
      if (!o) continue;
      const ds: number[] = [];
      const ss: number[] = [];
      for (let n = a; n <= y; n++) {
        const sv = o.sv?.[n] ?? 0;
        const fl = o.fl?.[n] ?? 0;
        const uV = o.uV?.[n] ?? 0;
        if (!(sv > 0) || fl) {
          ds.push(n);
        } else if (!(uV > 0)) {
          ss.push(n);
        }
      }
      if (ds.length > 0) {
        sales.push({
          id: metaStore.id,
          name: metaStore.name,
          days: ds,
          daysCount: ds.length,
          datesLabel: formatGapRange(baseYear, ds),
        });
      }
      if (ss.length > 0) {
        sid.push({
          id: metaStore.id,
          name: metaStore.name,
          days: ss,
          daysCount: ss.length,
          datesLabel: formatGapRange(baseYear, ss),
        });
      }
    }

    return {
      sales,
      sid,
      periodLabel: `${formatDnShort(baseYear, a)} – ${formatDnShort(baseYear, y)}`,
    };
  }

  const nowYear = new Date().getFullYear();
  const y = getTodayWibDn(nowYear) - 1;
  const a = monStartDn(nowYear, y);
  const sales: MissingStoreEntry[] = [];
  const sid: MissingStoreEntry[] = [];

  for (const st of stores) {
    if (st.dailyInputMissing > 0) {
      const days: number[] = [];
      for (let k = st.dailyInputMissing - 1; k >= 0; k--) {
        days.push(Math.max(a, y - k));
      }
      sales.push({
        id: st.id,
        name: st.name,
        days,
        daysCount: days.length,
        datesLabel: formatGapRange(nowYear, days),
      });
    }
    if (st.salesIdMissing > 0) {
      const days: number[] = [];
      for (let k = st.salesIdMissing - 1; k >= 0; k--) {
        days.push(Math.max(a, y - k));
      }
      sid.push({
        id: st.id,
        name: st.name,
        days,
        daysCount: days.length,
        datesLabel: formatGapRange(nowYear, days),
      });
    }
  }

  return {
    sales,
    sid,
    periodLabel: `${formatDnShort(nowYear, a)} – ${formatDnShort(nowYear, y)}`,
  };
}

// Compute exact SID model for any period & stores (matches Index.html sidModel)
export function buildLiveSalesIdMembers(
  bundle: GasBundle,
  storeIds: string[],
  a: number,
  b: number,
  settingsOverride?: Partial<AppSettings>,
): {
  list: SalesIdMember[];
  headcounts: Record<string, Record<RoleCode, number>>;
  hasLy: boolean;
} {
  const meta = bundle.boot?.meta;
  const baseYear = meta?.baseYear ?? bundle.hx?.year ?? new Date().getFullYear();
  const sidSec = bundle.sid;
  if (!sidSec?.emps || !sidSec?.stores) {
    return {list: [], headcounts: {}, hasLy: false};
  }

  const settings = (bundle.boot?.settings ?? {}) as Record<string, unknown>;
  const sidShare = (settingsOverride?.sidShare ?? settings.sidShare ?? {
    ADV: 70,
    SPV: 15,
    CS: 5,
    CSH: 5,
    SPC: 5,
    OTH: 0,
  }) as Record<string, number>;
  const sidShareStore = (settingsOverride?.sidShareStore ?? settings.sidShareStore ?? {}) as Record<
    string,
    Record<string, number | null>
  >;
  const protTargetCfg = (settingsOverride?.protTarget ?? settings.protTarget ?? {}) as Record<
    string,
    Record<string, number>
  >;

  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);

  interface EmpAgg {
    empId: string;
    grp: RoleCode;
    s: number;
    rc: number;
    q: number;
    pq: number;
    pv: number;
    st: Record<string, number>;
    lmS: number;
    lyS: number;
    lwCurS: number;
    lwPrevS: number;
  }

  const empMap = new Map<string, EmpAgg>();
  const ensureEmp = (empId: string, rowGrp: string | number | undefined): EmpAgg => {
    let rec = empMap.get(empId);
    if (!rec) {
      const empMeta = sidSec.emps?.[empId];
      const grp = normalizeRoleCode(empMeta?.[1] ?? rowGrp);
      rec = {
        empId,
        grp,
        s: 0,
        rc: 0,
        q: 0,
        pq: 0,
        pv: 0,
        st: {},
        lmS: 0,
        lyS: 0,
        lwCurS: 0,
        lwPrevS: 0,
      };
      empMap.set(empId, rec);
    }
    return rec;
  };

  storeIds.forEach((stId) => {
    const rows = sidSec.stores[stId];
    if (!rows) return;
    for (const r of rows) {
      // Exact 8-tuple from Kode.gs: [dn, empId, grp, s, rc, q, pq, pv]
      // Graceful fallback if legacy 6-tuple without grp/pv ever cached in localStorage
      const dn = Number(r[0]);
      const empId = String(r[1]);
      const hasGrpTuple = typeof r[2] === 'string' || r.length >= 7;
      const rowGrp = hasGrpTuple ? String(r[2] ?? '') : undefined;
      const s = Number(hasGrpTuple ? r[3] : r[3]) || 0;
      const rc = Number(hasGrpTuple ? r[4] : r[2]) || 0;
      const q = Number(hasGrpTuple ? r[5] : r[4]) || 0;
      const pq = Number(hasGrpTuple ? r[6] : r[5]) || 0;
      const pv = Number(hasGrpTuple ? r[7] : 0) || 0;

      const inCur = dn >= a && dn <= b;
      const inLm = dn >= lma && dn <= lmb;
      const inLy = dn >= lya && dn <= lyb;
      const inLwCur = dn >= wa && dn <= wb;
      const inLwPrev = dn >= pwa && dn <= pwb;

      if (!inCur && !inLm && !inLy && !inLwCur && !inLwPrev) continue;
      const rec = ensureEmp(empId, rowGrp);
      if (inCur) {
        rec.s += s;
        rec.rc += rc;
        rec.q += q;
        rec.pq += pq;
        rec.pv += pv;
        rec.st[stId] = (rec.st[stId] || 0) + s;
      }
      if (inLm) rec.lmS += s;
      if (inLy) rec.lyS += s;
      if (inLwCur) rec.lwCurS += s;
      if (inLwPrev) rec.lwPrevS += s;
    }
  });

  // Headcount per store per group among active employees in period [a, b]
  const headcounts: Record<string, Record<RoleCode, number>> = {};
  empMap.forEach((rec) => {
    if (rec.s <= 0) return;
    Object.keys(rec.st).forEach((stId) => {
      if ((rec.st[stId] || 0) <= 0) return;
      if (!headcounts[stId]) {
        headcounts[stId] = {ADV: 0, SPV: 0, CS: 0, CSH: 0, SPC: 0, OTH: 0};
      }
      headcounts[stId][rec.grp] = (headcounts[stId][rec.grp] || 0) + 1;
    });
  });

  const shareOf = (id: string, grp: RoleCode): number => {
    const stVal = sidShareStore[id]?.[grp];
    if (typeof stVal === 'number' && Number.isFinite(stVal)) return stVal;
    return Number(sidShare[grp] ?? 0);
  };

  const [y1, m1] = dnToYmd(baseYear, a);
  const [y2, m2] = dnToYmd(baseYear, b);
  const monthsIn = Math.max(1, (y2 - y1) * 12 + m2 - m1 + 1);
  const incRes = computeLiveIncEngine(storeIds, a, b, bundle);
  const roleMap = new Map(ROLE_LIST.map((r) => [r.code, r.name]));

  const list: SalesIdMember[] = [];
  let hasLy = false;

  empMap.forEach((agg) => {
    if (agg.s <= 0) return;
    const stEntries = Object.entries(agg.st).sort((x, y) => y[1] - x[1]);
    const topStoreId = stEntries[0]?.[0] || storeIds[0] || AREA7_STORES[0]?.id || 'A313';

    let tg = 0;
    let pt = 0;
    Object.keys(agg.st).forEach((id) => {
      if ((agg.st[id] || 0) <= 0) return;
      const stT = sumRange(bundle.daily?.stores?.[id]?.tg, a, b);
      const n = Math.max(1, headcounts[id]?.[agg.grp] ?? 1);
      tg += (stT * (shareOf(id, agg.grp) / 100)) / n;
      const pVal = protTargetCfg[id]?.[agg.grp];
      if (typeof pVal === 'number' && Number.isFinite(pVal) && pVal > 0) {
        pt = Math.max(pt, pVal * monthsIn);
      }
    });

    const empMeta = sidSec.emps?.[agg.empId];
    const gLM = growthVal(agg.s, agg.lmS);
    const gLY = growthVal(agg.s, agg.lyS);
    const gLW = growthVal(agg.lwCurS, agg.lwPrevS);
    if (gLY !== null) hasLy = true;

    list.push({
      empId: agg.empId,
      name: empMeta?.[0] || `Karyawan ${agg.empId}`,
      role: agg.grp,
      roleLabel: empMeta?.[2] || roleMap.get(agg.grp) || agg.grp,
      storeId: topStoreId,
      salesMtd: agg.s,
      targetMtd: tg,
      trx: agg.rc,
      upt: agg.rc > 0 ? agg.q / agg.rc : 0,
      aur: agg.q > 0 ? agg.s / agg.q : 0,
      basket: agg.rc > 0 ? agg.s / agg.rc : 0,
      protectionQty: agg.pq,
      protectionTarget: pt,
      protectionVal: agg.pv,
      perStoreSales: agg.st,
      gLM,
      gLY,
      gLW,
      incentiveEst: incRes?.emp[agg.empId]?.inc ?? 0,
    });
  });

  list.sort((x, y) => y.salesMtd - x.salesMtd);
  return {list, headcounts, hasLy};
}

export function applyGasBundleToApp(bundle: GasBundle): {
  stores: StoreRecord[];
  employees: SalesIdMember[];
  settingsPatch: Partial<AppSettings>;
  missing: MissingScanResult;
  lastBuilt: string;
  dataAsOf: string;
} {
  activeGasBundle = bundle;

  const meta = bundle.boot?.meta;
  const baseYear = meta?.baseYear ?? bundle.hx?.year ?? new Date().getFullYear();
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;
  const hxLastDn =
    bundle.hx?.cur && typeof bundle.hx.last === 'number' ? hxOff + bundle.hx.last : null;
  const rawLastDn = meta?.lastDn ?? getTodayWibDn(baseYear) - 1;
  const lastDn = meta?.lastDn ?? hxLastDn ?? rawLastDn;
  const mtdStart = monStartDn(baseYear, lastDn);
  const lmEnd = Math.max(0, mtdStart - 1);
  const lmStart = monStartDn(baseYear, lmEnd);
  const w7Start = Math.max(0, lastDn - 6);
  const pwStart = Math.max(0, w7Start - 7);
  const pwEnd = Math.max(0, w7Start - 1);
  const lyA = Math.max(0, shiftYearDn(baseYear, mtdStart, -1));
  const lyB = Math.max(0, shiftYearDn(baseYear, lastDn, -1));

  const hxSumRange = (storeId: string, a: number, b: number) => {
    const curArr = bundle.hx?.cur?.[storeId];
    if (!curArr) return null;
    const lyArr = bundle.hx?.ly?.[storeId] ?? [];
    let st = 0;
    let sv = 0;
    let tt = 0;
    let tv = 0;
    let xt = 0;
    let xv = 0;
    let lyv = 0;
    let n = 0;
    const iStart = Math.max(0, a - hxOff);
    const iEnd = Math.min(curArr.length - 1, b - hxOff);
    for (let i = iStart; i <= iEnd; i++) {
      const r = curArr[i];
      if (!r || r[0] == null || r[1] == null) continue;
      st += r[0];
      sv += r[1];
      tt += r[2] || 0;
      tv += r[3] || 0;
      xt += r[4] || 0;
      xv += r[5] || 0;
      n++;
      const l = lyArr[i];
      if (l && l[1] != null && l[3] != null && l[5] != null) lyv += l[1];
    }
    return n > 0 ? {st, sv, tt, tv, xt, xv, lyv, n} : null;
  };

  const settings = (bundle.boot?.settings ?? {}) as Record<string, unknown>;
  const rawGeo = (settings.geo ?? {}) as Record<string, [number, number]>;
  const rawPhotos = (bundle.boot?.photos ?? {}) as Record<string, string>;

  const metaStores = meta?.stores ?? [];
  const metaStoreIds = metaStores.map((m) => m.id);
  const liveIncMtd = computeLiveIncEngine(metaStoreIds, mtdStart, lastDn, bundle);

  const nextStores: StoreRecord[] = metaStores.map((ms) => {
    const base = BASE_STORE_MAP.get(ms.id);
    const dStore = bundle.daily?.stores?.[ms.id] ?? {};
    const cStore = bundle.core?.stores?.[ms.id] ?? {};
    const invRow = bundle.inv?.stores?.find((r) => String(r.id) === ms.id);
    const hxMtd = hxSumRange(ms.id, mtdStart, lastDn);
    const hxLm = hxSumRange(ms.id, lmStart, Math.min(lmEnd, lmStart + (lastDn - mtdStart)));
    const hxW7 = hxSumRange(ms.id, w7Start, lastDn);
    const hxPw = hxSumRange(ms.id, pwStart, pwEnd);

    const salesMtd = hxMtd?.sv ?? (sumRange(dStore.sv, mtdStart, lastDn) || (base?.salesMtd ?? 0));
    const targetMtd = hxMtd?.st ?? (sumRange(dStore.tg, mtdStart, lastDn) || (base?.targetMtd ?? 0));
    const salesLm = hxLm?.sv ?? sumRange(dStore.sv, lmStart, lmEnd);
    const salesLy = hxMtd?.lyv ?? sumRange(dStore.sv, lyA, lyB);
    const salesW = hxW7?.sv ?? sumRange(dStore.sv, w7Start, lastDn);
    const salesPw = hxPw?.sv ?? sumRange(dStore.sv, pwStart, pwEnd);

    const lyGrowth = salesLy > 0 ? ((salesMtd - salesLy) / salesLy) * 100 : (base?.lyGrowth ?? 0);
    const lmGrowth =
      hxMtd && hxLm && hxLm.n > 0 && hxLm.sv > 0
        ? ((hxMtd.sv / hxMtd.n) / (hxLm.sv / hxLm.n) - 1) * 100
        : salesLm > 0
          ? ((salesMtd - salesLm) / salesLm) * 100
          : (base?.lmGrowth ?? 0);
    const lwGrowth = salesPw > 0 ? ((salesW - salesPw) / salesPw) * 100 : (base?.lwGrowth ?? 0);

    const traffic = Math.round(hxMtd?.tv ?? sumRange(dStore.tr, mtdStart, lastDn)) || (base?.traffic ?? 0);
    const trafficTarget =
      Math.round(hxMtd?.tt ?? sumRange(dStore.trT, mtdStart, lastDn)) || (base?.trafficTarget ?? 0);
    const trx = Math.round(hxMtd?.xv ?? sumRange(dStore.x, mtdStart, lastDn)) || (base?.trx ?? 0);
    const trxTarget =
      Math.round(hxMtd?.xt ?? sumRange(dStore.xT, mtdStart, lastDn)) || (base?.trxTarget ?? 0);

    const uN = sumRange(dStore.uN, mtdStart, lastDn);
    const uQ = sumRange(dStore.uQ, mtdStart, lastDn);
    const uV = sumRange(dStore.uV, mtdStart, lastDn);
    const upt = uN > 0 ? uQ / uN : (base?.upt ?? 2.4);
    const aur = uQ > 0 ? uV / uQ : (base?.aur ?? 115000);

    const onV = sumRange(dStore.onV, mtdStart, lastDn);
    const pjV = sumRange(dStore.pjV, mtdStart, lastDn);
    const onlinePct = salesMtd > 0 && onV > 0 ? (onV / salesMtd) * 100 : (base?.onlinePct ?? 10);
    const projectPct = salesMtd > 0 && pjV > 0 ? (pjV / salesMtd) * 100 : (base?.projectPct ?? 4);

    // 3 Dunia achievements from live dept section (GAS zones: HOME LIVING, HOBBIES & LIFESTYLE, HOME IMPROVEMENT)
    const zoneAch = (zoneNames: string[], fallback: number): number => {
      const deptSection = bundle.dept;
      const storeDepts = deptSection?.stores?.[ms.id];
      if (!deptSection || !storeDepts) return fallback;
      let zs = 0;
      let zt = 0;
      deptSection.depts.forEach(([deptName, zone]) => {
        if (zoneNames.includes(String(zone).toUpperCase()) && storeDepts[deptName]) {
          zs += sumRange(storeDepts[deptName].s, mtdStart, lastDn);
          zt += sumRange(storeDepts[deptName].t, mtdStart, lastDn);
        }
      });
      return zt > 0 ? (zs / zt) * 100 : fallback;
    };

    // 5 Strategi contributions from core (GAS keys: p0s..p4s)
    const coreSales = sumRange(cStore.s, mtdStart, lastDn) || salesMtd;
    const stratPct = [0, 1, 2, 3, 4].map((k) => {
      const v = sumRange(cStore[`p${k}s`] || cStore[`st${k}v`] || cStore[`s${k}`], mtdStart, lastDn);
      return coreSales > 0 ? (v / coreSales) * 100 : (base?.stratPct[k] ?? 3);
    }) as [number, number, number, number, number];

    const xmasSales = sumRange(cStore.x0s, mtdStart, lastDn);
    const syncSales = sumRange(cStore.x1s, mtdStart, lastDn);
    const noriumSales = sumRange(cStore.x2s, mtdStart, lastDn);
    const discSales = sumRange(cStore.x3s, mtdStart, lastDn);

    // Inventori metrics from live inv.stores schema (cls.mati[2], minus[0..2], sloc['1000'][2])
    const stockValue = Number(invRow?.val ?? base?.stockValue ?? 0);
    const avgInv = Number(invRow?.avg ?? 0);
    const mos = avgInv > 0 ? stockValue / avgInv : Number(invRow?.mos ?? base?.mos ?? 2.6);
    const deadStockValue = Number(
      invRow?.cls?.mati?.[2] ?? invRow?.deadVal ?? invRow?.dead ?? base?.deadStockValue ?? 0,
    );
    const minusSkuCount = Number(invRow?.minus?.[0] ?? invRow?.minN ?? base?.minusSkuCount ?? 0);
    const minusValue = Math.abs(Number(invRow?.minus?.[2] ?? invRow?.minVal ?? base?.minusValue ?? 0));
    const skuCount = Number(invRow?.sku ?? base?.skuCount ?? 3500);
    const slocVal = Number(invRow?.sloc?.['1000']?.[2] ?? invRow?.s1000 ?? 0);
    const sloc1000Pct = stockValue > 0 && slocVal > 0 ? (slocVal / stockValue) * 100 : (base?.sloc1000Pct ?? 84);

    // Incentive metrics from live incEngine
    const incSt = liveIncMtd?.store[ms.id];
    const incentiveEst = incSt ? incSt.inc : (base?.incentiveEst ?? 0);
    const incentivePotential = incSt ? incSt.pot : (base?.incentivePotential ?? 0);
    const articlesOk = incSt ? incSt.nOk : (base?.articlesOk ?? 0);
    const articlesNo = incSt ? Math.max(0, incSt.nAll - incSt.nOk) : (base?.articlesNo ?? 0);

    // Gap counts for MTD up to yesterday
    const scanEnd = Math.min(getTodayWibDn(baseYear) - 1, lastDn);
    let dailyInputMissing = 0;
    let salesIdMissing = 0;
    if (bundle.daily?.stores?.[ms.id]) {
      for (let n = mtdStart; n <= scanEnd; n++) {
        const sv = dStore.sv?.[n] ?? 0;
        const fl = dStore.fl?.[n] ?? 0;
        const uVn = dStore.uV?.[n] ?? 0;
        if (!(sv > 0) || fl) dailyInputMissing++;
        else if (!(uVn > 0)) salesIdMissing++;
      }
    } else {
      dailyInputMissing = base?.dailyInputMissing ?? 0;
      salesIdMissing = base?.salesIdMissing ?? 0;
    }

    const geoEntry = rawGeo[ms.id];
    const lat = Array.isArray(geoEntry) && Number.isFinite(Number(geoEntry[0])) ? Number(geoEntry[0]) : (base?.lat ?? -6.26);
    const lon = Array.isArray(geoEntry) && Number.isFinite(Number(geoEntry[1])) ? Number(geoEntry[1]) : (base?.lon ?? 106.8);

    const rawType = String(ms.type || '').trim().toUpperCase();
    const storeType: StoreRecord['type'] =
      rawType === 'I' || rawType === 'INDEPENDEN' ? 'I' : rawType === 'M' || rawType === 'MALL' ? 'M' : (base?.type ?? 'M');

    return {
      id: ms.id,
      name: ms.name || base?.name || ms.id,
      city: ms.city || base?.city || 'Jakarta Selatan',
      district: base?.district || ms.city || 'Area 7',
      address: base?.address || `${ms.name} · Area 7`,
      type: storeType,
      size: (ms.size && ms.size >= 1 && ms.size <= 5 ? ms.size : base?.size ?? 3) as StoreRecord['size'],
      lat,
      lon,
      salesMtd,
      targetMtd,
      lyGrowth,
      lwGrowth,
      lmGrowth,
      traffic,
      trafficTarget,
      trx,
      trxTarget,
      upt,
      aur,
      onlinePct,
      projectPct,
      duniaHomeLivingAch: zoneAch(['HOME LIVING', 'HL'], base?.duniaHomeLivingAch ?? 100),
      duniaHobbiesAch: zoneAch(['HOBBIES & LIFESTYLE', 'HB'], base?.duniaHobbiesAch ?? 100),
      duniaImprovementAch: zoneAch(['HOME IMPROVEMENT', 'HI'], base?.duniaImprovementAch ?? 100),
      stratPct,
      incentiveEst,
      incentivePotential,
      articlesOk,
      articlesNo,
      xmasSales: bundle.core?.stores?.[ms.id] ? xmasSales : (base?.xmasSales ?? 0),
      syncSales: bundle.core?.stores?.[ms.id] ? syncSales : (base?.syncSales ?? 0),
      noriumSales: bundle.core?.stores?.[ms.id] ? noriumSales : (base?.noriumSales ?? 0),
      discSales: bundle.core?.stores?.[ms.id] ? discSales : (base?.discSales ?? 0),
      stockValue,
      sloc1000Pct,
      mos,
      skuCount,
      deadStockValue,
      minusSkuCount,
      minusValue,
      dailyInputMissing,
      salesIdMissing,
    };
  });

  if (nextStores.length > 0) {
    AREA7_STORES.splice(0, AREA7_STORES.length, ...nextStores);
  }

  // Transform ALL live Sales ID employees without any truncation (removed .slice(0, 120))
  const sidModelRes = buildLiveSalesIdMembers(
    bundle,
    metaStoreIds.length ? metaStoreIds : nextStores.map((s) => s.id),
    mtdStart,
    lastDn,
  );
  const nextEmployees = sidModelRes.list;
  if (nextEmployees.length > 0) {
    SALES_ID_TEAM.splice(0, SALES_ID_TEAM.length, ...nextEmployees);
  }

  // Update dynamic PERIOD_SCALE labels from live lastDn
  const [yAsOf, mAsOf] = dnToYmd(baseYear, lastDn);
  const asOfShort = formatDnShort(baseYear, lastDn);
  const lmEndYmd = dnToYmd(baseYear, lmEnd);
  PERIOD_SCALE.DAY.label = `Harian (${asOfShort})`;
  PERIOD_SCALE.MTD.label = `MTD ${MON_SHORT_ID[mAsOf - 1]} ${yAsOf}`;
  PERIOD_SCALE.MTD.days = Math.max(1, lastDn - mtdStart + 1);
  PERIOD_SCALE.LM.label = `Bulan Lalu (${MON_SHORT_ID[lmEndYmd[1] - 1]} ${lmEndYmd[0]})`;
  PERIOD_SCALE.LM.days = Math.max(1, lmEnd - lmStart + 1);
  PERIOD_SCALE.YTD.label = `YTD ${yAsOf}`;
  PERIOD_SCALE.YTD.days = Math.max(1, lastDn - yrStartDn(baseYear, lastDn) + 1);

  const builtRaw = (meta?.dailyBuilt && meta.dailyBuilt > (meta.built || '') ? meta.dailyBuilt : meta?.built) || '';
  const lastBuilt = builtRaw ? `${builtRaw.replace('T', ' ').slice(0, 16)} WIB` : new Date().toLocaleString('id-ID');
  const dataAsOf = formatDnFull(baseYear, lastDn);

  const settingsPatch: Partial<AppSettings> = {
    lastBuilt,
    dataAsOf,
    photos: rawPhotos,
  };

  if (Array.isArray(settings.seg)) settingsPatch.seg = settings.seg.map(Number);
  if (settings.onlineCode !== undefined) settingsPatch.onlineCode = String(settings.onlineCode);
  if (settings.projectMin !== undefined) settingsPatch.projectMin = Number(settings.projectMin);
  if (settings.basketTarget !== undefined) settingsPatch.basketTarget = Number(settings.basketTarget);
  if (settings.sidShare && typeof settings.sidShare === 'object') {
    settingsPatch.sidShare = settings.sidShare as AppSettings['sidShare'];
  }
  if (settings.sidShareStore && typeof settings.sidShareStore === 'object') {
    settingsPatch.sidShareStore = settings.sidShareStore as AppSettings['sidShareStore'];
  }
  if (settings.protTarget && typeof settings.protTarget === 'object') {
    settingsPatch.protTarget = settings.protTarget as AppSettings['protTarget'];
  }
  if (Array.isArray(settings.stratTarget) && settings.stratTarget.length === 5) {
    settingsPatch.stratTarget = settings.stratTarget.map(Number) as AppSettings['stratTarget'];
  }
  if (settings.chanTarget && typeof settings.chanTarget === 'object') {
    settingsPatch.chanTarget = settings.chanTarget as AppSettings['chanTarget'];
  }
  if (settings.convTarget && typeof settings.convTarget === 'object') {
    settingsPatch.convTarget = settings.convTarget as AppSettings['convTarget'];
  }
  if (Object.keys(rawGeo).length > 0) {
    settingsPatch.geo = rawGeo;
  }

  const finalStores = nextStores.length > 0 ? nextStores : AREA7_STORES;
  const missing = scanMissingInputs(bundle, finalStores);

  return {
    stores: finalStores,
    employees: nextEmployees.length > 0 ? nextEmployees : SALES_ID_TEAM,
    settingsPatch,
    missing,
    lastBuilt,
    dataAsOf,
  };
}

export function getLivePeriodTotalsFromBundle(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  const daily = bundle?.daily?.stores;
  if (!bundle || (!daily && !bundle.hx?.cur)) return null;

  const {a: rawA, b: rawB, baseYear} = getPeriodBounds(bundle, period, customRange);
  const hxCur = bundle.hx?.cur;
  const hxLy = bundle.hx?.ly;
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;
  const hxLastDn = hxCur && typeof bundle.hx?.last === 'number' ? hxOff + bundle.hx.last : null;

  const canUseHx = Boolean(
    hxCur &&
      hxLastDn !== null &&
      hxLastDn >= hxOff &&
      (period === 'DAY' ||
        period === 'MTD' ||
        period === 'YTD' ||
        (rawA >= hxOff && Math.min(rawB, hxLastDn) >= rawA)),
  );

  const a =
    canUseHx && hxLastDn !== null && (period === 'DAY' || period === 'MTD' || period === 'YTD')
      ? period === 'DAY'
        ? hxLastDn
        : period === 'MTD'
          ? monStartDn(baseYear, hxLastDn)
          : yrStartDn(baseYear, hxLastDn)
      : rawA;
  const b =
    canUseHx && hxLastDn !== null
      ? period === 'DAY' || period === 'MTD' || period === 'YTD'
        ? hxLastDn
        : Math.min(rawB, hxLastDn)
      : rawB;

  const incRes = computeLiveIncEngine(storeIds, a, b, bundle);

  let sales = 0;
  let target = 0;
  let traffic = 0;
  let trafficTarget = 0;
  let trx = 0;
  let trxTarget = 0;
  let uN = 0;
  let uQ = 0;
  let uV = 0;
  let onV = 0;
  let ofV = 0;
  let pjV = 0;
  let storesAchieved = 0;
  let lySales = 0;

  if (canUseHx && hxCur) {
    const hxAggRange = (ids: string[], rA: number, rB: number) => {
      let st = 0;
      let sv = 0;
      let tt = 0;
      let tv = 0;
      let xt = 0;
      let xv = 0;
      let lyv = 0;
      let n = 0;
      ids.forEach((id) => {
        const R = hxCur[id];
        if (!R) return;
        const L = hxLy?.[id] ?? [];
        const start = Math.max(0, rA - hxOff);
        const end = Math.min(R.length - 1, rB - hxOff);
        for (let i = start; i <= end; i++) {
          const r = R[i];
          if (!r || r[0] == null || r[1] == null) continue;
          st += r[0];
          sv += r[1];
          tt += r[2] || 0;
          tv += r[3] || 0;
          xt += r[4] || 0;
          xv += r[5] || 0;
          n++;
          const l = L[i];
          if (l && l[1] != null && l[3] != null && l[5] != null) lyv += l[1];
        }
      });
      return {st, sv, tt, tv, xt, xv, lyv, n};
    };

    const allActiveIds = AREA7_STORES.map((s) => s.id);
    const isUnfilteredAll =
      storeIds.length >= allActiveIds.length && allActiveIds.every((id) => storeIds.includes(id));
    const hxIds =
      isUnfilteredAll && bundle.hx?.stores?.length ? bundle.hx.stores.map((s) => s.c) : storeIds;

    const agg = hxAggRange(hxIds, a, b);
    sales = agg.sv;
    target = agg.st;
    traffic = agg.tv;
    trafficTarget = agg.tt;
    trx = agg.xv;
    trxTarget = agg.xt;
    lySales = agg.lyv;

    hxIds.forEach((id) => {
      const q = hxAggRange([id], a, b);
      if (q.n > 0 && q.sv >= q.st) storesAchieved++;
    });

    const calcHxVs = (kd: 'LW' | 'LM'): number | null => {
      let ca = a;
      let cb = b;
      let pa = 0;
      let pb = 0;
      if (kd === 'LW') {
        ca = period === 'DAY' ? b : b - a + 1 >= 7 || period === 'MTD' || period === 'YTD' ? b - 6 : a;
        pa = ca - 7;
        pb = b - 7;
      } else {
        const [, m, d] = dnToYmd(baseYear, b);
        if (m === 1) return null;
        const [y] = dnToYmd(baseYear, b);
        const ps = ymdToDn(baseYear, y, m - 1, 1);
        const pe = ymdToDn(baseYear, y, m, 0);
        if (period === 'DAY' || (a === b && period !== 'MTD')) {
          pa = ps + d - 1;
          if (pa > pe) return null;
          pb = pa;
        } else if (a === monStartDn(baseYear, b)) {
          pa = ps;
          pb = Math.min(ps + (b - a), pe);
        } else {
          pa = Math.max(hxOff, a - 30);
          pb = Math.max(pa, b - 30);
        }
      }
      if (pa < hxOff || ca < hxOff) return null;
      const lflIds = hxIds.filter(
        (id) => hxAggRange([id], ca, cb).n > 0 && hxAggRange([id], pa, pb).n > 0,
      );
      if (!lflIds.length) return null;
      const o1 = hxAggRange(lflIds, ca, cb);
      const o2 = hxAggRange(lflIds, pa, pb);
      const x = o1.sv / Math.max(1, cb - ca + 1);
      const y = o2.sv / Math.max(1, pb - pa + 1);
      return y > 0 ? (x / y - 1) * 100 : null;
    };

    if (daily) {
      storeIds.forEach((id) => {
        const o = daily[id];
        if (!o) return;
        uN += sumRange(o.uN, a, b);
        uQ += sumRange(o.uQ, a, b);
        uV += sumRange(o.uV, a, b);
        onV += sumRange(o.onV, a, b);
        ofV += sumRange(o.ofV, a, b);
        pjV += sumRange(o.pjV, a, b);
      });
    }

    if (sales > 0 || target > 0) {
      return {
        sales,
        target,
        traffic: Math.round(traffic),
        trafficTarget: Math.round(trafficTarget),
        trx: Math.round(trx),
        trxTarget: Math.round(trxTarget),
        upt: uN > 0 ? uQ / uN : 2.4,
        aur: uQ > 0 ? uV / uQ : 115000,
        onlineSales: onV,
        offlineSales: ofV > 0 ? ofV : Math.max(0, sales - onV - pjV),
        projectSales: pjV,
        storesAchieved,
        lyWeighted: lySales > 0 ? ((sales - lySales) / lySales) * 100 : null,
        lwWeighted: period === 'YTD' ? null : calcHxVs('LW'),
        lmWeighted: period === 'YTD' ? null : calcHxVs('LM'),
        incentiveEst: incRes?.inc,
        incentivePotential: incRes?.pot,
        articlesOk: incRes?.nOk,
        articlesNo: incRes?.nNo,
      };
    }
  }

  if (!daily) return null;

  storeIds.forEach((id) => {
    const o = daily[id];
    if (!o) return;
    const sv = sumRange(o.sv, a, b);
    const tg = sumRange(o.tg, a, b);
    if (tg > 0 && sv >= tg) storesAchieved++;
    sales += sv;
    target += tg;
    traffic += sumRange(o.tr, a, b);
    trafficTarget += sumRange(o.trT, a, b);
    trx += sumRange(o.x, a, b);
    trxTarget += sumRange(o.xT, a, b);
    uN += sumRange(o.uN, a, b);
    uQ += sumRange(o.uQ, a, b);
    uV += sumRange(o.uV, a, b);
    onV += sumRange(o.onV, a, b);
    ofV += sumRange(o.ofV, a, b);
    pjV += sumRange(o.pjV, a, b);
  });

  if (sales <= 0 && target <= 0) return null;

  return {
    sales,
    target,
    traffic: Math.round(traffic),
    trafficTarget: Math.round(trafficTarget),
    trx: Math.round(trx),
    trxTarget: Math.round(trxTarget),
    upt: uN > 0 ? uQ / uN : 2.4,
    aur: uQ > 0 ? uV / uQ : 115000,
    onlineSales: onV,
    offlineSales: ofV > 0 ? ofV : Math.max(0, sales - onV - pjV),
    projectSales: pjV,
    storesAchieved,
    incentiveEst: incRes?.inc,
    incentivePotential: incRes?.pot,
    articlesOk: incRes?.nOk,
    articlesNo: incRes?.nNo,
  };
}

registerLivePeriodTotalsProvider(getLivePeriodTotalsFromBundle);

// ---------------------------------------------------------------------------
// LIVE PERIOD + STORE-REACTIVE MODULE MODELS (100% GAS PARITY)
// ---------------------------------------------------------------------------

export function getLivePeriodStorePerf(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  if (!bundle || (!bundle.daily?.stores && !bundle.hx?.cur)) return null;
  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;

  const storeSum = (id: string, fA: number, fB: number) => {
    const R = bundle.hx?.cur?.[id];
    const L = bundle.hx?.ly?.[id];
    if (R) {
      let st = 0;
      let sv = 0;
      let tt = 0;
      let tv = 0;
      let xt = 0;
      let xv = 0;
      let lyv = 0;
      let n = 0;
      const start = Math.max(0, fA - hxOff);
      const end = Math.min(R.length - 1, fB - hxOff);
      for (let i = start; i <= end; i++) {
        const r = R[i];
        if (!r || r[0] == null || r[1] == null) continue;
        st += r[0];
        sv += r[1];
        tt += r[2] || 0;
        tv += r[3] || 0;
        xt += r[4] || 0;
        xv += r[5] || 0;
        n++;
        const l = L?.[i];
        if (l && l[1] != null) lyv += l[1];
      }
      if (n > 0) return {sv, st, tv, tt, xv, xt, lyv, n};
    }
    const d = bundle.daily?.stores?.[id] ?? {};
    return {
      sv: sumRange(d.sv, fA, fB),
      st: sumRange(d.tg, fA, fB),
      tv: sumRange(d.tr, fA, fB),
      tt: sumRange(d.trT, fA, fB),
      xv: sumRange(d.x, fA, fB),
      xt: sumRange(d.xT, fA, fB),
      lyv: sumRange(d.sv, Math.max(0, shiftYearDn(baseYear, fA, -1)), Math.max(0, shiftYearDn(baseYear, fB, -1))),
      n: fB - fA + 1,
    };
  };

  return storeIds.map((id) => {
    const base = AREA7_STORES.find((s) => s.id === id) ?? BASE_STORE_MAP.get(id);
    const cur = storeSum(id, a, b);
    const lm = storeSum(id, lma, lmb);
    const wCur = storeSum(id, wa, wb);
    const wPrev = storeSum(id, pwa, pwb);
    const d = bundle.daily?.stores?.[id] ?? {};
    const c = bundle.core?.stores?.[id] ?? {};

    const uN = sumRange(d.uN, a, b);
    const uQ = sumRange(d.uQ, a, b);
    const uV = sumRange(d.uV, a, b);
    const onV = sumRange(d.onV, a, b);
    const pjV = sumRange(d.pjV, a, b);
    const upt = uN > 0 ? uQ / uN : (base?.upt ?? 0);
    const aur = uQ > 0 ? uV / uQ : (base?.aur ?? 0);

    const lyGrowth = growthVal(cur.sv, cur.lyv) ?? (base?.lyGrowth ?? 0);
    const lmGrowth =
      lm.n > 0 && cur.n > 0 && lm.sv > 0
        ? ((cur.sv / cur.n) / (lm.sv / lm.n) - 1) * 100
        : (base?.lmGrowth ?? 0);
    const lwGrowth = growthVal(wCur.sv, wPrev.sv) ?? (base?.lwGrowth ?? 0);

    const coreSales = sumRange(c.s, a, b) || cur.sv;
    const stratPct = [0, 1, 2, 3, 4].map((k) => {
      const val = sumRange(c[`p${k}s`], a, b);
      return coreSales > 0 ? (val / coreSales) * 100 : (base?.stratPct[k] ?? 0);
    }) as [number, number, number, number, number];

    return {
      ...(base ?? ({} as StoreRecord)),
      id,
      name: resolveStoreName(bundle, id),
      salesMtd: cur.sv,
      targetMtd: cur.st,
      lyGrowth,
      lmGrowth,
      lwGrowth,
      traffic: Math.round(cur.tv),
      trafficTarget: Math.round(cur.tt),
      trx: Math.round(cur.xv),
      trxTarget: Math.round(cur.xt),
      upt,
      aur,
      onlinePct: cur.sv > 0 ? (onV / cur.sv) * 100 : 0,
      projectPct: cur.sv > 0 ? (pjV / cur.sv) * 100 : 0,
      stratPct,
      xmasSales: sumRange(c.x0s, a, b),
      syncSales: sumRange(c.x1s, a, b),
      noriumSales: sumRange(c.x2s, a, b),
      discSales: sumRange(c.x3s, a, b),
      _lyCheck: sumRange(d.sv, lya, lyb),
    };
  });
}

export function getLiveSalesIdModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
  settingsOverride?: Partial<AppSettings>,
) {
  const bundle = activeGasBundle;
  if (!bundle?.sid?.emps || !bundle?.sid?.stores) return null;
  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {list, headcounts, hasLy} = buildLiveSalesIdMembers(bundle, storeIds, a, b, settingsOverride);
  const {lma, lmb, lya, lyb, wa, wb, pwa, pwb} = getCompBounds(baseYear, a, b);
  const C = bundle.core?.stores ?? {};
  const totAreaSales = csumStores(C, storeIds, 's', a, b) || list.reduce((acc, e) => acc + e.salesMtd, 0);

  const groupStats = ROLE_CODES.map((g) => {
    const sales = csumStores(C, storeIds, `j_${g}_s`, a, b);
    const salesLm = csumStores(C, storeIds, `j_${g}_s`, lma, lmb);
    const salesLy = csumStores(C, storeIds, `j_${g}_s`, lya, lyb);
    const salesW = csumStores(C, storeIds, `j_${g}_s`, wa, wb);
    const salesPw = csumStores(C, storeIds, `j_${g}_s`, pwa, pwb);
    const q = csumStores(C, storeIds, `j_${g}_q`, a, b);
    const r = csumStores(C, storeIds, `j_${g}_r`, a, b);
    const activeCount = list.filter((e) => e.role === g).length;
    return {
      code: g,
      sales,
      q,
      r,
      upt: r > 0 ? q / r : 0,
      count: activeCount,
      avg: activeCount > 0 ? sales / activeCount : 0,
      gLM: growthVal(sales, salesLm),
      gLY: growthVal(sales, salesLy),
      gLW: growthVal(salesW, salesPw),
    };
  });

  const gsAll = groupStats.reduce((acc, g) => acc + g.sales, 0);

  const storeShareRows = storeIds
    .map((id) => {
      const storeTotal = csumStores(C, [id], 's', a, b);
      const byRole: Record<RoleCode, number> = {ADV: 0, SPV: 0, CS: 0, CSH: 0, SPC: 0, OTH: 0};
      ROLE_CODES.forEach((g) => {
        byRole[g] = csumStores(C, [id], `j_${g}_s`, a, b);
      });
      const empsInStore = list.filter((e) => (e.perStoreSales?.[id] ?? 0) > 0);
      return {
        id,
        name: resolveStoreName(bundle, id),
        storeTotal,
        byRole,
        empCount: empsInStore.length,
        headcounts: headcounts[id] ?? {ADV: 0, SPV: 0, CS: 0, CSH: 0, SPC: 0, OTH: 0},
        topEmp: empsInStore.sort((x, y) => (y.perStoreSales?.[id] ?? 0) - (x.perStoreSales?.[id] ?? 0))[0],
      };
    })
    .filter((r) => r.storeTotal > 0 || r.empCount > 0);

  return {
    list,
    totAreaSales,
    gsAll,
    groupStats,
    storeShareRows,
    hasLy,
    periodLabel: `${formatDnShort(baseYear, a)} – ${formatDnShort(baseYear, b)}`,
  };
}

export function getLiveEmpDailySeries(
  empId: string,
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  if (!bundle?.sid?.stores) return null;
  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const byDn = new Map<number, {sales: number; prot: number}>();
  storeIds.forEach((id) => {
    const rows = bundle.sid?.stores?.[id] ?? [];
    rows.forEach((r) => {
      if (String(r[1]) !== empId) return;
      const dn = Number(r[0]);
      if (dn < a || dn > b) return;
      const cur = byDn.get(dn) ?? {sales: 0, prot: 0};
      cur.sales += Number(r[3] || 0);
      cur.prot += Number(r.length >= 7 ? r[6] : r[5]) || 0;
      byDn.set(dn, cur);
    });
  });

  const out: Array<{label: string; sales: number; prot: number}> = [];
  for (let dn = a; dn <= b; dn++) {
    const d = byDn.get(dn);
    out.push({
      label: formatDnShort(baseYear, dn),
      sales: d?.sales ?? 0,
      prot: d?.prot ?? 0,
    });
  }
  return out;
}

export function getLiveDuniaModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  const dp = bundle?.dept;
  if (!bundle || !dp?.stores || !dp.depts?.length) return null;

  const {a: rawA, b: rawB, baseYear} = getPeriodBounds(bundle, period, customRange);
  // Exact deptLast() logic from Index.html
  let dLast = -1;
  Object.values(dp.stores).forEach((storeMap) => {
    Object.values(storeMap).forEach((entry) => {
      const arr = entry.s;
      for (let i = arr.length - 1; i > dLast; i--) {
        if (arr[i] > 0) {
          dLast = i;
          break;
        }
      }
    });
  });
  const b = dLast >= 0 ? Math.min(rawB, dLast) : rawB;
  const a = Math.min(rawA, b);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);

  const sumDept = (deptName: string, ids: string[], fA: number, fB: number) => {
    let s = 0;
    let t = 0;
    ids.forEach((id) => {
      const e = dp.stores[id]?.[deptName];
      if (!e) return;
      s += sumRange(e.s, fA, fB);
      t += sumRange(e.t, fA, fB);
    });
    return {s, t};
  };

  const zonesList = dp.zones?.length
    ? dp.zones
    : ['HOME LIVING', 'HOBBIES & LIFESTYLE', 'HOME IMPROVEMENT', 'OTHER'];

  const zoneMeta = (z: string) => {
    const u = z.toUpperCase();
    if (u.includes('LIVING')) return {id: 'HL', label: 'Home Living', icon: '🏠', color: '#14b8a6'};
    if (u.includes('HOBBIES')) return {id: 'HB', label: 'Hobbies & Lifestyle', icon: '🎯', color: '#3b82f6'};
    if (u.includes('IMPROVEMENT')) return {id: 'HI', label: 'Home Improvement', icon: '🛠️', color: '#f59e0b'};
    return {id: 'OTH', label: 'Other', icon: '📦', color: '#94a3b8'};
  };

  const sumZone = (z: string, ids: string[], fA: number, fB: number) => {
    let s = 0;
    let t = 0;
    dp.depts.forEach(([deptName, zone]) => {
      if (z === 'ALL' || zone === z) {
        const res = sumDept(deptName, ids, fA, fB);
        s += res.s;
        t += res.t;
      }
    });
    return {s, t};
  };

  const zones = zonesList.map((z) => {
    const cur = sumZone(z, storeIds, a, b);
    const lm = sumZone(z, storeIds, lma, lmb);
    const ly = sumZone(z, storeIds, lya, lyb);
    const wCur = sumZone(z, storeIds, wa, wb);
    const wPrev = sumZone(z, storeIds, pwa, pwb);
    const meta = zoneMeta(z);
    return {
      rawZone: z,
      id: meta.id,
      name: meta.label,
      icon: meta.icon,
      color: meta.color,
      sales: cur.s,
      target: cur.t,
      ach: cur.t > 0 ? (cur.s / cur.t) * 100 : 0,
      gap: cur.s - cur.t,
      lw: growthVal(wCur.s, wPrev.s),
      lm: growthVal(cur.s, lm.s),
      ly: growthVal(cur.s, ly.s),
    };
  });

  const totSales = zones.reduce((acc, z) => acc + z.sales, 0);
  const totTarget = zones.reduce((acc, z) => acc + z.target, 0);

  const depts = dp.depts
    .map(([deptName, z]) => {
      const cur = sumDept(deptName, storeIds, a, b);
      const lm = sumDept(deptName, storeIds, lma, lmb);
      const ly = sumDept(deptName, storeIds, lya, lyb);
      const wCur = sumDept(deptName, storeIds, wa, wb);
      const wPrev = sumDept(deptName, storeIds, pwa, pwb);
      const meta = zoneMeta(z);
      return {
        name: deptName,
        rawZone: z,
        zoneId: meta.id,
        zoneName: meta.label,
        color: meta.color,
        sales: cur.s,
        target: cur.t,
        ach: cur.t > 0 ? (cur.s / cur.t) * 100 : 0,
        gap: cur.s - cur.t,
        share: totSales > 0 ? (cur.s / totSales) * 100 : 0,
        lw: growthVal(wCur.s, wPrev.s),
        lm: growthVal(cur.s, lm.s),
        ly: growthVal(cur.s, ly.s),
      };
    })
    .filter((d) => d.sales > 0 || d.target > 0);

  const storeZoneRows = storeIds
    .map((id) => {
      const perZone: Record<string, {sales: number; target: number; ach: number}> = {};
      let s = 0;
      let t = 0;
      zonesList.forEach((z) => {
        const res = sumZone(z, [id], a, b);
        perZone[z] = {sales: res.s, target: res.t, ach: res.t > 0 ? (res.s / res.t) * 100 : 0};
        s += res.s;
        t += res.t;
      });
      return {
        id,
        name: resolveStoreName(bundle, id),
        perZone,
        sales: s,
        target: t,
        ach: t > 0 ? (s / t) * 100 : 0,
      };
    })
    .filter((r) => r.sales > 0 || r.target > 0);

  // Real monthly trend Jan..current month
  const [yy] = dnToYmd(baseYear, b);
  const mons: Array<[number, number, string]> = [];
  for (let m = 1; m <= 12; m++) {
    const s0 = ymdToDn(baseYear, yy, m, 1);
    if (s0 <= b) {
      mons.push([s0, Math.min(monEndDn(baseYear, s0), b), MON_SHORT_ID[m - 1]]);
    }
  }
  const monthlyTrend = {
    labels: mons.map((m) => m[2]),
    series: zones.map((z) => ({
      id: z.id,
      name: z.name,
      color: z.color,
      data: mons.map(([mA, mB]) => {
        const res = sumZone(z.rawZone, storeIds, mA, mB);
        return res.t > 0 ? Number(((res.s / res.t) * 100).toFixed(1)) : null;
      }),
    })),
  };

  return {
    a,
    b,
    baseYear,
    clampedToLabel: b < rawB ? formatDnFull(baseYear, b) : null,
    rangeLabel: `${formatDnShort(baseYear, a)} – ${formatDnShort(baseYear, b)}`,
    zones,
    totSales,
    totTarget,
    totAch: totTarget > 0 ? (totSales / totTarget) * 100 : 0,
    depts,
    storeZoneRows,
    monthlyTrend,
    getDeptStoreBreakdown: (deptName: string) =>
      storeIds
        .map((id) => {
          const cur = sumDept(deptName, [id], a, b);
          const lm = sumDept(deptName, [id], lma, lmb);
          const ly = sumDept(deptName, [id], lya, lyb);
          const wCur = sumDept(deptName, [id], wa, wb);
          const wPrev = sumDept(deptName, [id], pwa, pwb);
          return {
            id,
            name: resolveStoreName(bundle, id),
            sales: cur.s,
            target: cur.t,
            ach: cur.t > 0 ? (cur.s / cur.t) * 100 : 0,
            gap: cur.s - cur.t,
            lw: growthVal(wCur.s, wPrev.s),
            lm: growthVal(cur.s, lm.s),
            ly: growthVal(cur.s, ly.s),
          };
        })
        .filter((r) => r.sales > 0 || r.target > 0),
    getDeptDailySeries: (deptName: string) => {
      const out: Array<{label: string; sales: number; target: number}> = [];
      for (let dn = a; dn <= b; dn++) {
        const res = sumDept(deptName, storeIds, dn, dn);
        out.push({label: formatDnShort(baseYear, dn), sales: res.s, target: res.t});
      }
      return out;
    },
    getZoneDailySeries: (rawZone: string) => {
      const out: Array<{label: string; sales: number; target: number}> = [];
      for (let dn = a; dn <= b; dn++) {
        const res = sumZone(rawZone, storeIds, dn, dn);
        out.push({label: formatDnShort(baseYear, dn), sales: res.s, target: res.t});
      }
      return out;
    },
    getStoreDeptsBreakdown: (storeId: string) =>
      dp.depts
        .map(([deptName, z]) => {
          const cur = sumDept(deptName, [storeId], a, b);
          const lm = sumDept(deptName, [storeId], lma, lmb);
          const ly = sumDept(deptName, [storeId], lya, lyb);
          const meta = zoneMeta(z);
          return {
            name: deptName,
            zoneId: meta.id,
            zoneName: meta.label,
            color: meta.color,
            sales: cur.s,
            target: cur.t,
            ach: cur.t > 0 ? (cur.s / cur.t) * 100 : 0,
            gap: cur.s - cur.t,
            lm: growthVal(cur.s, lm.s),
            ly: growthVal(cur.s, ly.s),
          };
        })
        .filter((r) => r.sales > 0 || r.target > 0),
  };
}

export function getLiveSegModel(
  period: PeriodKey,
  storeIds: string[],
  thresholds: number[],
  channelFilter: 'ALL' | 'OFFLINE' | 'ONLINE' | 'PROJECT',
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  const segSec = bundle?.seg;
  if (!bundle || !segSec?.edges?.length || !segSec?.stores) return null;

  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);
  const clsFilter =
    channelFilter === 'OFFLINE' ? 0 : channelFilter === 'ONLINE' ? 1 : channelFilter === 'PROJECT' ? 2 : -1;

  const edges = segSec.edges;
  const snappedTh = Array.from(
    new Set(
      thresholds
        .map((v) =>
          edges.reduce((best, e) => (Math.abs(e - v) < Math.abs(best - v) ? e : best), edges[1] ?? edges[0]),
        )
        .filter((v) => v > 0),
    ),
  ).sort((x, y) => x - y);

  const fmtAmt = (v: number) =>
    v >= 1e6
      ? `${(v / 1e6).toLocaleString('id-ID', {maximumFractionDigits: v % 1e6 ? 1 : 0})} jt`
      : `${Math.round(v / 1e3).toLocaleString('id-ID')} rb`;

  const defs = [];
  for (let i = 0; i <= snappedTh.length; i++) {
    const lo = i === 0 ? 0 : snappedTh[i - 1];
    const hi = i === snappedTh.length ? Infinity : snappedTh[i];
    const label =
      i === 0
        ? `< Rp ${fmtAmt(hi)}`
        : i === snappedTh.length
          ? `≥ Rp ${fmtAmt(lo)}`
          : `Rp ${fmtAmt(lo)} – ${fmtAmt(hi)}`;
    defs.push({idx: i, lo, hi, label});
  }
  const returIdx = snappedTh.length + 1;
  const allDefs = [...defs, {idx: returIdx, lo: -1, hi: 0, label: 'Retur / nilai negatif'}];

  const mapBin = (bin: number) =>
    bin >= edges.length ? returIdx : snappedTh.filter((t) => t <= edges[bin]).length;

  const aggRange = (ids: string[], fA: number, fB: number) => {
    const out = allDefs.map(() => ({rc: 0, s: 0, q: 0, sg: 0, ch: [0, 0, 0]}));
    ids.forEach((id) => {
      const rows = segSec.stores[id];
      if (!rows) return;
      for (const r of rows) {
        const [dn, bc, rc, s, q, sg] = r;
        if (dn < fA || dn > fB) continue;
        const bin = Math.floor(bc / 3);
        const c = bc % 3;
        if (clsFilter >= 0 && c !== clsFilter) continue;
        const o = out[mapBin(bin)];
        if (!o) continue;
        o.rc += rc || 0;
        o.s += s || 0;
        o.q += q || 0;
        o.sg += sg || 0;
        o.ch[c] += s || 0;
      }
    });
    return out;
  };

  const cur = aggRange(storeIds, a, b);
  const lm = aggRange(storeIds, lma, lmb);
  const ly = aggRange(storeIds, lya, lyb);
  const wCur = aggRange(storeIds, wa, wb);
  const wPrev = aggRange(storeIds, pwa, pwb);

  const sumBuckets = (arr: typeof cur) => {
    const t = arr.reduce(
      (acc, o) => ({rc: acc.rc + o.rc, s: acc.s + o.s, q: acc.q + o.q, sg: acc.sg + o.sg}),
      {rc: 0, s: 0, q: 0, sg: 0},
    );
    return {
      ...t,
      netSales: t.s - (arr[arr.length - 1]?.s || 0),
    };
  };

  const tot = sumBuckets(cur);
  const totLm = sumBuckets(lm);
  const totLy = sumBuckets(ly);
  const totWCur = sumBuckets(wCur);
  const totWPrev = sumBuckets(wPrev);

  const brackets = allDefs
    .map((d, i) => {
      const o = cur[i];
      return {
        idx: d.idx,
        label: d.label,
        lo: d.lo,
        hi: d.hi,
        trx: o.rc,
        trxShare: tot.rc > 0 ? (o.rc / tot.rc) * 100 : 0,
        sales: o.s,
        salesShare: tot.netSales > 0 ? (o.s / tot.netSales) * 100 : 0,
        basket: o.rc > 0 ? o.s / o.rc : 0,
        qty: o.q,
        upt: o.rc > 0 ? o.q / o.rc : 0,
        singlePct: o.rc > 0 ? (o.sg / o.rc) * 100 : 0,
        lw: growthVal(wCur[i].s, wPrev[i].s) ?? 0,
        lm: growthVal(o.s, lm[i].s) ?? 0,
        ly: growthVal(o.s, ly[i].s) ?? 0,
        offline: o.ch[0],
        online: o.ch[1],
        project: o.ch[2],
      };
    })
    .filter((r) => r.trx > 0);

  const bigIndices = defs.filter((d) => d.lo >= 1000000).map((d) => d.idx);
  const bigSales = bigIndices.reduce((acc, idx) => acc + (cur[idx]?.s || 0), 0);
  const storeRankings = storeIds
    .map((id) => {
      const stArr = aggRange([id], a, b);
      const stTot = sumBuckets(stArr);
      const bs = bigIndices.reduce((acc, idx) => acc + (stArr[idx]?.s || 0), 0);
      return {
        id,
        name: resolveStoreName(bundle, id),
        sales: stTot.netSales,
        trx: stTot.rc,
        bigPct: stTot.netSales > 0 ? (bs / stTot.netSales) * 100 : 0,
        singlePct: stTot.rc > 0 ? (stTot.sg / stTot.rc) * 100 : 0,
        basket: stTot.rc > 0 ? stTot.netSales / stTot.rc : 0,
        arr: stArr,
      };
    })
    .filter((s) => s.sales > 0 || s.trx > 0);

  return {
    brackets,
    storeRankings,
    totals: {
      trx: tot.rc,
      sales: tot.netSales,
      basket: tot.rc > 0 ? tot.netSales / tot.rc : 0,
      upt: tot.rc > 0 ? tot.q / tot.rc : 0,
      singlePct: tot.rc > 0 ? (tot.sg / tot.rc) * 100 : 0,
      bigTicketPct: tot.netSales > 0 ? (bigSales / tot.netSales) * 100 : 0,
      trxLm: growthVal(tot.rc, totLm.rc),
      trxLy: growthVal(tot.rc, totLy.rc),
      trxLw: growthVal(totWCur.rc, totWPrev.rc),
      salesLm: growthVal(tot.netSales, totLm.netSales),
      salesLy: growthVal(tot.netSales, totLy.netSales),
      salesLw: growthVal(totWCur.netSales, totWPrev.netSales),
    },
    getBracketDailySeries: (bracketIdx: number) => {
      const out: Array<{label: string; sales: number; trx: number}> = [];
      for (let dn = a; dn <= b; dn++) {
        const arr = aggRange(storeIds, dn, dn);
        const o = arr[bracketIdx] ?? {s: 0, rc: 0};
        out.push({label: formatDnShort(baseYear, dn), sales: o.s, trx: o.rc});
      }
      return out;
    },
  };
}

export function getLiveStratModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  const C = bundle?.core?.stores;
  if (!bundle || !C) return null;

  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);
  const monA = monStartDn(baseYear, a);
  const monB = monEndDn(baseYear, b);
  const incRes = computeLiveIncEngine(storeIds, a, b, bundle);

  const areaSales = csumStores(C, storeIds, 's', a, b);
  const kpiVals = [0, 1, 2, 3, 4].map((k) => {
    const val = csumStores(C, storeIds, `p${k}s`, a, b);
    const valLm = csumStores(C, storeIds, `p${k}s`, lma, lmb);
    const valLy = csumStores(C, storeIds, `p${k}s`, lya, lyb);
    const valW = csumStores(C, storeIds, `p${k}s`, wa, wb);
    const valPw = csumStores(C, storeIds, `p${k}s`, pwa, pwb);
    return {
      k,
      val,
      pct: areaSales > 0 ? (val / areaSales) * 100 : 0,
      lw: growthVal(valW, valPw),
      lm: growthVal(val, valLm),
      ly: growthVal(val, valLy),
    };
  });

  const storeRows = storeIds
    .map((id) => {
      const sMap = C[id] ?? {};
      const tot = sumRange(sMap.s, a, b);
      const mt = sumRange(bundle.daily?.stores?.[id]?.tg, monA, monB);
      const vals = [0, 1, 2, 3, 4].map((k) => sumRange(sMap[`p${k}s`], a, b));
      const pcts = vals.map((v) => (tot > 0 ? (v / tot) * 100 : 0)) as [number, number, number, number, number];
      const sum5 = vals.reduce((acc, v) => acc + v, 0);
      const lmTot = sumRange(sMap.s, lma, lmb);
      const lyTot = sumRange(sMap.s, lya, lyb);
      return {
        id,
        tot,
        mt,
        ach: mt > 0 ? (tot / mt) * 100 : 0,
        share: areaSales > 0 ? (tot / areaSales) * 100 : 0,
        vals,
        pcts,
        sum5,
        p5: tot > 0 ? (sum5 / tot) * 100 : 0,
        inc: incRes?.store[id]?.inc ?? 0,
        gLM: growthVal(tot, lmTot),
        gLY: growthVal(tot, lyTot),
      };
    })
    .filter((r) => r.tot > 0);

  return {
    areaSales,
    kpiVals,
    sum5: kpiVals.reduce((acc, x) => acc + x.val, 0),
    p5: areaSales > 0 ? (kpiVals.reduce((acc, x) => acc + x.val, 0) / areaSales) * 100 : 0,
    storeRows,
    getStratDailySeries: (k: number) => {
      const out: Array<{label: string; value: number; pct: number}> = [];
      for (let dn = a; dn <= b; dn++) {
        const v = csumStores(C, storeIds, `p${k}s`, dn, dn);
        const tot = csumStores(C, storeIds, 's', dn, dn);
        out.push({label: formatDnShort(baseYear, dn), value: v, pct: tot > 0 ? (v / tot) * 100 : 0});
      }
      return out;
    },
  };
}

export function getLiveIncModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  if (!bundle?.inc) return null;
  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const res = computeLiveIncEngine(storeIds, a, b, bundle);
  if (!res) return null;

  const lmA = Math.max(0, shiftMonthDn(baseYear, a, -1));
  const lmB = Math.max(lmA, shiftMonthDn(baseYear, b, -1));
  const lmRes = computeLiveIncEngine(storeIds, lmA, lmB, bundle);
  const salesTot =
    csumStores(bundle.core?.stores, storeIds, 's', a, b) ||
    Object.values(res.store).reduce((acc, s) => acc + s.sales, 0);

  const empMeta = bundle.sid?.emps ?? {};
  const roleMap = new Map(ROLE_LIST.map((r) => [r.code, r.name]));

  const storeRows = storeIds
    .map((id) => {
      const s = res.store[id] || {id, inc: 0, pot: 0, sales: 0, qOk: 0, nOk: 0, nAll: 0};
      const tot = csumStores(bundle.core?.stores, [id], 's', a, b);
      return {
        id,
        name: resolveStoreName(bundle, id),
        size: resolveStoreSize(bundle, id),
        inc: s.inc,
        pot: s.pot,
        sales: s.sales,
        totSales: tot,
        qOk: s.qOk,
        nOk: s.nOk,
        nAll: s.nAll,
        ratio: tot > 0 ? (s.inc / tot) * 100 : 0,
      };
    })
    .filter((r) => r.nAll > 0 || r.totSales > 0);

  const empRows = Object.values(res.emp)
    .map((e) => {
      const m = empMeta[e.empId];
      const role = normalizeRoleCode(m?.[1]);
      return {
        empId: e.empId,
        name: m?.[0] || `Karyawan ${e.empId}`,
        role,
        roleLabel: m?.[2] || roleMap.get(role) || role,
        stores: Object.keys(e.stores),
        storeNames: Object.keys(e.stores).map((id) => resolveStoreName(bundle, id)).join(', '),
        inc: e.inc,
        items: e.items,
      };
    })
    .sort((x, y) => y.inc - x.inc);

  const ad = bundle.inc.adhoc;
  const adhocCats = ad?.cats ?? [];
  const adhocRows = (ad?.rows ?? [])
    .filter((r) => storeIds.includes(r.id))
    .map((r) => ({
      storeId: r.id,
      storeName: resolveStoreName(bundle, r.id),
      cats: (r.cats ?? []).map((c) => ({
        t100: c?.[0] ?? 0,
        i100: c?.[1] ?? 0,
        t130: c?.[2] ?? 0,
        i130: c?.[3] ?? 0,
      })),
    }));

  return {
    ...res,
    salesTot,
    vsLmPct: growthVal(res.inc, lmRes?.inc ?? 0),
    storeRows,
    empRows,
    adhocCats,
    adhocRows,
    p100: Number(ad?.p100 ?? 0),
    p130: Number(ad?.p130 ?? 0),
  };
}

export function getLiveXmasModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  if (!bundle?.core?.stores) return null;

  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);
  const C = bundle.core.stores;
  const xmT = bundle.boot?.meta?.xmT;
  const totSales = csumStores(C, storeIds, 's', a, b);
  const lastDn = bundle.boot?.meta?.lastDn ?? b;

  const xTarget = (k: number, id: string, fA: number, fB: number): number | null => {
    if (!xmT) return null;
    if (k === 0) {
      const t = xmT.xmas?.[id];
      if (!t) return null;
      const [y, m] = dnToYmd(baseYear, fB);
      if (m === 11 || (fA <= ymdToDn(baseYear, y, 11, 30) && fB >= ymdToDn(baseYear, y, 11, 1))) {
        return t[0];
      }
      return m === 12 ? t[1] - t[0] : null;
    }
    if (k === 1) {
      const t = xmT.sync?.[id];
      if (!t) return null;
      let sum = 0;
      const m1 = dnToYmd(baseYear, fA)[1];
      const m2 = dnToYmd(baseYear, fB)[1];
      for (let m = m1; m <= m2; m++) sum += t[m - 1] || 0;
      return sum > 0 ? sum : null;
    }
    return null;
  };

  const categories = [0, 1, 2, 3].map((k) => {
    const s = csumStores(C, storeIds, `x${k}s`, a, b);
    const q = csumStores(C, storeIds, `x${k}q`, a, b);
    const lm = csumStores(C, storeIds, `x${k}s`, lma, lmb);
    const ly = csumStores(C, storeIds, `x${k}s`, lya, lyb);
    const wCur = csumStores(C, storeIds, `x${k}s`, wa, wb);
    const wPrev = csumStores(C, storeIds, `x${k}s`, pwa, pwb);
    let t: number | null = null;
    storeIds.forEach((id) => {
      const x = xTarget(k, id, a, b);
      if (x && x > 0) t = (t ?? 0) + x;
    });
    return {
      idx: k as 0 | 1 | 2 | 3,
      sales: s,
      qty: q,
      target: t,
      ach: t && t > 0 ? (s / t) * 100 : null,
      share: totSales > 0 ? (s / totSales) * 100 : 0,
      lw: growthVal(wCur, wPrev),
      lm: growthVal(s, lm),
      ly: growthVal(s, ly),
    };
  });

  const storeRows = storeIds
    .map((id) => {
      const sTot = csumStores(C, [id], 's', a, b);
      const cats = [0, 1, 2, 3].map((k) => {
        const s = csumStores(C, [id], `x${k}s`, a, b);
        const q = csumStores(C, [id], `x${k}q`, a, b);
        const t = xTarget(k, id, a, b);
        return {
          s,
          q,
          t,
          ach: t && t > 0 ? (s / t) * 100 : null,
          share: sTot > 0 ? (s / sTot) * 100 : 0,
        };
      });
      return {id, name: resolveStoreName(bundle, id), storeSales: sTot, cats};
    })
    .filter((r) => r.storeSales > 0);

  // Focus articles from bundle.xm
  const xmNames = bundle.xm?.names ?? {};
  const xmStores = bundle.xm?.stores ?? {};
  const articlesMap = new Map<
    string,
    {sku: string; name: string; catIdx: 0 | 1 | 2 | 3; batch?: string; qty: number; sales: number; byStore: Record<string, number>}
  >();
  storeIds.forEach((id) => {
    const rows = xmStores[id] ?? [];
    rows.forEach((r) => {
      const [dn, catIdx, art, q, v] = r;
      if (dn < a || dn > b) return;
      const k = (catIdx >= 0 && catIdx <= 3 ? catIdx : 0) as 0 | 1 | 2 | 3;
      const key = `${k}|${art}`;
      const existing = articlesMap.get(key) ?? {
        sku: art,
        name: xmNames[art]?.[0] || art,
        catIdx: k,
        batch: xmNames[art]?.[1] || undefined,
        qty: 0,
        sales: 0,
        byStore: {},
      };
      existing.qty += q || 0;
      existing.sales += v || 0;
      existing.byStore[id] = (existing.byStore[id] || 0) + (v || 0);
      articlesMap.set(key, existing);
    });
  });

  const articles = Array.from(articlesMap.values())
    .map((x) => {
      const topStoreId =
        Object.entries(x.byStore).sort((p, q) => q[1] - p[1])[0]?.[0] || storeIds[0] || '';
      return {
        sku: x.sku,
        name: x.name,
        catIdx: x.catIdx,
        batch: x.batch,
        qty: x.qty,
        sales: x.sales,
        topStoreId,
      };
    })
    .sort((x, y) => y.sales - x.sales);

  // Discontinue per batch
  const batchMap = new Map<
    string,
    {batch: string; sales: number; soldQty: number; soldSkus: number; remQty: number; remValue: number}
  >();
  articles
    .filter((aRow) => aRow.catIdx === 3)
    .forEach((aRow) => {
      const bt = aRow.batch || 'Tanpa batch';
      const cur = batchMap.get(bt) ?? {batch: bt, sales: 0, soldQty: 0, soldSkus: 0, remQty: 0, remValue: 0};
      cur.sales += aRow.sales;
      cur.soldQty += aRow.qty;
      cur.soldSkus++;
      batchMap.set(bt, cur);
    });
  const discBatch = bundle.inv?.disc?.batch ?? {};
  Object.entries(discBatch).forEach(([bt, stMap]) => {
    const cur = batchMap.get(bt) ?? {batch: bt, sales: 0, soldQty: 0, soldSkus: 0, remQty: 0, remValue: 0};
    storeIds.forEach((id) => {
      const tuple = stMap[id];
      if (tuple) {
        cur.remQty += tuple[1] || 0;
        cur.remValue += tuple[2] || 0;
      }
    });
    batchMap.set(bt, cur);
  });
  const batches = Array.from(batchMap.values())
    .map((x) => ({
      ...x,
      sellThrough: x.soldQty + x.remQty > 0 ? (x.soldQty / (x.soldQty + x.remQty)) * 100 : 0,
    }))
    .sort(
      (x, y) =>
        (Number(x.batch.replace(/\D/g, '')) || 99) - (Number(y.batch.replace(/\D/g, '')) || 99),
    );

  // Christmas Nov-Dec cumulative curve (matches Index.html lines 2179-2180)
  const y0 = dnToYmd(baseYear, b)[0];
  const xs = ymdToDn(baseYear, y0, 11, 1);
  const xe = ymdToDn(baseYear, y0, 12, 31);
  let fullTarget = 0;
  storeIds.forEach((id) => {
    const t = xmT?.xmas?.[id];
    if (t && t[1]) fullTarget += t[1];
  });
  let cum = 0;
  const xmasCurve: Array<{label: string; daily: number; cum: number | null; targetLinear: number | null}> = [];
  for (let dn = xs; dn <= xe; dn++) {
    const v = dn <= lastDn ? csumStores(C, storeIds, 'x0s', dn, dn) : 0;
    cum += v;
    xmasCurve.push({
      label: formatDnShort(baseYear, dn),
      daily: v,
      cum: dn <= lastDn ? cum : null,
      targetLinear: fullTarget > 0 ? (fullTarget * (dn - xs + 1)) / (xe - xs + 1) : null,
    });
  }

  return {
    categories,
    storeRows,
    articles,
    batches,
    xmasCurve,
    xmasSeasonYear: y0,
    xmasFullTarget: fullTarget,
  };
}

export function getLiveUptModel(
  period: PeriodKey,
  storeIds: string[],
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  const C = bundle?.core?.stores;
  if (!bundle || !C) return null;

  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const {wa, wb, pwa, pwb, lma, lmb, lya, lyb} = getCompBounds(baseYear, a, b);
  const D = bundle.daily?.stores ?? {};
  const U = bundle.upt?.stores ?? {};

  // b1..b5 distribution from core
  const bins = [1, 2, 3, 4, 5].map((i) => csumStores(C, storeIds, `b${i}`, a, b));
  const bTot = bins.reduce((acc, v) => acc + v, 0);
  const itemShareBars = bins.map((v, idx) => ({
    label: idx === 4 ? '5+ Item' : `${idx + 1} Item`,
    count: v,
    pct: bTot > 0 ? (v / bTot) * 100 : 0,
    color: ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#6a4cff'][idx],
  }));

  // Channel UPT from seg (fallback to core/daily ratio)
  const segModel = getLiveSegModel(period, storeIds, [100000, 250000, 500000, 1000000, 2500000, 5000000], 'ALL', customRange);
  const chUpt = ([0, 1, 2] as const).map((clsIdx) => {
    const chKey = clsIdx === 0 ? 'OFFLINE' : clsIdx === 1 ? 'ONLINE' : 'PROJECT';
    const sm = getLiveSegModel(period, storeIds, [100000, 250000, 500000, 1000000, 2500000, 5000000], chKey, customRange);
    const meta = [
      {name: 'Offline Store', color: '#14b8a6'},
      {name: 'Online / Omni', color: '#ef4444'},
      {name: 'Project / B2B', color: '#f59e0b'},
    ][clsIdx];
    return {
      name: meta.name,
      upt: sm?.totals.upt ?? 0,
      trx: sm?.totals.trx ?? 0,
      color: meta.color,
    };
  });

  // Role UPT from core j_GRP_q / j_GRP_r
  const roleColors: Record<RoleCode, string> = {
    ADV: '#6a4cff',
    SPC: '#ec4899',
    SPV: '#3b82f6',
    CS: '#10b981',
    CSH: '#f59e0b',
    OTH: '#94a3b8',
  };
  const roleNames: Record<RoleCode, string> = {
    ADV: 'Advisor',
    SPC: 'Sales Specialist',
    SPV: 'Store Supervisor',
    CS: 'Customer Service',
    CSH: 'Cashier',
    OTH: 'Lainnya',
  };
  const roleUpt = ROLE_CODES.map((g) => {
    const q = csumStores(C, storeIds, `j_${g}_q`, a, b);
    const r = csumStores(C, storeIds, `j_${g}_r`, a, b);
    return {code: g, name: roleNames[g], upt: r > 0 ? q / r : 0, trx: r, color: roleColors[g]};
  }).filter((x) => x.trx > 0);

  // Weekday pattern Mon..Sun (index 1..6, 0) from daily uQ, uN, uV
  const dowAcc = Array.from({length: 7}, () => ({q: 0, n: 0, v: 0}));
  for (let dn = a; dn <= b; dn++) {
    const dw = dnDow(baseYear, dn);
    dowAcc[dw].q += csumStores(D, storeIds, 'uQ', dn, dn);
    dowAcc[dw].n += csumStores(D, storeIds, 'uN', dn, dn);
    dowAcc[dw].v += csumStores(D, storeIds, 'uV', dn, dn);
  }
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const weekdayPattern = [1, 2, 3, 4, 5, 6, 0].map((dw) => {
    const o = dowAcc[dw];
    return {
      day: dayNames[dw],
      upt: o.n > 0 ? o.q / o.n : 0,
      aur: o.q > 0 ? o.v / o.q : 0,
      trx: Math.round(o.n),
    };
  });

  // Department UPT from bundle.upt.stores
  const deptUptMap = new Map<string, {name: string; qty: number; struk: number}>();
  storeIds.forEach((id) => {
    const stUpt = U[id];
    if (!stUpt) return;
    Object.entries(stUpt).forEach(([deptName, val]) => {
      if (!val || Array.isArray(val)) return;
      const q = sumRange(val.q, a, b);
      const r = sumRange(val.r, a, b);
      if (r <= 0 && q <= 0) return;
      const cur = deptUptMap.get(deptName) ?? {name: deptName, qty: 0, struk: 0};
      cur.qty += q;
      cur.struk += r;
      deptUptMap.set(deptName, cur);
    });
  });
  const deptUpts = Array.from(deptUptMap.values())
    .filter((d) => d.struk > 0)
    .map((d) => ({...d, upt: d.qty / d.struk}))
    .sort((x, y) => y.upt - x.upt);

  // Store-level UPT rows
  const storeRows = storeIds
    .map((id) => {
      const q = sumRange(D[id]?.uQ, a, b);
      const n = sumRange(D[id]?.uN, a, b);
      const v = sumRange(D[id]?.uV, a, b);
      const qLm = sumRange(D[id]?.uQ, lma, lmb);
      const nLm = sumRange(D[id]?.uN, lma, lmb);
      const qLy = sumRange(D[id]?.uQ, lya, lyb);
      const nLy = sumRange(D[id]?.uN, lya, lyb);
      const qW = sumRange(D[id]?.uQ, wa, wb);
      const nW = sumRange(D[id]?.uN, wa, wb);
      const qPw = sumRange(D[id]?.uQ, pwa, pwb);
      const nPw = sumRange(D[id]?.uN, pwa, pwb);
      const upt = n > 0 ? q / n : 0;
      const aur = q > 0 ? v / q : 0;
      const basket = n > 0 ? v / n : 0;
      return {
        id,
        name: resolveStoreName(bundle, id),
        upt,
        aur,
        struk: n,
        qty: q,
        basket,
        lw: growthVal(nW > 0 ? qW / nW : 0, nPw > 0 ? qPw / nPw : 0),
        lm: growthVal(upt, nLm > 0 ? qLm / nLm : 0),
        ly: growthVal(upt, nLy > 0 ? qLy / nLy : 0),
      };
    })
    .filter((r) => r.struk > 0 || r.qty > 0);

  return {
    itemShareBars,
    bTot,
    singlePct: bTot > 0 ? (bins[0] / bTot) * 100 : 0,
    segAvailable: Boolean(segModel),
    chUpt,
    roleUpt,
    weekdayPattern,
    deptUpts,
    storeRows,
    getStoreDeptUpts: (storeId: string) => {
      const stUpt = U[storeId] ?? {};
      return Object.entries(stUpt)
        .filter(([, val]) => val && !Array.isArray(val))
        .map(([deptName, val]) => {
          const obj = val as {q: number[]; r: number[]};
          const q = sumRange(obj.q, a, b);
          const r = sumRange(obj.r, a, b);
          return {name: deptName, qty: q, struk: r, upt: r > 0 ? q / r : 0};
        })
        .filter((d) => d.struk > 0)
        .sort((x, y) => y.upt - x.upt);
    },
  };
}

export function getLiveInvModel(storeIds: string[]) {
  const bundle = activeGasBundle;
  const V = bundle?.inv;
  if (!bundle || !V?.stores?.length) return null;

  const storeSet = new Set(storeIds);
  const allStores = V.stores;
  const selStores = allStores.filter((s) => storeSet.has(s.id));

  const storeDetails = selStores.map((s) => {
    const rec = AREA7_STORES.find((x) => x.id === s.id);
    const sloc = s.sloc ?? {};
    const getSloc = (k: string) => ({
      sku: Number(sloc[k]?.[0] ?? 0),
      qty: Number(sloc[k]?.[1] ?? 0),
      val: Number(sloc[k]?.[2] ?? 0),
    });
    const getCls = (k: 'laku' | 'sedang' | 'lambat' | 'mati') => ({
      sku: Number(s.cls?.[k]?.[0] ?? 0),
      qty: Number(s.cls?.[k]?.[1] ?? 0),
      val: Number(s.cls?.[k]?.[2] ?? 0),
    });
    const fallbackStore: StoreRecord =
      rec ?? {
        ...(AREA7_STORES[0] ?? ({} as StoreRecord)),
        id: s.id,
        name: resolveStoreName(bundle, s.id),
        stockValue: s.val,
        mos: s.mos,
        skuCount: s.sku,
        deadStockValue: Number(s.cls?.mati?.[2] ?? 0),
        minusSkuCount: Number(s.minus?.[0] ?? 0),
        minusValue: Math.abs(Number(s.minus?.[2] ?? 0)),
      };
    return {
      store: {
        ...fallbackStore,
        stockValue: s.val,
        mos: s.mos,
        skuCount: s.sku,
        deadStockValue: Number(s.cls?.mati?.[2] ?? 0),
        minusSkuCount: Number(s.minus?.[0] ?? 0),
        minusValue: Math.abs(Number(s.minus?.[2] ?? 0)),
      },
      luasSqm: Number(s.luas || 0),
      avgSalesMonth: Number(s.avg || 0),
      ytdSales: Number(s.ytd || 0),
      qtyStock: Number(s.qty || 0),
      slocRaw: sloc,
      slocs: {
        '1000': getSloc('1000'),
        '1001': getSloc('1001'),
        '1002': getSloc('1002'),
        '1005': getSloc('1005'),
        '2000': getSloc('2000'),
      },
      cond: {
        laku: getCls('laku'),
        sedang: getCls('sedang'),
        lambat: getCls('lambat'),
        mati: getCls('mati'),
      },
    };
  });

  // Department inventory matrix across all selected stores
  const idxInV = allStores
    .map((s, i) => (storeSet.has(s.id) ? i : -1))
    .filter((i) => i >= 0);
  const totalSelVal = storeDetails.reduce((acc, s) => acc + s.store.stockValue, 0);
  const deptRows = (V.dept ?? [])
    .map(([deptName, tuples]) => {
      let sku = 0;
      let qty = 0;
      let val = 0;
      idxInV.forEach((i) => {
        const tp = tuples[i];
        if (tp) {
          sku += tp[0] || 0;
          qty += tp[1] || 0;
          val += tp[2] || 0;
        }
      });
      return {
        name: deptName,
        sku,
        qty,
        val,
        share: totalSelVal > 0 ? (val / totalSelVal) * 100 : 0,
        byStore: allStores.map((s, i) => ({storeId: s.id, val: tuples[i]?.[2] ?? 0})),
      };
    })
    .filter((d) => d.val !== 0 || d.sku > 0)
    .sort((x, y) => y.val - x.val);

  const proposals = (V.proposals ?? [])
    .filter((r) => storeSet.has(r[3]) || storeSet.has(r[5]))
    .map((r) => ({
      sku: String(r[0]),
      name: String(r[1]),
      dept: String(r[2]),
      fromId: String(r[3]),
      fromStock: Number(r[4] || 0),
      toId: String(r[5]),
      toStock: Number(r[6] || 0),
      toAvgMonth: Number(r[7] || 0),
      qty: Number(r[8] || 0),
      value: Number(r[9] || 0),
    }));

  const deadItems = (V.matiList ?? [])
    .filter((r) => storeSet.has(r[0]))
    .map((r) => ({
      storeId: String(r[0]),
      sku: String(r[1]),
      name: String(r[2]),
      dept: String(r[3]),
      qty: Number(r[4] || 0),
      value: Number(r[5] || 0),
    }));

  const minusItems = (V.minusList ?? [])
    .filter((r) => storeSet.has(r[0]))
    .map((r) => ({
      storeId: String(r[0]),
      sku: String(r[1]),
      name: String(r[2]),
      dept: String(r[3]),
      sloc: String(r[4] || ''),
      qty: Number(r[5] || 0),
      value: Number(r[6] || 0),
    }));

  const noMasterItems = (V.noMaster ?? []).map((r) => ({
    sku: String(r[0]),
    name: String(r[1]),
    storesWithStock: Number(r[2] || 0),
    qtyStock: Number(r[3] || 0),
    valStock: Number(r[4] || 0),
    sold90d: Number(r[5] || 0),
  }));

  return {
    asof: V.asof || '',
    soldDays: V.soldDays || 84,
    storeDetails,
    deptRows,
    proposals,
    proposalTotalCount: V.proposalN ?? proposals.length,
    proposalTotalVal: V.proposalVal ?? proposals.reduce((a, b) => a + b.value, 0),
    deadItems,
    minusItems,
    noMasterItems,
    noMasterTotalCount: V.noMasterN ?? noMasterItems.length,
    discBatches: Object.entries(V.disc?.batch ?? {})
      .sort(
        ([a], [b]) => (Number(a.replace(/\D/g, '')) || 99) - (Number(b.replace(/\D/g, '')) || 99),
      )
      .map(([batch, map]) => {
        let sku = 0;
        let qty = 0;
        let val = 0;
        storeIds.forEach((id) => {
          const x = map[id];
          if (x) {
            sku += x[0] || 0;
            qty += x[1] || 0;
            val += x[2] || 0;
          }
        });
        return {batch, sku, qty, val};
      }),
  };
}

export function getLiveForecastSummary(storeIds: string[]) {
  const bundle = activeGasBundle;
  if (!bundle || (!bundle.daily?.stores && !bundle.hx?.cur)) return null;

  const {b: t, baseYear} = getPeriodBounds(bundle, 'MTD');
  const monS = monStartDn(baseYear, t);
  const monE = monEndDn(baseYear, t);
  const elapsedDays = Math.max(1, t - monS + 1);
  const remainingDays = Math.max(0, monE - t);

  const dayVal = (ids: string[], dn: number, kind: 'sales' | 'target'): number => {
    const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;
    const idx = dn - hxOff;
    if (bundle.hx?.cur && idx >= 0) {
      let sum = 0;
      let hit = false;
      ids.forEach((id) => {
        const r = bundle.hx?.cur?.[id]?.[idx];
        if (r && r[0] != null && r[1] != null) {
          sum += kind === 'sales' ? r[1] : r[0];
          hit = true;
        }
      });
      if (hit) return sum;
    }
    return csumStores(bundle.daily?.stores, ids, kind === 'sales' ? 'sv' : 'tg', dn, dn);
  };

  const calcOne = (ids: string[]) => {
    let mtd = 0;
    let fullTarget = 0;
    for (let dn = monS; dn <= t; dn++) mtd += dayVal(ids, dn, 'sales');
    for (let dn = monS; dn <= monE; dn++) fullTarget += dayVal(ids, dn, 'target');
    let proj = mtd;
    for (let d = t + 1; d <= monE; d++) {
      let s = 0;
      let c = 0;
      for (let w = 1; w <= 3; w++) {
        const j = d - 7 * w;
        if (j <= t && j >= monS) {
          s += dayVal(ids, j, 'sales');
          c++;
        }
      }
      proj += c > 0 ? s / c : mtd / elapsedDays;
    }
    const dailyPace = mtd / elapsedDays;
    const projAch = fullTarget > 0 ? (proj / fullTarget) * 100 : 0;
    const doneAch = fullTarget > 0 ? (mtd / fullTarget) * 100 : 0;
    const needPerDay = remainingDays > 0 ? Math.max(0, fullTarget - mtd) / remainingDays : 0;
    return {mtd, fullTarget, proj, projAch, doneAch, dailyPace, needPerDay};
  };

  const area = calcOne(storeIds);
  const perStore = storeIds
    .map((id) => {
      const store =
        AREA7_STORES.find((s) => s.id === id) ??
        ({...(AREA7_STORES[0] ?? {}), id, name: resolveStoreName(bundle, id)} as StoreRecord);
      const r = calcOne([id]);
      return {
        store,
        doneAch: r.doneAch,
        proj: r.proj,
        projAch: r.projAch,
        needPerDay: r.needPerDay,
        pacePerDay: r.dailyPace,
      };
    })
    .filter((r) => r.proj > 0 || r.store.targetMtd > 0)
    .sort((x, y) => x.projAch - y.projAch);

  return {
    ...area,
    remainingDays,
    elapsedDays,
    perStore,
  };
}

export function getLiveMetricDailySeries(
  metric: 'sales' | 'traffic' | 'trx' | 'basket' | 'conv' | 'upt' | 'aur' | 'online' | 'offline' | 'project',
  storeIds: string[],
  period: PeriodKey,
  customRange?: CustomDateRange,
) {
  const bundle = activeGasBundle;
  if (!bundle || (!bundle.daily?.stores && !bundle.hx?.cur)) return null;

  const {a, b, baseYear} = getPeriodBounds(bundle, period, customRange);
  const startDn = period === 'DAY' ? Math.max(monStartDn(baseYear, b), b - 13) : a;
  const endDn = period === 'MTD' ? monEndDn(baseYear, b) : b;
  const lastActualDn = bundle.boot?.meta?.lastDn ?? b;
  const D = bundle.daily?.stores ?? {};
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;

  const out: Array<{label: string; actual: number; target: number; ly?: number | null}> = [];
  const step = endDn - startDn + 1 > 60 ? Math.ceil((endDn - startDn + 1) / 40) : 1;

  for (let dn = startDn; dn <= endDn; dn += step) {
    const sA = dn;
    const sB = Math.min(endDn, dn + step - 1);
    const label = period === 'MTD' && step === 1 ? String(dnToYmd(baseYear, sA)[2]) : formatDnShort(baseYear, sA);
    const isFuture = sA > lastActualDn;

    let sv = 0;
    let tg = 0;
    let tr = 0;
    let trT = 0;
    let x = 0;
    let xT = 0;
    let lyVal: number | null = null;

    if (bundle.hx?.cur) {
      let lySum = 0;
      let lyAny = false;
      storeIds.forEach((id) => {
        const R = bundle.hx?.cur?.[id];
        const L = bundle.hx?.ly?.[id];
        if (!R) return;
        const i0 = Math.max(0, sA - hxOff);
        const i1 = Math.min(R.length - 1, sB - hxOff);
        for (let i = i0; i <= i1; i++) {
          const r = R[i];
          if (r) {
            tg += r[0] || 0;
            if (!isFuture) sv += r[1] || 0;
            trT += r[2] || 0;
            if (!isFuture) tr += r[3] || 0;
            xT += r[4] || 0;
            if (!isFuture) x += r[5] || 0;
          }
          const l = L?.[i];
          if (l && l[1] != null) {
            lySum += l[1];
            lyAny = true;
          }
        }
      });
      if (lyAny) lyVal = lySum;
    }

    if (sv === 0 && tg === 0 && Object.keys(D).length > 0) {
      if (!isFuture) sv = csumStores(D, storeIds, 'sv', sA, sB);
      tg = csumStores(D, storeIds, 'tg', sA, sB);
      if (!isFuture) tr = csumStores(D, storeIds, 'tr', sA, sB);
      trT = csumStores(D, storeIds, 'trT', sA, sB);
      if (!isFuture) x = csumStores(D, storeIds, 'x', sA, sB);
      xT = csumStores(D, storeIds, 'xT', sA, sB);
    }

    const uN = isFuture ? 0 : csumStores(D, storeIds, 'uN', sA, sB);
    const uQ = isFuture ? 0 : csumStores(D, storeIds, 'uQ', sA, sB);
    const uV = isFuture ? 0 : csumStores(D, storeIds, 'uV', sA, sB);
    const onV = isFuture ? 0 : csumStores(D, storeIds, 'onV', sA, sB);
    const ofV = isFuture ? 0 : csumStores(D, storeIds, 'ofV', sA, sB);
    const pjV = isFuture ? 0 : csumStores(D, storeIds, 'pjV', sA, sB);

    let actual = 0;
    let target = 0;
    if (metric === 'sales') {
      actual = sv;
      target = tg;
    } else if (metric === 'traffic') {
      actual = Math.round(tr);
      target = Math.round(trT);
    } else if (metric === 'trx') {
      actual = Math.round(x);
      target = Math.round(xT);
    } else if (metric === 'basket') {
      actual = x > 0 ? sv / x : 0;
      target = xT > 0 ? tg / xT : 0;
    } else if (metric === 'conv') {
      actual = tr > 0 ? (x / tr) * 100 : 0;
      target = trT > 0 ? (xT / trT) * 100 : 0;
    } else if (metric === 'upt') {
      actual = uN > 0 ? uQ / uN : 0;
    } else if (metric === 'aur') {
      actual = uQ > 0 ? uV / uQ : 0;
    } else if (metric === 'online') {
      actual = onV;
    } else if (metric === 'project') {
      actual = pjV;
    } else {
      actual = ofV > 0 ? ofV : Math.max(0, sv - onV - pjV);
    }

    out.push({label, actual, target, ly: lyVal});
  }
  return out;
}

export function getLiveStoreMonthlyAch(storeId: string): Array<number | null> | null {
  const bundle = activeGasBundle;
  if (!bundle || (!bundle.daily?.stores && !bundle.hx?.cur)) return null;

  const baseYear = bundle.boot?.meta?.baseYear ?? bundle.hx?.year ?? new Date().getFullYear();
  const asOfDn = bundle.boot?.meta?.lastDn ?? getTodayWibDn(baseYear) - 1;
  const year = dnToYmd(baseYear, asOfDn)[0];
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;
  const R = bundle.hx?.cur?.[storeId];
  const d = bundle.daily?.stores?.[storeId];

  const out: Array<number | null> = [];
  for (let m = 1; m <= 12; m++) {
    const mStart = ymdToDn(baseYear, year, m, 1);
    if (mStart > asOfDn) {
      out.push(null);
      continue;
    }
    const mEnd = Math.min(monEndDn(baseYear, mStart), asOfDn);
    let sv = 0;
    let tg = 0;
    if (R) {
      const i0 = Math.max(0, mStart - hxOff);
      const i1 = Math.min(R.length - 1, mEnd - hxOff);
      for (let i = i0; i <= i1; i++) {
        const row = R[i];
        if (row && row[0] != null && row[1] != null) {
          tg += row[0];
          sv += row[1];
        }
      }
    }
    if (sv === 0 && tg === 0 && d) {
      sv = sumRange(d.sv, mStart, mEnd);
      tg = sumRange(d.tg, mStart, mEnd);
    }
    out.push(tg > 0 && sv > 0 ? Number(((sv / tg) * 100).toFixed(1)) : null);
  }
  return out;
}

export function getLiveCityMonthlyAch(storeIds: string[]): Array<number | null> | null {
  const bundle = activeGasBundle;
  if (!bundle || (!bundle.daily?.stores && !bundle.hx?.cur)) return null;
  const baseYear = bundle.boot?.meta?.baseYear ?? bundle.hx?.year ?? new Date().getFullYear();
  const asOfDn = bundle.boot?.meta?.lastDn ?? getTodayWibDn(baseYear) - 1;
  const year = dnToYmd(baseYear, asOfDn)[0];
  const hxOff = bundle.hx?.year ? ymdToDn(baseYear, bundle.hx.year, 1, 1) : 0;

  const out: Array<number | null> = [];
  for (let m = 1; m <= 12; m++) {
    const mStart = ymdToDn(baseYear, year, m, 1);
    if (mStart > asOfDn) {
      out.push(null);
      continue;
    }
    const mEnd = Math.min(monEndDn(baseYear, mStart), asOfDn);
    let sv = 0;
    let tg = 0;
    storeIds.forEach((id) => {
      const R = bundle.hx?.cur?.[id];
      if (R) {
        const i0 = Math.max(0, mStart - hxOff);
        const i1 = Math.min(R.length - 1, mEnd - hxOff);
        for (let i = i0; i <= i1; i++) {
          const row = R[i];
          if (row && row[0] != null && row[1] != null) {
            tg += row[0];
            sv += row[1];
          }
        }
      } else if (bundle.daily?.stores?.[id]) {
        sv += sumRange(bundle.daily.stores[id].sv, mStart, mEnd);
        tg += sumRange(bundle.daily.stores[id].tg, mStart, mEnd);
      }
    });
    out.push(tg > 0 && sv > 0 ? Number(((sv / tg) * 100).toFixed(1)) : null);
  }
  return out;
}
