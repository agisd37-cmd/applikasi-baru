import React, {useMemo, useState} from 'react';
import {ChevronRight, MapPin, Search} from 'lucide-react';
import {
  AREA7_STORES,
  MENU_CATALOG,
  formatRp,
  type MenuId,
  type StoreRecord,
} from '../data/area7Data';
import {MenuIcon} from './MenuIcons';

interface AllCategoriesViewProps {
  storePhotos?: Record<string, string>;
  liveRevision?: number;
  onNavigateMenu: (menu: MenuId) => void;
  onSelectStore: (store: StoreRecord) => void;
}

const GROUPS = [
  {id: 'Utama', label: 'Utama'},
  {id: 'Penjualan', label: 'Penjualan'},
  {id: 'Insentif & Tim', label: 'Insentif & Tim'},
  {id: 'Fokus & Detail', label: 'Fokus & Detail'},
  {id: 'Wilayah & Pasar', label: 'Wilayah & Pasar'},
  {id: 'Sistem', label: 'Sistem'},
] as const;

export const AllCategoriesView: React.FC<AllCategoriesViewProps> = ({
  storePhotos = {},
  liveRevision = 0,
  onNavigateMenu,
  onSelectStore,
}) => {
  const [storeFilter, setStoreFilter] = useState<'ALL' | 'M' | 'I'>('ALL');
  const [storeQuery, setStoreQuery] = useState('');

  const filteredStores = useMemo(() => {
    const q = storeQuery.trim().toLowerCase();
    return AREA7_STORES.filter((st) => {
      if (storeFilter !== 'ALL' && st.type !== storeFilter) return false;
      if (!q) return true;
      return (
        st.id.toLowerCase().includes(q) ||
        st.name.toLowerCase().includes(q) ||
        st.district.toLowerCase().includes(q) ||
        st.city.toLowerCase().includes(q)
      );
    });
  }, [storeFilter, storeQuery, liveRevision]);

  const mallCount = AREA7_STORES.filter((s) => s.type === 'M').length;
  const indCount = AREA7_STORES.filter((s) => s.type === 'I').length;

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6 px-3.5 pb-28 pt-5 sm:px-6 lg:pb-12">
      <div>
        <h1 className="a7-text-main font-display text-2xl font-bold">
          Semua Kategori &amp; Toko Area 7
        </h1>
        <p className="a7-text-mut text-sm">
          13 modul monitoring lengkap &amp; 16 toko aktif AZKO Area 7
        </p>
      </div>

      {/* Direktori 16 Toko Area 7 */}
      <div className="a7-card rounded-2xl border p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="a7-text-main font-display text-base font-bold">
              Daftar Toko Area 7 ({AREA7_STORES.length} Toko)
            </h2>
            <p className="a7-text-mut text-xs">
              Kode toko, tipe Mall/Independen, dan lokasi resmi AZKO Area 7
            </p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="a7-text-mut absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
            <input
              type="text"
              value={storeQuery}
              onChange={(e) => setStoreQuery(e.target.value)}
              placeholder="Cari kode (A310) atau nama toko..."
              className="a7-input min-h-[40px] w-full rounded-xl border pl-9 pr-3 text-xs"
            />
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-1.5 sm:flex sm:items-center">
          {[
            {id: 'ALL' as const, label: `Semua (${AREA7_STORES.length})`},
            {id: 'M' as const, label: `Mall · M (${mallCount})`},
            {id: 'I' as const, label: `Independen · I (${indCount})`},
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStoreFilter(tab.id)}
              className={`min-h-[38px] rounded-xl px-3.5 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                storeFilter === tab.id
                  ? 'a7-btn-primary'
                  : 'a7-card-soft a7-text-mut border hover:brightness-95'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {filteredStores.map((st) => {
            const ach = (st.salesMtd / st.targetMtd) * 100;
            const photo = storePhotos[`S:${st.id}`];
            return (
              <button
                key={st.id}
                type="button"
                onClick={() => onSelectStore(st)}
                className="a7-card-soft flex min-h-[72px] items-center justify-between gap-2.5 rounded-2xl border px-3.5 py-3 text-left transition active:scale-[0.98] hover:brightness-95"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  {photo ? (
                    <img
                      src={photo}
                      alt={st.name}
                      className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-black/10 dark:ring-white/15"
                    />
                  ) : (
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xs font-extrabold ${
                        st.type === 'M' ? 'a7-icon-0' : 'a7-icon-1'
                      }`}
                    >
                      {st.id}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="a7-text-main truncate text-xs font-bold">
                      {st.name}
                    </div>
                    <div className="a7-text-mut mt-0.5 flex items-center gap-1 truncate text-[11px]">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">
                        {st.district} · Tipe {st.type}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="pl-1 text-right tabular-nums shrink-0">
                  <div
                    className={`text-xs font-bold ${
                      ach >= 100 ? 'text-emerald-500' : 'text-amber-500'
                    }`}
                  >
                    {ach.toFixed(0)}%
                  </div>
                  <div className="a7-text-mut text-[10px]">{formatRp(st.salesMtd, 1)}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Android Menu List */}
      <div className="grid gap-5 md:grid-cols-2">
        {GROUPS.map((g, gIdx) => {
          const items = MENU_CATALOG.filter((m) => m.group === g.id);
          return (
            <div
              key={g.id}
              className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5"
            >
              <h2 className="a7-text-mut text-xs font-bold tracking-wider uppercase opacity-80">
                {g.label}
              </h2>
              <div className="mt-3 divide-y divide-[color:var(--a7-border)]">
                {items.map((item, iIdx) => {
                  const slot = (gIdx + iIdx) % 3;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigateMenu(item.id)}
                      className="flex min-h-[56px] w-full items-center gap-3.5 py-2.5 text-left transition hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
                    >
                      <span
                        className={`a7-icon-${slot} flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-sm`}
                      >
                        <MenuIcon id={item.id} className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="a7-text-main truncate text-sm font-bold">
                          {item.title}
                        </div>
                        <div className="a7-text-mut truncate text-xs">
                          {item.subtitle}
                        </div>
                      </div>
                      <ChevronRight className="a7-text-mut h-4 w-4 shrink-0" />
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
