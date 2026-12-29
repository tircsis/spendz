import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import {
  formatCurrencyFull,
  formatMonthLabel,
  getDaysInMonth,
  shiftMonth,
} from '../lib/i18n';
import {
  buildFinancialReportHtml,
  computeRangeTotals,
  exportFinancialReport,
  filterEntriesByRange,
  resolveReportRange,
  type ReportDetailLevel,
  type ReportPeriodMode,
} from '../lib/pdfReport';
import { getReportStrings } from '../lib/reportStrings';
import type { Category, Currency, Expense, Locale, Profile } from '../types/finance';

interface ReportBuilderModalProps {
  open: boolean;
  profile: Profile;
  locale: Locale;
  currency: Currency;
  monthlyLimit: number;
  initialMonthKey: string;
  categories: Category[];
  expenses: Expense[];
  onClose: () => void;
}

export function ReportBuilderModal({
  open,
  profile,
  locale,
  currency,
  monthlyLimit,
  initialMonthKey,
  categories,
  expenses,
  onClose,
}: ReportBuilderModalProps) {
  const r = getReportStrings(locale);

  const [periodMode, setPeriodMode] = useState<ReportPeriodMode>('month');
  const [monthKey, setMonthKey] = useState(initialMonthKey);
  const [startDate, setStartDate] = useState(`${initialMonthKey}-01`);
  const [endDate, setEndDate] = useState(
    `${initialMonthKey}-${String(getDaysInMonth(initialMonthKey)).padStart(2, '0')}`
  );
  const [detailLevel, setDetailLevel] = useState<ReportDetailLevel>('complete');
  const [includeCharts, setIncludeCharts] = useState(true);
  const [showPreview, setShowPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    if (!open) return;
    setMonthKey(initialMonthKey);
    setStartDate(`${initialMonthKey}-01`);
    setEndDate(`${initialMonthKey}-${String(getDaysInMonth(initialMonthKey)).padStart(2, '0')}`);
    setFeedback('');
  }, [open, initialMonthKey]);

  const range = useMemo(
    () => resolveReportRange({ periodMode, monthKey, startDate, endDate, locale }),
    [periodMode, monthKey, startDate, endDate, locale]
  );

  const rangeEntries = useMemo(
    () => filterEntriesByRange(expenses, range.startDate, range.endDate),
    [expenses, range.startDate, range.endDate]
  );

  const totals = useMemo(() => computeRangeTotals(rangeEntries), [rangeEntries]);

  const previewHtml = useMemo(() => {
    if (!open || !showPreview) return '';
    return buildFinancialReportHtml({
      profile,
      locale,
      currency,
      periodMode,
      monthKey,
      startDate,
      endDate,
      detailLevel,
      includeCharts,
      monthlyLimit,
      categories,
      expenses,
    });
  }, [
    open,
    showPreview,
    profile,
    locale,
    currency,
    periodMode,
    monthKey,
    startDate,
    endDate,
    detailLevel,
    includeCharts,
    monthlyLimit,
    categories,
    expenses,
  ]);

  if (!open) return null;

  const yearNum = Number(monthKey.slice(0, 4)) || new Date().getFullYear();

  const handleShiftYear = (delta: number) => {
    const nextYear = yearNum + delta;
    setMonthKey(`${nextYear}-${monthKey.slice(5, 7)}`);
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setFeedback('');
    try {
      const ok = await exportFinancialReport({
        profile,
        locale,
        currency,
        periodMode,
        monthKey,
        startDate,
        endDate,
        detailLevel,
        includeCharts,
        monthlyLimit,
        categories,
        expenses,
      });
      if (ok) {
        setFeedback(r.reportGenerated);
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        id="report-builder-modal"
        className="w-full max-w-[440px] max-h-[90dvh] rounded-t-3xl flex flex-col overflow-hidden shadow-2xl border-t"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--outline)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="px-5 pt-4 pb-3 flex items-center justify-between border-b shrink-0"
          style={{ borderColor: 'var(--outline)' }}
        >
          <div className="flex items-center gap-2">
            <div
              className="w-8 h-8 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              <Printer size={17} />
            </div>
            <h2 className="font-display text-[17px] font-semibold text-[var(--text)]">
              {r.modalTitle}
            </h2>
          </div>
          <button
            type="button"
            id="report-close-btn"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 rounded-full flex items-center justify-center cursor-pointer"
            style={{ backgroundColor: 'var(--bg)', color: 'var(--text-secondary)' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto px-5 py-4 space-y-4">
          {/* Period Mode Chips */}
          <div className="space-y-2">
            <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {r.periodLabel}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'month', label: r.periodMonth },
                  { id: '3m', label: r.period3m },
                  { id: 'year', label: r.periodYear },
                  { id: 'custom', label: r.periodCustom },
                ] as Array<{ id: ReportPeriodMode; label: string }>
              ).map((item) => {
                const active = periodMode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    id={`report-period-${item.id}`}
                    onClick={() => setPeriodMode(item.id)}
                    className="flex-auto py-2 px-2.5 rounded-xl border text-[11.5px] font-semibold cursor-pointer transition-colors whitespace-nowrap"
                    style={{
                      backgroundColor: active ? 'var(--primary-soft)' : 'var(--bg)',
                      borderColor: active ? 'var(--primary)' : 'var(--outline)',
                      color: active ? 'var(--primary)' : 'var(--text)',
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>

            {/* Contextual Period Picker */}
            {(periodMode === 'month' || periodMode === '3m') && (
              <div className="space-y-2 pt-1">
                <div
                  className="flex items-center justify-between px-2 py-1.5 rounded-xl border"
                  style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}
                >
                  <button
                    type="button"
                    id="report-month-prev"
                    onClick={() => setMonthKey(shiftMonth(monthKey, -1))}
                    className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-[var(--text)]"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <span
                    id="report-month-label"
                    className="text-[13px] font-semibold text-[var(--text)] text-center"
                  >
                    {periodMode === 'month'
                      ? formatMonthLabel(monthKey, locale)
                      : range.label}
                  </span>
                  <button
                    type="button"
                    id="report-month-next"
                    onClick={() => setMonthKey(shiftMonth(monthKey, 1))}
                    className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-[var(--text)]"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
                <input
                  id="report-month-input"
                  type="month"
                  value={monthKey}
                  onChange={(e) => {
                    if (/^\d{4}-\d{2}$/.test(e.target.value)) {
                      setMonthKey(e.target.value);
                    }
                  }}
                  aria-label={r.periodMonth}
                  className="w-full px-3 py-1.5 rounded-xl border text-[12px] font-medium outline-none"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--outline)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            )}

            {periodMode === 'year' && (
              <div
                className="flex items-center justify-between px-2 py-1.5 rounded-xl border mt-1"
                style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}
              >
                <button
                  type="button"
                  id="report-year-prev"
                  onClick={() => handleShiftYear(-1)}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-[var(--text)]"
                >
                  <ChevronLeft size={16} />
                </button>
                <span
                  id="report-year-label"
                  className="text-[13.5px] font-bold text-[var(--text)] tabular-nums"
                >
                  {yearNum}
                </span>
                <button
                  type="button"
                  id="report-year-next"
                  onClick={() => handleShiftYear(1)}
                  className="w-7 h-7 rounded-full flex items-center justify-center cursor-pointer text-[var(--text)]"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            {periodMode === 'custom' && (
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {r.dateFrom}
                  </span>
                  <input
                    id="report-start-date"
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border text-[12.5px] outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--outline)',
                      color: 'var(--text)',
                    }}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {r.dateTo}
                  </span>
                  <input
                    id="report-end-date"
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-2.5 py-2 rounded-xl border text-[12.5px] outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--bg)',
                      borderColor: 'var(--outline)',
                      color: 'var(--text)',
                    }}
                  />
                </label>
              </div>
            )}
          </div>

          {/* Detail Level Toggle */}
          <div className="space-y-2">
            <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {r.detailLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="report-detail-simplified"
                onClick={() => setDetailLevel('simplified')}
                className="p-3 rounded-2xl border text-left space-y-0.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    detailLevel === 'simplified' ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor:
                    detailLevel === 'simplified' ? 'var(--primary)' : 'var(--outline)',
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold"
                  style={{
                    color:
                      detailLevel === 'simplified' ? 'var(--primary)' : 'var(--text)',
                  }}
                >
                  <FileText size={14} />
                  <span>{r.detailSimplified}</span>
                </div>
                <p className="text-[10.5px] leading-snug text-[var(--text-secondary)]">
                  {r.detailSimplifiedDesc}
                </p>
              </button>

              <button
                type="button"
                id="report-detail-complete"
                onClick={() => setDetailLevel('complete')}
                className="p-3 rounded-2xl border text-left space-y-0.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor:
                    detailLevel === 'complete' ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor:
                    detailLevel === 'complete' ? 'var(--primary)' : 'var(--outline)',
                }}
              >
                <div
                  className="flex items-center gap-1.5 text-[12.5px] font-semibold"
                  style={{
                    color:
                      detailLevel === 'complete' ? 'var(--primary)' : 'var(--text)',
                  }}
                >
                  <FileText size={14} />
                  <span>{r.detailComplete}</span>
                </div>
                <p className="text-[10.5px] leading-snug text-[var(--text-secondary)]">
                  {r.detailCompleteDesc}
                </p>
              </button>
            </div>
          </div>

          {/* Charts Toggle */}
          <div className="space-y-2">
            <div className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {r.chartsLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                id="report-charts-with"
                onClick={() => setIncludeCharts(true)}
                className="py-2.5 px-3 rounded-xl border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: includeCharts ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor: includeCharts ? 'var(--primary)' : 'var(--outline)',
                  color: includeCharts ? 'var(--primary)' : 'var(--text)',
                }}
              >
                <BarChart3 size={14} />
                <span>{r.withCharts}</span>
              </button>
              <button
                type="button"
                id="report-charts-without"
                onClick={() => setIncludeCharts(false)}
                className="py-2.5 px-3 rounded-xl border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                style={{
                  backgroundColor: !includeCharts ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor: !includeCharts ? 'var(--primary)' : 'var(--outline)',
                  color: !includeCharts ? 'var(--primary)' : 'var(--text)',
                }}
              >
                <FileText size={14} />
                <span>{r.withoutCharts}</span>
              </button>
            </div>
          </div>

          {/* Live Period Summary Pill */}
          <div
            id="report-preview-summary"
            className="rounded-2xl border p-3 flex items-center justify-between gap-2 text-[11.5px] tabular-nums"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <div className="font-semibold text-[var(--text)]">
              {r.entriesFound.replace('{n}', String(rangeEntries.length))}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-semibold text-[#057A55]">
                +{formatCurrencyFull(totals.income, locale, currency, true)}
              </span>
              <span className="font-semibold text-[#D93829]">
                -{formatCurrencyFull(totals.expenses, locale, currency, true)}
              </span>
            </div>
          </div>

          {/* Optional Live Preview */}
          <button
            type="button"
            id="report-preview-toggle"
            onClick={() => setShowPreview((prev) => !prev)}
            className="w-full py-2 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
              color: 'var(--text)',
            }}
          >
            {showPreview ? <EyeOff size={14} /> : <Eye size={14} />}
            <span>{showPreview ? r.hidePreviewBtn : r.previewBtn}</span>
          </button>

          {showPreview && (
            <div
              className="rounded-2xl border overflow-hidden bg-white"
              style={{ borderColor: 'var(--outline)' }}
            >
              <iframe
                id="report-preview-iframe"
                title={r.modalTitle}
                srcDoc={previewHtml}
                className="w-full h-[300px] border-0 bg-white"
              />
            </div>
          )}

          {feedback && (
            <div
              id="report-feedback"
              className="px-3 py-2 rounded-xl text-[12px] font-medium text-center"
              style={{ backgroundColor: 'var(--primary-soft)', color: 'var(--primary)' }}
            >
              {feedback}
            </div>
          )}
        </div>

        {/* Sticky Footer Action */}
        <div
          className="px-5 pt-3 pb-5 border-t space-y-2 shrink-0"
          style={{ borderColor: 'var(--outline)', backgroundColor: 'var(--surface)' }}
        >
          <button
            type="button"
            id="report-generate-btn"
            disabled={generating}
            onClick={() => void handleGenerate()}
            className="w-full py-3 rounded-2xl text-[14px] font-semibold flex items-center justify-center gap-2 cursor-pointer transition-opacity disabled:opacity-60"
            style={{ backgroundColor: 'var(--primary)', color: 'var(--on-primary)' }}
          >
            <Printer size={17} />
            <span>{r.printOrPdfBtn}</span>
          </button>
          <p className="text-[11px] text-center text-[var(--text-secondary)]">
            {r.printHint}
          </p>
        </div>
      </div>
    </div>
  );
}
