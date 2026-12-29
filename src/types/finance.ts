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
export type PaymentMethod = 'pix' | 'debit' | 'credit' | 'cash' | 'transfer';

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
  monthlyBudget?: number;
  custom?: boolean;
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
  paymentMethod?: PaymentMethod;
  installmentGroupId?: string;
  installmentIndex?: number; // 1-based
  installmentTotal?: number;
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
  paymentMethod?: PaymentMethod;
  active: boolean;
  startMonthKey?: string; // YYYY-MM (never materialize before this month)
  repeatCount?: number; // total occurrences including start month; undefined = unlimited
  createdAt: string;
}

export interface SavingsGoal {
  id: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  deadline?: string; // YYYY-MM-DD
  icon: string;
  color: string;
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
  privacyMode?: boolean;
  dailyReminderEnabled?: boolean;
  dailyReminderTime?: string; // HH:MM
  creditCardClosingDay?: number; // 1..31
  creditCardDueDay?: number; // 1..31
  appLockEnabled?: boolean;
  appLockPin?: string; // 4-digit PIN
  appLockUseDeviceBiometric?: boolean;
}

export interface MonthlyCashflow {
  income: number;
  expenses: number;
  investments: number;
  balance: number;
}

export interface SavingsAlert {
  id: string;
  kind: 'overpace' | 'deviation' | 'ant_effect' | 'concentration' | 'category_budget';
  severity: 'alert' | 'warn';
  title: string;
  body: string;
  potentialAnnualSaving?: number;
  categoryId?: string;
}

export interface TopOtherItem {
  sliceKey: string; // 'other' or 'other:<normalizedNote>'
  label: string; // empty string if unspecified
  amount: number;
  percent: number;
  colorLight: string;
  colorDark: string;
  count: number;
}

export interface TopExpenseSummary {
  category: Category;
  amount: number;
  sharePercent: number;
  previousMonthAmount: number;
  deltaPercent: number | null; // null if no prev month data
  count: number;
  otherBreakdown?: TopOtherItem[];
}

export interface DonutSlice {
  sliceKey: string; // category.id or `other:<normalizedNote>`
  category: Category;
  label?: string; // custom display label for specified 'other' expenses
  noteKey?: string; // normalized note key for exact click-to-filter
  amount: number;
  percent: number;
  color: string;
  isTop: boolean;
  count: number;
}

export interface CategoryComparison {
  key: string; // category.id or `other:<normalizedNote>`
  category: Category;
  label?: string; // custom display label for specified 'other' expenses
  colorLight?: string;
  colorDark?: string;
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

export interface SafeToSpendSummary {
  remainingBudget: number;
  unpaidBillsRemaining: number;
  availableAfterBills: number;
  daysRemaining: number;
  perDay: number;
  isOver: boolean;
}

export interface FinancialHealthScore {
  total: number; // 0..100
  grade: 'excellent' | 'good' | 'fair' | 'attention';
  limitScore: number; // 0..35
  savingsScore: number; // 0..25
  billsScore: number; // 0..20
  avoidableScore: number; // 0..20
  tipKey: 'lower_spending' | 'invest_more' | 'pay_bills' | 'cut_avoidable' | 'keep_going';
}

export interface CategoryBudgetProgress {
  category: Category;
  spent: number;
  budget: number;
  percent: number;
  isOver: boolean;
  isWarn: boolean;
}

export interface CalendarDaySummary {
  day: number;
  dateStr: string;
  expenseTotal: number;
  incomeTotal: number;
  unpaidCount: number;
  entryCount: number;
  isZeroSpend: boolean;
  isPastOrToday: boolean;
}
