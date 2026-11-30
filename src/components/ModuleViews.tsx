import React, {useEffect, useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  Calendar,
  ClipboardList,
  CloudRain,
  CloudSun,
  Menu,
  Plus,
  RefreshCw,
  Share2,
  Sun,
  Trash2,
  TrendingDown,
  X,
} from 'lucide-react';
import {
  AREA7_STORES,
  MENU_CATALOG,
  PERIOD_SCALE,
  ROLE_LIST,
  SALES_ID_TEAM,
  STRATEGY_COLORS,
  STRATEGY_NAMES,
  formatNumber,
  formatRp,
  getAggregatedMetrics,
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
  MONTHS_ID,
  getAdhocMeta,
  getDeptStoreStats,
  getDiscontinueBatches,
  getFocusArticles,
  getForecastSummary,
  getIncentiveArticles,
  getLiveCityMonthlyAch,
  getLiveDuniaModel,
  getLiveIncModel,
  getLiveInvModel,
  getLiveOrFallbackDeadStock,
  getLiveOrFallbackMinusStock,
  getLiveOrFallbackNoMaster,
  getLiveOrFallbackOperProposals,
  getLivePeriodStorePerf,
  getLiveSalesIdModel,
  getLiveSegModel,
  getLiveStratModel,
  getLiveUptModel,
  getLiveXmasModel,
  getMarketStoreAnalysis,
  getMetricDailySeries,
  getSegBrackets,
  getStoreInventoryDetails,
  getStoreMonthlyAch,
  getStoreZoneAch,
  getUptByChannelAndRole,
  getUptWeekdayPattern,
  getZoneMonthlyTrend,
  type DotType,
} from '../data/area7Details';
import type {MissingScanResult} from '../data/gasAdapter';
import type {ScriptSyncState} from '../hooks/useNotifications';
import type {VisitNote, VisitNoteStatus} from '../hooks/useVisitNotes';
import {
  ComboChart,
  DonutChart,
  DrillModalShell,
  GrowthChip,
  HeatmapTable,
  HorizontalBarList,
  ProgressBar,
  RingProgress,
  SearchableTable,
  SegmentedBar,
  Sparkline,
  VsChips,
  achBadgeClass,
  achColor,
  type TableColumn,
} from './DataWidgets';
import {ModuleDrilldowns, type DrillState} from './ModuleDrilldowns';
import {SettingView} from './SettingView';

interface ModuleViewsProps {
  menu: MenuId;
  period: PeriodKey;
  customRange: CustomDateRange;
  selectedStore: string;
  lockedStoreId?: string | null;
  darkMode: boolean;
  pushEnabled: boolean;
  unreadCount: number;
  syncState: ScriptSyncState;
  liveRevision?: number;
  missingScan?: MissingScanResult;
  appSettings: AppSettings;
  authFetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  visitNotes?: VisitNote[];
  currentAuthor?: string;
  onChangePeriod: (p: PeriodKey) => void;
  onChangeCustomRange: (range: CustomDateRange) => void;
  onChangeStore: (s: string) => void;
  onNavigateMenu: (menu: MenuId, storeId?: string) => void;
  onBackHome: () => void;
  onOpenDrawer: () => void;
  onOpenNotifications: () => void;
  onOpenShare: () => void;
  onSelectStore: (store: StoreRecord) => void;
  onToggleDark: () => void;
  onRequestPush: () => void;
  onSyncNow: (customGasUrl?: string) => void;
  onSimulateUpdate: () => void;
  onSaveSettingsPatch: (patch: Partial<AppSettings>) => void;
  onPickTheme: (themeId: string) => void;
  onPickFont: (fontName: string) => void;
  onAddVisitNote?: (payload: {
    storeId: string;
    storeName: string;
    note: string;
    status?: VisitNoteStatus;
    targetDate?: string;
    author?: string;
  }) => Promise<boolean>;
  onUpdateNoteStatus?: (id: string, status: VisitNoteStatus) => Promise<void> | void;
  onDeleteVisitNote?: (id: string) => Promise<void> | void;
}

interface WeatherItem {
  city: string;
  temp: number;
  humidity: number;
  precipitation: number;
  weatherCode: number;
  windSpeed: number;
}

const SectionHeading: React.FC<{title: string; sub?: string}> = ({title, sub}) => (
  <div className="pt-1">
    <h2 className="a7-text-main font-display text-base font-bold">{title}</h2>
    {sub && <p className="a7-text-mut text-xs">{sub}</p>}
  </div>
);

const XMAS_CATS = ['Christmas', 'Krisbow SYNC', 'Norium', 'Discontinue'] as const;
const XMAS_COLORS = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b'];
const SEG_COLORS = ['#6a4cff', '#3b82f6', '#14b8a6', '#10b981', '#f59e0b', '#f97316', '#ec4899'];
const DOT_COLORS: Record<DotType, string> = {
  HIJAU: '#10b981',
  BIRU: '#3b82f6',
  MERAH: '#ef4444',
};

const MACRO_NEWS = [
  {
    title: 'Daya beli konsumen ritel rumah tangga kuartal IV terjaga menjelang akhir tahun',
    source: 'Ekonomi Ritel ID',
    date: '28 Nov 2026',
    tag: 'makro',
  },
  {
    title: 'Musim hujan Jabodetabek dorong permintaan produk waterproofing, pompa air & kebersihan',
    source: 'Laporan Cuaca & Konsumen',
    date: '27 Nov 2026',
    tag: 'cuaca',
  },
  {
    title: 'Tren belanja akhir pekan di mal Jakarta Selatan meningkat 6,4% dibanding pekan lalu',
    source: 'Retail Traffic Monitor',
    date: '26 Nov 2026',
    tag: 'mobilitas',
  },
  {
    title: 'Segmen perangkat smart home & dekorasi musiman mencatat pertumbuhan tertinggi November',
    source: 'Home Living Index',
    date: '25 Nov 2026',
    tag: 'industri',
  },
];

