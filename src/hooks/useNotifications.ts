import {useCallback, useEffect, useRef, useState} from 'react';
import {AREA7_STORES, DEFAULT_APP_SETTINGS, type AppSettings, type MenuId} from '../data/area7Data';
import {
  DEFAULT_GAS_URL,
  GAS_BUNDLE_STORAGE_KEY,
  applyGasBundleToApp,
  getActiveGasBundle,
  getStoredGasUrl,
  loadCachedGasBundle,
  saveCachedGasBundle,
  scanMissingInputs,
  setStoredGasUrl,
  type GasBundle,
  type MissingScanResult,
} from '../data/gasAdapter';

export type NotificationCategory = 'penjualan' | 'inventori' | 'insentif' | 'sistem';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  category: NotificationCategory;
  targetMenu: MenuId;
  storeId?: string;
  timestamp: string;
  read: boolean;
  priority: 'high' | 'normal';
}

export interface ScriptSyncState {
  reachable: boolean;
  mode: 'live' | 'snapshot';
  htmlOnly: boolean;
  gasUrl: string;
  hash: string | null;
  checkedAt: string | null;
  lastBuilt: string;
  dataAsOf: string;
  menuCount: number;
  changed: boolean;
  syncing: boolean;
  error?: string;
}

const STORAGE_KEY = 'azko_area7_notifications_v2';

function buildMissingNotifications(missing: MissingScanResult): AppNotification[] {
  const nowTime =
    new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}) + ' WIB';
  const list: AppNotification[] = [];

  missing.sales.forEach((entry) => {
    list.push({
      id: `gap-sales-${entry.id}-${entry.datesLabel}`,
      title: `${entry.id} belum input tgl (${entry.datesLabel})`,
      message: `${entry.id} · ${entry.name} belum input data sales harian (${entry.daysCount} hari). Ketuk untuk melihat detail.`,
      category: 'penjualan',
      targetMenu: 'sales',
      storeId: entry.id,
      timestamp: nowTime,
      read: false,
      priority: 'high',
    });
  });

  missing.sid.forEach((entry) => {
    list.push({
      id: `gap-sid-${entry.id}-${entry.datesLabel}`,
      title: `${entry.id} Sales ID belum terisi tgl (${entry.datesLabel})`,
      message: `${entry.id} · ${entry.name} memiliki sales tetapi data Sales ID personal belum ditempel (${entry.daysCount} hari).`,
      category: 'insentif',
      targetMenu: 'sid',
      storeId: entry.id,
      timestamp: nowTime,
      read: false,
      priority: 'normal',
    });
  });

  return list;
}

function buildInitialNotifications(missing: MissingScanResult): AppNotification[] {
  const missingNotifs = buildMissingNotifications(missing);
  return [
    ...missingNotifs,
    {
      id: 'notif-a369-drop',
      title: 'Perhatian: A369 Living Plaza Cinere turun -8,6% vs LY',
      message: 'Traffic turun 16% dan MOS naik ke 4,2 bulan. Ketuk untuk buka Analisa Pasar & Action Plan.',
      category: 'penjualan',
      targetMenu: 'market',
      storeId: 'A369',
      timestamp: 'Hari ini',
      read: false,
      priority: 'high',
    },
    {
      id: 'notif-inc-pot',
      title: 'Potensi tambahan insentif tersedia',
      message: 'Cek artikel hampir memenuhi syarat kuantitas DOT Hijau & Biru di 16 toko Area 7.',
      category: 'insentif',
      targetMenu: 'inc',
      timestamp: 'Hari ini',
      read: false,
      priority: 'normal',
    },
    {
      id: 'notif-inv-mos',
      title: 'Update Inventori: Cek SKU stok minus & stok mati',
      message: 'Usulan oper antar store tersedia di menu Inventori Area 7.',
      category: 'inventori',
      targetMenu: 'inv',
      timestamp: 'Hari ini',
      read: true,
      priority: 'normal',
    },
  ];
}

