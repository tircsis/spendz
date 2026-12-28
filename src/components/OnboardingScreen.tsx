import { useState } from 'react';
import { ArrowRight, Building2, Globe, Sparkles, User, X } from 'lucide-react';
import {
  getCurrencySymbol,
  getDefaultLimitForCurrency,
  STRINGS,
  SUPPORTED_CURRENCIES,
  SUPPORTED_LOCALES,
} from '../lib/i18n';
import type { Currency, Locale, ProfileType } from '../types/finance';
import { EconiqLogo } from './EconiqLogo';

interface OnboardingScreenProps {
  initialLocale: Locale;
  initialCurrency: Currency;
  onComplete: (opts: {
    name: string;
    type: ProfileType;
    locale: Locale;
    currency: Currency;
    monthlyLimit: number;
    withDemoData: boolean;
  }) => void;
  onCancel?: () => void;
}

export function OnboardingScreen({
  initialLocale,
  initialCurrency,
  onComplete,
  onCancel,
}: OnboardingScreenProps) {
  const [profileType, setProfileType] = useState<ProfileType>('personal');
  const [name, setName] = useState('');
  const [nameError, setNameError] = useState('');
  const [locale, setLocale] = useState<Locale>(initialLocale);
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const [limitInput, setLimitInput] = useState<string>(
    String(getDefaultLimitForCurrency(initialCurrency))
  );

  const t = STRINGS[locale];
  const symbol = getCurrencySymbol(currency);

  const handleChangeLocale = (nextLocale: Locale) => {
    setLocale(nextLocale);
    const meta = SUPPORTED_LOCALES.find((l) => l.code === nextLocale);
    if (meta) {
      setCurrency(meta.defaultCurrency);
      setLimitInput(String(getDefaultLimitForCurrency(meta.defaultCurrency)));
    }
  };

  const handleChangeCurrency = (nextCurrency: Currency) => {
    setCurrency(nextCurrency);
    setLimitInput(String(getDefaultLimitForCurrency(nextCurrency)));
  };

  const parsedLimit = Math.max(0, Number(limitInput.replace(',', '.')) || 0);

  const handleSubmit = (withDemoData: boolean) => {
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError(t.profileNameRequired);
      return;
    }
    onComplete({
      name: trimmed,
      type: profileType,
      locale,
      currency,
      monthlyLimit: parsedLimit,
      withDemoData,
    });
  };

  return (
    <div className="econiq-shell px-6 py-8 justify-between">
      <div className="space-y-5 animate-pop-in">
        {/* Brand header */}
        <div className="flex items-start justify-between gap-3 pt-2">
          <div className="space-y-3">
            <EconiqLogo size={52} />
            <div className="space-y-1">
              <h1 className="font-display text-[26px] leading-[32px] font-bold tracking-tight text-[var(--text)]">
                {onCancel ? t.newProfile : t.appTitle}
              </h1>
              <p className="text-[14px] leading-[20px] text-[var(--primary)] font-medium">
                {t.slogan}
              </p>
              <p className="text-[13px] leading-[19px] text-[var(--text-secondary)]">
                {t.onboardingSubtitle}
              </p>
            </div>
          </div>
          {onCancel && (
            <button
              type="button"
              id="onboard-cancel-btn"
              onClick={onCancel}
              aria-label={t.cancel}
              className="p-2 rounded-full border text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer shrink-0"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--outline)',
              }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        {/* Step 1: Profile Type (Personal | Business) */}
        <div className="space-y-2">
          <label className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.profileTypeLabel}
          </label>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              id="onboard-type-personal"
              onClick={() => setProfileType('personal')}
              className="p-3.5 rounded-2xl border flex items-center gap-3 text-start transition-all cursor-pointer"
              style={{
                backgroundColor:
                  profileType === 'personal'
                    ? 'var(--primary-soft)'
                    : 'var(--surface)',
                borderColor:
                  profileType === 'personal'
                    ? 'var(--primary)'
                    : 'var(--outline)',
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor:
                    profileType === 'personal'
                      ? 'var(--primary)'
                      : 'var(--bg)',
                  color:
                    profileType === 'personal'
                      ? 'var(--on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                <User size={18} />
              </div>
              <span className="text-[14px] font-semibold text-[var(--text)] truncate">
                {t.profilePersonal}
              </span>
            </button>
            <button
              type="button"
              id="onboard-type-business"
              onClick={() => setProfileType('business')}
              className="p-3.5 rounded-2xl border flex items-center gap-3 text-start transition-all cursor-pointer"
              style={{
                backgroundColor:
                  profileType === 'business'
                    ? 'var(--primary-soft)'
                    : 'var(--surface)',
                borderColor:
                  profileType === 'business'
                    ? 'var(--primary)'
                    : 'var(--outline)',
              }}
            >
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor:
                    profileType === 'business'
                      ? 'var(--primary)'
                      : 'var(--bg)',
                  color:
                    profileType === 'business'
                      ? 'var(--on-primary)'
                      : 'var(--text-secondary)',
                }}
              >
                <Building2 size={18} />
              </div>
              <span className="text-[14px] font-semibold text-[var(--text)] truncate">
                {t.profileBusiness}
              </span>
            </button>
          </div>
        </div>

        {/* Step 2: Profile Name */}
        <div className="space-y-2">
          <label
            htmlFor="onboard-name-input"
            className="text-[12px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            {t.profileNameLabel}
          </label>
          <input
            id="onboard-name-input"
            type="text"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError('');
            }}
            placeholder={
              profileType === 'personal'
                ? t.profileNamePlaceholderPersonal
                : t.profileNamePlaceholderBusiness
            }
            className="w-full px-4 py-3 rounded-2xl border text-[15px] font-medium outline-none focus:border-[var(--primary)] transition-colors"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: nameError ? 'var(--alert)' : 'var(--outline)',
              color: 'var(--text)',
            }}
          />
          {nameError && (
            <p className="text-[12px] font-medium text-[var(--alert)]">
              {nameError}
            </p>
          )}
        </div>

        {/* Language (9 languages) & Currency (8 currencies) */}
        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="onboard-lang-select"
              className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              <Globe size={12} />
              <span>{t.languageLabel}</span>
            </label>
            <select
              id="onboard-lang-select"
              value={locale}
              onChange={(e) => handleChangeLocale(e.target.value as Locale)}
              className="w-full px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold outline-none focus:border-[var(--primary)] cursor-pointer"
              style={{
                backgroundColor: 'var(--surface)',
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
              htmlFor="onboard-currency-select"
              className="block text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              {t.currencyLabel}
            </label>
            <select
              id="onboard-currency-select"
              value={currency}
              onChange={(e) => handleChangeCurrency(e.target.value as Currency)}
              className="w-full px-3 py-2.5 rounded-xl border text-[13.5px] font-semibold outline-none focus:border-[var(--primary)] cursor-pointer tabular-nums"
              style={{
                backgroundColor: 'var(--surface)',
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
        </div>

        {/* Monthly Limit Input */}
        <div className="econiq-card p-4 space-y-2.5">
          <label
            htmlFor="onboard-limit-input"
            className="block text-[13px] font-semibold text-[var(--text)]"
          >
            {t.monthlyLimitLabel}
          </label>
          <div
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl border focus-within:border-[var(--primary)] transition-colors"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <span className="font-display text-[20px] font-bold text-[var(--text-secondary)] select-none">
              {symbol}
            </span>
            <input
              id="onboard-limit-input"
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
              placeholder="0"
              className="w-full bg-transparent outline-none font-display text-[24px] font-bold text-[var(--text)] tabular-nums"
            />
          </div>
          <p className="text-[11.5px] text-[var(--text-secondary)]">
            {t.monthlyLimitHint}
          </p>
        </div>
      </div>

      {/* Actions */}
      <div className="space-y-2.5 pt-6">
        <button
          type="button"
          id="onboard-start-demo"
          onClick={() => handleSubmit(true)}
          className="w-full py-3.5 px-5 rounded-2xl font-semibold text-[15px] flex items-center justify-center gap-2 shadow-sm active:scale-[0.98] transition-transform cursor-pointer"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)',
          }}
        >
          <Sparkles size={18} />
          <span>{t.startWithDemo}</span>
          <ArrowRight size={18} />
        </button>
        <button
          type="button"
          id="onboard-start-blank"
          onClick={() => handleSubmit(false)}
          className="w-full py-3 px-5 rounded-2xl font-medium text-[14px] border active:scale-[0.98] transition-all cursor-pointer"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
            color: 'var(--text-secondary)',
          }}
        >
          {t.startBlank}
        </button>
      </div>
    </div>
  );
}
