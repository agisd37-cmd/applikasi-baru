import {useEffect, useState} from 'react';
import {BarChart3, Bell, Home, Layers, Menu, Target, WifiOff, X} from 'lucide-react';
import {AllCategoriesView} from './components/AllCategoriesView';
import {LoginScreen} from './components/LoginScreen';
import {ModuleViews} from './components/ModuleViews';
import {NavigationDrawer} from './components/NavigationDrawer';
import {NotificationCenter} from './components/NotificationDrawer';
import {QuickAccessHome} from './components/QuickAccessHome';
import {ShareReportModal} from './components/ShareReportModal';
import {SplashScreen} from './components/SplashScreen';
import {StoreDetailModal} from './components/StoreDetailModal';
import type {CustomDateRange, MenuId, PeriodKey, StoreRecord} from './data/area7Data';
import {useAppSettings} from './hooks/useAppSettings';
import {useAuth} from './hooks/useAuth';
import {useNotifications} from './hooks/useNotifications';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {useVisitNotes} from './hooks/useVisitNotes';

type ActiveScreen =
  | {type: 'home'}
  | {type: 'categories'}
  | {type: 'notifications'}
  | {type: 'module'; menu: MenuId};

function defaultCustomRange(): CustomDateRange {
  const now = new Date();
  const to = now.toISOString().slice(0, 10);
  const fromDate = new Date(now.getTime() - 6 * 86400000);
  const from = fromDate.toISOString().slice(0, 10);
  return {from, to};
}