function mergeMissingNotifications(
  existing: AppNotification[],
  missing: MissingScanResult,
): {merged: AppNotification[]; newlyAdded: AppNotification[]} {
  const freshGap = buildMissingNotifications(missing);
  const existingIds = new Set(existing.map((n) => n.id));
  const newlyAdded = freshGap.filter((n) => !existingIds.has(n.id));

  // Keep non-gap notifications + fresh active gap notifications (so fixed stores clear out)
  const nonGap = existing.filter(
    (n) => !n.id.startsWith('gap-sales-') && !n.id.startsWith('gap-sid-'),
  );
  const existingReadMap = new Map(existing.map((n) => [n.id, n.read]));
  const hydratedGap = freshGap.map((n) => ({
    ...n,
    read: existingReadMap.get(n.id) ?? false,
  }));

  return {
    merged: [...hydratedGap, ...nonGap].slice(0, 45),
    newlyAdded,
  };
}

export interface UseNotificationsOptions {
  authFetch?: (input: RequestInfo | URL, init?: RequestInit) => Promise<Response>;
  enabled?: boolean;
}

export function useNotifications(
  onApplyScriptSettings?: (patch: Partial<AppSettings>) => void,
  options: UseNotificationsOptions = {},
) {
  const onApplyRef = useRef(onApplyScriptSettings);
  onApplyRef.current = onApplyScriptSettings;
  const authFetchRef = useRef(options.authFetch || fetch);
  authFetchRef.current = options.authFetch || fetch;
  const enabled = options.enabled ?? true;

  // Hydrate cached live bundle immediately on startup if present
  const [liveRevision, setLiveRevision] = useState(0);
  const [initialMeta] = useState(() => {
    try {
      const cachedRaw = localStorage.getItem(GAS_BUNDLE_STORAGE_KEY);
      if (cachedRaw) {
        const parsed = JSON.parse(cachedRaw) as GasBundle;
        const applied = applyGasBundleToApp(parsed);
        return {
          mode: 'live' as const,
          missing: applied.missing,
          lastBuilt: applied.lastBuilt,
          dataAsOf: applied.dataAsOf,
        };
      }
    } catch {
      // ignore invalid cache
    }
    return {
      mode: 'snapshot' as const,
      missing: scanMissingInputs(null, AREA7_STORES),
      lastBuilt: DEFAULT_APP_SETTINGS.lastBuilt,
      dataAsOf: DEFAULT_APP_SETTINGS.dataAsOf,
    };
  });

  const [missingScan, setMissingScan] = useState<MissingScanResult>(initialMeta.missing);
  const [notifications, setNotifications] = useState<AppNotification[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AppNotification[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          return mergeMissingNotifications(parsed, initialMeta.missing).merged;
        }
      }
    } catch {
      // ignore storage errors
    }
    return buildInitialNotifications(initialMeta.missing);
  });

  const [toast, setToast] = useState<AppNotification | null>(null);
  const [pushEnabled, setPushEnabled] = useState<boolean>(() => {
    return typeof Notification !== 'undefined' && Notification.permission === 'granted';
  });
  const [syncState, setSyncState] = useState<ScriptSyncState>(() => ({
    reachable: true,
    mode: initialMeta.mode,
    htmlOnly: false,
    gasUrl: getStoredGasUrl(),
    hash: null,
    checkedAt: null,
    lastBuilt: initialMeta.lastBuilt,
    dataAsOf: initialMeta.dataAsOf,
    menuCount: 13,
    changed: false,
    syncing: false,
  }));

  const toastTimerRef = useRef<number | null>(null);
  const syncInFlightRef = useRef<boolean>(false);
  const lastSyncMsRef = useRef<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(notifications.slice(0, 45)));
    } catch {
      // ignore storage errors
    }
  }, [notifications]);

  const showToast = useCallback((notif: AppNotification) => {
    setToast(notif);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5500);
  }, []);

  const triggerDeviceNotification = useCallback(
    (created: AppNotification) => {
      if (
        pushEnabled &&
        typeof Notification !== 'undefined' &&
        Notification.permission === 'granted'
      ) {
        try {
          new Notification(created.title, {
            body: created.message,
            icon: '/pwa-192x192.png',
          });
        } catch {
          // ignore if SW-only notification environment
        }
      }
    },
    [pushEnabled],
  );

  const pushNotification = useCallback(
    (item: Omit<AppNotification, 'id' | 'timestamp' | 'read'>) => {
      const created: AppNotification = {
        ...item,
        id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestamp:
          new Date().toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'}) + ' WIB',
        read: false,
      };
      setNotifications((prev) => [created, ...prev]);
      showToast(created);
      triggerDeviceNotification(created);
    },
    [showToast, triggerDeviceNotification],
  );

  const applyLiveBundle = useCallback(
    (bundle: GasBundle, hash: string | null, changed: boolean, gasUrl: string, notifyUpdate: boolean) => {
      void saveCachedGasBundle(bundle);
      try {
        localStorage.removeItem(GAS_BUNDLE_STORAGE_KEY);
      } catch {
        // ignore storage cleanup errors
      }
      const applied = applyGasBundleToApp(bundle);
      setMissingScan(applied.missing);
      setLiveRevision((r) => r + 1);
      onApplyRef.current?.(applied.settingsPatch);

      setNotifications((prev) => {
        const {merged, newlyAdded} = mergeMissingNotifications(prev, applied.missing);
        if (newlyAdded.length > 0) {
          showToast(newlyAdded[0]);
          triggerDeviceNotification(newlyAdded[0]);
        }
        return merged;
      });

      setSyncState({
        reachable: true,
        mode: 'live',
        htmlOnly: false,
        gasUrl,
        hash,
        checkedAt: new Date().toISOString(),
        lastBuilt: applied.lastBuilt,
        dataAsOf: applied.dataAsOf,
        menuCount: 13,
        changed,
        syncing: false,
      });

      if (changed || notifyUpdate) {
        pushNotification({
          title: changed ? 'Data live Spreadsheet Area 7 diperbarui' : 'Sinkronisasi live berhasil',
          message: `Data aktual s/d ${applied.dataAsOf} · ${applied.missing.sales.length} toko belum input sales harian.`,
          category: 'sistem',
          targetMenu: 'ringkasan',
          priority: changed ? 'high' : 'normal',
        });
      }
    },
    [pushNotification, showToast, triggerDeviceNotification],
  );

  // Hydrate immediately from IndexedDB on startup if live bundle isn't loaded yet
  useEffect(() => {
    if (getActiveGasBundle()) return;
    let cancelled = false;
    void loadCachedGasBundle().then((cached) => {
      if (cancelled || !cached || getActiveGasBundle()) return;
      const applied = applyGasBundleToApp(cached);
      setMissingScan(applied.missing);
      setLiveRevision((r) => r + 1);
      onApplyRef.current?.(applied.settingsPatch);
      setSyncState((prev) => ({
        ...prev,
        mode: 'live',
        lastBuilt: applied.lastBuilt,
        dataAsOf: applied.dataAsOf,
      }));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const syncScriptNow = useCallback(
    async (notifyOnNoChange = false, customGasUrl?: string) => {
      if (syncInFlightRef.current && !notifyOnNoChange) return;
      syncInFlightRef.current = true;
      const targetUrl = customGasUrl ? setStoredGasUrl(customGasUrl) : getStoredGasUrl();
      setSyncState((prev) => ({...prev, syncing: true, gasUrl: targetUrl}));

      try {
        // 1. Try server proxy endpoint (/api/gas-live)
        let handled = false;
        try {
          const res = await authFetchRef.current(
            `/api/gas-live?url=${encodeURIComponent(targetUrl)}${notifyOnNoChange ? '&force=1' : ''}`,
          );
          if (res.ok) {
            const data = (await res.json()) as {
              ok: boolean;
              reachable: boolean;
              mode: 'live' | 'html_only' | 'offline' | 'invalid_url';
              changed: boolean;
              hash: string | null;
              fetchedAt: string;
              bundle?: GasBundle;
              cachedBundle?: GasBundle | null;
              error?: string;
            };
            handled = true;

            if (data.mode === 'live' && data.bundle) {
              applyLiveBundle(data.bundle, data.hash, data.changed, targetUrl, notifyOnNoChange);
              return;
            }

            if (data.cachedBundle) {
              applyLiveBundle(data.cachedBundle, data.hash, false, targetUrl, false);
              return;
            }

            const refreshedMissing = scanMissingInputs(getActiveGasBundle(), AREA7_STORES);
            setMissingScan(refreshedMissing);
            setSyncState((prev) => ({
              ...prev,
              reachable: data.reachable,
              mode: getActiveGasBundle() ? 'live' : 'snapshot',
              htmlOnly: data.mode === 'html_only',
              gasUrl: targetUrl,
              hash: data.hash,
              checkedAt: data.fetchedAt,
              changed: data.changed,
              syncing: false,
              error: data.error,
            }));

            if (notifyOnNoChange) {
              if (refreshedMissing.sales.length > 0) {
                const first = refreshedMissing.sales[0];
                pushNotification({
                  title: `${first.id} belum input tgl (${first.datesLabel})`,
                  message:
                    data.mode === 'html_only'
                      ? `Tersambung ke server script (${data.hash ?? '-'}). Memakai data snapshot.`
                      : `Data diperiksa · ${refreshedMissing.sales.length} toko belum input sales harian.`,
                  category: 'penjualan',
                  targetMenu: 'sales',
                  storeId: first.id,
                  priority: 'high',
                });
              } else {
                pushNotification({
                  title: 'Sinkronisasi Area 7 selesai',
                  message: `Terhubung ke server script (versi ${data.hash ?? '-'}).`,
                  category: 'sistem',
                  targetMenu: 'ringkasan',
                  priority: 'normal',
                });
              }
            }
            return;
          }
        } catch {
          // Fall through to direct browser CORS fetch (used when deployed statically on GitHub/Vercel)
        }

        if (!handled) {
          const baseGas = targetUrl || DEFAULT_GAS_URL;
          const fetchDirectJson = async (params: Record<string, string>) => {
            const u = new URL(baseGas);
            Object.entries(params).forEach(([k, v]) => u.searchParams.set(k, v));
            const r = await fetch(u.toString(), {redirect: 'follow'});
            const txt = await r.text();
            if (!txt.trim().startsWith('{')) return null;
            return JSON.parse(txt) as Record<string, unknown>;
          };

          const sectionNames = ['daily', 'core', 'dept', 'upt', 'seg', 'sid', 'inc', 'xm', 'inv'] as const;
          const [bootDirect, hxDirect, ...secDirect] = await Promise.all([
            fetchDirectJson({api: 'boot'}).catch(() => null),
            fetchDirectJson(notifyOnNoChange ? {api: 'hx', force: '1'} : {api: 'hx'}).catch(() => null),
            ...sectionNames.map((sec) =>
              fetchDirectJson({api: 'section', name: sec})
                .then((data) => ({sec, data}))
                .catch(() => ({sec, data: null})),
            ),
          ]);

          if (bootDirect && (bootDirect.meta || bootDirect.settings)) {
            const directBundle: Record<string, unknown> = {boot: bootDirect};
            if (hxDirect) directBundle.hx = hxDirect;
            secDirect.forEach((item) => {
              if (item.data) directBundle[item.sec] = item.data;
            });
            if (directBundle.daily && directBundle.core && directBundle.sid) {
              const bootMeta = bootDirect.meta as {built?: string; dailyBuilt?: string} | undefined;
              const hashKey = `${bootMeta?.built ?? ''}-${bootMeta?.dailyBuilt ?? ''}`;
              applyLiveBundle(directBundle as GasBundle, hashKey || null, false, targetUrl, notifyOnNoChange);
              return;
            }
          }

          const directUrl = new URL(baseGas);
          directUrl.searchParams.set('api', 'bundle');
          const directRes = await fetch(directUrl.toString(), {redirect: 'follow'});
          const rawText = await directRes.text();
          if (rawText.trim().startsWith('{')) {
            const parsed = JSON.parse(rawText) as GasBundle;
            if (parsed.boot || parsed.daily || parsed.core) {
              applyLiveBundle(parsed, String(rawText.length), true, targetUrl, notifyOnNoChange);
              return;
            }
          }
          setSyncState((prev) => ({
            ...prev,
            reachable: directRes.ok,
            mode: getActiveGasBundle() ? 'live' : 'snapshot',
            htmlOnly: true,
            gasUrl: targetUrl,
            checkedAt: new Date().toISOString(),
            syncing: false,
          }));
        }
      } catch {
        setSyncState((prev) => ({
          ...prev,
          syncing: false,
          reachable: false,
          error: 'Koneksi sinkronisasi gagal — memakai data cache lokal',
        }));
      } finally {
        syncInFlightRef.current = false;
        lastSyncMsRef.current = Date.now();
      }
    },
    [applyLiveBundle, pushNotification],
  );

  useEffect(() => {
    if (!enabled) return;
    void syncScriptNow(false);
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void syncScriptNow(false);
      }
    }, 180000);
    const onVisible = () => {
      if (!document.hidden && Date.now() - lastSyncMsRef.current > 60000) {
        void syncScriptNow(false);
      }
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, syncScriptNow]);

  const requestPushPermission = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      return 'unsupported' as const;
    }
    const perm = await Notification.requestPermission();
    const granted = perm === 'granted';
    setPushEnabled(granted);
    if (granted) {
      pushNotification({
        title: 'Notifikasi Real-Time Diaktifkan',
        message: 'Anda akan menerima notifikasi otomatis setiap ada toko yang belum input sales atau ada update data.',
        category: 'sistem',
        targetMenu: 'setting',
        priority: 'normal',
      });
    }
    return perm;
  }, [pushNotification]);

  const simulateLiveUpdate = useCallback(() => {
    const gapFirst = missingScan.sales[0];
    if (gapFirst) {
      pushNotification({
        title: `${gapFirst.id} belum input tgl (${gapFirst.datesLabel})`,
        message: `${gapFirst.id} · ${gapFirst.name} belum input data sales harian (${gapFirst.daysCount} hari). Ketuk untuk lihat rincian toko.`,
        category: 'penjualan',
        targetMenu: 'sales',
        storeId: gapFirst.id,
        priority: 'high',
      });
      return;
    }
    const sampleStore = AREA7_STORES[Math.floor(Math.random() * AREA7_STORES.length)];
    const yesterday = new Date(Date.now() + 7 * 3600e3 - 86400e3);
    const mon = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][
      yesterday.getUTCMonth()
    ];
    const dateStr = `${yesterday.getUTCDate()} ${mon}`;
    pushNotification({
      title: `${sampleStore.id} belum input tgl (${dateStr})`,
      message: `${sampleStore.id} · ${sampleStore.name} belum input data sales harian pada ${dateStr}.`,
      category: 'penjualan',
      targetMenu: 'sales',
      storeId: sampleStore.id,
      priority: 'high',
    });
  }, [missingScan.sales, pushNotification]);

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? {...n, read: true} : n)));
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => prev.map((n) => ({...n, read: true})));
  }, []);

  const dismissToast = useCallback(() => {
    setToast(null);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  return {
    notifications,
    unreadCount,
    toast,
    pushEnabled,
    syncState,
    missingScan,
    liveRevision,
    markAsRead,
    markAllAsRead,
    dismissToast,
    syncScriptNow,
    requestPushPermission,
    simulateLiveUpdate,
    pushNotification,
  };
}
