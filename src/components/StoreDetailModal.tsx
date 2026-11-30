import React, {useState} from 'react';
import {ClipboardList, MapPin, Plus, Trash2, TrendingDown, TrendingUp, X} from 'lucide-react';
import {
  STRATEGY_NAMES,
  formatNumber,
  formatRp,
  type MenuId,
  type StoreRecord,
} from '../data/area7Data';
import type {VisitNote, VisitNoteStatus} from '../hooks/useVisitNotes';

interface StoreDetailModalProps {
  store: StoreRecord | null;
  storePhoto?: string;
  visitNotes?: VisitNote[];
  currentAuthor?: string;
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
  onClose: () => void;
  onNavigateMenu: (menu: MenuId, storeId?: string) => void;
}

const NEXT_STATUS: Record<VisitNoteStatus, VisitNoteStatus> = {
  Terjadwal: 'Proses',
  Proses: 'Selesai',
  Selesai: 'Terjadwal',
};

export const StoreDetailModal: React.FC<StoreDetailModalProps> = ({
  store,
  storePhoto,
  visitNotes = [],
  currentAuthor,
  onAddVisitNote,
  onUpdateNoteStatus,
  onDeleteVisitNote,
  onClose,
  onNavigateMenu,
}) => {
  const [noteText, setNoteText] = useState('');
  const [targetDate, setTargetDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [savingNote, setSavingNote] = useState(false);

  if (!store) return null;

  const storeNotes = visitNotes.filter((n) => n.storeId === store.id);

  const handleSaveNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddVisitNote || !noteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      const ok = await onAddVisitNote({
        storeId: store.id,
        storeName: store.name,
        note: noteText.trim(),
        status: 'Terjadwal',
        targetDate,
        author: currentAuthor,
      });
      if (ok) {
        setNoteText('');
      }
    } finally {
      setSavingNote(false);
    }
  };

  const ach = (store.salesMtd / store.targetMtd) * 100;
  const conv = (store.trx / store.traffic) * 100;
  const basket = store.salesMtd / store.trx;
  const gap = store.salesMtd - store.targetMtd;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="a7-card max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-400/40 sm:hidden" />

        <div className="a7-divider flex items-start justify-between gap-4 border-b pb-4">
          <div className="flex items-start gap-3 min-w-0">
            {storePhoto && (
              <img
                src={storePhoto}
                alt={store.name}
                className="h-14 w-14 shrink-0 rounded-2xl object-cover ring-1 ring-black/10 dark:ring-white/15"
              />
            )}
            <div className="min-w-0">
              <div className="a7-accent flex items-center gap-2 text-xs font-semibold">
                <span>{store.id}</span>
                <span aria-hidden="true">·</span>
                <span>Tipe {store.type === 'M' ? 'Mall (M)' : 'Independen (I)'}</span>
                <span aria-hidden="true">·</span>
                <span>Size {store.size}</span>
              </div>
              <h2 className="a7-text-main mt-0.5 font-display text-xl font-bold">
                AZKO {store.name}
              </h2>
              <div className="a7-text-mut mt-1 flex items-center gap-1.5 text-xs">
                <MapPin className="a7-accent h-3.5 w-3.5 shrink-0" />
                <span>
                  {store.address} · {store.district}, {store.city}
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="a7-text-mut flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Tutup rincian toko"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Hero KPIs */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="a7-tile-0 rounded-2xl border p-3.5">
            <div className="a7-accent text-[11px] font-semibold">
              Sales MTD
            </div>
            <div className="a7-text-main mt-1 font-display text-base font-bold tabular-nums">
              {formatRp(store.salesMtd, 1)}
            </div>
            <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
              Target {formatRp(store.targetMtd, 1)}
            </div>
          </div>

          <div className="a7-card-soft rounded-2xl border p-3.5">
            <div className="a7-text-mut text-[11px] font-medium">
              Capaian
            </div>
            <div
              className={`mt-1 font-display text-base font-bold tabular-nums ${
                ach >= 100 ? 'text-emerald-500' : 'text-amber-500'
              }`}
            >
              {ach.toFixed(1)}%
            </div>
            <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
              Gap {gap >= 0 ? '+' : ''}
              {formatRp(gap, 1)}
            </div>
          </div>

          <div className="a7-card-soft rounded-2xl border p-3.5">
            <div className="a7-text-mut text-[11px] font-medium">
              vs Last Year
            </div>
            <div
              className={`mt-1 flex items-center gap-1 font-display text-base font-bold tabular-nums ${
                store.lyGrowth >= 0 ? 'text-emerald-500' : 'text-rose-500'
              }`}
            >
              {store.lyGrowth >= 0 ? (
                <TrendingUp className="h-4 w-4" />
              ) : (
                <TrendingDown className="h-4 w-4" />
              )}
              <span>
                {store.lyGrowth >= 0 ? '+' : ''}
                {store.lyGrowth.toFixed(1)}%
              </span>
            </div>
            <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
              LW {store.lwGrowth >= 0 ? '+' : ''}
              {store.lwGrowth.toFixed(1)}%
            </div>
          </div>

          <div className="a7-card-soft rounded-2xl border p-3.5">
            <div className="a7-text-mut text-[11px] font-medium">
              Insentif & MOS
            </div>
            <div className="a7-text-main mt-1 font-display text-base font-bold tabular-nums">
              {formatRp(store.incentiveEst, 1)}
            </div>
            <div className="a7-text-mut mt-0.5 text-[11px] tabular-nums">
              MOS {store.mos.toFixed(1)} bln
            </div>
          </div>
        </div>

        {/* Traffic, Conv, Basket, UPT */}
        <div className="a7-card-soft mt-4 grid grid-cols-2 gap-3 rounded-2xl border p-4 text-xs sm:grid-cols-4">
          <div>
            <div className="a7-text-mut">Traffic</div>
            <div className="a7-text-main mt-0.5 font-bold tabular-nums">
              {formatNumber(store.traffic)} org
            </div>
          </div>
          <div>
            <div className="a7-text-mut">Conversion</div>
            <div className="a7-text-main mt-0.5 font-bold tabular-nums">
              {conv.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="a7-text-mut">Basket Size</div>
            <div className="a7-text-main mt-0.5 font-bold tabular-nums">
              Rp {formatNumber(Math.round(basket))}
            </div>
          </div>
          <div>
            <div className="a7-text-mut">UPT · AUR</div>
            <div className="a7-text-main mt-0.5 font-bold tabular-nums">
              {store.upt.toFixed(2)} · Rp {formatNumber(store.aur)}
            </div>
          </div>
        </div>

        {/* 3 Dunia & 5 Strategi */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main text-xs font-bold">
              Capaian Departemen 3 Dunia
            </h3>
            <div className="mt-2.5 space-y-2 text-xs tabular-nums">
              {[
                {label: 'Home Living', val: store.duniaHomeLivingAch},
                {label: 'Hobbies & Lifestyle', val: store.duniaHobbiesAch},
                {label: 'Home Improvement', val: store.duniaImprovementAch},
              ].map((d) => (
                <div key={d.label} className="flex items-center justify-between">
                  <span className="a7-text-mut">{d.label}</span>
                  <span className="a7-text-main font-bold">
                    {d.val.toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="a7-card-soft rounded-2xl border p-4">
            <h3 className="a7-text-main text-xs font-bold">
              Kontribusi 5 Strategi
            </h3>
            <div className="mt-2.5 space-y-2 text-xs tabular-nums">
              {STRATEGY_NAMES.map((name, idx) => (
                <div key={name} className="flex items-center justify-between">
                  <span className="a7-text-mut">{name}</span>
                  <span className="a7-text-main font-bold">
                    {store.stratPct[idx].toFixed(1)}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Catatan Kunjungan & Tindak Lanjut */}
        {onAddVisitNote && (
          <div className="a7-card-soft mt-4 rounded-2xl border p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="a7-text-main flex items-center gap-1.5 text-xs font-bold">
                <ClipboardList className="a7-accent h-4 w-4" />
                <span>Catatan Kunjungan &amp; Tindak Lanjut ({storeNotes.length})</span>
              </h3>
            </div>

            <form onSubmit={handleSaveNote} className="mt-2.5 space-y-2">
              <textarea
                rows={2}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder={`Tulis catatan follow-up untuk ${store.id} ${store.name}...`}
                className="a7-input w-full rounded-xl border px-3 py-2 text-xs"
              />
              <div className="flex flex-wrap items-center justify-between gap-2">
                <input
                  type="date"
                  value={targetDate}
                  onChange={(e) => setTargetDate(e.target.value)}
                  className="a7-input min-h-[36px] rounded-lg border px-2.5 py-1 text-xs"
                />
                <button
                  type="submit"
                  disabled={!noteText.trim() || savingNote}
                  className="a7-btn-primary inline-flex min-h-[36px] items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold disabled:opacity-50"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>{savingNote ? 'Menyimpan...' : 'Tambah Catatan'}</span>
                </button>
              </div>
            </form>

            {storeNotes.length > 0 && (
              <div className="mt-3 space-y-2">
                {storeNotes.map((item) => (
                  <div
                    key={item.id}
                    className="a7-card flex items-start justify-between gap-2 rounded-xl border p-3 text-xs"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onUpdateNoteStatus?.(item.id, NEXT_STATUS[item.status])}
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
                        <span className="a7-text-mut text-[10.5px]">
                          Target {item.targetDate} · {item.author}
                        </span>
                      </div>
                      <p className="a7-text-main mt-1 leading-relaxed">{item.note}</p>
                    </div>
                    {onDeleteVisitNote && (
                      <button
                        type="button"
                        onClick={() => onDeleteVisitNote(item.id)}
                        className="a7-text-mut flex h-7 w-7 shrink-0 items-center justify-center rounded-lg hover:bg-rose-500/10 hover:text-rose-500"
                        aria-label="Hapus catatan"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => {
              onNavigateMenu('sales', store.id);
              onClose();
            }}
            className="a7-btn-primary min-h-[44px] flex-1 rounded-xl px-4 py-2.5 text-xs font-semibold whitespace-nowrap"
          >
            Buka Sales Toko Ini
          </button>
          <button
            type="button"
            onClick={() => {
              onNavigateMenu('inv', store.id);
              onClose();
            }}
            className="a7-card-soft min-h-[44px] flex-1 rounded-xl border px-4 py-2.5 text-xs font-semibold hover:brightness-95 whitespace-nowrap"
          >
            Cek Inventori Toko
          </button>
        </div>
      </div>
    </div>
  );
};
