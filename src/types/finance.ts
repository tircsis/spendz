export type Locale =
  | 'pt-BR'
  | 'en-US'
  | 'es-ES'
  | 'fr-FR'
  | 'ja-JP'
  | 'de-DE'
  | 'hi-IN'
  | 'ar-SA'
  | 'ru-RU';
export type Currency = string; // ISO 4217 currency code (e.g., BRL, USD, EUR, MXN, JPY, AED, etc.)
export type Theme = 'light' | 'dark';
export type CategoryType = 'essential' | 'flexible';
export type TransactionKind = 'expense' | 'income' | 'investment';
export type ProfileType = 'personal' | 'business';

export interface Profile {
  id: string;
  name: string;
  type: ProfileType;
  createdAt: string;
}

export type TabId = 'overview' | 'analytics' | 'history';
export type AnalyticsPeriod = 'month' | '3months' | 'year';
export type AnalyticsTypeFilter = 'all' | 'essential' | 'flexible';

export interface Category {
  id: string;
  namePt: string;
  nameEn: string;
  icon: string;
  colorLight: string;
  colorDark: string;
  type: CategoryType;
  kind?: TransactionKind;
  defaultNotesPt: string[];
  defaultNotesEn: string[];
}

export interface Expense {
  id: string;
  amount: number;
  categoryId: string;
  date: string; // YYYY-MM-DD
  note: string;
  avoidable: boolean;
  paid?: boolean; // defaults to true for backwards compatibility
  kind?: TransactionKind; // defaults to 'expense' for backwards compatibility
  recurringRuleId?: string;
  createdAt: string;
}

export interface RecurringRule {
  id: string;
  amount: number;
  categoryId: string;
  dayOfMonth: number; // 1..31
  note: string;
  avoidable: boolean;
  kind?: TransactionKind; // defaults to 'expense'
  active: boolean;
  createdAt: string;
}

export interface SpecificExpensePreset {
  id: string;
  labelPt: string;
  labelEn: string;
  categoryId: string;
  avoidable?: boolean;
}

export interface AppSettings {
  locale: Locale;
  currency: Currency;
  theme: Theme;
  monthlyLimit: number;
  onboarded: boolean;
}

export interface MonthlyCashflow {
  income: number;
  expenses: number;
  investments: number;
  balance: number;
}

export interface SavingsAlert {
  id: string;
  kind: 'overpace' | 'deviation' | 'ant_effect' | 'concentration';
  severity: 'alert' | 'warn';
  title: string;
  body: string;
  potentialAnnualSaving?: number;
  categoryId?: string;
}

export interface TopExpenseSummary {
  category: Category;
  amount: number;
  sharePercent: number;
  previousMonthAmount: number;
  deltaPercent: number | null; // null if no prev month data
  count: number;
}

export interface DonutSlice {
  category: Category;
  amount: number;
  percent: number;
  color: string;
  isTop: boolean;
  count: number;
}

export interface CategoryComparison {
  category: Category;
  current: number;
  avg3Months: number;
  diffPercent: number | null;
  overAverage: boolean;
}

export interface BurnRatePoint {
  day: number;
  cumulative: number | null; // null for future days
  ideal: number;
}

export interface AntEffectItem {
  key: string;
  label: string;
  categoryId: string;
  count: number;
  totalMonth: number;
  avgTicket: number;
  annualImpact: number;
  saveHalfAnnual: number;
}
