import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  Building2,
  CreditCard,
  Download,
  FileDown,
  FileUp,
  Lock,
  Moon,
  Repeat,
  RotateCcw,
  Settings2,
  Sun,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import { pickBackupTextFile, type FileExportResult } from '../lib/fileBackup';
import {
  formatCurrency,
  getCategoryName,
  getCurrencySymbol,
  STRINGS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
} from '../lib/i18n';
import { exportMonthlyPdfReport } from '../lib/pdfReport';
import { parseBankStatement, type ImportedTransaction } from '../lib/statementImporter';
import { getV11Strings } from '../lib/v11Strings';
import type {
  AppSettings,
  Category,
  Currency,
  Expense,
  Locale,
  Profile,
  RecurringRule,
} from '../types/finance';

interface SettingsModalProps {
  open: boolean;
  activeProfile: Profile;
  settings: AppSettings;
  categories: Category[];
  expenses: Expense[];
  recurringRules: RecurringRule[];
  onClose: () => void;
  onOpenProfiles: () => void;
  onOpenCategoryManager: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateCategory: (id: string, patch: Partial<Category>) => void;
  onToggleRecurringRule: (id: string) => void;
  onDeleteRecurringRule: (id: string) => void;
  onExportCsv: () => Promise<FileExportResult>;
  onExportJson: () => Promise<FileExportResult>;
  onImportJson: (text: string) => boolean;
  onImportStatement: (items: ImportedTransaction[]) => { imported: number; skipped: number };
  onResetDemo: () => void;
  onClearAll: () => void;
}

