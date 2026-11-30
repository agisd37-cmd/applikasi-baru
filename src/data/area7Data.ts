export type PeriodKey = 'DAY' | 'MTD' | '7D' | 'LM' | 'YTD' | 'CUSTOM';

export interface CustomDateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
}

export type MenuId =
  | 'ringkasan'
  | 'sales'
  | 'dunia'
  | 'seg'
  | 'strat'
  | 'inc'
  | 'sid'
  | 'xmas'
  | 'upt'
  | 'inv'
  | 'market'
  | 'city'
  | 'setting';

export type MenuGroup =
  | 'Semua'
  | 'Utama'
  | 'Penjualan'
  | 'Insentif & Tim'
  | 'Fokus & Detail'
  | 'Wilayah & Pasar'
  | 'Sistem';

export interface MenuCatalogItem {
  id: MenuId;
  title: string;
  shortTitle: string;
  subtitle: string;
  group: Exclude<MenuGroup, 'Semua'>;
  accent: string;
  surfaceLight: string;
  surfaceDark: string;
  iconBg: string;
  isNew?: boolean;
  keywords: string[];
}

export const MENU_CATALOG: MenuCatalogItem[] = [
  {
    id: 'ringkasan',
    title: 'Ringkasan Area 7',
    shortTitle: 'Ringkasan',
    subtitle: 'KPI utama, proyeksi & sorotan',
    group: 'Utama',
    accent: 'text-indigo-700 dark:text-indigo-300',
    surfaceLight: 'bg-indigo-50/85 hover:bg-indigo-100/80 border-indigo-100',
    surfaceDark: 'dark:bg-indigo-950/45 dark:hover:bg-indigo-900/50 dark:border-indigo-900/60',
    iconBg: 'bg-indigo-600',
    keywords: ['home', 'summary', 'ringkasan', 'proyeksi', 'sorotan', 'kpi'],
  },
  {
    id: 'sales',
    title: 'Sales Performance Area 7',
    shortTitle: 'Sales Perf.',
    subtitle: 'Harian, MTD, YTD & scorecard',
    group: 'Penjualan',
    accent: 'text-blue-700 dark:text-blue-300',
    surfaceLight: 'bg-blue-50/85 hover:bg-blue-100/80 border-blue-100',
    surfaceDark: 'dark:bg-blue-950/45 dark:hover:bg-blue-900/50 dark:border-blue-900/60',
    iconBg: 'bg-blue-600',
    keywords: ['sales', 'traffic', 'transaksi', 'basket', 'conversion', 'online', 'offline', 'project'],
  },
  {
    id: 'dunia',
    title: 'Sales Departemen 3 Dunia',
    shortTitle: '3 Dunia',
    subtitle: 'Home Living, Hobbies, Improvement',
    group: 'Penjualan',
    accent: 'text-teal-700 dark:text-teal-300',
    surfaceLight: 'bg-teal-50/85 hover:bg-teal-100/80 border-teal-100',
    surfaceDark: 'dark:bg-teal-950/45 dark:hover:bg-teal-900/50 dark:border-teal-900/60',
    iconBg: 'bg-teal-600',
    keywords: ['dunia', 'home living', 'hobbies', 'lifestyle', 'home improvement', 'departemen'],
  },
  {
    id: 'seg',
    title: 'Sales Segmentasi',
    shortTitle: 'Segmentasi',
    subtitle: 'Analisa struk & nilai belanja',
    group: 'Penjualan',
    accent: 'text-sky-700 dark:text-sky-300',
    surfaceLight: 'bg-sky-50/85 hover:bg-sky-100/80 border-sky-100',
    surfaceDark: 'dark:bg-sky-950/45 dark:hover:bg-sky-900/50 dark:border-sky-900/60',
    iconBg: 'bg-sky-600',
    keywords: ['segmentasi', 'struk', 'single item', 'basket'],
  },
  {
    id: 'strat',
    title: 'Sales 5 Strategi',
    shortTitle: '5 Strategi',
    subtitle: 'PWP, Tematik, Fokus, New, Proteksi',
    group: 'Penjualan',
    accent: 'text-amber-700 dark:text-amber-300',
    surfaceLight: 'bg-amber-50/85 hover:bg-amber-100/80 border-amber-100',
    surfaceDark: 'dark:bg-amber-950/45 dark:hover:bg-amber-900/50 dark:border-amber-900/60',
    iconBg: 'bg-amber-500',
    keywords: ['strategi', 'tebus hemat', 'pwp', 'tematik', 'fokus item', 'new product', 'proteksi'],
  },
  {
    id: 'inc',
    title: 'Perkiraan Insentif',
    shortTitle: 'Insentif',
    subtitle: 'DOT Hijau, Biru, Merah & potensi',
    group: 'Insentif & Tim',
    accent: 'text-emerald-700 dark:text-emerald-300',
    surfaceLight: 'bg-emerald-50/85 hover:bg-emerald-100/80 border-emerald-100',
    surfaceDark: 'dark:bg-emerald-950/45 dark:hover:bg-emerald-900/50 dark:border-emerald-900/60',
    iconBg: 'bg-emerald-600',
    isNew: true,
    keywords: ['insentif', 'dot', 'hijau', 'biru', 'merah', 'komisi', 'artikel'],
  },
  {
    id: 'sid',
    title: 'Sales ID',
    shortTitle: 'Sales ID',
    subtitle: 'Performa Advisor, SPV, CS & tim',
    group: 'Insentif & Tim',
    accent: 'text-pink-700 dark:text-pink-300',
    surfaceLight: 'bg-pink-50/85 hover:bg-pink-100/80 border-pink-100',
    surfaceDark: 'dark:bg-pink-950/45 dark:hover:bg-pink-900/50 dark:border-pink-900/60',
    iconBg: 'bg-pink-600',
    keywords: ['sales id', 'karyawan', 'advisor', 'spv', 'cs', 'cashier', 'specialist'],
  },
  {
    id: 'xmas',
    title: 'Christmas · SYNC · Norium',
    shortTitle: 'Fokus Produk',
    subtitle: 'Seasonal, Krisbow SYNC, Discontinue',
    group: 'Fokus & Detail',
    accent: 'text-rose-700 dark:text-rose-300',
    surfaceLight: 'bg-rose-50/85 hover:bg-rose-100/80 border-rose-100',
    surfaceDark: 'dark:bg-rose-950/45 dark:hover:bg-rose-900/50 dark:border-rose-900/60',
    iconBg: 'bg-rose-600',
    isNew: true,
    keywords: ['christmas', 'sync', 'krisbow', 'norium', 'discontinue', 'batch'],
  },
  {
    id: 'upt',
    title: 'UPT Detail',
    shortTitle: 'UPT Detail',
    subtitle: 'Unit per transaksi, AUR & kanal',
    group: 'Fokus & Detail',
    accent: 'text-violet-700 dark:text-violet-300',
    surfaceLight: 'bg-violet-50/85 hover:bg-violet-100/80 border-violet-100',
    surfaceDark: 'dark:bg-violet-950/45 dark:hover:bg-violet-900/50 dark:border-violet-900/60',
    iconBg: 'bg-violet-600',
    keywords: ['upt', 'aur', 'unit per transaksi', 'departemen'],
  },
  {
    id: 'inv',
    title: 'Inventori Area 7',
    shortTitle: 'Inventori',
    subtitle: 'Value stock, MOS, stok mati & oper',
    group: 'Fokus & Detail',
    accent: 'text-cyan-700 dark:text-cyan-300',
    surfaceLight: 'bg-cyan-50/85 hover:bg-cyan-100/80 border-cyan-100',
    surfaceDark: 'dark:bg-cyan-950/45 dark:hover:bg-cyan-900/50 dark:border-cyan-900/60',
    iconBg: 'bg-cyan-600',
    keywords: ['inventori', 'stok', 'mos', 'sloc', 'stok mati', 'minus', 'oper'],
  },
  {
    id: 'market',
    title: 'Analisa Pasar',
    shortTitle: 'Analisa Pasar',
    subtitle: 'Cuaca wilayah, makro & action plan',
    group: 'Wilayah & Pasar',
    accent: 'text-orange-700 dark:text-orange-300',
    surfaceLight: 'bg-orange-50/85 hover:bg-orange-100/80 border-orange-100',
    surfaceDark: 'dark:bg-orange-950/45 dark:hover:bg-orange-900/50 dark:border-orange-900/60',
    iconBg: 'bg-orange-500',
    keywords: ['pasar', 'cuaca', 'berita', 'action plan', 'drop'],
  },
  {
    id: 'city',
    title: 'Sales Performance by City',
    shortTitle: 'By City',
    subtitle: 'Sebaran kota & koordinat toko',
    group: 'Wilayah & Pasar',
    accent: 'text-emerald-700 dark:text-emerald-300',
    surfaceLight: 'bg-emerald-50/85 hover:bg-emerald-100/80 border-emerald-100',
    surfaceDark: 'dark:bg-emerald-950/45 dark:hover:bg-emerald-900/50 dark:border-emerald-900/60',
    iconBg: 'bg-emerald-700',
    keywords: ['kota', 'city', 'wilayah', 'peta', 'koordinat'],
  },
  {
    id: 'setting',
    title: 'Setting & Sinkronisasi',
    shortTitle: 'Setting',
    subtitle: 'Target Sales ID, tema & sinkronisasi',
    group: 'Sistem',
    accent: 'text-slate-700 dark:text-slate-300',
    surfaceLight: 'bg-slate-100/90 hover:bg-slate-200/80 border-slate-200',
    surfaceDark: 'dark:bg-slate-800/70 dark:hover:bg-slate-800 dark:border-slate-700',
    iconBg: 'bg-slate-700',
    keywords: ['setting', 'pengaturan', 'sync', 'notifikasi', 'apps script', 'tema'],
  },
];

