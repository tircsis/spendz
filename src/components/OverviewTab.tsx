import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  Flame,
  Lightbulb,
  Moon,
  Repeat,
  ShieldCheck,
  Sun,
  Target,
  User,
} from 'lucide-react';
import {
  computeMonthlyCashflow,
  computeSafeToSpend,
  computeSavingsAlerts,
  computeTopExpense,
  filterExpensesByMonth,
  getEntryKind,
} from '../lib/analytics';
import {
  formatCurrency,
  formatDayHeading,
  formatMonthLabel,
  getCategoryName,
  shiftMonth,
  STRINGS,
  toDateStr,
} from '../lib/i18n';
import { getV11Strings } from '../lib/v11Strings';
import { getV12Strings } from '../lib/v12Strings';
import type {
  Category,
  Currency,
  Expense,
  Locale,
  Profile,
  SavingsGoal,
  Theme,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';
import { EconiqLogo } from './EconiqLogo';

interface OverviewTabProps {
  locale: Locale;
  currency: Currency;
  theme: Theme;
  monthlyLimit: number;
  privacyMode: boolean;
  selectedMonth: string;
  activeProfile: Profile;
  categories: Category[];
  expenses: Expense[];
  goals: SavingsGoal[];
  onChangeMonth: (monthKey: string) => void;
  onToggleTheme: () => void;
  onTogglePrivacy: () => void;
  onOpenGoals: () => void;
  onSeeAll: () => void;
  onOpenSettings: () => void;
  onOpenProfiles: () => void;
  onEditExpense: (expense: Expense) => void;
  onTogglePaid: (id: string) => void;
  onInspectCategory: (categoryId: string) => void;
}

export function OverviewTab({
  locale,
  currency,
  theme,
  monthlyLimit,
  privacyMode,
  selectedMonth,
  activeProfile,
  categories,
  expenses,
  goals,
  onChangeMonth,
  onToggleTheme,
  onTogglePrivacy,
  onOpenGoals,
  onSeeAll,
  onOpenSettings,
  onOpenProfiles,
  onEditExpense,
  onTogglePaid,
  onInspectCategory,
}: OverviewTabProps) {
  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const v12 = getV12Strings(locale);
  const todayStr = toDateStr(new Date());
  const monthEntries = filterExpensesByMonth(expenses, selectedMonth).sort(
    (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
  );
  const unpaidBills = expenses
    .filter((e) => getEntryKind(e) === 'expense' && e.paid === false)
    .sort((a, b) => a.date.localeCompare(b.date));
  const cashflow = computeMonthlyCashflow(expenses, selectedMonth);
  const safeToSpend = computeSafeToSpend(expenses, selectedMonth, monthlyLimit);
  const totalSpent = cashflow.expenses;
  const catMap = new Map(categories.map((c) => [c.id, c]));

  const limitPct = monthlyLimit > 0 ? Math.min((totalSpent / monthlyLimit) * 100, 100) : 0;
  const rawPct = monthlyLimit > 0 ? Math.round((totalSpent / monthlyLimit) * 100) : 0;
  const diff = monthlyLimit - totalSpent;
  const isOver = monthlyLimit > 0 && totalSpent > monthlyLimit;
  const isWarn = monthlyLimit > 0 && !isOver && rawPct >= 80;

  const investColor = theme === 'dark' ? '#60A5FA' : '#2563EB';
  const topExpense = computeTopExpense(expenses, categories, selectedMonth);
  const alerts = computeSavingsAlerts({
    allExpenses: expenses,
    categories,
    monthKey: selectedMonth,
    monthlyLimit,
    locale,
    currency,
  }).slice(0, 2);

  const recentEntries = monthEntries.slice(0, 5);

  return (
    <div className="px-4 pt-5 pb-28 space-y-4 animate-pop-in">
      {/* Top Bar */}
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <EconiqLogo size={32} className="shrink-0" />
          <h1 className="font-display text-[20px] leading-[26px] font-semibold tracking-tight text-[var(--text)] truncate">
            {t.tabOverview}
          </h1>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            id="overview-profile-btn"
            onClick={onOpenProfiles}
            className="h-9 px-2.5 rounded-full border flex items-center gap-1.5 max-w-[165px] transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
              color: 'var(--text)',
            }}
          >
            {activeProfile.type === 'business' ? (
              <Building2 size={14} className="text-[var(--primary)] shrink-0" />
            ) : (
              <User size={14} className="text-[var(--primary)] shrink-0" />
            )}
            <span className="text-[12px] font-semibold truncate">
              {activeProfile.name}
            </span>
            <ChevronDown size={13} className="text-[var(--text-secondary)] shrink-0" />
          </button>
          <button
            type="button"
            id="overview-privacy-toggle"
            onClick={onTogglePrivacy}
            aria-label={privacyMode ? v.showValues : v.hideValues}
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: privacyMode ? 'var(--primary-soft)' : 'var(--surface)',
              borderColor: privacyMode ? 'var(--primary)' : 'var(--outline)',
              color: privacyMode ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            {privacyMode ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
          <button
            type="button"
            id="overview-theme-toggle"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.themeLight : t.themeDark}
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer shrink-0"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
              color: 'var(--text-secondary)',
            }}
          >
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </button>
        </div>
      </header>

      {/* Block 1: Month Summary Header (Saldo, Receitas, Despesas, Investido & Teto) */}
      <section className="econiq-card p-5 space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-[13px] font-medium text-[var(--text-secondary)]">
            {t.balanceLabel}
          </span>
          {/* Month Switcher */}
          <div
            className="flex items-center gap-1 px-1.5 py-1 rounded-full border"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <button
              type="button"
              id="month-prev-btn"
              onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
              aria-label="Previous month"
              className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronLeft size={15} />
            </button>
            <span className="text-[12px] font-semibold px-1.5 min-w-[74px] text-center text-[var(--text)] tabular-nums">
              {formatMonthLabel(selectedMonth, locale)}
            </span>
            <button
              type="button"
              id="month-next-btn"
              onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
              aria-label="Next month"
              className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>

        <div
          id="overview-balance-value"
          className="font-display text-[30px] leading-[36px] font-bold tabular-nums tracking-tight"
          style={{
            color: cashflow.balance < 0 ? 'var(--alert)' : 'var(--text)',
          }}
        >
          {formatCurrency(cashflow.balance, locale, currency)}
        </div>

        {/* 3-Column Cashflow Breakdown: Receitas | Despesas | Investido */}
        <div
          className="grid grid-cols-3 gap-2 pt-3 border-t"
          style={{ borderColor: 'var(--outline)' }}
        >
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t.incomeLabel}
            </div>
            <div
              id="overview-income-value"
              className="text-[13px] font-bold tabular-nums truncate mt-0.5"
              style={{ color: 'var(--primary)' }}
            >
              {formatCurrency(cashflow.income, locale, currency)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t.expensesLabel}
            </div>
            <div
              id="overview-expenses-value"
              className="text-[13px] font-bold tabular-nums truncate mt-0.5"
              style={{ color: 'var(--alert)' }}
            >
              {formatCurrency(cashflow.expenses, locale, currency)}
            </div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-medium text-[var(--text-secondary)]">
              {t.investedLabel}
            </div>
            <div
              id="overview-invested-value"
              className="text-[13px] font-bold tabular-nums truncate mt-0.5"
              style={{ color: investColor }}
            >
              {formatCurrency(cashflow.investments, locale, currency)}
            </div>
          </div>
        </div>

        {monthlyLimit > 0 ? (
          <div className="space-y-2 pt-1">
            <div
              className="w-full h-2.5 rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bg)' }}
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${limitPct}%`,
                  backgroundColor: isOver
                    ? 'var(--alert)'
                    : isWarn
                    ? 'var(--warn-chart)'
                    : 'var(--primary)',
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[12px] tabular-nums">
              <span
                className="font-semibold"
                style={{
                  color: isOver
                    ? 'var(--alert)'
                    : isWarn
                    ? 'var(--warn-text)'
                    : 'var(--text-secondary)',
                }}
              >
                {rawPct}% {t.ofLimitUsed}
              </span>
              <span className="text-[var(--text-secondary)]">
                {isOver ? (
                  <strong className="text-[var(--alert)]">
                    {formatCurrency(Math.abs(diff), locale, currency)} {t.overLimit}
                  </strong>
                ) : (
                  <>
                    {t.remaining}{' '}
                    <strong className="text-[var(--text)]">
                      {formatCurrency(diff, locale, currency)}
                    </strong>
                  </>
                )}
              </span>
            </div>

            {safeToSpend && (
              <div
                id="overview-safe-to-spend"
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-[12px] tabular-nums"
                style={{
                  backgroundColor: safeToSpend.isOver
                    ? 'var(--alert-soft)'
                    : 'var(--primary-soft)',
                  borderColor: safeToSpend.isOver
                    ? 'var(--alert)'
                    : 'transparent',
                  color: safeToSpend.isOver ? 'var(--alert)' : 'var(--primary)',
                }}
              >
                <span className="font-semibold flex items-center gap-1.5 min-w-0">
                  <ShieldCheck size={14} className="shrink-0" />
                  <span className="truncate">
                    {safeToSpend.isOver
                      ? v.safeToSpendOver
                      : v.safeToSpendLabel}
                  </span>
                </span>
                <span className="font-bold shrink-0">
                  {safeToSpend.isOver
                    ? formatCurrency(Math.abs(safeToSpend.availableAfterBills), locale, currency)
                    : `${formatCurrency(safeToSpend.perDay, locale, currency)}${v.safeToSpendPerDay}`}
                  <span className="font-medium opacity-80 ms-1">
                    · {safeToSpend.daysRemaining}d
                  </span>
                </span>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center justify-between text-[12px]">
            <span className="text-[var(--text-secondary)]">{t.noLimitSet}</span>
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-semibold text-[var(--primary)] cursor-pointer"
            >
              {t.setLimitCta}
            </button>
          </div>
        )}
      </section>

      {/* Block 2: Top Expense Highlight ("Maior Vilão do Mês") */}
      {topExpense && (
        <section
          id="overview-top-expense"
          className="econiq-card p-4 cursor-pointer active:scale-[0.99] transition-transform"
          onClick={() =>
            onInspectCategory(
              topExpense.otherBreakdown?.[0]?.sliceKey ?? topExpense.category.id
            )
          }
        >
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                style={{
                  backgroundColor: 'var(--alert-soft)',
                  color: 'var(--alert)',
                }}
              >
                <Flame size={12} />
                {t.topExpenseTitle}
              </span>
            </div>
            {topExpense.deltaPercent !== null ? (
              <span
                className="inline-flex items-center gap-0.5 text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums"
                style={{
                  backgroundColor:
                    topExpense.deltaPercent > 0
                      ? 'var(--alert-soft)'
                      : 'var(--primary-soft)',
                  color:
                    topExpense.deltaPercent > 0
                      ? 'var(--alert)'
                      : 'var(--primary)',
                }}
              >
                {topExpense.deltaPercent > 0 ? (
                  <ArrowUpRight size={12} />
                ) : (
                  <ArrowDownRight size={12} />
                )}
                {Math.abs(Math.round(topExpense.deltaPercent))}% {t.vsLastMonth}
              </span>
            ) : (
              <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                {t.newThisMonth}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div
                className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--alert-soft)',
                  color: 'var(--alert)',
                }}
              >
                <CategoryIcon name={topExpense.category.icon} size={22} />
              </div>
              <div className="min-w-0">
                <div className="text-[15px] font-semibold text-[var(--text)] truncate">
                  {getCategoryName(topExpense.category, locale)}
                </div>
                <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                  {Math.round(topExpense.sharePercent)}% {t.ofSpending} •{' '}
                  {topExpense.count}x
                </div>
              </div>
            </div>
            <div className="font-display text-[20px] font-bold text-[var(--alert)] tabular-nums shrink-0">
              {formatCurrency(topExpense.amount, locale, currency)}
            </div>
          </div>

          {topExpense.category.id === 'other' &&
            topExpense.otherBreakdown &&
            topExpense.otherBreakdown.length > 0 && (
              <div
                id="overview-top-other-breakdown"
                className="mt-3 pt-2.5 border-t border-[var(--outline)] space-y-1.5"
              >
                <div className="text-[10.5px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  {v12.topOtherIncludes}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {topExpense.otherBreakdown.map((item) => {
                    const dotColor = theme === 'dark' ? item.colorDark : item.colorLight;
                    return (
                      <button
                        key={item.sliceKey}
                        type="button"
                        data-top-other-key={item.sliceKey}
                        onClick={(e) => {
                          e.stopPropagation();
                          onInspectCategory(item.sliceKey);
                        }}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer tabular-nums hover:opacity-85 transition-opacity"
                        style={{
                          backgroundColor: 'var(--bg)',
                          borderColor: dotColor,
                          color: 'var(--text)',
                        }}
                      >
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span>{item.label || v12.unlabeledOther}</span>
                        <span className="font-semibold text-[var(--text)]">
                          {formatCurrency(item.amount, locale, currency)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
        </section>
      )}

      {/* Block 3: Savings Radar ("Onde Economizar") */}
      <section className="econiq-card p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Lightbulb size={16} className="text-[var(--primary)]" />
          <h2 className="text-[15px] leading-[20px] font-semibold text-[var(--text)]">
            {t.savingsRadarTitle}
          </h2>
        </div>

        {alerts.length > 0 ? (
          <div className="space-y-2.5">
            {alerts.map((alert) => {
              const isAlert = alert.severity === 'alert';
              return (
                <div
                  key={alert.id}
                  className="p-3 rounded-xl flex items-start gap-2.5"
                  style={{
                    backgroundColor: isAlert
                      ? 'var(--alert-soft)'
                      : 'var(--warn-soft)',
                  }}
                >
                  <AlertTriangle
                    size={16}
                    className="shrink-0 mt-0.5"
                    style={{
                      color: isAlert ? 'var(--alert)' : 'var(--warn-text)',
                    }}
                  />
                  <div className="min-w-0 space-y-0.5">
                    <div
                      className="text-[13px] font-semibold"
                      style={{
                        color: isAlert ? 'var(--alert)' : 'var(--warn-text)',
                      }}
                    >
                      {alert.title}
                    </div>
                    <p className="text-[12px] leading-[17px] text-[var(--text)] opacity-90">
                      {alert.body}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div
            className="p-3 rounded-xl flex items-start gap-2.5"
            style={{ backgroundColor: 'var(--primary-soft)' }}
          >
            <CheckCircle2
              size={16}
              className="shrink-0 mt-0.5 text-[var(--primary)]"
            />
            <div>
              <div className="text-[13px] font-semibold text-[var(--primary)]">
                {t.allGoodTitle}
              </div>
              <p className="text-[12px] leading-[17px] text-[var(--text-secondary)]">
                {t.allGoodBody}
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Bills Due Reminder Card ("Contas a pagar") */}
      {unpaidBills.length > 0 && (
        <section id="overview-bills-due" className="econiq-card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BellRing size={16} className="text-[var(--alert)]" />
              <h2 className="text-[15px] leading-[20px] font-semibold text-[var(--text)]">
                {t.billsDueTitle}
              </h2>
            </div>
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums"
              style={{
                backgroundColor: 'var(--alert-soft)',
                color: 'var(--alert)',
              }}
            >
              {unpaidBills.length}
            </span>
          </div>

          <div className="space-y-2">
            {unpaidBills.slice(0, 4).map((bill) => {
              const isOverdue = bill.date < todayStr;
              const isToday = bill.date === todayStr;
              const statusLabel = isOverdue
                ? t.overdue
                : isToday
                ? t.dueToday
                : formatDayHeading(bill.date, locale);
              const cat = catMap.get(bill.categoryId);
              return (
                <div
                  key={bill.id}
                  className="p-2.5 rounded-xl border flex items-center justify-between gap-2.5"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: isOverdue || isToday ? 'var(--alert)' : 'var(--outline)',
                  }}
                >
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-semibold text-[var(--text)] truncate">
                      {bill.note || (cat ? getCategoryName(cat, locale) : '')}
                    </div>
                    <div className="flex items-center gap-1.5 text-[11.5px] tabular-nums">
                      <span
                        className="font-semibold"
                        style={{
                          color: isOverdue || isToday ? 'var(--alert)' : 'var(--warn-text)',
                        }}
                      >
                        {statusLabel}
                      </span>
                      <span className="text-[var(--text-secondary)]">•</span>
                      <span className="font-semibold text-[var(--text)]">
                        {formatCurrency(bill.amount, locale, currency)}
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    id={`bill-mark-paid-${bill.id}`}
                    onClick={() => onTogglePaid(bill.id)}
                    className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold shrink-0 cursor-pointer transition-colors"
                    style={{
                      backgroundColor: 'var(--primary-soft)',
                      color: 'var(--primary)',
                    }}
                  >
                    {t.markAsPaid}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Block 3.5: Savings Goals (Cofrinhos) */}
      <section className="econiq-card p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target size={16} className="text-[var(--primary)]" />
            <h2 className="text-[15px] leading-[20px] font-semibold text-[var(--text)]">
              {v.goalsTitle}
            </h2>
          </div>
          <button
            type="button"
            id="overview-open-goals"
            onClick={onOpenGoals}
            className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--primary)] cursor-pointer"
          >
            <span>{goals.length > 0 ? t.seeAll : v.newGoal}</span>
            <ArrowRight size={13} />
          </button>
        </div>

        {goals.length === 0 ? (
          <p className="text-[12px] text-[var(--text-secondary)]">
            {v.noGoals}
          </p>
        ) : (
          <div className="space-y-2.5">
            {goals.slice(0, 2).map((g) => {
              const pct =
                g.targetAmount > 0
                  ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100))
                  : 0;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={onOpenGoals}
                  className="w-full text-left space-y-1.5 cursor-pointer hover:opacity-85 transition-opacity"
                >
                  <div className="flex items-center justify-between text-[12.5px] gap-2">
                    <span className="font-semibold text-[var(--text)] truncate">
                      {g.title}
                    </span>
                    <span className="text-[var(--text-secondary)] tabular-nums shrink-0">
                      <strong style={{ color: g.color }}>{pct}%</strong> ·{' '}
                      {formatCurrency(g.currentAmount, locale, currency)} /{' '}
                      {formatCurrency(g.targetAmount, locale, currency)}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg)] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{ width: `${pct}%`, backgroundColor: g.color }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* Block 4: Recent Entries (compact list of 5) */}
      <section className="econiq-card p-4 space-y-2">
        <div className="flex items-center justify-between mb-1">
          <h2 className="text-[15px] leading-[20px] font-semibold text-[var(--text)]">
            {t.recentEntries}
          </h2>
          {monthEntries.length > 0 && (
            <button
              type="button"
              id="overview-see-all"
              onClick={onSeeAll}
              className="inline-flex items-center gap-1 text-[12px] font-semibold text-[var(--primary)] cursor-pointer"
            >
              <span>{t.seeAll}</span>
              <ArrowRight size={13} />
            </button>
          )}
        </div>

        {recentEntries.length === 0 ? (
          <div className="py-6 text-center space-y-1">
            <div className="text-[14px] font-semibold text-[var(--text)]">
              {t.emptyMonthTitle}
            </div>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {t.emptyMonthBody}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[var(--outline)]">
            {recentEntries.map((entry) => {
              const cat = catMap.get(entry.categoryId);
              const kind = getEntryKind(entry);
              const isUnpaid = kind === 'expense' && entry.paid === false;
              const pmLabel =
                entry.paymentMethod === 'pix'
                  ? v.pmPix
                  : entry.paymentMethod === 'debit'
                  ? v.pmDebit
                  : entry.paymentMethod === 'credit'
                  ? v.pmCredit
                  : entry.paymentMethod === 'cash'
                  ? v.pmCash
                  : entry.paymentMethod === 'transfer'
                  ? v.pmTransfer
                  : null;
              const catColor = cat
                ? theme === 'dark'
                  ? cat.colorDark
                  : cat.colorLight
                : 'var(--text-secondary)';
              const amountColor =
                kind === 'income'
                  ? 'var(--primary)'
                  : kind === 'investment'
                  ? investColor
                  : 'var(--text)';
              return (
                <li key={entry.id}>
                  <button
                    type="button"
                    onClick={() => onEditExpense(entry)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${catColor}1F`,
                          color: catColor,
                        }}
                      >
                        <CategoryIcon name={cat?.icon ?? 'Package'} size={18} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-medium text-[var(--text)] truncate flex items-center gap-1.5">
                          <span className="truncate">
                            {entry.note ||
                              (cat ? getCategoryName(cat, locale) : '')}
                          </span>
                          {entry.installmentTotal && entry.installmentTotal > 1 && (
                            <span
                              className="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold shrink-0 tabular-nums"
                              style={{
                                backgroundColor: 'var(--bg)',
                                color: 'var(--text-secondary)',
                              }}
                            >
                              {entry.installmentIndex ?? 1}/{entry.installmentTotal}
                            </span>
                          )}
                          {isUnpaid && (
                            <span
                              className="px-1.5 py-0.5 rounded-full text-[9.5px] font-semibold shrink-0"
                              style={{
                                backgroundColor: 'var(--alert-soft)',
                                color: 'var(--alert)',
                              }}
                            >
                              {t.unpaidTag}
                            </span>
                          )}
                          {entry.recurringRuleId && (
                            <Repeat
                              size={11}
                              className="shrink-0 text-[var(--primary)]"
                            />
                          )}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)]">
                          {cat ? getCategoryName(cat, locale) : ''} •{' '}
                          {formatDayHeading(entry.date, locale)}
                          {pmLabel ? ` • ${pmLabel}` : ''}
                        </div>
                      </div>
                    </div>
                    <div
                      className="text-[14px] font-semibold tabular-nums shrink-0"
                      style={{ color: amountColor }}
                    >
                      {kind === 'income' ? '+' : ''}
                      {formatCurrency(entry.amount, locale, currency)}
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
