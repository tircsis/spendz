import type { Category, Currency, Locale, SpecificExpensePreset } from '../types/finance';

export interface LocaleMeta {
  code: Locale;
  label: string;
  shortLabel: string;
  defaultCurrency: Currency;
  rtl?: boolean;
  ocrLang: string;
}

export interface CurrencyMeta {
  code: Currency;
  symbol: string;
  label: string;
  defaultLimit: number;
  zeroDecimal?: boolean;
}

export const SUPPORTED_LOCALES: LocaleMeta[] = [
  { code: 'en-US', label: 'English', shortLabel: 'EN', defaultCurrency: 'USD', ocrLang: 'eng' },
  { code: 'pt-BR', label: 'Português', shortLabel: 'PT', defaultCurrency: 'BRL', ocrLang: 'por' },
  { code: 'es-ES', label: 'Español', shortLabel: 'ES', defaultCurrency: 'EUR', ocrLang: 'spa' },
  { code: 'fr-FR', label: 'Français', shortLabel: 'FR', defaultCurrency: 'EUR', ocrLang: 'fra' },
  { code: 'de-DE', label: 'Deutsch', shortLabel: 'DE', defaultCurrency: 'EUR', ocrLang: 'deu' },
  { code: 'ja-JP', label: '日本語', shortLabel: 'JA', defaultCurrency: 'JPY', ocrLang: 'jpn' },
  { code: 'hi-IN', label: 'हिन्दी', shortLabel: 'HI', defaultCurrency: 'INR', ocrLang: 'hin' },
  { code: 'ar-SA', label: 'العربية', shortLabel: 'AR', defaultCurrency: 'SAR', rtl: true, ocrLang: 'ara' },
  { code: 'ru-RU', label: 'Русский', shortLabel: 'RU', defaultCurrency: 'RUB', ocrLang: 'rus' },
];

/**
 * 52 local national currencies covering Portuguese, English, Spanish, French,
 * German, Japanese, Hindi, Arabic, and Russian speaking nations plus major global economies.
 */
