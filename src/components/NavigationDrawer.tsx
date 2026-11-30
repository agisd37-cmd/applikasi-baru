import React from 'react';
import {LayoutGrid, LogOut, ShieldCheck, X} from 'lucide-react';
import {MENU_CATALOG, type MenuId} from '../data/area7Data';
import {MenuIcon} from './MenuIcons';

interface NavigationDrawerProps {
  open: boolean;
  activeMenu: MenuId | 'home' | 'notifications' | 'categories';
  unreadCount?: number;
  userName?: string;
  roleLabel?: string;
  onLogout?: () => void;
  onClose: () => void;
  onSelectHome: () => void;
  onSelectCategories?: () => void;
  onSelectNotifications?: () => void;
  onSelectMenu: (menu: MenuId) => void;
}

const GROUP_ORDER = [
  'Utama',
  'Penjualan',
  'Insentif & Tim',
  'Fokus & Detail',
  'Wilayah & Pasar',
  'Sistem',
] as const;

export const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  open,
  activeMenu,
  unreadCount = 0,
  userName,
  roleLabel,
  onLogout,
  onClose,
  onSelectHome,
  onSelectCategories,
  onSelectNotifications,
  onSelectMenu,
}) => {
  const renderNavList = (isMobile: boolean) => (
    <div className={`flex h-full flex-col ${isMobile ? 'pt-safe pb-safe' : ''}`}>
      <div className="a7-divider flex items-center justify-between gap-3 border-b px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <img
            src="/assets/aistudio/MONITOR_SID_20261129_014002_0000_06116649.png"
            alt="Logo Area 7"
            className="h-10 w-10 rounded-xl object-cover shadow-sm ring-1 ring-black/10 dark:ring-white/15 shrink-0"
          />
          <div className="min-w-0">
            <div className="a7-text-main font-display truncate text-base font-bold">
              Monitoring Area 7
            </div>
            <div className="a7-text-mut truncate text-xs">
              AZKO Portal
            </div>
          </div>
        </div>
        {isMobile && (
          <button
            type="button"
            onClick={onClose}
            className="a7-text-mut flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Tutup menu"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => {
              onSelectHome();
              onClose();
            }}
            className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition ${
              activeMenu === 'home'
                ? 'a7-btn-primary'
                : 'a7-text-main hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <LayoutGrid className="h-4 w-4 shrink-0" />
            <span className="truncate">Home Quick Access</span>
          </button>

          {onSelectCategories && (
            <button
              type="button"
              onClick={() => {
                onSelectCategories();
                onClose();
              }}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                activeMenu === 'categories'
                  ? 'a7-btn-soft border font-semibold'
                  : 'a7-text-mut hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <span className="truncate">Daftar Toko &amp; Kategori (16)</span>
            </button>
          )}

          {onSelectNotifications && (
            <button
              type="button"
              onClick={() => {
                onSelectNotifications();
                onClose();
              }}
              className={`flex min-h-[44px] w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                activeMenu === 'notifications'
                  ? 'a7-btn-soft border font-semibold'
                  : 'a7-text-mut hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              <span className="truncate">Notifikasi Update</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          )}
        </div>

        {GROUP_ORDER.map((group) => {
          const items = MENU_CATALOG.filter((m) => m.group === group);
          return (
            <div key={group}>
              <div className="a7-text-mut px-3 pb-1.5 text-[11px] font-bold tracking-wider uppercase opacity-75">
                {group}
              </div>
              <div className="space-y-1">
                {items.map((item, idx) => {
                  const isActive = activeMenu === item.id;
                  const slot = idx % 3;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectMenu(item.id);
                        onClose();
                      }}
                      className={`flex min-h-[44px] w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                        isActive
                          ? 'a7-btn-soft border font-semibold'
                          : 'a7-text-main hover:bg-black/5 dark:hover:bg-white/5'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                          isActive ? `a7-icon-${slot}` : `a7-tile-${slot} a7-tile-accent-${slot}`
                        }`}
                      >
                        <MenuIcon id={item.id} className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate">{item.title}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      <div className="a7-divider space-y-2.5 border-t px-4 py-3">
        {userName && onLogout && (
          <div className="a7-card-soft flex items-center justify-between gap-2 rounded-xl border px-3 py-2">
            <div className="min-w-0">
              <div className="a7-text-main flex items-center gap-1.5 truncate text-xs font-bold">
                <ShieldCheck className="a7-accent h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{userName}</span>
              </div>
              {roleLabel && (
                <div className="a7-text-mut truncate text-[10px] font-medium">
                  {roleLabel}
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-rose-500/10 px-2.5 py-1 text-[11px] font-bold text-rose-500 transition hover:bg-rose-500/20"
              aria-label="Keluar dari akun"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>Keluar</span>
            </button>
          </div>
        )}
        <div className="a7-text-mut flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-medium">
          <span>AZKO Area 7</span>
          <span>Made By Agis.d copyright 2026</span>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar */}
      <aside className="a7-sidebar no-print hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-68 lg:flex-col lg:border-r">
        {renderNavList(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {open && (
        <div
          className="no-print fixed inset-0 z-50 flex bg-slate-950/55 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        >
          <aside
            className="a7-sidebar h-full w-80 max-w-[85vw] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderNavList(true)}
          </aside>
        </div>
      )}
    </>
  );
};
