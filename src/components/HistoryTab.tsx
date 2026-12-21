import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Pencil,
  Repeat,
  Search,
  Settings,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { getEntryKind } from '../lib/analytics';
import {
  formatCurrency,
  formatDayHeading,
  getCategoryName,
  STRINGS,
} from '../lib/i18n';
import type {
  Category,
  Currency,
  Expense,
  Locale,
  Theme,
  TransactionKind,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

interface HistoryTabProps {
  locale: Locale;
  currency: Currency;
  theme: Theme;
  categories: Category[];
  expenses: Expense[];
  onEditExpense: (expense: Expense) => void;
  onTogglePaid: (id: string) => void;
  onDeleteExpense: (id: string) => void;
  onOpenSettings: () => void;
}

export function HistoryTab({
  locale,
  currency,
  theme,
  categories,
  expenses,
  onEditExpense,
  onTogglePaid,
  onDeleteExpense,
  onOpenSettings,
}: HistoryTabProps) {
  const t = STRINGS[locale];
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<'all' | TransactionKind>('all');
  const [catFilter, setCatFilter] = useState<string>('all');
  const [onlyUnpaid, setOnlyUnpaid] = useState(false);
  const [onlyAvoidable, setOnlyAvoidable] = useState(false);
  const [onlyRecurring, setOnlyRecurring] = useState(false);

  const investColor = theme === 'dark' ? '#60A5FA' : '#2563EB';
  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return expenses
      .filter((e) => {
        const k = getEntryKind(e);
        if (kindFilter !== 'all' && k !== kindFilter) return false;
        if (catFilter !== 'all' && e.categoryId !== catFilter) return false;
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
      })
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  }, [expenses, query, kindFilter, catFilter, onlyUnpaid, onlyAvoidable, onlyRecurring, catMap, locale]);

  const totalFiltered = useMemo(() => {
    if (kindFilter === 'all') {
      return filtered.reduce((s, e) => {
        const k = getEntryKind(e);
        return k === 'income' ? s + e.amount : s - e.amount;
      }, 0);
    }
    return filtered.reduce((s, e) => s + e.amount, 0);
  }, [filtered, kindFilter]);

  // Group by YYYY-MM-DD
  const grouped = useMemo(() => {
    const map = new Map<string, Expense[]>();
    for (const e of filtered) {
      const list = map.get(e.date) ?? [];
      list.push(e);
      map.set(e.date, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="px-4 pt-5 pb-28 space-y-4 animate-pop-in">
      {/* Header with Settings Gear */}
      <header className="flex items-center justify-between">
        <h1 className="font-display text-[20px] leading-[26px] font-semibold tracking-tight text-[var(--text)]">
          {t.tabHistory}
        </h1>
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
      </header>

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
              theme === 'dark' ? 'rgba(96, 165, 250, 0.16)' : 'rgba(37, 99, 235, 0.10)',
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
        {categories
          .filter((c) => kindFilter === 'all' || (c.kind ?? 'expense') === kindFilter)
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

      {/* Filtered Total Summary */}
      <div className="flex items-center justify-between px-1 text-[12px] text-[var(--text-secondary)]">
        <span className="tabular-nums">
          {filtered.length} {t.entriesCount}
        </span>
        <span className="tabular-nums">
          {kindFilter === 'all'
            ? locale === 'pt-BR'
              ? 'Saldo filtrado'
              : 'Filtered balance'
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

      {/* Grouped Daily List */}
      {grouped.length === 0 ? (
        <div className="econiq-card p-8 text-center text-[13px] text-[var(--text-secondary)]">
          {t.noResults}
        </div>
      ) : (
        <div className="space-y-3">
          {grouped.map(([dateStr, items]) => {
            const dayNet = items.reduce((s, e) => {
              const k = getEntryKind(e);
              return k === 'income' ? s + e.amount : s - e.amount;
            }, 0);
            return (
              <section key={dateStr} className="space-y-1.5">
                <div className="flex items-center justify-between px-1.5">
                  <span className="text-[12px] font-semibold text-[var(--text-secondary)]">
                    {formatDayHeading(dateStr, locale)}
                  </span>
                  <span
                    className="text-[12px] font-semibold tabular-nums"
                    style={{
                      color:
                        dayNet > 0
                          ? 'var(--primary)'
                          : 'var(--text-secondary)',
                    }}
                  >
                    {dayNet > 0 ? '+' : ''}
                    {formatCurrency(dayNet, locale, currency)}
                  </span>
                </div>
                <div className="econiq-card overflow-hidden">
                  <ul className="divide-y divide-[var(--outline)]">
                    {items.map((entry) => {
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
                          className="px-3.5 py-3 flex items-center justify-between gap-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div
                              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                              style={{
                                backgroundColor: `${catColor}1F`,
                                color: catColor,
                              }}
                            >
                              <CategoryIcon
                                name={cat?.icon ?? 'Package'}
                                size={18}
                              />
                            </div>
                            <div className="min-w-0">
                              <div className="text-[14px] font-medium text-[var(--text)] truncate flex items-center gap-1.5">
                                <span className="truncate">
                                  {entry.note ||
                                    (cat ? getCategoryName(cat, locale) : '')}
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
                                {entry.recurringRuleId && (
                                  <Repeat
                                    size={11}
                                    className="shrink-0 text-[var(--primary)]"
                                  />
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5">
                                <span className="text-[12px] text-[var(--text-secondary)] truncate">
                                  {cat ? getCategoryName(cat, locale) : ''}
                                </span>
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
                                        entry.paid === false
                                          ? 'var(--alert)'
                                          : 'var(--primary)',
                                    }}
                                  >
                                    {entry.paid === false ? t.unpaidTag : t.paidTag}
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className="text-[14px] font-semibold tabular-nums"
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
                              <Pencil size={14} />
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
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