export const SUPPORTED_CURRENCIES: CurrencyMeta[] = [
  // Global / Primary
  { code: 'USD', symbol: '$', label: 'USD ($) — USA', defaultLimit: 2500 },
  { code: 'BRL', symbol: 'R$', label: 'BRL (R$) — Brasil', defaultLimit: 4500 },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Eurozone', defaultLimit: 2200 },
  { code: 'GBP', symbol: '£', label: 'GBP (£) — UK', defaultLimit: 2000 },
  { code: 'JPY', symbol: '¥', label: 'JPY (¥) — 日本', defaultLimit: 250000, zeroDecimal: true },
  { code: 'INR', symbol: '₹', label: 'INR (₹) — भारत', defaultLimit: 60000 },
  { code: 'RUB', symbol: '₽', label: 'RUB (₽) — Россия', defaultLimit: 90000 },
  { code: 'SAR', symbol: 'ر.س', label: 'SAR (ر.س) — السعودية', defaultLimit: 6000 },

  // Portuguese-speaking nations
  { code: 'AOA', symbol: 'Kz', label: 'AOA (Kz) — Angola', defaultLimit: 500000 },
  { code: 'MZN', symbol: 'MT', label: 'MZN (MT) — Moçambique', defaultLimit: 45000 },
  { code: 'CVE', symbol: '$', label: 'CVE ($) — Cabo Verde', defaultLimit: 80000 },

  // Spanish-speaking nations (Americas)
  { code: 'MXN', symbol: '$', label: 'MXN ($) — México', defaultLimit: 22000 },
  { code: 'ARS', symbol: '$', label: 'ARS ($) — Argentina', defaultLimit: 900000 },
  { code: 'CLP', symbol: '$', label: 'CLP ($) — Chile', defaultLimit: 900000, zeroDecimal: true },
  { code: 'COP', symbol: '$', label: 'COP ($) — Colombia', defaultLimit: 3500000, zeroDecimal: true },
  { code: 'PEN', symbol: 'S/', label: 'PEN (S/) — Perú', defaultLimit: 3500 },
  { code: 'UYU', symbol: '$U', label: 'UYU ($U) — Uruguay', defaultLimit: 40000 },
  { code: 'PYG', symbol: '₲', label: 'PYG (₲) — Paraguay', defaultLimit: 5000000, zeroDecimal: true },
  { code: 'BOB', symbol: 'Bs', label: 'BOB (Bs) — Bolivia', defaultLimit: 6000 },
  { code: 'DOP', symbol: 'RD$', label: 'DOP (RD$) — Rep. Dom.', defaultLimit: 50000 },
  { code: 'CRC', symbol: '₡', label: 'CRC (₡) — Costa Rica', defaultLimit: 500000 },
  { code: 'GTQ', symbol: 'Q', label: 'GTQ (Q) — Guatemala', defaultLimit: 8000 },

  // English / German / French nations
  { code: 'CAD', symbol: 'CA$', label: 'CAD (CA$) — Canada', defaultLimit: 3200 },
  { code: 'AUD', symbol: 'A$', label: 'AUD (A$) — Australia', defaultLimit: 3500 },
  { code: 'NZD', symbol: 'NZ$', label: 'NZD (NZ$) — New Zealand', defaultLimit: 3800 },
  { code: 'CHF', symbol: 'CHF', label: 'CHF — Schweiz / Suisse', defaultLimit: 3000 },
  { code: 'XOF', symbol: 'CFA', label: 'XOF (CFA) — Afrique Ouest', defaultLimit: 400000, zeroDecimal: true },
  { code: 'XAF', symbol: 'FCFA', label: 'XAF (FCFA) — Afrique Cent.', defaultLimit: 400000, zeroDecimal: true },
  { code: 'ZAR', symbol: 'R', label: 'ZAR (R) — South Africa', defaultLimit: 20000 },
  { code: 'NGN', symbol: '₦', label: 'NGN (₦) — Nigeria', defaultLimit: 500000 },

  // Arabic-speaking nations
  { code: 'AED', symbol: 'د.إ', label: 'AED (د.إ) — الإمارات', defaultLimit: 8000 },
  { code: 'EGP', symbol: 'E£', label: 'EGP (E£) — مصر', defaultLimit: 25000 },
  { code: 'QAR', symbol: 'ر.ق', label: 'QAR (ر.ق) — قطر', defaultLimit: 8000 },
  { code: 'KWD', symbol: 'د.ك', label: 'KWD (د.ك) — الكويت', defaultLimit: 700 },
  { code: 'BHD', symbol: 'د.ب', label: 'BHD (د.ب) — البحرين', defaultLimit: 800 },
  { code: 'OMR', symbol: 'ر.ع', label: 'OMR (ر.ع) — عمان', defaultLimit: 800 },
  { code: 'JOD', symbol: 'د.أ', label: 'JOD (د.أ) — الأردن', defaultLimit: 1200 },
  { code: 'MAD', symbol: 'د.م', label: 'MAD (د.م) — المغرب', defaultLimit: 10000 },
  { code: 'DZD', symbol: 'د.ج', label: 'DZD (د.ج) — الجزائر', defaultLimit: 120000 },
  { code: 'TND', symbol: 'د.ت', label: 'TND (د.ت) — تونس', defaultLimit: 3000 },

  // Russian / Eastern Europe / Eurasia
  { code: 'KZT', symbol: '₸', label: 'KZT (₸) — Қазақстан', defaultLimit: 450000 },
  { code: 'BYN', symbol: 'Br', label: 'BYN (Br) — Беларусь', defaultLimit: 3000 },
  { code: 'UAH', symbol: '₴', label: 'UAH (₴) — Україна', defaultLimit: 40000 },
  { code: 'PLN', symbol: 'zł', label: 'PLN (zł) — Polska', defaultLimit: 7000 },
  { code: 'SEK', symbol: 'kr', label: 'SEK (kr) — Sverige', defaultLimit: 22000 },
  { code: 'NOK', symbol: 'kr', label: 'NOK (kr) — Norge', defaultLimit: 24000 },
  { code: 'TRY', symbol: '₺', label: 'TRY (₺) — Türkiye', defaultLimit: 45000 },

  // Asia-Pacific
  { code: 'SGD', symbol: 'S$', label: 'SGD (S$) — Singapore', defaultLimit: 3200 },
  { code: 'HKD', symbol: 'HK$', label: 'HKD (HK$) — Hong Kong', defaultLimit: 18000 },
  { code: 'CNY', symbol: '¥', label: 'CNY (¥) — 中国', defaultLimit: 12000 },
  { code: 'KRW', symbol: '₩', label: 'KRW (₩) — 한국', defaultLimit: 2500000, zeroDecimal: true },
  { code: 'PHP', symbol: '₱', label: 'PHP (₱) — Philippines', defaultLimit: 50000 },
];