export function SettingsModal({
  open,
  activeProfile,
  settings,
  categories,
  expenses,
  recurringRules,
  onClose,
  onOpenProfiles,
  onOpenCategoryManager,
  onUpdateSettings,
  onToggleRecurringRule,
  onDeleteRecurringRule,
  onExportCsv,
  onExportJson,
  onImportJson,
  onImportStatement,
  onResetDemo,
  onClearAll,
}: SettingsModalProps) {
  const t = STRINGS[settings.locale];
  const v = getV11Strings(settings.locale);
  const fileRef = useRef<HTMLInputElement>(null);
  const statementRef = useRef<HTMLInputElement>(null);
  const [limitText, setLimitText] = useState(String(settings.monthlyLimit || ''));
  const [pinDraft, setPinDraft] = useState(settings.appLockPin ?? '');
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setLimitText(String(settings.monthlyLimit || ''));
    setPinDraft(settings.appLockPin ?? '');
  }, [settings.monthlyLimit, settings.appLockPin, activeProfile.id, open]);

  if (!open) return null;

  const symbol = getCurrencySymbol(settings.currency);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 3000);
  };

  const handleLimitBlur = () => {
    const val = Math.max(0, Number(limitText.replace(',', '.')) || 0);
    onUpdateSettings({ monthlyLimit: val });
  };

  const handleStatementImportClick = async () => {
    try {
      const nativeRes = await pickBackupTextFile();
      if (nativeRes !== null) {
        if (nativeRes.cancelled || nativeRes.content === undefined) return;
        const parsed = parseBankStatement(nativeRes.content, categories);
        if (parsed.length === 0) {
          flash(v.statementEmpty);
          return;
        }
        const { imported, skipped } = onImportStatement(parsed);
        flash(
          v.statementImported
            .replace('{n}', String(imported))
            .replace('{s}', String(skipped))
        );
        return;
      }
      statementRef.current?.click();
    } catch {
      flash(v.statementError);
    }
  };

  const handleStatementFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBankStatement(text, categories);
      if (parsed.length === 0) {
        flash(v.statementEmpty);
        return;
      }
      const { imported, skipped } = onImportStatement(parsed);
      flash(
        v.statementImported
          .replace('{n}', String(imported))
          .replace('{s}', String(skipped))
      );
    } catch {
      flash(v.statementError);
    } finally {
      e.target.value = '';
    }
  };

  const handleExportPdf = async () => {
    const monthKey = new Date().toISOString().slice(0, 7);
    const ok = await exportMonthlyPdfReport({
      profile: activeProfile,
      locale: settings.locale,
      currency: settings.currency,
      monthKey,
      monthlyLimit: settings.monthlyLimit,
      categories,
      expenses,
    });
    flash(ok ? v.pdfOpened : t.exportError);
  };

  const handleExportCsv = async () => {
    const res = await onExportCsv();
    if (res === 'saved') flash(t.csvExported);
    else if (res === 'error') flash(t.exportError);
  };

  const handleExportJson = async () => {
    const res = await onExportJson();
    if (res === 'saved') flash(t.backupExported);
    else if (res === 'error') flash(t.exportError);
  };

  const handleImportClick = async () => {
    try {
      const nativeRes = await pickBackupTextFile();
      if (nativeRes !== null) {
        if (nativeRes.cancelled || nativeRes.content === undefined) return;
        const ok = onImportJson(nativeRes.content);
        flash(ok ? t.backupImported : t.backupError);
        return;
      }
      fileRef.current?.click();
    } catch {
      flash(t.backupError);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const ok = onImportJson(text);
      flash(ok ? t.backupImported : t.backupError);
    } catch {
      flash(t.backupError);
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={t.settingsTitle}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        className="relative w-full max-w-[480px] rounded-t-[28px] sm:rounded-[28px] px-5 pt-4 pb-6 pb-safe animate-slide-up max-h-[90dvh] overflow-y-auto space-y-5"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h2 className="font-display text-[20px] font-semibold text-[var(--text)]">
            {t.settingsTitle}
          </h2>
          <button
            type="button"
            id="settings-close-btn"
            onClick={onClose}
            aria-label={t.close}
            className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg)] cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        {feedback && (
          <div
            id="settings-feedback"
            role="status"
            className="sticky top-0 z-10 px-3.5 py-2.5 rounded-xl text-[12px] font-semibold text-center shadow-sm"
            style={{
              backgroundColor: 'var(--primary-soft)',
              color: 'var(--primary)',
            }}
          >
            {feedback}
          </div>
        )}

        {/* Active Profile Card */}
        <section
          className="p-3 rounded-2xl border flex items-center justify-between gap-3"
          style={{
            backgroundColor: 'var(--bg)',
            borderColor: 'var(--outline)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              {activeProfile.type === 'business' ? (
                <Building2 size={18} />
              ) : (
                <User size={18} />
              )}
            </div>
            <div className="min-w-0">
              <div className="text-[14px] font-semibold text-[var(--text)] truncate">
                {activeProfile.name}
              </div>
              <div className="text-[11.5px] text-[var(--text-secondary)]">
                {activeProfile.type === 'business'
                  ? t.profileBusiness
                  : t.profilePersonal}
              </div>
            </div>
          </div>
          <button
            type="button"
            id="settings-switch-profile"
            onClick={onOpenProfiles}
            className="px-3 py-1.5 rounded-full text-[12px] font-semibold border cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
              color: 'var(--primary)',
            }}
          >
            {t.switchProfile}
          </button>
        </section>

        {/* Monthly Limit */}
        <section className="space-y-2">
          <label
            htmlFor="settings-limit-input"
            className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            {t.settingsLimit}
          </label>
          <div
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border focus-within:border-[var(--primary)]"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <span className="font-semibold text-[var(--text-secondary)]">{symbol}</span>
            <input
              id="settings-limit-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={limitText}
              onChange={(e) => {
                setLimitText(e.target.value);
                const val = Math.max(0, Number(e.target.value.replace(',', '.')) || 0);
                onUpdateSettings({ monthlyLimit: val });
              }}
              onBlur={handleLimitBlur}
              className="w-full bg-transparent outline-none font-display text-[20px] font-bold text-[var(--text)] tabular-nums"
            />
          </div>
        </section>

        {/* Language (9) & Currency (8) */}
        <section className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="settings-lang-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              {t.languageLabel}
            </label>
            <select
              id="settings-lang-select"
              value={settings.locale}
              onChange={(e) => {
                const next = e.target.value as Locale;
                const meta = SUPPORTED_LOCALES.find((l) => l.code === next);
                onUpdateSettings({
                  locale: next,
                  ...(meta ? { currency: meta.defaultCurrency } : {}),
                });
              }}
              className="w-full px-3 py-2 rounded-xl border text-[13px] font-semibold outline-none focus:border-[var(--primary)] cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              {SUPPORTED_LOCALES.map((loc) => (
                <option key={loc.code} value={loc.code}>
                  {loc.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="settings-currency-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              {t.currencyLabel}
            </label>
            <select
              id="settings-currency-select"
              value={settings.currency}
              onChange={(e) =>
                onUpdateSettings({ currency: e.target.value as Currency })
              }
              className="w-full px-3 py-2 rounded-xl border text-[13px] font-semibold outline-none focus:border-[var(--primary)] cursor-pointer tabular-nums"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              {SUPPORTED_CURRENCIES.map((cur) => (
                <option key={cur.code} value={cur.code}>
                  {cur.label}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Theme */}
        <section className="space-y-1.5">
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              {t.settingsTheme}
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                id="settings-theme-light"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className="py-2 rounded-xl text-[12px] font-semibold border flex items-center justify-center gap-1 cursor-pointer"
                style={{
                  backgroundColor:
                    settings.theme === 'light' ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor:
                    settings.theme === 'light' ? 'var(--primary)' : 'var(--outline)',
                  color:
                    settings.theme === 'light' ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                <Sun size={13} />
                {t.themeLight}
              </button>
              <button
                type="button"
                id="settings-theme-dark"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className="py-2 rounded-xl text-[12px] font-semibold border flex items-center justify-center gap-1 cursor-pointer"
                style={{
                  backgroundColor:
                    settings.theme === 'dark' ? 'var(--primary-soft)' : 'var(--bg)',
                  borderColor:
                    settings.theme === 'dark' ? 'var(--primary)' : 'var(--outline)',
                  color:
                    settings.theme === 'dark' ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                <Moon size={13} />
                {t.themeDark}
              </button>
            </div>
          </div>
        </section>

        {/* Automated Recurring Rules */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Repeat size={13} />
            <span>{t.settingsRecurring}</span>
          </div>
          {recurringRules.length === 0 ? (
            <p className="text-[12px] text-[var(--text-secondary)] py-2">
              {t.noRecurring}
            </p>
          ) : (
            <div
              className="rounded-2xl border divide-y divide-[var(--outline)] overflow-hidden"
              style={{ borderColor: 'var(--outline)', backgroundColor: 'var(--bg)' }}
            >
              {recurringRules.map((rule) => {
                const cat = catMap.get(rule.categoryId);
                return (
                  <div
                    key={rule.id}
                    className="px-3 py-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div
                        className="text-[13px] font-semibold truncate"
                        style={{
                          color: rule.active ? 'var(--text)' : 'var(--text-secondary)',
                          textDecoration: rule.active ? 'none' : 'line-through',
                        }}
                      >
                        {rule.note || (cat ? getCategoryName(cat, settings.locale) : '')}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                        {t.everyDay} {rule.dayOfMonth} •{' '}
                        {formatCurrency(rule.amount, settings.locale, settings.currency)}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleRecurringRule(rule.id)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
                        style={{
                          backgroundColor: rule.active
                            ? 'var(--primary-soft)'
                            : 'var(--surface)',
                          borderColor: rule.active
                            ? 'var(--primary)'
                            : 'var(--outline)',
                          color: rule.active
                            ? 'var(--primary)'
                            : 'var(--text-secondary)',
                        }}
                      >
                        {rule.active ? 'ON' : 'OFF'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteRecurringRule(rule.id)}
                        aria-label={t.delete}
                        className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--alert)] cursor-pointer"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Categories & Budgets Manager Launcher */}
        <section className="space-y-2">
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.settingsCategories}
          </span>
          <button
            type="button"
            id="settings-manage-categories"
            onClick={onOpenCategoryManager}
            className="w-full px-3.5 py-3 rounded-2xl border flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
              color: 'var(--text)',
            }}
          >
            <span className="flex items-center gap-2 text-[13.5px] font-semibold">
              <Settings2 size={16} className="text-[var(--primary)]" />
              {v.manageCategories}
            </span>
            <span className="text-[12px] font-semibold text-[var(--primary)] tabular-nums">
              {categories.length}
            </span>
          </button>
        </section>

        {/* Credit Card Settings */}
        <section className="space-y-2">
          <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <CreditCard size={13} />
            <span>{v.creditCardTitle}</span>
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {v.closingDay}
              </label>
              <input
                id="settings-cc-closing"
                type="number"
                min={1}
                max={31}
                value={settings.creditCardClosingDay ?? ''}
                placeholder="20"
                onChange={(e) => {
                  const n = Number(e.target.value);
                  onUpdateSettings({
                    creditCardClosingDay:
                      n >= 1 && n <= 31 ? n : undefined,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border text-[13px] font-semibold outline-none tabular-nums"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text)',
                }}
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {v.dueDay}
              </label>
              <input
                id="settings-cc-due"
                type="number"
                min={1}
                max={31}
                value={settings.creditCardDueDay ?? ''}
                placeholder="28"
                onChange={(e) => {
                  const n = Number(e.target.value);
                  onUpdateSettings({
                    creditCardDueDay: n >= 1 && n <= 31 ? n : undefined,
                  });
                }}
                className="w-full px-3 py-2 rounded-xl border text-[13px] font-semibold outline-none tabular-nums"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text)',
                }}
              />
            </div>
          </div>
        </section>

        {/* Daily Reminder */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Bell size={13} />
              <span>{v.dailyReminderTitle}</span>
            </div>
            <button
              type="button"
              id="settings-daily-toggle"
              onClick={() =>
                onUpdateSettings({
                  dailyReminderEnabled: !settings.dailyReminderEnabled,
                  dailyReminderTime: settings.dailyReminderTime || '20:00',
                })
              }
              className="px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
              style={{
                backgroundColor: settings.dailyReminderEnabled
                  ? 'var(--primary-soft)'
                  : 'var(--bg)',
                borderColor: settings.dailyReminderEnabled
                  ? 'var(--primary)'
                  : 'var(--outline)',
                color: settings.dailyReminderEnabled
                  ? 'var(--primary)'
                  : 'var(--text-secondary)',
              }}
            >
              {settings.dailyReminderEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            {v.dailyReminderDesc}
          </p>
          {settings.dailyReminderEnabled && (
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[var(--text)]">
                {v.reminderTime}
              </span>
              <input
                id="settings-daily-time"
                type="time"
                value={settings.dailyReminderTime || '20:00'}
                onChange={(e) =>
                  onUpdateSettings({ dailyReminderTime: e.target.value })
                }
                className="px-3 py-1.5 rounded-xl border text-[13px] font-semibold outline-none tabular-nums"
                style={{
                  backgroundColor: 'var(--bg)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text)',
                }}
              />
            </div>
          )}
        </section>

        {/* App Lock (PIN / Biometric) */}
        <section className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
              <Lock size={13} />
              <span>{v.appLockTitle}</span>
            </div>
            <button
              type="button"
              id="settings-lock-toggle"
              onClick={() => {
                if (settings.appLockEnabled) {
                  onUpdateSettings({ appLockEnabled: false });
                } else {
                  onUpdateSettings({ appLockEnabled: true });
                }
              }}
              className="px-3 py-1 rounded-full text-[11px] font-semibold border cursor-pointer"
              style={{
                backgroundColor: settings.appLockEnabled
                  ? 'var(--primary-soft)'
                  : 'var(--bg)',
                borderColor: settings.appLockEnabled
                  ? 'var(--primary)'
                  : 'var(--outline)',
                color: settings.appLockEnabled
                  ? 'var(--primary)'
                  : 'var(--text-secondary)',
              }}
            >
              {settings.appLockEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            {v.appLockDesc}
          </p>
          {settings.appLockEnabled && (
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <input
                  id="settings-pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder={v.setPin}
                  className="flex-1 px-3 py-2 rounded-xl border text-[14px] font-semibold outline-none tabular-nums tracking-[0.25em]"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--outline)',
                    color: 'var(--text)',
                  }}
                />
                <button
                  type="button"
                  id="settings-pin-save"
                  onClick={() => {
                    if (!/^\d{4}$/.test(pinDraft)) {
                      flash(v.pinMustBe4);
                      return;
                    }
                    onUpdateSettings({ appLockEnabled: true, appLockPin: pinDraft });
                    flash(v.pinSaved);
                  }}
                  className="px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer"
                  style={{
                    backgroundColor: 'var(--primary)',
                    color: 'var(--on-primary)',
                  }}
                >
                  {v.saveLabel}
                </button>
              </div>
              <label className="flex items-center gap-2 text-[12px] text-[var(--text-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.appLockUseDeviceBiometric)}
                  onChange={(e) =>
                    onUpdateSettings({
                      appLockUseDeviceBiometric: e.target.checked,
                    })
                  }
                  className="accent-[var(--primary)]"
                />
                <span>{v.biometricOption}</span>
              </label>
            </div>
          )}
        </section>

        {/* Export / Backup / Statement Import / Reset */}
        <section className="space-y-2">
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.settingsData}
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              id="settings-export-csv"
              onClick={() => void handleExportCsv()}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              <Download size={14} />
              {t.exportCsv}
            </button>
            <button
              type="button"
              id="settings-export-pdf"
              onClick={() => void handleExportPdf()}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              <FileDown size={14} />
              {v.exportPdf}
            </button>
            <button
              type="button"
              id="settings-export-json"
              onClick={() => void handleExportJson()}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              <Download size={14} />
              {t.exportBackup}
            </button>
            <button
              type="button"
              id="settings-import-json"
              onClick={() => void handleImportClick()}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            >
              <Upload size={14} />
              {t.importBackup}
            </button>
            <button
              type="button"
              id="settings-import-statement"
              onClick={() => void handleStatementImportClick()}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--primary)',
              }}
            >
              <FileUp size={14} />
              {v.importStatement}
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemo();
                flash(t.demoLoaded);
              }}
              className="py-2.5 px-3 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              style={{
                backgroundColor: 'var(--bg)',
                borderColor: 'var(--outline)',
                color: 'var(--primary)',
              }}
            >
              <RotateCcw size={14} />
              {t.resetDemo}
            </button>
          </div>
          <input
            ref={fileRef}
            id="settings-import-input"
            type="file"
            accept=".json,application/json,text/plain,*/*"
            onChange={(e) => void handleFileChange(e)}
            className="hidden"
          />
          <input
            ref={statementRef}
            id="settings-statement-input"
            type="file"
            accept=".csv,.ofx,.qfx,.txt,*/*"
            onChange={(e) => void handleStatementFileChange(e)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.confirmClear)) {
                onClearAll();
                onClose();
              }
            }}
            className="w-full py-2.5 rounded-xl border text-[12px] font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: 'var(--alert-soft)',
              borderColor: 'transparent',
              color: 'var(--alert)',
            }}
          >
            <Trash2 size={14} />
            {t.clearAll}
          </button>
        </section>
      </div>
    </div>
  );
}
