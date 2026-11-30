import React from 'react';
import {Camera, MapPin, Trash2} from 'lucide-react';
import {
  AREA7_STORES,
  PERIOD_SCALE,
  ROLE_LIST,
  SALES_ID_TEAM,
  STRATEGY_COLORS,
  STRATEGY_NAMES,
  formatNumber,
  formatRp,
  type AppSettings,
  type CustomDateRange,
  type MenuId,
  type PeriodKey,
  type RoleCode,
  type StoreRecord,
} from '../data/area7Data';
import {
  DUNIA_DEPTS,
  DUNIA_ZONES,
  getDeptStoreStats,
  getEmpDailySeries,
  getFocusArticles,
  getForecastSummary,
  getIncentiveArticles,
  getLiveDuniaModel,
  getLiveIncModel,
  getLiveInvModel,
  getLiveOrFallbackDeadStock,
  getLiveOrFallbackMinusStock,
  getLiveOrFallbackOperProposals,
  getLivePeriodStorePerf,
  getLiveSalesIdModel,
  getLiveStratModel,
  getLiveUptModel,
  getLiveXmasModel,
  getMetricDailySeries,
  getSegBrackets,
  getStoreInventoryDetails,
  getStoreZoneAch,
  hashSeed,
  type DotType,
  type DuniaZoneId,
} from '../data/area7Details';
import {
  ComboChart,
  DonutChart,
  DrillModalShell,
  GrowthChip,
  HorizontalBarList,
  SearchableTable,
  achBadgeClass,
  achColor,
  type TableColumn,
} from './DataWidgets';

export type DrillState =
  | {type: 'bigPeriod'; key: 'day' | 'mtd' | 'ytd'}
  | {type: 'forecast'}
  | {
      type: 'metric';
      key: 'traffic' | 'trx' | 'basket' | 'conv' | 'upt' | 'aur' | 'online' | 'offline' | 'project';
    }
  | {type: 'day'; dayIndex: number; label: string}
  | {type: 'duniaZone'; zone: DuniaZoneId | 'OTH' | (string & {})}
  | {type: 'duniaDept'; deptName: string}
  | {type: 'duniaStore'; storeId: string}
  | {type: 'segBracket'; idx: number; channel: 'ALL' | 'OFFLINE' | 'ONLINE' | 'PROJECT'}
  | {type: 'segStore'; storeId: string; channel: 'ALL' | 'OFFLINE' | 'ONLINE' | 'PROJECT'}
  | {type: 'stratPillar'; idx: number}
  | {type: 'stratStore'; storeId: string}
  | {type: 'incBig'; kind: 0 | 1 | 2}
  | {type: 'incDot'; dot: DotType}
  | {type: 'incStore'; storeId: string}
  | {type: 'sidGroup'; role: RoleCode}
  | {type: 'sidStore'; storeId: string}
  | {type: 'emp'; empId: string}
  | {type: 'xmasCat'; catIdx: 0 | 1 | 2 | 3}
  | {type: 'xmasStore'; storeId: string}
  | {type: 'uptStore'; storeId: string | null}
  | {type: 'invSloc'; sloc: '1000' | '1001' | '1002' | '1005' | '2000'}
  | {type: 'invMinus'}
  | {type: 'invStore'; storeId: string}
  | {type: 'cityGroup'; title: string; storeIds: string[]};

interface ModuleDrilldownsProps {
  stack: DrillState[];
  period: PeriodKey;
  customRange?: CustomDateRange;
  stores: StoreRecord[];
  appSettings: AppSettings;
  onPush: (next: DrillState) => void;
  onBack: () => void;
  onClose: () => void;
  onSelectStore: (store: StoreRecord) => void;
  onNavigateMenu: (menu: MenuId, storeId?: string) => void;
  onSaveSettingsPatch: (patch: Partial<AppSettings>) => void;
}

const DOT_COLORS: Record<DotType, string> = {
  HIJAU: '#10b981',
  BIRU: '#3b82f6',
  MERAH: '#ef4444',
};

const XMAS_CATS = ['Christmas', 'Krisbow SYNC', 'Norium', 'Discontinue'] as const;
const XMAS_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'];
const SEG_COLORS = ['#6a4cff', '#3b82f6', '#14b8a6', '#10b981', '#f59e0b', '#f97316', '#ec4899'];

const storeById = (id: string) => AREA7_STORES.find((s) => s.id === id) || AREA7_STORES[0];