export function isRtlLocale(locale: Locale): boolean {
  return SUPPORTED_LOCALES.find((l) => l.code === locale)?.rtl === true;
}

export function getOcrLang(locale: Locale): string {
  return SUPPORTED_LOCALES.find((l) => l.code === locale)?.ocrLang ?? 'eng';
}

export function getCurrencySymbol(currency: Currency): string {
  return SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.symbol ?? currency;
}

export function getDefaultLimitForCurrency(currency: Currency): number {
  return SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.defaultLimit ?? 2500;
}

export const CATEGORY_NAMES: Record<string, Record<Locale, string>> = {
  housing: { 'pt-BR': 'Moradia', 'en-US': 'Housing', 'es-ES': 'Vivienda', 'fr-FR': 'Logement', 'ja-JP': '住居', 'de-DE': 'Wohnen', 'hi-IN': 'आवास', 'ar-SA': 'السكن', 'ru-RU': 'Жильё' },
  groceries: { 'pt-BR': 'Mercado', 'en-US': 'Groceries', 'es-ES': 'Mercado', 'fr-FR': 'Courses', 'ja-JP': '食料品', 'de-DE': 'Einkauf', 'hi-IN': 'किराना', 'ar-SA': 'بقالة', 'ru-RU': 'Продукты' },
  dining: { 'pt-BR': 'Fora', 'en-US': 'Dining Out', 'es-ES': 'Comer fuera', 'fr-FR': 'Restos', 'ja-JP': '外食', 'de-DE': 'Essen', 'hi-IN': 'बाहर खाना', 'ar-SA': 'مطاعم', 'ru-RU': 'Кафе' },
  transport: { 'pt-BR': 'Transporte', 'en-US': 'Transport', 'es-ES': 'Transporte', 'fr-FR': 'Transport', 'ja-JP': '交通', 'de-DE': 'Verkehr', 'hi-IN': 'यातायात', 'ar-SA': 'مواصلات', 'ru-RU': 'Транспорт' },
  health: { 'pt-BR': 'Saúde/Educ.', 'en-US': 'Health/Educ.', 'es-ES': 'Salud/Educ.', 'fr-FR': 'Santé/Éduc.', 'ja-JP': '健康・教育', 'de-DE': 'Gesundheit', 'hi-IN': 'स्वास्थ्य/शिक्षा', 'ar-SA': 'صحة/تعليم', 'ru-RU': 'Здоровье' },
  leisure: { 'pt-BR': 'Lazer', 'en-US': 'Leisure', 'es-ES': 'Ocio', 'fr-FR': 'Loisirs', 'ja-JP': '娯楽', 'de-DE': 'Freizeit', 'hi-IN': 'मनोरंजन', 'ar-SA': 'ترفيه', 'ru-RU': 'Досуг' },
  subscriptions: { 'pt-BR': 'Assinaturas', 'en-US': 'Subscriptions', 'es-ES': 'Suscripciones', 'fr-FR': 'Abonnements', 'ja-JP': 'サブスク', 'de-DE': 'Abos', 'hi-IN': 'सब्सक्रिप्शन', 'ar-SA': 'اشتراكات', 'ru-RU': 'Подписки' },
  other: { 'pt-BR': 'Outros', 'en-US': 'Other', 'es-ES': 'Otros', 'fr-FR': 'Autres', 'ja-JP': 'その他', 'de-DE': 'Sonstiges', 'hi-IN': 'अन्य', 'ar-SA': 'أخرى', 'ru-RU': 'Другое' },
  salary: { 'pt-BR': 'Salário', 'en-US': 'Salary', 'es-ES': 'Salario', 'fr-FR': 'Salaire', 'ja-JP': '給与', 'de-DE': 'Gehalt', 'hi-IN': 'वेतन', 'ar-SA': 'راتب', 'ru-RU': 'Зарплата' },
  freelance: { 'pt-BR': 'Freelance', 'en-US': 'Freelance', 'es-ES': 'Freelance', 'fr-FR': 'Freelance', 'ja-JP': '副業', 'de-DE': 'Freelance', 'hi-IN': 'फ्रीलांस', 'ar-SA': 'عمل حر', 'ru-RU': 'Фриланс' },
  dividends: { 'pt-BR': 'Rendimentos', 'en-US': 'Returns', 'es-ES': 'Rendimientos', 'fr-FR': 'Revenus', 'ja-JP': '配当', 'de-DE': 'Erträge', 'hi-IN': 'लाभ', 'ar-SA': 'عوائد', 'ru-RU': 'Доход' },
  other_income: { 'pt-BR': 'Outras', 'en-US': 'Other', 'es-ES': 'Otros', 'fr-FR': 'Autres', 'ja-JP': 'その他', 'de-DE': 'Sonstige', 'hi-IN': 'अन्य', 'ar-SA': 'أخرى', 'ru-RU': 'Прочее' },
  emergency: { 'pt-BR': 'Reserva', 'en-US': 'Emergency', 'es-ES': 'Reserva', 'fr-FR': 'Épargne', 'ja-JP': '予備費', 'de-DE': 'Rücklage', 'hi-IN': 'आपातकालीन', 'ar-SA': 'طوارئ', 'ru-RU': 'Резерв' },
  fixed_income: { 'pt-BR': 'Renda Fixa', 'en-US': 'Fixed Income', 'es-ES': 'Renta fija', 'fr-FR': 'Taux fixe', 'ja-JP': '債券', 'de-DE': 'Festgeld', 'hi-IN': 'फिक्स्ड इनकम', 'ar-SA': 'دخل ثابت', 'ru-RU': 'Вклады' },
  stocks: { 'pt-BR': 'Ações/FIIs', 'en-US': 'Stocks/ETFs', 'es-ES': 'Acciones/ETF', 'fr-FR': 'Actions/ETF', 'ja-JP': '株式/ETF', 'de-DE': 'Aktien/ETF', 'hi-IN': 'शेयर/ETF', 'ar-SA': 'أسهم', 'ru-RU': 'Акции' },
  other_invest: { 'pt-BR': 'Outros', 'en-US': 'Other', 'es-ES': 'Otros', 'fr-FR': 'Autres', 'ja-JP': 'その他', 'de-DE': 'Sonstige', 'hi-IN': 'अन्य', 'ar-SA': 'أخرى', 'ru-RU': 'Прочее' },
};

