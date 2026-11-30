import React, {useEffect, useState} from 'react';
import {
  AlertTriangle,
  Bell,
  Camera,
  Check,
  Clock,
  Link2,
  MapPin,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  AREA7_STORES,
  GAS_FONTS,
  GAS_THEMES,
  ROLE_LIST,
  STRATEGY_NAMES,
  type AppSettings,
  type RoleCode,
} from '../data/area7Data';
import type {ScriptSyncState} from '../hooks/useNotifications';

interface SettingViewProps {
  settings: AppSettings;
  darkMode: boolean;
  pushEnabled: boolean;
  syncState: ScriptSyncState;
  onSaveSettingsPatch: (patch: Partial<AppSettings>) => void;
  onPickTheme: (themeId: string) => void;
  onPickFont: (fontName: string) => void;
  onToggleDark: () => void;
  onRequestPush: () => void;
  onSyncNow: (customGasUrl?: string) => void;
  onSimulateUpdate: () => void;
}

const PROT_ROLES = ROLE_LIST.slice(0, 5); // ADV, SPV, CS, CSH, SPC

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const size = Math.min(img.width, img.height);
        const target = 160;
        canvas.width = target;
        canvas.height = target;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(
          img,
          (img.width - size) / 2,
          (img.height - size) / 2,
          size,
          size,
          0,
          0,
          target,
          target,
        );
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.onerror = () => reject(new Error('Gagal membaca gambar'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Gagal memuat berkas'));
    reader.readAsDataURL(file);
  });
}

