import { useEffect, useRef, useState } from 'react';
import { Capacitor, registerPlugin } from '@capacitor/core';
import {
  Calendar,
  Camera,
  CheckCircle2,
  FileText,
  Image as ImageIcon,
  Loader2,
  Repeat,
  ScanLine,
  Sparkles,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import { SPECIFIC_EXPENSE_PRESETS } from '../data/defaults';

interface ReceiptCameraPlugin {
  capturePhoto(opts: { source: 'camera' | 'gallery' }): Promise<{ dataUrl: string }>;
}

const ReceiptCamera = registerPlugin<ReceiptCameraPlugin>('ReceiptCamera');
import { evaluateAmountExpression, hasMathOperator } from '../lib/calculator';
import {
  formatCurrency,
  formatMonthLabel,
  getCategoryName,
  getCurrencySymbol,
  getDaysInMonth,
  getMonthKey,
  getOcrLang,
  getPresetLabel,
  shiftMonth,
  STRINGS,
  toDateStr,
} from '../lib/i18n';
import {
  mergeParsedReceipts,
  parseReceiptText,
  SAMPLE_RECEIPTS,
  type ParsedReceipt,
} from '../lib/receiptParser';
import { preprocessReceiptImage } from '../lib/receiptPreprocess';
import { getV11Strings } from '../lib/v11Strings';
import { getV12Strings } from '../lib/v12Strings';
import type {
  Category,
  Currency,
  Expense,
  Locale,
  PaymentMethod,
  Theme,
  TransactionKind,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

interface QuickEntrySheetProps {
  open: boolean;
  locale: Locale;
  currency: Currency;
  theme: Theme;
  selectedMonth: string;
  categories: Category[];
  editingExpense: Expense | null;
  getRecentNotes: (categoryId: string) => string[];
  onClose: () => void;
  onSave: (
    data: Omit<Expense, 'id' | 'createdAt'>,
    repeatMonthly: boolean,
    editId?: string,
    installmentsCount?: number,
    repeatCount?: number
  ) => void;
  onDelete?: (id: string) => void;
}

export function QuickEntrySheet({
  open,
  locale,
  currency,
  theme,
  selectedMonth,
  categories,
  editingExpense,
  getRecentNotes,
  onClose,
  onSave,
  onDelete,
}: QuickEntrySheetProps) {
  const t = STRINGS[locale];
  const v11 = getV11Strings(locale);
  const v12 = getV12Strings(locale);
  const amountInputRef = useRef<HTMLInputElement>(null);
  const dateInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const now = new Date();
  const todayStr = toDateStr(now);
  const currentMonthKey = getMonthKey(now);
  const yestDate = new Date();
  yestDate.setDate(yestDate.getDate() - 1);
  const yesterdayStr = toDateStr(yestDate);

  const defaultDateForMonth =
    selectedMonth === currentMonthKey
      ? todayStr
      : `${selectedMonth}-${String(Math.min(now.getDate(), getDaysInMonth(selectedMonth))).padStart(2, '0')}`;

  const [kind, setKind] = useState<TransactionKind>('expense');
  const [amountStr, setAmountStr] = useState('');
  const [categoryId, setCategoryId] = useState('dining');
  const [date, setDate] = useState(defaultDateForMonth);
  const [note, setNote] = useState('');
  const [avoidable, setAvoidable] = useState(false);
  const [paid, setPaid] = useState(defaultDateForMonth <= todayStr);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | undefined>(undefined);
  const [installmentsCount, setInstallmentsCount] = useState<number>(1);
  const [repeatMonthly, setRepeatMonthly] = useState(false);
  const [repeatCountStr, setRepeatCountStr] = useState('');
  const [error, setError] = useState('');

  // Receipt / Bill Scanner state
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanFeedback, setScanFeedback] = useState<{
    type: 'success' | 'warn' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    if (!open) return;
    setError('');
    setScannerOpen(false);
    setScanning(false);
    setScanProgress(0);
    setScanFeedback(null);
    if (editingExpense) {
      setKind(editingExpense.kind ?? 'expense');
      setAmountStr(String(editingExpense.amount));
      setCategoryId(editingExpense.categoryId);
      setDate(editingExpense.date);
      setNote(editingExpense.note);
      setAvoidable(editingExpense.avoidable);
      setPaid(editingExpense.paid ?? true);
      setPaymentMethod(editingExpense.paymentMethod);
      setInstallmentsCount(1);
      setRepeatMonthly(Boolean(editingExpense.recurringRuleId));
      setRepeatCountStr('');
    } else {
      setKind('expense');
      setAmountStr('');
      setCategoryId('dining');
      setDate(defaultDateForMonth);
      setNote('');
      setAvoidable(false);
      setPaid(defaultDateForMonth <= todayStr);
      setPaymentMethod(undefined);
      setInstallmentsCount(1);
      setRepeatMonthly(false);
      setRepeatCountStr('');
    }
    const timer = setTimeout(() => amountInputRef.current?.focus(), 140);
    return () => clearTimeout(timer);
  }, [open, editingExpense, defaultDateForMonth, todayStr]);

  if (!open) return null;

  const symbol = getCurrencySymbol(currency);
  const kindCategories = categories.filter((c) => (c.kind ?? 'expense') === kind);
  const visibleCats = kindCategories;
  const noteSuggestions = getRecentNotes(categoryId);
  const calcPreview = hasMathOperator(amountStr)
    ? evaluateAmountExpression(amountStr)
    : null;
  const resolvedAmount = calcPreview ?? evaluateAmountExpression(amountStr);

  const applyParsedReceipt = (input: string | ParsedReceipt) => {
    const parsed = typeof input === 'string' ? parseReceiptText(input, locale) : input;
    if (parsed.amount !== null) {
      setAmountStr(
        locale === 'pt-BR'
          ? parsed.amount.toFixed(2).replace('.', ',')
          : parsed.amount.toFixed(2)
      );
      setError('');
    }
    if (parsed.date) {
      setDate(parsed.date);
      if (parsed.isBillDueDate && parsed.date > todayStr) {
        setPaid(false);
      }
    }
    if (parsed.categoryId) {
      setCategoryId(parsed.categoryId);
    }
    if (parsed.note) {
      setNote(parsed.note);
    }
    if (parsed.paymentMethod) {
      setPaymentMethod(parsed.paymentMethod);
    }
    setScannerOpen(false);
    if (parsed.amount !== null) {
      setScanFeedback({ type: 'success', message: t.scanSuccess });
    } else {
      setScanFeedback({ type: 'warn', message: t.scanNoAmount });
    }
    return parsed;
  };

  const isNative = Capacitor.isNativePlatform();

  const runOcrOnSource = async (source: File | string) => {
    setScanning(true);
    setScanProgress(0);
    setScanFeedback(null);
    try {
      const { createWorker, PSM } = await import('tesseract.js');
      const lang = getOcrLang(locale);
      const worker = await createWorker(lang, 1, {
        logger: (m) => {
          if (m.status === 'recognizing text' && typeof m.progress === 'number') {
            setScanProgress(Math.round(m.progress * 100));
          }
        },
      });

      const scoreConf = (c: 'high' | 'medium' | 'low' | undefined) =>
        c === 'high' ? 3 : c === 'medium' ? 2 : 1;

      type ScanPsm = typeof PSM.AUTO | typeof PSM.SPARSE_TEXT;
      const passes: Array<{ mode: 'raw' | 'standard' | 'high_contrast'; psm: ScanPsm }> = [
        { mode: 'raw', psm: PSM.AUTO },
        { mode: 'standard', psm: PSM.AUTO },
        { mode: 'standard', psm: PSM.SPARSE_TEXT },
        { mode: 'high_contrast', psm: PSM.SPARSE_TEXT },
        { mode: 'raw', psm: PSM.SPARSE_TEXT },
      ];

      const preprocessedCache = new Map<'raw' | 'standard' | 'high_contrast', string>();
      let bestParsed: ParsedReceipt | null = null;
      let lastPsm: ScanPsm | null = null;

      for (const pass of passes) {
        if (bestParsed && bestParsed.amount !== null && bestParsed.confidence === 'high') {
          break;
        }
        if (lastPsm !== pass.psm) {
          await worker.setParameters({ tessedit_pageseg_mode: pass.psm });
          lastPsm = pass.psm;
        }
        let imgUrl = preprocessedCache.get(pass.mode);
        if (!imgUrl) {
          imgUrl = await preprocessReceiptImage(source, pass.mode);
          preprocessedCache.set(pass.mode, imgUrl);
        }
        const res = await worker.recognize(imgUrl);
        const text = res.data.text || '';
        const candidate = parseReceiptText(text, locale);

        if (!bestParsed) {
          bestParsed = candidate;
        } else if (
          candidate.amount !== null &&
          (bestParsed.amount === null ||
            scoreConf(candidate.confidence) > scoreConf(bestParsed.confidence))
        ) {
          bestParsed = mergeParsedReceipts(candidate, bestParsed);
        } else {
          bestParsed = mergeParsedReceipts(bestParsed, candidate);
        }
      }

      await worker.terminate();
      applyParsedReceipt(bestParsed ?? parseReceiptText('', locale));
    } catch {
      setScanFeedback({ type: 'error', message: t.scanError });
    } finally {
      setScanning(false);
      setScanProgress(0);
    }
  };

  const handleNativeScan = async (source: 'camera' | 'gallery') => {
    setScanFeedback(null);
    try {
      const photo = await ReceiptCamera.capturePhoto({ source });
      if (photo.dataUrl) {
        await runOcrOnSource(photo.dataUrl);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (/cancel/i.test(msg)) return;
      setScanFeedback({ type: 'error', message: t.scanError });
    }
  };

  const handleScanFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await runOcrOnSource(file);
  };

  const handleSelectKind = (nextKind: TransactionKind) => {
    setKind(nextKind);
    setScannerOpen(false);
    setScanFeedback(null);
    const matching = categories.filter((c) => (c.kind ?? 'expense') === nextKind);
    if (matching.length > 0) {
      setCategoryId(nextKind === 'expense' ? 'dining' : matching[0].id);
    }
    if (nextKind !== 'expense') {
      setAvoidable(false);
      setInstallmentsCount(1);
    }
    setNote('');
  };

  const accentColor =
    kind === 'income'
      ? 'var(--primary)'
      : kind === 'investment'
      ? theme === 'dark'
        ? '#60A5FA'
        : '#2563EB'
      : 'var(--primary)';

  const accentSoft =
    kind === 'investment'
      ? theme === 'dark'
        ? 'rgba(96, 165, 250, 0.16)'
        : 'rgba(37, 99, 235, 0.10)'
      : 'var(--primary-soft)';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = evaluateAmountExpression(amountStr);
    if (!numeric || numeric <= 0 || Number.isNaN(numeric)) {
      setError(t.invalidAmount);
      amountInputRef.current?.focus();
      return;
    }
    const finalInstallments =
      !editingExpense && kind === 'expense' && installmentsCount > 1
        ? installmentsCount
        : 1;
    const isRecurring = finalInstallments === 1 && !editingExpense && repeatMonthly;
    const parsedRepeat = Number(repeatCountStr);
    const finalRepeatCount =
      isRecurring && repeatCountStr.trim() !== '' && Number.isFinite(parsedRepeat) && parsedRepeat >= 2
        ? Math.min(120, Math.floor(parsedRepeat))
        : undefined;
    onSave(
      {
        amount: Math.round(numeric * 100) / 100,
        categoryId,
        date,
        note: note.trim(),
        avoidable: kind === 'expense' ? avoidable : false,
        paid: kind === 'expense' ? paid : true,
        kind,
        paymentMethod,
        recurringRuleId:
          finalInstallments > 1 ? undefined : editingExpense?.recurringRuleId,
      },
      finalInstallments > 1 ? false : repeatMonthly,
      editingExpense?.id,
      finalInstallments,
      finalRepeatCount
    );
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={editingExpense ? t.editEntryTitle : t.newEntryTitle}
    >
      {/* Backdrop */}
      <button
        type="button"
        aria-label={t.close}
        onClick={onClose}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      {/* Sheet */}
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-[480px] rounded-t-[28px] px-5 pt-3 pb-6 pb-safe animate-slide-up max-h-[92dvh] overflow-y-auto"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        {/* Drag handle */}
        <div className="w-10 h-1 rounded-full mx-auto mb-3 opacity-30 bg-[var(--text-secondary)]" />

        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-[18px] font-semibold text-[var(--text)]">
            {editingExpense ? t.editEntryTitle : t.newEntryTitle}
          </h2>
          <div className="flex items-center gap-1">
            {editingExpense && onDelete && (
              <button
                type="button"
                id="sheet-delete-btn"
                onClick={() => {
                  onDelete(editingExpense.id);
                  onClose();
                }}
                aria-label={t.delete}
                className="p-2 rounded-full text-[var(--alert)] hover:bg-[var(--alert-soft)] transition-colors cursor-pointer"
              >
                <Trash2 size={18} />
              </button>
            )}
            <button
              type="button"
              id="sheet-close-btn"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* 3-Way Segmented Control: Despesa | Receita | Investimento */}
        <div
          className="grid grid-cols-3 p-1 rounded-xl border mb-3"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--outline)',
          }}
        >
          {(
            [
              ['expense', t.kindExpense],
              ['income', t.kindIncome],
              ['investment', t.kindInvestment],
            ] as const
          ).map(([id, label]) => {
            const active = kind === id;
            const activeBg =
              id === 'expense'
                ? 'var(--alert-soft)'
                : id === 'income'
                ? 'var(--primary-soft)'
                : theme === 'dark'
                ? 'rgba(96, 165, 250, 0.18)'
                : 'rgba(37, 99, 235, 0.12)';
            const activeColor =
              id === 'expense'
                ? 'var(--alert)'
                : id === 'income'
                ? 'var(--primary)'
                : theme === 'dark'
                ? '#60A5FA'
                : '#2563EB';
            return (
              <button
                key={id}
                type="button"
                id={`sheet-kind-${id}`}
                onClick={() => handleSelectKind(id)}
                className="py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer"
                style={{
                  backgroundColor: active ? activeBg : 'transparent',
                  color: active ? activeColor : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Receipt / Bill Scanner Trigger & Inline Panel (new expenses only) */}
        {kind === 'expense' && !editingExpense && (
          <div className="mb-2.5 space-y-2">
            <button
              type="button"
              id="sheet-scan-btn"
              onClick={() => {
                setScannerOpen((v) => !v);
                setScanFeedback(null);
              }}
              className="w-full py-2 px-3 rounded-xl border flex items-center justify-center gap-2 text-[12.5px] font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor: scannerOpen
                  ? 'var(--primary-soft)'
                  : 'var(--bg)',
                borderColor: scannerOpen ? 'var(--primary)' : 'var(--outline)',
                color: scannerOpen ? 'var(--primary)' : 'var(--text)',
              }}
            >
              <ScanLine size={15} />
              <span>{t.scanReceiptBtn}</span>
              <span
                className="px-1.5 py-0.5 rounded-full text-[9.5px] font-bold uppercase tracking-wide"
                style={{
                  backgroundColor: 'var(--warn-soft)',
                  color: 'var(--warn-text)',
                }}
              >
                BETA
              </span>
            </button>

            {scannerOpen && (
              <div
                className="p-3 rounded-2xl border space-y-2.5 animate-fade-in"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--outline)',
                }}
              >
                {!isNative && (
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleScanFile}
                    className="hidden"
                  />
                )}
                <div className={isNative ? 'grid grid-cols-2 gap-1.5' : ''}>
                  <button
                    type="button"
                    id="sheet-scan-upload"
                    disabled={scanning}
                    onClick={() =>
                      isNative
                        ? handleNativeScan('camera')
                        : fileInputRef.current?.click()
                    }
                    className="w-full py-2.5 px-3 rounded-xl font-semibold text-[13px] flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
                    style={{
                      backgroundColor: 'var(--primary)',
                      color: 'var(--on-primary)',
                    }}
                  >
                    {scanning ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        <span>
                          {t.scanReading} {scanProgress > 0 ? `${scanProgress}%` : ''}
                        </span>
                      </>
                    ) : (
                      <>
                        <Camera size={16} />
                        <span>
                          {isNative ? t.scanTakePhotoNative : t.scanTakePhoto}
                        </span>
                      </>
                    )}
                  </button>

                  {isNative && (
                    <button
                      type="button"
                      id="sheet-scan-gallery"
                      disabled={scanning}
                      onClick={() => handleNativeScan('gallery')}
                      className="w-full py-2.5 px-3 rounded-xl font-semibold text-[13px] border flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-70"
                      style={{
                        backgroundColor: 'var(--surface)',
                        borderColor: 'var(--outline)',
                        color: 'var(--text)',
                      }}
                    >
                      <ImageIcon size={16} />
                      <span>{t.scanGallery}</span>
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    id="sheet-scan-sample-market"
                    disabled={scanning}
                    onClick={() => applyParsedReceipt(SAMPLE_RECEIPTS.market)}
                    className="py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:opacity-85 transition-opacity"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--outline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <FileText size={12} />
                    <span className="truncate">{t.scanTrySample}</span>
                  </button>
                  <button
                    type="button"
                    id="sheet-scan-sample-bill"
                    disabled={scanning}
                    onClick={() => applyParsedReceipt(SAMPLE_RECEIPTS.bill)}
                    className="py-1.5 px-2 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 cursor-pointer hover:opacity-85 transition-opacity"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--outline)',
                      color: 'var(--text-secondary)',
                    }}
                  >
                    <Zap size={12} />
                    <span className="truncate">{t.scanTryBill}</span>
                  </button>
                </div>
                <p className="text-[11px] leading-[15px] text-center text-[var(--text-secondary)] pt-0.5">
                  {t.scanBetaNote}
                </p>
              </div>
            )}

            {scanFeedback && (
              <div
                id="sheet-scan-feedback"
                className="px-3 py-2 rounded-xl flex items-center gap-2 text-[12px] font-medium animate-fade-in"
                style={{
                  backgroundColor:
                    scanFeedback.type === 'success'
                      ? 'var(--primary-soft)'
                      : scanFeedback.type === 'warn'
                      ? 'var(--warn-soft)'
                      : 'var(--alert-soft)',
                  color:
                    scanFeedback.type === 'success'
                      ? 'var(--primary)'
                      : scanFeedback.type === 'warn'
                      ? 'var(--warn-text)'
                      : 'var(--alert)',
                }}
              >
                {scanFeedback.type === 'success' && (
                  <CheckCircle2 size={14} className="shrink-0" />
                )}
                <span>{scanFeedback.message}</span>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Large Amount Input with inline calculator */}
        <div className="py-1 text-center space-y-2">
          <div
            className="inline-flex items-baseline justify-center gap-2 border-b-2 pb-1 px-3 transition-colors border-[var(--outline)]"
            style={{ borderBottomColor: error ? 'var(--alert)' : undefined }}
          >
            <span className="font-display text-[22px] font-semibold text-[var(--text-secondary)] select-none">
              {kind === 'income' ? `+ ${symbol}` : symbol}
            </span>
            <input
              ref={amountInputRef}
              id="sheet-amount-input"
              type="text"
              inputMode="decimal"
              value={amountStr}
              onChange={(e) => {
                const val = e.target.value.replace(/[^0-9.,+\-*×÷/() ]/g, '');
                setAmountStr(val);
                if (error) setError('');
              }}
              placeholder={locale === 'pt-BR' ? '0,00' : '0.00'}
              className="w-[210px] text-center bg-transparent outline-none font-display text-[34px] leading-[40px] font-bold text-[var(--text)] tabular-nums"
            />
          </div>

          <div className="flex items-center justify-center gap-1.5">
            {['+', '-', '×', '÷'].map((op) => (
              <button
                key={op}
                type="button"
                id={`sheet-calc-${op === '+' ? 'plus' : op === '-' ? 'minus' : op === '×' ? 'mul' : 'div'}`}
                onClick={() => {
                  setAmountStr((prev) => `${prev}${op}`);
                  amountInputRef.current?.focus();
                }}
                className="w-9 h-7 rounded-lg border text-[14px] font-bold cursor-pointer active:scale-95 transition-transform"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {op}
              </button>
            ))}
            {calcPreview !== null && (
              <button
                type="button"
                id="sheet-calc-apply"
                onClick={() => {
                  setAmountStr(
                    locale === 'pt-BR'
                      ? calcPreview.toFixed(2).replace('.', ',')
                      : calcPreview.toFixed(2)
                  );
                }}
                className="px-2.5 h-7 rounded-lg text-[12px] font-bold cursor-pointer tabular-nums"
                style={{
                  backgroundColor: 'var(--primary-soft)',
                  color: 'var(--primary)',
                }}
              >
                = {formatCurrency(calcPreview, locale, currency, true)}
              </button>
            )}
          </div>

          {error && (
            <p className="text-[12px] font-medium text-[var(--alert)] mt-1">
              {error}
            </p>
          )}
        </div>

        {/* Step 2: Category Grid (2x4 for expense, 1x4 for income/investment) */}
        <div className="grid grid-cols-4 gap-2 my-3.5">
          {visibleCats.map((cat) => {
            const selected = cat.id === categoryId;
            const catColor = theme === 'dark' ? cat.colorDark : cat.colorLight;
            return (
              <button
                key={cat.id}
                type="button"
                id={`sheet-cat-${cat.id}`}
                onClick={() => setCategoryId(cat.id)}
                className="flex flex-col items-center gap-1.5 py-2.5 px-1 rounded-2xl border transition-all active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: selected ? accentSoft : 'var(--bg)',
                  borderColor: selected ? accentColor : 'transparent',
                }}
              >
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: selected ? accentColor : `${catColor}1F`,
                    color: selected
                      ? kind === 'investment'
                        ? '#FFFFFF'
                        : 'var(--on-primary)'
                      : catColor,
                  }}
                >
                  <CategoryIcon name={cat.icon} size={20} strokeWidth={2.2} />
                </div>
                <span
                  className="text-[10.5px] leading-[12px] tracking-tight truncate max-w-full font-medium"
                  style={{
                    color: selected ? 'var(--text)' : 'var(--text-secondary)',
                  }}
                >
                  {getCategoryName(cat, locale)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Specific Bills & Fixed Expenses Quick-Picker (only for expenses) */}
        {kind === 'expense' && (
          <div className="space-y-1.5 mb-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Zap size={12} />
              <span>{t.specificBillsLabel}</span>
            </div>
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {SPECIFIC_EXPENSE_PRESETS.map((preset) => {
                const label = getPresetLabel(preset, locale);
                const active = note.trim().toLowerCase() === label.toLowerCase();
                return (
                  <button
                    key={preset.id}
                    type="button"
                    id={`sheet-preset-${preset.id}`}
                    onClick={() => {
                      setCategoryId(preset.categoryId);
                      setNote(label);
                    }}
                    className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
                    style={{
                      backgroundColor: active ? 'var(--alert-soft)' : 'var(--bg)',
                      borderColor: active ? 'var(--alert)' : 'var(--outline)',
                      color: active ? 'var(--alert)' : 'var(--text)',
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Date Chips */}
        <div className="flex items-center gap-2 mb-3">
          <button
            type="button"
            id="sheet-date-today"
            onClick={() => setDate(todayStr)}
            className="px-3.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
            style={{
              backgroundColor:
                date === todayStr ? accentSoft : 'var(--bg)',
              borderColor:
                date === todayStr ? accentColor : 'var(--outline)',
              color:
                date === todayStr ? accentColor : 'var(--text-secondary)',
            }}
          >
            {t.today}
          </button>
          <button
            type="button"
            id="sheet-date-yesterday"
            onClick={() => setDate(yesterdayStr)}
            className="px-3.5 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
            style={{
              backgroundColor:
                date === yesterdayStr ? accentSoft : 'var(--bg)',
              borderColor:
                date === yesterdayStr ? accentColor : 'var(--outline)',
              color:
                date === yesterdayStr ? accentColor : 'var(--text-secondary)',
            }}
          >
            {t.yesterday}
          </button>
          <button
            type="button"
            id="sheet-date-custom"
            onClick={() => dateInputRef.current?.showPicker?.()}
            className="relative px-3.5 py-1.5 rounded-full text-[12px] font-medium border flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
            style={{
              backgroundColor:
                date !== todayStr && date !== yesterdayStr
                  ? accentSoft
                  : 'var(--bg)',
              borderColor:
                date !== todayStr && date !== yesterdayStr
                  ? accentColor
                  : 'var(--outline)',
              color:
                date !== todayStr && date !== yesterdayStr
                  ? accentColor
                  : 'var(--text-secondary)',
            }}
          >
            <Calendar size={13} />
            <span>
              {date !== todayStr && date !== yesterdayStr
                ? date.slice(0, 4) !== todayStr.slice(0, 4)
                  ? `${date.split('-').reverse().slice(0, 2).join('/')}/${date.slice(2, 4)}`
                  : date.split('-').reverse().slice(0, 2).join('/')
                : t.pickDate}
            </span>
            <input
              id="sheet-date-input"
              ref={dateInputRef}
              type="date"
              value={date}
              onChange={(e) => {
                const nextDate = e.target.value || todayStr;
                setDate(nextDate);
                if (!editingExpense && kind === 'expense' && nextDate > todayStr) {
                  setPaid(false);
                }
              }}
              className="absolute inset-0 opacity-0 cursor-pointer"
              aria-label={t.pickDate}
            />
          </button>
        </div>

        {/* Payment Status: Pago | Não pago (expenses only) */}
        {kind === 'expense' && (
          <div className="grid grid-cols-2 gap-2 mb-3">
            <button
              type="button"
              id="sheet-status-paid"
              onClick={() => setPaid(true)}
              className="py-2 px-3 rounded-xl border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              style={{
                backgroundColor: paid ? 'var(--primary-soft)' : 'var(--bg)',
                borderColor: paid ? 'var(--primary)' : 'var(--outline)',
                color: paid ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              <CheckCircle2 size={14} />
              <span>{t.paidTag}</span>
            </button>
            <button
              type="button"
              id="sheet-status-unpaid"
              onClick={() => setPaid(false)}
              className="py-2 px-3 rounded-xl border text-[12.5px] font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
              style={{
                backgroundColor: !paid ? 'var(--alert-soft)' : 'var(--bg)',
                borderColor: !paid ? 'var(--alert)' : 'var(--outline)',
                color: !paid ? 'var(--alert)' : 'var(--text-secondary)',
              }}
            >
              <Calendar size={14} />
              <span>{t.unpaidTag}</span>
            </button>
          </div>
        )}

        {/* Note input + clickable suggestion chips */}
        <div className="space-y-2 mb-4">
          <input
            id="sheet-note-input"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.notePlaceholder}
            className="w-full px-3.5 py-2.5 rounded-xl border text-[14px] outline-none focus:border-[var(--primary)] transition-colors"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
              color: 'var(--text)',
            }}
          />
          {noteSuggestions.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
              {noteSuggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setNote(s)}
                  className="shrink-0 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-colors cursor-pointer"
                  style={{
                    backgroundColor:
                      note.toLowerCase() === s.toLowerCase()
                        ? accentSoft
                        : 'var(--surface)',
                    borderColor:
                      note.toLowerCase() === s.toLowerCase()
                        ? accentColor
                        : 'var(--outline)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Payment Method Pills */}
        <div className="space-y-1.5 mb-3">
          <span className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {v11.paymentMethodLabel}
          </span>
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            {(
              [
                ['pix', v11.pmPix],
                ['debit', v11.pmDebit],
                ['credit', v11.pmCredit],
                ['cash', v11.pmCash],
                ['transfer', v11.pmTransfer],
              ] as [PaymentMethod, string][]
            ).map(([pm, label]) => {
              const selected = paymentMethod === pm;
              return (
                <button
                  key={pm}
                  type="button"
                  id={`sheet-pm-${pm}`}
                  onClick={() => setPaymentMethod(selected ? undefined : pm)}
                  className="shrink-0 px-2.5 py-1.5 rounded-full text-[11.5px] font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: selected ? accentSoft : 'var(--bg)',
                    borderColor: selected ? accentColor : 'var(--outline)',
                    color: selected ? accentColor : 'var(--text-secondary)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Installments Selector (new expenses only) */}
        {!editingExpense && kind === 'expense' && (
          <div className="flex items-center justify-between gap-2 mb-3 px-3 py-2 rounded-xl border" style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}>
            <div className="min-w-0">
              <div className="text-[11.5px] font-semibold text-[var(--text)]">
                {v11.installmentsLabel}
              </div>
              {installmentsCount > 1 && resolvedAmount !== null && (
                <div
                  id="sheet-installments-preview"
                  className="text-[11px] font-medium text-[var(--primary)] tabular-nums"
                >
                  {v11.installmentsSummary
                    .replace('{n}', String(installmentsCount))
                    .replace(
                      '{val}',
                      formatCurrency(
                        resolvedAmount / installmentsCount,
                        locale,
                        currency,
                        true
                      )
                    )}
                </div>
              )}
            </div>
            <select
              id="sheet-installments-select"
              value={installmentsCount}
              onChange={(e) => {
                const n = Number(e.target.value) || 1;
                setInstallmentsCount(n);
                if (n > 1) setRepeatMonthly(false);
              }}
              className="px-2.5 py-1.5 rounded-lg border text-[12px] font-semibold outline-none cursor-pointer tabular-nums"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              <option value={1}>{v11.singlePayment}</option>
              {[2, 3, 4, 5, 6, 8, 10, 12, 18, 24].map((n) => (
                <option key={n} value={n}>
                  {n}x
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Compact Toggles: Avoidable (expense only) & Repeat Monthly */}
        <div className={`grid gap-2 mb-5 ${kind === 'expense' ? 'grid-cols-2' : 'grid-cols-1'}`}>
          {kind === 'expense' && (
            <button
              type="button"
              id="sheet-toggle-avoidable"
              onClick={() => setAvoidable((v) => !v)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer"
              style={{
                backgroundColor: avoidable ? 'var(--warn-soft)' : 'var(--bg)',
                borderColor: avoidable ? 'var(--warn-chart)' : 'var(--outline)',
              }}
            >
              <Sparkles
                size={16}
                className="shrink-0"
                style={{
                  color: avoidable ? 'var(--warn-text)' : 'var(--text-secondary)',
                }}
              />
              <span
                className="text-[12px] font-medium leading-[15px]"
                style={{
                  color: avoidable ? 'var(--warn-text)' : 'var(--text-secondary)',
                }}
              >
                {t.avoidableTag}
              </span>
            </button>
          )}

          {!editingExpense && (
            <button
              type="button"
              id="sheet-toggle-recurring"
              disabled={installmentsCount > 1}
              onClick={() => setRepeatMonthly((v) => !v)}
              className="flex items-center gap-2 px-3 py-2.5 rounded-xl border text-left transition-all cursor-pointer disabled:opacity-45"
              style={{
                backgroundColor: repeatMonthly && installmentsCount === 1 ? accentSoft : 'var(--bg)',
                borderColor: repeatMonthly && installmentsCount === 1 ? accentColor : 'var(--outline)',
              }}
            >
              <Repeat
                size={16}
                className="shrink-0"
                style={{
                  color: repeatMonthly && installmentsCount === 1 ? accentColor : 'var(--text-secondary)',
                }}
              />
              <span
                className="text-[12px] font-medium leading-[15px]"
                style={{
                  color: repeatMonthly && installmentsCount === 1 ? accentColor : 'var(--text-secondary)',
                }}
              >
                {t.recurringToggle}
              </span>
            </button>
          )}
        </div>

        {/* Recurring Repeat Count Picker (only when repeatMonthly is ON for new single-payment entry) */}
        {!editingExpense && repeatMonthly && installmentsCount === 1 && (() => {
          const startMk = date.slice(0, 7);
          const parsedN = Number(repeatCountStr);
          const validN =
            repeatCountStr.trim() !== '' && Number.isFinite(parsedN) && parsedN >= 2
              ? Math.min(120, Math.floor(parsedN))
              : null;
          const fromLabel = formatMonthLabel(startMk, locale);
          const toLabel = validN ? formatMonthLabel(shiftMonth(startMk, validN - 1), locale) : '';
          return (
            <div
              id="sheet-repeat-config"
              className="mb-4 p-3 rounded-2xl border space-y-2"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[var(--text)]">
                  {v12.repeatCountLabel}
                </span>
                <input
                  id="sheet-repeat-count"
                  type="number"
                  inputMode="numeric"
                  min={2}
                  max={120}
                  value={repeatCountStr}
                  onChange={(e) => setRepeatCountStr(e.target.value)}
                  placeholder="∞"
                  aria-label={v12.repeatCountLabel}
                  className="w-16 px-2 py-1 rounded-lg border text-center text-[12.5px] font-bold outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--outline)',
                    color: 'var(--text)',
                  }}
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  id="sheet-repeat-inf"
                  onClick={() => setRepeatCountStr('')}
                  className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer transition-colors"
                  style={{
                    backgroundColor: repeatCountStr.trim() === '' ? accentSoft : 'var(--surface)',
                    borderColor: repeatCountStr.trim() === '' ? accentColor : 'var(--outline)',
                    color: repeatCountStr.trim() === '' ? accentColor : 'var(--text-secondary)',
                  }}
                >
                  ∞ {v12.repeatUnlimited}
                </button>
                {[2, 3, 6, 12].map((n) => {
                  const active = repeatCountStr === String(n);
                  return (
                    <button
                      key={n}
                      type="button"
                      id={`sheet-repeat-${n}`}
                      onClick={() => setRepeatCountStr(String(n))}
                      className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold border cursor-pointer transition-colors tabular-nums"
                      style={{
                        backgroundColor: active ? accentSoft : 'var(--surface)',
                        borderColor: active ? accentColor : 'var(--outline)',
                        color: active ? accentColor : 'var(--text-secondary)',
                      }}
                    >
                      {n}x
                    </button>
                  );
                })}
              </div>
              <div
                id="sheet-repeat-preview"
                className="text-[11px] font-medium"
                style={{ color: accentColor }}
              >
                {validN
                  ? v12.repeatPreviewFinite
                      .replace('{n}', String(validN))
                      .replace('{from}', fromLabel)
                      .replace('{to}', toLabel)
                  : v12.repeatPreviewUnlimited.replace('{from}', fromLabel)}
              </div>
            </div>
          );
        })()}

        {/* Step 3: Save Button */}
        <button
          type="submit"
          id="sheet-save-btn"
          className="w-full py-4 rounded-2xl font-display font-bold text-[16px] tracking-wide active:scale-[0.98] transition-transform cursor-pointer shadow-sm"
          style={{
            backgroundColor: accentColor,
            color: kind === 'investment' ? '#FFFFFF' : 'var(--on-primary)',
          }}
        >
          {editingExpense ? t.saveChanges : t.save}
        </button>
      </form>
    </div>
  );
}
