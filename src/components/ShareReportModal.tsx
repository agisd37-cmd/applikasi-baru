import React, {useMemo, useState} from 'react';
import {Check, Copy, FileSpreadsheet, Printer, Share2, X} from 'lucide-react';
import {PERIOD_SCALE, type CustomDateRange, type PeriodKey} from '../data/area7Data';
import {
  buildWhatsAppReportText,
  downloadCsvReport,
  shareOrCopyReport,
} from '../utils/reportExport';

interface ShareReportModalProps {
  open: boolean;
  period: PeriodKey;
  selectedStore: string;
  customRange?: CustomDateRange;
  onClose: () => void;
}

export const ShareReportModal: React.FC<ShareReportModalProps> = ({
  open,
  period,
  selectedStore,
  customRange,
  onClose,
}) => {
  const [feedback, setFeedback] = useState<string | null>(null);

  const reportText = useMemo(
    () => (open ? buildWhatsAppReportText(period, selectedStore, customRange) : ''),
    [open, period, selectedStore, customRange],
  );

  if (!open) return null;

  const showTempFeedback = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2800);
  };

  const handleShareWhatsApp = async () => {
    const status = await shareOrCopyReport(
      `Laporan AZKO Area 7 · ${PERIOD_SCALE[period].label}`,
      reportText,
    );
    if (status === 'shared') {
      showTempFeedback('Menu bagikan dibuka — siap kirim ke WhatsApp.');
    } else if (status === 'copied') {
      showTempFeedback('Teks ringkasan disalin — tinggal tempel di grup WhatsApp.');
    } else {
      showTempFeedback('Gagal menyalin teks otomatis.');
    }
  };

  const handleCopyOnly = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      showTempFeedback('Ringkasan berhasil disalin ke clipboard.');
    } catch {
      await handleShareWhatsApp();
    }
  };

  const handleCsv = () => {
    const file = downloadCsvReport(period, selectedStore, customRange);
    showTempFeedback(`File ${file} diunduh.`);
  };

  const handlePrintPdf = () => {
    onClose();
    window.setTimeout(() => {
      window.print();
    }, 180);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/55 p-0 backdrop-blur-sm sm:items-center sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        className="a7-card max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-t-3xl border p-5 shadow-2xl sm:rounded-3xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-400/40 sm:hidden" />

        <div className="a7-divider flex items-start justify-between gap-3 border-b pb-3.5">
          <div>
            <h2 className="a7-text-main font-display text-lg font-bold">
              Bagikan & Ekspor Laporan
            </h2>
            <p className="a7-text-mut text-xs">
              {PERIOD_SCALE[period].label} ·{' '}
              {selectedStore === 'ALL' ? 'Semua 16 Toko' : `Toko ${selectedStore}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="a7-text-mut flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl hover:bg-black/5 dark:hover:bg-white/10"
            aria-label="Tutup modal bagikan"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {feedback && (
          <div className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-semibold text-emerald-500">
            <Check className="h-4 w-4 shrink-0" />
            <span>{feedback}</span>
          </div>
        )}

        <div className="mt-4">
          <div className="a7-text-mut mb-1.5 text-[11px] font-bold uppercase tracking-wide">
            Pratinjau Ringkasan WhatsApp
          </div>
          <pre className="a7-card-soft max-h-60 overflow-y-auto whitespace-pre-wrap rounded-2xl border p-3.5 font-sans text-xs leading-relaxed">
            {reportText}
          </pre>
        </div>

        <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={handleShareWhatsApp}
            className="a7-btn-primary inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold"
          >
            <Share2 className="h-4 w-4" />
            <span>Bagikan ke WhatsApp</span>
          </button>

          <button
            type="button"
            onClick={handleCopyOnly}
            className="a7-btn-soft inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold"
          >
            <Copy className="h-4 w-4" />
            <span>Salin Teks</span>
          </button>

          <button
            type="button"
            onClick={handleCsv}
            className="a7-card-soft inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold hover:brightness-95"
          >
            <FileSpreadsheet className="a7-accent h-4 w-4" />
            <span>Unduh Excel (CSV)</span>
          </button>

          <button
            type="button"
            onClick={handlePrintPdf}
            className="a7-card-soft inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs font-bold hover:brightness-95"
          >
            <Printer className="a7-accent h-4 w-4" />
            <span>Cetak / Simpan PDF</span>
          </button>
        </div>
      </div>
    </div>
  );
};