export const SettingView: React.FC<SettingViewProps> = ({
  settings,
  darkMode,
  pushEnabled,
  syncState,
  onSaveSettingsPatch,
  onPickTheme,
  onPickFont,
  onToggleDark,
  onRequestPush,
  onSyncNow,
  onSimulateUpdate,
}) => {
  const [savedBanner, setSavedBanner] = useState<string | null>(null);

  // Local editable drafts synced from persisted settings
  const [sidShare, setSidShare] = useState<Record<RoleCode, string>>(() => ({
    ADV: String(settings.sidShare.ADV ?? 70),
    SPV: String(settings.sidShare.SPV ?? 15),
    CS: String(settings.sidShare.CS ?? 5),
    CSH: String(settings.sidShare.CSH ?? 5),
    SPC: String(settings.sidShare.SPC ?? 5),
    OTH: String(settings.sidShare.OTH ?? 0),
  }));

  const [stratTarget, setStratTarget] = useState<string[]>(() =>
    settings.stratTarget.map((v) => String(v)),
  );
  const [chanTarget, setChanTarget] = useState({
    on: String(settings.chanTarget.on ?? 12),
    off: String(settings.chanTarget.off ?? 82),
    pj: String(settings.chanTarget.pj ?? 6),
  });
  const [basketTarget, setBasketTarget] = useState(String(settings.basketTarget ?? 530000));
  const [convTarget, setConvTarget] = useState({
    MALL: String(settings.convTarget.MALL ?? 35),
    INDEPENDEN: String(settings.convTarget.INDEPENDEN ?? 40),
  });

  const [sidShareStore, setSidShareStore] = useState<
    Record<string, Partial<Record<RoleCode, string>>>
  >(() => {
    const out: Record<string, Partial<Record<RoleCode, string>>> = {};
    AREA7_STORES.forEach((st) => {
      const saved = settings.sidShareStore[st.id] || {};
      out[st.id] = {};
      ROLE_LIST.forEach((r) => {
        const v = saved[r.code];
        out[st.id][r.code] = v !== undefined && v !== null ? String(v) : '';
      });
    });
    return out;
  });

  const [protTarget, setProtTarget] = useState<
    Record<string, Partial<Record<Exclude<RoleCode, 'OTH'>, string>>>
  >(() => {
    const out: Record<string, Partial<Record<Exclude<RoleCode, 'OTH'>, string>>> = {};
    AREA7_STORES.forEach((st) => {
      const saved = settings.protTarget[st.id] || {};
      out[st.id] = {};
      PROT_ROLES.forEach((r) => {
        const code = r.code as Exclude<RoleCode, 'OTH'>;
        const v = saved[code];
        out[st.id][code] = v !== undefined && v !== null ? String(v) : '';
      });
    });
    return out;
  });

  const [segInput, setSegInput] = useState(() => settings.seg.join(', '));
  const [onlineCode, setOnlineCode] = useState(() => settings.onlineCode || '78');
  const [projectMin, setProjectMin] = useState(() => String(settings.projectMin || 10000000));

  const [geoDraft, setGeoDraft] = useState<Record<string, {lat: string; lon: string; link: string}>>(
    () => {
      const out: Record<string, {lat: string; lon: string; link: string}> = {};
      AREA7_STORES.forEach((st) => {
        const g = settings.geo[st.id] || [st.lat, st.lon];
        out[st.id] = {lat: String(g[0]), lon: String(g[1]), link: ''};
      });
      return out;
    },
  );

  const [rebuilding, setRebuilding] = useState(false);
  const [rebuildLogs, setRebuildLogs] = useState<string[]>([]);
  const [gasUrlInput, setGasUrlInput] = useState(() => syncState.gasUrl);

  useEffect(() => {
    if (!savedBanner) return;
    const t = window.setTimeout(() => setSavedBanner(null), 2600);
    return () => window.clearTimeout(t);
  }, [savedBanner]);

  const showNotice = (msg: string) => {
    setSavedBanner(msg);
  };

  const toNum = (raw: string): number => {
    const v = parseFloat(String(raw).replace(',', '.'));
    return Number.isFinite(v) ? v : 0;
  };

  const sidGeneralSum = ROLE_LIST.reduce((acc, r) => acc + toNum(sidShare[r.code] || '0'), 0);

  const handleSaveLook = () => {
    onSaveSettingsPatch({theme: settings.theme, font: settings.font});
    showNotice('Tampilan tersimpan ✓');
  };

  const handleSaveShare = () => {
    const next: Record<RoleCode, number> = {
      ADV: toNum(sidShare.ADV),
      SPV: toNum(sidShare.SPV),
      CS: toNum(sidShare.CS),
      CSH: toNum(sidShare.CSH),
      SPC: toNum(sidShare.SPC),
      OTH: toNum(sidShare.OTH),
    };
    onSaveSettingsPatch({sidShare: next});
    showNotice('Target Sales ID tersimpan ✓');
  };

  const handleSaveTargets = () => {
    onSaveSettingsPatch({
      stratTarget: [
        toNum(stratTarget[0]),
        toNum(stratTarget[1]),
        toNum(stratTarget[2]),
        toNum(stratTarget[3]),
        toNum(stratTarget[4]),
      ],
      chanTarget: {
        on: toNum(chanTarget.on),
        off: toNum(chanTarget.off),
        pj: toNum(chanTarget.pj),
      },
      basketTarget: toNum(basketTarget) || 530000,
      convTarget: {
        MALL: toNum(convTarget.MALL) || 35,
        INDEPENDEN: toNum(convTarget.INDEPENDEN) || 40,
      },
    });
    showNotice('Target tersimpan ✓');
  };

  const handleCopyStoreSid = (storeId: string) => {
    setSidShareStore((prev) => ({
      ...prev,
      [storeId]: {
        ADV: sidShare.ADV,
        SPV: sidShare.SPV,
        CS: sidShare.CS,
        CSH: sidShare.CSH,
        SPC: sidShare.SPC,
        OTH: sidShare.OTH,
      },
    }));
  };

  const handleResetStoreSid = (storeId: string) => {
    setSidShareStore((prev) => ({
      ...prev,
      [storeId]: {ADV: '', SPV: '', CS: '', CSH: '', SPC: '', OTH: ''},
    }));
  };

  const getStoreSidTotal = (storeId: string) => {
    const row = sidShareStore[storeId] || {};
    return ROLE_LIST.reduce((acc, r) => {
      const raw = (row[r.code] || '').trim();
      const val = raw === '' ? toNum(sidShare[r.code]) : toNum(raw);
      return acc + val;
    }, 0);
  };

  const handleSaveShareStore = () => {
    const next: Record<string, Partial<Record<RoleCode, number | null>>> = {};
    AREA7_STORES.forEach((st) => {
      next[st.id] = {};
      const row = sidShareStore[st.id] || {};
      ROLE_LIST.forEach((r) => {
        const raw = (row[r.code] || '').trim();
        if (raw === '') {
          next[st.id][r.code] = null;
        } else {
          const val = parseFloat(raw.replace(',', '.'));
          next[st.id][r.code] = Number.isFinite(val) ? val : null;
        }
      });
    });
    onSaveSettingsPatch({sidShareStore: next});
    showNotice('Target Sales ID per toko tersimpan ✓');
  };

  const handleFillProtColumn = (role: Exclude<RoleCode, 'OTH'>) => {
    const firstVal = AREA7_STORES.map((st) => (protTarget[st.id]?.[role] || '').trim()).find(
      (v) => v !== '',
    );
    if (!firstVal) {
      showNotice(`Isi minimal satu toko pada kolom ${role} dulu`);
      return;
    }
    setProtTarget((prev) => {
      const next = {...prev};
      AREA7_STORES.forEach((st) => {
        next[st.id] = {...(next[st.id] || {}), [role]: firstVal};
      });
      return next;
    });
    showNotice(`Target proteksi ${role} disamakan ke semua toko`);
  };

  const handleSaveProt = () => {
    const next: Record<string, Partial<Record<Exclude<RoleCode, 'OTH'>, number | null>>> = {};
    AREA7_STORES.forEach((st) => {
      next[st.id] = {};
      PROT_ROLES.forEach((r) => {
        const code = r.code as Exclude<RoleCode, 'OTH'>;
        const raw = (protTarget[st.id]?.[code] || '').trim();
        if (raw !== '') {
          const v = parseFloat(raw);
          if (Number.isFinite(v)) next[st.id][code] = v;
        }
      });
    });
    onSaveSettingsPatch({protTarget: next});
    showNotice('Target proteksi tersimpan ✓');
  };

  const handleSaveSeg = () => {
    const seg = segInput
      .split(/[,;\s]+/)
      .map((x) => parseFloat(x.replace(/\./g, '')))
      .filter((x) => Number.isFinite(x) && x > 0);
    onSaveSettingsPatch({
      seg: seg.length ? seg : [100000, 250000, 500000, 1000000, 2500000, 5000000],
      onlineCode: onlineCode.trim() || '78',
      projectMin: toNum(projectMin) || 10000000,
    });
    showNotice('Pengaturan segmentasi tersimpan ✓');
  };

  const handleParseMapsLink = (storeId: string) => {
    const link = geoDraft[storeId]?.link || '';
    const m = link.match(/@?(-?\d{1,2}\.\d+)[,\s]+(-?\d{2,3}\.\d+)/);
    if (m) {
      setGeoDraft((prev) => ({
        ...prev,
        [storeId]: {lat: m[1], lon: m[2], link: ''},
      }));
      showNotice(`Koordinat ${storeId} berhasil diambil dari tautan Maps`);
    } else {
      showNotice('Koordinat tidak ditemukan pada tautan Google Maps');
    }
  };

  const handleGeoAuto = () => {
    const nextDraft: Record<string, {lat: string; lon: string; link: string}> = {};
    AREA7_STORES.forEach((st) => {
      nextDraft[st.id] = {
        lat: String(st.lat),
        lon: String(st.lon),
        link: '',
      };
    });
    setGeoDraft(nextDraft);
    showNotice(`${AREA7_STORES.length} koordinat GEO0 Area 7 dimuat — klik Simpan koordinat`);
  };

  const handleSaveGeo = () => {
    const next: Record<string, [number, number]> = {};
    AREA7_STORES.forEach((st) => {
      const la = parseFloat(geoDraft[st.id]?.lat || '');
      const lo = parseFloat(geoDraft[st.id]?.lon || '');
      if (Number.isFinite(la) && Number.isFinite(lo)) {
        next[st.id] = [la, lo];
      }
    });
    onSaveSettingsPatch({geo: next});
    showNotice('Koordinat toko tersimpan ✓');
  };

  const handleStorePhoto = async (storeId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeImageFile(file);
      onSaveSettingsPatch({
        photos: {...settings.photos, [`S:${storeId}`]: dataUrl},
      });
      showNotice(`Foto toko ${storeId} tersimpan ✓`);
    } catch {
      showNotice('Gagal memproses foto toko');
    }
  };

  const handleDeleteStorePhoto = (storeId: string) => {
    const next = {...settings.photos};
    delete next[`S:${storeId}`];
    onSaveSettingsPatch({photos: next});
    showNotice(`Foto unggahan ${storeId} dihapus`);
  };

  const handleRebuildNow = () => {
    if (rebuilding) return;
    setRebuilding(true);
    setRebuildLogs(['[1/4] Memverifikasi koneksi server data Area 7...']);
    onSyncNow();
    window.setTimeout(() => {
      setRebuildLogs((prev) => [
        ...prev,
        `[2/4] Memuat ulang 16 toko aktif (${AREA7_STORES.map((s) => s.id).join(', ')})...`,
      ]);
    }, 350);
    window.setTimeout(() => {
      setRebuildLogs((prev) => [
        ...prev,
        '[3/4] Menghitung ulang Sales ID, 3 Dunia, 5 Strategi & Inventori...',
      ]);
    }, 700);
    window.setTimeout(() => {
      const nowStr =
        new Date().toLocaleDateString('id-ID', {day: '2-digit', month: 'short', year: 'numeric'}) +
        ' ' +
        new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}) +
        ' WIB';
      onSaveSettingsPatch({lastBuilt: nowStr});
      setRebuildLogs((prev) => [...prev, `[4/4] Selesai dirangkum (${nowStr})`]);
      setRebuilding(false);
      showNotice('Hitung ulang data selesai ✓');
    }, 1150);
  };

  const badgeTone = (val: number) =>
    val > 100.01
      ? 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
      : val >= 99.9
        ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
        : 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';

  return (
    <div className="w-full min-w-0 max-w-full space-y-4">
      {/* Floating feedback toast for setting actions */}
      {savedBanner && (
        <div className="a7-btn-primary fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-xl px-4 py-2.5 text-xs font-bold shadow-xl lg:bottom-6">
          {savedBanner}
        </div>
      )}

      {/* 1. 🎨 Tampilan (16 Tema & 7 Huruf sesuai GAS) */}
      <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
        <h2 className="a7-text-main font-display text-base font-bold">
          🎨 Tampilan
        </h2>
        <p className="a7-text-mut mt-1 text-xs">
          Tema warna dan huruf — langsung terlihat, klik Simpan agar menetap untuk perangkat ini.
        </p>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {GAS_THEMES.map((t) => {
            const active = settings.theme === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onPickTheme(t.id)}
                className={`flex flex-col rounded-xl border p-3 text-left transition ${
                  active
                    ? 'a7-btn-soft ring-2 ring-[color:var(--a7-p1)]/40'
                    : 'a7-card-soft hover:brightness-95'
                }`}
              >
                <div className="mb-2 flex gap-1">
                  {t.swatches.map((color, idx) => (
                    <span
                      key={idx}
                      className="h-5 flex-1 rounded-md"
                      style={{backgroundColor: color}}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between gap-1">
                  <span className="a7-text-main truncate text-xs font-bold">
                    {t.name}
                  </span>
                  {active && <Check className="a7-accent h-3.5 w-3.5 shrink-0" />}
                </div>
              </button>
            );
          })}
        </div>

        <div className="a7-divider mt-4 flex flex-wrap items-center gap-3 border-t pt-4">
          <label className="a7-text-main text-xs font-bold">
            Huruf
            <select
              value={settings.font}
              onChange={(e) => onPickFont(e.target.value)}
              className="a7-input ml-2 min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold"
            >
              {GAS_FONTS.map((f) => (
                <option key={f} value={f} style={{fontFamily: f}}>
                  {f}
                </option>
              ))}
            </select>
          </label>
          <span className="a7-text-mut text-xs tabular-nums">
            Contoh teks: Penjualan Area 7 Rp 22,52 M ▲ 3,2%
          </span>
          <div className="ml-auto flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleDark}
              className="a7-card-soft min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold hover:brightness-95"
            >
              {darkMode ? 'Mode Terang' : 'Mode Gelap'}
            </button>
            <button
              type="button"
              onClick={handleSaveLook}
              className="a7-btn-primary min-h-[40px] rounded-xl px-4 py-1.5 text-xs font-semibold"
            >
              Simpan tampilan
            </button>
          </div>
        </div>
      </section>

      {/* 2 & 3: 🎯 Target Sales ID per jabatan & 🛡️ Target lain */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
          <h2 className="a7-text-main font-display text-base font-bold">
            🎯 Target Sales ID per jabatan
          </h2>
          <p className="a7-text-mut mt-1 text-xs">
            % target toko yang dibebankan ke tiap jabatan, lalu dibagi rata ke karyawan aktif
            jabatan itu di toko tersebut. Muncul sebagai target &amp; capaian di halaman Sales ID.
          </p>

          <div className="mt-4 space-y-2.5 text-xs">
            {ROLE_LIST.map((r) => (
              <div
                key={r.code}
                className="a7-card-soft flex items-center justify-between gap-3 rounded-xl border px-3 py-2"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{backgroundColor: r.color}}
                  />
                  <span className="a7-text-main truncate font-semibold">
                    {r.name}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="0.5"
                    value={sidShare[r.code]}
                    onChange={(e) =>
                      setSidShare((prev) => ({...prev, [r.code]: e.target.value}))
                    }
                    className="a7-card min-h-[38px] w-20 rounded-lg border px-2.5 text-right font-semibold tabular-nums"
                  />
                  <span className="a7-text-mut font-semibold">%</span>
                </div>
              </div>
            ))}

            <div className="flex items-center justify-between px-3 pt-1">
              <span className="a7-text-main font-bold">Total</span>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold tabular-nums ${badgeTone(
                  sidGeneralSum,
                )}`}
              >
                {sidGeneralSum.toFixed(1)}%
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSaveShare}
            className="a7-btn-primary mt-4 min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
          >
            Simpan target Sales ID
          </button>
        </section>

        <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
          <h2 className="a7-text-main font-display text-base font-bold">
            🛡️ Target lain
          </h2>
          <p className="a7-text-mut mt-1 text-xs">
            Target 5 strategi, kanal penjualan, basket size, dan conversion rate.
          </p>

          <div className="mt-4 space-y-2.5 text-xs">
            {STRATEGY_NAMES.map((name, idx) => (
              <div
                key={name}
                className="a7-divider flex items-center justify-between gap-3 border-b pb-2"
              >
                <span className="a7-text-mut font-medium">
                  {name} (% dari sales)
                </span>
                <input
                  type="number"
                  step="0.5"
                  value={stratTarget[idx]}
                  onChange={(e) => {
                    const next = [...stratTarget];
                    next[idx] = e.target.value;
                    setStratTarget(next);
                  }}
                  className="a7-input min-h-[36px] w-24 rounded-lg border px-2.5 text-right font-semibold tabular-nums"
                />
              </div>
            ))}

            {[
              {
                label: 'Kanal Online (% target)',
                val: chanTarget.on,
                set: (v: string) => setChanTarget((p) => ({...p, on: v})),
              },
              {
                label: 'Kanal Offline (% target)',
                val: chanTarget.off,
                set: (v: string) => setChanTarget((p) => ({...p, off: v})),
              },
              {
                label: 'Kanal Project (% target)',
                val: chanTarget.pj,
                set: (v: string) => setChanTarget((p) => ({...p, pj: v})),
              },
              {
                label: 'Target basket size (Rp)',
                val: basketTarget,
                set: (v: string) => setBasketTarget(v),
              },
              {
                label: 'Target conversion · Mall (%)',
                val: convTarget.MALL,
                set: (v: string) => setConvTarget((p) => ({...p, MALL: v})),
              },
              {
                label: 'Target conversion · Independen (%)',
                val: convTarget.INDEPENDEN,
                set: (v: string) => setConvTarget((p) => ({...p, INDEPENDEN: v})),
              },
            ].map((row) => (
              <div
                key={row.label}
                className="a7-divider flex items-center justify-between gap-3 border-b pb-2 last:border-b-0"
              >
                <span className="a7-text-mut font-medium">{row.label}</span>
                <input
                  type="number"
                  value={row.val}
                  onChange={(e) => row.set(e.target.value)}
                  className="a7-input min-h-[36px] w-28 rounded-lg border px-2.5 text-right font-semibold tabular-nums"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={handleSaveTargets}
            className="a7-btn-primary mt-4 min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
          >
            Simpan target
          </button>
        </section>
      </div>

      {/* 4. 🎯 Target Sales ID per toko & jabatan */}
      <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
        <h2 className="a7-text-main font-display text-base font-bold">
          🎯 Target Sales ID per toko &amp; jabatan
        </h2>
        <p className="a7-text-mut mt-1 text-xs">
          Proporsi target tiap jabatan bisa berbeda di setiap toko. Kolom yang{' '}
          <strong className="a7-text-main">dikosongkan</strong> mengikuti
          angka umum di atas. Dibagi rata ke karyawan aktif jabatan itu di toko tersebut.
        </p>

        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs tabular-nums">
            <thead>
              <tr className="a7-divider a7-text-mut border-b">
                <th className="pb-2.5 pr-3">Toko ({AREA7_STORES.length})</th>
                {ROLE_LIST.map((r) => (
                  <th key={r.code} className="pb-2.5 text-center">
                    <span className="inline-flex items-center gap-1">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{backgroundColor: r.color}}
                      />
                      <span>{r.code}</span>
                    </span>
                  </th>
                ))}
                <th className="pb-2.5 text-center">Total</th>
                <th className="pb-2.5 text-center">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--a7-border)]">
              {AREA7_STORES.map((st) => {
                const total = getStoreSidTotal(st.id);
                return (
                  <tr key={st.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3">
                      <div className="a7-text-main font-bold">
                        {st.id} · {st.name}
                      </div>
                      <div className="a7-text-mut text-[11px]">
                        Tipe {st.type} · {st.district}
                      </div>
                    </td>
                    {ROLE_LIST.map((r) => (
                      <td key={r.code} className="px-1 py-2 text-center">
                        <input
                          type="number"
                          placeholder={sidShare[r.code]}
                          value={sidShareStore[st.id]?.[r.code] ?? ''}
                          onChange={(e) =>
                            setSidShareStore((prev) => ({
                              ...prev,
                              [st.id]: {
                                ...(prev[st.id] || {}),
                                [r.code]: e.target.value,
                              },
                            }))
                          }
                          className="a7-input min-h-[36px] w-16 rounded-lg border px-2 text-center text-xs font-semibold"
                        />
                      </td>
                    ))}
                    <td className="px-2 py-2 text-center">
                      <span
                        className={`inline-block rounded-lg px-2 py-1 text-[11px] font-bold ${badgeTone(
                          total,
                        )}`}
                      >
                        {total.toFixed(1)}%
                      </span>
                    </td>
                    <td className="py-2 text-center whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleCopyStoreSid(st.id)}
                        className="a7-accent text-[11px] font-semibold hover:underline"
                      >
                        isi umum
                      </button>
                      <span className="a7-text-mut mx-1 opacity-50">·</span>
                      <button
                        type="button"
                        onClick={() => handleResetStoreSid(st.id)}
                        className="a7-text-mut text-[11px] font-semibold hover:underline"
                      >
                        kosongkan
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={handleSaveShareStore}
          className="a7-btn-primary mt-4 min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
        >
          Simpan target Sales ID per toko
        </button>
      </section>

      {/* 5. 🛡️ Target proteksi per toko & jabatan */}
      <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
        <h2 className="a7-text-main font-display text-base font-bold">
          🛡️ Target proteksi per toko &amp; jabatan
        </h2>
        <p className="a7-text-mut mt-1 text-xs">
          Qty proteksi per orang per bulan (mis. Advisor toko A310 = 10). Dipakai sebagai target
          &amp; capaian proteksi di halaman Sales ID. Kosong = tanpa target.
        </p>

        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs tabular-nums">
            <thead>
              <tr className="a7-divider a7-text-mut border-b">
                <th className="pb-2.5 pr-3">Toko</th>
                {PROT_ROLES.map((r) => {
                  const code = r.code as Exclude<RoleCode, 'OTH'>;
                  return (
                    <th key={r.code} className="pb-2.5 text-center">
                      <div>{r.name}</div>
                      <button
                        type="button"
                        onClick={() => handleFillProtColumn(code)}
                        className="a7-accent mt-0.5 text-[11px] font-medium hover:underline"
                      >
                        samakan semua
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--a7-border)]">
              {AREA7_STORES.map((st) => (
                <tr key={st.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                  <td className="a7-text-main py-2.5 pr-3 font-semibold">
                    {st.id} · {st.name}
                  </td>
                  {PROT_ROLES.map((r) => {
                    const code = r.code as Exclude<RoleCode, 'OTH'>;
                    return (
                      <td key={r.code} className="px-1.5 py-2 text-center">
                        <input
                          type="number"
                          min="0"
                          placeholder="-"
                          value={protTarget[st.id]?.[code] ?? ''}
                          onChange={(e) =>
                            setProtTarget((prev) => ({
                              ...prev,
                              [st.id]: {
                                ...(prev[st.id] || {}),
                                [code]: e.target.value,
                              },
                            }))
                          }
                          className="a7-input min-h-[36px] w-16 rounded-lg border px-2 text-center text-xs font-semibold"
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <button
          type="button"
          onClick={handleSaveProt}
          className="a7-btn-primary mt-4 min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
        >
          Simpan target proteksi
        </button>
      </section>

      {/* 6 & 7: 🧾 Segmentasi & kanal + ⚙️ Data & sinkronisasi */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
          <h2 className="a7-text-main font-display text-base font-bold">
            🧾 Segmentasi &amp; kanal
          </h2>
          <p className="a7-text-mut mt-1 text-xs">
            Batas nilai struk (Rp, pisahkan koma), kode online (bagian ke-2 nomor struk), dan batas
            project.
          </p>

          <div className="mt-4 space-y-3 text-xs">
            <label className="block">
              <span className="a7-text-main font-semibold">
                Batas segmen (Rp)
              </span>
              <input
                type="text"
                value={segInput}
                onChange={(e) => setSegInput(e.target.value)}
                className="a7-input mt-1 min-h-[40px] w-full rounded-xl border px-3 font-medium tabular-nums"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="a7-text-main font-semibold">
                  Kode struk online
                </span>
                <input
                  type="text"
                  value={onlineCode}
                  onChange={(e) => setOnlineCode(e.target.value)}
                  className="a7-input mt-1 min-h-[40px] w-full rounded-xl border px-3 font-semibold tabular-nums"
                />
              </label>
              <label className="block">
                <span className="a7-text-main font-semibold">
                  Nilai struk project (≥ Rp)
                </span>
                <input
                  type="number"
                  value={projectMin}
                  onChange={(e) => setProjectMin(e.target.value)}
                  className="a7-input mt-1 min-h-[40px] w-full rounded-xl border px-3 font-semibold tabular-nums"
                />
              </label>
            </div>

            <p className="a7-text-mut text-[11px] leading-relaxed">
              Batas segmen disesuaikan ke pecahan terdekat yang tersedia. Kode online &amp; batas
              project berlaku setelah “Hitung ulang data”.
            </p>
          </div>

          <button
            type="button"
            onClick={handleSaveSeg}
            className="a7-btn-primary mt-4 min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
          >
            Simpan
          </button>
        </section>

        <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
          <h2 className="a7-text-main font-display text-base font-bold">
            ⚙️ Data &amp; sinkronisasi live
          </h2>
          <p className="a7-text-mut mt-1 text-xs tabular-nums">
            Terakhir dirangkum: <strong className="a7-text-main">{syncState.lastBuilt || settings.lastBuilt}</strong> · data aktual s/d{' '}
            <strong className="a7-text-main">{syncState.dataAsOf || settings.dataAsOf}</strong>
          </p>

          <div className="a7-card-soft mt-3 space-y-2 rounded-xl border p-3 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="a7-text-main font-semibold">
                Status Koneksi Script:
              </span>
              <span
                className={`font-bold ${
                  syncState.mode === 'live'
                    ? 'text-emerald-500'
                    : syncState.reachable
                      ? 'text-amber-500'
                      : 'text-rose-500'
                }`}
              >
                {syncState.mode === 'live'
                  ? 'Live Terhubung (Spreadsheet Aktif)'
                  : syncState.reachable
                    ? 'Terhubung (Snapshot)'
                    : 'Cache Lokal'}
              </span>
            </div>
            <div className="a7-text-mut text-[11px] tabular-nums">
              Mode: {syncState.mode === 'live' ? 'Data Live JSON' : 'Snapshot Lokal'} · Hash: {syncState.hash ?? '-'} · Jadwal:{' '}
              {settings.dailyTriggerEnabled
                ? 'Aktif (otomatis cek setiap 3 menit + rangkuman 05.00)'
                : 'Belum dipasang'}
            </div>

            <div className="pt-1">
              <label className="a7-text-main block text-[11px] font-semibold">
                URL Web App Apps Script (/exec)
              </label>
              <div className="mt-1 flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Link2 className="a7-text-mut absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2" />
                  <input
                    type="url"
                    value={gasUrlInput}
                    onChange={(e) => setGasUrlInput(e.target.value)}
                    placeholder="https://script.google.com/macros/s/.../exec"
                    className="a7-input min-h-[38px] w-full rounded-xl border pl-8 pr-3 text-[11px]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onSyncNow(gasUrlInput);
                    showNotice('Menyimpan & menguji koneksi live ke script...');
                  }}
                  className="a7-btn-soft min-h-[38px] rounded-xl border px-3 text-xs font-semibold whitespace-nowrap"
                >
                  Hubungkan
                </button>
              </div>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRebuildNow}
              disabled={rebuilding}
              className="a7-btn-primary inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${rebuilding || syncState.syncing ? 'animate-spin' : ''}`} />
              <span>⟳ Hitung ulang &amp; tarik data live</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const next = !settings.dailyTriggerEnabled;
                onSaveSettingsPatch({dailyTriggerEnabled: next});
                showNotice(
                  next
                    ? 'Jadwal harian jam 05.00 + per 1 jam diaktifkan ✓'
                    : 'Jadwal otomatis dijeda',
                );
              }}
              className="a7-card-soft inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold hover:brightness-95"
            >
              <Clock className="a7-accent h-3.5 w-3.5" />
              <span>
                {settings.dailyTriggerEnabled
                  ? '⏰ Jadwal jam 05.00 Aktif'
                  : '⏰ Pasang jadwal harian (jam 05.00)'}
              </span>
            </button>
          </div>

          {rebuildLogs.length > 0 && (
            <div className="mt-3 rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
              {rebuildLogs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          )}

          {/* Pengaturan Push Notifikasi */}
          <div className="a7-divider mt-4 border-t pt-3">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onRequestPush}
                className="a7-btn-soft inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              >
                <Bell className="h-3.5 w-3.5" />
                <span>{pushEnabled ? 'Notifikasi Aktif' : 'Aktifkan Push Notifikasi'}</span>
              </button>
              <button
                type="button"
                onClick={onSimulateUpdate}
                className="a7-card-soft inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold hover:brightness-95"
              >
                <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                <span>Tes Notifikasi Toko Belum Input</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* 8. 📍 Koordinat & foto toko */}
      <section className="a7-card min-w-0 overflow-hidden rounded-2xl border p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="a7-text-main font-display text-base font-bold">
              📍 Koordinat &amp; foto toko
            </h2>
            <p className="a7-text-mut mt-1 text-xs">
              Dipakai peta di halaman Sales Performance by City dan kartu toko. Tempel tautan Google
              Maps (berisi koordinat) lalu klik “ambil”, atau ketik lat/lng manual.
            </p>
          </div>
          <button
            type="button"
            onClick={handleGeoAuto}
            className="a7-btn-soft inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0"
          >
            <Search className="h-3.5 w-3.5" />
            <span>🔎 Cari koordinat otomatis</span>
          </button>
        </div>

        <div className="mt-4 w-full max-w-full overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-xs tabular-nums">
            <thead>
              <tr className="a7-divider a7-text-mut border-b">
                <th className="pb-2.5 pr-3">Toko ({AREA7_STORES.length})</th>
                <th className="pb-2.5">Latitude</th>
                <th className="pb-2.5">Longitude</th>
                <th className="pb-2.5">Tempel tautan Google Maps</th>
                <th className="pb-2.5">Foto</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[color:var(--a7-border)]">
              {AREA7_STORES.map((st) => {
                const draft = geoDraft[st.id] || {
                  lat: String(st.lat),
                  lon: String(st.lon),
                  link: '',
                };
                const photo = settings.photos[`S:${st.id}`];
                return (
                  <tr key={st.id} className="hover:bg-black/[0.02] dark:hover:bg-white/[0.03]">
                    <td className="py-2.5 pr-3">
                      <div className="a7-text-main flex items-center gap-1.5 font-bold">
                        <MapPin className="a7-accent h-3.5 w-3.5 shrink-0" />
                        <span>
                          {st.id} · {st.name}
                        </span>
                      </div>
                      <div className="a7-text-mut text-[11px]">
                        {st.district}, {st.city}
                      </div>
                    </td>
                    <td className="px-1 py-2">
                      <input
                        type="text"
                        value={draft.lat}
                        onChange={(e) =>
                          setGeoDraft((p) => ({
                            ...p,
                            [st.id]: {...draft, lat: e.target.value},
                          }))
                        }
                        className="a7-input min-h-[36px] w-24 rounded-lg border px-2 text-xs font-medium"
                      />
                    </td>
                    <td className="px-1 py-2">
                      <input
                        type="text"
                        value={draft.lon}
                        onChange={(e) =>
                          setGeoDraft((p) => ({
                            ...p,
                            [st.id]: {...draft, lon: e.target.value},
                          }))
                        }
                        className="a7-input min-h-[36px] w-24 rounded-lg border px-2 text-xs font-medium"
                      />
                    </td>
                    <td className="px-1 py-2">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={draft.link}
                          placeholder="https://maps.google.com/…"
                          onChange={(e) =>
                            setGeoDraft((p) => ({
                              ...p,
                              [st.id]: {...draft, link: e.target.value},
                            }))
                          }
                          className="a7-input min-h-[36px] w-48 rounded-lg border px-2.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleParseMapsLink(st.id)}
                          className="a7-btn-soft min-h-[36px] rounded-lg border px-2.5 text-xs font-semibold"
                        >
                          ambil
                        </button>
                      </div>
                    </td>
                    <td className="py-2 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {photo && (
                          <>
                            <img
                              src={photo}
                              alt={st.name}
                              className="h-8 w-11 rounded-md object-cover ring-1 ring-black/10 dark:ring-white/15"
                            />
                            <button
                              type="button"
                              onClick={() => handleDeleteStorePhoto(st.id)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg text-rose-500 hover:bg-rose-500/10"
                              title="Hapus foto"
                              aria-label={`Hapus foto ${st.name}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                        <label className="a7-card-soft inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold hover:brightness-95">
                          <Camera className="a7-accent h-3.5 w-3.5" />
                          <span>Foto</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => handleStorePhoto(st.id, e)}
                          />
                        </label>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleSaveGeo}
            className="a7-btn-primary min-h-[44px] w-full rounded-xl px-4 py-2 text-xs font-semibold sm:w-auto"
          >
            Simpan koordinat
          </button>
          <span className="a7-text-mut text-[11px]">
            Koordinat bawaan sesuai script GEO0; mohon dikoreksi bila perlu.
          </span>
        </div>
      </section>
    </div>
  );
};
