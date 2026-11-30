import React, {useState} from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  ChevronRight,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import type {MenuId} from '../data/area7Data';
import type {
  AppNotification,
  NotificationCategory,
  ScriptSyncState,
} from '../hooks/useNotifications';

interface NotificationCenterProps {
  notifications: AppNotification[];
  unreadCount: number;
  pushEnabled: boolean;
  syncState: ScriptSyncState;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onNavigateMenu: (menu: MenuId, storeId?: string) => void;
  onRequestPush: () => void;
  onSyncNow: () => void;
  onSimulateUpdate: () => void;
}

type FilterOption = 'semua' | 'belum' | NotificationCategory;

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  notifications,
  unreadCount,
  pushEnabled,
  syncState,
  onMarkRead,
  onMarkAllRead,
  onNavigateMenu,
  onRequestPush,
  onSyncNow,
  onSimulateUpdate,
}) => {
  const [filter, setFilter] = useState<FilterOption>('semua');

  const filtered = notifications.filter((n) => {
    if (filter === 'semua') return true;
    if (filter === 'belum') return !n.read;
    return n.category === filter;
  });

  const filters: Array<{id: FilterOption; label: string}> = [
    {id: 'semua', label: 'Semua'},
    {id: 'belum', label: `Belum Dibaca (${unreadCount})`},
    {id: 'penjualan', label: 'Penjualan'},
    {id: 'insentif', label: 'Insentif'},
    {id: 'inventori', label: 'Inventori'},
    {id: 'sistem', label: 'Sistem'},
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-4xl space-y-5 px-3.5 pb-28 pt-5 sm:px-6 lg:pb-12">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="a7-text-main font-display text-2xl font-bold">
            Pusat Notifikasi
          </h1>
          <p className="a7-text-mut text-sm">
            Pantau pembaruan data, anomali toko, dan update insentif terbaru
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSyncNow}
            className="a7-card inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition hover:brightness-95"
          >
            <RefreshCw className={`a7-accent h-4 w-4 ${syncState.syncing ? 'animate-spin' : ''}`} />
            <span>Cek Update Data</span>
          </button>

          <button
            type="button"
            onClick={onSimulateUpdate}
            className="a7-btn-primary inline-flex min-h-[44px] items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition"
          >
            <Sparkles className="h-4 w-4" />
            <span>Tes Update Baru</span>
          </button>
        </div>
      </div>

      {/* Push Permission & Live Sync Status Card */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="a7-card flex items-center justify-between gap-3 rounded-2xl border p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="a7-icon-0 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <BellRing className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="a7-text-main text-sm font-semibold">
                Notifikasi Perangkat
              </div>
              <div className="a7-text-mut truncate text-xs">
                {pushEnabled ? 'Aktif — muncul otomatis saat ada update' : 'Aktifkan izin notifikasi Android / Browser'}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onRequestPush}
            disabled={pushEnabled}
            className={`min-h-[40px] rounded-xl px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
              pushEnabled
                ? 'bg-emerald-500/15 text-emerald-500'
                : 'a7-btn-primary'
            }`}
          >
            {pushEnabled ? 'Aktif' : 'Aktifkan'}
          </button>
        </div>

        <div className="a7-card flex items-center justify-between gap-3 rounded-2xl border p-4">
          <div className="min-w-0">
            <div className="a7-text-main text-sm font-semibold">
              Status Sinkronisasi Data Area 7
            </div>
            <div className="a7-text-mut mt-0.5 text-xs tabular-nums">
              {syncState.mode === 'live'
                ? 'Live Spreadsheet Aktif'
                : syncState.reachable
                  ? 'Terhubung (Snapshot)'
                  : 'Cache Lokal'}{' '}
              · {syncState.menuCount} Menu · Hash {syncState.hash ?? 'memeriksa...'}
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="a7-card-soft inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition hover:brightness-95 whitespace-nowrap shrink-0"
            >
              <CheckCheck className="a7-accent h-3.5 w-3.5" />
              <span>Baca Semua</span>
            </button>
          )}
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div className="flex w-full max-w-full flex-wrap items-center gap-1.5">
        {filters.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`min-h-[36px] rounded-xl px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap ${
              filter === f.id
                ? 'a7-btn-primary'
                : 'a7-card a7-text-mut border hover:opacity-90'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Notifications List */}
      <div className="a7-card divide-y divide-[color:var(--a7-border)] rounded-2xl border">
        {filtered.length === 0 ? (
          <div className="a7-text-mut p-8 text-center text-sm">
            Tidak ada notifikasi pada kategori ini.
          </div>
        ) : (
          filtered.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onMarkRead(item.id);
                onNavigateMenu(item.targetMenu, item.storeId);
              }}
              className={`flex w-full items-start gap-3.5 p-4 text-left transition hover:bg-black/[0.03] first:rounded-t-2xl last:rounded-b-2xl dark:hover:bg-white/[0.04] ${
                !item.read ? 'bg-[color-mix(in_srgb,var(--a7-p1)_7%,transparent)]' : ''
              }`}
            >
              <div
                className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                  item.priority === 'high' ? 'a7-icon-2' : `a7-icon-${idx % 2}`
                }`}
              >
                {item.priority === 'high' ? (
                  <AlertTriangle className="h-5 w-5" />
                ) : (
                  <Bell className="h-5 w-5" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="a7-text-main text-sm font-bold">
                    {item.title}
                  </span>
                  {!item.read && (
                    <span className="a7-accent text-[11px] font-bold shrink-0">
                      Baru
                    </span>
                  )}
                </div>
                <p className="a7-text-mut mt-1 text-xs leading-relaxed">
                  {item.message}
                </p>
                <div className="a7-text-mut mt-2 flex items-center gap-2 text-[11px] opacity-80">
                  <span>{item.category.toUpperCase()}</span>
                  <span aria-hidden="true">·</span>
                  <span>{item.timestamp}</span>
                  {item.storeId && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>Toko {item.storeId}</span>
                    </>
                  )}
                </div>
              </div>

              <ChevronRight className="a7-text-mut mt-2 h-4 w-4 shrink-0" />
            </button>
          ))
        )}
      </div>
    </div>
  );
};