export interface StoreRecord {
  id: string;
  name: string;
  city: string;
  district: string;
  address: string;
  type: 'I' | 'M';
  size: 1 | 2 | 3 | 4 | 5;
  lat: number;
  lon: number;
  // Base MTD figures (in IDR)
  salesMtd: number;
  targetMtd: number;
  lyGrowth: number;
  lwGrowth: number;
  lmGrowth: number;
  traffic: number;
  trafficTarget: number;
  trx: number;
  trxTarget: number;
  upt: number;
  aur: number;
  onlinePct: number;
  projectPct: number;
  // 3 Dunia achievement %
  duniaHomeLivingAch: number;
  duniaHobbiesAch: number;
  duniaImprovementAch: number;
  // 5 Strategi contribution %
  stratPct: [number, number, number, number, number];
  // Incentive
  incentiveEst: number;
  incentivePotential: number;
  articlesOk: number;
  articlesNo: number;
  // Focus Categories (MTD IDR)
  xmasSales: number;
  syncSales: number;
  noriumSales: number;
  discSales: number;
  // Inventory
  stockValue: number;
  sloc1000Pct: number;
  mos: number;
  skuCount: number;
  deadStockValue: number;
  minusSkuCount: number;
  minusValue: number;
  // Data completeness
  dailyInputMissing: number;
  salesIdMissing: number;
}

