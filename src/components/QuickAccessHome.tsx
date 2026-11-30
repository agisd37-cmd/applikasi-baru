import React, {useMemo, useState} from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Share2,
  Sun,
  TrendingUp,
  X,
} from 'lucide-react';
import {
  AREA7_STORES,
  MENU_CATALOG,
  PERIOD_SCALE,
  formatNumber,
  formatRp,
  getAggregatedMetrics,
  type CustomDateRange,
  type MenuGroup,
  type MenuId,
  type PeriodKey,
  type StoreRecord,
} from '../data/area7Data';
import type {AppNotification, ScriptSyncState} from '../hooks/useNotifications';
import {MenuIcon} from './MenuIcons';

interface QuickAccessHomeProps {
  period: PeriodKey;
  customRange?: CustomDateRange;
  selectedStore: string;
  lockedStoreId?: string | null;
  unreadCount: number;
  notifications: AppNotification[];
  syncState: ScriptSyncState;
  liveRevision?: number;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenDrawer: () => void;
  onOpenNotifications: () => void;
  onOpenShare?: () => void;
  onNavigateMenu: (menu: MenuId, storeId?: string) => void;
  onSelectStore: (store: StoreRecord) => void;
  onSyncNow: () => void;
  onShowAllCategories: () => void;
}

const FILTER_TABS: MenuGroup[] = [
  'Semua',
  'Penjualan',
  'Insentif & Tim',
  'Fokus & Detail',
  'Wilayah & Pasar',
  'Sistem',
];