export const PRESET_LABELS: Record<string, Record<Locale, string>> = {
  luz: { 'pt-BR': 'Luz', 'en-US': 'Electricity', 'es-ES': 'Luz', 'fr-FR': 'Électricité', 'ja-JP': '電気代', 'de-DE': 'Strom', 'hi-IN': 'बिजली', 'ar-SA': 'كهرباء', 'ru-RU': 'Электричество' },
  agua: { 'pt-BR': 'Água', 'en-US': 'Water', 'es-ES': 'Agua', 'fr-FR': 'Eau', 'ja-JP': '水道代', 'de-DE': 'Wasser', 'hi-IN': 'पानी', 'ar-SA': 'ماء', 'ru-RU': 'Вода' },
  internet: { 'pt-BR': 'Internet', 'en-US': 'Internet', 'es-ES': 'Internet', 'fr-FR': 'Internet', 'ja-JP': 'ネット', 'de-DE': 'Internet', 'hi-IN': 'इंटरनेट', 'ar-SA': 'إنترنت', 'ru-RU': 'Интернет' },
  consorcio: { 'pt-BR': 'Consórcio', 'en-US': 'Consortium', 'es-ES': 'Consorcio', 'fr-FR': 'Financement', 'ja-JP': '積立ローン', 'de-DE': 'Sparplan', 'hi-IN': 'किस्त', 'ar-SA': 'قسط', 'ru-RU': 'Рассрочка' },
  mensalidade: { 'pt-BR': 'Mensalidade', 'en-US': 'Tuition', 'es-ES': 'Matrícula', 'fr-FR': 'Scolarité', 'ja-JP': '学費', 'de-DE': 'Studiengeb.', 'hi-IN': 'फीस', 'ar-SA': 'أقساط دراسة', 'ru-RU': 'Обучение' },
  aluguel: { 'pt-BR': 'Aluguel', 'en-US': 'Rent', 'es-ES': 'Alquiler', 'fr-FR': 'Loyer', 'ja-JP': '家賃', 'de-DE': 'Miete', 'hi-IN': 'किराया', 'ar-SA': 'إيجار', 'ru-RU': 'Аренда' },
  condominio: { 'pt-BR': 'Condomínio', 'en-US': 'HOA / Condo', 'es-ES': 'Comunidad', 'fr-FR': 'Charges', 'ja-JP': '管理費', 'de-DE': 'Nebenkosten', 'hi-IN': 'मेंटेनेंस', 'ar-SA': 'صيانة', 'ru-RU': 'ЖКУ' },
  celular: { 'pt-BR': 'Celular', 'en-US': 'Mobile Plan', 'es-ES': 'Móvil', 'fr-FR': 'Mobile', 'ja-JP': '携帯代', 'de-DE': 'Handy', 'hi-IN': 'मोबाइल', 'ar-SA': 'جوال', 'ru-RU': 'Связь' },
};

