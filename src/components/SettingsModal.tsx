import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Download,
  Moon,
  Repeat,
  RotateCcw,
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
import type {
  AppSettings,
  Category,
  Currency,
  Locale,
  Profile,
  RecurringRule,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

interface SettingsModalProps {
  open: boolean;
  activeProfile: Profile;
  settings: AppSettings;
  categories: Category[];
  recurringRules: RecurringRule[];
  onClose: () => void;
  onOpenProfiles: () => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onUpdateCategory: (id: string, patch: Partial<Category>) => void;
  onToggleRecurringRule: (id: string) => void;
  onDeleteRecurringRule: (id: string) => void;
  onExportCsv: () => Promise<FileExportResult>;
  onExportJson: () => Promise<FileExportResult>;
  onImportJson: (text: string) => boolean;
  onResetDemo: () => void;
  onClearAll: () => void;
}

export function SettingsModal({
  open,
  activeProfile,
  settings,
  categories,
  recurringRules,
  onClose,
  onOpenProfiles,
  onUpdateSettings,
  onUpdateCategory,
  onToggleRecurringRule,
  onDeleteRecurringRule,
  onExportCsv,
  onExportJson,
  onImportJson,
  onResetDemo,
  onClearAll,
}: SettingsModalProps) {
  const t = STRINGS[settings.locale];
  const fileRef = useRef<HTMLInputElement>(null);
  const [limitText, setLimitText] = useState(String(settings.monthlyLimit || ''));
  const [feedback, setFeedback] = useState('');

  useEffect(() => {
    setLimitText(String(settings.monthlyLimit || ''));
  }, [settings.monthlyLimit, activeProfile.id, open]);

  if (!open) return null;

  const symbol = getCurrencySymbol(settings.currency);
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const flash = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(''), 2600);
  };

  const handleLimitBlur = () => {
    const val = Math.max(0, Number(limitText.replace(',', '.')) || 0);
    onUpdateSettings({ monthlyLimit: val });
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

        {/* Categories (toggle Essential / Flexible) */}
        <section className="space-y-2">
          <span className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.settingsCategories}
          </span>
          <div
            className="rounded-2xl border divide-y divide-[var(--outline)] overflow-hidden"
            style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}
          >
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() =>
                  onUpdateCategory(cat.id, {
                    type: cat.type === 'essential' ? 'flexible' : 'essential',
                  })
                }
                className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 text-left cursor-pointer hover:opacity-85 transition-opacity"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CategoryIcon
                    name={cat.icon}
                    size={16}
                    className="text-[var(--text-secondary)] shrink-0"
                  />
                  <span className="text-[13px] font-medium text-[var(--text)]">
                    {getCategoryName(cat, settings.locale)}
                  </span>
                </div>
                <span
                  className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full shrink-0"
                  style={{
                    backgroundColor:
                      cat.type === 'essential'
                        ? 'var(--primary-soft)'
                        : 'var(--warn-soft)',
                    color:
                      cat.type === 'essential'
                        ? 'var(--primary)'
                        : 'var(--warn-text)',
                  }}
                >
                  {cat.type === 'essential' ? t.essentialTag : t.flexibleTag}
                </span>
              </button>
            ))}
          </div>
        </section>

        {/* Export / Backup / Reset */}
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