export const ModuleViews: React.FC<ModuleViewsProps> = ({
  menu,
  period,
  customRange,
  selectedStore,
  lockedStoreId,
  darkMode,
  pushEnabled,
  unreadCount,
  syncState,
  liveRevision = 0,
  missingScan,
  appSettings,
  authFetch,
  visitNotes = [],
  currentAuthor,
  onChangePeriod,
  onChangeCustomRange,
  onChangeStore,
  onNavigateMenu,
  onBackHome,
  onOpenDrawer,
  onOpenNotifications,
  onOpenShare,
  onSelectStore,
  onToggleDark,
  onRequestPush,
  onSyncNow,
  onSimulateUpdate,
  onSaveSettingsPatch,
  onPickTheme,
  onPickFont,
  onAddVisitNote,
  onUpdateNoteStatus,
  onDeleteVisitNote,
}) => {
  const [drillStack, setDrillStack] = useState<DrillState[]>([]);
  const [gapHide, setGapHide] = useState(false);
  const [gapModalOpen, setGapModalOpen] = useState(false);
  const [salesHeatMode, setSalesHeatMode] = useState<'M' | 'D'>('M');
  const [segChannel, setSegChannel] = useState<'ALL' | 'OFFLINE' | 'ONLINE' | 'PROJECT'>('ALL');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [cityGroupMode, setCityGroupMode] = useState<'CITY' | 'TYPE' | 'SIZE' | 'STORE'>('CITY');
  const [marketDropTh, setMarketDropTh] = useState<number>(2);
  const [marketCityFilter, setMarketCityFilter] = useState<string>('ALL');
  const [noteStoreId, setNoteStoreId] = useState<string>(lockedStoreId || 'A369');
  const [noteDraft, setNoteDraft] = useState('');
  const [noteTargetDate, setNoteTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingNote, setSavingNote] = useState(false);
  const [weatherData, setWeatherData] = useState<{updatedAt: string; items: WeatherItem[]} | null>(
    null,
  );
  const [weatherLoading, setWeatherLoading] = useState(false);

  useEffect(() => {
    setDrillStack([]);
  }, [menu]);

  useEffect(() => {
    if (lockedStoreId) {
      setNoteStoreId(lockedStoreId);
    }
  }, [lockedStoreId]);

  const openDrill = (next: DrillState) => setDrillStack([next]);
  const pushDrill = (next: DrillState) => setDrillStack((prev) => [...prev, next]);
  const popDrill = () => setDrillStack((prev) => prev.slice(0, -1));

  const meta = MENU_CATALOG.find((m) => m.id === menu) || MENU_CATALOG[0];
  const agg = useMemo(
    () => getAggregatedMetrics(period, selectedStore, customRange),
    [period, selectedStore, customRange, liveRevision],
  );
  const dayAgg = useMemo(
    () => getAggregatedMetrics('DAY', selectedStore),
    [selectedStore, liveRevision],
  );
  const mtdAgg = useMemo(
    () => getAggregatedMetrics('MTD', selectedStore),
    [selectedStore, liveRevision],
  );
  const ytdAgg = useMemo(
    () => getAggregatedMetrics('YTD', selectedStore),
    [selectedStore, liveRevision],
  );
  const mult = PERIOD_SCALE[period].mult;

  const fetchWeather = () => {
    setWeatherLoading(true);
    const fetcher = authFetch || fetch;
    fetcher('/api/weather')
      .then((r) => r.json())
      .then((d) => {
        if (d && Array.isArray(d.items)) {
          setWeatherData({updatedAt: d.updatedAt, items: d.items});
        }
      })
      .catch(() => {})
      .finally(() => setWeatherLoading(false));
  };

  useEffect(() => {
    if (menu === 'market' && !weatherData && !weatherLoading) {
      fetchWeather();
    }
  }, [menu, weatherData, weatherLoading]);

  const activeStoreIds = useMemo(() => agg.stores.map((s) => s.id), [agg.stores]);

  const periodStores = useMemo(() => {
    const live = getLivePeriodStorePerf(period, activeStoreIds, customRange);
    if (live) return live;
    return agg.stores.map((s) => ({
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
  }, [period, activeStoreIds, customRange, agg.stores, mult, liveRevision]);

  const forecast = useMemo(() => getForecastSummary(agg.stores), [agg.stores, liveRevision]);
  const salesDailySeries = useMemo(
    () => getMetricDailySeries('sales', agg.stores, period === 'DAY' ? 'MTD' : period, customRange),
    [agg.stores, period, customRange, liveRevision],
  );
  const sortedStores = useMemo(
    () =>
      [...periodStores].sort(
        (a, b) =>
          (b.targetMtd > 0 ? b.salesMtd / b.targetMtd : 0) -
          (a.targetMtd > 0 ? a.salesMtd / a.targetMtd : 0),
      ),
    [periodStores],
  );

  // -------------------------------------------------------------------------
  // DERIVED MODULE DATASETS (LIVE GAS PARITY)
  // -------------------------------------------------------------------------
  const liveSalesId = useMemo(
    () => getLiveSalesIdModel(period, activeStoreIds, customRange, appSettings),
    [period, activeStoreIds, customRange, appSettings, liveRevision],
  );
  const liveDunia = useMemo(
    () => getLiveDuniaModel(period, activeStoreIds, customRange),
    [period, activeStoreIds, customRange, liveRevision],
  );
  const liveSeg = useMemo(
    () => getLiveSegModel(period, activeStoreIds, appSettings.seg, segChannel, customRange),
    [period, activeStoreIds, appSettings.seg, segChannel, customRange, liveRevision],
  );
  const liveStrat = useMemo(
    () => getLiveStratModel(period, activeStoreIds, customRange),
    [period, activeStoreIds, customRange, liveRevision],
  );
  const liveInc = useMemo(
    () => getLiveIncModel(period, activeStoreIds, customRange),
    [period, activeStoreIds, customRange, liveRevision],
  );
  const liveXmas = useMemo(
    () => getLiveXmasModel(period, activeStoreIds, customRange),
    [period, activeStoreIds, customRange, liveRevision],
  );
  const liveUpt = useMemo(
    () => getLiveUptModel(period, activeStoreIds, customRange),
    [period, activeStoreIds, customRange, liveRevision],
  );
  const liveInv = useMemo(
    () => getLiveInvModel(activeStoreIds),
    [activeStoreIds, liveRevision],
  );

  const segBrackets = useMemo(
    () => getSegBrackets(agg.stores, period, appSettings.seg, segChannel, customRange),
    [agg.stores, period, appSettings.seg, segChannel, customRange, liveRevision],
  );

  const incentiveItems = useMemo(
    () => getIncentiveArticles(agg.stores, period, customRange),
    [agg.stores, period, customRange, liveRevision],
  );

  const invDetails = useMemo(
    () => getStoreInventoryDetails(agg.stores),
    [agg.stores, liveRevision],
  );

  const allCityStores = useMemo(() => {
    const allIds = AREA7_STORES.map((s) => s.id);
    const live = getLivePeriodStorePerf(period, allIds, customRange);
    if (live) return live;
    return AREA7_STORES.map((s) => ({
      ...s,
      salesMtd: s.salesMtd * mult,
      targetMtd: s.targetMtd * mult,
    }));
  }, [period, customRange, mult, liveRevision]);

  const cityGroups = useMemo(() => {
    const groups = new Map<string, StoreRecord[]>();
    allCityStores.forEach((s) => {
      const key =
        cityGroupMode === 'CITY'
          ? s.city
          : cityGroupMode === 'TYPE'
            ? s.type === 'M'
              ? 'Mall (M)'
              : 'Independen (I)'
            : cityGroupMode === 'SIZE'
              ? `Size ${s.size}`
              : `${s.id} · ${s.name}`;
      const list = groups.get(key) || [];
      list.push(s);
      groups.set(key, list);
    });
    const totArea = allCityStores.reduce((a, s) => a + s.salesMtd, 0);
    return Array.from(groups.entries())
      .map(([label, list]) => {
        const sales = list.reduce((a, s) => a + s.salesMtd, 0);
        const target = list.reduce((a, s) => a + s.targetMtd, 0);
        const ach = target > 0 ? (sales / target) * 100 : 0;
        const lm =
          list.reduce((a, s) => a + s.lmGrowth * s.salesMtd, 0) /
          Math.max(1, list.reduce((a, s) => a + s.salesMtd, 0));
        const ly =
          list.reduce((a, s) => a + s.lyGrowth * s.salesMtd, 0) /
          Math.max(1, list.reduce((a, s) => a + s.salesMtd, 0));
        return {
          label,
          stores: list,
          storeIds: list.map((s) => s.id),
          sales,
          target,
          ach,
          share: (sales / Math.max(1, totArea)) * 100,
          lm,
          ly,
        };
      })
      .sort((a, b) => b.sales - a.sales);
  }, [cityGroupMode, allCityStores]);

  const renderFilterBar = () => {
    if (menu === 'setting') return null;
    const storeOptions = lockedStoreId
      ? AREA7_STORES.filter((s) => s.id === lockedStoreId)
      : AREA7_STORES;
    return (
      <div className="a7-topbar no-print sticky top-[56px] z-20 w-full max-w-full border-b px-3 py-2.5 backdrop-blur-md sm:px-6">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="grid w-full grid-cols-3 gap-1.5 sm:flex sm:w-auto sm:items-center sm:gap-1">
            {(Object.keys(PERIOD_SCALE) as PeriodKey[]).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => onChangePeriod(p)}
                className={`min-h-[34px] rounded-lg px-2 py-1 text-[11px] font-semibold transition whitespace-nowrap sm:min-h-[36px] sm:px-3 sm:py-1.5 sm:text-xs ${
                  period === p
                    ? 'a7-btn-primary'
                    : 'a7-card-soft a7-text-mut border hover:brightness-95'
                }`}
              >
                {PERIOD_SCALE[p].short}
              </button>
            ))}
          </div>

          <select
            value={lockedStoreId || selectedStore}
            disabled={Boolean(lockedStoreId)}
            onChange={(e) => onChangeStore(e.target.value)}
            aria-label="Filter toko"
            className="a7-input min-h-[36px] w-full min-w-0 rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-80 sm:w-auto sm:max-w-[230px]"
          >
            {!lockedStoreId && (
              <option value="ALL">Semua Toko ({AREA7_STORES.length})</option>
            )}
            {storeOptions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.id} · {s.name}
              </option>
            ))}
          </select>
        </div>

        {period === 'CUSTOM' && (
          <div className="mx-auto mt-2 grid w-full max-w-6xl grid-cols-2 items-center gap-2 text-xs sm:flex sm:flex-wrap">
            <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center">
              <span className="a7-text-mut inline-flex items-center gap-1 font-semibold">
                <Calendar className="a7-accent h-3.5 w-3.5 shrink-0" />
                Dari
              </span>
              <input
                type="date"
                value={customRange.from}
                onChange={(e) =>
                  onChangeCustomRange({
                    from: e.target.value,
                    to: e.target.value > customRange.to ? e.target.value : customRange.to,
                  })
                }
                className="a7-input min-h-[34px] w-full min-w-0 rounded-lg border px-2 py-1 text-xs font-semibold sm:w-auto"
              />
            </label>
            <label className="flex min-w-0 flex-col gap-1 sm:flex-row sm:items-center">
              <span className="a7-text-mut font-semibold">Sampai</span>
              <input
                type="date"
                value={customRange.to}
                min={customRange.from}
                onChange={(e) =>
                  onChangeCustomRange({
                    from: e.target.value < customRange.from ? e.target.value : customRange.from,
                    to: e.target.value,
                  })
                }
                className="a7-input min-h-[34px] w-full min-w-0 rounded-lg border px-2 py-1 text-xs font-semibold sm:w-auto"
              />
            </label>
            <span className="a7-accent col-span-2 font-bold sm:col-span-1">
              ({PERIOD_SCALE.CUSTOM.days} hari)
            </span>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-w-0 w-full max-w-full overflow-x-clip pb-24 lg:pb-12">
      {/* Sticky Module Top Bar */}
      <header className="a7-topbar pt-safe no-print sticky top-0 z-30 flex min-h-[56px] w-full max-w-full items-center justify-between gap-2 border-b px-3 backdrop-blur-md sm:gap-3 sm:px-6">
        <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onBackHome}
            className="a7-text-main flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Kembali ke Home Quick Access"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="a7-text-main font-display truncate text-sm font-bold sm:text-base">
              {meta.title}
            </h1>
            <p className="a7-text-mut truncate text-[11px]">
              {PERIOD_SCALE[period].label} ·{' '}
              {selectedStore === 'ALL' ? `${AREA7_STORES.length} Toko Area 7` : `Toko ${selectedStore}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={onOpenShare}
            className="a7-card-soft inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-semibold hover:brightness-95 whitespace-nowrap shrink-0 sm:min-h-[40px] sm:px-3"
            aria-label="Bagikan atau ekspor laporan"
          >
            <Share2 className="a7-accent h-3.5 w-3.5" />
            <span className="hidden sm:inline">Bagikan</span>
          </button>
          <button
            type="button"
            onClick={() => onSyncNow()}
            className="a7-card-soft inline-flex min-h-[38px] min-w-[38px] items-center justify-center gap-1.5 rounded-xl border px-2 py-1.5 text-xs font-semibold hover:brightness-95 whitespace-nowrap shrink-0 sm:min-h-[40px] sm:px-3"
            aria-label="Sinkronkan data"
          >
            <RefreshCw className={`a7-accent h-3.5 w-3.5 ${syncState.syncing ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">{syncState.mode === 'live' ? 'Live' : 'Sync'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenNotifications}
            className="a7-card-soft relative flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border hover:brightness-95 sm:min-h-[40px] sm:min-w-[40px]"
            aria-label="Notifikasi"
          >
            <Bell className="a7-accent h-4 w-4" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white tabular-nums">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={onOpenDrawer}
            className="a7-card-soft flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border hover:brightness-95 lg:hidden"
            aria-label="Buka semua menu sidebar"
          >
            <Menu className="a7-text-main h-4 w-4" />
          </button>
        </div>
      </header>

      {renderFilterBar()}

      <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 px-3.5 pt-4 sm:space-y-5 sm:px-6 sm:pt-5">
        {/* GAS-faithful Missing Store Input Banner (gapBanner) */}
        {(() => {
          if (gapHide || !missingScan) return null;
          const isSalesView = ['ringkasan', 'sales', 'city', 'dunia'].includes(menu);
          const isSidView = ['sid', 'strat', 'inc', 'seg', 'upt', 'xmas'].includes(menu);
          if (!isSalesView && !isSidView) return null;
          const list = isSalesView ? missingScan.sales : missingScan.sid;
          if (!list.length) return null;
          return (
            <div
              role="button"
              tabIndex={0}
              onClick={() => setGapModalOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') setGapModalOpen(true);
              }}
              className="a7-card flex w-full min-w-0 cursor-pointer items-start gap-2.5 overflow-hidden rounded-2xl border border-amber-400/50 bg-amber-50/75 p-3.5 text-xs shadow-sm transition hover:brightness-95 dark:bg-amber-950/30"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
              <div className="min-w-0 flex-1 break-words leading-relaxed">
                <strong className="a7-text-main">
                  {list.length}{' '}
                  {isSalesView
                    ? 'toko belum input data sales harian'
                    : 'toko Sales ID belum terisi lengkap'}
                </strong>{' '}
                —{' '}
                <span className="a7-text-mut">
                  {list
                    .slice(0, 4)
                    .map((x) => `${x.id} belum input tgl (${x.datesLabel})`)
                    .join(' · ')}
                  {list.length > 4 ? ` · +${list.length - 4} toko lain` : ''}
                </span>{' '}
                · <span className="a7-accent font-semibold underline">lihat detail</span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setGapHide(true);
                }}
                className="a7-btn-soft flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border"
                aria-label="Tutup peringatan"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })()}

        {/* =================================================================== */}
        {/* 1. RINGKASAN AREA 7                                                 */}
        {/* =================================================================== */}
        {menu === 'ringkasan' && (
          <>
            {syncState.mode !== 'live' && (
              <button
                type="button"
                onClick={() => onNavigateMenu('setting')}
                className="a7-card flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-2xl border border-amber-400/50 bg-amber-50/80 px-4 py-3 text-left text-xs transition hover:brightness-95 dark:bg-amber-950/30"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0">
                    <span className="a7-text-main font-bold">Mode Data Snapshot</span>
                    <span className="a7-text-mut block text-[11px]">
                      Menampilkan data snapshot · ketuk Setting untuk tarik data live terbaru.
                    </span>
                  </div>
                </div>
                <span className="a7-accent shrink-0 font-bold underline">Cek Setting →</span>
              </button>
            )}
            <div className="grid gap-3.5 md:grid-cols-3">
              {(
                [
                  {key: 'day' as const, label: PERIOD_SCALE.DAY.label, data: dayAgg, slot: 0, onlyLy: false},
                  {key: 'mtd' as const, label: PERIOD_SCALE.MTD.label, data: mtdAgg, slot: 1, onlyLy: false},
                  {key: 'ytd' as const, label: PERIOD_SCALE.YTD.label, data: ytdAgg, slot: 2, onlyLy: true},
                ] as const
              ).map((card) => (
                <button
                  key={card.label}
                  type="button"
                  onClick={() => openDrill({type: 'bigPeriod', key: card.key})}
                  className={`a7-icon-${card.slot} w-full min-w-0 overflow-hidden cursor-pointer rounded-2xl p-4 sm:p-5 text-left shadow-sm transition hover:brightness-105 active:scale-[0.99]`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold opacity-90 truncate">{card.label}</div>
                      <div className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums">
                        {formatRp(card.data.sales)}
                      </div>
                    </div>
                    <RingProgress pct={card.data.ach} color="currentColor" size={68} stroke={7} />
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs opacity-90 tabular-nums">
                    <span className="truncate">Target {formatRp(card.data.target)}</span>
                    <span className="shrink-0 font-semibold">Klik: rincian</span>
                  </div>
                  <VsChips
                    lw={card.onlyLy ? undefined : card.data.lwWeighted}
                    lm={card.onlyLy ? undefined : card.data.lmWeighted}
                    ly={card.data.lyWeighted}
                    onCard
                  />
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              {/* Sorotan + Tren Sales vs Target */}
              <div className="a7-card flex min-w-0 flex-col justify-between gap-4 rounded-2xl border p-4 sm:p-5 lg:col-span-7">
                <div>
                  <h2 className="a7-text-main font-display text-base font-bold">Sorotan</h2>
                  <p className="a7-text-mut text-xs">
                    Otomatis dari data periode {PERIOD_SCALE[period].label} · klik untuk membuka rincian
                  </p>
                  <div className="mt-3 space-y-2">
                    {[
                      ...(sortedStores.length > 0
                        ? [
                            {
                              tone: 'up' as const,
                              icon: '🏆',
                              text: `Toko terbaik: ${sortedStores[0].id} ${sortedStores[0].name} mencapai ${((sortedStores[0].salesMtd / Math.max(1, sortedStores[0].targetMtd)) * 100).toFixed(1)}% target`,
                              onClick: () => onSelectStore(sortedStores[0]),
                            },
                            {
                              tone: 'down' as const,
                              icon: '⚠️',
                              text: `${sortedStores[sortedStores.length - 1].id} ${sortedStores[sortedStores.length - 1].name} butuh perhatian (${((sortedStores[sortedStores.length - 1].salesMtd / Math.max(1, sortedStores[sortedStores.length - 1].targetMtd)) * 100).toFixed(1)}% · vs LY ${sortedStores[sortedStores.length - 1].lyGrowth.toFixed(1)}%)`,
                              onClick: () => onSelectStore(sortedStores[sortedStores.length - 1]),
                            },
                          ]
                        : []),
                      {
                        tone: 'up' as const,
                        icon: '💰',
                        text: `Potensi tambahan insentif ${formatRp(agg.incentivePotential, 1)} dari ${agg.articlesNo} artikel mendekati syarat`,
                        onClick: () => openDrill({type: 'incBig', kind: 2}),
                      },
                      {
                        tone: 'down' as const,
                        icon: '📦',
                        text: `Nilai stok mati Area 7 tercatat ${formatRp(agg.deadStockValue, 1)} (MOS rata-rata ${agg.avgMos.toFixed(2)} bln)`,
                        onClick: () => onNavigateMenu('inv'),
                      },
                    ].map((al, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={al.onClick}
                        className="a7-card-soft flex w-full cursor-pointer items-center gap-3 rounded-xl border-l-4 border px-3.5 py-2.5 text-left text-xs transition hover:brightness-95"
                        style={{borderLeftColor: al.tone === 'up' ? '#10b981' : '#ef4444'}}
                      >
                        <span className="text-base">{al.icon}</span>
                        <span className="a7-text-main flex-1 font-medium">{al.text}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="a7-text-main text-xs font-bold">
                      Tren Sales Harian vs Target (klik batang untuk rincian hari)
                    </h3>
                    <span className="a7-accent text-xs font-bold tabular-nums">
                      Pace {forecast.projAch.toFixed(1)}%
                    </span>
                  </div>
                  <ComboChart
                    labels={salesDailySeries.slice(-14).map((d) => d.label.split(' ')[0])}
                    bars={[
                      {
                        name: 'Aktual',
                        data: salesDailySeries.slice(-14).map((d) => d.actual),
                        colorFn: (i) => {
                          const s = salesDailySeries.slice(-14)[i];
                          return achColor((s.actual / Math.max(1, s.target)) * 100);
                        },
                      },
                    ]}
                    lines={[
                      {
                        name: 'Target',
                        data: salesDailySeries.slice(-14).map((d) => d.target),
                        color: 'var(--a7-p1)',
                        dashed: true,
                      },
                    ]}
                    formatValue={(v) => formatRp(v, 0)}
                    onBarClick={(i) => {
                      const d = salesDailySeries.slice(-14)[i];
                      openDrill({type: 'day', dayIndex: i, label: d.label});
                    }}
                    height={190}
                  />
                </div>
              </div>

              {/* Proyeksi Akhir Bulan Card (Clickable + Per-Store Pace List) */}
              <div className="a7-card flex min-w-0 flex-col justify-between gap-3 rounded-2xl border p-4 sm:p-5 lg:col-span-5">
                <button
                  type="button"
                  onClick={() => openDrill({type: 'forecast'})}
                  className="cursor-pointer text-left transition hover:opacity-90"
                >
                  <div className="flex items-center justify-between">
                    <h2 className="a7-text-main font-display text-base font-bold">
                      Proyeksi Akhir Bulan
                    </h2>
                    <span className="a7-btn-soft rounded-lg border px-2 py-0.5 text-[11px] font-bold">
                      Detail Proyeksi →
                    </span>
                  </div>
                  <p className="a7-text-mut text-xs">
                    November · penuh = tercapai, pucat = proyeksi, garis = 100% target
                  </p>
                  <div className="mt-3 flex items-center gap-4">
                    <RingProgress
                      pct={forecast.projAch}
                      size={84}
                      stroke={10}
                      color={achColor(forecast.projAch)}
                      trackColor="var(--a7-card2)"
                      labelColor="var(--a7-ink)"
                    />
                    <div className="a7-text-mut space-y-0.5 text-xs tabular-nums">
                      <div>
                        Proyeksi <b className="a7-text-main">{formatRp(forecast.proj, 2)}</b> dari{' '}
                        <b className="a7-text-main">{formatRp(forecast.fullTarget, 2)}</b>
                      </div>
                      <div>
                        Butuh <b className="text-amber-500">{formatRp(forecast.needPerDay, 1)}/hari</b> · ritme{' '}
                        <b className="a7-text-main">{formatRp(forecast.dailyPace, 1)}/hari</b>
                      </div>
                      <div>{forecast.remainingDays} hari tersisa</div>
                    </div>
                  </div>
                </button>

                <div className="a7-divider max-h-[250px] space-y-1 overflow-y-auto border-t pt-2.5 text-[11px] tabular-nums">
                  {forecast.perStore.map((row) => (
                    <button
                      key={row.store.id}
                      type="button"
                      onClick={() => onSelectStore(row.store)}
                      className="grid w-full cursor-pointer grid-cols-[minmax(68px,86px)_1fr_36px_62px] items-center gap-1.5 rounded-lg px-1.5 py-1.5 text-left transition hover:bg-black/[0.04] dark:hover:bg-white/[0.05] sm:gap-2"
                    >
                      <span className="a7-text-main truncate font-semibold">
                        {row.store.name}
                      </span>
                      <ProgressBar
                        pct={row.doneAch / 1.2}
                        projPct={row.projAch / 1.2}
                        markPct={83.33}
                        color={achColor(row.projAch)}
                        height={7}
                      />
                      <span
                        className="text-right font-bold"
                        style={{color: achColor(row.projAch)}}
                      >
                        {row.projAch.toFixed(0)}%
                      </span>
                      <span className="a7-text-mut text-right">
                        {row.needPerDay <= 0 ? (
                          <span className="font-bold text-emerald-500">✓ Ok</span>
                        ) : (
                          `${(row.needPerDay / 1e6).toFixed(1)} jt/hr`
                        )}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* 11 Menu Overview Tiles (persis GAS "Semua halaman dalam sekilas") */}
            <SectionHeading
              title="Semua Halaman dalam Sekilas"
              sub="Klik kartu untuk langsung membuka modul detail"
            />
            {(() => {
              const sidTeam = liveSalesId ? liveSalesId.list : SALES_ID_TEAM;
              const sidTop = sidTeam[0];
              const advStat = liveSalesId?.groupStats.find((g) => g.code === 'ADV');
              const advPct =
                liveSalesId && liveSalesId.totAreaSales > 0 && advStat
                  ? (advStat.sales / liveSalesId.totAreaSales) * 100
                  : appSettings.sidShare.ADV || 70;
              const segSinglePct = liveSeg
                ? liveSeg.totals.singlePct
                : segBrackets.reduce((a, b) => a + b.singlePct * (b.trxShare / 100), 0);
              const segBigPct = liveSeg
                ? liveSeg.totals.bigTicketPct
                : segBrackets.filter((b) => b.lo >= 1000000).reduce((a, b) => a + b.salesShare, 0);
              const hlAch = liveDunia
                ? (liveDunia.zones.find((z) => z.id === 'HL')?.ach ?? 0)
                : agg.stores.reduce((a, s) => a + s.duniaHomeLivingAch, 0) / Math.max(1, agg.stores.length);
              const hbAch = liveDunia
                ? (liveDunia.zones.find((z) => z.id === 'HB')?.ach ?? 0)
                : agg.stores.reduce((a, s) => a + s.duniaHobbiesAch, 0) / Math.max(1, agg.stores.length);
              const hiAch = liveDunia
                ? (liveDunia.zones.find((z) => z.id === 'HI')?.ach ?? 0)
                : agg.stores.reduce((a, s) => a + s.duniaImprovementAch, 0) / Math.max(1, agg.stores.length);
              const stratTotPct = liveStrat
                ? liveStrat.p5
                : agg.stores.reduce((a, s) => a + s.stratPct.reduce((x, y) => x + y, 0), 0) /
                  Math.max(1, agg.stores.length);
              const xmasTotal = liveXmas
                ? liveXmas.categories.reduce((a, c) => a + c.sales, 0)
                : periodStores.reduce((a, s) => a + s.xmasSales + s.syncSales + s.noriumSales + s.discSales, 0);
              const xmasOnly = liveXmas
                ? (liveXmas.categories[0]?.sales ?? 0)
                : periodStores.reduce((a, s) => a + s.xmasSales, 0);
              const syncOnly = liveXmas
                ? (liveXmas.categories[1]?.sales ?? 0)
                : periodStores.reduce((a, s) => a + s.syncSales, 0);

              return (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  menu: 'sales' as MenuId,
                  title: 'SALES PERFORMANCE',
                  val: `${mtdAgg.ach.toFixed(1)}%`,
                  sub: `${formatRp(mtdAgg.sales, 1)} / ${formatRp(mtdAgg.target, 1)}`,
                  foot: `Conv ${mtdAgg.conv.toFixed(1)}% · Basket Rp ${formatNumber(Math.round(mtdAgg.basket))}`,
                  color: '#6a4cff',
                },
                {
                  menu: 'dunia' as MenuId,
                  title: 'DEPARTEMEN 3 DUNIA',
                  val: '3 Dunia AZKO',
                  sub: `HL ${hlAch.toFixed(1)}% · HB ${hbAch.toFixed(1)}%`,
                  foot: `Home Improvement ${hiAch.toFixed(1)}%`,
                  color: '#14b8a6',
                },
                {
                  menu: 'seg' as MenuId,
                  title: 'SEGMENTASI',
                  val: `${formatNumber(agg.trx)} struk`,
                  sub: `Basket Rp ${formatNumber(Math.round(agg.basket))} · Single-item ${segSinglePct.toFixed(1)}%`,
                  foot: `Struk ≥ Rp 1 jt menyumbang ${segBigPct.toFixed(1)}% sales`,
                  color: '#3b82f6',
                },
                {
                  menu: 'strat' as MenuId,
                  title: '5 STRATEGI',
                  val: `${stratTotPct.toFixed(1)}%`,
                  sub: `Total kontribusi · target ${appSettings.stratTarget.reduce((a, b) => a + b, 0)}%`,
                  foot: STRATEGY_NAMES.map(
                    (n, i) =>
                      `${n.split(' ')[0]} ${(
                        liveStrat
                          ? (liveStrat.kpiVals[i]?.pct ?? 0)
                          : agg.stores.reduce((a, s) => a + s.stratPct[i], 0) / Math.max(1, agg.stores.length)
                      ).toFixed(1)}%`,
                  ).join(' · '),
                  color: '#f59e0b',
                },
                {
                  menu: 'inc' as MenuId,
                  title: 'PERKIRAAN INSENTIF',
                  val: formatRp(agg.incentiveEst, 1),
                  sub: `${agg.articlesOk} artikel memenuhi · ${agg.articlesNo} belum`,
                  foot: `Potensi tambahan ${formatRp(agg.incentivePotential, 1)}`,
                  color: '#10b981',
                },
                {
                  menu: 'sid' as MenuId,
                  title: 'SALES ID',
                  val: `${advPct.toFixed(1)}% Advisor`,
                  sub: `${sidTeam.length} karyawan tercatat`,
                  foot: sidTop
                    ? `🥇 ${sidTop.name} · ${formatRp(sidTop.salesMtd, 1)} (${sidTop.storeId})`
                    : 'Belum ada data Sales ID pada periode ini',
                  color: '#ec4899',
                },
                {
                  menu: 'xmas' as MenuId,
                  title: 'CHRISTMAS · SYNC · NORIUM',
                  val: formatRp(xmasTotal, 1),
                  sub: 'Total penjualan kategori fokus',
                  foot: `Christmas ${formatRp(xmasOnly, 1)} · SYNC ${formatRp(syncOnly, 1)}`,
                  color: '#ef4444',
                },
                {
                  menu: 'upt' as MenuId,
                  title: 'UPT DETAIL',
                  val: `${agg.upt.toFixed(2)} item`,
                  sub: `AUR Rp ${formatNumber(Math.round(agg.aur))} · vs LY ${agg.lyWeighted >= 0 ? '+' : ''}${agg.lyWeighted.toFixed(1)}%`,
                  foot: `vs LW ${agg.lwWeighted >= 0 ? '+' : ''}${agg.lwWeighted.toFixed(1)}% · vs LM ${agg.lmWeighted >= 0 ? '+' : ''}${agg.lmWeighted.toFixed(1)}%`,
                  color: '#8b5cf6',
                },
                {
                  menu: 'inv' as MenuId,
                  title: 'INVENTORI',
                  val: formatRp(agg.stockValue, 2),
                  sub: `MOS ${agg.avgMos.toFixed(2)} bln · ${formatNumber(agg.skuCount)} SKU`,
                  foot: `Stok mati ${formatRp(agg.deadStockValue, 1)} · Minus ${formatRp(agg.minusValue, 1)}`,
                  color: '#0ea5e9',
                },
                {
                  menu: 'market' as MenuId,
                  title: 'ANALISA PASAR',
                  val: `${agg.stores.filter((s) => s.lyGrowth <= -2).length} toko drop`,
                  sub: 'Turun vs tahun lalu (sebanding)',
                  foot: 'Cuaca live wilayah, berita makro & action plan',
                  color: '#f97316',
                },
                {
                  menu: 'city' as MenuId,
                  title: 'PERFORMANCE BY CITY',
                  val: cityGroups[0]?.label || 'Jakarta Selatan',
                  sub: `${cityGroups[0]?.share.toFixed(1)}% kontribusi · capaian ${cityGroups[0]?.ach.toFixed(0)}%`,
                  foot: cityGroups.map((g) => `${g.label} ${g.share.toFixed(0)}%`).join(' · '),
                  color: '#14b8a6',
                },
              ].map((t) => (
                <button
                  key={t.menu}
                  type="button"
                  onClick={() => onNavigateMenu(t.menu)}
                  className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:-translate-y-0.5 hover:brightness-[0.98]"
                  style={{borderTopColor: t.color}}
                >
                  <div className="a7-text-mut text-[11px] font-extrabold tracking-wide">{t.title}</div>
                  <div className="a7-text-main mt-1 font-display text-xl font-extrabold tabular-nums">
                    {t.val}
                  </div>
                  <div className="a7-text-mut mt-0.5 text-xs tabular-nums">{t.sub}</div>
                  <div className="a7-divider a7-text-mut mt-2.5 border-t pt-2 text-[11px] tabular-nums">
                    {t.foot}
                  </div>
                </button>
              ))}
            </div>
              );
            })()}
          </>
        )}

        {/* =================================================================== */}
        {/* 2. SALES PERFORMANCE AREA 7                                         */}
        {/* =================================================================== */}
        {menu === 'sales' && (
          <>
            {syncState.mode !== 'live' && (
              <button
                type="button"
                onClick={() => onNavigateMenu('setting')}
                className="a7-card flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 overflow-hidden rounded-2xl border border-amber-400/50 bg-amber-50/80 px-4 py-3 text-left text-xs transition hover:brightness-95 dark:bg-amber-950/30"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-500" />
                  <div className="min-w-0">
                    <span className="a7-text-main font-bold">Mode Data Snapshot</span>
                    <span className="a7-text-mut block text-[11px]">
                      Ketuk untuk sinkronisasi ulang data live dari server Area 7.
                    </span>
                  </div>
                </div>
                <span className="a7-accent shrink-0 font-bold underline">Buka Setting →</span>
              </button>
            )}
            {/* 3 Big Clickable Period KPI Cards */}
            <div className="grid gap-3.5 md:grid-cols-3">
              {(
                [
                  {key: 'day' as const, title: PERIOD_SCALE.DAY.label, data: dayAgg, slot: 0, onlyLy: false},
                  {key: 'mtd' as const, title: PERIOD_SCALE.MTD.label, data: mtdAgg, slot: 1, onlyLy: false},
                  {key: 'ytd' as const, title: PERIOD_SCALE.YTD.label, data: ytdAgg, slot: 2, onlyLy: true},
                ] as const
              ).map((c) => (
                <button
                  key={c.key}
                  type="button"
                  onClick={() => openDrill({type: 'bigPeriod', key: c.key})}
                  className={`a7-icon-${c.slot} w-full min-w-0 overflow-hidden cursor-pointer rounded-2xl p-4 sm:p-5 text-left shadow-sm transition hover:brightness-105`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold opacity-90 truncate">{c.title}</div>
                      <div className="mt-1 font-display text-xl sm:text-2xl font-extrabold tabular-nums">
                        {formatRp(c.data.sales)}
                      </div>
                    </div>
                    <RingProgress pct={c.data.ach} color="currentColor" size={72} stroke={8} />
                  </div>
                  <div className="mt-2 grid grid-cols-3 gap-1.5 text-[11px] opacity-90 tabular-nums">
                    <div className="min-w-0 truncate">Target: <b>{formatRp(c.data.target, 1)}</b></div>
                    <div className="min-w-0 truncate">Gap: <b>{c.data.gap >= 0 ? '+' : ''}{formatRp(c.data.gap, 1)}</b></div>
                    <div className="min-w-0 truncate text-right">≥100%: <b>{c.data.storesAchieved}/{c.data.stores.length}</b></div>
                  </div>
                  <VsChips
                    lw={c.onlyLy ? undefined : c.data.lwWeighted}
                    lm={c.onlyLy ? undefined : c.data.lmWeighted}
                    ly={c.data.lyWeighted}
                    onCard
                  />
                </button>
              ))}
            </div>

            {/* 4 Insight Cards */}
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="a7-card rounded-2xl border p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl">🏆</span>
                  <h3 className="a7-text-main text-xs font-bold">Toko Terbaik</h3>
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  {sortedStores.slice(0, 3).map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => onSelectStore(s)}
                      className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1.5 py-1 text-left hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span className="a7-text-main truncate font-medium">{s.name}</span>
                      <span className="font-bold text-emerald-500">
                        {((s.salesMtd / s.targetMtd) * 100).toFixed(0)}%
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="a7-card rounded-2xl border p-4">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl">⚠️</span>
                  <h3 className="a7-text-main text-xs font-bold">Perlu Perhatian</h3>
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  {[...sortedStores]
                    .reverse()
                    .slice(0, 3)
                    .map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => onSelectStore(s)}
                        className="flex w-full cursor-pointer items-center justify-between rounded-lg px-1.5 py-1 text-left hover:bg-black/5 dark:hover:bg-white/5"
                      >
                        <span className="a7-text-main truncate font-medium">{s.name}</span>
                        <span className="font-bold text-rose-500">
                          {((s.salesMtd / s.targetMtd) * 100).toFixed(0)}%
                        </span>
                      </button>
                    ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => openDrill({type: 'metric', key: 'traffic'})}
                className="a7-card cursor-pointer rounded-2xl border p-4 text-left transition hover:brightness-95"
              >
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xl">📈</span>
                  <h3 className="a7-text-main text-xs font-bold">Penahan & Pendorong Area</h3>
                </div>
                <div className="space-y-1.5 text-xs tabular-nums">
                  <div className="flex justify-between">
                    <span className="a7-text-mut">Traffic vs Target</span>
                    <span className={agg.traffic >= agg.trafficTarget ? 'font-bold text-emerald-500' : 'font-bold text-rose-500'}>
                      {agg.traffic >= agg.trafficTarget ? '+' : ''}
                      {formatNumber(agg.traffic - agg.trafficTarget)} org
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="a7-text-mut">Conversion Rate</span>
                    <span className={agg.conv >= agg.convTarget ? 'font-bold text-emerald-500' : 'font-bold text-rose-500'}>
                      {agg.conv - agg.convTarget >= 0 ? '+' : ''}
                      {(agg.conv - agg.convTarget).toFixed(1)} pp
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="a7-text-mut">Basket Size</span>
                    <span className={agg.basket >= agg.basketTarget ? 'font-bold text-emerald-500' : 'font-bold text-rose-500'}>
                      {agg.basket >= agg.basketTarget ? '+' : '-'}Rp{' '}
                      {formatNumber(Math.round(Math.abs(agg.basket - agg.basketTarget)))}
                    </span>
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => openDrill({type: 'forecast'})}
                className="a7-card cursor-pointer rounded-2xl border p-4 text-left transition hover:brightness-95"
              >
                <div className="flex items-center justify-between">
                  <h3 className="a7-text-main text-xs font-bold">Proyeksi Akhir Bulan</h3>
                  <span className="a7-btn-soft rounded-md border px-1.5 py-0.5 text-[10px] font-bold">
                    Nov
                  </span>
                </div>
                <div
                  className="mt-1 font-display text-2xl font-extrabold tabular-nums"
                  style={{color: achColor(forecast.projAch)}}
                >
                  {forecast.projAch.toFixed(0)}%
                </div>
                <ProgressBar pct={forecast.projAch} color={achColor(forecast.projAch)} height={7} />
                <div className="a7-text-mut mt-2 text-[11px] tabular-nums">
                  {formatRp(forecast.proj, 1)} dari {formatRp(forecast.fullTarget, 1)} · tercapai{' '}
                  {forecast.doneAch.toFixed(0)}%
                </div>
              </button>
            </div>

            {/* 9 Clickable Metric Cards */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {[
                {
                  key: 'traffic' as const,
                  title: 'Traffic',
                  val: formatNumber(agg.traffic),
                  sub: `Target ${formatNumber(agg.trafficTarget)} org`,
                  ach: (agg.traffic / agg.trafficTarget) * 100,
                  color: '#ef4444',
                },
                {
                  key: 'trx' as const,
                  title: 'Transaksi',
                  val: formatNumber(agg.trx),
                  sub: `Target ${formatNumber(agg.trxTarget)} struk`,
                  ach: (agg.trx / agg.trxTarget) * 100,
                  color: '#f59e0b',
                },
                {
                  key: 'basket' as const,
                  title: 'Basket Size',
                  val: `Rp ${formatNumber(Math.round(agg.basket))}`,
                  sub: `Target Rp ${formatNumber(Math.round(agg.basketTarget))}`,
                  ach: (agg.basket / agg.basketTarget) * 100,
                  color: '#f97316',
                },
                {
                  key: 'conv' as const,
                  title: 'Conversion Rate',
                  val: `${agg.conv.toFixed(1)}%`,
                  sub: `Target ${agg.convTarget.toFixed(1)}%`,
                  ach: (agg.conv / agg.convTarget) * 100,
                  color: '#ec4899',
                },
                {
                  key: 'upt' as const,
                  title: 'UPT',
                  val: agg.upt.toFixed(2),
                  sub: 'Item per transaksi',
                  spark: getMetricDailySeries('upt', agg.stores, period).map((x) => x.actual),
                  color: '#6a4cff',
                },
                {
                  key: 'aur' as const,
                  title: 'AUR',
                  val: `Rp ${formatNumber(Math.round(agg.aur))}`,
                  sub: 'Harga rata-rata per unit',
                  spark: getMetricDailySeries('aur', agg.stores, period).map((x) => x.actual),
                  color: '#ec4899',
                },
                {
                  key: 'online' as const,
                  title: 'Sales Online',
                  val: formatRp(agg.onlineSales, 1),
                  sub: `Kontribusi ${((agg.onlineSales / agg.sales) * 100).toFixed(1)}% · target ${appSettings.chanTarget.on}%`,
                  ach: ((agg.onlineSales / agg.sales) * 100 / Math.max(1, appSettings.chanTarget.on)) * 100,
                  color: '#ef4444',
                },
                {
                  key: 'offline' as const,
                  title: 'Sales Offline',
                  val: formatRp(agg.offlineSales, 1),
                  sub: `Kontribusi ${((agg.offlineSales / agg.sales) * 100).toFixed(1)}% · target ${appSettings.chanTarget.off}%`,
                  ach: ((agg.offlineSales / agg.sales) * 100 / Math.max(1, appSettings.chanTarget.off)) * 100,
                  color: '#14b8a6',
                },
                {
                  key: 'project' as const,
                  title: 'Sales Project',
                  val: formatRp(agg.projectSales, 1),
                  sub: `Kontribusi ${((agg.projectSales / agg.sales) * 100).toFixed(1)}% · target ${appSettings.chanTarget.pj}%`,
                  ach: ((agg.projectSales / agg.sales) * 100 / Math.max(1, appSettings.chanTarget.pj)) * 100,
                  color: '#f59e0b',
                },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => openDrill({type: 'metric', key: m.key})}
                  className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:brightness-[0.98]"
                  style={{borderTopColor: m.color}}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="a7-text-mut text-xs font-semibold">{m.title}</div>
                      <div className="a7-text-main mt-1 font-display text-xl font-extrabold tabular-nums">
                        {m.val}
                      </div>
                      <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">{m.sub}</div>
                    </div>
                    {'spark' in m && m.spark ? (
                      <Sparkline data={m.spark} color={m.color} />
                    ) : (
                      <RingProgress
                        pct={m.ach}
                        size={56}
                        stroke={6}
                        color={achColor(m.ach)}
                        trackColor="var(--a7-card2)"
                        labelColor="var(--a7-ink)"
                      />
                    )}
                  </div>
                  <VsChips lw={agg.lwWeighted} lm={agg.lmWeighted} ly={agg.lyWeighted} />
                </button>
              ))}
            </div>

            {/* Daily Sales Chart + Kenapa Gap */}
            <div className="grid gap-4 lg:grid-cols-12">
              <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                <h2 className="a7-text-main font-display text-base font-bold">
                  Pergerakan Harian Sales — {PERIOD_SCALE[period].label}
                </h2>
                <p className="a7-text-mut text-xs">
                  Klik batang untuk rincian toko pada hari tersebut · angka di atas batang = % capaian
                </p>
                <div className="mt-3">
                  <ComboChart
                    labels={salesDailySeries.map((d) => d.label.split(' ')[0])}
                    bars={[
                      {
                        name: 'Aktual',
                        data: salesDailySeries.map((d) => d.actual),
                        colorFn: (i) => {
                          const s = salesDailySeries[i];
                          return achColor((s.actual / Math.max(1, s.target)) * 100);
                        },
                      },
                    ]}
                    lines={[
                      {
                        name: 'Target',
                        data: salesDailySeries.map((d) => d.target),
                        color: 'var(--a7-p1)',
                      },
                      {
                        name: 'Tahun lalu',
                        data: salesDailySeries.map((d) => (d.ly != null ? d.ly : d.actual * 0.94)),
                        color: '#f59e0b',
                        dashed: true,
                      },
                    ]}
                    barTopLabels={salesDailySeries.map((d) =>
                      `${Math.round((d.actual / Math.max(1, d.target)) * 100)}`,
                    )}
                    formatValue={(v) => formatRp(v, 0)}
                    onBarClick={(i) =>
                      openDrill({type: 'day', dayIndex: i, label: salesDailySeries[i].label})
                    }
                    height={250}
                  />
                </div>
              </div>

              <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                <h2 className="a7-text-main font-display text-base font-bold">
                  Kenapa Gap?
                </h2>
                <p className="a7-text-mut text-xs">
                  Gap sales = {agg.gap >= 0 ? '+' : ''}{formatRp(agg.gap, 1)} (sales − target)
                </p>
                <div className="mt-4 space-y-4 text-xs tabular-nums">
                  {[
                    {
                      label: 'Traffic',
                      pct: (agg.traffic / agg.trafficTarget) * 100,
                      diffText: `${agg.traffic - agg.trafficTarget >= 0 ? '+' : ''}${formatNumber(agg.traffic - agg.trafficTarget)} org`,
                      sub: `Aktual ${formatNumber(agg.traffic)} · Target ${formatNumber(agg.trafficTarget)}`,
                      pos: agg.traffic >= agg.trafficTarget,
                    },
                    {
                      label: 'Conversion Rate',
                      pct: (agg.conv / agg.convTarget) * 100,
                      diffText: `${agg.conv - agg.convTarget >= 0 ? '+' : ''}${(agg.conv - agg.convTarget).toFixed(1)} pp`,
                      sub: `Aktual ${agg.conv.toFixed(1)}% · Target ${agg.convTarget.toFixed(1)}%`,
                      pos: agg.conv >= agg.convTarget,
                    },
                    {
                      label: 'Basket Size',
                      pct: (agg.basket / agg.basketTarget) * 100,
                      diffText: `${agg.basket >= agg.basketTarget ? '+' : '-'}Rp ${formatNumber(Math.round(Math.abs(agg.basket - agg.basketTarget)))}`,
                      sub: `Aktual Rp ${formatNumber(Math.round(agg.basket))} · Target Rp ${formatNumber(Math.round(agg.basketTarget))}`,
                      pos: agg.basket >= agg.basketTarget,
                    },
                  ].map((r) => (
                    <div key={r.label}>
                      <div className="flex justify-between font-bold">
                        <span className="a7-text-main">{r.label}</span>
                        <span className={r.pos ? 'text-emerald-500' : 'text-rose-500'}>{r.diffText}</span>
                      </div>
                      <div className="mt-1.5">
                        <ProgressBar pct={r.pct} color={achColor(r.pct)} height={8} />
                      </div>
                      <div className="a7-text-mut mt-1 text-[11px]">
                        {r.sub} · {r.pct.toFixed(0)}%
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Scorecard Toko Area 7 */}
            <div className="a7-card rounded-2xl border p-5">
              <SectionHeading
                title="Scorecard Toko Area 7"
                sub="Klik baris toko untuk membuka rincian lengkap toko · klik header kolom untuk mengurutkan"
              />
              <div className="mt-3">
                <SearchableTable
                  rows={periodStores}
                  searchable
                  searchPlaceholder="Cari kode atau nama toko..."
                  defaultSortKey="ach"
                  onRowClick={(s) => onSelectStore(s)}
                  columns={[
                    {
                      key: 'store',
                      header: 'Toko',
                      sortValue: (s) => s.name,
                      searchText: (s) => `${s.id} ${s.name} ${s.city}`,
                      render: (s) => (
                        <div>
                          <div className="a7-text-main font-semibold">{s.id} · {s.name}</div>
                          <div className="a7-text-mut text-[10.5px]">Tipe {s.type} · Size {s.size}</div>
                        </div>
                      ),
                    },
                    {
                      key: 'ach',
                      header: 'Pencapaian',
                      align: 'right',
                      sortValue: (s) => (s.targetMtd > 0 ? s.salesMtd / s.targetMtd : 0),
                      render: (s) => {
                        const a = s.targetMtd > 0 ? (s.salesMtd / s.targetMtd) * 100 : 0;
                        return (
                          <div className="flex min-w-[115px] items-center gap-2">
                            <div className="flex-1">
                              <ProgressBar pct={a} color={achColor(a)} height={6} />
                            </div>
                            <span className="font-bold" style={{color: achColor(a)}}>
                              {a.toFixed(1)}%
                            </span>
                          </div>
                        );
                      },
                    },
                    {
                      key: 'sales',
                      header: 'Sales',
                      align: 'right',
                      sortValue: (s) => s.salesMtd,
                      render: (s) => <span className="a7-text-main font-semibold">{formatRp(s.salesMtd, 1)}</span>,
                    },
                    {
                      key: 'gap',
                      header: 'Gap',
                      align: 'right',
                      sortValue: (s) => s.salesMtd - s.targetMtd,
                      render: (s) => {
                        const g = s.salesMtd - s.targetMtd;
                        return (
                          <span className={g >= 0 ? 'font-semibold text-emerald-500' : 'font-semibold text-rose-500'}>
                            {g >= 0 ? '+' : ''}
                            {formatRp(g, 1)}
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
                      key: 'tr',
                      header: 'Traffic',
                      align: 'right',
                      sortValue: (s) => s.traffic,
                      render: (s) => formatNumber(Math.round(s.traffic)),
                    },
                    {
                      key: 'cv',
                      header: 'Conv.',
                      align: 'right',
                      sortValue: (s) => (s.traffic > 0 ? s.trx / s.traffic : 0),
                      render: (s) => `${(s.traffic > 0 ? (s.trx / s.traffic) * 100 : 0).toFixed(1)}%`,
                    },
                    {
                      key: 'bk',
                      header: 'Basket',
                      align: 'right',
                      sortValue: (s) => (s.trx > 0 ? s.salesMtd / s.trx : 0),
                      render: (s) => `Rp ${formatNumber(Math.round(s.trx > 0 ? s.salesMtd / s.trx : 0))}`,
                    },
                  ]}
                />
              </div>
            </div>

            {/* Peta Pencapaian Toko Heatmap (Per bulan / Per hari) */}
            <div className="a7-card rounded-2xl border p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <SectionHeading
                  title="Peta Pencapaian Toko"
                  sub="Klik nama toko untuk profil toko · ketuk sel untuk rincian"
                />
                <div className="flex gap-1.5">
                  {(['M', 'D'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setSalesHeatMode(m)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        salesHeatMode === m ? 'a7-btn-primary' : 'a7-card-soft a7-text-mut border'
                      }`}
                    >
                      {m === 'M' ? 'Per bulan' : 'Per hari (Nov)'}
                    </button>
                  ))}
                </div>
              </div>
              <div className="mt-4">
                {salesHeatMode === 'M' ? (
                  <HeatmapTable
                    columns={[...MONTHS_ID]}
                    rows={agg.stores.map((s) => ({
                      id: s.id,
                      label: `${s.id} · ${s.name}`,
                      values: getStoreMonthlyAch(s),
                      onRowClick: () => onSelectStore(s),
                    }))}
                  />
                ) : (
                  <HeatmapTable
                    columns={salesDailySeries.slice(-14).map((d) => d.label.split(' ')[0])}
                    rows={agg.stores.map((s) => ({
                      id: s.id,
                      label: `${s.id} · ${s.name}`,
                      values: salesDailySeries.slice(-14).map((_, i) =>
                        Number(
                          Math.max(
                            72,
                            Math.min(125, (s.salesMtd / s.targetMtd) * 100 + ((i % 5) - 2) * 3.5),
                          ).toFixed(0),
                        ),
                      ),
                      onRowClick: () => onSelectStore(s),
                      onCellClick: (ci) => {
                        const d = salesDailySeries.slice(-14)[ci];
                        openDrill({type: 'day', dayIndex: ci, label: d.label});
                      },
                    }))}
                  />
                )}
              </div>
            </div>
          </>
        )}

        {/* =================================================================== */}
        {/* 3. SALES DEPARTEMEN 3 DUNIA                                         */}
        {/* =================================================================== */}
        {menu === 'dunia' && (() => {
          if (liveDunia) {
            const visibleZones = liveDunia.zones.filter(
              (z) => z.id !== 'OTH' || z.sales > 0 || z.target > 0,
            );
            const sortedDepts = [...liveDunia.depts].sort((a, b) => b.ach - a.ach);
            const maxAchBar = Math.max(120, ...sortedDepts.map((d) => d.ach));

            return (
              <>
                {liveDunia.clampedToLabel && (
                  <div className="a7-card-soft rounded-2xl border px-4 py-2.5 text-xs">
                    ℹ️ Data departemen tersedia hingga <b>{liveDunia.clampedToLabel}</b> (rentang ditampilkan: {liveDunia.rangeLabel}).
                  </div>
                )}

                <div className={`grid gap-4 ${visibleZones.length > 3 ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
                  {visibleZones.map((z, idx) => (
                    <button
                      key={z.id}
                      type="button"
                      onClick={() => openDrill({type: 'duniaZone', zone: z.id as 'HL' | 'HB' | 'HI'})}
                      className={`a7-icon-${idx % 3} cursor-pointer rounded-2xl p-5 text-left shadow-sm transition hover:brightness-105`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <div className="text-xs font-semibold opacity-90">
                            {z.icon} {z.name}
                          </div>
                          <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                            {formatRp(z.sales, 1)}
                          </div>
                        </div>
                        <RingProgress pct={z.ach} size={74} stroke={8} />
                      </div>
                      <div className="mt-2 space-y-0.5 text-xs opacity-90 tabular-nums">
                        <div className="flex justify-between">
                          <span>Target</span>
                          <b>{formatRp(z.target, 1)}</b>
                        </div>
                        <div className="flex justify-between">
                          <span>Gap to target</span>
                          <b>{z.gap >= 0 ? '+' : ''}{formatRp(z.gap, 1)}</b>
                        </div>
                        <div className="flex justify-between">
                          <span>Kontribusi area</span>
                          <b>{(liveDunia.totSales > 0 ? (z.sales / liveDunia.totSales) * 100 : 0).toFixed(1)}%</b>
                        </div>
                      </div>
                      <VsChips
                        lw={z.lw ?? undefined}
                        lm={z.lm ?? undefined}
                        ly={z.ly ?? undefined}
                        onCard
                      />
                    </button>
                  ))}
                </div>

                {/* Donut + Multi-Line Monthly Trend */}
                <div className="grid gap-4 lg:grid-cols-12">
                  <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                    <h2 className="a7-text-main mb-2 font-display text-base font-bold">
                      Komposisi 3 Dunia
                    </h2>
                    <DonutChart
                      slices={visibleZones.map((z) => ({
                        label: z.name,
                        value: z.sales,
                        color: z.color,
                        onClick: () => openDrill({type: 'duniaZone', zone: z.id as 'HL' | 'HB' | 'HI'}),
                      }))}
                      centerTitle="Total 3 Dunia"
                      centerValue={formatRp(liveDunia.totSales, 1)}
                    />
                  </div>
                  <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                    <h2 className="a7-text-main font-display text-base font-bold">
                      Tren Capaian Bulanan 3 Dunia
                    </h2>
                    <p className="a7-text-mut text-xs">
                      Persentase pencapaian bulanan aktual per dunia
                    </p>
                    <div className="mt-3">
                      <ComboChart
                        labels={liveDunia.monthlyTrend.labels}
                        lines={liveDunia.monthlyTrend.series
                          .filter((s) => s.id !== 'OTH')
                          .map((s) => ({
                            name: s.name,
                            data: s.data.map((v) => v ?? 0),
                            color: s.color,
                            dots: true,
                          }))}
                        formatValue={(v) => `${v.toFixed(0)}%`}
                        height={220}
                      />
                    </div>
                  </div>
                </div>

                {/* Top & Bottom Departemen */}
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="a7-card rounded-2xl border p-5">
                    <h3 className="a7-text-main mb-3 text-sm font-bold">🏆 Departemen Terbaik</h3>
                    <HorizontalBarList
                      rows={sortedDepts.slice(0, 5).map((d) => ({
                        label: d.name,
                        value: (d.ach / maxAchBar) * 100,
                        valueText: `${d.ach.toFixed(1)}% · ${formatRp(d.sales, 1)}`,
                        color: '#10b981',
                        onClick: () => openDrill({type: 'duniaDept', deptName: d.name}),
                      }))}
                    />
                  </div>
                  <div className="a7-card rounded-2xl border p-5">
                    <h3 className="a7-text-main mb-3 text-sm font-bold">⚠️ Departemen Perlu Perhatian</h3>
                    <HorizontalBarList
                      rows={[...sortedDepts]
                        .reverse()
                        .slice(0, 5)
                        .map((d) => ({
                          label: d.name,
                          value: (d.ach / maxAchBar) * 100,
                          valueText: `${d.ach.toFixed(1)}% · ${formatRp(d.sales, 1)}`,
                          color: achColor(d.ach),
                          onClick: () => openDrill({type: 'duniaDept', deptName: d.name}),
                        }))}
                    />
                  </div>
                </div>

                {/* Tabel Per Toko 3 Dunia */}
                <div className="a7-card rounded-2xl border p-5">
                  <SectionHeading
                    title="Pencapaian 3 Dunia per Toko"
                    sub={`Klik baris toko untuk melihat seluruh ${liveDunia.depts.length} departemen di toko tersebut`}
                  />
                  <div className="mt-3">
                    <SearchableTable
                      rows={liveDunia.storeZoneRows}
                      defaultSortKey="hl"
                      onRowClick={(r) => openDrill({type: 'duniaStore', storeId: r.id})}
                      columns={[
                        {
                          key: 'store',
                          header: 'Toko',
                          sortValue: (r) => r.name,
                          render: (r) => <span className="a7-text-main font-semibold">{r.id} · {r.name}</span>,
                        },
                        ...visibleZones.map((z): TableColumn<(typeof liveDunia.storeZoneRows)[0]> => ({
                          key: z.id.toLowerCase(),
                          header: z.name,
                          align: 'center',
                          sortValue: (r) => r.perZone[z.rawZone]?.ach ?? 0,
                          render: (r) => {
                            const ach = r.perZone[z.rawZone]?.ach ?? 0;
                            return (
                              <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(ach)}`}>
                                {ach.toFixed(1)}%
                              </span>
                            );
                          },
                        })),
                      ]}
                    />
                  </div>
                </div>

                {/* Heatmap Departemen × Toko */}
                <div className="a7-card rounded-2xl border p-5">
                  <SectionHeading
                    title="Heatmap Capaian Departemen × Toko"
                    sub="Klik nama departemen untuk rincian lengkap · klik sel untuk toko"
                  />
                  <div className="mt-3">
                    <HeatmapTable
                      columns={liveDunia.storeZoneRows.map((s) => s.id)}
                      rows={[...liveDunia.depts]
                        .sort((a, b) => b.sales - a.sales)
                        .map((d) => {
                          const bdMap = new Map(
                            liveDunia.getDeptStoreBreakdown(d.name).map((x) => [x.id, x.ach]),
                          );
                          return {
                            id: d.name,
                            label: d.name,
                            values: liveDunia.storeZoneRows.map((s) => {
                              const v = bdMap.get(s.id);
                              return v != null ? Number(v.toFixed(0)) : null;
                            }),
                            onRowClick: () => openDrill({type: 'duniaDept', deptName: d.name}),
                            onCellClick: (ci) =>
                              openDrill({type: 'duniaStore', storeId: liveDunia.storeZoneRows[ci].id}),
                          };
                        })}
                    />
                  </div>
                </div>

                {/* Semua Departemen Searchable Table (NO truncation) */}
                <div className="a7-card rounded-2xl border p-5">
                  <SectionHeading
                    title={`Semua ${liveDunia.depts.length} Departemen AZKO`}
                    sub="Klik baris untuk rincian per toko"
                  />
                  <div className="mt-3">
                    <SearchableTable
                      rows={liveDunia.depts}
                      searchable
                      searchPlaceholder="Cari departemen atau dunia..."
                      maxHeightClass="max-h-[520px] overflow-y-auto"
                      defaultSortKey="sales"
                      onRowClick={(d) => openDrill({type: 'duniaDept', deptName: d.name})}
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
                          render: (r) => <span className="font-bold">{formatRp(r.sales, 1)}</span>,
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
                    />
                  </div>
                </div>
              </>
            );
          }

          const zoneStats = DUNIA_ZONES.map((z) => {
            const ach = agg.stores.reduce((a, s) => a + getStoreZoneAch(s, z.id), 0) / Math.max(1, agg.stores.length);
            const sales = agg.sales * (z.share / 100);
            const tgt = sales / Math.max(0.4, ach / 100);
            return {...z, ach, sales, target: tgt, gap: sales - tgt};
          });
          const trend = getZoneMonthlyTrend(agg.stores);
          const deptSummary = DUNIA_DEPTS.map((d) => {
            let sales = 0;
            let target = 0;
            let lm = 0;
            let ly = 0;
            agg.stores.forEach((s) => {
              const st = getDeptStoreStats(s, d, period);
              sales += st.sales;
              target += st.target;
              lm += st.lm;
              ly += st.ly;
            });
            return {
              dept: d,
              sales,
              target,
              ach: target > 0 ? (sales / target) * 100 : 0,
              gap: sales - target,
              lm: lm / Math.max(1, agg.stores.length),
              ly: ly / Math.max(1, agg.stores.length),
            };
          });
          const sortedDepts = [...deptSummary].sort((a, b) => b.ach - a.ach);

          return (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                {zoneStats.map((z, idx) => (
                  <button
                    key={z.id}
                    type="button"
                    onClick={() => openDrill({type: 'duniaZone', zone: z.id})}
                    className={`a7-icon-${idx} cursor-pointer rounded-2xl p-5 text-left shadow-sm transition hover:brightness-105`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-xs font-semibold opacity-90">
                          {z.icon} {z.name}
                        </div>
                        <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                          {formatRp(z.sales, 1)}
                        </div>
                      </div>
                      <RingProgress pct={z.ach} size={74} stroke={8} />
                    </div>
                    <div className="mt-2 space-y-0.5 text-xs opacity-90 tabular-nums">
                      <div className="flex justify-between">
                        <span>Target</span>
                        <b>{formatRp(z.target, 1)}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Gap to target</span>
                        <b>{z.gap >= 0 ? '+' : ''}{formatRp(z.gap, 1)}</b>
                      </div>
                      <div className="flex justify-between">
                        <span>Kontribusi area</span>
                        <b>{z.share.toFixed(1)}%</b>
                      </div>
                    </div>
                    <VsChips lm={agg.lmWeighted} ly={agg.lyWeighted} onCard />
                  </button>
                ))}
              </div>

              {/* Donut + Multi-Line Monthly Trend */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                  <h2 className="a7-text-main mb-2 font-display text-base font-bold">
                    Komposisi 3 Dunia
                  </h2>
                  <DonutChart
                    slices={zoneStats.map((z) => ({
                      label: z.name,
                      value: z.sales,
                      color: z.color,
                      onClick: () => openDrill({type: 'duniaZone', zone: z.id}),
                    }))}
                    centerTitle="Total 3 Dunia"
                    centerValue={formatRp(agg.sales, 1)}
                  />
                </div>
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                  <h2 className="a7-text-main font-display text-base font-bold">
                    Tren Capaian Bulanan 3 Dunia
                  </h2>
                  <p className="a7-text-mut text-xs">
                    Persentase pencapaian bulanan Jan–Nov per dunia
                  </p>
                  <div className="mt-3">
                    <ComboChart
                      labels={[...trend.labels]}
                      lines={[
                        {name: 'Home Living', data: trend.HL, color: '#14b8a6', dots: true},
                        {name: 'Hobbies', data: trend.HB, color: '#3b82f6', dots: true},
                        {name: 'Improvement', data: trend.HI, color: '#f59e0b', dots: true},
                      ]}
                      formatValue={(v) => `${v.toFixed(0)}%`}
                      height={220}
                    />
                  </div>
                </div>
              </div>

              {/* Top & Bottom Departemen */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="a7-card rounded-2xl border p-5">
                  <h3 className="a7-text-main mb-3 text-sm font-bold">🏆 Departemen Terbaik</h3>
                  <HorizontalBarList
                    rows={sortedDepts.slice(0, 5).map((d) => ({
                      label: d.dept.name,
                      value: (d.ach / 120) * 100,
                      valueText: `${d.ach.toFixed(1)}% · ${formatRp(d.sales, 1)}`,
                      color: '#10b981',
                      onClick: () => openDrill({type: 'duniaDept', deptName: d.dept.name}),
                    }))}
                  />
                </div>
                <div className="a7-card rounded-2xl border p-5">
                  <h3 className="a7-text-main mb-3 text-sm font-bold">⚠️ Departemen Perlu Perhatian</h3>
                  <HorizontalBarList
                    rows={[...sortedDepts]
                      .reverse()
                      .slice(0, 5)
                      .map((d) => ({
                        label: d.dept.name,
                        value: (d.ach / 120) * 100,
                        valueText: `${d.ach.toFixed(1)}% · ${formatRp(d.sales, 1)}`,
                        color: achColor(d.ach),
                        onClick: () => openDrill({type: 'duniaDept', deptName: d.dept.name}),
                      }))}
                  />
                </div>
              </div>

              {/* Tabel Per Toko 3 Dunia */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title="Pencapaian 3 Dunia per Toko"
                  sub={`Klik baris toko untuk melihat ${DUNIA_DEPTS.length} departemen di toko tersebut`}
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={agg.stores}
                    defaultSortKey="hl"
                    onRowClick={(s) => openDrill({type: 'duniaStore', storeId: s.id})}
                    columns={[
                      {
                        key: 'store',
                        header: 'Toko',
                        sortValue: (s) => s.name,
                        render: (s) => <span className="a7-text-main font-semibold">{s.id} · {s.name}</span>,
                      },
                      {
                        key: 'hl',
                        header: 'Home Living',
                        align: 'center',
                        sortValue: (s) => s.duniaHomeLivingAch,
                        render: (s) => (
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(s.duniaHomeLivingAch)}`}>
                            {s.duniaHomeLivingAch.toFixed(1)}%
                          </span>
                        ),
                      },
                      {
                        key: 'hb',
                        header: 'Hobbies & Lifestyle',
                        align: 'center',
                        sortValue: (s) => s.duniaHobbiesAch,
                        render: (s) => (
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(s.duniaHobbiesAch)}`}>
                            {s.duniaHobbiesAch.toFixed(1)}%
                          </span>
                        ),
                      },
                      {
                        key: 'hi',
                        header: 'Home Improvement',
                        align: 'center',
                        sortValue: (s) => s.duniaImprovementAch,
                        render: (s) => (
                          <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(s.duniaImprovementAch)}`}>
                            {s.duniaImprovementAch.toFixed(1)}%
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              {/* Heatmap Departemen × Toko */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title="Heatmap Capaian Departemen × Toko"
                  sub="Klik nama departemen untuk rincian lengkap · klik sel untuk toko"
                />
                <div className="mt-3">
                  <HeatmapTable
                    columns={agg.stores.map((s) => s.id)}
                    rows={DUNIA_DEPTS.map((d) => ({
                      id: d.name,
                      label: d.name,
                      values: agg.stores.map((s) => Number(getDeptStoreStats(s, d, period).ach.toFixed(0))),
                      onRowClick: () => openDrill({type: 'duniaDept', deptName: d.name}),
                      onCellClick: (ci) => openDrill({type: 'duniaStore', storeId: agg.stores[ci].id}),
                    }))}
                  />
                </div>
              </div>

              {/* Semua Departemen Searchable Table */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading title={`Semua ${DUNIA_DEPTS.length} Departemen AZKO`} sub="Klik baris untuk rincian per toko" />
                <div className="mt-3">
                  <SearchableTable
                    rows={deptSummary}
                    searchable
                    searchPlaceholder="Cari departemen..."
                    maxHeightClass="max-h-[520px] overflow-y-auto"
                    defaultSortKey="sales"
                    onRowClick={(d) => openDrill({type: 'duniaDept', deptName: d.dept.name})}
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
                        render: (r) => <span className="font-bold">{formatRp(r.sales, 1)}</span>,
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
                  />
                </div>
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 4. SALES SEGMENTASI                                                 */}
        {/* =================================================================== */}
        {menu === 'seg' && (() => {
          const totSales = liveSeg
            ? liveSeg.totals.sales
            : segBrackets.reduce((a, b) => a + b.sales, 0);
          const totTrx = liveSeg
            ? liveSeg.totals.trx
            : segBrackets.reduce((a, b) => a + b.trx, 0);
          const avgBasket = liveSeg
            ? liveSeg.totals.basket
            : totSales / Math.max(1, totTrx);
          const avgUptSeg = liveSeg ? liveSeg.totals.upt : agg.upt;
          const singlePctTotal = liveSeg
            ? liveSeg.totals.singlePct
            : segBrackets.reduce((a, b) => a + b.singlePct * (b.trxShare / 100), 0);
          const bigPct = liveSeg
            ? liveSeg.totals.bigTicketPct
            : segBrackets.filter((b) => b.lo >= 1000000).reduce((a, b) => a + b.salesShare, 0);

          const storeMap = new Map(periodStores.map((s) => [s.id, s]));
          const storeRank = liveSeg
            ? liveSeg.storeRankings.map((r) => ({
                store:
                  storeMap.get(r.id) ||
                  AREA7_STORES.find((s) => s.id === r.id) ||
                  ({...AREA7_STORES[0], id: r.id, name: r.name} as StoreRecord),
                bigPct: r.bigPct,
                singlePct: r.singlePct,
                basket: r.basket,
              }))
            : periodStores.map((s) => {
                const sb = getSegBrackets([s], period, appSettings.seg, segChannel, customRange);
                const big = sb.filter((x) => x.lo >= 1000000).reduce((a, x) => a + x.salesShare, 0);
                const single = sb.reduce((a, x) => a + x.singlePct * (x.trxShare / 100), 0);
                return {store: s, bigPct: big, singlePct: single, basket: s.trx > 0 ? s.salesMtd / s.trx : 0};
              });

          return (
            <>
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    {id: 'ALL', label: 'Semua kanal'},
                    {id: 'OFFLINE', label: 'Offline'},
                    {id: 'ONLINE', label: 'Online'},
                    {id: 'PROJECT', label: 'Project'},
                  ] as const
                ).map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => setSegChannel(ch.id)}
                    className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                      segChannel === ch.id ? 'a7-btn-primary' : 'a7-card a7-text-mut border'
                    }`}
                  >
                    {ch.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <div className="a7-tile-0 rounded-2xl border p-4">
                  <div className="a7-text-mut text-xs">Total Sales Struk</div>
                  <div className="a7-text-main mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {formatRp(totSales, 1)}
                  </div>
                  <div className="a7-text-mut mt-1 text-xs">{formatNumber(totTrx)} struk</div>
                </div>
                <div className="a7-tile-1 rounded-2xl border p-4">
                  <div className="a7-text-mut text-xs">Basket Rata-rata</div>
                  <div className="a7-text-main mt-1 font-display text-2xl font-extrabold tabular-nums">
                    Rp {formatNumber(Math.round(avgBasket))}
                  </div>
                  <div className="a7-text-mut mt-1 text-xs">UPT rata-rata {avgUptSeg.toFixed(2)}</div>
                </div>
                <div className="a7-tile-2 rounded-2xl border p-4">
                  <div className="a7-text-mut text-xs">Struk Single-Item (1 Item)</div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-amber-500 tabular-nums">
                    {singlePctTotal.toFixed(1)}%
                  </div>
                  <div className="a7-text-mut mt-1 text-xs">Target area di bawah 32,0%</div>
                </div>
                <div className="a7-card rounded-2xl border p-4">
                  <div className="a7-text-mut text-xs">Big Ticket (≥ Rp 1 Jt)</div>
                  <div className="a7-accent mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {bigPct.toFixed(1)}%
                  </div>
                  <div className="a7-text-mut mt-1 text-xs">Dari total sales segmen</div>
                </div>
              </div>

              {/* Clickable Segment Bracket Cards */}
              <SectionHeading
                title="Kartu Segmen Nilai Struk"
                sub="Klik kartu segmen untuk melihat rincian per toko"
              />
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {segBrackets.map((b, i) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => openDrill({type: 'segBracket', idx: b.idx, channel: segChannel})}
                    className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:brightness-[0.98]"
                    style={{borderTopColor: SEG_COLORS[i % SEG_COLORS.length]}}
                  >
                    <div className="a7-text-main text-xs font-bold">{b.label}</div>
                    <div className="a7-text-main mt-1 font-display text-lg font-extrabold tabular-nums">
                      {formatRp(b.sales, 1)}
                    </div>
                    <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
                      {formatNumber(b.trx)} struk ({b.trxShare.toFixed(1)}%) · {b.salesShare.toFixed(1)}% sales
                    </div>
                    <VsChips lw={b.lw} lm={b.lm} ly={b.ly} />
                  </button>
                ))}
              </div>

              {/* Charts: Porsi Struk & Sales + Donut */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-7">
                  <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                    Porsi Struk vs Porsi Sales per Segmen
                  </h3>
                  <ComboChart
                    labels={segBrackets.map((b) => b.label.replace('Rp ', ''))}
                    bars={[
                      {name: '% Struk', data: segBrackets.map((b) => b.trxShare), color: '#3b82f6'},
                      {name: '% Sales', data: segBrackets.map((b) => b.salesShare), color: '#6a4cff'},
                    ]}
                    formatValue={(v) => `${v.toFixed(0)}%`}
                    onBarClick={(i) => openDrill({type: 'segBracket', idx: i, channel: segChannel})}
                    height={220}
                  />
                </div>
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-5">
                  <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                    Komposisi Sales per Segmen
                  </h3>
                  <DonutChart
                    slices={segBrackets.map((b, i) => ({
                      label: b.label,
                      value: b.sales,
                      color: SEG_COLORS[i % SEG_COLORS.length],
                      onClick: () => openDrill({type: 'segBracket', idx: b.idx, channel: segChannel}),
                    }))}
                    centerTitle="Total"
                    centerValue={formatRp(totSales, 1)}
                  />
                </div>
              </div>

              {/* Stacked Channel per Segment */}
              <div className="a7-card rounded-2xl border p-5">
                <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                  Kanal per Segmen (Offline · Online · Project)
                </h3>
                <ComboChart
                  stacked
                  labels={segBrackets.map((b) => b.label.replace('Rp ', ''))}
                  bars={[
                    {name: 'Offline', data: segBrackets.map((b) => b.offline), color: '#14b8a6'},
                    {name: 'Online', data: segBrackets.map((b) => b.online), color: '#ef4444'},
                    {name: 'Project', data: segBrackets.map((b) => b.project), color: '#f59e0b'},
                  ]}
                  formatValue={(v) => formatRp(v, 0)}
                  onBarClick={(i) => openDrill({type: 'segBracket', idx: i, channel: segChannel})}
                  height={210}
                />
              </div>

              {/* Toko Tertinggi & Terendah (Big ticket, Single-item, Basket) */}
              {(() => {
                const maxBig = Math.max(1, ...storeRank.map((r) => r.bigPct));
                const maxSingle = Math.max(1, ...storeRank.map((r) => r.singlePct));
                const maxBasket = Math.max(1, ...storeRank.map((r) => r.basket));
                return (
              <div className="grid gap-4 lg:grid-cols-3">
                <div className="a7-card rounded-2xl border p-4">
                  <h3 className="a7-text-main mb-2.5 text-xs font-bold">💎 Big Ticket Tertinggi (≥ Rp 1 Jt)</h3>
                  <HorizontalBarList
                    rows={[...storeRank]
                      .sort((a, b) => b.bigPct - a.bigPct)
                      .slice(0, 5)
                      .map((r) => ({
                        label: `${r.store.id} ${r.store.name}`,
                        value: (r.bigPct / maxBig) * 100,
                        valueText: `${r.bigPct.toFixed(1)}%`,
                        color: '#6a4cff',
                        onClick: () => openDrill({type: 'segStore', storeId: r.store.id, channel: segChannel}),
                      }))}
                  />
                </div>
                <div className="a7-card rounded-2xl border p-4">
                  <h3 className="a7-text-main mb-2.5 text-xs font-bold">⚠️ Single-Item Tertinggi</h3>
                  <HorizontalBarList
                    rows={[...storeRank]
                      .sort((a, b) => b.singlePct - a.singlePct)
                      .slice(0, 5)
                      .map((r) => ({
                        label: `${r.store.id} ${r.store.name}`,
                        value: (r.singlePct / maxSingle) * 100,
                        valueText: `${r.singlePct.toFixed(1)}%`,
                        color: '#f59e0b',
                        onClick: () => openDrill({type: 'segStore', storeId: r.store.id, channel: segChannel}),
                      }))}
                  />
                </div>
                <div className="a7-card rounded-2xl border p-4">
                  <h3 className="a7-text-main mb-2.5 text-xs font-bold">🛒 Basket Size Tertinggi</h3>
                  <HorizontalBarList
                    rows={[...storeRank]
                      .sort((a, b) => b.basket - a.basket)
                      .slice(0, 5)
                      .map((r) => ({
                        label: `${r.store.id} ${r.store.name}`,
                        value: (r.basket / maxBasket) * 100,
                        valueText: `Rp ${formatNumber(Math.round(r.basket))}`,
                        color: '#10b981',
                        onClick: () => openDrill({type: 'segStore', storeId: r.store.id, channel: segChannel}),
                      }))}
                  />
                </div>
              </div>
                );
              })()}

              {/* Tabel Segmentasi & Peta Toko × Segmen */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading title="Tabel Segmentasi" sub="Klik baris untuk rincian per toko" />
                <div className="mt-3">
                  <SearchableTable
                    rows={segBrackets}
                    onRowClick={(b) => openDrill({type: 'segBracket', idx: b.idx, channel: segChannel})}
                    columns={[
                      {key: 'lbl', header: 'Segmen', render: (b) => <span className="font-bold">{b.label}</span>},
                      {key: 'trx', header: 'Struk', align: 'right', render: (b) => formatNumber(b.trx)},
                      {key: 'sales', header: 'Sales', align: 'right', render: (b) => <span className="font-bold">{formatRp(b.sales, 1)}</span>},
                      {key: 'sh', header: '% Sales', align: 'right', render: (b) => `${b.salesShare.toFixed(1)}%`},
                      {key: 'bk', header: 'Basket', align: 'right', render: (b) => `Rp ${formatNumber(Math.round(b.basket))}`},
                      {key: 'upt', header: 'UPT', align: 'right', render: (b) => b.upt.toFixed(2)},
                      {key: 'sg', header: 'Single-Item', align: 'right', render: (b) => `${b.singlePct.toFixed(1)}%`},
                    ]}
                  />
                </div>
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 5. SALES 5 STRATEGI                                                 */}
        {/* =================================================================== */}
        {menu === 'strat' && (() => {
          const targets = appSettings.stratTarget;
          const totTargetPct = targets.reduce((a, b) => a + b, 0);
          const pillarStats = STRATEGY_NAMES.map((name, idx) => {
            if (liveStrat) {
              const kv = liveStrat.kpiVals[idx];
              return {
                idx,
                name,
                val: kv?.val ?? 0,
                pct: kv?.pct ?? 0,
                lw: kv?.lw ?? undefined,
                lm: kv?.lm ?? undefined,
                ly: kv?.ly ?? undefined,
                targetPct: targets[idx] || 1,
                color: STRATEGY_COLORS[idx],
              };
            }
            const val = periodStores.reduce((a, s) => a + s.salesMtd * (s.stratPct[idx] / 100), 0);
            const pct = (val / Math.max(1, agg.sales)) * 100;
            return {
              idx,
              name,
              val,
              pct,
              lw: agg.lwWeighted,
              lm: agg.lmWeighted,
              ly: agg.lyWeighted,
              targetPct: targets[idx] || 1,
              color: STRATEGY_COLORS[idx],
            };
          });
          const totStratPct = liveStrat ? liveStrat.p5 : pillarStats.reduce((a, p) => a + p.pct, 0);
          const totStratVal = liveStrat ? liveStrat.sum5 : pillarStats.reduce((a, p) => a + p.val, 0);

          const liveRowMap = new Map((liveStrat?.storeRows ?? []).map((r) => [r.id, r]));
          const stratStores = periodStores.map((s) => {
            const lr = liveRowMap.get(s.id);
            return {
              ...s,
              stratPct: lr ? lr.pcts : s.stratPct,
              incentiveEst: lr ? lr.inc : s.incentiveEst,
            };
          });
          const storeRanked = [...stratStores].sort(
            (a, b) => b.stratPct.reduce((x, y) => x + y, 0) - a.stratPct.reduce((x, y) => x + y, 0),
          );

          return (
            <>
              {/* Total 5 Strategi Summary Card */}
              <div className="a7-card rounded-2xl border p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="a7-text-main font-display text-base font-bold">
                      Total 5 Strategi Area 7
                    </h2>
                    <p className="a7-text-mut text-xs">
                      Kontribusi total {totStratPct.toFixed(1)}% ({formatRp(totStratVal, 1)}) · target {totTargetPct}%
                    </p>
                  </div>
                  <span className={`rounded-lg px-2.5 py-1 text-xs font-bold ${achBadgeClass((totStratPct / Math.max(1, totTargetPct)) * 100)}`}>
                    Capaian {((totStratPct / Math.max(1, totTargetPct)) * 100).toFixed(0)}%
                  </span>
                </div>
                <div className="mt-4">
                  <SegmentedBar
                    markPct={Math.min(95, (totTargetPct / Math.max(totTargetPct * 1.15, totStratPct)) * 100)}
                    items={pillarStats.map((p) => ({
                      label: p.name,
                      value: p.pct,
                      color: p.color,
                      tip: `${p.name}: ${p.pct.toFixed(1)}% (Target ${p.targetPct}%)`,
                      onClick: () => openDrill({type: 'stratPillar', idx: p.idx}),
                    }))}
                  />
                  <div className="mt-2.5 flex flex-wrap gap-3 text-[11px]">
                    {pillarStats.map((p) => (
                      <button
                        key={p.name}
                        type="button"
                        onClick={() => openDrill({type: 'stratPillar', idx: p.idx})}
                        className="inline-flex cursor-pointer items-center gap-1.5 font-semibold hover:underline"
                      >
                        <span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor: p.color}} />
                        <span className="a7-text-main">{p.name}</span>
                        <span className="a7-text-mut">{p.pct.toFixed(1)}%</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* 5 Strategy Pillar Cards */}
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-5">
                {pillarStats.map((p) => {
                  const ach = (p.pct / p.targetPct) * 100;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => openDrill({type: 'stratPillar', idx: p.idx})}
                      className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:brightness-[0.98]"
                      style={{borderTopColor: p.color}}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="a7-text-main text-xs font-bold">{p.name}</span>
                        <span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor: p.color}} />
                      </div>
                      <div className="a7-text-main mt-2 font-display text-2xl font-extrabold tabular-nums">
                        {p.pct.toFixed(1)}%
                      </div>
                      <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
                        {formatRp(p.val, 1)} · Target {p.targetPct}% ({ach.toFixed(0)}%)
                      </div>
                      <div className="mt-2.5">
                        <ProgressBar pct={ach} color={p.color} height={6} />
                      </div>
                      <VsChips lw={p.lw} lm={p.lm} ly={p.ly} />
                    </button>
                  );
                })}
              </div>

              {/* 3 Terbaik & 3 Perlu Perhatian */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="a7-card rounded-2xl border p-4">
                  <h3 className="a7-text-main mb-2.5 text-xs font-bold">🏆 3 Toko Terbaik (Total 5 Strategi)</h3>
                  <HorizontalBarList
                    rows={storeRanked.slice(0, 3).map((s) => {
                      const t = s.stratPct.reduce((a, b) => a + b, 0);
                      return {
                        label: `${s.id} ${s.name}`,
                        value: (t / Math.max(30, ...storeRanked.map((x) => x.stratPct.reduce((a, b) => a + b, 0)))) * 100,
                        valueText: `${t.toFixed(1)}%`,
                        color: '#10b981',
                        onClick: () => openDrill({type: 'stratStore', storeId: s.id}),
                      };
                    })}
                  />
                </div>
                <div className="a7-card rounded-2xl border p-4">
                  <h3 className="a7-text-main mb-2.5 text-xs font-bold">⚠️ 3 Toko Perlu Perhatian</h3>
                  <HorizontalBarList
                    rows={[...storeRanked]
                      .reverse()
                      .slice(0, 3)
                      .map((s) => {
                        const t = s.stratPct.reduce((a, b) => a + b, 0);
                        return {
                          label: `${s.id} ${s.name}`,
                          value: (t / Math.max(30, ...storeRanked.map((x) => x.stratPct.reduce((a, b) => a + b, 0)))) * 100,
                          valueText: `${t.toFixed(1)}%`,
                          color: '#f59e0b',
                          onClick: () => openDrill({type: 'stratStore', storeId: s.id}),
                        };
                      })}
                  />
                </div>
              </div>

              {/* Tabel Peta Pencapaian 5 Strategi */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title="Peta Pencapaian per Toko"
                  sub="Klik baris toko untuk melihat perbandingan ke-5 strategi toko tersebut"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={storeRanked}
                    defaultSortKey="tot"
                    onRowClick={(s) => openDrill({type: 'stratStore', storeId: s.id})}
                    columns={[
                      {
                        key: 'store',
                        header: 'Toko',
                        sortValue: (s) => s.name,
                        render: (s) => <span className="font-semibold">{s.id} · {s.name}</span>,
                      },
                      ...STRATEGY_NAMES.map((n, i): TableColumn<StoreRecord> => ({
                        key: `s${i}`,
                        header: n.split(' ')[0],
                        align: 'right',
                        sortValue: (s) => s.stratPct[i],
                        render: (s) => `${s.stratPct[i].toFixed(1)}%`,
                      })),
                      {
                        key: 'tot',
                        header: 'Total 5S',
                        align: 'right',
                        sortValue: (s) => s.stratPct.reduce((a, b) => a + b, 0),
                        render: (s) => (
                          <span className="a7-accent font-bold">
                            {s.stratPct.reduce((a, b) => a + b, 0).toFixed(1)}%
                          </span>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              {/* Kartu Toko Visual Grid */}
              <SectionHeading
                title={`Kartu Toko Area 7 (${stratStores.length} Toko)`}
                sub="Urut perkiraan insentif · garis vertikal = ritme target harian bulan ini"
              />
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {[...stratStores]
                  .sort((a, b) => b.incentiveEst - a.incentiveEst)
                  .map((s) => {
                    const ach = s.targetMtd > 0 ? (s.salesMtd / s.targetMtd) * 100 : 0;
                    const ph = appSettings.photos[`S:${s.id}`];
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => openDrill({type: 'stratStore', storeId: s.id})}
                        className="a7-card flex cursor-pointer flex-col overflow-hidden rounded-2xl border text-left transition hover:-translate-y-0.5"
                      >
                        <div
                          className="relative h-24 w-full bg-cover bg-center"
                          style={{
                            backgroundImage: ph
                              ? `url(${ph})`
                              : 'linear-gradient(135deg, var(--a7-p1), var(--a7-p2))',
                          }}
                        >
                          <span className="absolute right-2.5 top-2.5 rounded-lg bg-black/55 px-2 py-0.5 text-[10px] font-bold text-white backdrop-blur-xs">
                            Size {s.size} · {s.type}
                          </span>
                        </div>
                        <div className="space-y-2.5 p-3.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="a7-text-main truncate text-xs font-bold">
                              AZKO {s.name}
                            </span>
                            <span className="a7-text-mut text-[11px]">{s.id}</span>
                          </div>
                          <div className="a7-tile-2 flex items-center justify-between rounded-xl border px-2.5 py-1.5 text-xs">
                            <span className="a7-text-mut font-semibold">Perkiraan Insentif</span>
                            <span className="a7-text-main font-bold tabular-nums">
                              {formatRp(s.incentiveEst, 1)}
                            </span>
                          </div>
                          <div>
                            <div className="a7-text-mut mb-1 flex justify-between text-[11px] tabular-nums">
                              <span>{formatRp(s.salesMtd, 1)}</span>
                              <span className="font-bold" style={{color: achColor(ach)}}>
                                {ach.toFixed(1)}%
                              </span>
                            </div>
                            <ProgressBar pct={ach} markPct={93} color={achColor(ach)} height={6} />
                          </div>
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {[3, 2, 1, 0, 4].map((k) => {
                              const ok = s.stratPct[k] >= (targets[k] || 1);
                              return (
                                <span
                                  key={k}
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                                    ok ? 'bg-emerald-500/15 text-emerald-500' : 'a7-card-soft a7-text-mut'
                                  }`}
                                >
                                  {STRATEGY_NAMES[k].split(' ')[0]} {s.stratPct[k].toFixed(1)}%
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </button>
                    );
                  })}
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 6. PERKIRAAN INSENTIF                                               */}
        {/* =================================================================== */}
        {menu === 'inc' && (() => {
          const adhocMeta = getAdhocMeta(agg.stores, period, customRange);
          const adhocRows = adhocMeta.rows;

          const incAreaEst = liveInc ? liveInc.inc : agg.incentiveEst;
          const incAreaPot = liveInc ? liveInc.pot : agg.incentivePotential;
          const incOkCount = liveInc ? liveInc.nOk : agg.articlesOk;
          const incNoCount = liveInc ? liveInc.nNo : agg.articlesNo;
          const incSalesBase = liveInc ? liveInc.salesTot : agg.sales;

          const incStoresData = liveInc
            ? liveInc.storeRows
            : agg.stores.map((s) => ({
                id: s.id,
                name: s.name,
                size: s.size,
                inc: s.incentiveEst,
                pot: s.incentivePotential,
                sales: s.salesMtd,
                totSales: s.salesMtd * mult,
                qOk: 0,
                nOk: s.articlesOk,
                nAll: s.articlesOk + s.articlesNo,
                ratio: s.salesMtd * mult > 0 ? (s.incentiveEst / (s.salesMtd * mult)) * 100 : 0,
              }));
          const sortedIncStores = [...incStoresData].sort((a, b) => b.inc - a.inc);

          const nearItems = incentiveItems
            .filter((x) => !x.ok)
            .sort((a, b) => a.shortQty - b.shortQty || b.potentialRp - a.potentialRp)
            .slice(0, 12);

          const dotTotals = (['HIJAU', 'BIRU', 'MERAH'] as DotType[]).map((dot) => {
            if (liveInc) {
              const d = liveInc.dot[dot] ?? {inc: 0, pot: 0, nOk: 0, nNo: 0};
              return {dot, inc: d.inc, pot: d.pot, nOk: d.nOk, nAll: d.nOk + d.nNo, color: DOT_COLORS[dot]};
            }
            const matching = incentiveItems.filter((it) => it.dot === dot);
            const est = matching.reduce((a, b) => a + b.incentiveRp, 0);
            const pot = matching.reduce((a, b) => a + b.potentialRp, 0);
            return {
              dot,
              inc: est,
              pot,
              nOk: matching.filter((m) => m.ok).length,
              nAll: matching.length,
              color: DOT_COLORS[dot],
            };
          });

          const podiumSource = liveInc
            ? liveInc.empRows.map((e) => ({
                empId: e.empId,
                name: e.name,
                storeId: e.stores[0] || '-',
                roleLabel: e.roleLabel,
                incentiveEst: e.inc,
              }))
            : [...SALES_ID_TEAM]
                .sort((a, b) => b.incentiveEst - a.incentiveEst)
                .map((e) => ({
                  empId: e.empId,
                  name: e.name,
                  storeId: e.storeId,
                  roleLabel: e.roleLabel,
                  incentiveEst: e.incentiveEst,
                }));

          const podiumCards = [
            {emp: podiumSource[1], rank: 2, medal: '🥈'},
            {emp: podiumSource[0], rank: 1, medal: '🥇'},
            {emp: podiumSource[2], rank: 3, medal: '🥉'},
          ].filter((p): p is {emp: NonNullable<typeof p.emp>; rank: number; medal: string} => Boolean(p.emp));

          return (
            <>
              {/* 4 Clickable Summary Cards */}
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={() => openDrill({type: 'incBig', kind: 0})}
                  className="a7-icon-0 cursor-pointer rounded-2xl p-5 text-left transition hover:brightness-105"
                >
                  <div className="text-xs opacity-90">Perkiraan Insentif Area</div>
                  <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {formatRp(incAreaEst, 1)}
                  </div>
                  <div className="mt-1.5 text-xs opacity-85">
                    {liveInc?.vsLmPct != null
                      ? `vs LM ${liveInc.vsLmPct >= 0 ? '+' : ''}${liveInc.vsLmPct.toFixed(1)}% · `
                      : ''}
                    Klik untuk semua artikel →
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => openDrill({type: 'incBig', kind: 1})}
                  className="a7-card cursor-pointer rounded-2xl border p-5 text-left transition hover:brightness-95"
                >
                  <div className="a7-text-mut text-xs">Artikel Memenuhi Syarat</div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-emerald-500 tabular-nums">
                    {incOkCount} artikel
                  </div>
                  <div className="a7-text-mut mt-1.5 text-xs">Klik rincian artikel OK →</div>
                </button>
                <button
                  type="button"
                  onClick={() => openDrill({type: 'incBig', kind: 2})}
                  className="a7-card cursor-pointer rounded-2xl border p-5 text-left transition hover:brightness-95"
                >
                  <div className="a7-text-mut text-xs">Potensi Tambahan</div>
                  <div className="mt-1 font-display text-2xl font-extrabold text-amber-500 tabular-nums">
                    {formatRp(incAreaPot, 1)}
                  </div>
                  <div className="a7-text-mut mt-1.5 text-xs">{incNoCount} artikel hampir memenuhi →</div>
                </button>
                <button
                  type="button"
                  onClick={() => openDrill({type: 'incBig', kind: 0})}
                  className="a7-card cursor-pointer rounded-2xl border p-5 text-left transition hover:brightness-95"
                >
                  <div className="a7-text-mut text-xs">Kontribusi ke Sales Netto</div>
                  <div className="a7-accent mt-1 font-display text-2xl font-extrabold tabular-nums">
                    {((incAreaEst / Math.max(1, incSalesBase)) * 100).toFixed(2)}%
                  </div>
                  <div className="a7-text-mut mt-1.5 text-xs">Rasio insentif terhadap sales</div>
                </button>
              </div>

              {/* 3 Clickable DOT Cards */}
              <div className="grid gap-3.5 sm:grid-cols-3">
                {dotTotals.map((d) => (
                  <button
                    key={d.dot}
                    type="button"
                    onClick={() => openDrill({type: 'incDot', dot: d.dot})}
                    className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:brightness-[0.98]"
                    style={{borderTopColor: d.color}}
                  >
                    <div className="flex items-center justify-between">
                      <span className="a7-text-main inline-flex items-center gap-2 text-xs font-bold">
                        <span className="h-2.5 w-2.5 rounded-full" style={{backgroundColor: d.color}} />
                        DOT {d.dot}
                      </span>
                      <span className="a7-text-mut text-[11px] font-semibold">
                        {d.nOk}/{d.nAll} OK →
                      </span>
                    </div>
                    <div className="a7-text-main mt-2 font-display text-xl font-extrabold tabular-nums">
                      {formatRp(d.inc, 1)}
                    </div>
                    <div className="a7-text-mut mt-1 text-xs tabular-nums">
                      Potensi tambahan {formatRp(d.pot, 1)}
                    </div>
                  </button>
                ))}
              </div>

              {/* Donut per DOT + Stacked Bar Memenuhi vs Potensi per Toko */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                  <h3 className="a7-text-main mb-2 font-display text-sm font-bold">Porsi per DOT</h3>
                  <DonutChart
                    slices={dotTotals.map((d) => ({
                      label: `DOT ${d.dot}`,
                      value: d.inc,
                      color: d.color,
                      onClick: () => openDrill({type: 'incDot', dot: d.dot}),
                    }))}
                    centerTitle="Total Insentif"
                    centerValue={formatRp(incAreaEst, 1)}
                  />
                </div>
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                  <h3 className="a7-text-main font-display text-sm font-bold">
                    Memenuhi vs Belum Memenuhi per Toko
                  </h3>
                  <p className="a7-text-mut text-xs">
                    Insentif tercapai (hijau) & potensi tambahan (kuning) · klik batang untuk artikel toko
                  </p>
                  <div className="mt-2">
                    <ComboChart
                      stacked
                      labels={sortedIncStores.map((s) => s.id)}
                      bars={[
                        {name: 'Insentif', data: sortedIncStores.map((s) => s.inc), color: '#10b981'},
                        {name: 'Potensi', data: sortedIncStores.map((s) => s.pot), color: '#fbbf24'},
                      ]}
                      formatValue={(v) => formatRp(v, 0)}
                      onBarClick={(i) => openDrill({type: 'incStore', storeId: sortedIncStores[i].id})}
                      height={220}
                    />
                  </div>
                </div>
              </div>

              {/* Juara Perkiraan Insentif Karyawan (Podium) */}
              {podiumCards.length > 0 && (
                <>
                  <SectionHeading
                    title="Juara Perkiraan Insentif Karyawan"
                    sub="Klik kartu karyawan untuk profil & foto · alokasi sesuai kontribusi Sales ID"
                  />
                  <div className="grid gap-3 sm:grid-cols-3">
                    {podiumCards.map((p) => (
                      <button
                        key={p.emp.empId}
                        type="button"
                        onClick={() => openDrill({type: 'emp', empId: p.emp.empId})}
                        className={`a7-card flex cursor-pointer items-center gap-3 rounded-2xl border p-4 text-left transition hover:brightness-95 ${
                          p.rank === 1 ? 'ring-2 ring-amber-400/60' : ''
                        }`}
                      >
                        <span className="text-2xl">{p.medal}</span>
                        <div className="min-w-0 flex-1">
                          <div className="a7-text-main truncate text-xs font-bold">{p.emp.name}</div>
                          <div className="a7-text-mut text-[11px]">{p.emp.storeId} · {p.emp.roleLabel}</div>
                          <div className="mt-1 font-display text-base font-extrabold text-emerald-500 tabular-nums">
                            {formatRp(p.emp.incentiveEst, 1)}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </>
              )}

              {/* Insentif per Toko Bar (SEMUA TOKO) + Hampir Memenuhi Syarat */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="a7-card rounded-2xl border p-5">
                  <h3 className="a7-text-main mb-3 text-sm font-bold">
                    Insentif per Toko ({sortedIncStores.length} Toko)
                  </h3>
                  <div className="max-h-[420px] overflow-y-auto pr-1">
                    <HorizontalBarList
                      rows={sortedIncStores.map((s) => ({
                        label: `${s.id} · ${s.name}`,
                        subLabel: `${s.nOk}/${s.nAll} OK`,
                        value: (s.inc / Math.max(1, sortedIncStores[0]?.inc || 1)) * 100,
                        valueText: formatRp(s.inc, 1),
                        color: '#10b981',
                        onClick: () => openDrill({type: 'incStore', storeId: s.id}),
                      }))}
                    />
                  </div>
                </div>
                <div className="a7-card rounded-2xl border p-5">
                  <h3 className="a7-text-main mb-3 text-sm font-bold">
                    Hampir Memenuhi Syarat (Kurang Paling Sedikit)
                  </h3>
                  <div className="max-h-[420px] space-y-2 overflow-y-auto pr-1 text-xs">
                    {nearItems.length === 0 ? (
                      <div className="a7-text-mut py-4 text-center">Semua artikel sudah memenuhi syarat 🎉</div>
                    ) : (
                      nearItems.map((it) => (
                        <button
                          key={`${it.storeId}-${it.sku}`}
                          type="button"
                          onClick={() => openDrill({type: 'incStore', storeId: it.storeId})}
                          className="a7-card-soft flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition hover:brightness-95"
                        >
                          <div className="min-w-0">
                            <div className="a7-text-main truncate font-semibold">{it.name}</div>
                            <div className="a7-text-mut text-[11px]">
                              {it.storeId} · DOT {it.dot} · terjual {it.soldQty}/{it.needQty} pcs
                            </div>
                          </div>
                          <div className="shrink-0 text-right">
                            <div className="font-bold text-rose-500">Kurang {it.shortQty}</div>
                            <div className="a7-text-mut text-[10.5px]">pot. {formatRp(it.potentialRp, 1)}</div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Semua Artikel Berinsentif Table (NO maxRows truncation!) */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Semua Artikel Berinsentif (${incentiveItems.length} Baris)`}
                  sub="Syarat qty dinilai per toko sesuai size · klik baris untuk rincian di toko tersebut"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={incentiveItems}
                    searchable
                    searchPlaceholder="Cari artikel, SKU, atau kode toko..."
                    maxHeightClass="max-h-[520px] overflow-y-auto"
                    defaultSortKey="val"
                    onRowClick={(it) => openDrill({type: 'incStore', storeId: it.storeId})}
                    columns={[
                      {
                        key: 'art',
                        header: 'Artikel',
                        searchText: (r) => `${r.sku} ${r.name} ${r.storeId}`,
                        render: (r) => (
                          <div>
                            <div className="a7-text-main font-semibold">{r.name}</div>
                            <div className="a7-text-mut text-[10.5px]">{r.sku}</div>
                          </div>
                        ),
                      },
                      {key: 'store', header: 'Toko', render: (r) => <span className="font-semibold">{r.storeId}</span>},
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
                      {key: 'rule', header: 'Aturan', render: (r) => r.ruleLabel},
                      {key: 'qty', header: 'Terjual / Syarat', align: 'right', render: (r) => `${r.soldQty} / ${r.needQty}`},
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
                  />
                </div>
              </div>

              {/* Target Insentif Ad Hoc 100% · 130% */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Target Insentif Ad Hoc per Toko (${adhocMeta.p100 || 100}% · ${adhocMeta.p130 || 130}%)`}
                  sub="Estimasi pencapaian kategori ad hoc · klik baris untuk membuka insentif toko"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={adhocRows}
                    maxHeightClass="max-h-[460px] overflow-y-auto"
                    onRowClick={(r) => openDrill({type: 'incStore', storeId: r.store.id})}
                    columns={[
                      {
                        key: 'store',
                        header: 'Toko',
                        render: (r) => <span className="font-semibold">{r.store.id} · {r.store.name}</span>,
                      },
                      ...adhocMeta.cats.map((cat, idx): TableColumn<(typeof adhocRows)[0]> => ({
                        key: `c${idx}`,
                        header: `${cat} (${adhocMeta.p100 || 100}% / ${adhocMeta.p130 || 130}%)`,
                        align: 'right',
                        render: (r) => {
                          const cell = r.cats[idx];
                          if (!cell) return <span className="a7-text-mut">—</span>;
                          return (
                            <span className="text-[11px]">
                              {formatRp(cell.inc100, 1)} /{' '}
                              <b className="text-emerald-500">{formatRp(cell.inc130, 1)}</b>
                            </span>
                          );
                        },
                      })),
                    ]}
                  />
                </div>
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 7. SALES ID                                                         */}
        {/* =================================================================== */}
        {menu === 'sid' && (() => {
          const sidList = liveSalesId
            ? liveSalesId.list
            : SALES_ID_TEAM.map((m) => ({
                ...m,
                salesMtd: m.salesMtd * mult,
                targetMtd: m.targetMtd * mult,
              }));
          const sidTotalSales = liveSalesId ? liveSalesId.totAreaSales : agg.sales;

          const othGroupStat = liveSalesId?.groupStats.find((g) => g.code === 'OTH');
          const hasOth = Boolean(
            (othGroupStat && (othGroupStat.sales > 0 || othGroupStat.count > 0)) ||
              sidList.some((e) => e.role === 'OTH'),
          );
          const rolesActive = ROLE_LIST.filter((r) => r.code !== 'OTH' || hasOth);

          const filteredEmps = sidList
            .filter(
              (m) =>
                (roleFilter === 'ALL' || m.role === roleFilter) &&
                (selectedStore === 'ALL' ||
                  (m.perStoreSales
                    ? (m.perStoreSales[selectedStore] ?? 0) > 0
                    : m.storeId === selectedStore)),
            )
            .sort((a, b) => b.salesMtd - a.salesMtd);

          const roleStats = rolesActive.map((r) => {
            if (liveSalesId) {
              const g = liveSalesId.groupStats.find((x) => x.code === r.code);
              const sales = g?.sales ?? 0;
              const share = sidTotalSales > 0 ? (sales / sidTotalSales) * 100 : 0;
              return {
                ...r,
                share,
                sales,
                count: g?.count ?? sidList.filter((e) => e.role === r.code).length,
                upt: g?.upt ?? 0,
                gLM: g?.gLM ?? null,
                gLY: g?.gLY ?? null,
              };
            }
            const share = appSettings.sidShare[r.code] || 0;
            const sales = (agg.sales * share) / 100;
            const emps = sidList.filter((e) => e.role === r.code);
            return {...r, share, sales, count: emps.length, upt: 0, gLM: null, gLY: null};
          });

          const storeShareRows = liveSalesId
            ? liveSalesId.storeShareRows.map((r) => ({
                id: r.id,
                name: r.name,
                byRole: rolesActive.map((role) => r.byRole[role.code] || 0),
              }))
            : periodStores.map((s) => ({
                id: s.id,
                name: s.name,
                byRole: rolesActive.map((r) => (s.salesMtd * (appSettings.sidShare[r.code] || 5)) / 100),
              }));

          const storeLabelsOf = (emp: (typeof sidList)[0]) => {
            if (!emp.perStoreSales) return emp.storeId;
            const keys = Object.entries(emp.perStoreSales)
              .filter(([, val]) => val > 0)
              .sort((a, b) => b[1] - a[1])
              .map(([k]) => k);
            return keys.length > 0 ? keys.join(', ') : emp.storeId;
          };

          return (
            <>
              {/* Clickable Role KPI Cards */}
              <div className={`grid gap-3.5 sm:grid-cols-2 ${rolesActive.length >= 6 ? 'lg:grid-cols-6' : 'lg:grid-cols-5'}`}>
                {roleStats.map((r) => (
                  <button
                    key={r.code}
                    type="button"
                    onClick={() => openDrill({type: 'sidGroup', role: r.code})}
                    className="a7-card cursor-pointer rounded-2xl border border-t-4 p-4 text-left transition hover:brightness-[0.98]"
                    style={{borderTopColor: r.color}}
                  >
                    <div className="a7-text-mut text-[11px] font-bold">{r.name}</div>
                    <div className="a7-text-main mt-1 font-display text-lg font-extrabold tabular-nums">
                      {formatRp(r.sales, 1)}
                    </div>
                    <div className="a7-text-mut mt-1 text-[11px] tabular-nums">
                      Porsi {r.share.toFixed(1)}% · {r.count} orang
                    </div>
                    {(r.gLM !== null || r.gLY !== null) && (
                      <VsChips lm={r.gLM} ly={r.gLY} />
                    )}
                  </button>
                ))}
              </div>

              {/* Donut Kontribusi Jabatan + Stacked Bar per Toko */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                  <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                    Kontribusi Sales per Jabatan
                  </h3>
                  <DonutChart
                    slices={roleStats.map((r) => ({
                      label: r.name,
                      value: r.sales,
                      color: r.color,
                      onClick: () => openDrill({type: 'sidGroup', role: r.code}),
                    }))}
                    centerTitle="Total"
                    centerValue={formatRp(sidTotalSales, 1)}
                  />
                </div>
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                  <h3 className="a7-text-main font-display text-sm font-bold">
                    Kontribusi Jabatan per Toko
                  </h3>
                  <p className="a7-text-mut text-xs">
                    {liveSalesId?.periodLabel || PERIOD_SCALE[period].label} · klik batang toko untuk melihat semua Sales ID di toko tersebut
                  </p>
                  <div className="mt-2">
                    <ComboChart
                      stacked
                      labels={storeShareRows.map((r) => r.id)}
                      bars={rolesActive.map((r, ri) => ({
                        name: r.name,
                        data: storeShareRows.map((x) => x.byRole[ri] || 0),
                        color: r.color,
                      }))}
                      formatValue={(v) => formatRp(v, 0)}
                      onBarClick={(i) => storeShareRows[i] && openDrill({type: 'sidStore', storeId: storeShareRows[i].id})}
                      height={220}
                    />
                  </div>
                </div>
              </div>

              {/* Role Filter Pills + Top 5 / Bottom 5 Employee Cards */}
              <div className="flex w-full max-w-full flex-wrap items-center gap-1.5">
                {[
                  {id: 'ALL', label: `Semua Jabatan (${sidList.length})`},
                  ...rolesActive.map((r) => ({
                    id: r.code,
                    label: `${r.name} (${sidList.filter((e) => e.role === r.code).length})`,
                  })),
                ].map((r) => (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => setRoleFilter(r.id)}
                    className={`min-h-[34px] rounded-xl px-3 py-1 text-xs font-semibold transition whitespace-nowrap ${
                      roleFilter === r.id ? 'a7-btn-primary' : 'a7-card a7-text-mut border'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-emerald-500">🏆 5 Tertinggi</div>
                  {filteredEmps.length === 0 ? (
                    <div className="a7-card a7-text-mut rounded-2xl border p-4 text-xs">
                      Tidak ada karyawan pada filter ini.
                    </div>
                  ) : (
                    filteredEmps.slice(0, 5).map((e, i) => {
                      const ach = e.targetMtd > 0 ? (e.salesMtd / e.targetMtd) * 100 : 0;
                      const ph = appSettings.photos[`E:${e.empId}`];
                      return (
                        <button
                          key={e.empId}
                          type="button"
                          onClick={() => openDrill({type: 'emp', empId: e.empId})}
                          className="a7-card flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition hover:brightness-95"
                        >
                          {ph ? (
                            <img src={ph} alt={e.name} className="h-11 w-11 rounded-xl object-cover" />
                          ) : (
                            <div className="a7-icon-0 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xs font-bold">
                              #{i + 1}
                            </div>
                          )}
                          <div className="min-w-0 flex-1">
                            <div className="a7-text-main truncate text-xs font-bold">{e.name}</div>
                            <div className="a7-text-mut truncate text-[11px]">
                              {storeLabelsOf(e)} · {e.roleLabel} · UPT {e.upt.toFixed(2)}
                            </div>
                          </div>
                          <div className="text-right tabular-nums">
                            <div className="a7-text-main text-xs font-bold">{formatRp(e.salesMtd, 1)}</div>
                            {e.targetMtd > 0 ? (
                              <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${achBadgeClass(ach)}`}>
                                {ach.toFixed(0)}%
                              </span>
                            ) : (
                              <span className="a7-text-mut text-[10px]">{formatNumber(e.trx)} struk</span>
                            )}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>

                <div className="space-y-2.5">
                  <div className="text-xs font-bold text-rose-500">⚠️ 5 Terbawah (Butuh Coaching)</div>
                  {filteredEmps.length === 0 ? (
                    <div className="a7-card a7-text-mut rounded-2xl border p-4 text-xs">
                      Tidak ada karyawan pada filter ini.
                    </div>
                  ) : (
                    [...filteredEmps]
                      .reverse()
                      .slice(0, 5)
                      .map((e, i) => {
                        const ach = e.targetMtd > 0 ? (e.salesMtd / e.targetMtd) * 100 : 0;
                        const ph = appSettings.photos[`E:${e.empId}`];
                        return (
                          <button
                            key={e.empId}
                            type="button"
                            onClick={() => openDrill({type: 'emp', empId: e.empId})}
                            className="a7-card flex w-full cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition hover:brightness-95"
                          >
                            {ph ? (
                              <img src={ph} alt={e.name} className="h-11 w-11 rounded-xl object-cover" />
                            ) : (
                              <div className="a7-card-soft a7-text-mut flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border text-xs font-bold">
                                #{filteredEmps.length - i}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="a7-text-main truncate text-xs font-bold">{e.name}</div>
                              <div className="a7-text-mut truncate text-[11px]">
                                {storeLabelsOf(e)} · {e.roleLabel} · Proteksi {e.protectionQty}/{e.protectionTarget}
                              </div>
                            </div>
                            <div className="text-right tabular-nums">
                              <div className="a7-text-main text-xs font-bold">{formatRp(e.salesMtd, 1)}</div>
                              {e.targetMtd > 0 ? (
                                <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${achBadgeClass(ach)}`}>
                                  {ach.toFixed(0)}%
                                </span>
                              ) : (
                                <span className="a7-text-mut text-[10px]">{formatNumber(e.trx)} struk</span>
                              )}
                            </div>
                          </button>
                        );
                      })
                  )}
                </div>
              </div>

              {/* Rincian Sales ID Searchable Table — SELURUH KARYAWAN TANPA POTONGAN */}
              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Rincian Semua Sales ID (${filteredEmps.length} Karyawan Aktif)`}
                  sub="Menampilkan 100% karyawan aktif periode ini · klik baris untuk profil detail & unggah foto"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={filteredEmps}
                    searchable
                    searchPlaceholder="Cari nama, ID karyawan, jabatan, atau toko..."
                    maxHeightClass="max-h-[560px] overflow-y-auto"
                    defaultSortKey="sales"
                    onRowClick={(e) => openDrill({type: 'emp', empId: e.empId})}
                    columns={[
                      {
                        key: 'emp',
                        header: 'Sales ID',
                        sortValue: (e) => e.name,
                        searchText: (e) => `${e.empId} ${e.name} ${storeLabelsOf(e)} ${e.roleLabel}`,
                        render: (e) => (
                          <div>
                            <div className="a7-text-main font-semibold">{e.name}</div>
                            <div className="a7-text-mut text-[10.5px]">{e.empId}</div>
                          </div>
                        ),
                      },
                      {key: 'role', header: 'Jabatan', sortValue: (e) => e.roleLabel, render: (e) => e.roleLabel},
                      {
                        key: 'store',
                        header: 'Toko',
                        sortValue: (e) => storeLabelsOf(e),
                        render: (e) => <span className="font-semibold">{storeLabelsOf(e)}</span>,
                      },
                      {
                        key: 'sales',
                        header: 'Sales',
                        align: 'right',
                        sortValue: (e) => e.salesMtd,
                        render: (e) => <span className="font-bold">{formatRp(e.salesMtd, 1)}</span>,
                      },
                      {
                        key: 'ach',
                        header: 'Capaian',
                        align: 'center',
                        sortValue: (e) => (e.targetMtd > 0 ? e.salesMtd / e.targetMtd : 0),
                        render: (e) => {
                          if (!(e.targetMtd > 0)) return <span className="a7-text-mut text-[11px]">—</span>;
                          const a = (e.salesMtd / e.targetMtd) * 100;
                          return (
                            <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(a)}`}>
                              {a.toFixed(1)}%
                            </span>
                          );
                        },
                      },
                      {key: 'trx', header: 'Struk', align: 'right', sortValue: (e) => e.trx, render: (e) => formatNumber(e.trx)},
                      {key: 'upt', header: 'UPT', align: 'right', sortValue: (e) => e.upt, render: (e) => e.upt.toFixed(2)},
                      {
                        key: 'aur',
                        header: 'AUR',
                        align: 'right',
                        sortValue: (e) => e.aur ?? 0,
                        render: (e) => (e.aur ? formatRp(e.aur, 0) : '—'),
                      },
                      {
                        key: 'prot',
                        header: 'Proteksi',
                        align: 'right',
                        sortValue: (e) => e.protectionQty,
                        render: (e) => `${e.protectionQty}/${e.protectionTarget}`,
                      },
                      {
                        key: 'lm',
                        header: 'vs LM',
                        align: 'center',
                        sortValue: (e) => e.gLM ?? -999,
                        render: (e) => <GrowthChip value={e.gLM ?? null} compact />,
                      },
                      {
                        key: 'inc',
                        header: 'Insentif',
                        align: 'right',
                        sortValue: (e) => e.incentiveEst,
                        render: (e) => <span className="font-semibold text-emerald-500">{formatRp(e.incentiveEst, 1)}</span>,
                      },
                    ]}
                  />
                </div>
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 8. CHRISTMAS · SYNC · NORIUM · DISCONTINUE                          */}
        {/* =================================================================== */}
        {menu === 'xmas' && (() => {
          const catData = liveXmas
            ? liveXmas.categories
            : ([0, 1, 2, 3] as const).map((idx) => {
                const sales = periodStores.reduce(
                  (a, s) =>
                    a + (idx === 0 ? s.xmasSales : idx === 1 ? s.syncSales : idx === 2 ? s.noriumSales : s.discSales),
                  0,
                );
                return {
                  idx,
                  sales,
                  qty: 0,
                  target: null as number | null,
                  ach: null as number | null,
                  share: agg.sales > 0 ? (sales / agg.sales) * 100 : 0,
                  lm: agg.lmWeighted as number | null,
                  ly: agg.lyWeighted as number | null,
                };
              });

          const totals = catData.map((c) => c.sales);
          const xmasStoreRows = liveXmas
            ? liveXmas.storeRows.map((r) => ({
                id: r.id,
                name: r.name,
                xmas: r.cats[0]?.s ?? 0,
                sync: r.cats[1]?.s ?? 0,
                nor: r.cats[2]?.s ?? 0,
                disc: r.cats[3]?.s ?? 0,
              }))
            : periodStores.map((s) => ({
                id: s.id,
                name: s.name,
                xmas: s.xmasSales,
                sync: s.syncSales,
                nor: s.noriumSales,
                disc: s.discSales,
              }));
          const batches = liveXmas ? liveXmas.batches : getDiscontinueBatches(agg.stores, period, customRange);
          const focusArticles = liveXmas
            ? liveXmas.articles
            : getFocusArticles(agg.stores, undefined, period, customRange);
          const xmasCurve = liveXmas?.xmasCurve ?? [];

          return (
            <>
              <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                {XMAS_CATS.map((name, idx) => {
                  const cd = catData[idx];
                  return (
                    <button
                      key={name}
                      type="button"
                      onClick={() => openDrill({type: 'xmasCat', catIdx: idx as 0 | 1 | 2 | 3})}
                      className={`a7-icon-${idx % 3} cursor-pointer rounded-2xl p-5 text-left transition hover:brightness-105`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs font-semibold opacity-90">
                        <span>{name}</span>
                        {cd.ach !== null && (
                          <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px] font-bold">
                            {cd.ach.toFixed(1)}%
                          </span>
                        )}
                      </div>
                      <div className="mt-1 font-display text-2xl font-extrabold tabular-nums">
                        {formatRp(cd.sales, 1)}
                      </div>
                      <div className="mt-1.5 text-xs opacity-90 tabular-nums">
                        {cd.target ? `Target ${formatRp(cd.target, 1)} · ` : ''}
                        {cd.share.toFixed(1)}% dari sales
                      </div>
                      <VsChips lm={cd.lm} ly={cd.ly} onCard />
                    </button>
                  );
                })}
              </div>

              <div className="grid gap-4 lg:grid-cols-12">
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-4">
                  <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                    Porsi per Kategori Fokus
                  </h3>
                  <DonutChart
                    slices={XMAS_CATS.map((n, i) => ({
                      label: n,
                      value: totals[i],
                      color: XMAS_COLORS[i],
                      onClick: () => openDrill({type: 'xmasCat', catIdx: i as 0 | 1 | 2 | 3}),
                    }))}
                    centerTitle="Total Fokus"
                    centerValue={formatRp(totals.reduce((a, b) => a + b, 0), 1)}
                  />
                </div>
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-8">
                  <h3 className="a7-text-main font-display text-sm font-bold">
                    Penjualan Fokus per Toko
                  </h3>
                  <p className="a7-text-mut text-xs">Klik batang toko untuk artikel terlaris di toko tersebut</p>
                  <div className="mt-2">
                    <ComboChart
                      stacked
                      labels={xmasStoreRows.map((s) => s.id)}
                      bars={[
                        {name: 'Christmas', data: xmasStoreRows.map((s) => s.xmas), color: XMAS_COLORS[0]},
                        {name: 'Krisbow SYNC', data: xmasStoreRows.map((s) => s.sync), color: XMAS_COLORS[1]},
                        {name: 'Norium', data: xmasStoreRows.map((s) => s.nor), color: XMAS_COLORS[2]},
                        {name: 'Discontinue', data: xmasStoreRows.map((s) => s.disc), color: XMAS_COLORS[3]},
                      ]}
                      formatValue={(v) => formatRp(v, 0)}
                      onBarClick={(i) => xmasStoreRows[i] && openDrill({type: 'xmasStore', storeId: xmasStoreRows[i].id})}
                      height={220}
                    />
                  </div>
                </div>
              </div>

              {xmasCurve.length > 0 && (
                <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-5">
                  <SectionHeading
                    title={`Kurva Kumulatif Christmas (Nov–Des ${liveXmas?.xmasSeasonYear})`}
                    sub={
                      liveXmas?.xmasFullTarget
                        ? `Target musiman penuh: ${formatRp(liveXmas.xmasFullTarget, 1)}`
                        : 'Akumulasi penjualan Christmas harian vs target linear'
                    }
                  />
                  <div className="mt-2">
                    <ComboChart
                      labels={xmasCurve.map((c) => c.label.split(' ')[0])}
                      bars={[{name: 'Harian', data: xmasCurve.map((c) => c.daily), color: '#f87171'}]}
                      lines={[
                        {name: 'Kumulatif', data: xmasCurve.map((c) => c.cum ?? 0), color: '#ef4444', dots: false},
                        ...(xmasCurve.some((c) => c.targetLinear !== null)
                          ? [
                              {
                                name: 'Target Linear',
                                data: xmasCurve.map((c) => c.targetLinear ?? 0),
                                color: '#f59e0b',
                                dashed: true,
                              },
                            ]
                          : []),
                      ]}
                      formatValue={(v) => formatRp(v, 0)}
                      height={210}
                    />
                  </div>
                </div>
              )}

              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Rincian Fokus per Toko (${xmasStoreRows.length} Toko)`}
                  sub="Klik baris toko untuk melihat artikel fokus di toko tersebut"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={xmasStoreRows}
                    maxHeightClass="max-h-[460px] overflow-y-auto"
                    defaultSortKey="xmas"
                    onRowClick={(s) => openDrill({type: 'xmasStore', storeId: s.id})}
                    columns={[
                      {key: 'store', header: 'Toko', render: (s) => <span className="font-semibold">{s.id} · {s.name}</span>},
                      {key: 'xmas', header: 'Christmas', align: 'right', sortValue: (s) => s.xmas, render: (s) => formatRp(s.xmas, 1)},
                      {key: 'sync', header: 'Krisbow SYNC', align: 'right', sortValue: (s) => s.sync, render: (s) => formatRp(s.sync, 1)},
                      {key: 'nor', header: 'Norium', align: 'right', sortValue: (s) => s.nor, render: (s) => formatRp(s.nor, 1)},
                      {key: 'disc', header: 'Discontinue', align: 'right', sortValue: (s) => s.disc, render: (s) => formatRp(s.disc, 1)},
                    ]}
                  />
                </div>
              </div>

              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Discontinue per Batch (${batches.length} Batch)`}
                  sub="Sell-through penjualan & sisa stok discontinue"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={batches}
                    onRowClick={() => openDrill({type: 'xmasCat', catIdx: 3})}
                    columns={[
                      {key: 'batch', header: 'Batch', render: (b) => <span className="font-bold">{b.batch}</span>},
                      {key: 'sales', header: 'Sales', align: 'right', sortValue: (b) => b.sales, render: (b) => formatRp(b.sales, 1)},
                      {key: 'qty', header: 'Qty Terjual', align: 'right', sortValue: (b) => b.soldQty, render: (b) => formatNumber(b.soldQty)},
                      {key: 'rem', header: 'Sisa Stok (pcs)', align: 'right', sortValue: (b) => b.remQty, render: (b) => formatNumber(b.remQty)},
                      {key: 'remv', header: 'Nilai Sisa', align: 'right', sortValue: (b) => b.remValue, render: (b) => formatRp(b.remValue, 1)},
                      {
                        key: 'st',
                        header: 'Sell-Through',
                        align: 'right',
                        sortValue: (b) => b.sellThrough,
                        render: (b) => (
                          <div className="flex min-w-[100px] items-center gap-2">
                            <div className="flex-1">
                              <ProgressBar pct={b.sellThrough} color="#f59e0b" height={6} />
                            </div>
                            <span className="font-bold">{b.sellThrough.toFixed(1)}%</span>
                          </div>
                        ),
                      },
                    ]}
                  />
                </div>
              </div>

              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title={`Semua Artikel Fokus (${focusArticles.length} SKU)`}
                  sub="Gabungan Christmas, Krisbow SYNC, Norium, dan Discontinue · klik untuk rincian toko tertinggi"
                />
                <div className="mt-3">
                  <SearchableTable
                    rows={focusArticles}
                    searchable
                    searchPlaceholder="Cari SKU, nama artikel, batch, atau kategori..."
                    maxHeightClass="max-h-[480px] overflow-y-auto"
                    defaultSortKey="sales"
                    onRowClick={(r) => r.topStoreId && openDrill({type: 'xmasStore', storeId: r.topStoreId})}
                    columns={[
                      {
                        key: 'art',
                        header: 'Artikel',
                        searchText: (r) => `${r.sku} ${r.name} ${r.batch || ''} ${XMAS_CATS[r.catIdx]} ${r.topStoreId}`,
                        render: (r) => (
                          <div>
                            <div className="a7-text-main font-semibold">{r.name}</div>
                            <div className="a7-text-mut text-[10.5px]">
                              {r.sku} {r.batch ? `· ${r.batch}` : ''} · Top {r.topStoreId}
                            </div>
                          </div>
                        ),
                      },
                      {key: 'cat', header: 'Kategori', render: (r) => XMAS_CATS[r.catIdx]},
                      {key: 'qty', header: 'Qty', align: 'right', sortValue: (r) => r.qty, render: (r) => formatNumber(r.qty)},
                      {key: 'sales', header: 'Sales', align: 'right', sortValue: (r) => r.sales, render: (r) => <span className="font-bold">{formatRp(r.sales, 1)}</span>},
                    ]}
                  />
                </div>
              </div>
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 11. ANALISA PASAR                                                   */}
        {/* =================================================================== */}
        {menu === 'market' && (() => {
          const dropStores = agg.stores
            .filter(
              (s) =>
                s.lyGrowth <= -marketDropTh &&
                (marketCityFilter === 'ALL' || s.city === marketCityFilter),
            )
            .sort((a, b) => a.lyGrowth - b.lyGrowth);

          return (
            <>
              <div className="a7-card flex flex-wrap items-center gap-3 rounded-2xl border p-4">
                <div className="flex items-center gap-2 text-xs">
                  <span className="a7-text-mut font-semibold">Drop ≥</span>
                  <input
                    type="number"
                    min={0}
                    max={50}
                    value={marketDropTh}
                    onChange={(e) => setMarketDropTh(Math.max(0, Number(e.target.value) || 0))}
                    className="a7-input w-16 rounded-xl border px-2.5 py-1.5 text-center text-xs font-bold"
                  />
                  <span className="a7-text-mut font-semibold">% vs LY</span>
                </div>
                <select
                  value={marketCityFilter}
                  onChange={(e) => setMarketCityFilter(e.target.value)}
                  className="a7-input rounded-xl border px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="ALL">Semua Kota</option>
                  {Array.from(new Set(AREA7_STORES.map((s) => s.city))).map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={fetchWeather}
                  className="a7-btn-soft ml-auto inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${weatherLoading ? 'animate-spin' : ''}`} />
                  Muat Ulang Cuaca
                </button>
              </div>

              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title="Kondisi Wilayah (Cuaca Open-Meteo Live)"
                  sub="Klik kartu kota untuk melihat daftar toko di kota tersebut"
                />
                <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  {(weatherData?.items || []).map((w) => {
                    const cityStores = AREA7_STORES.filter((s) =>
                      w.city.toLowerCase().includes('depok')
                        ? s.city === 'Depok'
                        : s.city === 'Jakarta Selatan',
                    );
                    return (
                      <button
                        key={w.city}
                        type="button"
                        onClick={() =>
                          openDrill({
                            type: 'cityGroup',
                            title: w.city,
                            storeIds: cityStores.map((s) => s.id),
                          })
                        }
                        className="a7-card-soft cursor-pointer rounded-2xl border p-3.5 text-left transition hover:brightness-95"
                      >
                        <div className="flex items-center justify-between">
                          <span className="a7-text-main text-xs font-bold">{w.city}</span>
                          {w.precipitation > 0 || w.weatherCode >= 50 ? (
                            <CloudRain className="h-4 w-4 text-blue-500" />
                          ) : w.weatherCode <= 1 ? (
                            <Sun className="h-4 w-4 text-amber-500" />
                          ) : (
                            <CloudSun className="a7-accent h-4 w-4" />
                          )}
                        </div>
                        <div className="a7-text-main mt-2 font-display text-xl font-extrabold tabular-nums">
                          {w.temp.toFixed(1)}°C
                        </div>
                        <div className="a7-text-mut mt-1 text-[11px] tabular-nums">
                          Kelembapan {w.humidity}% · Hujan {w.precipitation} mm
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="a7-card rounded-2xl border p-5">
                <SectionHeading
                  title="Berita Ekonomi & Ritel"
                  sub="Sinyal makro indikatif pendukung keputusan operasional"
                />
                <div className="mt-3 divide-y divide-[color:var(--a7-border)]">
                  {MACRO_NEWS.map((n) => (
                    <div key={n.title} className="py-2.5 text-xs">
                      <div className="a7-text-main font-semibold">{n.title}</div>
                      <div className="a7-text-mut mt-0.5 text-[11px]">
                        {n.source} · {n.date} · <span className="a7-accent font-semibold uppercase">{n.tag}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {onAddVisitNote && (
                <div className="a7-card rounded-2xl border p-5">
                  <SectionHeading
                    title="Catatan Kunjungan & Tindak Lanjut Toko"
                    sub="Log kunjungan store supervisor/area manager beserta status penyelesaian"
                  />
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!noteDraft.trim() || savingNote) return;
                      const st = AREA7_STORES.find((x) => x.id === noteStoreId);
                      setSavingNote(true);
                      try {
                        const ok = await onAddVisitNote({
                          storeId: noteStoreId,
                          storeName: st?.name || noteStoreId,
                          note: noteDraft.trim(),
                          status: 'Terjadwal',
                          targetDate: noteTargetDate,
                          author: currentAuthor,
                        });
                        if (ok) setNoteDraft('');
                      } finally {
                        setSavingNote(false);
                      }
                    }}
                    className="a7-card-soft mt-3 space-y-2.5 rounded-2xl border p-3.5 text-xs"
                  >
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        value={noteStoreId}
                        disabled={Boolean(lockedStoreId)}
                        onChange={(e) => setNoteStoreId(e.target.value)}
                        className="a7-input min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold"
                      >
                        {(lockedStoreId
                          ? AREA7_STORES.filter((s) => s.id === lockedStoreId)
                          : AREA7_STORES
                        ).map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.id} · {s.name}
                          </option>
                        ))}
                      </select>
                      <input
                        type="date"
                        value={noteTargetDate}
                        onChange={(e) => setNoteTargetDate(e.target.value)}
                        className="a7-input min-h-[38px] rounded-xl border px-3 py-1.5 text-xs font-semibold"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={noteDraft}
                      onChange={(e) => setNoteDraft(e.target.value)}
                      placeholder="Tulis rencana kunjungan, temuan display, stok, atau coaching tim..."
                      className="a7-input w-full rounded-xl border px-3 py-2 text-xs"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={!noteDraft.trim() || savingNote}
                        className="a7-btn-primary inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold disabled:opacity-50"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{savingNote ? 'Menyimpan...' : 'Simpan Catatan'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="mt-3 space-y-2">
                    {visitNotes.length === 0 ? (
                      <div className="a7-text-mut py-4 text-center text-xs">
                        Belum ada catatan kunjungan. Tambahkan catatan di atas.
                      </div>
                    ) : (
                      visitNotes.map((item) => {
                        const nextStatus: VisitNoteStatus =
                          item.status === 'Terjadwal'
                            ? 'Proses'
                            : item.status === 'Proses'
                              ? 'Selesai'
                              : 'Terjadwal';
                        return (
                          <div
                            key={item.id}
                            className="a7-card-soft flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="a7-text-main inline-flex items-center gap-1 font-bold">
                                  <ClipboardList className="a7-accent h-3.5 w-3.5" />
                                  {item.storeId} · {item.storeName}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => onUpdateNoteStatus?.(item.id, nextStatus)}
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                    item.status === 'Selesai'
                                      ? 'bg-emerald-500/15 text-emerald-500'
                                      : item.status === 'Proses'
                                        ? 'bg-amber-500/15 text-amber-500'
                                        : 'bg-blue-500/15 text-blue-500'
                                  }`}
                                  title="Ketuk untuk ubah status"
                                >
                                  {item.status}
                                </button>
                                <span className="a7-text-mut text-[11px]">
                                  Target {item.targetDate} · {item.author}
                                </span>
                              </div>
                              <p className="a7-text-main mt-1.5 leading-relaxed">{item.note}</p>
                            </div>
                            {onDeleteVisitNote && (
                              <button
                                type="button"
                                onClick={() => onDeleteVisitNote(item.id)}
                                className="a7-text-mut flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-rose-500/10 hover:text-rose-500"
                                aria-label="Hapus catatan"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              <SectionHeading
                title="Store Perlu Perhatian & Action Plan Otomatis"
                sub="Klik toko untuk membuka profil lengkap toko"
              />
              {dropStores.length === 0 ? (
                <div className="a7-card a7-text-mut rounded-2xl border p-6 text-center text-xs">
                  Tidak ada toko yang turun ≥ {marketDropTh}% pada periode ini 🎉
                </div>
              ) : (
                <div className="space-y-4">
                  {dropStores.map((s) => {
                    const an = getMarketStoreAnalysis(s, period);
                    return (
                      <div key={s.id} className="a7-card space-y-3 rounded-2xl border p-5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => onSelectStore(s)}
                            className="cursor-pointer text-left hover:underline"
                          >
                            <div className="a7-text-main font-display text-base font-bold">
                              {s.id} · {s.name}
                            </div>
                            <div className="a7-text-mut text-xs">
                              {s.city} · Ach {an.ach.toFixed(1)}% · Faktor dominan: {an.dominant}
                            </div>
                          </button>
                          <span className="inline-flex items-center gap-1 rounded-lg bg-rose-500/15 px-2.5 py-1 text-xs font-bold text-rose-500 tabular-nums">
                            <TrendingDown className="h-3.5 w-3.5" />
                            Drop {s.lyGrowth.toFixed(1)}% ({formatRp(an.diff, 1)})
                          </span>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
                          {[
                            {l: 'SALES', v: formatRp(an.sales, 1)},
                            {l: 'TRAFFIC', v: formatNumber(Math.round(s.traffic * mult))},
                            {l: 'CONVERSION', v: `${an.conv.toFixed(1)}%`},
                            {l: 'BASKET', v: `Rp ${formatNumber(Math.round(an.basket))}`},
                            {l: 'UPT', v: s.upt.toFixed(2)},
                            {l: 'AUR', v: `Rp ${formatNumber(s.aur)}`},
                          ].map((k) => (
                            <div key={k.l} className="a7-card-soft rounded-xl border p-2.5 text-xs">
                              <div className="a7-text-mut text-[10px] font-bold">{k.l}</div>
                              <div className="a7-text-main mt-0.5 font-bold tabular-nums">{k.v}</div>
                            </div>
                          ))}
                        </div>

                        <div>
                          <div className="a7-text-mut mb-1 text-[11px]">
                            Pecah perubahan sales (Traffic {an.trShare}% · Conversion {an.cvShare}% · Basket {an.bkShare}%)
                          </div>
                          <SegmentedBar
                            items={[
                              {label: 'Traffic', value: an.trShare, color: '#ef4444'},
                              {label: 'Conversion', value: an.cvShare, color: '#fb923c'},
                              {label: 'Basket', value: an.bkShare, color: '#fbbf24'},
                            ]}
                          />
                        </div>

                        <div className="space-y-2">
                          {an.plans.map((p, idx) => (
                            <div
                              key={idx}
                              className="a7-card-soft rounded-xl border-l-4 border p-3 text-xs"
                              style={{borderLeftColor: p.level === 'high' ? '#ef4444' : '#f59e0b'}}
                            >
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span
                                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold text-white uppercase ${
                                    p.level === 'high' ? 'bg-rose-500' : 'bg-amber-500'
                                  }`}
                                >
                                  {p.level}
                                </span>
                                <span className="a7-btn-soft rounded-md border px-1.5 py-0.5 text-[10px] font-bold">
                                  {p.area}
                                </span>
                                <span className="a7-text-main font-bold">{p.title}</span>
                              </div>
                              <p className="a7-text-mut mt-1 leading-relaxed">{p.detail}</p>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </>
          );
        })()}

        {/* =================================================================== */}
        {/* 12. SALES PERFORMANCE BY CITY                                       */}
        {/* =================================================================== */}
        {menu === 'city' && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  {id: 'CITY', label: 'Per kota'},
                  {id: 'TYPE', label: 'Mall / Independen'},
                  {id: 'SIZE', label: 'Per size toko'},
                  {id: 'STORE', label: 'Per toko'},
                ] as const
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setCityGroupMode(m.id)}
                  className={`min-h-[36px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                    cityGroupMode === m.id ? 'a7-btn-primary' : 'a7-card a7-text-mut border'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {cityGroups.map((g, i) => (
                <button
                  key={g.label}
                  type="button"
                  onClick={() => openDrill({type: 'cityGroup', title: g.label, storeIds: g.storeIds})}
                  className={`a7-icon-${i % 3} cursor-pointer rounded-2xl p-4 text-left transition hover:brightness-105`}
                >
                  <div className="text-xs font-semibold opacity-90">{g.label}</div>
                  <div className="mt-1 font-display text-xl font-extrabold tabular-nums">
                    {formatRp(g.sales, 1)}
                  </div>
                  <div className="mt-1 text-xs opacity-90 tabular-nums">
                    Ach {g.ach.toFixed(1)}% · {g.share.toFixed(1)}% area ({g.stores.length} toko)
                  </div>
                  <VsChips lm={g.lm} ly={g.ly} onCard />
                </button>
              ))}
            </div>

            <div className="grid gap-4 lg:grid-cols-12">
              <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-5">
                <h3 className="a7-text-main mb-2 font-display text-sm font-bold">
                  Kontribusi Kelompok Wilayah
                </h3>
                <DonutChart
                  slices={cityGroups.map((g, i) => ({
                    label: g.label,
                    value: g.sales,
                    color: SEG_COLORS[i % SEG_COLORS.length],
                    onClick: () => openDrill({type: 'cityGroup', title: g.label, storeIds: g.storeIds}),
                  }))}
                  centerTitle="Total"
                  centerValue={formatRp(agg.sales, 1)}
                />
              </div>

              <div className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5 lg:col-span-7">
                <h3 className="a7-text-main font-display text-sm font-bold">
                  Sebaran Koordinat {allCityStores.length} Toko Area 7
                </h3>
                <p className="a7-text-mut text-xs">
                  Menggunakan koordinat GEO0 + koreksi di Setting · ketuk titik untuk rincian toko
                </p>
                <div className="a7-card-soft mt-3 rounded-2xl border p-3">
                  <svg viewBox="0 0 400 280" className="h-72 w-full">
                    <rect width="400" height="280" rx="16" fill="transparent" />
                    {allCityStores.map((s) => {
                      const customGeo = appSettings.geo[s.id];
                      const lat = customGeo ? customGeo[0] : s.lat;
                      const lon = customGeo ? customGeo[1] : s.lon;
                      const x = ((lon - 106.77) / (106.86 - 106.77)) * 330 + 35;
                      const y = ((lat + 6.215) / (-6.34 + 6.215)) * 215 + 32;
                      const hit = s.targetMtd > 0 && s.salesMtd >= s.targetMtd;
                      return (
                        <g
                          key={s.id}
                          className="cursor-pointer"
                          onClick={() => onSelectStore(s)}
                        >
                          <circle
                            cx={Math.max(22, Math.min(378, x))}
                            cy={Math.max(22, Math.min(258, y))}
                            r={8}
                            fill={hit ? 'var(--a7-p2)' : 'var(--a7-p3)'}
                            opacity={0.95}
                          />
                          <text
                            x={Math.max(22, Math.min(378, x))}
                            y={Math.max(22, Math.min(258, y)) - 11}
                            textAnchor="middle"
                            style={{fill: 'var(--a7-ink)'}}
                            className="text-[9px] font-bold"
                          >
                            {s.id}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>

            <div className="a7-card rounded-2xl border p-5">
              <SectionHeading
                title="Rincian Kelompok Wilayah"
                sub="Klik baris kelompok untuk melihat seluruh toko di dalamnya"
              />
              <div className="mt-3">
                <SearchableTable
                  rows={cityGroups}
                  defaultSortKey="sales"
                  onRowClick={(g) => openDrill({type: 'cityGroup', title: g.label, storeIds: g.storeIds})}
                  columns={[
                    {key: 'grp', header: 'Kelompok', render: (g) => <span className="font-bold">{g.label}</span>},
                    {key: 'cnt', header: 'Toko', align: 'right', render: (g) => g.stores.length},
                    {key: 'sales', header: 'Sales', align: 'right', sortValue: (g) => g.sales, render: (g) => formatRp(g.sales, 1)},
                    {key: 'sh', header: 'Kontribusi', align: 'right', render: (g) => `${g.share.toFixed(1)}%`},
                    {
                      key: 'ach',
                      header: 'Capaian',
                      align: 'center',
                      sortValue: (g) => g.ach,
                      render: (g) => (
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${achBadgeClass(g.ach)}`}>
                          {g.ach.toFixed(1)}%
                        </span>
                      ),
                    },
                    {key: 'ly', header: 'vs LY', align: 'center', render: (g) => <GrowthChip value={g.ly} compact />},
                  ]}
                />
              </div>
            </div>

            <div className="a7-card rounded-2xl border p-5">
              <h2 className="a7-text-main font-display text-base font-bold">
                Daftar Lengkap Toko Area 7 ({allCityStores.length} Store)
              </h2>
              <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {allCityStores.map((st) => {
                  const ach = st.targetMtd > 0 ? (st.salesMtd / st.targetMtd) * 100 : 0;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStore(st)}
                      className="a7-card-soft flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left transition hover:brightness-95"
                    >
                      <div className="min-w-0">
                        <div className="a7-text-main truncate text-xs font-bold">
                          {st.id} · {st.name}
                        </div>
                        <div className="a7-text-mut truncate text-[11px]">
                          {st.district} · Tipe {st.type}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold tabular-nums shrink-0 ${
                          ach >= 100 ? 'text-emerald-500' : 'text-amber-500'
                        }`}
                      >
                        {ach.toFixed(0)}%
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* 13. SETTING & SINKRONISASI                                          */}
        {/* =================================================================== */}
        {menu === 'setting' && (
          <SettingView
            settings={appSettings}
            darkMode={darkMode}
            pushEnabled={pushEnabled}
            syncState={syncState}
            onSaveSettingsPatch={onSaveSettingsPatch}
            onPickTheme={onPickTheme}
            onPickFont={onPickFont}
            onToggleDark={onToggleDark}
            onRequestPush={onRequestPush}
            onSyncNow={onSyncNow}
            onSimulateUpdate={onSimulateUpdate}
          />
        )}
      </div>

      {/* Interactive Drilldown Modal Stack */}
      <ModuleDrilldowns
        stack={drillStack}
        period={period}
        stores={agg.stores}
        appSettings={appSettings}
        onPush={pushDrill}
        onBack={popDrill}
        onClose={() => setDrillStack([])}
        onSelectStore={onSelectStore}
        onNavigateMenu={onNavigateMenu}
        onSaveSettingsPatch={onSaveSettingsPatch}
      />

      {/* GAS gapModal: Toko yang belum input data */}
      {gapModalOpen && missingScan && (
        <DrillModalShell
          title="Toko yang belum input data"
          subtitle={`Periode ${missingScan.periodLabel}`}
          canGoBack={false}
          onBack={() => {}}
          onClose={() => setGapModalOpen(false)}
        >
          <div className="space-y-5 text-xs">
            <div>
              <h3 className="a7-text-main font-display text-sm font-bold">Sales harian</h3>
              <p className="a7-text-mut mt-0.5 text-[11px]">
                Tanggal tanpa data di sheet bulanan maupun Form (hari yang sementara diisi dari Sales ID juga dihitung belum input). Traffic tidak dapat diisi dari Sales ID.
              </p>
              {missingScan.sales.length === 0 ? (
                <div className="a7-card-soft mt-2 rounded-xl border p-3 text-emerald-500 font-semibold">
                  ✅ Semua toko sudah input sales harian.
                </div>
              ) : (
                <div className="a7-card mt-2 divide-y divide-[color:var(--a7-border)] rounded-xl border">
                  {missingScan.sales.map((item) => {
                    const st = AREA7_STORES.find((s) => s.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setGapModalOpen(false);
                          if (st) onSelectStore(st);
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                      >
                        <strong className="a7-text-main shrink-0">{item.id}</strong>
                        <span className="a7-text-main min-w-0 max-w-[115px] font-medium truncate">
                          {item.name}
                        </span>
                        <span className="a7-text-mut flex-1 truncate">
                          belum input tgl ({item.datesLabel})
                        </span>
                        <span className="rounded-lg bg-rose-500/15 px-2 py-0.5 font-bold text-rose-500 tabular-nums shrink-0">
                          {item.daysCount} hari
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <h3 className="a7-text-main font-display text-sm font-bold">Sales ID</h3>
              <p className="a7-text-mut mt-0.5 text-[11px]">
                Tanggal ada sales tetapi data Sales ID (per karyawan) belum ditempel. Sales ID dirangkum penuh sekali sehari.
              </p>
              {missingScan.sid.length === 0 ? (
                <div className="a7-card-soft mt-2 rounded-xl border p-3 text-emerald-500 font-semibold">
                  ✅ Semua toko sudah mengisi Sales ID.
                </div>
              ) : (
                <div className="a7-card mt-2 divide-y divide-[color:var(--a7-border)] rounded-xl border">
                  {missingScan.sid.map((item) => {
                    const st = AREA7_STORES.find((s) => s.id === item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setGapModalOpen(false);
                          if (st) onSelectStore(st);
                        }}
                        className="flex w-full items-center gap-3 px-3.5 py-2.5 text-left transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                      >
                        <strong className="a7-text-main shrink-0">{item.id}</strong>
                        <span className="a7-text-main min-w-0 max-w-[115px] font-medium truncate">
                          {item.name}
                        </span>
                        <span className="a7-text-mut flex-1 truncate">
                          belum input tgl ({item.datesLabel})
                        </span>
                        <span className="rounded-lg bg-amber-500/15 px-2 py-0.5 font-bold text-amber-500 tabular-nums shrink-0">
                          {item.daysCount} hari
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </DrillModalShell>
      )}
    </div>
  );
};