let currencyPrivacyMasked = false;

export function setCurrencyPrivacyMask(masked: boolean): void {
  currencyPrivacyMasked = masked;
}

export function isCurrencyPrivacyMasked(): boolean {
  return currencyPrivacyMasked;
}

export function getCategoryName(cat: Category, locale: Locale): string {
  if (cat.custom) {
    return locale === 'pt-BR' ? cat.namePt || cat.nameEn : cat.nameEn || cat.namePt;
  }
  return CATEGORY_NAMES[cat.id]?.[locale] ?? (locale === 'pt-BR' ? cat.namePt : cat.nameEn);
}

export function getPresetLabel(preset: SpecificExpensePreset, locale: Locale): string {
  return PRESET_LABELS[preset.id]?.[locale] ?? (locale === 'pt-BR' ? preset.labelPt : preset.labelEn);
}

export function formatCurrency(
  value: number,
  locale: Locale,
  currency: Currency,
  reveal = false
): string {
  if (currencyPrivacyMasked && !reveal) {
    return `${getCurrencySymbol(currency)} ••••`;
  }
  const zeroDec = SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.zeroDecimal;
  const minFrac = zeroDec ? 0 : Math.abs(value) % 1 === 0 ? 0 : 2;
  const maxFrac = zeroDec ? 0 : 2;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: maxFrac,
    }).format(value);
  } catch {
    const sym = getCurrencySymbol(currency);
    return `${sym} ${value.toLocaleString(locale, { minimumFractionDigits: minFrac, maximumFractionDigits: maxFrac })}`;
  }
}

export function formatCurrencyFull(
  value: number,
  locale: Locale,
  currency: Currency,
  reveal = false
): string {
  if (currencyPrivacyMasked && !reveal) {
    return `${getCurrencySymbol(currency)} ••••`;
  }
  const zeroDec = SUPPORTED_CURRENCIES.find((c) => c.code === currency)?.zeroDecimal;
  const minFrac = zeroDec ? 0 : 2;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      minimumFractionDigits: minFrac,
      maximumFractionDigits: minFrac,
    }).format(value);
  } catch {
    const sym = getCurrencySymbol(currency);
    return `${sym} ${value.toLocaleString(locale, { minimumFractionDigits: minFrac, maximumFractionDigits: minFrac })}`;
  }
}

