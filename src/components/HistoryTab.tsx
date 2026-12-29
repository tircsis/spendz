import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  List,
  Pencil,
  Printer,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { computeMonthCalendar, getEntryKind } from '../lib/analytics';
import {
  formatCurrency,
  formatMonthLabel,
  getCategoryName,
  shiftMonth,
  STRINGS,
} from '../lib/i18n';
import { getV11Strings } from '../lib/v11Strings';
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

type SortBy = 'date' | 'amount';
type SortDir = 'asc' | 'desc';

interface HistoryTabProps {
  locale: Locale;
  currency: Currency;
  theme: Theme;
  selectedMonth: string;
  categories: Category[];
  expenses: Expense[];
  onChangeMonth: (monthKey: string) => void;
  onEditExpense: (expense: Expense) => void;
  onTogglePaid: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onOpenSettings: () => void;
  onOpenReport: () => void;
}

function formatShortDate(dateStr: string, showYear = false): string {
  const [y, m, d] = dateStr.split('-');
  if (!y || !m || !d) return dateStr;
  return showYear ? `${d}/${m}/${y.slice(2)}` : `${d}/${m}`;
}

export function HistoryTab({
  locale,
  currency,
  theme,
  selectedMonth,
  categories,
  expenses,
  onChangeMonth,
  onEditExpense,
  onTogglePaid,
  onDeleteExpense,
  onOpenSettings,
  onOpenReport,
}: HistoryTabProps) {
  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'calendar'>('list');
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [viewAllMonths, setViewAllMonths] = useState(false);
  const [sortBy, setSortBy] = useState<SortBy>('date');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<'all' | PaymentMethod>('all');
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);
  const [onlyAvoidable, setOnlyAvoidable] = useState(false);
  const [onlyRecurring, setOnlyRecurring] = useState(false);

  const investColor = theme === 'dark' ? '#60A5FA' : '#2563EB';
  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const calendarData = useMemo(
    () => computeMonthCalendar(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const pmLabel = (pm: PaymentMethod | undefined) => {
    if (!pm) return null;
    const map: Record<PaymentMethod, string> = {
      pix: v.pmPix,
      debit: v.pmDebit,
      credit: v.pmCredit,
      cash: v.pmCash,
      transfer: v.pmTransfer,
    };
    return map[pm] ?? null;
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses.filter((e) => {
      if (selectedDay && e.date !== selectedDay) {
        return false;
      }
      if (!selectedDay && !viewAllMonths && !e.date.startsWith(`${selectedMonth}-`)) {
        return false;
      }
      const k = getEntryKind(e);
      if (kindFilter !== 'all' && k !== kindFilter) return false;
      if (catFilter !== 'all' && e.categoryId !== catFilter) return false;
      if (methodFilter !== 'all' && e.paymentMethod !== methodFilter) return false;
      if (onlyUnpaid && (k !== 'expense' || e.paid !== false)) return false;
      if (onlyAvoidable && !e.avoidable) return false;
      if (onlyRecurring && !e.recurringRuleId) return false;
      if (q) {
        const cat = catMap.get(e.categoryId);
        const catName = cat ? getCategoryName(cat, locale).toLowerCase() : '';
        const note = e.note.toLowerCase();
        if (!note.includes(q) && !catName.includes(q)) return false;
      }
      return true;
    });
  }, [
    expenses,
    selectedDay,
    viewAllMonths,
    selectedMonth,
    query,
    kindFilter,
    catFilter,
    methodFilter,
    onlyUnpaid,
    onlyAvoidable,
    onlyRecurring,
    catMap,
    locale,
  ]);

  const sortEntries = useMemo(() => {
    const mult = sortDir === 'asc' ? 1 : -1;
    return (list: Expense[]) =>
      [...list].sort((a, b) => {
        const cmp =
          sortBy === 'date'
            ? a.date.localeCompare(b.date)
            : a.amount - b.amount;
        if (cmp !== 0) return cmp * mult;
        // Deterministic tie-breaker
        const dateCmp = a.date.localeCompare(b.date);
        if (dateCmp !== 0) return dateCmp;
        return a.createdAt.localeCompare(b.createdAt);
      });
  }, [sortBy, sortDir]);

  // Default order: Income ("Receitas") always on top, followed by Expenses/Investments
  const incomeEntries = useMemo(
    () => sortEntries(filtered.filter((e) => getEntryKind(e) === 'income')),
    [filtered, sortEntries]
  );

  const outflowEntries = useMemo(
    () => sortEntries(filtered.filter((e) => getEntryKind(e) !== 'income')),
    [filtered, sortEntries]
  );

  const incomeTotal = useMemo(
    () => incomeEntries.reduce((s, e) => s + e.amount, 0),
    [incomeEntries]
  );

  const outflowTotal = useMemo(
    () => outflowEntries.reduce((s, e) => s + e.amount, 0),
    [outflowEntries]
  );

  const totalFiltered = useMemo(() => {
    if (kindFilter === 'all') {
      return incomeTotal - outflowTotal;
    }
    return filtered.reduce((s, e) => s + e.amount, 0);
  }, [filtered, kindFilter, incomeTotal, outflowTotal]);

  const renderEntryRow = (entry: Expense) => {
    const cat = catMap.get(entry.categoryId);
    const kind = getEntryKind(entry);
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
      <li
        key={entry.id}
        className="px-3.5 py-3 flex items-center justify-between gap-2"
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
                {entry.note || (cat ? getCategoryName(cat, locale) : '')}
              </span>
              {kind === 'investment' && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: investColor }}
                  title={t.kindInvestment}
                />
              )}
              {entry.avoidable && (
                <span
                  className="w-1.5 h-1.5 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--warn-chart)' }}
                  title={t.avoidableTag}
                />
              )}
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
              {entry.recurringRuleId && (
                <Repeat size={11} className="shrink-0 text-[var(--primary)]" />
              )}
            </div>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              <span className="text-[11.5px] font-medium text-[var(--text-secondary)] tabular-nums shrink-0">
                {formatShortDate(entry.date, viewAllMonths)}
              </span>
              <span className="text-[11.5px] text-[var(--text-secondary)]">•</span>
              <span className="text-[11.5px] text-[var(--text-secondary)] truncate">
                {cat ? getCategoryName(cat, locale) : ''}
              </span>
              {pmLabel(entry.paymentMethod) && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-[9.5px] font-medium shrink-0"
                  style={{
                    backgroundColor: 'var(--bg)',
                    color: 'var(--text-secondary)',
                  }}
                >
                  {pmLabel(entry.paymentMethod)}
                </span>
              )}
              {kind === 'expense' && (
                <button
                  type="button"
                  id={`history-paid-toggle-${entry.id}`}
                  onClick={() => onTogglePaid(entry.id)}
                  className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold shrink-0 cursor-pointer transition-colors"
                  style={{
                    backgroundColor:
                      entry.paid === false
                        ? 'var(--alert-soft)'
                        : 'var(--primary-soft)',
                    color:
                      entry.paid === false ? 'var(--alert)' : 'var(--primary)',
                  }}
                >
                  {entry.paid === false ? t.unpaidTag : t.paidTag}
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span
            className="text-[13.5px] font-semibold tabular-nums"
            style={{ color: amountColor }}
          >
            {kind === 'income' ? '+' : ''}
            {formatCurrency(entry.amount, locale, currency)}
          </span>
          <button
            type="button"
            onClick={() => onEditExpense(entry)}
            aria-label={t.editEntryTitle}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer"
          >
            <Pencil size={13} />
          </button>
          <button
            type="button"
            onClick={() => {
              if (window.confirm(t.confirmDelete)) {
                onDeleteExpense(entry.id);
              }
            }}
            aria-label={t.delete}
            className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--alert)] hover:bg-[var(--alert-soft)] transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </li>
    );
  };

  return (
    <div className="px-4 pt-5 pb-28 space-y-3.5 animate-pop-in">
      {/* Header with View Switcher & Settings Gear */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[20px] leading-[26px] font-semibold tracking-tight text-[var(--text)]">
          {t.tabHistory}
        </h1>
        <div className="flex items-center gap-2">
          <div
            className="flex items-center p-0.5 rounded-full border"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
            }}
          >
            <button
              type="button"
              id="history-view-list"
              onClick={() => setViewMode('list')}
              aria-label={v.viewList}
              className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
              style={{
                backgroundColor: viewMode === 'list' ? 'var(--primary-soft)' : 'transparent',
                color: viewMode === 'list' ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              <List size={13} />
              <span>{v.viewList}</span>
            </button>
            <button
              type="button"
              id="history-view-calendar"
              onClick={() => {
                setViewMode('calendar');
                setViewAllMonths(false);
              }}
              aria-label={v.viewCalendar}
              className="px-2.5 py-1 rounded-full text-[11.5px] font-semibold inline-flex items-center gap-1 cursor-pointer transition-colors"
              style={{
                backgroundColor: viewMode === 'calendar' ? 'var(--primary-soft)' : 'transparent',
                color: viewMode === 'calendar' ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              <CalendarDays size={13} />
              <span>{v.viewCalendar}</span>
            </button>
          </div>
          <button
            type="button"
            id="history-export-pdf"
            onClick={onOpenReport}
            aria-label={v.exportPdf}
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
              color: 'var(--primary)',
            }}
          >
            <Printer size={17} />
          </button>
          <button
            type="button"
            id="history-settings-btn"
            onClick={onOpenSettings}
            aria-label={t.settingsTitle}
            className="w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--outline)',
              color: 'var(--text)',
            }}
          >
            <Settings size={18} />
          </button>
        </div>
      </header>

      {/* Month Switcher + All Months Toggle */}
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-1 px-1.5 py-1 rounded-full border transition-opacity ${
            viewAllMonths ? 'opacity-50' : ''
          }`}
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
          }}
        >
          <button
            type="button"
            id="history-month-prev"
            onClick={() => {
              setViewAllMonths(false);
              setSelectedDay(null);
              onChangeMonth(shiftMonth(selectedMonth, -1));
            }}
            aria-label="Previous month"
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <span
            id="history-month-label"
            className="text-[12.5px] font-semibold px-2 min-w-[82px] text-center text-[var(--text)] tabular-nums"
          >
            {formatMonthLabel(selectedMonth, locale)}
          </span>
          <button
            type="button"
            id="history-month-next"
            onClick={() => {
              setViewAllMonths(false);
              setSelectedDay(null);
              onChangeMonth(shiftMonth(selectedMonth, 1));
            }}
            aria-label="Next month"
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>

        <button
          type="button"
          id="history-all-months"
          onClick={() => {
            setSelectedDay(null);
            setViewAllMonths((val) => !val);
          }}
          className="px-3 py-1.5 rounded-full text-[12px] font-semibold border transition-colors cursor-pointer shrink-0"
          style={{
            backgroundColor: viewAllMonths
              ? 'var(--primary-soft)'
              : 'var(--surface)',
            borderColor: viewAllMonths ? 'var(--primary)' : 'var(--outline)',
            color: viewAllMonths ? 'var(--primary)' : 'var(--text-secondary)',
          }}
        >
          {t.allMonths}
        </button>
      </div>

      {/* Calendar View with Zero-Spend Days */}
      {viewMode === 'calendar' && (
        <section id="history-calendar-card" className="econiq-card p-3.5 space-y-2.5">
          <div className="flex items-center justify-between text-[12px]">
            <span
              id="history-zero-spend-badge"
              className="px-2.5 py-1 rounded-full font-semibold tabular-nums"
              style={{
                backgroundColor: 'var(--primary-soft)',
                color: 'var(--primary)',
              }}
            >
              {calendarData.zeroSpendCount} {v.zeroSpendDays}
            </span>
            {selectedDay && (
              <button
                type="button"
                id="history-clear-day"
                onClick={() => setSelectedDay(null)}
                className="text-[11.5px] font-semibold text-[var(--alert)] cursor-pointer"
              >
                {v.clearDayFilter} ({selectedDay.slice(8, 10)}/{selectedDay.slice(5, 7)})
              </button>
            )}
          </div>

          <div className="grid grid-cols-7 gap-1 text-center">
            {v.weekdaysShort.map((wd, i) => (
              <span
                key={`${wd}-${i}`}
                className="text-[10px] font-semibold text-[var(--text-secondary)] py-1"
              >
                {wd}
              </span>
            ))}
            {Array.from({ length: calendarData.leadingEmpty }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {calendarData.days.map((d) => {
              const isSelected = selectedDay === d.dateStr;
              return (
                <button
                  key={d.dateStr}
                  type="button"
                  id={`cal-day-${d.day}`}
                  onClick={() => setSelectedDay(isSelected ? null : d.dateStr)}
                  className="h-10 rounded-xl border flex flex-col items-center justify-center gap-0.5 cursor-pointer transition-all tabular-nums"
                  style={{
                    backgroundColor: isSelected
                      ? 'var(--primary)'
                      : d.isZeroSpend
                      ? 'var(--primary-soft)'
                      : 'var(--bg)',
                    borderColor: isSelected
                      ? 'var(--primary)'
                      : d.unpaidCount > 0
                      ? 'var(--warn-chart)'
                      : 'transparent',
                    color: isSelected
                      ? 'var(--on-primary)'
                      : d.isZeroSpend
                      ? 'var(--primary)'
                      : 'var(--text)',
                  }}
                >
                  <span className="text-[11.5px] font-semibold leading-none">{d.day}</span>
                  <div className="flex items-center gap-0.5">
                    {d.unpaidCount > 0 && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: isSelected ? '#FFFFFF' : 'var(--warn-chart)' }}
                      />
                    )}
                    {d.expenseTotal > 0 && d.unpaidCount === 0 && (
                      <span
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ backgroundColor: isSelected ? '#FFFFFF' : 'var(--alert)' }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Search Bar */}
      <div
        className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl border focus-within:border-[var(--primary)] transition-colors"
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--outline)',
        }}
      >
        <Search size={17} className="text-[var(--text-secondary)] shrink-0" />
        <input
          id="history-search-input"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchPlaceholder}
          className="w-full bg-transparent outline-none text-[14px] text-[var(--text)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label={t.close}
            className="text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Type, Tag & Category Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
        <button
          type="button"
          onClick={() => {
            setKindFilter('all');
            setCatFilter('all');
          }}
          className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
          style={{
            backgroundColor:
              kindFilter === 'all' && catFilter === 'all'
                ? 'var(--text)'
                : 'var(--surface)',
            borderColor:
              kindFilter === 'all' && catFilter === 'all'
                ? 'var(--text)'
                : 'var(--outline)',
            color:
              kindFilter === 'all' && catFilter === 'all'
                ? 'var(--bg)'
                : 'var(--text-secondary)',
          }}
        >
          {t.allCategories}
        </button>
        {(
          [
            ['expense', t.onlyExpense, 'var(--alert-soft)', 'var(--alert)'],
            ['income', t.onlyIncome, 'var(--primary-soft)', 'var(--primary)'],
            [
              'investment',
              t.onlyInvestment,
              theme === 'dark'
                ? 'rgba(96, 165, 250, 0.16)'
                : 'rgba(37, 99, 235, 0.10)',
              investColor,
            ],
          ] as const
        ).map(([id, label, softBg, color]) => {
          const active = kindFilter === id;
          return (
            <button
              key={id}
              type="button"
              id={`history-kind-${id}`}
              onClick={() => setKindFilter(active ? 'all' : id)}
              className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
              style={{
                backgroundColor: active ? softBg : 'var(--surface)',
                borderColor: active ? color : 'var(--outline)',
                color: active ? color : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          );
        })}
        <button
          type="button"
          id="history-only-unpaid"
          onClick={() => setOnlyUnpaid((v) => !v)}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
          style={{
            backgroundColor: onlyUnpaid
              ? 'var(--alert-soft)'
              : 'var(--surface)',
            borderColor: onlyUnpaid ? 'var(--alert)' : 'var(--outline)',
            color: onlyUnpaid ? 'var(--alert)' : 'var(--text-secondary)',
          }}
        >
          <CheckCircle2 size={12} />
          {t.onlyUnpaid}
        </button>
        <button
          type="button"
          onClick={() => setOnlyAvoidable((v) => !v)}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
          style={{
            backgroundColor: onlyAvoidable
              ? 'var(--warn-soft)'
              : 'var(--surface)',
            borderColor: onlyAvoidable
              ? 'var(--warn-chart)'
              : 'var(--outline)',
            color: onlyAvoidable
              ? 'var(--warn-text)'
              : 'var(--text-secondary)',
          }}
        >
          <Sparkles size={12} />
          {t.onlyAvoidable}
        </button>
        <button
          type="button"
          onClick={() => setOnlyRecurring((v) => !v)}
          className="shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
          style={{
            backgroundColor: onlyRecurring
              ? 'var(--primary-soft)'
              : 'var(--surface)',
            borderColor: onlyRecurring
              ? 'var(--primary)'
              : 'var(--outline)',
            color: onlyRecurring
              ? 'var(--primary)'
              : 'var(--text-secondary)',
          }}
        >
          <Repeat size={12} />
          {t.onlyRecurring}
        </button>
        {(['pix', 'debit', 'credit', 'cash', 'transfer'] as PaymentMethod[]).map(
          (pm) => {
            const active = methodFilter === pm;
            return (
              <button
                key={pm}
                type="button"
                id={`history-pm-${pm}`}
                onClick={() => setMethodFilter(active ? 'all' : pm)}
                className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--primary-soft)' : 'var(--surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--outline)',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                {pmLabel(pm)}
              </button>
            );
          }
        )}
        {categories
          .filter(
            (c) => kindFilter === 'all' || (c.kind ?? 'expense') === kindFilter
          )
          .map((cat) => {
            const active = catFilter === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setCatFilter(active ? 'all' : cat.id)}
                className="shrink-0 px-3 py-1.5 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
                style={{
                  backgroundColor: active
                    ? 'var(--primary-soft)'
                    : 'var(--surface)',
                  borderColor: active ? 'var(--primary)' : 'var(--outline)',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                {getCategoryName(cat, locale)}
              </button>
            );
          })}
      </div>

      {/* Sort Controls: Data / Valor + Crescente / Decrescente */}
      <div className="flex items-center justify-between gap-2">
        <div
          className="inline-flex p-0.5 rounded-xl border"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
          }}
        >
          <button
            type="button"
            id="history-sort-date"
            onClick={() => setSortBy('date')}
            className="px-3 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer"
            style={{
              backgroundColor:
                sortBy === 'date' ? 'var(--primary-soft)' : 'transparent',
              color:
                sortBy === 'date' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            {t.sortByDate}
          </button>
          <button
            type="button"
            id="history-sort-amount"
            onClick={() => setSortBy('amount')}
            className="px-3 py-1 rounded-lg text-[11.5px] font-semibold transition-colors cursor-pointer"
            style={{
              backgroundColor:
                sortBy === 'amount' ? 'var(--primary-soft)' : 'transparent',
              color:
                sortBy === 'amount' ? 'var(--primary)' : 'var(--text-secondary)',
            }}
          >
            {t.sortByAmount}
          </button>
        </div>

        <button
          type="button"
          id="history-sort-dir"
          onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
          className="px-3 py-1.5 rounded-xl border inline-flex items-center gap-1.5 text-[11.5px] font-semibold cursor-pointer transition-colors"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
            color: 'var(--text)',
          }}
        >
          {sortDir === 'asc' ? <ArrowUp size={13} /> : <ArrowDown size={13} />}
          <span>{sortDir === 'asc' ? t.sortAsc : t.sortDesc}</span>
        </button>
      </div>

      {/* Filtered Total Summary */}
      <div className="flex items-center justify-between px-1 text-[12px] text-[var(--text-secondary)]">
        <span className="tabular-nums">
          {filtered.length} {t.entriesCount}
        </span>
        <span className="tabular-nums">
          {kindFilter === 'all'
            ? viewAllMonths
              ? t.filteredBalanceLabel
              : t.balanceLabel
            : t.totalFiltered}
          :{' '}
          <strong
            style={{
              color:
                kindFilter === 'all'
                  ? totalFiltered < 0
                    ? 'var(--alert)'
                    : 'var(--primary)'
                  : 'var(--text)',
            }}
          >
            {formatCurrency(totalFiltered, locale, currency)}
          </strong>
        </span>
      </div>

      {/* Grouped Sections: Income ALWAYS on top, followed by Expenses/Investments */}
      {filtered.length === 0 ? (
        <div className="econiq-card p-8 text-center text-[13px] text-[var(--text-secondary)]">
          {t.noResults}
        </div>
      ) : (
        <div className="space-y-4">
          {incomeEntries.length > 0 && (
            <section id="history-section-income" className="space-y-1.5">
              <div className="flex items-center justify-between px-1.5">
                <span className="text-[12px] font-semibold text-[var(--primary)]">
                  {t.incomeSectionTitle} ({incomeEntries.length})
                </span>
                <span className="text-[12px] font-bold text-[var(--primary)] tabular-nums">
                  +{formatCurrency(incomeTotal, locale, currency)}
                </span>
              </div>
              <div className="econiq-card overflow-hidden">
                <ul className="divide-y divide-[var(--outline)]">
                  {incomeEntries.map(renderEntryRow)}
                </ul>
              </div>
            </section>
          )}

          {outflowEntries.length > 0 && (
            <section id="history-section-expenses" className="space-y-1.5">
              <div className="flex items-center justify-between px-1.5">
                <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                  {t.expensesSectionTitle} ({outflowEntries.length})
                </span>
                <span className="text-[12px] font-bold text-[var(--text)] tabular-nums">
                  {formatCurrency(outflowTotal, locale, currency)}
                </span>
              </div>
              <div className="econiq-card overflow-hidden">
                <ul className="divide-y divide-[var(--outline)]">
                  {outflowEntries.map(renderEntryRow)}
                </ul>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
