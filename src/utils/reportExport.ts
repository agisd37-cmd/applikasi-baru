import {
  PERIOD_SCALE,
  formatNumber,
  formatRp,
  getAggregatedMetrics,
  type CustomDateRange,
  type PeriodKey,
} from '../data/area7Data';

export function buildWhatsAppReportText(
  period: PeriodKey,
  selectedStore: string,
  customRange?: CustomDateRange,
): string {
  const agg = getAggregatedMetrics(period, selectedStore, customRange);
  const mult = PERIOD_SCALE[period].mult;
  const periodLabel = PERIOD_SCALE[period].label;
  const scopeLabel =
    selectedStore === 'ALL'
      ? `Semua Toko (${agg.stores.length} Toko)`
      : `${agg.stores[0]?.id ?? selectedStore} · ${agg.stores[0]?.name ?? ''}`;

  const sorted = [...agg.stores].sort(
    (a, b) => b.salesMtd / Math.max(1, b.targetMtd) - a.salesMtd / Math.max(1, a.targetMtd),
  );
  const top3 = sorted
    .slice(0, 3)
    .map(
      (s, i) =>
        `${i + 1}. ${s.id} ${s.name}: ${((s.salesMtd / Math.max(1, s.targetMtd)) * 100).toFixed(1)}% (${formatRp(s.salesMtd * mult, 1)})`,
    )
    .join('\n');

  const bottom3 = [...sorted]
    .reverse()
    .slice(0, 3)
    .map(
      (s) =>
        `- ${s.id} ${s.name}: ${((s.salesMtd / Math.max(1, s.targetMtd)) * 100).toFixed(1)}% (LY ${s.lyGrowth >= 0 ? '+' : ''}${s.lyGrowth.toFixed(1)}%)`,
    )
    .join('\n');

  return [
    `*LAPORAN PENJUALAN AZKO AREA 7*`,
    `Periode: ${periodLabel}`,
    `Cakupan: ${scopeLabel}`,
    ``,
    `• Sales Aktual: *${formatRp(agg.sales, 2)}*`,
    `• Target: ${formatRp(agg.target, 2)}`,
    `• Capaian: *${agg.ach.toFixed(1)}%* (Gap ${agg.gap >= 0 ? '+' : ''}${formatRp(agg.gap, 1)})`,
    `• Pertumbuhan: LY ${agg.lyWeighted >= 0 ? '+' : ''}${agg.lyWeighted.toFixed(1)}% | LM ${agg.lmWeighted >= 0 ? '+' : ''}${agg.lmWeighted.toFixed(1)}%`,
    `• Traffic: ${formatNumber(agg.traffic)} | Struk: ${formatNumber(agg.trx)} | Conv: ${agg.conv.toFixed(1)}%`,
    `• Basket: Rp ${formatNumber(Math.round(agg.basket))} | UPT: ${agg.upt.toFixed(2)} | AUR: Rp ${formatNumber(Math.round(agg.aur))}`,
    `• Toko ≥100%: ${agg.storesAchieved}/${agg.stores.length} | Avg MOS: ${agg.avgMos.toFixed(2)} bln`,
    selectedStore === 'ALL' ? `\n*Top 3 Toko:*\n${top3}` : '',
    selectedStore === 'ALL' ? `\n*Perlu Perhatian:*\n${bottom3}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

export async function shareOrCopyReport(
  title: string,
  text: string,
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({title, text});
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return 'copied';
    } catch {
      // fall through
    }
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    document.body.removeChild(ta);
    return 'copied';
  } catch {
    return 'failed';
  }
}

export function downloadCsvReport(
  period: PeriodKey,
  selectedStore: string,
  customRange?: CustomDateRange,
): string {
  const agg = getAggregatedMetrics(period, selectedStore, customRange);
  const mult = PERIOD_SCALE[period].mult;
  const periodLabel = PERIOD_SCALE[period].label.replace(/[^a-zA-Z0-9_-]+/g, '_');

  const escapeCsv = (v: string | number) => {
    const str = String(v);
    return str.includes(',') || str.includes('"') || str.includes('\n')
      ? `"${str.replace(/"/g, '""')}"`
      : str;
  };

  const headers = [
    'Kode Toko',
    'Nama Toko',
    'Kota',
    'Tipe',
    'Size',
    'Sales (Rp)',
    'Target (Rp)',
    'Capaian (%)',
    'vs LY (%)',
    'vs LM (%)',
    'vs LW (%)',
    'Traffic',
    'Struk',
    'Conversion (%)',
    'Basket (Rp)',
    'UPT',
    'AUR (Rp)',
    'MOS (Bln)',
    'Stok Mati (Rp)',
    'Minus SKU',
  ];

  const rows = agg.stores.map((s) => {
    const sales = Math.round(s.salesMtd * mult);
    const target = Math.round(s.targetMtd * mult);
    const ach = target > 0 ? (sales / target) * 100 : 0;
    const traffic = Math.round(s.traffic * mult);
    const trx = Math.round(s.trx * mult);
    const conv = traffic > 0 ? (trx / traffic) * 100 : 0;
    const basket = trx > 0 ? Math.round(sales / trx) : 0;
    return [
      s.id,
      s.name,
      s.city,
      s.type,
      s.size,
      sales,
      target,
      ach.toFixed(1),
      s.lyGrowth.toFixed(1),
      s.lmGrowth.toFixed(1),
      s.lwGrowth.toFixed(1),
      traffic,
      trx,
      conv.toFixed(1),
      basket,
      s.upt.toFixed(2),
      Math.round(s.aur),
      s.mos.toFixed(2),
      Math.round(s.deadStockValue),
      s.minusSkuCount,
    ]
      .map(escapeCsv)
      .join(',');
  });

  const csvContent = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows].join('\n');
  const blob = new Blob([csvContent], {type: 'text/csv;charset=utf-8;'});
  const url = URL.createObjectURL(blob);
  const filename = `Laporan_AZKO_Area7_${periodLabel}.csv`;
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