// Urutan dan tipe toko persis sesuai HX_STYPE & GEO0 pada Google Apps Script Area 7
export const AREA7_STORES: StoreRecord[] = [
  {
    id: 'A310',
    name: 'Panglima Polim',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Baru',
    address: 'Jl. Panglima Polim Raya No. 73, Melawai',
    type: 'I',
    size: 4,
    lat: -6.2458,
    lon: 106.7993,
    salesMtd: 1465000000,
    targetMtd: 1390000000,
    lyGrowth: 6.4,
    lwGrowth: 2.8,
    lmGrowth: 4.1,
    traffic: 12100,
    trafficTarget: 11600,
    trx: 4920,
    trxTarget: 4640,
    upt: 2.54,
    aur: 117200,
    onlinePct: 12.1,
    projectPct: 5.4,
    duniaHomeLivingAch: 107.2,
    duniaHobbiesAch: 103.5,
    duniaImprovementAch: 104.8,
    stratPct: [4.5, 5.8, 5.1, 2.9, 2.6],
    incentiveEst: 13200000,
    incentivePotential: 1850000,
    articlesOk: 37,
    articlesNo: 7,
    xmasSales: 129000000,
    syncSales: 68000000,
    noriumSales: 49000000,
    discSales: 27000000,
    stockValue: 3780000000,
    sloc1000Pct: 85.4,
    mos: 2.6,
    skuCount: 4150,
    deadStockValue: 92000000,
    minusSkuCount: 2,
    minusValue: 1420000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A313',
    name: 'Pondok Indah Mall',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Lama',
    address: 'Pondok Indah Mall 1, Jl. Metro Pondok Indah',
    type: 'M',
    size: 5,
    lat: -6.2656,
    lon: 106.7834,
    salesMtd: 2140000000,
    targetMtd: 1980000000,
    lyGrowth: 9.4,
    lwGrowth: 4.2,
    lmGrowth: 6.1,
    traffic: 18420,
    trafficTarget: 17500,
    trx: 6580,
    trxTarget: 6125,
    upt: 2.68,
    aur: 121300,
    onlinePct: 14.2,
    projectPct: 6.8,
    duniaHomeLivingAch: 112.4,
    duniaHobbiesAch: 106.8,
    duniaImprovementAch: 104.2,
    stratPct: [4.8, 6.2, 5.4, 3.1, 2.9],
    incentiveEst: 18450000,
    incentivePotential: 2100000,
    articlesOk: 42,
    articlesNo: 6,
    xmasSales: 182000000,
    syncSales: 94000000,
    noriumSales: 68000000,
    discSales: 41000000,
    stockValue: 5420000000,
    sloc1000Pct: 86.4,
    mos: 2.5,
    skuCount: 4820,
    deadStockValue: 112000000,
    minusSkuCount: 3,
    minusValue: 2450000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A323',
    name: 'Radio Dalam',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Baru',
    address: 'Jl. Raya Radio Dalam No. 17, Gandaria Utara',
    type: 'I',
    size: 5,
    lat: -6.2599,
    lon: 106.7909,
    salesMtd: 1790000000,
    targetMtd: 1720000000,
    lyGrowth: 5.2,
    lwGrowth: 1.8,
    lmGrowth: 4.5,
    traffic: 14900,
    trafficTarget: 14400,
    trx: 6020,
    trxTarget: 5760,
    upt: 2.61,
    aur: 113900,
    onlinePct: 13.5,
    projectPct: 4.9,
    duniaHomeLivingAch: 105.9,
    duniaHobbiesAch: 101.4,
    duniaImprovementAch: 103.6,
    stratPct: [4.6, 5.5, 5.1, 2.9, 2.7],
    incentiveEst: 15900000,
    incentivePotential: 2600000,
    articlesOk: 39,
    articlesNo: 9,
    xmasSales: 164000000,
    syncSales: 86000000,
    noriumSales: 61000000,
    discSales: 36000000,
    stockValue: 4910000000,
    sloc1000Pct: 85.0,
    mos: 2.6,
    skuCount: 4650,
    deadStockValue: 121000000,
    minusSkuCount: 4,
    minusValue: 3100000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A333',
    name: 'Fatmawati',
    city: 'Jakarta Selatan',
    district: 'Cilandak',
    address: 'Jl. RS Fatmawati Raya No. 42 Blok B1, Cilandak Barat',
    type: 'I',
    size: 4,
    lat: -6.2918,
    lon: 106.7936,
    salesMtd: 1180000000,
    targetMtd: 1260000000,
    lyGrowth: -3.2,
    lwGrowth: -1.4,
    lmGrowth: -2.1,
    traffic: 10400,
    trafficTarget: 11100,
    trx: 4060,
    trxTarget: 4440,
    upt: 2.34,
    aur: 124200,
    onlinePct: 9.8,
    projectPct: 3.6,
    duniaHomeLivingAch: 95.1,
    duniaHobbiesAch: 92.4,
    duniaImprovementAch: 93.2,
    stratPct: [3.9, 4.8, 4.2, 2.4, 2.1],
    incentiveEst: 9200000,
    incentivePotential: 3400000,
    articlesOk: 27,
    articlesNo: 14,
    xmasSales: 94000000,
    syncSales: 48000000,
    noriumSales: 39000000,
    discSales: 25000000,
    stockValue: 3580000000,
    sloc1000Pct: 82.8,
    mos: 3.1,
    skuCount: 4050,
    deadStockValue: 158000000,
    minusSkuCount: 5,
    minusValue: 3800000,
    dailyInputMissing: 0,
    salesIdMissing: 1,
  },
  {
    id: 'A346',
    name: 'Gandaria City',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Lama',
    address: 'Gandaria City Mall, Jl. Sultan Iskandar Muda',
    type: 'M',
    size: 5,
    lat: -6.2441,
    lon: 106.7835,
    salesMtd: 1920000000,
    targetMtd: 1840000000,
    lyGrowth: 7.5,
    lwGrowth: 3.6,
    lmGrowth: 5.2,
    traffic: 16800,
    trafficTarget: 16100,
    trx: 5910,
    trxTarget: 5635,
    upt: 2.59,
    aur: 125400,
    onlinePct: 12.6,
    projectPct: 7.4,
    duniaHomeLivingAch: 108.2,
    duniaHobbiesAch: 104.5,
    duniaImprovementAch: 101.9,
    stratPct: [4.5, 5.9, 5.2, 3.0, 2.6],
    incentiveEst: 15600000,
    incentivePotential: 1850000,
    articlesOk: 38,
    articlesNo: 7,
    xmasSales: 141000000,
    syncSales: 76000000,
    noriumSales: 55000000,
    discSales: 31000000,
    stockValue: 4520000000,
    sloc1000Pct: 87.2,
    mos: 2.5,
    skuCount: 4520,
    deadStockValue: 88000000,
    minusSkuCount: 1,
    minusValue: 890000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A348',
    name: 'Bona Indah',
    city: 'Jakarta Selatan',
    district: 'Cilandak',
    address: 'Jl. Karang Tengah Blok B/1 No. 9C-9L, Lebak Bulus',
    type: 'I',
    size: 4,
    lat: -6.2918,
    lon: 106.7773,
    salesMtd: 1340000000,
    targetMtd: 1310000000,
    lyGrowth: 4.1,
    lwGrowth: 2.1,
    lmGrowth: 1.9,
    traffic: 11250,
    trafficTarget: 10900,
    trx: 4510,
    trxTarget: 4360,
    upt: 2.46,
    aur: 120800,
    onlinePct: 10.9,
    projectPct: 4.4,
    duniaHomeLivingAch: 104.1,
    duniaHobbiesAch: 101.2,
    duniaImprovementAch: 101.8,
    stratPct: [4.2, 5.4, 4.7, 2.6, 2.4],
    incentiveEst: 11200000,
    incentivePotential: 2200000,
    articlesOk: 33,
    articlesNo: 10,
    xmasSales: 116000000,
    syncSales: 62000000,
    noriumSales: 47000000,
    discSales: 28000000,
    stockValue: 3650000000,
    sloc1000Pct: 83.5,
    mos: 2.7,
    skuCount: 3980,
    deadStockValue: 108000000,
    minusSkuCount: 3,
    minusValue: 1940000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A369',
    name: 'Living Plaza Cinere',
    city: 'Depok',
    district: 'Cinere',
    address: 'Living Plaza Cinere, Jl. Cinere Raya No. 100',
    type: 'M',
    size: 3,
    lat: -6.333,
    lon: 106.7821,
    salesMtd: 745000000,
    targetMtd: 910000000,
    lyGrowth: -8.6,
    lwGrowth: -5.2,
    lmGrowth: -6.4,
    traffic: 7620,
    trafficTarget: 9100,
    trx: 2590,
    trxTarget: 3185,
    upt: 2.15,
    aur: 133800,
    onlinePct: 8.1,
    projectPct: 2.4,
    duniaHomeLivingAch: 84.2,
    duniaHobbiesAch: 79.8,
    duniaImprovementAch: 81.4,
    stratPct: [3.2, 4.1, 3.6, 1.9, 1.6],
    incentiveEst: 5400000,
    incentivePotential: 4100000,
    articlesOk: 19,
    articlesNo: 18,
    xmasSales: 58000000,
    syncSales: 31000000,
    noriumSales: 24000000,
    discSales: 19000000,
    stockValue: 3120000000,
    sloc1000Pct: 79.4,
    mos: 4.2,
    skuCount: 3420,
    deadStockValue: 214000000,
    minusSkuCount: 7,
    minusValue: 5400000,
    dailyInputMissing: 1,
    salesIdMissing: 2,
  },
  {
    id: 'A377',
    name: 'Kota Kasablanka',
    city: 'Jakarta Selatan',
    district: 'Tebet',
    address: 'Kota Kasablanka Mall, Jl. Casablanca Raya Kav. 88',
    type: 'M',
    size: 5,
    lat: -6.2236,
    lon: 106.8436,
    salesMtd: 1890000000,
    targetMtd: 1790000000,
    lyGrowth: 8.9,
    lwGrowth: 4.8,
    lmGrowth: 5.9,
    traffic: 16450,
    trafficTarget: 15800,
    trx: 5720,
    trxTarget: 5530,
    upt: 2.65,
    aur: 124700,
    onlinePct: 14.8,
    projectPct: 6.2,
    duniaHomeLivingAch: 109.4,
    duniaHobbiesAch: 105.1,
    duniaImprovementAch: 102.7,
    stratPct: [4.7, 6.0, 5.3, 3.2, 2.8],
    incentiveEst: 16700000,
    incentivePotential: 1750000,
    articlesOk: 40,
    articlesNo: 6,
    xmasSales: 169000000,
    syncSales: 88000000,
    noriumSales: 63000000,
    discSales: 34000000,
    stockValue: 4680000000,
    sloc1000Pct: 86.9,
    mos: 2.5,
    skuCount: 4590,
    deadStockValue: 92000000,
    minusSkuCount: 2,
    minusValue: 1450000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A378',
    name: 'Lippo Mall Kemang',
    city: 'Jakarta Selatan',
    district: 'Mampang Prapatan',
    address: 'Kemang Village, Jl. Pangeran Antasari No. 36',
    type: 'M',
    size: 4,
    lat: -6.26,
    lon: 106.8137,
    salesMtd: 1185000000,
    targetMtd: 1240000000,
    lyGrowth: -4.2,
    lwGrowth: -1.8,
    lmGrowth: -2.4,
    traffic: 10940,
    trafficTarget: 11400,
    trx: 3760,
    trxTarget: 3990,
    upt: 2.38,
    aur: 132400,
    onlinePct: 10.2,
    projectPct: 4.1,
    duniaHomeLivingAch: 97.6,
    duniaHobbiesAch: 95.2,
    duniaImprovementAch: 96.0,
    stratPct: [4.0, 5.1, 4.5, 2.4, 2.2],
    incentiveEst: 9800000,
    incentivePotential: 2600000,
    articlesOk: 29,
    articlesNo: 11,
    xmasSales: 96000000,
    syncSales: 52000000,
    noriumSales: 39000000,
    discSales: 24000000,
    stockValue: 3390000000,
    sloc1000Pct: 83.2,
    mos: 2.9,
    skuCount: 3860,
    deadStockValue: 129000000,
    minusSkuCount: 3,
    minusValue: 2250000,
    dailyInputMissing: 0,
    salesIdMissing: 1,
  },
  {
    id: 'A459',
    name: 'Lotte Shopping Avenue',
    city: 'Jakarta Selatan',
    district: 'Setiabudi',
    address: 'Ciputra World 1, Jl. Prof. DR. Satrio Kav. 3-5',
    type: 'M',
    size: 4,
    lat: -6.2252,
    lon: 106.8211,
    salesMtd: 1090000000,
    targetMtd: 1180000000,
    lyGrowth: -6.4,
    lwGrowth: -3.1,
    lmGrowth: -2.8,
    traffic: 10200,
    trafficTarget: 11100,
    trx: 3480,
    trxTarget: 3885,
    upt: 2.31,
    aur: 135600,
    onlinePct: 11.4,
    projectPct: 5.8,
    duniaHomeLivingAch: 93.4,
    duniaHobbiesAch: 91.2,
    duniaImprovementAch: 92.5,
    stratPct: [3.7, 4.7, 4.4, 2.3, 2.1],
    incentiveEst: 8400000,
    incentivePotential: 3100000,
    articlesOk: 26,
    articlesNo: 14,
    xmasSales: 88000000,
    syncSales: 46000000,
    noriumSales: 35000000,
    discSales: 24000000,
    stockValue: 3410000000,
    sloc1000Pct: 82.0,
    mos: 3.1,
    skuCount: 3890,
    deadStockValue: 162000000,
    minusSkuCount: 5,
    minusValue: 3420000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A460',
    name: 'Kalibata City',
    city: 'Jakarta Selatan',
    district: 'Pancoran',
    address: 'Kalibata City Square Lt. LG, Jl. Kalibata Raya No. 1',
    type: 'M',
    size: 3,
    lat: -6.2576,
    lon: 106.8515,
    salesMtd: 1140000000,
    targetMtd: 1100000000,
    lyGrowth: 4.9,
    lwGrowth: 2.2,
    lmGrowth: 3.1,
    traffic: 11400,
    trafficTarget: 10950,
    trx: 3980,
    trxTarget: 3830,
    upt: 2.45,
    aur: 116900,
    onlinePct: 10.6,
    projectPct: 3.8,
    duniaHomeLivingAch: 104.5,
    duniaHobbiesAch: 102.1,
    duniaImprovementAch: 101.8,
    stratPct: [4.3, 5.6, 4.8, 2.7, 2.4],
    incentiveEst: 10500000,
    incentivePotential: 2050000,
    articlesOk: 33,
    articlesNo: 9,
    xmasSales: 98000000,
    syncSales: 53000000,
    noriumSales: 41000000,
    discSales: 23000000,
    stockValue: 3180000000,
    sloc1000Pct: 84.5,
    mos: 2.8,
    skuCount: 3680,
    deadStockValue: 104000000,
    minusSkuCount: 2,
    minusValue: 1380000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A468',
    name: 'One Belpark',
    city: 'Jakarta Selatan',
    district: 'Cilandak',
    address: 'One Belpark Mall, Jl. RS Fatmawati No. 1',
    type: 'M',
    size: 4,
    lat: -6.2965,
    lon: 106.7945,
    salesMtd: 1295000000,
    targetMtd: 1240000000,
    lyGrowth: 4.8,
    lwGrowth: 3.1,
    lmGrowth: 2.9,
    traffic: 11950,
    trafficTarget: 11500,
    trx: 4190,
    trxTarget: 4025,
    upt: 2.44,
    aur: 126700,
    onlinePct: 11.2,
    projectPct: 4.2,
    duniaHomeLivingAch: 105.4,
    duniaHobbiesAch: 102.8,
    duniaImprovementAch: 104.1,
    stratPct: [4.1, 5.5, 4.9, 2.8, 2.3],
    incentiveEst: 11400000,
    incentivePotential: 1900000,
    articlesOk: 34,
    articlesNo: 9,
    xmasSales: 112000000,
    syncSales: 61000000,
    noriumSales: 45000000,
    discSales: 23000000,
    stockValue: 3480000000,
    sloc1000Pct: 85.3,
    mos: 2.7,
    skuCount: 3940,
    deadStockValue: 99000000,
    minusSkuCount: 1,
    minusValue: 960000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A476',
    name: 'TB Simatupang',
    city: 'Jakarta Selatan',
    district: 'Jagakarsa',
    address: 'Jl. TB Simatupang Blok U, Tanjung Barat',
    type: 'I',
    size: 4,
    lat: -6.3067,
    lon: 106.8404,
    salesMtd: 1380000000,
    targetMtd: 1330000000,
    lyGrowth: 6.2,
    lwGrowth: 2.7,
    lmGrowth: 4.1,
    traffic: 11800,
    trafficTarget: 11400,
    trx: 4710,
    trxTarget: 4560,
    upt: 2.51,
    aur: 116700,
    onlinePct: 10.4,
    projectPct: 5.9,
    duniaHomeLivingAch: 105.1,
    duniaHobbiesAch: 103.9,
    duniaImprovementAch: 102.4,
    stratPct: [4.4, 5.7, 4.8, 2.6, 2.5],
    incentiveEst: 12300000,
    incentivePotential: 1800000,
    articlesOk: 35,
    articlesNo: 7,
    xmasSales: 119000000,
    syncSales: 64000000,
    noriumSales: 46000000,
    discSales: 26000000,
    stockValue: 3590000000,
    sloc1000Pct: 84.6,
    mos: 2.6,
    skuCount: 4110,
    deadStockValue: 94000000,
    minusSkuCount: 2,
    minusValue: 1320000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A518',
    name: 'Pacific Place',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Baru',
    address: 'Pacific Place Mall, Jl. Jend. Sudirman Kav. 52-53, SCBD',
    type: 'M',
    size: 4,
    lat: -6.2243,
    lon: 106.8097,
    salesMtd: 1475000000,
    targetMtd: 1410000000,
    lyGrowth: 7.1,
    lwGrowth: 3.3,
    lmGrowth: 4.9,
    traffic: 12900,
    trafficTarget: 12400,
    trx: 4480,
    trxTarget: 4340,
    upt: 2.55,
    aur: 129100,
    onlinePct: 12.1,
    projectPct: 8.2,
    duniaHomeLivingAch: 107.6,
    duniaHobbiesAch: 104.2,
    duniaImprovementAch: 101.5,
    stratPct: [4.5, 5.8, 5.0, 2.9, 2.7],
    incentiveEst: 13100000,
    incentivePotential: 1700000,
    articlesOk: 37,
    articlesNo: 6,
    xmasSales: 134000000,
    syncSales: 72000000,
    noriumSales: 51000000,
    discSales: 29000000,
    stockValue: 3840000000,
    sloc1000Pct: 86.2,
    mos: 2.6,
    skuCount: 4240,
    deadStockValue: 91000000,
    minusSkuCount: 2,
    minusValue: 1510000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A626',
    name: 'Pejaten Village',
    city: 'Jakarta Selatan',
    district: 'Pasar Minggu',
    address: 'The Park Pejaten Lt. LG, Jl. Warung Jati Barat No. 39',
    type: 'M',
    size: 3,
    lat: -6.2845,
    lon: 106.8221,
    salesMtd: 915000000,
    targetMtd: 960000000,
    lyGrowth: -2.4,
    lwGrowth: -0.9,
    lmGrowth: -1.4,
    traffic: 8920,
    trafficTarget: 9250,
    trx: 3090,
    trxTarget: 3240,
    upt: 2.36,
    aur: 125500,
    onlinePct: 9.6,
    projectPct: 3.8,
    duniaHomeLivingAch: 98.2,
    duniaHobbiesAch: 96.4,
    duniaImprovementAch: 97.1,
    stratPct: [4.0, 5.0, 4.4, 2.4, 2.2],
    incentiveEst: 7900000,
    incentivePotential: 2150000,
    articlesOk: 28,
    articlesNo: 11,
    xmasSales: 79000000,
    syncSales: 43000000,
    noriumSales: 33000000,
    discSales: 18000000,
    stockValue: 2680000000,
    sloc1000Pct: 82.9,
    mos: 3.0,
    skuCount: 3390,
    deadStockValue: 118000000,
    minusSkuCount: 3,
    minusValue: 2040000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
  {
    id: 'A694',
    name: 'Arteri Pondok Indah',
    city: 'Jakarta Selatan',
    district: 'Kebayoran Lama',
    address: 'Jl. Sultan Iskandar Muda Kav. 77, Kebayoran Lama Selatan',
    type: 'I',
    size: 4,
    lat: -6.265,
    lon: 106.7849,
    salesMtd: 1265000000,
    targetMtd: 1210000000,
    lyGrowth: 5.9,
    lwGrowth: 2.8,
    lmGrowth: 3.7,
    traffic: 10800,
    trafficTarget: 10300,
    trx: 4340,
    trxTarget: 4120,
    upt: 2.48,
    aur: 117500,
    onlinePct: 11.6,
    projectPct: 5.4,
    duniaHomeLivingAch: 106.1,
    duniaHobbiesAch: 103.5,
    duniaImprovementAch: 104.8,
    stratPct: [4.3, 5.6, 4.9, 2.8, 2.5],
    incentiveEst: 11600000,
    incentivePotential: 1850000,
    articlesOk: 34,
    articlesNo: 8,
    xmasSales: 108000000,
    syncSales: 59000000,
    noriumSales: 44000000,
    discSales: 25000000,
    stockValue: 3320000000,
    sloc1000Pct: 85.7,
    mos: 2.6,
    skuCount: 3910,
    deadStockValue: 89000000,
    minusSkuCount: 1,
    minusValue: 820000,
    dailyInputMissing: 0,
    salesIdMissing: 0,
  },
];

export type RoleCode = 'ADV' | 'SPV' | 'CS' | 'CSH' | 'SPC' | 'OTH';

export const ROLE_LIST: Array<{code: RoleCode; name: string; color: string}> = [
  {code: 'ADV', name: 'Advisor', color: '#6a4cff'},
  {code: 'SPV', name: 'Store Supervisor', color: '#3b82f6'},
  {code: 'CS', name: 'Customer Service', color: '#10b981'},
  {code: 'CSH', name: 'Cashier', color: '#f59e0b'},
  {code: 'SPC', name: 'Sales Specialist / Project', color: '#ec4899'},
  {code: 'OTH', name: 'Lainnya', color: '#94a3b8'},
];

export interface GasThemeDef {
  id: string;
  name: string;
  swatches: [string, string, string];
  isDark: boolean;
}

// Persis sesuai THEMES di Google Apps Script Area 7
export const GAS_THEMES: GasThemeDef[] = [
  {id: 'aurora', name: 'Aurora', swatches: ['#6a4cff', '#3b82f6', '#f97316'], isDark: false},
  {id: 'azko', name: 'AZKO Merah', swatches: ['#e62a0e', '#ff6b3d', '#ffb020'], isDark: false},
  {id: 'ocean', name: 'Samudra', swatches: ['#0284c7', '#14b8a6', '#6366f1'], isDark: false},
  {id: 'forest', name: 'Hutan', swatches: ['#16a34a', '#65a30d', '#ca8a04'], isDark: false},
  {id: 'sunset', name: 'Senja', swatches: ['#f97316', '#ec4899', '#eab308'], isDark: false},
  {id: 'midnight', name: 'Malam (gelap)', swatches: ['#6a4cff', '#22d3ee', '#f472b6'], isDark: true},
  {id: 'graphite', name: 'Grafit', swatches: ['#374151', '#6b7280', '#f59e0b'], isDark: false},
  {id: 'aethereal', name: 'Aethereal (gelap · blueprint)', swatches: ['#3fe0d0', '#e0a94a', '#e58a73'], isDark: true},
  {id: 'nightcap', name: 'Nightcap (denim malam)', swatches: ['#34508f', '#d9a441', '#9d7cc0'], isDark: true},
  {id: 'cozy', name: 'Cozy (felt hangat)', swatches: ['#d93a30', '#f28a2e', '#7aa334'], isDark: false},
  {id: 'glass', name: 'Soft Glass (kaca lembut)', swatches: ['#3b8f9a', '#7d74bd', '#4a86b8'], isDark: false},
  {id: 'clay', name: 'Clay 3D (tanah liat)', swatches: ['#3f98a0', '#5a8cc0', '#8a7fc4'], isDark: false},
  {id: 'nightfab', name: 'Nightcap Jahit (kain + lampu)', swatches: ['#34508f', '#e0b155', '#9d7cc0'], isDark: true},
  {id: 'knit', name: 'Rajut Benang (knit)', swatches: ['#d93a30', '#f28a2e', '#7aa334'], isDark: false},
  {id: 'neon', name: 'Neon Blueprint (menyala)', swatches: ['#3fe0d0', '#e0a94a', '#2bb3d0'], isDark: true},
  {id: 'fluffy', name: 'Fluffy Fur (bulu halus)', swatches: ['#9b7fd0', '#f08cb4', '#72cfae'], isDark: false},
];

// Persis sesuai FONTS di Google Apps Script Area 7
export const GAS_FONTS = [
  'Plus Jakarta Sans',
  'Inter',
  'Poppins',
  'Nunito',
  'Roboto',
  'Montserrat',
  'Space Grotesk',
] as const;

export interface AppSettings {
  theme: string;
  font: string;
  sidShare: Record<RoleCode, number>;
  sidShareStore: Record<string, Partial<Record<RoleCode, number | null>>>;
  protTarget: Record<string, Partial<Record<Exclude<RoleCode, 'OTH'>, number | null>>>;
  stratTarget: [number, number, number, number, number];
  chanTarget: {on: number; off: number; pj: number};
  basketTarget: number;
  convTarget: {MALL: number; INDEPENDEN: number};
  seg: number[];
  onlineCode: string;
  projectMin: number;
  geo: Record<string, [number, number]>;
  photos: Record<string, string>;
  dailyTriggerEnabled: boolean;
  lastBuilt: string;
  dataAsOf: string;
}

export const DEFAULT_APP_SETTINGS: AppSettings = {
  theme: 'aurora',
  font: 'Plus Jakarta Sans',
  sidShare: {ADV: 70, SPV: 15, CS: 5, CSH: 5, SPC: 5, OTH: 0},
  sidShareStore: {},
  protTarget: {
    A310: {ADV: 10, SPV: 8, CS: 6, CSH: 4, SPC: 6},
    A313: {ADV: 12, SPV: 10, CS: 8, CSH: 6, SPC: 8},
  },
  stratTarget: [3, 10, 10, 15, 1],
  chanTarget: {on: 12, off: 82, pj: 6},
  basketTarget: 530000,
  convTarget: {MALL: 35, INDEPENDEN: 40},
  seg: [100000, 250000, 500000, 1000000, 2500000, 5000000],
  onlineCode: '78',
  projectMin: 10000000,
  geo: {},
  photos: {},
  dailyTriggerEnabled: true,
  lastBuilt: '2026-11-28 05:00 WIB',
  dataAsOf: '28 Nov 2026',
};

export interface SalesIdMember {
  empId: string;
  name: string;
  role: RoleCode;
  roleLabel: string;
  storeId: string;
  salesMtd: number;
  targetMtd: number;
  trx: number;
  upt: number;
  protectionQty: number;
  protectionTarget: number;
  incentiveEst: number;
  aur?: number;
  basket?: number;
  protectionVal?: number;
  perStoreSales?: Record<string, number>;
  gLM?: number | null;
  gLY?: number | null;
  gLW?: number | null;
}

export const SALES_ID_TEAM: SalesIdMember[] = [
  {empId: 'E101', name: 'Rizky Pratama', role: 'ADV', roleLabel: 'Advisor', storeId: 'A313', salesMtd: 248000000, targetMtd: 210000000, trx: 412, upt: 2.84, protectionQty: 18, protectionTarget: 12, incentiveEst: 2650000},
  {empId: 'E102', name: 'Nadia Putri', role: 'ADV', roleLabel: 'Advisor', storeId: 'A377', salesMtd: 234000000, targetMtd: 205000000, trx: 395, upt: 2.76, protectionQty: 15, protectionTarget: 12, incentiveEst: 2420000},
  {empId: 'E103', name: 'Bagas Santoso', role: 'SPV', roleLabel: 'Store Supervisor', storeId: 'A323', salesMtd: 218000000, targetMtd: 195000000, trx: 358, upt: 2.69, protectionQty: 14, protectionTarget: 10, incentiveEst: 2180000},
  {empId: 'E104', name: 'Dewi Lestari', role: 'SPC', roleLabel: 'Sales Specialist / Project', storeId: 'A518', salesMtd: 212000000, targetMtd: 185000000, trx: 198, upt: 3.12, protectionQty: 11, protectionTarget: 8, incentiveEst: 2350000},
  {empId: 'E105', name: 'Fajar Hidayat', role: 'ADV', roleLabel: 'Advisor', storeId: 'A346', salesMtd: 196000000, targetMtd: 180000000, trx: 342, upt: 2.61, protectionQty: 13, protectionTarget: 10, incentiveEst: 1980000},
  {empId: 'E106', name: 'Sinta Maharani', role: 'CS', roleLabel: 'Customer Service', storeId: 'A310', salesMtd: 164000000, targetMtd: 155000000, trx: 310, upt: 2.48, protectionQty: 11, protectionTarget: 10, incentiveEst: 1620000},
  {empId: 'E107', name: 'Andi Wijaya', role: 'ADV', roleLabel: 'Advisor', storeId: 'A460', salesMtd: 159000000, targetMtd: 150000000, trx: 298, upt: 2.52, protectionQty: 10, protectionTarget: 10, incentiveEst: 1540000},
  {empId: 'E108', name: 'Larasati Kusuma', role: 'CSH', roleLabel: 'Cashier', storeId: 'A476', salesMtd: 148000000, targetMtd: 140000000, trx: 365, upt: 2.41, protectionQty: 9, protectionTarget: 8, incentiveEst: 1390000},
  {empId: 'E109', name: 'Hendra Gunawan', role: 'ADV', roleLabel: 'Advisor', storeId: 'A694', salesMtd: 142000000, targetMtd: 138000000, trx: 274, upt: 2.49, protectionQty: 9, protectionTarget: 10, incentiveEst: 1280000},
  {empId: 'E110', name: 'Tania Anggraini', role: 'ADV', roleLabel: 'Advisor', storeId: 'A369', salesMtd: 94000000, targetMtd: 125000000, trx: 192, upt: 2.12, protectionQty: 4, protectionTarget: 10, incentiveEst: 680000},
  {empId: 'E111', name: 'Dimas Saputra', role: 'SPV', roleLabel: 'Store Supervisor', storeId: 'A459', salesMtd: 128000000, targetMtd: 145000000, trx: 245, upt: 2.33, protectionQty: 7, protectionTarget: 10, incentiveEst: 1050000},
  {empId: 'E112', name: 'Maya Oktaviani', role: 'CS', roleLabel: 'Customer Service', storeId: 'A333', salesMtd: 118000000, targetMtd: 132000000, trx: 238, upt: 2.29, protectionQty: 6, protectionTarget: 9, incentiveEst: 940000},
];

export const STRATEGY_NAMES = [
  'Tebus Hemat / PWP',
  'Tematik',
  'Fokus Item',
  'New Product',
  'Proteksi',
] as const;

export const STRATEGY_TARGETS = [3, 10, 10, 15, 1];
export const STRATEGY_COLORS = ['#f97316', '#8b5cf6', '#f59e0b', '#10b981', '#3b82f6'];

export const PERIOD_SCALE: Record<PeriodKey, {label: string; short: string; mult: number; days: number}> = {
  DAY: {label: 'Harian (28 Nov)', short: 'Harian', mult: 1 / 28, days: 1},
  MTD: {label: 'MTD November 2026', short: 'MTD', mult: 1, days: 28},
  '7D': {label: '7 Hari Terakhir', short: '7 Hari', mult: 7 / 28, days: 7},
  LM: {label: 'Bulan Lalu (Okt 2026)', short: 'Bulan Lalu', mult: 0.96, days: 31},
  YTD: {label: 'YTD 2026', short: 'YTD', mult: 10.6, days: 332},
  CUSTOM: {label: 'Rentang Tanggal', short: 'Tanggal', mult: 7 / 28, days: 7},
};

const SHORT_MON_ID = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export function updateCustomPeriodScale(range: CustomDateRange): void {
  const fromDate = new Date(`${range.from}T00:00:00Z`);
  const toDate = new Date(`${range.to}T00:00:00Z`);
  if (Number.isNaN(fromDate.getTime()) || Number.isNaN(toDate.getTime())) return;
  const start = fromDate <= toDate ? fromDate : toDate;
  const end = fromDate <= toDate ? toDate : fromDate;
  const days = Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000) + 1);
  const fStr = `${start.getUTCDate()} ${SHORT_MON_ID[start.getUTCMonth()]}`;
  const tStr = `${end.getUTCDate()} ${SHORT_MON_ID[end.getUTCMonth()]} ${end.getUTCFullYear()}`;
  PERIOD_SCALE.CUSTOM.days = days;
  PERIOD_SCALE.CUSTOM.mult = days / 28;
  PERIOD_SCALE.CUSTOM.label = days === 1 ? `Tanggal (${tStr})` : `${fStr} – ${tStr}`;
}