export const QuickAccessHome: React.FC<QuickAccessHomeProps> = ({
  period,
  customRange,
  selectedStore,
  lockedStoreId,
  unreadCount,
  notifications,
  syncState,
  liveRevision = 0,
  darkMode,
  onToggleDark,
  onOpenDrawer,
  onOpenNotifications,
  onOpenShare,
  onNavigateMenu,
  onSelectStore,
  onSyncNow,
  onShowAllCategories,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeGroup, setActiveGroup] = useState<MenuGroup>('Semua');

  const agg = useMemo(
    () => getAggregatedMetrics(period, selectedStore, customRange),
    [period, selectedStore, customRange, liveRevision],
  );

  const menuBadgeValue = useMemo((): Record<MenuId, string> => {
    return {
      ringkasan: `${agg.ach.toFixed(1)}% ach`,
      sales: formatRp(agg.sales, 1),
      dunia: '3 Dunia',
      seg: `${formatNumber(agg.trx)} struk`,
      strat: '5 Pilar',
      inc: formatRp(agg.incentiveEst, 1),
      sid: `${AREA7_STORES.length} Toko`,
      xmas: '4 Fokus',
      upt: `${agg.upt.toFixed(2)} item`,
      inv: `MOS ${agg.avgMos.toFixed(1)}`,
      market: `${agg.storesDropped} drop`,
      city: '2 Kota',
      setting: syncState.mode === 'live' ? 'Live Sync' : syncState.reachable ? 'Terhubung' : 'Offline',
    };
  }, [agg, syncState.mode, syncState.reachable, liveRevision]);

  const filteredMenus = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return MENU_CATALOG.filter((item) => {
      const groupMatch =
        activeGroup === 'Semua' ||
        item.group === activeGroup ||
        (activeGroup === 'Penjualan' && item.group === 'Utama');
      if (!groupMatch) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.shortTitle.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.keywords.some((kw) => kw.includes(q))
      );
    });
  }, [activeGroup, searchQuery]);

  const matchingStores = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const pool = lockedStoreId
      ? AREA7_STORES.filter((s) => s.id === lockedStoreId)
      : AREA7_STORES;
    return pool
      .filter(
        (s) =>
          s.id.toLowerCase().includes(q) ||
          s.name.toLowerCase().includes(q) ||
          s.city.toLowerCase().includes(q) ||
          s.district.toLowerCase().includes(q),
      )
      .slice(0, 6);
  }, [searchQuery, lockedStoreId, liveRevision]);

  const latestAlerts = useMemo(() => notifications.slice(0, 3), [notifications]);

  const scopedPool = useMemo(
    () => (lockedStoreId ? AREA7_STORES.filter((s) => s.id === lockedStoreId) : AREA7_STORES),
    [lockedStoreId, liveRevision],
  );
  const topStore = useMemo(
    () => [...scopedPool].sort((a, b) => b.salesMtd / b.targetMtd - a.salesMtd / a.targetMtd)[0],
    [scopedPool],
  );
  const focusStore = useMemo(
    () => [...scopedPool].sort((a, b) => a.salesMtd / a.targetMtd - b.salesMtd / b.targetMtd)[0],
    [scopedPool],
  );

  return (
    <div className="min-w-0 w-full max-w-full overflow-x-clip pb-24 lg:pb-10">
      {/* Curved Hero Header inspired by Android Portal UI */}
      <div className="a7-hero pt-safe relative px-3.5 pb-12 pt-4 text-white sm:px-6 lg:rounded-b-3xl">
        <div className="mx-auto max-w-6xl">
          <div className="flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex min-w-0 flex-1 items-center gap-2.5 sm:gap-3">
              <button
                type="button"
                onClick={onOpenDrawer}
                className="flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 lg:hidden"
                aria-label="Buka menu navigasi"
              >
                <Menu className="h-5 w-5" />
              </button>
              <div className="min-w-0">
                <h1 className="font-display truncate text-lg font-bold tracking-tight sm:text-2xl">
                  AZKO Area 7
                </h1>
                <p className="truncate text-[11px] text-white/85 sm:text-sm">
                  Monitoring Area 7
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {onOpenShare && (
                <button
                  type="button"
                  onClick={onOpenShare}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
                  title="Bagikan & Ekspor Laporan"
                  aria-label="Bagikan laporan"
                >
                  <Share2 className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={onSyncNow}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
                title="Sinkronkan data Area 7"
                aria-label="Sinkronkan data"
              >
                <RefreshCw className={`h-4 w-4 ${syncState.syncing ? 'animate-spin' : ''}`} />
              </button>

              <button
                type="button"
                onClick={onToggleDark}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
                title={darkMode ? 'Mode Terang' : 'Mode Gelap'}
                aria-label="Ubah tema"
              >
                {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={onOpenNotifications}
                className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-white transition hover:bg-white/20 sm:h-10 sm:w-10"
                aria-label="Buka notifikasi"
              >
                <Bell className="h-4 w-4 sm:h-5 sm:w-5" />
                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-black/25 tabular-nums sm:right-1.5 sm:top-1.5 sm:h-5 sm:min-w-[20px] sm:text-[10px]">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => onNavigateMenu('setting')}
                className="h-9 w-9 overflow-hidden rounded-full bg-white ring-2 ring-white/70 transition hover:ring-white shrink-0 sm:h-10 sm:w-10"
                title="AZKO Area 7 · Pengaturan"
              >
                <img
                  src="/assets/aistudio/images_ca347f3f.jpeg"
                  alt="Logo AZKO"
                  className="h-full w-full scale-[1.08] object-cover"
                />
              </button>
            </div>
          </div>

          {/* Concise live snapshot strip inside hero */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-black/15 px-4 py-3 backdrop-blur-sm">
            <div>
              <div className="text-[11px] font-medium text-white/80">
                Sales Area 7 · {PERIOD_SCALE[period].label} {syncState.mode === 'live' ? '· Live' : ''}
              </div>
              <div className="mt-0.5 flex items-baseline gap-2.5">
                <span className="font-display text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
                  {formatRp(agg.sales)}
                </span>
                <span className="text-xs font-semibold text-emerald-300 tabular-nums">
                  {agg.ach.toFixed(1)}% target
                </span>
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs text-white/90 tabular-nums">
              <div>
                <div className="text-white/75">Toko ≥100%</div>
                <div className="font-semibold text-white">
                  {agg.storesAchieved}/{agg.stores.length} Toko
                </div>
              </div>
              <div className="h-7 w-px bg-white/20" />
              <div>
                <div className="text-white/75">vs Last Year</div>
                <div className="font-semibold text-emerald-300">
                  +{agg.lyWeighted.toFixed(1)}%
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Search Bar straddling header edge */}
      <div className="mx-auto -mt-6 max-w-6xl px-4 sm:px-6">
        <div className="a7-card relative flex items-center rounded-2xl border px-4 shadow-lg">
          <Search className="a7-text-mut h-5 w-5 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari menu laporan, kategori, atau kode toko (mis. A310)..."
            className="a7-text-main min-h-[48px] w-full bg-transparent px-3 text-sm placeholder:opacity-60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              className="a7-text-mut flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Quick Store Search Matches */}
        {matchingStores.length > 0 && (
          <div className="a7-card mt-4 rounded-2xl border p-3">
            <div className="a7-text-mut px-2 pb-2 text-xs font-semibold">
              Toko Area 7 Cocok ({matchingStores.length})
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {matchingStores.map((st) => {
                const ach = (st.salesMtd / st.targetMtd) * 100;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => onSelectStore(st)}
                    className="a7-card-soft flex min-h-[48px] items-center justify-between rounded-xl border px-3 py-2 text-left transition hover:brightness-95"
                  >
                    <div className="min-w-0">
                      <div className="a7-text-main truncate text-sm font-semibold">
                        {st.id} · {st.name}
                      </div>
                      <div className="a7-text-mut text-xs">
                        {st.city} · Tipe {st.type} · Size {st.size}
                      </div>
                    </div>
                    <div className="text-right tabular-nums shrink-0 pl-2">
                      <div className="a7-accent text-xs font-bold">
                        {ach.toFixed(1)}%
                      </div>
                      <div className="a7-text-mut text-[11px]">{formatRp(st.salesMtd, 1)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Quick Access Header + Responsive Category Tabs */}
        <div className="mt-6 flex items-center justify-between gap-4">
          <div>
            <h2 className="a7-text-main font-display text-lg font-bold sm:text-xl">
              Quick Access
            </h2>
            <p className="a7-text-mut text-xs">
              Seluruh menu dashboard Area 7 dalam satu sentuhan
            </p>
          </div>
          <button
            type="button"
            onClick={onShowAllCategories}
            className="a7-accent min-h-[40px] px-2 text-xs font-semibold hover:opacity-80 whitespace-nowrap shrink-0"
          >
            Lihat Semua
          </button>
        </div>

        {/* Category Filter Segmented Bar */}
        <div className="mt-3 flex w-full max-w-full items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {FILTER_TABS.map((group) => {
            const active = activeGroup === group;
            return (
              <button
                key={group}
                type="button"
                onClick={() => setActiveGroup(group)}
                className={`min-h-[38px] rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'a7-btn-primary'
                    : 'a7-card a7-text-mut border hover:opacity-90'
                }`}
              >
                {group}
              </button>
            );
          })}
        </div>

        {/* Responsive 3-column Mobile / 4-column Desktop Quick Access Grid */}
        {filteredMenus.length === 0 ? (
          <div className="a7-card mt-4 rounded-2xl border p-8 text-center">
            <p className="a7-text-main text-sm font-semibold">
              Menu tidak ditemukan untuk “{searchQuery}”
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveGroup('Semua');
              }}
              className="a7-btn-soft mt-3 min-h-[44px] rounded-xl border px-4 py-2 text-xs font-semibold"
            >
              Reset Filter
            </button>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3.5 md:grid-cols-4">
            {filteredMenus.map((item, idx) => {
              const slot = idx % 3;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigateMenu(item.id)}
                  className={`a7-tile-${slot} group relative flex flex-col justify-between rounded-2xl border p-3 text-left transition-all duration-150 active:scale-[0.98] sm:p-4`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`a7-icon-${slot} flex h-10 w-10 items-center justify-center rounded-full shadow-sm transition-transform group-hover:scale-105 sm:h-11 sm:w-11`}
                    >
                      <MenuIcon id={item.id} className="h-5 w-5" />
                    </span>
                    {item.isNew && (
                      <span className="a7-accent text-[10px] font-bold tracking-wide">
                        BARU
                      </span>
                    )}
                  </div>

                  <div className="mt-3 min-w-0">
                    <div className="a7-text-main truncate font-display text-[13px] font-bold sm:text-sm">
                      {item.shortTitle}
                    </div>
                    <div className="a7-text-mut mt-0.5 line-clamp-1 text-[11px]">
                      {item.subtitle}
                    </div>
                  </div>

                  <div className="a7-divider mt-2.5 flex items-center justify-between gap-1 border-t pt-2">
                    <span className={`a7-tile-accent-${slot} truncate text-[11px] font-bold tabular-nums`}>
                      {menuBadgeValue[item.id]}
                    </span>
                    <ChevronRight className="a7-text-mut h-3.5 w-3.5 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Pembaruan & Sorotan Terbaru (Mirrors Upcoming Events section from reference UI) */}
        <div className="mt-7 grid gap-4 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-7">
            <div className="flex items-center justify-between gap-2">
              <h2 className="a7-text-main font-display text-lg font-bold">
                Pembaruan & Notifikasi Terbaru
              </h2>
              <button
                type="button"
                onClick={onOpenNotifications}
                className="a7-accent min-h-[40px] px-2 text-xs font-semibold hover:opacity-80 whitespace-nowrap shrink-0"
              >
                Semua Notifikasi
              </button>
            </div>

            <div className="a7-card mt-2.5 divide-y divide-[color:var(--a7-border)] rounded-2xl border">
              {latestAlerts.map((notif, idx) => (
                <button
                  key={notif.id}
                  type="button"
                  onClick={() => onNavigateMenu(notif.targetMenu, notif.storeId)}
                  className="flex min-h-[64px] w-full items-center gap-3.5 px-4 py-3 text-left transition hover:bg-black/[0.03] first:rounded-t-2xl last:rounded-b-2xl dark:hover:bg-white/[0.04]"
                >
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      notif.priority === 'high'
                        ? 'a7-icon-2'
                        : `a7-icon-${idx % 2}`
                    }`}
                  >
                    {notif.priority === 'high' ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : (
                      <Bell className="h-5 w-5" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="a7-text-main truncate text-sm font-semibold">
                        {notif.title}
                      </span>
                      {!notif.read && (
                        <span className="a7-accent text-[10px] font-bold shrink-0">
                          Baru
                        </span>
                      )}
                    </div>
                    <p className="a7-text-mut mt-0.5 line-clamp-1 text-xs">
                      {notif.message}
                    </p>
                    <div className="a7-text-mut mt-1 text-[11px] opacity-80">
                      {notif.category.charAt(0).toUpperCase() + notif.category.slice(1)} · {notif.timestamp}
                    </div>
                  </div>
                  <ChevronRight className="a7-text-mut h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </div>

          {/* Highlight Toko Terbaik & Perlu Perhatian */}
          <div className="min-w-0 lg:col-span-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="a7-text-main font-display text-lg font-bold">
                Sorotan Toko Area 7
              </h2>
              <button
                type="button"
                onClick={() => onNavigateMenu('sales')}
                className="a7-accent min-h-[40px] px-2 text-xs font-semibold hover:opacity-80 whitespace-nowrap shrink-0"
              >
                Scorecard
              </button>
            </div>

            <div className="mt-2.5 space-y-2.5">
              <button
                type="button"
                onClick={() => onSelectStore(topStore)}
                className="a7-tile-0 flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="a7-icon-0 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                    <TrendingUp className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="a7-accent text-[11px] font-semibold">
                      Capaian Tertinggi · {topStore.id}
                    </div>
                    <div className="a7-text-main truncate font-display text-sm font-bold">
                      {topStore.name}
                    </div>
                    <div className="a7-text-mut text-xs tabular-nums">
                      {formatRp(topStore.salesMtd, 1)} · vs LY +{topStore.lyGrowth.toFixed(1)}%
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <div className="font-display text-base font-extrabold text-emerald-500">
                    {((topStore.salesMtd / topStore.targetMtd) * 100).toFixed(1)}%
                  </div>
                  <ArrowUpRight className="ml-auto mt-0.5 h-4 w-4 text-emerald-500" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectStore(focusStore)}
                className="a7-tile-2 flex w-full items-center justify-between gap-3 rounded-2xl border p-4 text-left transition"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="a7-icon-2 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl">
                    <AlertTriangle className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="a7-tile-accent-2 text-[11px] font-semibold">
                      Perlu Perhatian · {focusStore.id}
                    </div>
                    <div className="a7-text-main truncate font-display text-sm font-bold">
                      {focusStore.name}
                    </div>
                    <div className="a7-text-mut text-xs tabular-nums">
                      {formatRp(focusStore.salesMtd, 1)} · MOS {focusStore.mos.toFixed(1)} bln
                    </div>
                  </div>
                </div>
                <div className="text-right tabular-nums shrink-0">
                  <div className="font-display text-base font-extrabold text-amber-500">
                    {((focusStore.salesMtd / focusStore.targetMtd) * 100).toFixed(1)}%
                  </div>
                  <ArrowUpRight className="ml-auto mt-0.5 h-4 w-4 text-amber-500" />
                </div>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