export default function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [mountSplash, setMountSplash] = useState(true);
  const [screen, setScreen] = useState<ActiveScreen>({type: 'home'});
  const [period, setPeriod] = useState<PeriodKey>('MTD');
  const [customRange, setCustomRange] = useState<CustomDateRange>(defaultCustomRange);
  const [selectedStore, setSelectedStore] = useState<string>('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [modalStore, setModalStore] = useState<StoreRecord | null>(null);
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem('azko_area7_dark') === '1';
    } catch {
      return false;
    }
  });

  const {settings: appSettings, saveSettingsPatch, pickTheme, pickFont} =
    useAppSettings(setDarkMode);

  const auth = useAuth();
  const lockedStoreId =
    auth.session?.role === 'STORE_HEAD' && auth.session.storeScope !== 'ALL'
      ? auth.session.storeScope
      : null;

  useEffect(() => {
    if (lockedStoreId) {
      setSelectedStore(lockedStoreId);
    } else if (!auth.authenticated) {
      setSelectedStore('ALL');
    }
  }, [auth.authenticated, lockedStoreId]);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => setShowSplash(false), 1600);
    const unmountTimer = window.setTimeout(() => setMountSplash(false), 2150);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(unmountTimer);
    };
  }, []);

  const isOnline = useOnlineStatus();
  const {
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
  } = useNotifications(saveSettingsPatch, {
    authFetch: auth.authFetch,
    enabled: auth.authenticated,
  });

  const visitNotes = useVisitNotes(auth.authenticated, auth.staticMode, auth.authFetch);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    try {
      localStorage.setItem('azko_area7_dark', darkMode ? '1' : '0');
    } catch {
      // ignore
    }
  }, [darkMode]);

  const navigateToMenu = (menu: MenuId, storeId?: string) => {
    if (lockedStoreId) {
      setSelectedStore(lockedStoreId);
    } else if (storeId) {
      setSelectedStore(storeId);
    }
    setScreen({type: 'module', menu});
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  if (!auth.authenticated) {
    return (
      <>
        {mountSplash && <SplashScreen visible={showSplash} />}
        <LoginScreen
          needsSetup={auth.needsSetup}
          loading={auth.loading}
          error={auth.error}
          onClearError={auth.clearError}
          onSetup={auth.setupAccount}
          onLogin={auth.login}
        />
      </>
    );
  }

  const activeNavId =
    screen.type === 'home'
      ? 'home'
      : screen.type === 'categories'
        ? 'categories'
        : screen.type === 'notifications'
          ? 'notifications'
          : screen.menu;

  const roleLabel =
    auth.session?.role === 'STORE_HEAD' && lockedStoreId
      ? `Kepala Toko · ${lockedStoreId}`
      : 'Area Manager · 16 Toko';

  return (
    <div className="a7-page min-h-screen w-full max-w-full overflow-x-clip">
      {mountSplash && <SplashScreen visible={showSplash} />}

      <NavigationDrawer
        open={drawerOpen}
        activeMenu={activeNavId}
        unreadCount={unreadCount}
        userName={auth.session?.user}
        roleLabel={roleLabel}
        onLogout={() => {
          setDrawerOpen(false);
          setScreen({type: 'home'});
          void auth.logout();
        }}
        onClose={() => setDrawerOpen(false)}
        onSelectHome={() => {
          setScreen({type: 'home'});
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        onSelectCategories={() => {
          setScreen({type: 'categories'});
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        onSelectNotifications={() => {
          setScreen({type: 'notifications'});
          window.scrollTo({top: 0, behavior: 'smooth'});
        }}
        onSelectMenu={(m) => navigateToMenu(m)}
      />

      {/* Main Content Shell */}
      <main className="min-w-0 w-full max-w-full lg:pl-68">
        {screen.type === 'home' && (
          <QuickAccessHome
            period={period}
            customRange={customRange}
            selectedStore={lockedStoreId || selectedStore}
            lockedStoreId={lockedStoreId}
            unreadCount={unreadCount}
            notifications={notifications}
            syncState={syncState}
            liveRevision={liveRevision}
            darkMode={darkMode}
            onToggleDark={() => setDarkMode((d) => !d)}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenNotifications={() => {
              setScreen({type: 'notifications'});
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            onOpenShare={() => setShareOpen(true)}
            onNavigateMenu={(m, st) => navigateToMenu(m, st)}
            onSelectStore={(st) => setModalStore(st)}
            onSyncNow={() => syncScriptNow(true)}
            onShowAllCategories={() => {
              setScreen({type: 'categories'});
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
          />
        )}

        {screen.type === 'categories' && (
          <AllCategoriesView
            storePhotos={appSettings.photos}
            liveRevision={liveRevision}
            onNavigateMenu={(m) => navigateToMenu(m)}
            onSelectStore={(st) => setModalStore(st)}
          />
        )}

        {screen.type === 'notifications' && (
          <NotificationCenter
            notifications={notifications}
            unreadCount={unreadCount}
            pushEnabled={pushEnabled}
            syncState={syncState}
            onMarkRead={markAsRead}
            onMarkAllRead={markAllAsRead}
            onNavigateMenu={(m, st) => navigateToMenu(m, st)}
            onRequestPush={requestPushPermission}
            onSyncNow={() => syncScriptNow(true)}
            onSimulateUpdate={simulateLiveUpdate}
          />
        )}

        {screen.type === 'module' && (
          <ModuleViews
            menu={screen.menu}
            period={period}
            customRange={customRange}
            selectedStore={lockedStoreId || selectedStore}
            lockedStoreId={lockedStoreId}
            darkMode={darkMode}
            pushEnabled={pushEnabled}
            unreadCount={unreadCount}
            syncState={syncState}
            liveRevision={liveRevision}
            missingScan={missingScan}
            appSettings={appSettings}
            authFetch={auth.authFetch}
            visitNotes={visitNotes.notes}
            currentAuthor={auth.session?.user}
            onChangePeriod={setPeriod}
            onChangeCustomRange={setCustomRange}
            onChangeStore={(s) => {
              if (!lockedStoreId) setSelectedStore(s);
            }}
            onNavigateMenu={(m, st) => navigateToMenu(m, st)}
            onBackHome={() => {
              setScreen({type: 'home'});
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            onOpenDrawer={() => setDrawerOpen(true)}
            onOpenNotifications={() => {
              setScreen({type: 'notifications'});
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            onOpenShare={() => setShareOpen(true)}
            onSelectStore={(st) => setModalStore(st)}
            onToggleDark={() => setDarkMode((d) => !d)}
            onRequestPush={requestPushPermission}
            onSyncNow={(customUrl?: string) => syncScriptNow(true, customUrl)}
            onSimulateUpdate={simulateLiveUpdate}
            onSaveSettingsPatch={saveSettingsPatch}
            onPickTheme={pickTheme}
            onPickFont={pickFont}
            onAddVisitNote={visitNotes.addNote}
            onUpdateNoteStatus={visitNotes.updateNoteStatus}
            onDeleteVisitNote={visitNotes.deleteNote}
          />
        )}
      </main>

      {/* Live Notification Toast */}
      {toast && (
        <div className="no-print fixed left-4 right-4 top-4 z-50 mx-auto max-w-md lg:left-auto lg:right-6">
          <div className="a7-card flex items-start gap-3 rounded-2xl border p-3.5 shadow-xl">
            <div className="a7-icon-0 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl">
              <Bell className="h-4 w-4" />
            </div>
            <button
              type="button"
              onClick={() => {
                markAsRead(toast.id);
                navigateToMenu(toast.targetMenu, toast.storeId);
                dismissToast();
              }}
              className="min-w-0 flex-1 text-left"
            >
              <div className="a7-text-main truncate text-xs font-bold">
                {toast.title}
              </div>
              <div className="a7-text-mut mt-0.5 line-clamp-2 text-[11px]">
                {toast.message}
              </div>
            </button>
            <button
              type="button"
              onClick={dismissToast}
              className="a7-text-mut flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg hover:bg-black/5 dark:hover:bg-white/10"
              aria-label="Tutup notifikasi"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Offline Connectivity Banner */}
      {!isOnline && (
        <div className="no-print fixed bottom-20 left-4 z-40 flex items-center gap-2 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg lg:bottom-5">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>Mode Offline — Menampilkan data cache lokal</span>
        </div>
      )}

      {/* Android Bottom Tab Navigation mirroring key Sidebar modules (Home, Sales Perf., 3 Dunia, 5 Strategi, Menu) */}
      <nav
        aria-label="Navigasi utama"
        className="a7-topbar no-print fixed bottom-0 left-0 right-0 z-40 border-t backdrop-blur-md pb-safe lg:hidden"
      >
        <div className="grid h-16 w-full grid-cols-5 items-center">
          <button
            type="button"
            onClick={() => {
              setScreen({type: 'home'});
              window.scrollTo({top: 0, behavior: 'smooth'});
            }}
            className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 ${
              screen.type === 'home' ? 'a7-accent' : 'a7-text-mut'
            }`}
          >
            <Home className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate text-[10px] font-semibold">Home</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToMenu('sales')}
            className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 ${
              screen.type === 'module' && screen.menu === 'sales' ? 'a7-accent' : 'a7-text-mut'
            }`}
          >
            <BarChart3 className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate text-[10px] font-semibold">Sales</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToMenu('dunia')}
            className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 ${
              screen.type === 'module' && screen.menu === 'dunia' ? 'a7-accent' : 'a7-text-mut'
            }`}
          >
            <Layers className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate text-[10px] font-semibold">3 Dunia</span>
          </button>

          <button
            type="button"
            onClick={() => navigateToMenu('strat')}
            className={`flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 ${
              screen.type === 'module' && screen.menu === 'strat' ? 'a7-accent' : 'a7-text-mut'
            }`}
          >
            <Target className="h-5 w-5 shrink-0" />
            <span className="max-w-full truncate text-[10px] font-semibold">5 Strategi</span>
          </button>

          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className={`relative flex min-h-[44px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 ${
              drawerOpen ||
              screen.type === 'categories' ||
              screen.type === 'notifications' ||
              (screen.type === 'module' && !['sales', 'dunia', 'strat'].includes(screen.menu))
                ? 'a7-accent'
                : 'a7-text-mut'
            }`}
          >
            <div className="relative">
              <Menu className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -right-1.5 -top-1 flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[color:var(--a7-card)]" />
              )}
            </div>
            <span className="max-w-full truncate text-[10px] font-semibold">Menu</span>
          </button>
        </div>
      </nav>

      <StoreDetailModal
        store={modalStore}
        storePhoto={modalStore ? appSettings.photos[`S:${modalStore.id}`] : undefined}
        visitNotes={visitNotes.notes}
        currentAuthor={auth.session?.user}
        onAddVisitNote={visitNotes.addNote}
        onUpdateNoteStatus={visitNotes.updateNoteStatus}
        onDeleteVisitNote={visitNotes.deleteNote}
        onClose={() => setModalStore(null)}
        onNavigateMenu={(m, st) => navigateToMenu(m, st)}
      />

      <ShareReportModal
        open={shareOpen}
        period={period}
        selectedStore={lockedStoreId || selectedStore}
        customRange={customRange}
        onClose={() => setShareOpen(false)}
      />
    </div>
  );
}