export function formatRp(n: number, decimals = 2): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e12) return `Rp ${sign}${(abs / 1e12).toLocaleString('id-ID', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})} T`;
  if (abs >= 1e9) return `Rp ${sign}${(abs / 1e9).toLocaleString('id-ID', {minimumFractionDigits: decimals, maximumFractionDigits: decimals})} M`;
  if (abs >= 1e6) return `Rp ${sign}${(abs / 1e6).toLocaleString('id-ID', {minimumFractionDigits: 1, maximumFractionDigits: 1})} jt`;
  if (abs >= 1e4) return `Rp ${sign}${(abs / 1e3).toLocaleString('id-ID', {minimumFractionDigits: 0, maximumFractionDigits: 0})} rb`;
  return `Rp ${sign}${Math.round(abs).toLocaleString('id-ID')}`;
}

export function formatNumber(n: number, decimals = 0): string {
  return n.toLocaleString('id-ID', {minimumFractionDigits: decimals, maximumFractionDigits: decimals});
}

export function getFilteredStores(storeId: string): StoreRecord[] {
  return storeId === 'ALL' ? AREA7_STORES : AREA7_STORES.filter((s) => s.id === storeId);
}

export interface LivePeriodTotalsOverride {
  sales: number;
  target: number;
  traffic: number;
  trafficTarget: number;
  trx: number;
  trxTarget: number;
  upt: number;
  aur: number;
  onlineSales: number;
  offlineSales: number;
  projectSales: number;
  storesAchieved?: number;
  lyWeighted?: number | null;
  lwWeighted?: number | null;
  lmWeighted?: number | null;
  incentiveEst?: number;
  incentivePotential?: number;
  articlesOk?: number;
  articlesNo?: number;
}