export function formatMonthLabel(monthKey: string, locale: Locale): string {
  const [y, m] = monthKey.split('-').map(Number);
  const date = new Date(y, m - 1, 1);
  const label = new Intl.DateTimeFormat(locale, {
    month: 'short',
    year: 'numeric',
  }).format(date);
  return label.charAt(0).toUpperCase() + label.slice(1).replace('.', '');
}

export function formatDayHeading(dateStr: string, locale: Locale): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  const now = new Date();
  const todayStr = toDateStr(now);
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const yestStr = toDateStr(yest);

  if (dateStr === todayStr) return STRINGS[locale].today;
  if (dateStr === yestStr) return STRINGS[locale].yesterday;

  const formatted = new Intl.DateTimeFormat(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  }).format(target);
  return formatted.charAt(0).toUpperCase() + formatted.slice(1);
}

export function toDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthKey(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return getMonthKey(d);
}

export function getDaysInMonth(monthKey: string): number {
  const [y, m] = monthKey.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

const REGION_CURRENCY_MAP: Record<string, Currency> = {
  BR: 'BRL', PT: 'EUR', AO: 'AOA', MZ: 'MZN', CV: 'CVE',
  US: 'USD', GB: 'GBP', CA: 'CAD', AU: 'AUD', NZ: 'NZD', ZA: 'ZAR', NG: 'NGN',
  SG: 'SGD', HK: 'HKD', PH: 'PHP',
  MX: 'MXN', AR: 'ARS', CL: 'CLP', CO: 'COP', PE: 'PEN', UY: 'UYU', PY: 'PYG',
  BO: 'BOB', DO: 'DOP', CR: 'CRC', GT: 'GTQ', ES: 'EUR',
  FR: 'EUR', BE: 'EUR', DE: 'EUR', AT: 'EUR', CH: 'CHF', SN: 'XOF', CI: 'XOF', CM: 'XAF',
  JP: 'JPY', CN: 'CNY', KR: 'KRW', IN: 'INR',
  SA: 'SAR', AE: 'AED', EG: 'EGP', QA: 'QAR', KW: 'KWD', BH: 'BHD', OM: 'OMR',
  JO: 'JOD', MA: 'MAD', DZ: 'DZD', TN: 'TND',
  RU: 'RUB', KZ: 'KZT', BY: 'BYN', UA: 'UAH', PL: 'PLN', SE: 'SEK', NO: 'NOK', TR: 'TRY',
};

export function detectInitialLocale(): { locale: Locale; currency: Currency } {
  const raw = (typeof navigator !== 'undefined' ? navigator.language : '') || 'en-US';
  const [langPart, regionPart] = raw.split('-');
  const lang = (langPart || 'en').toLowerCase();
  const region = (regionPart || '').toUpperCase();

  const langMap: Array<[string, Locale, Currency]> = [
    ['pt', 'pt-BR', 'BRL'],
    ['es', 'es-ES', 'EUR'],
    ['fr', 'fr-FR', 'EUR'],
    ['ja', 'ja-JP', 'JPY'],
    ['de', 'de-DE', 'EUR'],
    ['hi', 'hi-IN', 'INR'],
    ['ar', 'ar-SA', 'SAR'],
    ['ru', 'ru-RU', 'RUB'],
    ['en', 'en-US', 'USD'],
  ];

  const match = langMap.find(([prefix]) => lang === prefix) ?? ['en', 'en-US', 'USD'];
  const currency = (region && REGION_CURRENCY_MAP[region]) || match[2];
  return { locale: match[1], currency };
}

export interface TranslationDict {
  appName: string;
  appTitle: string;
  slogan: string;
  tabOverview: string;
  tabAnalytics: string;
  tabHistory: string;
  addExpense: string;
  onboardingSubtitle: string;
  profileTypeLabel: string;
  profilePersonal: string;
  profileBusiness: string;
  profileNameLabel: string;
  profileNamePlaceholderPersonal: string;
  profileNamePlaceholderBusiness: string;
  profileNameRequired: string;
  profilesTitle: string;
  newProfile: string;
  activeTag: string;
  switchProfile: string;
  confirmDeleteProfile: string;
  cancel: string;
  langCurrency: string;
  languageLabel: string;
  currencyLabel: string;
  monthlyLimitLabel: string;
  monthlyLimitQuestion: string;
  monthlyLimitHint: string;
  startWithDemo: string;
  startBlank: string;
  totalSpentMonth: string;
  ofLimitUsed: string;
  remaining: string;
  overLimit: string;
  noLimitSet: string;
  setLimitCta: string;
  topExpenseTitle: string;
  ofSpending: string;
  vsLastMonth: string;
  newThisMonth: string;
  savingsRadarTitle: string;
  allGoodTitle: string;
  allGoodBody: string;
  recentEntries: string;
  seeAll: string;
  emptyMonthTitle: string;
  emptyMonthBody: string;
  avoidableTag: string;
  recurringTag: string;
  essentialTag: string;
  flexibleTag: string;
  savePerYear: string;
  newEntryTitle: string;
  editEntryTitle: string;
  today: string;
  yesterday: string;
  pickDate: string;
  notePlaceholder: string;
  avoidableToggle: string;
  avoidableDesc: string;
  recurringToggle: string;
  recurringDesc: string;
  kindExpense: string;
  kindIncome: string;
  kindInvestment: string;
  balanceLabel: string;
  filteredBalanceLabel: string;
  incomeLabel: string;
  expensesLabel: string;
  investedLabel: string;
  cashflowTitle: string;
  specificBillsLabel: string;
  savingsRateLabel: string;
  onlyExpense: string;
  onlyIncome: string;
  onlyInvestment: string;
  paidTag: string;
  unpaidTag: string;
  onlyUnpaid: string;
  markAsPaid: string;
  billsDueTitle: string;
  dueToday: string;
  overdue: string;
  dueSoon: string;
  reminderNotifTitle: string;
  reminderNotifBody: string;
  paymentStatusLabel: string;
  scanReceiptBtn: string;
  scanTitle: string;
  scanTakePhoto: string;
  scanTakePhotoNative: string;
  scanGallery: string;
  scanTrySample: string;
  scanTryBill: string;
  scanReading: string;
  scanSuccess: string;
  scanNoAmount: string;
  scanError: string;
  scanBetaNote: string;
  save: string;
  saveChanges: string;
  delete: string;
  invalidAmount: string;
  periodMonth: string;
  period3Months: string;
  periodYear: string;
  filterAll: string;
  filterEssential: string;
  filterFlexible: string;
  chartDonutTitle: string;
  chartDonutHint: string;
  totalLabel: string;
  clearFilter: string;
  chartCompareTitle: string;
  chartCompareHint: string;
  avg3mLabel: string;
  aboveNormal: string;
  belowNormal: string;
  chartBurnTitle: string;
  chartBurnHint: string;
  idealPace: string;
  actualPace: string;
  projectedEnd: string;
  chartAntTitle: string;
  chartAntHint: string;
  perMonth: string;
  perYear: string;
  antEmpty: string;
  entriesCount: string;
  searchPlaceholder: string;
  allCategories: string;
  onlyAvoidable: string;
  onlyRecurring: string;
  allMonths: string;
  sortByDate: string;
  sortByAmount: string;
  sortAsc: string;
  sortDesc: string;
  incomeSectionTitle: string;
  expensesSectionTitle: string;
  noResults: string;
  totalFiltered: string;
  confirmDelete: string;
  settingsTitle: string;
  settingsLimit: string;
  settingsTheme: string;
  themeLight: string;
  themeDark: string;
  settingsRecurring: string;
  noRecurring: string;
  everyDay: string;
  settingsCategories: string;
  settingsData: string;
  exportCsv: string;
  exportBackup: string;
  importBackup: string;
  resetDemo: string;
  clearAll: string;
  backupImported: string;
  backupError: string;
  csvExported: string;
  backupExported: string;
  exportError: string;
  demoLoaded: string;
  confirmClear: string;
  close: string;
  alertDevTitle: string;
  alertDevBody: string;
  alertAntTitle: string;
  alertAntBody: string;
  alertConcTitle: string;
  alertConcBody: string;
  alertOverTitle: string;
  alertOverBody: string;
}

export { STRINGS } from './i18nData';
import { STRINGS } from './i18nData';