const StatBox: React.FC<{
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  valueClass?: string;
}> = ({label, value, sub, accent, valueClass}) => (
  <div
    className="a7-card-soft rounded-2xl border p-3.5"
    style={accent ? {borderTopWidth: 3, borderTopColor: accent} : undefined}
  >
    <div className="a7-text-mut text-[11px] font-semibold">{label}</div>
    <div className={`a7-text-main mt-1 font-display text-lg font-extrabold tabular-nums ${valueClass || ''}`}>
      {value}
    </div>
    {sub && <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">{sub}</div>}
  </div>
);

export const ModuleDrilldowns: React.FC<ModuleDrilldownsProps> = ({
  stack,
  period,
  customRange,
  stores,
  appSettings,
  onPush,
  onBack,
  onClose,
  onSelectStore,
  onNavigateMenu,
  onSaveSettingsPatch,
}) => {
  const current = stack[stack.length - 1];
  if (!current) return null;

  const mult = PERIOD_SCALE[period].mult;
  const periodLabel =
    period === 'CUSTOM' && customRange
      ? `${customRange.from} s/d ${customRange.to}`
      : PERIOD_SCALE[period].label;
  const activeStores = stores.length ? stores : AREA7_STORES;
  const activeStoreIds = activeStores.map((s) => s.id);
  const livePeriodStores = getLivePeriodStorePerf(period, activeStoreIds, customRange);
  const periodStores: StoreRecord[] =
    livePeriodStores ??
    activeStores.map((s) => ({
      ...s,
      salesMtd: s.salesMtd * mult,
      targetMtd: s.targetMtd * mult,
      traffic: Math.round(s.traffic * mult),
      trafficTarget: Math.round(s.trafficTarget * mult),
      trx: Math.round(s.trx * mult),
      trxTarget: Math.round(s.trxTarget * mult),
      xmasSales: s.xmasSales * mult,
      syncSales: s.syncSales * mult,
      noriumSales: s.noriumSales * mult,
      discSales: s.discSales * mult,
    }));

  const handleEmpPhoto = (empId: string, ev: React.ChangeEvent<HTMLInputElement>) => {
    const file = ev.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const max = 280;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.82);
          onSaveSettingsPatch({
            photos: {...appSettings.photos, [`E:${empId}`]: dataUrl},
          });
        }
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  // -------------------------------------------------------------------------
  // 1. BIG PERIOD (Harian / MTD / YTD)
  // -------------------------------------------------------------------------
  if (current.type === 'bigPeriod') {
    const periodForKey: PeriodKey = current.key === 'day' ? 'DAY' : current.key === 'mtd' ? 'MTD' : 'YTD';
    const liveKeyStores = getLivePeriodStorePerf(periodForKey, activeStoreIds);
    const scale =
      current.key === 'day'
        ? 1 / Math.max(1, PERIOD_SCALE.MTD.days)
        : current.key === 'mtd'
          ? 1
          : 10.6;
    const label = PERIOD_SCALE[periodForKey].label;
    const rows = (
      liveKeyStores ??
      activeStores.map((s) => ({
        ...s,
        salesMtd: s.salesMtd * scale,
        targetMtd: s.targetMtd * scale,
      }))
    ).map((s) => ({
      store: s,
      sales: s.salesMtd,
      target: s.targetMtd,
      ach: s.targetMtd > 0 ? (s.salesMtd / s.targetMtd) * 100 : 0,
      gap: s.salesMtd - s.targetMtd,
    }));
    const totS = rows.reduce((a, r) => a + r.sales, 0);
    const totT = rows.reduce((a, r) => a + r.target, 0);
    const totAch = totT > 0 ? (totS / totT) * 100 : 0;
    const series = getMetricDailySeries('sales', activeStores, periodForKey, customRange);

    const cols: TableColumn<(typeof rows)[0]>[] = [
      {
        key: 'store',
        header: 'Toko',
        sortValue: (r) => r.store.name,
        searchText: (r) => `${r.store.id} ${r.store.name} ${r.store.city}`,
        render: (r) => (
          <div>
            <div className="a7-text-main font-semibold">
              {r.store.id} · {r.store.name}
            </div>
            <div className="a7-text-mut text-[10.5px]">
              Tipe {r.store.type} · Size {r.store.size}
            </div>
          </div>
        ),
      },
      {
        key: 'sales',
        header: 'Sales',
        align: 'right',
        sortValue: (r) => r.sales,
        render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
      },
      {
        key: 'target',
        header: 'Target',
        align: 'right',
        sortValue: (r) => r.target,
        render: (r) => <span className="a7-text-mut">{formatRp(r.target, 1)}</span>,
      },
      {
        key: 'ach',
        header: 'Capaian',
        align: 'center',
        sortValue: (r) => r.ach,
        render: (r) => (
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
            {r.ach.toFixed(1)}%
          </span>
        ),
      },
      {
        key: 'gap',
        header: 'Gap',
        align: 'right',
        sortValue: (r) => r.gap,
        render: (r) => (
          <span className={`font-semibold ${r.gap >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
            {r.gap >= 0 ? '+' : ''}
            {formatRp(r.gap, 1)}
          </span>
        ),
      },
      {
        key: 'ly',
        header: 'vs LY',
        align: 'center',
        sortValue: (r) => r.store.lyGrowth,
        render: (r) => <GrowthChip value={r.store.lyGrowth} />,
      },
    ];

    return (
      <DrillModalShell
        title={`Rincian ${label}`}
        subtitle="Klik baris toko untuk membuka kartu rincian toko lengkap"
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Total Sales" value={formatRp(totS, 2)} accent="var(--a7-p1)" />
          <StatBox label="Target" value={formatRp(totT, 2)} />
          <StatBox
            label="Capaian"
            value={`${totAch.toFixed(1)}%`}
            accent={achColor(totAch)}
            sub={`Gap ${totS - totT >= 0 ? '+' : ''}${formatRp(totS - totT, 1)}`}
          />
          <StatBox
            label="Toko ≥100%"
            value={`${rows.filter((r) => r.ach >= 100).length}/${rows.length} toko`}
            accent="#10b981"
          />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2 text-xs font-bold">Tren Harian Sales vs Target</h3>
          <ComboChart
            labels={series.map((s) => s.label.split(' ')[0])}
            bars={[{name: 'Aktual', data: series.map((s) => s.actual), color: 'var(--a7-p1)'}]}
            lines={[{name: 'Target', data: series.map((s) => s.target), color: '#f59e0b', dashed: true}]}
            formatValue={(v) => formatRp(v, 0)}
            height={190}
          />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Perbandingan Per Toko</h3>
          <SearchableTable
            rows={rows}
            columns={cols}
            defaultSortKey="ach"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            onRowClick={(r) => {
              onClose();
              onSelectStore(r.store);
            }}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 2. FORECAST (Proyeksi Akhir Bulan)
  // -------------------------------------------------------------------------
  if (current.type === 'forecast') {
    const fc = getForecastSummary(activeStores);
    const cols: TableColumn<(typeof fc.perStore)[0]>[] = [
      {
        key: 'store',
        header: 'Toko',
        sortValue: (r) => r.store.name,
        searchText: (r) => `${r.store.id} ${r.store.name}`,
        render: (r) => (
          <span className="a7-text-main font-semibold">
            {r.store.id} · {r.store.name}
          </span>
        ),
      },
      {
        key: 'done',
        header: 'Tercapai',
        align: 'right',
        sortValue: (r) => r.doneAch,
        render: (r) => <span className="a7-text-main font-semibold">{r.doneAch.toFixed(1)}%</span>,
      },
      {
        key: 'proj',
        header: 'Proyeksi Akhir Bulan',
        align: 'right',
        sortValue: (r) => r.projAch,
        render: (r) => (
          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.projAch)}`}>
            {r.projAch.toFixed(1)}% ({formatRp(r.proj, 1)})
          </span>
        ),
      },
      {
        key: 'pace',
        header: 'Ritme / Hari',
        align: 'right',
        sortValue: (r) => r.pacePerDay,
        render: (r) => <span className="a7-text-mut">{formatRp(r.pacePerDay, 1)}</span>,
      },
      {
        key: 'need',
        header: 'Butuh / Hari',
        align: 'right',
        sortValue: (r) => r.needPerDay,
        render: (r) =>
          r.needPerDay <= 0 ? (
            <span className="font-bold text-emerald-500">✓ Tercapai</span>
          ) : (
            <span className="font-bold text-amber-500">{formatRp(r.needPerDay, 1)}/hr</span>
          ),
      },
    ];

    return (
      <DrillModalShell
        title={`Proyeksi Akhir Bulan (${PERIOD_SCALE.MTD.label.replace(/^MTD\s+/, '')})`}
        subtitle={`Hari berjalan: ${fc.elapsedDays} hari · Sisa ${fc.remainingDays} hari kerja`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox
            label="Proyeksi Capaian"
            value={`${fc.projAch.toFixed(1)}%`}
            sub={formatRp(fc.proj, 2)}
            accent={achColor(fc.projAch)}
          />
          <StatBox label="Target Penuh Bulan" value={formatRp(fc.fullTarget, 2)} sub={`Saat ini ${fc.doneAch.toFixed(1)}%`} />
          <StatBox label="Ritme Saat Ini" value={`${formatRp(fc.dailyPace, 1)}/hr`} accent="var(--a7-p2)" />
          <StatBox label="Butuh / Hari Sisa" value={`${formatRp(fc.needPerDay, 1)}/hr`} accent="#f59e0b" />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Proyeksi per Toko (Urut dari terendah)</h3>
          <SearchableTable
            rows={fc.perStore}
            columns={cols}
            defaultSortKey="proj"
            defaultSortDir="asc"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            onRowClick={(r) => {
              onClose();
              onSelectStore(r.store);
            }}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 3. METRIC DRILLDOWN (Traffic, Trx, Basket, Conv, UPT, AUR, Online, Offline, Project)
  // -------------------------------------------------------------------------
  if (current.type === 'metric') {
    const titles: Record<typeof current.key, string> = {
      traffic: 'Traffic Pengunjung',
      trx: 'Total Transaksi (Struk)',
      basket: 'Basket Size Rata-rata',
      conv: 'Conversion Rate',
      upt: 'UPT (Unit Per Transaksi)',
      aur: 'AUR (Average Unit Retail)',
      online: 'Sales Kanal Online / Omni',
      offline: 'Sales Kanal Offline Store',
      project: 'Sales Kanal Project / B2B',
    };
    const series = getMetricDailySeries(current.key, activeStores, period, customRange);

    const valOf = (s: StoreRecord) => {
      if (current.key === 'traffic') return s.traffic;
      if (current.key === 'trx') return s.trx;
      if (current.key === 'basket') return s.trx > 0 ? s.salesMtd / s.trx : 0;
      if (current.key === 'conv') return s.traffic > 0 ? (s.trx / s.traffic) * 100 : 0;
      if (current.key === 'upt') return s.upt;
      if (current.key === 'aur') return s.aur;
      if (current.key === 'online') return s.salesMtd * (s.onlinePct / 100);
      if (current.key === 'project') return s.salesMtd * (s.projectPct / 100);
      return s.salesMtd * (Math.max(0, 100 - s.onlinePct - s.projectPct) / 100);
    };

    const fmt = (v: number) => {
      if (current.key === 'conv') return `${v.toFixed(1)}%`;
      if (current.key === 'upt') return v.toFixed(2);
      if (current.key === 'traffic' || current.key === 'trx') return formatNumber(Math.round(v));
      if (current.key === 'basket' || current.key === 'aur') return `Rp ${formatNumber(Math.round(v))}`;
      return formatRp(v, 1);
    };

    const rows = periodStores.map((s) => ({store: s, val: valOf(s)}));
    const cols: TableColumn<(typeof rows)[0]>[] = [
      {
        key: 'store',
        header: 'Toko',
        sortValue: (r) => r.store.name,
        searchText: (r) => `${r.store.id} ${r.store.name} ${r.store.city}`,
        render: (r) => (
          <span className="a7-text-main font-semibold">
            {r.store.id} · {r.store.name}
          </span>
        ),
      },
      {
        key: 'val',
        header: titles[current.key],
        align: 'right',
        sortValue: (r) => r.val,
        render: (r) => <span className="a7-text-main font-bold">{fmt(r.val)}</span>,
      },
      {
        key: 'ly',
        header: 'vs LY',
        align: 'center',
        sortValue: (r) => r.store.lyGrowth,
        render: (r) => <GrowthChip value={r.store.lyGrowth} />,
      },
    ];

    return (
      <DrillModalShell
        title={titles[current.key]}
        subtitle={`${periodLabel} · Klik toko untuk rincian lengkap`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2 text-xs font-bold">Tren Harian</h3>
          <ComboChart
            labels={series.map((s) => s.label.split(' ')[0])}
            bars={[{name: titles[current.key], data: series.map((s) => s.actual), color: 'var(--a7-p1)'}]}
            lines={
              series.some((s) => s.target > 0)
                ? [{name: 'Target', data: series.map((s) => s.target), color: '#f59e0b', dashed: true}]
                : []
            }
            formatValue={fmt}
            height={200}
          />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Rincian Per Toko</h3>
          <SearchableTable
            rows={rows}
            columns={cols}
            defaultSortKey="val"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            onRowClick={(r) => {
              onClose();
              onSelectStore(r.store);
            }}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 4. DAY DRILLDOWN (Klik batang chart harian)
  // -------------------------------------------------------------------------
  if (current.type === 'day') {
    const weights = [0.88, 0.94, 0.91, 1.04, 1.18, 1.24, 1.09, 0.92, 0.96, 1.02, 1.08, 1.21, 1.27, 1.05];
    const w = weights[current.dayIndex % weights.length];
    const mtdDays = Math.max(1, PERIOD_SCALE.MTD.days);
    const rows = activeStores.map((s) => {
      const seed = hashSeed(`${s.id}:day${current.dayIndex}`);
      const sv = (s.salesMtd / mtdDays) * w * (0.9 + seed * 0.2);
      const tg = (s.targetMtd / 30) * (w > 1.15 ? 1.12 : 0.98);
      return {
        store: s,
        sales: sv,
        target: tg,
        ach: tg > 0 ? (sv / tg) * 100 : 0,
        trx: Math.round((s.trx / mtdDays) * w * (0.9 + seed * 0.2)),
      };
    });
    const totS = rows.reduce((a, r) => a + r.sales, 0);
    const totT = rows.reduce((a, r) => a + r.target, 0);

    return (
      <DrillModalShell
        title={`Rincian Harian · ${current.label}`}
        subtitle="Klik toko untuk melihat profil lengkap toko"
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-3 gap-3">
          <StatBox label="Sales Hari Itu" value={formatRp(totS, 1)} accent="var(--a7-p1)" />
          <StatBox label="Target Harian" value={formatRp(totT, 1)} />
          <StatBox
            label="Capaian"
            value={`${totT > 0 ? ((totS / totT) * 100).toFixed(1) : '0.0'}%`}
            accent={achColor(totT > 0 ? (totS / totT) * 100 : 0)}
          />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <SearchableTable
            rows={rows}
            defaultSortKey="ach"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.store.name,
                searchText: (r) => `${r.store.id} ${r.store.name}`,
                render: (r) => (
                  <span className="a7-text-main font-semibold">
                    {r.store.id} · {r.store.name}
                  </span>
                ),
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (r) => r.sales,
                render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
              },
              {
                key: 'target',
                header: 'Target',
                align: 'right',
                sortValue: (r) => r.target,
                render: (r) => <span className="a7-text-mut">{formatRp(r.target, 1)}</span>,
              },
              {
                key: 'ach',
                header: 'Capaian',
                align: 'center',
                sortValue: (r) => r.ach,
                render: (r) => (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                    {r.ach.toFixed(1)}%
                  </span>
                ),
              },
              {
                key: 'trx',
                header: 'Struk',
                align: 'right',
                sortValue: (r) => r.trx,
                render: (r) => <span className="a7-text-mut">{formatNumber(r.trx)}</span>,
              },
            ]}
            onRowClick={(r) => {
              onClose();
              onSelectStore(r.store);
            }}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 5. 3 DUNIA DRILLDOWNS (Zone, Dept, Store)
  // -------------------------------------------------------------------------
  if (current.type === 'duniaZone') {
    const liveDunia = getLiveDuniaModel(period, activeStoreIds, customRange);
    if (liveDunia) {
      const z = liveDunia.zones.find((x) => x.id === current.zone) || liveDunia.zones[0];
      const storeRows = liveDunia.storeZoneRows.map((r) => {
        const pz = r.perZone[z.rawZone] || {sales: 0, target: 0, ach: 0};
        return {
          store: storeById(r.id),
          id: r.id,
          name: r.name,
          sales: pz.sales,
          tgt: pz.target,
          ach: pz.ach,
          gap: pz.sales - pz.target,
        };
      });
      const deptRows = liveDunia.depts
        .filter((d) => d.zoneId === z.id)
        .map((d) => ({
          deptName: d.name,
          sales: d.sales,
          tgt: d.target,
          ach: d.ach,
        }));
      const share = liveDunia.totSales > 0 ? (z.sales / liveDunia.totSales) * 100 : 0;
      const zSeries = liveDunia.getZoneDailySeries(z.rawZone);

      return (
        <DrillModalShell
          title={`${z.icon} ${z.name}`}
          subtitle={`${liveDunia.rangeLabel} · Klik toko atau departemen untuk rincian`}
          canGoBack={stack.length > 1}
          onBack={onBack}
          onClose={onClose}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBox label="Sales Dunia" value={formatRp(z.sales, 1)} sub={`Target ${formatRp(z.target, 1)}`} accent={z.color} />
            <StatBox label="Capaian" value={`${z.ach.toFixed(1)}%`} accent={achColor(z.ach)} />
            <StatBox label="Kontribusi Area" value={`${share.toFixed(1)}%`} />
            <StatBox label="Jumlah Departemen" value={`${deptRows.length} dept`} />
          </div>

          {zSeries.length > 0 && (
            <div className="a7-card-soft rounded-2xl border p-4">
              <h3 className="a7-text-main mb-2 text-xs font-bold">Tren Harian {z.name}</h3>
              <ComboChart
                labels={zSeries.map((s) => s.label.split(' ')[0])}
                bars={[{name: 'Sales', data: zSeries.map((s) => s.sales), color: z.color}]}
                lines={[{name: 'Target', data: zSeries.map((s) => s.target), color: '#f59e0b', dashed: true}]}
                formatValue={(v) => formatRp(v, 0)}
                height={175}
              />
            </div>
          )}

          <div className="grid gap-4 lg:grid-cols-2">
            <div className="a7-card-soft rounded-2xl border p-4">
              <h3 className="a7-text-main mb-2.5 text-xs font-bold">Per Toko (klik untuk rincian)</h3>
              <SearchableTable
                rows={storeRows}
                defaultSortKey="ach"
                searchable
                searchPlaceholder="Cari toko..."
                maxHeightClass="max-h-[380px] overflow-y-auto"
                columns={[
                  {
                    key: 'store',
                    header: 'Toko',
                    sortValue: (r) => r.name,
                    searchText: (r) => `${r.id} ${r.name}`,
                    render: (r) => (
                      <span className="a7-text-main font-semibold">
                        {r.id} · {r.name}
                      </span>
                    ),
                  },
                  {
                    key: 'sales',
                    header: 'Sales',
                    align: 'right',
                    sortValue: (r) => r.sales,
                    render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                  },
                  {
                    key: 'ach',
                    header: 'Ach',
                    align: 'center',
                    sortValue: (r) => r.ach,
                    render: (r) => (
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                        {r.ach.toFixed(1)}%
                      </span>
                    ),
                  },
                ]}
                onRowClick={(r) => onPush({type: 'duniaStore', storeId: r.id})}
              />
            </div>

            <div className="a7-card-soft rounded-2xl border p-4">
              <h3 className="a7-text-main mb-2.5 text-xs font-bold">Per Departemen (klik untuk rincian)</h3>
              <SearchableTable
                rows={deptRows}
                defaultSortKey="sales"
                searchable
                searchPlaceholder="Cari departemen..."
                maxHeightClass="max-h-[380px] overflow-y-auto"
                columns={[
                  {
                    key: 'dept',
                    header: 'Departemen',
                    sortValue: (r) => r.deptName,
                    searchText: (r) => r.deptName,
                    render: (r) => <span className="a7-text-main font-semibold">{r.deptName}</span>,
                  },
                  {
                    key: 'sales',
                    header: 'Sales',
                    align: 'right',
                    sortValue: (r) => r.sales,
                    render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                  },
                  {
                    key: 'ach',
                    header: 'Ach',
                    align: 'center',
                    sortValue: (r) => r.ach,
                    render: (r) => (
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                        {r.ach.toFixed(1)}%
                      </span>
                    ),
                  },
                ]}
                onRowClick={(r) => onPush({type: 'duniaDept', deptName: r.deptName})}
              />
            </div>
          </div>
        </DrillModalShell>
      );
    }

    const zoneDef = DUNIA_ZONES.find((z) => z.id === current.zone) || DUNIA_ZONES[0];
    const depts = DUNIA_DEPTS.filter((d) => d.zone === zoneDef.id);
    const storeRows = activeStores.map((s) => {
      const sales = s.salesMtd * mult * (zoneDef.share / 100);
      const ach = getStoreZoneAch(s, zoneDef.id);
      const tgt = sales / Math.max(0.4, ach / 100);
      return {store: s, sales, tgt, ach, gap: sales - tgt};
    });
    const deptRows = depts.map((d) => {
      let sales = 0;
      let tgt = 0;
      activeStores.forEach((s) => {
        const st = getDeptStoreStats(s, d, period);
        sales += st.sales;
        tgt += st.target;
      });
      return {dept: d, sales, tgt, ach: tgt > 0 ? (sales / tgt) * 100 : 0};
    });

    const totS = storeRows.reduce((a, r) => a + r.sales, 0);
    const totT = storeRows.reduce((a, r) => a + r.tgt, 0);

    return (
      <DrillModalShell
        title={`${zoneDef.icon} ${zoneDef.name}`}
        subtitle={`${periodLabel} · Klik toko atau departemen untuk rincian`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Sales Dunia" value={formatRp(totS, 1)} sub={`Target ${formatRp(totT, 1)}`} accent={zoneDef.color} />
          <StatBox label="Capaian" value={`${totT > 0 ? ((totS / totT) * 100).toFixed(1) : '0.0'}%`} accent={achColor(totT > 0 ? (totS / totT) * 100 : 0)} />
          <StatBox label="Kontribusi Area" value={`${zoneDef.share.toFixed(1)}%`} />
          <StatBox label="Jumlah Departemen" value={`${depts.length} dept`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2.5 text-xs font-bold">Per Toko (klik untuk rincian)</h3>
            <SearchableTable
              rows={storeRows}
              defaultSortKey="ach"
              searchable
              maxHeightClass="max-h-[380px] overflow-y-auto"
              columns={[
                {
                  key: 'store',
                  header: 'Toko',
                  sortValue: (r) => r.store.name,
                  searchText: (r) => `${r.store.id} ${r.store.name}`,
                  render: (r) => (
                    <span className="a7-text-main font-semibold">
                      {r.store.id} · {r.store.name}
                    </span>
                  ),
                },
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
                {
                  key: 'ach',
                  header: 'Ach',
                  align: 'center',
                  sortValue: (r) => r.ach,
                  render: (r) => (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                      {r.ach.toFixed(1)}%
                    </span>
                  ),
                },
              ]}
              onRowClick={(r) => onPush({type: 'duniaStore', storeId: r.store.id})}
            />
          </div>

          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2.5 text-xs font-bold">Per Departemen (klik untuk rincian)</h3>
            <SearchableTable
              rows={deptRows}
              defaultSortKey="sales"
              searchable
              maxHeightClass="max-h-[380px] overflow-y-auto"
              columns={[
                {
                  key: 'dept',
                  header: 'Departemen',
                  sortValue: (r) => r.dept.name,
                  searchText: (r) => r.dept.name,
                  render: (r) => <span className="a7-text-main font-semibold">{r.dept.name}</span>,
                },
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
                {
                  key: 'ach',
                  header: 'Ach',
                  align: 'center',
                  sortValue: (r) => r.ach,
                  render: (r) => (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                      {r.ach.toFixed(1)}%
                    </span>
                  ),
                },
              ]}
              onRowClick={(r) => onPush({type: 'duniaDept', deptName: r.dept.name})}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'duniaDept') {
    const liveDunia = getLiveDuniaModel(period, activeStoreIds, customRange);
    if (liveDunia) {
      const deptMeta = liveDunia.depts.find((d) => d.name === current.deptName) || liveDunia.depts[0];
      const deptTitle = deptMeta?.name || current.deptName;
      const deptZoneName = deptMeta?.zoneName || '3 Dunia';
      const deptColor = deptMeta?.color || 'var(--a7-p1)';
      const rows = deptMeta ? liveDunia.getDeptStoreBreakdown(deptMeta.name) : [];
      const totS = deptMeta?.sales ?? rows.reduce((a, r) => a + r.sales, 0);
      const totT = deptMeta?.target ?? rows.reduce((a, r) => a + r.target, 0);
      const ach = totT > 0 ? (totS / totT) * 100 : 0;

      return (
        <DrillModalShell
          title={deptTitle}
          subtitle={`${deptZoneName} · ${liveDunia.rangeLabel}`}
          canGoBack={stack.length > 1}
          onBack={onBack}
          onClose={onClose}
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBox label="Sales Departemen" value={formatRp(totS, 1)} sub={`Target ${formatRp(totT, 1)}`} accent={deptColor} />
            <StatBox label="Capaian" value={`${ach.toFixed(1)}%`} accent={achColor(ach)} />
            <StatBox
              label="vs LM"
              value={deptMeta?.lm != null ? `${deptMeta.lm >= 0 ? '+' : ''}${deptMeta.lm.toFixed(1)}%` : '—'}
            />
            <StatBox
              label="vs LY"
              value={deptMeta?.ly != null ? `${deptMeta.ly >= 0 ? '+' : ''}${deptMeta.ly.toFixed(1)}%` : '—'}
            />
          </div>

          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-3 text-xs font-bold">Per Toko (klik toko untuk melihat semua departemen)</h3>
            <SearchableTable
              rows={rows}
              defaultSortKey="sales"
              searchable
              searchPlaceholder="Cari toko..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'store',
                  header: 'Toko',
                  sortValue: (r) => r.name,
                  searchText: (r) => `${r.id} ${r.name}`,
                  render: (r) => (
                    <span className="a7-text-main font-semibold">
                      {r.id} · {r.name}
                    </span>
                  ),
                },
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
                {
                  key: 'target',
                  header: 'Target',
                  align: 'right',
                  sortValue: (r) => r.target,
                  render: (r) => <span className="a7-text-mut">{formatRp(r.target, 1)}</span>,
                },
                {
                  key: 'ach',
                  header: 'Capaian',
                  align: 'center',
                  sortValue: (r) => r.ach,
                  render: (r) => (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                      {r.ach.toFixed(1)}%
                    </span>
                  ),
                },
                {
                  key: 'lm',
                  header: 'vs LM',
                  align: 'center',
                  sortValue: (r) => r.lm ?? -999,
                  render: (r) => (r.lm != null ? <GrowthChip value={r.lm} compact /> : <span className="a7-text-mut">—</span>),
                },
                {
                  key: 'ly',
                  header: 'vs LY',
                  align: 'center',
                  sortValue: (r) => r.ly ?? -999,
                  render: (r) => (r.ly != null ? <GrowthChip value={r.ly} compact /> : <span className="a7-text-mut">—</span>),
                },
              ]}
              onRowClick={(r) => onPush({type: 'duniaStore', storeId: r.id})}
            />
          </div>
        </DrillModalShell>
      );
    }

    const dept = DUNIA_DEPTS.find((d) => d.name === current.deptName) || DUNIA_DEPTS[0];
    const zoneDef = DUNIA_ZONES.find((z) => z.id === dept.zone) || DUNIA_ZONES[0];
    const rows = activeStores.map((s) => ({
      store: s,
      ...getDeptStoreStats(s, dept, period),
    }));
    const totS = rows.reduce((a, r) => a + r.sales, 0);
    const totT = rows.reduce((a, r) => a + r.target, 0);
    const avgLm = rows.reduce((a, r) => a + r.lm, 0) / Math.max(1, rows.length);
    const avgLy = rows.reduce((a, r) => a + r.ly, 0) / Math.max(1, rows.length);

    return (
      <DrillModalShell
        title={dept.name}
        subtitle={`${zoneDef.icon} ${zoneDef.name} · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Sales Departemen" value={formatRp(totS, 1)} sub={`Target ${formatRp(totT, 1)}`} accent={zoneDef.color} />
          <StatBox label="Capaian" value={`${totT > 0 ? ((totS / totT) * 100).toFixed(1) : '0.0'}%`} accent={achColor(totT > 0 ? (totS / totT) * 100 : 0)} />
          <StatBox label="vs LM" value={`${avgLm >= 0 ? '+' : ''}${avgLm.toFixed(1)}%`} />
          <StatBox label="vs LY" value={`${avgLy >= 0 ? '+' : ''}${avgLy.toFixed(1)}%`} />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Per Toko (klik toko untuk melihat semua departemen)</h3>
          <SearchableTable
            rows={rows}
            defaultSortKey="sales"
            searchable
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.store.name,
                searchText: (r) => `${r.store.id} ${r.store.name}`,
                render: (r) => (
                  <span className="a7-text-main font-semibold">
                    {r.store.id} · {r.store.name}
                  </span>
                ),
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (r) => r.sales,
                render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
              },
              {
                key: 'target',
                header: 'Target',
                align: 'right',
                sortValue: (r) => r.target,
                render: (r) => <span className="a7-text-mut">{formatRp(r.target, 1)}</span>,
              },
              {
                key: 'ach',
                header: 'Capaian',
                align: 'center',
                sortValue: (r) => r.ach,
                render: (r) => (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                    {r.ach.toFixed(1)}%
                  </span>
                ),
              },
              {
                key: 'lm',
                header: 'vs LM',
                align: 'center',
                sortValue: (r) => r.lm,
                render: (r) => <GrowthChip value={r.lm} compact />,
              },
              {
                key: 'ly',
                header: 'vs LY',
                align: 'center',
                sortValue: (r) => r.ly,
                render: (r) => <GrowthChip value={r.ly} compact />,
              },
            ]}
            onRowClick={(r) => onPush({type: 'duniaStore', storeId: r.store.id})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'duniaStore') {
    const st = storeById(current.storeId);
    const liveDunia = getLiveDuniaModel(period, [st.id], customRange);
    if (liveDunia) {
      const stZoneRow = liveDunia.storeZoneRows[0];
      const deptRows = liveDunia.getStoreDeptsBreakdown(st.id);
      return (
        <DrillModalShell
          title={`${st.id} · ${st.name} (3 Dunia)`}
          subtitle={`${st.city} · ${liveDunia.rangeLabel}`}
          canGoBack={stack.length > 1}
          onBack={onBack}
          onClose={onClose}
        >
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {liveDunia.zones.map((z) => {
              const pz = stZoneRow?.perZone[z.rawZone] || {sales: z.sales, target: z.target, ach: z.ach};
              return (
                <StatBox
                  key={z.id}
                  label={`${z.icon} ${z.name}`}
                  value={`${pz.ach.toFixed(1)}%`}
                  sub={`${formatRp(pz.sales, 1)} / ${formatRp(pz.target, 1)}`}
                  accent={z.color}
                />
              );
            })}
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-3 text-xs font-bold">
              Seluruh Departemen Toko Ini ({deptRows.length} departemen)
            </h3>
            <SearchableTable
              rows={deptRows}
              defaultSortKey="sales"
              searchable
              searchPlaceholder="Cari departemen..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'dept',
                  header: 'Departemen',
                  sortValue: (r) => r.name,
                  searchText: (r) => `${r.name} ${r.zoneName}`,
                  render: (r) => (
                    <div>
                      <div className="a7-text-main font-semibold">{r.name}</div>
                      <div className="a7-text-mut text-[10.5px]">{r.zoneName}</div>
                    </div>
                  ),
                },
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
                {
                  key: 'ach',
                  header: 'Capaian',
                  align: 'center',
                  sortValue: (r) => r.ach,
                  render: (r) => (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                      {r.ach.toFixed(1)}%
                    </span>
                  ),
                },
                {
                  key: 'ly',
                  header: 'vs LY',
                  align: 'center',
                  sortValue: (r) => r.ly ?? -999,
                  render: (r) => (r.ly != null ? <GrowthChip value={r.ly} compact /> : <span className="a7-text-mut">—</span>),
                },
              ]}
              onRowClick={(r) => onPush({type: 'duniaDept', deptName: r.name})}
            />
          </div>
        </DrillModalShell>
      );
    }

    const deptRows = DUNIA_DEPTS.map((d) => ({
      dept: d,
      ...getDeptStoreStats(st, d, period),
    }));
    return (
      <DrillModalShell
        title={`${st.id} · ${st.name} (3 Dunia)`}
        subtitle={`${st.city} · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid gap-3 sm:grid-cols-3">
          {DUNIA_ZONES.map((z) => {
            const ach = getStoreZoneAch(st, z.id);
            return (
              <StatBox
                key={z.id}
                label={`${z.icon} ${z.name}`}
                value={`${ach.toFixed(1)}%`}
                sub={`Est. ${formatRp(st.salesMtd * mult * (z.share / 100), 1)}`}
                accent={z.color}
              />
            );
          })}
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">{deptRows.length} Departemen Toko Ini</h3>
          <SearchableTable
            rows={deptRows}
            defaultSortKey="sales"
            searchable
            searchPlaceholder="Cari departemen..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'dept',
                header: 'Departemen',
                sortValue: (r) => r.dept.name,
                searchText: (r) => r.dept.name,
                render: (r) => <span className="a7-text-main font-semibold">{r.dept.name}</span>,
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (r) => r.sales,
                render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
              },
              {
                key: 'ach',
                header: 'Capaian',
                align: 'center',
                sortValue: (r) => r.ach,
                render: (r) => (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                    {r.ach.toFixed(1)}%
                  </span>
                ),
              },
              {
                key: 'ly',
                header: 'vs LY',
                align: 'center',
                sortValue: (r) => r.ly,
                render: (r) => <GrowthChip value={r.ly} compact />,
              },
            ]}
            onRowClick={(r) => onPush({type: 'duniaDept', deptName: r.dept.name})}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 6. SEGMENTASI DRILLDOWNS (segBracket, segStore)
  // -------------------------------------------------------------------------
  if (current.type === 'segBracket') {
    const allBrackets = getSegBrackets(activeStores, period, appSettings.seg, current.channel, customRange);
    const br = allBrackets.find((b) => b.idx === current.idx) || allBrackets[0];
    const perStore = br
      ? activeStores
          .map((s) => {
            const sb = getSegBrackets([s], period, appSettings.seg, current.channel, customRange).find(
              (x) => x.idx === br.idx,
            );
            return sb ? {store: s, br: sb} : null;
          })
          .filter((x): x is {store: StoreRecord; br: (typeof allBrackets)[number]} => x !== null)
      : [];

    return (
      <DrillModalShell
        title={`Segmen ${br?.label || `#${current.idx + 1}`}`}
        subtitle={`Kanal ${current.channel === 'ALL' ? 'Semua Kanal' : current.channel} · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        {br && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <StatBox label="Sales Segmen" value={formatRp(br.sales, 1)} sub={`${br.salesShare.toFixed(1)}% dari total`} accent="var(--a7-p1)" />
            <StatBox label="Struk" value={formatNumber(br.trx)} sub={`${br.trxShare.toFixed(1)}% struk`} />
            <StatBox label="Basket Rata-rata" value={`Rp ${formatNumber(Math.round(br.basket))}`} />
            <StatBox label="UPT · Single-Item" value={`${br.upt.toFixed(2)} · ${br.singlePct.toFixed(1)}%`} />
          </div>
        )}
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Rincian Segmen per Toko</h3>
          <SearchableTable
            rows={perStore}
            defaultSortKey="sales"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.store.name,
                searchText: (r) => `${r.store.id} ${r.store.name}`,
                render: (r) => (
                  <span className="a7-text-main font-semibold">
                    {r.store.id} · {r.store.name}
                  </span>
                ),
              },
              {
                key: 'trx',
                header: 'Struk',
                align: 'right',
                sortValue: (r) => r.br.trx,
                render: (r) => <span className="a7-text-mut">{formatNumber(r.br.trx)}</span>,
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (r) => r.br.sales,
                render: (r) => <span className="a7-text-main font-bold">{formatRp(r.br.sales, 1)}</span>,
              },
              {
                key: 'basket',
                header: 'Basket',
                align: 'right',
                sortValue: (r) => r.br.basket,
                render: (r) => <span className="a7-text-mut">Rp {formatNumber(Math.round(r.br.basket))}</span>,
              },
            ]}
            onRowClick={(r) => onPush({type: 'segStore', storeId: r.store.id, channel: current.channel})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'segStore') {
    const st = storeById(current.storeId);
    const brackets = getSegBrackets([st], period, appSettings.seg, current.channel, customRange);
    const totSales = brackets.reduce((a, b) => a + b.sales, 0);
    return (
      <DrillModalShell
        title={`Segmentasi · ${st.id} ${st.name}`}
        subtitle={`${st.city} · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="a7-card-soft rounded-2xl border p-4 lg:col-span-5">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Porsi Sales per Segmen</h3>
            <DonutChart
              slices={brackets.map((b, i) => ({
                label: b.label,
                value: Math.max(0, b.sales),
                color: SEG_COLORS[i % SEG_COLORS.length],
              }))}
              centerTitle="Sales"
              centerValue={formatRp(totSales, 1)}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4 lg:col-span-7">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Rincian Segmen Struk</h3>
            <SearchableTable
              rows={brackets}
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {key: 'lbl', header: 'Segmen', render: (r) => <span className="a7-text-main font-semibold">{r.label}</span>},
                {key: 'trx', header: 'Struk', align: 'right', render: (r) => formatNumber(r.trx)},
                {key: 'sales', header: 'Sales', align: 'right', render: (r) => <span className="font-bold">{formatRp(r.sales, 1)}</span>},
                {key: 'pct', header: '%', align: 'right', render: (r) => `${r.salesShare.toFixed(1)}%`},
              ]}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 7. 5 STRATEGI DRILLDOWNS (stratPillar, stratStore)
  // -------------------------------------------------------------------------
  if (current.type === 'stratPillar') {
    const idx = current.idx;
    const name = STRATEGY_NAMES[idx];
    const targetPct = appSettings.stratTarget[idx] || 1;
    const color = STRATEGY_COLORS[idx];
    const liveStrat = getLiveStratModel(period, activeStoreIds, customRange);
    const rows = liveStrat
      ? liveStrat.storeRows.map((r) => {
          const st = storeById(r.id);
          const pct = r.pcts[idx] ?? 0;
          const val = r.vals[idx] ?? 0;
          return {
            store: st,
            val,
            pct,
            ach: (pct / targetPct) * 100,
            gap: val - (targetPct / 100) * r.tot,
          };
        })
      : periodStores.map((s) => {
          const sales = s.salesMtd;
          const val = sales * (s.stratPct[idx] / 100);
          const ach = (s.stratPct[idx] / targetPct) * 100;
          const gap = val - (targetPct / 100) * sales;
          return {store: s, val, pct: s.stratPct[idx], ach, gap};
        });
    const totVal = liveStrat ? (liveStrat.kpiVals[idx]?.val ?? 0) : rows.reduce((a, r) => a + r.val, 0);
    const totSales = liveStrat ? liveStrat.areaSales : periodStores.reduce((a, s) => a + s.salesMtd, 0);
    const avgPct = liveStrat ? (liveStrat.kpiVals[idx]?.pct ?? 0) : totSales > 0 ? (totVal / totSales) * 100 : 0;

    return (
      <DrillModalShell
        title={`Strategi: ${name}`}
        subtitle={`Target kontribusi ${targetPct}% dari total sales · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label={`Nilai ${name}`} value={formatRp(totVal, 1)} sub={`${avgPct.toFixed(2)}% dari sales`} accent={color} />
          <StatBox label="Capaian vs Target" value={`${((avgPct / targetPct) * 100).toFixed(0)}%`} accent={achColor((avgPct / targetPct) * 100)} />
          <StatBox label="Toko Memenuhi" value={`${rows.filter((r) => r.pct >= targetPct).length}/${rows.length}`} />
          <StatBox label="Target Area" value={`${targetPct.toFixed(1)}%`} />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Per Toko (klik untuk melihat ke-5 strategi toko)</h3>
          <SearchableTable
            rows={rows}
            defaultSortKey="pct"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.store.name,
                searchText: (r) => `${r.store.id} ${r.store.name}`,
                render: (r) => (
                  <span className="a7-text-main font-semibold">
                    {r.store.id} · {r.store.name}
                  </span>
                ),
              },
              {
                key: 'val',
                header: 'Nilai',
                align: 'right',
                sortValue: (r) => r.val,
                render: (r) => <span className="a7-text-main font-bold">{formatRp(r.val, 1)}</span>,
              },
              {
                key: 'pct',
                header: 'Kontribusi',
                align: 'center',
                sortValue: (r) => r.pct,
                render: (r) => (
                  <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                    {r.pct.toFixed(1)}%
                  </span>
                ),
              },
              {
                key: 'gap',
                header: 'Gap Nilai',
                align: 'right',
                sortValue: (r) => r.gap,
                render: (r) => (
                  <span className={r.gap >= 0 ? 'text-emerald-500 font-semibold' : 'text-rose-500 font-semibold'}>
                    {r.gap >= 0 ? '+' : ''}
                    {formatRp(r.gap, 1)}
                  </span>
                ),
              },
            ]}
            onRowClick={(r) => onPush({type: 'stratStore', storeId: r.store.id})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'stratStore') {
    const st = periodStores.find((s) => s.id === current.storeId) || storeById(current.storeId);
    const liveStoreStrat = getLiveStratModel(period, [st.id], customRange)?.storeRows[0];
    const sales = liveStoreStrat ? liveStoreStrat.tot : st.salesMtd;
    const rows = STRATEGY_NAMES.map((name, idx) => {
      const pct = liveStoreStrat ? (liveStoreStrat.pcts[idx] ?? 0) : st.stratPct[idx];
      const tgt = appSettings.stratTarget[idx] || 1;
      const val = liveStoreStrat ? (liveStoreStrat.vals[idx] ?? 0) : sales * (pct / 100);
      return {idx, name, pct, tgt, val, ach: (pct / tgt) * 100, gap: val - (tgt / 100) * sales};
    });
    const totPct = liveStoreStrat ? liveStoreStrat.p5 : rows.reduce((a, r) => a + r.pct, 0);
    const totTgt = appSettings.stratTarget.reduce((a, b) => a + b, 0);
    const incVal = liveStoreStrat ? liveStoreStrat.inc : st.incentiveEst;
    const salesAch = liveStoreStrat
      ? liveStoreStrat.ach
      : st.targetMtd > 0
        ? (st.salesMtd / st.targetMtd) * 100
        : 0;

    return (
      <DrillModalShell
        title={`${st.id} · ${st.name} (5 Strategi)`}
        subtitle={`Tipe ${st.type} · Size ${st.size} · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateMenu('inc', st.id);
            }}
            className="a7-btn-soft rounded-xl border px-3 py-1.5 text-xs font-semibold"
          >
            Insentif Toko Ini →
          </button>
          <button
            type="button"
            onClick={() => {
              onClose();
              onNavigateMenu('sid', st.id);
            }}
            className="a7-btn-soft rounded-xl border px-3 py-1.5 text-xs font-semibold"
          >
            Sales ID Toko Ini →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Penjualan Toko" value={formatRp(sales, 1)} />
          <StatBox label="Total 5 Strategi" value={`${totPct.toFixed(1)}%`} sub={`Target ${totTgt}%`} accent={achColor((totPct / Math.max(1, totTgt)) * 100)} />
          <StatBox label="Perkiraan Insentif" value={formatRp(incVal, 1)} accent="#10b981" />
          <StatBox label="Capaian Sales" value={`${salesAch.toFixed(1)}%`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-3 text-xs font-bold">Kontribusi vs Target</h3>
            <HorizontalBarList
              rows={rows.map((r) => ({
                label: r.name,
                value: (r.pct / Math.max(1, r.tgt * 1.5)) * 100,
                markPct: 100 / 1.5,
                valueText: `${r.pct.toFixed(1)}% / ${r.tgt}%`,
                color: STRATEGY_COLORS[r.idx],
              }))}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Porsi 5 Strategi</h3>
            <DonutChart
              slices={rows.map((r) => ({
                label: r.name,
                value: r.val,
                color: STRATEGY_COLORS[r.idx],
              }))}
              centerTitle="Total 5S"
              centerValue={`${totPct.toFixed(1)}%`}
              size={165}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 8. INSENTIF DRILLDOWNS (incBig, incDot, incStore)
  // -------------------------------------------------------------------------
  if (current.type === 'incBig' || current.type === 'incDot') {
    const allItems = getIncentiveArticles(activeStores, period, customRange);
    const items =
      current.type === 'incDot'
        ? allItems.filter((it) => it.dot === current.dot)
        : current.kind === 1
          ? allItems.filter((it) => it.ok)
          : current.kind === 2
            ? allItems.filter((it) => !it.ok)
            : allItems;

    const title =
      current.type === 'incDot'
        ? `Rincian DOT ${current.dot}`
        : ['Perkiraan Insentif Area', 'Artikel Memenuhi Syarat', 'Belum Memenuhi Syarat · Potensi'][
            current.kind
          ];

    const totInc = items.reduce((a, x) => a + x.incentiveRp, 0);
    const totPot = items.reduce((a, x) => a + x.potentialRp, 0);

    return (
      <DrillModalShell
        title={title}
        subtitle={`${items.length} baris artikel · ${periodLabel} · Klik baris untuk melihat rincian di toko tersebut`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-3 gap-3">
          <StatBox label="Total Insentif" value={formatRp(totInc, 1)} accent="#10b981" />
          <StatBox label="Potensi Tambahan" value={formatRp(totPot, 1)} accent="#f59e0b" />
          <StatBox
            label="OK / Belum"
            value={`${items.filter((x) => x.ok).length} / ${items.filter((x) => !x.ok).length}`}
          />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <SearchableTable
            rows={items}
            searchable
            searchPlaceholder="Cari SKU, nama artikel, atau kode toko..."
            defaultSortKey="val"
            maxHeightClass="max-h-[440px] overflow-y-auto"
            columns={[
              {
                key: 'art',
                header: 'Artikel',
                sortValue: (r) => r.name,
                searchText: (r) => `${r.sku} ${r.name} ${r.storeId}`,
                render: (r) => (
                  <div>
                    <div className="a7-text-main font-semibold">{r.name}</div>
                    <div className="a7-text-mut text-[10.5px]">{r.sku}</div>
                  </div>
                ),
              },
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.storeId,
                render: (r) => <span className="a7-text-main font-semibold">{r.storeId}</span>,
              },
              {
                key: 'dot',
                header: 'DOT',
                render: (r) => (
                  <span className="inline-flex items-center gap-1 font-bold">
                    <span className="h-2 w-2 rounded-full" style={{backgroundColor: DOT_COLORS[r.dot]}} />
                    {r.dot}
                  </span>
                ),
              },
              {key: 'qty', header: 'Terjual / Syarat', align: 'right', render: (r) => `${r.soldQty} / ${r.needQty}`},
              {
                key: 'status',
                header: 'Status',
                align: 'center',
                sortValue: (r) => r.shortQty,
                render: (r) =>
                  r.ok ? (
                    <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-bold text-emerald-500">
                      Memenuhi
                    </span>
                  ) : (
                    <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[10.5px] font-bold text-rose-500">
                      Kurang {r.shortQty}
                    </span>
                  ),
              },
              {
                key: 'val',
                header: 'Insentif / Potensi',
                align: 'right',
                sortValue: (r) => (r.ok ? r.incentiveRp : r.potentialRp),
                render: (r) =>
                  r.ok ? (
                    <span className="font-bold text-emerald-500">{formatRp(r.incentiveRp, 1)}</span>
                  ) : (
                    <span className="font-semibold text-amber-500">{formatRp(r.potentialRp, 1)}</span>
                  ),
              },
            ]}
            onRowClick={(r) => onPush({type: 'incStore', storeId: r.storeId})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'incStore') {
    const st = storeById(current.storeId);
    const liveInc = getLiveIncModel(period, [st.id], customRange);
    const items = getIncentiveArticles([st], period, customRange);
    const incEst = liveInc ? liveInc.inc : st.incentiveEst;
    const incPot = liveInc ? liveInc.pot : st.incentivePotential;
    const okCount = liveInc ? liveInc.nOk : st.articlesOk;
    const noCount = liveInc ? liveInc.nNo : st.articlesNo;
    const emps = liveInc
      ? liveInc.empRows.map((e) => ({
          empId: e.empId,
          name: e.name,
          roleLabel: e.roleLabel,
          incentiveEst: e.inc,
          itemCount: e.items,
        }))
      : SALES_ID_TEAM.filter((e) => e.storeId === st.id).map((e) => ({
          empId: e.empId,
          name: e.name,
          roleLabel: e.roleLabel,
          incentiveEst: e.incentiveEst,
          itemCount: 0,
        }));
    const byDot: Record<DotType, number> = {
      HIJAU: items.filter((i) => i.dot === 'HIJAU').reduce((a, b) => a + b.incentiveRp + b.potentialRp, 0),
      BIRU: items.filter((i) => i.dot === 'BIRU').reduce((a, b) => a + b.incentiveRp + b.potentialRp, 0),
      MERAH: items.filter((i) => i.dot === 'MERAH').reduce((a, b) => a + b.incentiveRp + b.potentialRp, 0),
    };

    return (
      <DrillModalShell
        title={`Insentif · ${st.id} ${st.name}`}
        subtitle={`Size ${st.size} · ${okCount} artikel memenuhi · ${noCount} belum memenuhi · ${periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Perkiraan Insentif" value={formatRp(incEst, 1)} accent="#10b981" />
          <StatBox label="Potensi Tambahan" value={formatRp(incPot, 1)} accent="#f59e0b" />
          <StatBox label="Memenuhi / Belum" value={`${okCount} / ${noCount}`} />
          <StatBox label="Size Toko" value={`Size ${st.size}`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2.5 text-xs font-bold">
              Karyawan Toko Ini ({emps.length} orang)
            </h3>
            {emps.length ? (
              <div className="max-h-[340px] overflow-y-auto pr-1">
                <HorizontalBarList
                  rows={emps.map((e) => ({
                    label: e.name,
                    subLabel: e.itemCount > 0 ? `${e.roleLabel} · ${e.itemCount} artikel` : e.roleLabel,
                    value: (e.incentiveEst / Math.max(1, emps[0].incentiveEst)) * 100,
                    valueText: formatRp(e.incentiveEst, 1),
                    color: '#10b981',
                    onClick: () => onPush({type: 'emp', empId: e.empId}),
                  }))}
                />
              </div>
            ) : (
              <div className="a7-text-mut text-xs">Alokasi mengikuti proporsi Sales ID aktif di {st.id}.</div>
            )}
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Porsi per DOT</h3>
            <DonutChart
              slices={(['HIJAU', 'BIRU', 'MERAH'] as DotType[]).map((d) => ({
                label: `DOT ${d}`,
                value: byDot[d],
                color: DOT_COLORS[d],
              }))}
              centerTitle="Total"
              centerValue={formatRp(incEst + incPot, 1)}
              size={165}
            />
          </div>
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-3 text-xs font-bold">Artikel & Syarat Qty Toko {st.id}</h3>
          <SearchableTable
            rows={items}
            searchable
            searchPlaceholder="Cari artikel..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'name',
                header: 'Artikel',
                searchText: (r) => `${r.sku} ${r.name}`,
                render: (r) => (
                  <div>
                    <div className="a7-text-main font-semibold">{r.name}</div>
                    <div className="a7-text-mut text-[10.5px]">
                      {r.sku} · Aturan {r.ruleLabel}
                    </div>
                  </div>
                ),
              },
              {
                key: 'dot',
                header: 'DOT',
                render: (r) => (
                  <span className="inline-flex items-center gap-1 font-bold">
                    <span className="h-2 w-2 rounded-full" style={{backgroundColor: DOT_COLORS[r.dot]}} />
                    {r.dot}
                  </span>
                ),
              },
              {key: 'need', header: 'Syarat', align: 'right', render: (r) => `${r.needQty} pcs`},
              {key: 'sold', header: 'Terjual', align: 'right', render: (r) => `${r.soldQty} pcs`},
              {
                key: 'inc',
                header: 'Insentif / Potensi',
                align: 'right',
                render: (r) =>
                  r.ok ? (
                    <span className="font-bold text-emerald-500">{formatRp(r.incentiveRp, 1)}</span>
                  ) : (
                    <span className="font-semibold text-rose-500">Kurang {r.shortQty} (pot. {formatRp(r.potentialRp, 1)})</span>
                  ),
              },
            ]}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 9. SALES ID DRILLDOWNS (sidGroup, sidStore, emp)
  // -------------------------------------------------------------------------
  if (current.type === 'sidGroup') {
    const roleDef = ROLE_LIST.find((r) => r.code === current.role) || ROLE_LIST[0];
    const liveSid = getLiveSalesIdModel(period, activeStoreIds, customRange, appSettings);
    const isLive = Boolean(liveSid);
    const emps = (liveSid ? liveSid.list : SALES_ID_TEAM)
      .filter((e) => e.role === current.role)
      .map((e) => ({
        ...e,
        salesVal: isLive ? e.salesMtd : e.salesMtd * mult,
        targetVal: isLive ? e.targetMtd : e.targetMtd * mult,
        trxVal: isLive ? e.trx : Math.round(e.trx * mult),
        storesLabel: e.perStoreSales
          ? Object.keys(e.perStoreSales).join(', ')
          : e.storeId,
      }));
    const totS = emps.reduce((a, e) => a + e.salesVal, 0);
    return (
      <DrillModalShell
        title={`Jabatan: ${roleDef.name}`}
        subtitle={`${emps.length} karyawan aktif · ${liveSid?.periodLabel || periodLabel} · Klik baris karyawan untuk profil & foto`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-3 gap-3">
          <StatBox label="Total Sales Jabatan" value={formatRp(totS, 1)} accent={roleDef.color} />
          <StatBox label="Karyawan Aktif" value={`${emps.length} orang`} />
          <StatBox
            label="Total Proteksi"
            value={`${formatNumber(emps.reduce((a, e) => a + e.protectionQty, 0))} qty`}
          />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <SearchableTable
            rows={emps}
            defaultSortKey="sales"
            searchable
            searchPlaceholder="Cari nama, Sales ID, atau kode toko..."
            maxHeightClass="max-h-[440px] overflow-y-auto"
            columns={[
              {
                key: 'name',
                header: 'Karyawan',
                sortValue: (e) => e.name,
                searchText: (e) => `${e.empId} ${e.name} ${e.storesLabel}`,
                render: (e) => (
                  <div>
                    <div className="a7-text-main font-semibold">{e.name}</div>
                    <div className="a7-text-mut text-[10.5px]">
                      {e.empId} · {e.storesLabel}
                    </div>
                  </div>
                ),
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (e) => e.salesVal,
                render: (e) => <span className="a7-text-main font-bold">{formatRp(e.salesVal, 1)}</span>,
              },
              {
                key: 'ach',
                header: 'Capaian',
                align: 'center',
                sortValue: (e) => (e.targetVal > 0 ? e.salesVal / e.targetVal : 0),
                render: (e) => {
                  const ach = e.targetVal > 0 ? (e.salesVal / e.targetVal) * 100 : 0;
                  return e.targetVal > 0 ? (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(ach)}`}>
                      {ach.toFixed(1)}%
                    </span>
                  ) : (
                    <span className="a7-text-mut">—</span>
                  );
                },
              },
              {
                key: 'trx',
                header: 'Struk',
                align: 'right',
                sortValue: (e) => e.trxVal,
                render: (e) => <span className="a7-text-mut">{formatNumber(e.trxVal)}</span>,
              },
              {
                key: 'upt',
                header: 'UPT',
                align: 'right',
                sortValue: (e) => e.upt,
                render: (e) => <span className="a7-text-main">{e.upt.toFixed(2)}</span>,
              },
              {
                key: 'prot',
                header: 'Proteksi',
                align: 'right',
                sortValue: (e) => e.protectionQty,
                render: (e) => (
                  <span className="a7-text-main">
                    {e.protectionQty}/{e.protectionTarget}
                  </span>
                ),
              },
              {
                key: 'inc',
                header: 'Insentif',
                align: 'right',
                sortValue: (e) => e.incentiveEst,
                render: (e) => <span className="font-bold text-emerald-500">{formatRp(e.incentiveEst, 1)}</span>,
              },
            ]}
            onRowClick={(e) => onPush({type: 'emp', empId: e.empId})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'sidStore') {
    const st = periodStores.find((s) => s.id === current.storeId) || storeById(current.storeId);
    const liveStoreSid = getLiveSalesIdModel(period, [st.id], customRange, appSettings);
    const isLive = Boolean(liveStoreSid);
    const emps = (liveStoreSid ? liveStoreSid.list : SALES_ID_TEAM)
      .map((e) => {
        const storeSales = e.perStoreSales
          ? e.perStoreSales[st.id] ?? 0
          : e.storeId === st.id
            ? isLive
              ? e.salesMtd
              : e.salesMtd * mult
            : 0;
        return {
          ...e,
          storeSales,
          targetVal: isLive ? e.targetMtd : e.targetMtd * mult,
        };
      })
      .filter((e) => e.storeSales > 0)
      .sort((a, b) => b.storeSales - a.storeSales);

    const shareRow = liveStoreSid?.storeShareRows[0];
    const storeTotalSales = shareRow ? shareRow.storeTotal : st.salesMtd;
    const roleMix = shareRow
      ? ROLE_LIST.map((r) => ({
          code: r.code,
          name: r.name,
          color: r.color,
          sales: shareRow.byRole[r.code] || 0,
        })).filter((r) => r.sales > 0 || r.code !== 'OTH')
      : ROLE_LIST.filter((r) => r.code !== 'OTH').map((r) => ({
          code: r.code,
          name: r.name,
          color: r.color,
          sales: (st.salesMtd * (appSettings.sidShare[r.code] || 5)) / 100,
        }));

    return (
      <DrillModalShell
        title={`Sales ID · ${st.id} ${st.name}`}
        subtitle={`${st.city} · ${liveStoreSid?.periodLabel || periodLabel} · ${emps.length} karyawan aktif`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid gap-4 lg:grid-cols-12">
          <div className="a7-card-soft rounded-2xl border p-4 lg:col-span-5">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Kontribusi Jabatan di {st.id}</h3>
            <DonutChart
              slices={roleMix.map((r) => ({label: r.name, value: r.sales, color: r.color}))}
              centerTitle="Sales Toko"
              centerValue={formatRp(storeTotalSales, 1)}
              size={165}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4 lg:col-span-7">
            <h3 className="a7-text-main mb-2.5 text-xs font-bold">
              Daftar Lengkap Karyawan ({emps.length} orang)
            </h3>
            {emps.length ? (
              <SearchableTable
                rows={emps}
                defaultSortKey="sales"
                searchable
                searchPlaceholder="Cari nama atau Sales ID..."
                maxHeightClass="max-h-[420px] overflow-y-auto"
                columns={[
                  {
                    key: 'name',
                    header: 'Karyawan',
                    sortValue: (e) => e.name,
                    searchText: (e) => `${e.empId} ${e.name} ${e.roleLabel}`,
                    render: (e) => (
                      <div>
                        <div className="a7-text-main font-semibold">{e.name}</div>
                        <div className="a7-text-mut text-[10.5px]">
                          {e.empId} · {e.roleLabel}
                        </div>
                      </div>
                    ),
                  },
                  {
                    key: 'sales',
                    header: 'Sales di Toko',
                    align: 'right',
                    sortValue: (e) => e.storeSales,
                    render: (e) => <span className="a7-text-main font-bold">{formatRp(e.storeSales, 1)}</span>,
                  },
                  {
                    key: 'ach',
                    header: 'Capaian',
                    align: 'center',
                    sortValue: (e) => (e.targetVal > 0 ? e.salesMtd / e.targetVal : 0),
                    render: (e) => {
                      const aVal = e.targetVal > 0 ? ((isLive ? e.salesMtd : e.salesMtd * mult) / e.targetVal) * 100 : 0;
                      return e.targetVal > 0 ? (
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(aVal)}`}>
                          {aVal.toFixed(1)}%
                        </span>
                      ) : (
                        <span className="a7-text-mut">—</span>
                      );
                    },
                  },
                  {
                    key: 'inc',
                    header: 'Insentif',
                    align: 'right',
                    sortValue: (e) => e.incentiveEst,
                    render: (e) => <span className="font-bold text-emerald-500">{formatRp(e.incentiveEst, 1)}</span>,
                  },
                ]}
                onRowClick={(e) => onPush({type: 'emp', empId: e.empId})}
              />
            ) : (
              <div className="a7-text-mut text-xs">
                Ringkasan mengikuti bobot jabatan ({ROLE_LIST.filter((r) => r.code !== 'OTH')
                  .map((r) => `${r.code} ${appSettings.sidShare[r.code] || 0}%`)
                  .join(' · ')}).
              </div>
            )}
          </div>
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'emp') {
    const liveSid = getLiveSalesIdModel(period, activeStoreIds, customRange, appSettings);
    const isLive = Boolean(liveSid);
    const emp =
      liveSid?.list.find((e) => e.empId === current.empId) ||
      SALES_ID_TEAM.find((e) => e.empId === current.empId) ||
      SALES_ID_TEAM[0];
    const st = storeById(emp.storeId);
    const photo = appSettings.photos[`E:${emp.empId}`];
    const salesVal = isLive ? emp.salesMtd : emp.salesMtd * mult;
    const targetVal = isLive ? emp.targetMtd : emp.targetMtd * mult;
    const ach = targetVal > 0 ? (salesVal / targetVal) * 100 : 0;
    const protAch = emp.protectionTarget > 0 ? (emp.protectionQty / emp.protectionTarget) * 100 : 0;
    const series = getEmpDailySeries(emp.empId, salesVal, emp.protectionQty, period, activeStoreIds, customRange);
    const storeSplits = emp.perStoreSales ? Object.entries(emp.perStoreSales).filter(([, v]) => v > 0) : [];

    return (
      <DrillModalShell
        title={emp.name}
        subtitle={`${emp.empId} · ${emp.roleLabel} · ${st.id} ${st.name} · ${liveSid?.periodLabel || periodLabel}`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="a7-card-soft flex flex-wrap items-center gap-4 rounded-2xl border p-4">
          {photo ? (
            <img
              src={photo}
              alt={emp.name}
              className="h-16 w-16 rounded-2xl object-cover ring-2 ring-[color:var(--a7-p1)]"
            />
          ) : (
            <div className="a7-icon-0 flex h-16 w-16 items-center justify-center rounded-2xl font-display text-lg font-extrabold">
              {emp.name
                .split(' ')
                .slice(0, 2)
                .map((x) => x[0])
                .join('')}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="a7-text-main font-display text-base font-bold">{emp.name}</div>
            <div className="a7-text-mut text-xs">
              {emp.roleLabel} · AZKO {st.name} ({st.id})
              {storeSplits.length > 1 ? ` · Aktif di ${storeSplits.length} toko` : ''}
            </div>
            <div className="a7-text-mut mt-1 text-[11px] tabular-nums">
              Struk {formatNumber(isLive ? emp.trx : Math.round(emp.trx * mult))} · UPT {emp.upt.toFixed(2)} · AUR Rp {formatNumber(Math.round(emp.aur ?? 0))}
              {emp.gLM !== undefined && emp.gLM !== null ? ` · vs LM ${emp.gLM >= 0 ? '+' : ''}${emp.gLM.toFixed(1)}%` : ''}
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              <label className="a7-btn-soft inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-[11px] font-semibold">
                <Camera className="h-3.5 w-3.5" />
                <span>{photo ? 'Ganti Foto' : 'Unggah Foto'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(ev) => handleEmpPhoto(emp.empId, ev)}
                />
              </label>
              {photo && (
                <button
                  type="button"
                  onClick={() => {
                    const next = {...appSettings.photos};
                    delete next[`E:${emp.empId}`];
                    onSaveSettingsPatch({photos: next});
                  }}
                  className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1.5 text-[11px] font-semibold text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Hapus Foto
                </button>
              )}
            </div>
          </div>
        </div>

        {storeSplits.length > 1 && (
          <div className="a7-card-soft rounded-2xl border p-3.5">
            <div className="a7-text-mut mb-2 text-[11px] font-semibold">Rincian Penjualan Lintas Toko</div>
            <div className="flex flex-wrap gap-2">
              {storeSplits.map(([sid, val]) => (
                <span key={sid} className="a7-btn-soft rounded-lg border px-2.5 py-1 text-[11px] font-semibold">
                  {sid} · {formatRp(val, 1)}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox
            label="Sales"
            value={formatRp(salesVal, 1)}
            sub={targetVal > 0 ? `Target ${formatRp(targetVal, 1)}` : 'Tanpa target bobot'}
            accent="var(--a7-p1)"
          />
          <StatBox
            label="Capaian"
            value={targetVal > 0 ? `${ach.toFixed(1)}%` : '—'}
            accent={targetVal > 0 ? achColor(ach) : undefined}
          />
          <StatBox
            label="Proteksi"
            value={`${emp.protectionQty}${emp.protectionTarget > 0 ? ` / ${emp.protectionTarget}` : ' qty'}`}
            sub={emp.protectionTarget > 0 ? `Capaian ${protAch.toFixed(0)}%` : emp.protectionVal ? formatRp(emp.protectionVal, 1) : undefined}
            accent={emp.protectionTarget > 0 ? achColor(protAch) : undefined}
          />
          <StatBox label="Perkiraan Insentif" value={formatRp(emp.incentiveEst, 1)} accent="#10b981" />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2 text-xs font-bold">Tren Penjualan Harian Karyawan</h3>
          <ComboChart
            labels={series.map((s) => s.label.split(' ')[0])}
            bars={[{name: 'Sales', data: series.map((s) => s.sales), color: 'var(--a7-p1)'}]}
            formatValue={(v) => formatRp(v, 1)}
            height={180}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 10. CHRISTMAS · SYNC · NORIUM · DISCONTINUE (xmasCat, xmasStore)
  // -------------------------------------------------------------------------
  if (current.type === 'xmasCat') {
    const idx = current.catIdx;
    const catName = XMAS_CATS[idx];
    const color = XMAS_COLORS[idx];
    const liveXmas = getLiveXmasModel(period, activeStoreIds, customRange);
    const arts = getFocusArticles(activeStores, idx, period, customRange);
    const valOf = (s: StoreRecord) =>
      idx === 0 ? s.xmasSales : idx === 1 ? s.syncSales : idx === 2 ? s.noriumSales : s.discSales;

    const rows = liveXmas
      ? liveXmas.storeRows.map((r) => {
          const cat = r.cats[idx];
          return {
            store: storeById(r.id),
            sales: cat?.s ?? 0,
            target: cat?.t ?? 0,
            ach: cat?.ach ?? null,
          };
        })
      : periodStores.map((s) => {
          const sv = valOf(s);
          const tgt = idx < 2 ? sv / 1.03 : 0;
          return {store: s, sales: sv, target: tgt, ach: tgt > 0 ? (sv / tgt) * 100 : null};
        });

    return (
      <DrillModalShell
        title={`Kategori Fokus: ${catName}`}
        subtitle={`${periodLabel} · Klik toko untuk rincian semua kategori fokus toko`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-3 gap-3">
          <StatBox label={`Total ${catName}`} value={formatRp(rows.reduce((a, r) => a + r.sales, 0), 1)} accent={color} />
          <StatBox label="Artikel Terjual" value={`${arts.length} SKU`} />
          <StatBox label="Total Qty" value={`${formatNumber(arts.reduce((a, b) => a + b.qty, 0))} pcs`} />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Per Toko</h3>
            <SearchableTable
              rows={rows}
              defaultSortKey="sales"
              searchable
              searchPlaceholder="Cari toko..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'store',
                  header: 'Toko',
                  sortValue: (r) => r.store.name,
                  searchText: (r) => `${r.store.id} ${r.store.name}`,
                  render: (r) => <span className="a7-text-main font-semibold">{r.store.id} · {r.store.name}</span>,
                },
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
                {
                  key: 'ach',
                  header: 'Ach',
                  align: 'center',
                  sortValue: (r) => r.ach ?? -1,
                  render: (r) =>
                    r.ach != null ? (
                      <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(r.ach)}`}>
                        {r.ach.toFixed(1)}%
                      </span>
                    ) : (
                      <span className="a7-text-mut">—</span>
                    ),
                },
              ]}
              onRowClick={(r) => onPush({type: 'xmasStore', storeId: r.store.id})}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Artikel Terlaris {catName} ({arts.length})</h3>
            <SearchableTable
              rows={arts}
              defaultSortKey="sales"
              searchable
              searchPlaceholder="Cari SKU atau nama artikel..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'name',
                  header: 'Artikel',
                  sortValue: (r) => r.name,
                  searchText: (r) => `${r.sku} ${r.name} ${r.topStoreId}`,
                  render: (r) => (
                    <div>
                      <div className="a7-text-main font-semibold">{r.name}</div>
                      <div className="a7-text-mut text-[10.5px]">{r.sku} · Top {r.topStoreId}</div>
                    </div>
                  ),
                },
                {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
                {
                  key: 'sales',
                  header: 'Sales',
                  align: 'right',
                  sortValue: (r) => r.sales,
                  render: (r) => <span className="a7-text-main font-bold">{formatRp(r.sales, 1)}</span>,
                },
              ]}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'xmasStore') {
    const st = periodStores.find((s) => s.id === current.storeId) || storeById(current.storeId);
    const liveStoreXmas = getLiveXmasModel(period, [st.id], customRange);
    const cats = liveStoreXmas
      ? liveStoreXmas.categories.map((c) => ({
          idx: c.idx,
          name: XMAS_CATS[c.idx],
          sales: c.sales,
          ach: c.ach,
          color: XMAS_COLORS[c.idx],
        }))
      : [
          {idx: 0 as const, name: 'Christmas', sales: st.xmasSales, ach: null as number | null, color: XMAS_COLORS[0]},
          {idx: 1 as const, name: 'Krisbow SYNC', sales: st.syncSales, ach: null as number | null, color: XMAS_COLORS[1]},
          {idx: 2 as const, name: 'Norium', sales: st.noriumSales, ach: null as number | null, color: XMAS_COLORS[2]},
          {idx: 3 as const, name: 'Discontinue', sales: st.discSales, ach: null as number | null, color: XMAS_COLORS[3]},
        ];
    const arts = getFocusArticles([st], undefined, period, customRange);
    return (
      <DrillModalShell
        title={`Fokus Produk · ${st.id} ${st.name}`}
        subtitle={`${st.city} · ${periodLabel} · ${arts.length} artikel`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cats.map((c) => (
            <StatBox
              key={c.name}
              label={c.name}
              value={formatRp(c.sales, 1)}
              sub={c.ach != null ? `Capaian ${c.ach.toFixed(1)}%` : undefined}
              accent={c.color}
            />
          ))}
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2 text-xs font-bold">Artikel Fokus Terlaris ({arts.length})</h3>
          <SearchableTable
            rows={arts}
            searchable
            searchPlaceholder="Cari SKU atau artikel..."
            defaultSortKey="sales"
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'name',
                header: 'Artikel',
                searchText: (r) => `${r.sku} ${r.name}`,
                render: (r) => (
                  <div>
                    <div className="a7-text-main font-semibold">{r.name}</div>
                    <div className="a7-text-mut text-[10.5px]">{r.sku}</div>
                  </div>
                ),
              },
              {
                key: 'cat',
                header: 'Kategori',
                render: (r) => <span className="a7-text-mut">{XMAS_CATS[r.catIdx]}</span>,
              },
              {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
              {key: 'sales', header: 'Sales', align: 'right', sortValue: (r) => r.sales, render: (r) => <span className="font-bold">{formatRp(r.sales, 1)}</span>},
            ]}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 11. UPT STORE DRILLDOWN (uptStore)
  // -------------------------------------------------------------------------
  if (current.type === 'uptStore') {
    const scope = current.storeId ? [storeById(current.storeId)] : activeStores;
    const scopeIds = scope.map((s) => s.id);
    const periodScope = current.storeId
      ? [periodStores.find((s) => s.id === current.storeId) || storeById(current.storeId)]
      : periodStores;
    const st = current.storeId ? periodScope[0] : null;
    const liveUpt = getLiveUptModel(period, scopeIds, customRange);
    const totTrxScope = periodScope.reduce((a, s) => a + s.trx, 0);
    const uptVal = liveUpt
      ? liveUpt.storeRows.reduce((a, r) => a + r.qty, 0) /
        Math.max(1, liveUpt.storeRows.reduce((a, r) => a + r.struk, 0))
      : periodScope.reduce((a, s) => a + s.upt * s.trx, 0) / Math.max(1, totTrxScope);
    const series = getMetricDailySeries('upt', scope, period, customRange);
    const deptUpt = liveUpt
      ? (st ? liveUpt.getStoreDeptUpts(st.id) : liveUpt.deptUpts)
      : DUNIA_DEPTS.map((d, idx) => ({
          name: d.name,
          upt: Number((uptVal * (0.84 + hashSeed(`${st?.id || 'ALL'}:${d.name}`) * 0.34)).toFixed(2)),
          qty: Math.round(totTrxScope * (d.weight / 100) * 2.4 + idx * 11),
        }));
    const donutSlices = liveUpt
      ? liveUpt.itemShareBars.map((b) => ({label: b.label, value: b.count, color: b.color}))
      : [
          {label: '1 item', value: 34.2, color: '#ef4444'},
          {label: '2 item', value: 26.8, color: '#f59e0b'},
          {label: '3 item', value: 18.4, color: '#10b981'},
          {label: '4 item', value: 11.2, color: '#3b82f6'},
          {label: '5+ item', value: 9.4, color: '#6a4cff'},
        ];
    const centerStrukCount = liveUpt ? liveUpt.bTot : Math.round(totTrxScope);

    return (
      <DrillModalShell
        title={st ? `${st.id} · ${st.name} (UPT)` : 'Rincian UPT Area 7'}
        subtitle={`${periodLabel} · Unit per transaksi & distribusi item`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="UPT" value={`${uptVal.toFixed(2)} item`} accent="var(--a7-p1)" />
          <StatBox
            label="vs LW"
            value={`${(periodScope[0]?.lwGrowth ?? 0) >= 0 ? '+' : ''}${(periodScope[0]?.lwGrowth ?? 0).toFixed(1)}%`}
          />
          <StatBox
            label="vs LM"
            value={`${(periodScope[0]?.lmGrowth ?? 0) >= 0 ? '+' : ''}${(periodScope[0]?.lmGrowth ?? 0).toFixed(1)}%`}
          />
          <StatBox
            label="vs LY"
            value={`${(periodScope[0]?.lyGrowth ?? 0) >= 0 ? '+' : ''}${(periodScope[0]?.lyGrowth ?? 0).toFixed(1)}%`}
          />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Tren Harian UPT</h3>
            <ComboChart
              labels={series.map((s) => s.label.split(' ')[0])}
              lines={[{name: 'UPT', data: series.map((s) => s.actual), color: 'var(--a7-p1)', dots: true}]}
              formatValue={(v) => v.toFixed(2)}
              height={190}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Sebaran Item per Struk</h3>
            <DonutChart
              slices={donutSlices}
              centerTitle="Struk"
              centerValue={formatNumber(Math.round(centerStrukCount))}
              size={165}
            />
          </div>
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2 text-xs font-bold">UPT per Departemen ({deptUpt.length})</h3>
          <SearchableTable
            rows={deptUpt}
            searchable
            searchPlaceholder="Cari departemen..."
            defaultSortKey="upt"
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {key: 'dept', header: 'Departemen', sortValue: (r) => r.name, searchText: (r) => r.name, render: (r) => <span className="font-semibold">{r.name}</span>},
              {key: 'upt', header: 'UPT', align: 'right', sortValue: (r) => r.upt, render: (r) => <span className="font-bold a7-accent">{r.upt.toFixed(2)}</span>},
              {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
            ]}
          />
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 12. INVENTORI DRILLDOWNS (invSloc, invMinus, invStore)
  // -------------------------------------------------------------------------
  if (current.type === 'invSloc') {
    const details = getStoreInventoryDetails(activeStores);
    const slocDesc: Record<typeof current.sloc, string> = {
      '1000': 'Unrestricted (Barang siap jual)',
      '1001': 'Defect / Barang cacat',
      '1002': 'Display toko',
      '1005': 'Transit / Proses pengiriman',
      '2000': 'Reservasi / Order pelanggan',
    };
    const rows = details.map((d) => ({
      store: d.store,
      ...d.slocs[current.sloc],
    }));

    return (
      <DrillModalShell
        title={`SLOC ${current.sloc} · ${slocDesc[current.sloc]}`}
        subtitle="Klik toko untuk melihat seluruh profil inventori toko tersebut"
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-3 gap-3">
          <StatBox label="Total SKU" value={formatNumber(rows.reduce((a, r) => a + r.sku, 0))} />
          <StatBox label="Total Qty" value={formatNumber(rows.reduce((a, r) => a + r.qty, 0))} />
          <StatBox label="Total Nilai" value={formatRp(rows.reduce((a, r) => a + r.val, 0), 2)} accent="var(--a7-p1)" />
        </div>
        <div className="a7-card-soft rounded-2xl border p-4">
          <SearchableTable
            rows={rows}
            defaultSortKey="val"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (r) => r.store.name,
                searchText: (r) => `${r.store.id} ${r.store.name}`,
                render: (r) => <span className="a7-text-main font-semibold">{r.store.id} · {r.store.name}</span>,
              },
              {key: 'sku', header: 'SKU', align: 'right', sortValue: (r) => r.sku, render: (r) => formatNumber(r.sku)},
              {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
              {key: 'val', header: 'Nilai', align: 'right', sortValue: (r) => r.val, render: (r) => <span className="font-bold">{formatRp(r.val, 1)}</span>},
            ]}
            onRowClick={(r) => onPush({type: 'invStore', storeId: r.store.id})}
          />
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'invMinus') {
    const storeDetails = getStoreInventoryDetails(activeStores).map((d) => d.store);
    const minusRows = getLiveOrFallbackMinusStock(activeStores);
    return (
      <DrillModalShell
        title="Rincian Stok Minus Area 7"
        subtitle="Prioritas stock opname & penyesuaian administrasi"
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Per Toko (Urut nilai minus terbesar)</h3>
            <SearchableTable
              rows={storeDetails}
              defaultSortKey="val"
              searchable
              searchPlaceholder="Cari toko..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'store',
                  header: 'Toko',
                  searchText: (s) => `${s.id} ${s.name}`,
                  render: (s) => <span className="font-semibold">{s.id} · {s.name}</span>,
                },
                {key: 'sku', header: 'SKU', align: 'right', sortValue: (s) => s.minusSkuCount, render: (s) => s.minusSkuCount},
                {
                  key: 'val',
                  header: 'Nilai Minus',
                  align: 'right',
                  sortValue: (s) => s.minusValue,
                  render: (s) => <span className="font-bold text-rose-500">-{formatRp(s.minusValue, 1)}</span>,
                },
              ]}
              onRowClick={(s) => onPush({type: 'invStore', storeId: s.id})}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Artikel Stok Minus ({minusRows.length})</h3>
            <SearchableTable
              rows={minusRows}
              searchable
              searchPlaceholder="Cari SKU atau artikel..."
              maxHeightClass="max-h-[420px] overflow-y-auto"
              columns={[
                {
                  key: 'item',
                  header: 'Artikel',
                  searchText: (r) => `${r.storeId} ${r.sku} ${r.name}`,
                  render: (r) => (
                    <div>
                      <div className="font-semibold">{r.name}</div>
                      <div className="a7-text-mut text-[10.5px]">{r.storeId} · {r.sku}</div>
                    </div>
                  ),
                },
                {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => <span className="font-bold text-rose-500">{r.qty}</span>},
                {key: 'val', header: 'Nilai', align: 'right', sortValue: (r) => Math.abs(r.value), render: (r) => formatRp(r.value, 1)},
              ]}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  if (current.type === 'invStore') {
    const targetStore = storeById(current.storeId);
    const liveInv = getLiveInvModel([targetStore.id]);
    const det = getStoreInventoryDetails([targetStore])[0];
    const s = det.store;
    const matiItems = getLiveOrFallbackDeadStock([s]);
    const proposals = getLiveOrFallbackOperProposals([s]);

    return (
      <DrillModalShell
        title={`Inventori · ${s.id} ${s.name}`}
        subtitle={`Snapshot ${liveInv?.asof || 'terbaru'} · Luas toko ${formatNumber(det.luasSqm)} m²`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Value Stock" value={formatRp(s.stockValue, 2)} sub={`${formatNumber(s.skuCount)} SKU`} accent="var(--a7-p1)" />
          <StatBox label="MOS" value={`${s.mos.toFixed(2)} bln`} sub={`Avg sales ${formatRp(det.avgSalesMonth, 1)}`} accent={s.mos <= 2.8 ? '#10b981' : '#ef4444'} />
          <StatBox label="INV / m²" value={det.luasSqm > 0 ? formatRp(s.stockValue / det.luasSqm, 1) : '—'} sub={`Luasan ${det.luasSqm} m²`} />
          <StatBox label="Stok Minus" value={`-${formatRp(s.minusValue, 1)}`} sub={`${s.minusSkuCount} SKU`} accent="#ef4444" />
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Kondisi Stok (SLOC 1000)</h3>
            <DonutChart
              slices={[
                {label: 'Laku', value: det.cond.laku.val, color: '#10b981'},
                {label: 'Sedang', value: det.cond.sedang.val, color: '#3b82f6'},
                {label: 'Lambat', value: det.cond.lambat.val, color: '#f59e0b'},
                {label: 'Mati', value: det.cond.mati.val, color: '#ef4444'},
              ]}
              centerTitle="SLOC 1000"
              centerValue={formatRp(det.slocs['1000'].val, 1)}
              size={165}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Rincian per SLOC</h3>
            <SearchableTable
              rows={Object.entries(det.slocs).map(([k, v]) => ({k, ...v}))}
              columns={[
                {key: 'k', header: 'SLOC', render: (r) => <span className="font-bold">{r.k}</span>},
                {key: 'sku', header: 'SKU', align: 'right', render: (r) => formatNumber(r.sku)},
                {key: 'qty', header: 'Qty', align: 'right', render: (r) => formatNumber(r.qty)},
                {key: 'val', header: 'Nilai', align: 'right', render: (r) => <span className="font-bold">{formatRp(r.val, 1)}</span>},
              ]}
            />
          </div>
        </div>

        <div className="grid gap-4 lg:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Stok Tidak Laku ({matiItems.length})</h3>
            <SearchableTable
              rows={matiItems}
              searchable
              searchPlaceholder="Cari artikel stok mati..."
              maxHeightClass="max-h-[380px] overflow-y-auto"
              emptyText="Tidak ada item stok mati prioritas tinggi"
              columns={[
                {
                  key: 'name',
                  header: 'Artikel',
                  searchText: (r) => `${r.sku} ${r.name} ${r.dept}`,
                  render: (r) => (
                    <div>
                      <div className="font-semibold">{r.name}</div>
                      <div className="a7-text-mut text-[10.5px]">{r.sku}</div>
                    </div>
                  ),
                },
                {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
                {key: 'val', header: 'Nilai', align: 'right', sortValue: (r) => r.value, render: (r) => formatRp(r.value, 1)},
              ]}
            />
          </div>
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main mb-2 text-xs font-bold">Usulan Oper Antar Store ({proposals.length})</h3>
            <SearchableTable
              rows={proposals}
              searchable
              searchPlaceholder="Cari usulan oper..."
              maxHeightClass="max-h-[380px] overflow-y-auto"
              emptyText="Belum ada usulan oper untuk toko ini"
              columns={[
                {
                  key: 'name',
                  header: 'Artikel',
                  searchText: (r) => `${r.sku} ${r.name} ${r.fromId} ${r.toId}`,
                  render: (r) => <span className="font-semibold">{r.name}</span>,
                },
                {
                  key: 'dir',
                  header: 'Arah',
                  render: (r) => (r.fromId === s.id ? `➡️ ke ${r.toId}` : `⬅️ dari ${r.fromId}`),
                },
                {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
                {key: 'val', header: 'Nilai', align: 'right', sortValue: (r) => r.value, render: (r) => formatRp(r.value, 1)},
              ]}
            />
          </div>
        </div>
      </DrillModalShell>
    );
  }

  // -------------------------------------------------------------------------
  // 13. CITY GROUP DRILLDOWN (cityGroup)
  // -------------------------------------------------------------------------
  if (current.type === 'cityGroup') {
    const allIds = AREA7_STORES.map((s) => s.id);
    const liveAll = getLivePeriodStorePerf(period, allIds, customRange);
    const allRef: StoreRecord[] =
      liveAll ??
      AREA7_STORES.map((s) => ({
        ...s,
        salesMtd: s.salesMtd * mult,
        targetMtd: s.targetMtd * mult,
      }));
    const groupStores = allRef.filter((s) => current.storeIds.includes(s.id));
    const totArea = allRef.reduce((a, s) => a + s.salesMtd, 0);
    const totS = groupStores.reduce((a, s) => a + s.salesMtd, 0);
    const totT = groupStores.reduce((a, s) => a + s.targetMtd, 0);
    const ach = totT > 0 ? (totS / totT) * 100 : 0;

    return (
      <DrillModalShell
        title={`Kelompok: ${current.title}`}
        subtitle={`${groupStores.length} toko · ${periodLabel} · Kontribusi ${((totS / Math.max(1, totArea)) * 100).toFixed(1)}% terhadap Area 7`}
        canGoBack={stack.length > 1}
        onBack={onBack}
        onClose={onClose}
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <StatBox label="Total Sales" value={formatRp(totS, 1)} sub={`Target ${formatRp(totT, 1)}`} accent="var(--a7-p1)" />
          <StatBox label="Capaian" value={`${ach.toFixed(1)}%`} accent={achColor(ach)} />
          <StatBox label="Kontribusi Area" value={`${((totS / Math.max(1, totArea)) * 100).toFixed(1)}%`} />
          <StatBox label="Jumlah Toko" value={`${groupStores.length} toko`} />
        </div>

        <div className="a7-card-soft rounded-2xl border p-4">
          <h3 className="a7-text-main mb-2.5 text-xs font-bold">Daftar Toko (klik untuk rincian lengkap)</h3>
          <SearchableTable
            rows={groupStores}
            defaultSortKey="sales"
            searchable
            searchPlaceholder="Cari toko..."
            maxHeightClass="max-h-[420px] overflow-y-auto"
            columns={[
              {
                key: 'store',
                header: 'Toko',
                sortValue: (s) => s.name,
                searchText: (s) => `${s.id} ${s.name} ${s.district}`,
                render: (s) => (
                  <div>
                    <div className="a7-text-main font-semibold">{s.id} · {s.name}</div>
                    <div className="a7-text-mut text-[10.5px]">{s.district} · Tipe {s.type} · Size {s.size}</div>
                  </div>
                ),
              },
              {
                key: 'sales',
                header: 'Sales',
                align: 'right',
                sortValue: (s) => s.salesMtd,
                render: (s) => <span className="font-bold">{formatRp(s.salesMtd, 1)}</span>,
              },
              {
                key: 'ach',
                header: 'Capaian',
                align: 'center',
                sortValue: (s) => (s.targetMtd > 0 ? s.salesMtd / s.targetMtd : 0),
                render: (s) => {
                  const a = s.targetMtd > 0 ? (s.salesMtd / s.targetMtd) * 100 : 0;
                  return (
                    <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(a)}`}>
                      {a.toFixed(1)}%
                    </span>
                  );
                },
              },
              {
                key: 'ly',
                header: 'vs LY',
                align: 'center',
                sortValue: (s) => s.lyGrowth,
                render: (s) => <GrowthChip value={s.lyGrowth} compact />,
              },
              {
                key: 'map',
                header: 'Lokasi',
                align: 'center',
                render: (s) => (
                  <span className="a7-accent inline-flex items-center gap-1 text-[11px] font-semibold">
                    <MapPin className="h-3 w-3" />
                    {s.lat.toFixed(3)}, {s.lon.toFixed(3)}
                  </span>
                ),
              },
            ]}
            onRowClick={(s) => {
              onClose();
              onSelectStore(s);
            }}
          />
        </div>
      </DrillModalShell>
    );
  }

  return null;
};