let livePeriodTotalsProvider:
  | ((period: PeriodKey, storeIds: string[], customRange?: CustomDateRange) => LivePeriodTotalsOverride | null)
  | null = null;

export function registerLivePeriodTotalsProvider(
  fn: (period: PeriodKey, storeIds: string[], customRange?: CustomDateRange) => LivePeriodTotalsOverride | null,
): void {
  livePeriodTotalsProvider = fn;
}

export function getAggregatedMetrics(
  period: PeriodKey,
  storeId: string,
  customRange?: CustomDateRange,
) {
  if (period === 'CUSTOM' && customRange) {
    updateCustomPeriodScale(customRange);
  }
  const mult = PERIOD_SCALE[period].mult;
  const stores = getFilteredStores(storeId);
  const live = livePeriodTotalsProvider
    ? livePeriodTotalsProvider(period, stores.map((s) => s.id), customRange)
    : null;

  const sales = live ? live.sales : stores.reduce((acc, s) => acc + s.salesMtd * mult, 0);
  const target = live ? live.target : stores.reduce((acc, s) => acc + s.targetMtd * mult, 0);
  const ach = target > 0 ? (sales / target) * 100 : 0;
  const gap = sales - target;

  const traffic = live ? live.traffic : Math.round(stores.reduce((acc, s) => acc + s.traffic * mult, 0));
  const trafficTarget = live
    ? live.trafficTarget
    : Math.round(stores.reduce((acc, s) => acc + s.trafficTarget * mult, 0));
  const trx = live ? live.trx : Math.round(stores.reduce((acc, s) => acc + s.trx * mult, 0));
  const trxTarget = live
    ? live.trxTarget
    : Math.round(stores.reduce((acc, s) => acc + s.trxTarget * mult, 0));

  const conv = traffic > 0 ? (trx / traffic) * 100 : 0;
  const convTarget = trafficTarget > 0 ? (trxTarget / trafficTarget) * 100 : 0;
  const basket = trx > 0 ? sales / trx : 0;
  const basketTarget = trxTarget > 0 ? target / trxTarget : 0;

  const upt = live
    ? live.upt
    : stores.reduce((acc, s) => acc + s.upt * s.trx, 0) /
      Math.max(1, stores.reduce((acc, s) => acc + s.trx, 0));
  const aur = live
    ? live.aur
    : stores.reduce((acc, s) => acc + s.aur * s.trx, 0) /
      Math.max(1, stores.reduce((acc, s) => acc + s.trx, 0));

  const onlineSales = live
    ? live.onlineSales
    : stores.reduce((acc, s) => acc + s.salesMtd * mult * (s.onlinePct / 100), 0);
  const projectSales = live
    ? live.projectSales
    : stores.reduce((acc, s) => acc + s.salesMtd * mult * (s.projectPct / 100), 0);
  const offlineSales = live ? live.offlineSales : sales - onlineSales - projectSales;

  const incentiveEst =
    live?.incentiveEst !== undefined
      ? live.incentiveEst
      : stores.reduce(
          (acc, s) =>
            acc +
            s.incentiveEst * (period === 'DAY' ? 0.04 : period === '7D' ? 0.25 : period === 'YTD' ? 10.2 : 1),
          0,
        );
  const incentivePotential =
    live?.incentivePotential !== undefined
      ? live.incentivePotential
      : stores.reduce((acc, s) => acc + s.incentivePotential, 0);
  const articlesOk =
    live?.articlesOk !== undefined
      ? live.articlesOk
      : stores.reduce((acc, s) => acc + s.articlesOk, 0);
  const articlesNo =
    live?.articlesNo !== undefined
      ? live.articlesNo
      : stores.reduce((acc, s) => acc + s.articlesNo, 0);

  const stockValue = stores.reduce((acc, s) => acc + s.stockValue, 0);
  const deadStockValue = stores.reduce((acc, s) => acc + s.deadStockValue, 0);
  const minusValue = stores.reduce((acc, s) => acc + s.minusValue, 0);
  const minusSkuCount = stores.reduce((acc, s) => acc + s.minusSkuCount, 0);
  const skuCount = stores.reduce((acc, s) => acc + s.skuCount, 0);
  const avgMos = stores.reduce((acc, s) => acc + s.mos * s.stockValue, 0) / Math.max(1, stockValue);

  const lyWeighted =
    live?.lyWeighted !== undefined && live?.lyWeighted !== null
      ? live.lyWeighted
      : stores.reduce((acc, s) => acc + s.lyGrowth * s.salesMtd, 0) /
        Math.max(1, stores.reduce((acc, s) => acc + s.salesMtd, 0));
  const lwWeighted =
    live?.lwWeighted !== undefined && live?.lwWeighted !== null
      ? live.lwWeighted
      : stores.reduce((acc, s) => acc + s.lwGrowth * s.salesMtd, 0) /
        Math.max(1, stores.reduce((acc, s) => acc + s.salesMtd, 0));
  const lmWeighted =
    live?.lmWeighted !== undefined && live?.lmWeighted !== null
      ? live.lmWeighted
      : stores.reduce((acc, s) => acc + s.lmGrowth * s.salesMtd, 0) /
        Math.max(1, stores.reduce((acc, s) => acc + s.salesMtd, 0));

  const storesAchieved =
    live?.storesAchieved !== undefined
      ? live.storesAchieved
      : stores.filter((s) => s.salesMtd >= s.targetMtd).length;
  const storesDropped = stores.filter((s) => s.lyGrowth <= -5).length;

  return {
    stores,
    sales,
    target,
    ach,
    gap,
    traffic,
    trafficTarget,
    trx,
    trxTarget,
    conv,
    convTarget,
    basket,
    basketTarget,
    upt,
    aur,
    onlineSales,
    offlineSales,
    projectSales,
    incentiveEst,
    incentivePotential,
    articlesOk,
    articlesNo,
    stockValue,
    deadStockValue,
    minusValue,
    minusSkuCount,
    skuCount,
    avgMos,
    lyWeighted,
    lwWeighted,
    lmWeighted,
    storesAchieved,
    storesDropped,
  };
}
