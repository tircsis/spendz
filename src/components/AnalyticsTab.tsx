import { useMemo, useState } from 'react';
import { Bug, ChevronLeft, ChevronRight, Repeat } from 'lucide-react';
import {
  computeAntEffect,
  computeBurnRate,
  computeCategoryComparisons,
  computeDonutSlices,
  computeMonthlyCashflow,
  filterOnlyExpensesByMonth,
  isExpense,
} from '../lib/analytics';
import {
  formatCurrency,
  formatDayHeading,
  formatMonthLabel,
  getCategoryName,
  shiftMonth,
  STRINGS,
} from '../lib/i18n';
import type {
  AnalyticsPeriod,
  AnalyticsTypeFilter,
  Category,
  Currency,
  Expense,
  Locale,
  Theme,
} from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

interface AnalyticsTabProps {
  locale: Locale;
  currency: Currency;
  theme: Theme;
  monthlyLimit: number;
  selectedMonth: string;
  categories: Category[];
  expenses: Expense[];
  initialCategoryId?: string | null;
  onChangeMonth: (monthKey: string) => void;
  onEditExpense: (expense: Expense) => void;
}

export function AnalyticsTab({
  locale,
  currency,
  theme,
  monthlyLimit,
  selectedMonth,
  categories,
  expenses,
  initialCategoryId = null,
  onChangeMonth,
  onEditExpense,
}: AnalyticsTabProps) {
  const t = STRINGS[locale];
  const [period, setPeriod] = useState<AnalyticsPeriod>('month');
  const [typeFilter, setTypeFilter] = useState<AnalyticsTypeFilter>('all');
  const [selectedCatId, setSelectedCatId] = useState<string | null>(
    initialCategoryId
  );

  const allowedCatIds = useMemo(() => {
    if (typeFilter === 'all') return undefined;
    return new Set(
      categories.filter((c) => c.type === typeFilter).map((c) => c.id)
    );
  }, [categories, typeFilter]);

  const catMap = useMemo(
    () => new Map(categories.map((c) => [c.id, c])),
    [categories]
  );

  const cashflow = useMemo(
    () => computeMonthlyCashflow(expenses, selectedMonth),
    [expenses, selectedMonth]
  );

  const investColor = theme === 'dark' ? '#60A5FA' : '#2563EB';

  // Filter expenses by selected period & category type (expenses only)
  const { periodExpenses, monthsSpan } = useMemo(() => {
    let list: Expense[] = [];
    let span = 1;
    if (period === 'month') {
      list = filterOnlyExpensesByMonth(expenses, selectedMonth);
      span = 1;
    } else if (period === '3months') {
      const keys = new Set([
        selectedMonth,
        shiftMonth(selectedMonth, -1),
        shiftMonth(selectedMonth, -2),
      ]);
      list = expenses.filter((e) => keys.has(e.date.slice(0, 7)) && isExpense(e));
      span = 3;
    } else {
      const year = selectedMonth.slice(0, 4);
      list = expenses.filter((e) => e.date.startsWith(`${year}-`) && isExpense(e));
      const uniqueMonths = new Set(list.map((e) => e.date.slice(0, 7)));
      span = Math.max(1, uniqueMonths.size);
    }
    if (allowedCatIds) {
      list = list.filter((e) => allowedCatIds.has(e.categoryId));
    }
    return { periodExpenses: list, monthsSpan: span };
  }, [expenses, period, selectedMonth, allowedCatIds]);

  const periodTotal = useMemo(
    () => periodExpenses.reduce((s, e) => s + e.amount, 0),
    [periodExpenses]
  );

  // 1. Donut slices
  const donutSlices = useMemo(
    () => computeDonutSlices(periodExpenses, categories, theme),
    [periodExpenses, categories, theme]
  );

  const activeSlice =
    donutSlices.find((s) => s.category.id === selectedCatId) ?? null;

  // Filtered entries below donut
  const donutEntries = useMemo(() => {
    const base = selectedCatId
      ? periodExpenses.filter((e) => e.categoryId === selectedCatId)
      : periodExpenses;
    return [...base]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 6);
  }, [periodExpenses, selectedCatId]);

  // 2. Comparative horizontal bars (current month vs 3-month average)
  const comparisons = useMemo(
    () =>
      computeCategoryComparisons(
        expenses,
        categories,
        selectedMonth,
        allowedCatIds
      ),
    [expenses, categories, selectedMonth, allowedCatIds]
  );
  const maxBarValue = useMemo(
    () =>
      Math.max(
        1,
        ...comparisons.flatMap((r) => [r.current, r.avg3Months])
      ),
    [comparisons]
  );

  // 3. Burn Rate curve (for selected month)
  const burn = useMemo(
    () => computeBurnRate(expenses, selectedMonth, monthlyLimit),
    [expenses, selectedMonth, monthlyLimit]
  );

  // 4. Ant Effect ranking
  const antItems = useMemo(
    () => computeAntEffect(periodExpenses, categories, monthsSpan),
    [periodExpenses, categories, monthsSpan]
  );

  // Donut SVG geometry
  const cx = 110;
  const cy = 110;
  const outerR = 82;
  const strokeW = 28;
  const circ = 2 * Math.PI * outerR;

  let cumulativeFraction = 0;
  const donutSegments = donutSlices.map((slice) => {
    const fraction = slice.percent / 100;
    const startAngle = cumulativeFraction * 2 * Math.PI - Math.PI / 2;
    const midAngle = (cumulativeFraction + fraction / 2) * 2 * Math.PI - Math.PI / 2;
    const dashLen = Math.max(0, fraction * circ - (donutSlices.length > 1 ? 3 : 0));
    const dashOffset = -cumulativeFraction * circ;
    cumulativeFraction += fraction;

    const isSelected = selectedCatId === slice.category.id;
    const popOut = slice.isTop || isSelected ? 6 : 0;
    const tx = Math.cos(midAngle) * popOut;
    const ty = Math.sin(midAngle) * popOut;

    return {
      slice,
      startAngle,
      dashLen,
      dashOffset,
      tx,
      ty,
      isSelected,
    };
  });

  // Burn Rate SVG geometry
  const bw = 320;
  const bh = 160;
  const padL = 8;
  const padR = 12;
  const padT = 14;
  const padB = 24;
  const plotW = bw - padL - padR;
  const plotH = bh - padT - padB;
  const maxActual = Math.max(
    0,
    ...burn.points.map((p) => p.cumulative ?? 0)
  );
  const yMax = Math.max(monthlyLimit * 1.08, maxActual * 1.12, 100);

  const bx = (day: number) =>
    padL + ((day - 1) / Math.max(1, burn.daysInMonth - 1)) * plotW;
  const by = (val: number) => padT + plotH - (val / yMax) * plotH;

  const actualPoints = burn.points.filter((p) => p.cumulative !== null);
  const actualPath = actualPoints
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${bx(p.day)} ${by(p.cumulative ?? 0)}`)
    .join(' ');
  const idealPath = `M ${bx(1)} ${by(burn.points[0]?.ideal ?? 0)} L ${bx(
    burn.daysInMonth
  )} ${by(monthlyLimit)}`;
  const lastActual = actualPoints[actualPoints.length - 1];
  const isBurnOverPace =
    monthlyLimit > 0 && burn.projectedTotal > monthlyLimit;

  return (
    <div className="px-4 pt-5 pb-28 space-y-4 animate-pop-in">
      {/* Header + Month Selector */}
      <header className="flex items-center justify-between gap-2">
        <h1 className="font-display text-[20px] leading-[26px] font-semibold tracking-tight text-[var(--text)]">
          {t.tabAnalytics}
        </h1>
        <div
          className="flex items-center gap-1 px-1.5 py-1 rounded-full border"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
          }}
        >
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, -1))}
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <ChevronLeft size={14} />
          </button>
          <span className="text-[12px] font-semibold px-1 min-w-[70px] text-center text-[var(--text)] tabular-nums">
            {formatMonthLabel(selectedMonth, locale)}
          </span>
          <button
            type="button"
            onClick={() => onChangeMonth(shiftMonth(selectedMonth, 1))}
            className="p-1 rounded-full text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </header>

      {/* Filters: Period & Type */}
      <div className="space-y-2">
        <div
          className="grid grid-cols-3 p-1 rounded-xl border"
          style={{
            backgroundColor: 'var(--surface)',
            borderColor: 'var(--outline)',
          }}
        >
          {(
            [
              ['month', t.periodMonth],
              ['3months', t.period3Months],
              ['year', t.periodYear],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              id={`analytics-period-${id}`}
              onClick={() => {
                setPeriod(id);
                setSelectedCatId(null);
              }}
              className="py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer"
              style={{
                backgroundColor:
                  period === id ? 'var(--primary-soft)' : 'transparent',
                color:
                  period === id ? 'var(--primary)' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {(
            [
              ['all', t.filterAll],
              ['essential', t.filterEssential],
              ['flexible', t.filterFlexible],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              id={`analytics-type-${id}`}
              onClick={() => {
                setTypeFilter(id);
                setSelectedCatId(null);
              }}
              className="px-3 py-1 rounded-full text-[12px] font-medium border transition-colors cursor-pointer"
              style={{
                backgroundColor:
                  typeFilter === id ? 'var(--text)' : 'var(--surface)',
                borderColor:
                  typeFilter === id ? 'var(--text)' : 'var(--outline)',
                color:
                  typeFilter === id ? 'var(--bg)' : 'var(--text-secondary)',
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Compact Cashflow Summary Card */}
      <section className="econiq-card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[15px] font-semibold text-[var(--text)]">
            {t.cashflowTitle}
          </h2>
          {cashflow.income > 0 && (
            <span
              className="text-[11px] font-semibold px-2 py-0.5 rounded-full tabular-nums"
              style={{
                backgroundColor:
                  theme === 'dark'
                    ? 'rgba(96, 165, 250, 0.16)'
                    : 'rgba(37, 99, 235, 0.10)',
                color: investColor,
              }}
            >
              {t.savingsRateLabel}:{' '}
              {Math.round((cashflow.investments / cashflow.income) * 100)}%
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 gap-3 tabular-nums">
          <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.incomeLabel}
            </div>
            <div className="text-[14px] font-bold text-[var(--primary)] mt-0.5">
              {formatCurrency(cashflow.income, locale, currency)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.expensesLabel}
            </div>
            <div className="text-[14px] font-bold text-[var(--alert)] mt-0.5">
              {formatCurrency(cashflow.expenses, locale, currency)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.investedLabel}
            </div>
            <div
              className="text-[14px] font-bold mt-0.5"
              style={{ color: investColor }}
            >
              {formatCurrency(cashflow.investments, locale, currency)}
            </div>
          </div>
          <div className="p-2.5 rounded-xl" style={{ backgroundColor: 'var(--bg)' }}>
            <div className="text-[11px] text-[var(--text-secondary)]">
              {t.balanceLabel}
            </div>
            <div
              className="text-[14px] font-bold mt-0.5"
              style={{
                color: cashflow.balance < 0 ? 'var(--alert)' : 'var(--text)',
              }}
            >
              {formatCurrency(cashflow.balance, locale, currency)}
            </div>
          </div>
        </div>
      </section>

      {/* Chart 1: Interactive Donut with Exploded Coral Top Slice */}
      <section className="econiq-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              {t.chartDonutTitle}
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {t.chartDonutHint}
            </p>
          </div>
          {selectedCatId && (
            <button
              type="button"
              onClick={() => setSelectedCatId(null)}
              className="text-[11px] font-semibold text-[var(--primary)] cursor-pointer shrink-0"
            >
              {t.clearFilter}
            </button>
          )}
        </div>

        {donutSlices.length === 0 ? (
          <div className="py-8 text-center text-[13px] text-[var(--text-secondary)]">
            {t.emptyMonthTitle}
          </div>
        ) : (
          <>
            <div className="flex justify-center">
              <svg
                viewBox="0 0 220 220"
                className="w-[210px] h-[210px] overflow-visible"
                role="img"
                aria-label={t.chartDonutTitle}
              >
                {donutSegments.map(({ slice, dashLen, dashOffset, tx, ty, isSelected }) => (
                  <circle
                    key={slice.category.id}
                    cx={cx}
                    cy={cy}
                    r={outerR}
                    fill="none"
                    stroke={slice.color}
                    strokeWidth={isSelected ? strokeW + 4 : strokeW}
                    strokeDasharray={`${dashLen} ${circ}`}
                    strokeDashoffset={dashOffset}
                    transform={`translate(${tx}, ${ty}) rotate(-90 ${cx} ${cy})`}
                    opacity={selectedCatId && !isSelected ? 0.35 : 1}
                    className="cursor-pointer transition-all duration-300"
                    onClick={() =>
                      setSelectedCatId((prev) =>
                        prev === slice.category.id ? null : slice.category.id
                      )
                    }
                  />
                ))}
                {/* Center KPI */}
                <text
                  x={cx}
                  y={cy - 10}
                  textAnchor="middle"
                  className="fill-[var(--text-secondary)] text-[11px] font-medium"
                >
                  {activeSlice
                    ? getCategoryName(activeSlice.category, locale)
                    : t.totalLabel}
                </text>
                <text
                  x={cx}
                  y={cy + 14}
                  textAnchor="middle"
                  className="font-display fill-[var(--text)] text-[18px] font-bold tabular-nums"
                >
                  {formatCurrency(
                    activeSlice ? activeSlice.amount : periodTotal,
                    locale,
                    currency
                  )}
                </text>
                {activeSlice && (
                  <text
                    x={cx}
                    y={cy + 31}
                    textAnchor="middle"
                    className="fill-[var(--text-secondary)] text-[11px] font-semibold tabular-nums"
                  >
                    {Math.round(activeSlice.percent)}% • {activeSlice.count}x
                  </text>
                )}
              </svg>
            </div>

            {/* Category Legend Chips */}
            <div className="flex flex-wrap gap-1.5">
              {donutSlices.map((s) => {
                const active = selectedCatId === s.category.id;
                return (
                  <button
                    key={s.category.id}
                    type="button"
                    onClick={() =>
                      setSelectedCatId((prev) =>
                        prev === s.category.id ? null : s.category.id
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition-all cursor-pointer tabular-nums"
                    style={{
                      backgroundColor: active
                        ? 'var(--primary-soft)'
                        : 'var(--bg)',
                      borderColor: active ? s.color : 'var(--outline)',
                      color: 'var(--text)',
                    }}
                  >
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span>{getCategoryName(s.category, locale)}</span>
                    <span className="text-[var(--text-secondary)]">
                      {Math.round(s.percent)}%
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Filtered list below donut */}
            {activeSlice && (
              <div className="pt-2 border-t border-[var(--outline)] space-y-1">
                {donutEntries.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => onEditExpense(entry)}
                    className="w-full py-1.5 flex items-center justify-between text-left hover:opacity-80 cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-[13px] font-medium text-[var(--text)] truncate flex items-center gap-1">
                        <span>{entry.note || getCategoryName(activeSlice.category, locale)}</span>
                        {entry.recurringRuleId && (
                          <Repeat size={10} className="text-[var(--primary)]" />
                        )}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {formatDayHeading(entry.date, locale)}
                      </div>
                    </div>
                    <span className="text-[13px] font-semibold text-[var(--text)] tabular-nums shrink-0">
                      {formatCurrency(entry.amount, locale, currency)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </section>

      {/* Chart 2: Comparative Horizontal Bars (Current vs 3-Month Avg) */}
      <section className="econiq-card p-4 space-y-3">
        <div>
          <h2 className="text-[15px] font-semibold text-[var(--text)]">
            {t.chartCompareTitle}
          </h2>
          <p className="text-[12px] text-[var(--text-secondary)]">
            {t.chartCompareHint}
          </p>
        </div>

        {comparisons.length === 0 ? (
          <div className="py-6 text-center text-[13px] text-[var(--text-secondary)]">
            {t.emptyMonthTitle}
          </div>
        ) : (
          <div className="space-y-3">
            {comparisons.map((row) => {
              const curPct = Math.min(100, (row.current / maxBarValue) * 100);
              const avgPct = Math.min(100, (row.avg3Months / maxBarValue) * 100);
              const catColor = row.overAverage
                ? 'var(--alert)'
                : theme === 'dark'
                ? row.category.colorDark
                : row.category.colorLight;
              return (
                <div key={row.category.id} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-medium text-[var(--text)] truncate">
                      {getCategoryName(row.category, locale)}
                    </span>
                    <div className="flex items-center gap-2 tabular-nums shrink-0">
                      <span className="font-semibold text-[var(--text)]">
                        {formatCurrency(row.current, locale, currency)}
                      </span>
                      {row.diffPercent !== null && (
                        <span
                          className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
                          style={{
                            backgroundColor: row.overAverage
                              ? 'var(--alert-soft)'
                              : 'var(--primary-soft)',
                            color: row.overAverage
                              ? 'var(--alert)'
                              : 'var(--primary)',
                          }}
                        >
                          {row.diffPercent > 0 ? '+' : ''}
                          {Math.round(row.diffPercent)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div
                    className="relative h-3 rounded-full overflow-visible"
                    style={{ backgroundColor: 'var(--bg)' }}
                  >
                    {/* Solid current bar */}
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${curPct}%`, backgroundColor: catColor }}
                    />
                    {/* 3-month average marker line */}
                    {row.avg3Months > 0 && (
                      <div
                        title={`${t.avg3mLabel}: ${formatCurrency(
                          row.avg3Months,
                          locale,
                          currency
                        )}`}
                        className="absolute -top-0.5 -bottom-0.5 w-[2.5px] rounded-full"
                        style={{
                          left: `calc(${Math.min(99, avgPct)}% - 1.25px)`,
                          backgroundColor: 'var(--text)',
                          opacity: 0.7,
                        }}
                      />
                    )}
                  </div>
                </div>
              );
            })}
            <div className="flex items-center gap-3 pt-1 text-[11px] text-[var(--text-secondary)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2 rounded-sm bg-[var(--alert)]" />
                {t.aboveNormal}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-[2.5px] h-3 rounded-full bg-[var(--text)] opacity-70" />
                {t.avg3mLabel}
              </span>
            </div>
          </div>
        )}
      </section>

      {/* Chart 3: Daily Burn Rate Curve */}
      <section className="econiq-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              {t.chartBurnTitle}
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {t.chartBurnHint}
            </p>
          </div>
          {monthlyLimit > 0 && burn.currentDay > 0 && (
            <div className="text-right tabular-nums shrink-0">
              <div className="text-[10px] text-[var(--text-secondary)]">
                {t.projectedEnd}
              </div>
              <div
                className="text-[13px] font-bold"
                style={{
                  color: isBurnOverPace ? 'var(--alert)' : 'var(--primary)',
                }}
              >
                {formatCurrency(burn.projectedTotal, locale, currency)}
              </div>
            </div>
          )}
        </div>

        {monthlyLimit <= 0 ? (
          <div className="py-6 text-center text-[13px] text-[var(--text-secondary)]">
            {t.noLimitSet}
          </div>
        ) : (
          <>
            <svg
              viewBox={`0 0 ${bw} ${bh}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label={t.chartBurnTitle}
            >
              {/* Baseline grid */}
              {[0.25, 0.5, 0.75, 1].map((f) => {
                const y = padT + plotH * (1 - f);
                return (
                  <line
                    key={f}
                    x1={padL}
                    y1={y}
                    x2={bw - padR}
                    y2={y}
                    stroke="var(--outline)"
                    strokeWidth="1"
                  />
                );
              })}

              {/* Ideal dashed pace line */}
              <path
                d={idealPath}
                fill="none"
                stroke="var(--text-secondary)"
                strokeWidth="1.75"
                strokeDasharray="5 4"
                opacity="0.7"
              />

              {/* Actual cumulative curve */}
              {actualPath && (
                <path
                  d={actualPath}
                  fill="none"
                  stroke={isBurnOverPace ? 'var(--alert)' : 'var(--primary)'}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* End dot */}
              {lastActual && (
                <circle
                  cx={bx(lastActual.day)}
                  cy={by(lastActual.cumulative ?? 0)}
                  r="4.5"
                  fill={isBurnOverPace ? 'var(--alert)' : 'var(--primary)'}
                  stroke="var(--surface)"
                  strokeWidth="2"
                />
              )}

              {/* X-axis labels */}
              {[1, 10, 20, burn.daysInMonth].map((d) => (
                <text
                  key={d}
                  x={bx(d)}
                  y={bh - 6}
                  textAnchor={d === 1 ? 'start' : d === burn.daysInMonth ? 'end' : 'middle'}
                  className="fill-[var(--text-secondary)] text-[10px] tabular-nums"
                >
                  {d}
                </text>
              ))}
            </svg>

            <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1.5">
                  <span
                    className="w-3 h-[3px] rounded-full"
                    style={{
                      backgroundColor: isBurnOverPace
                        ? 'var(--alert)'
                        : 'var(--primary)',
                    }}
                  />
                  {t.actualPace}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 border-t-2 border-dashed border-[var(--text-secondary)]" />
                  {t.idealPace}
                </span>
              </div>
              <span className="tabular-nums font-medium">
                {formatCurrency(monthlyLimit, locale, currency)}
              </span>
            </div>
          </>
        )}
      </section>

      {/* Chart 4: Efeito Formiga (Frequency × Monthly/Annual Impact) */}
      <section className="econiq-card p-4 space-y-3">
        <div className="flex items-start gap-2">
          <div
            className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
            style={{
              backgroundColor: 'var(--warn-soft)',
              color: 'var(--warn-text)',
            }}
          >
            <Bug size={17} />
          </div>
          <div>
            <h2 className="text-[15px] font-semibold text-[var(--text)]">
              {t.chartAntTitle}
            </h2>
            <p className="text-[12px] text-[var(--text-secondary)]">
              {t.chartAntHint}
            </p>
          </div>
        </div>

        {antItems.length === 0 ? (
          <div className="py-5 text-center text-[13px] text-[var(--text-secondary)]">
            {t.antEmpty}
          </div>
        ) : (
          <div className="space-y-3">
            {antItems.map((item) => {
              const cat = catMap.get(item.categoryId);
              const maxAnnual = Math.max(1, antItems[0]?.annualImpact ?? 1);
              const barPct = Math.min(100, (item.annualImpact / maxAnnual) * 100);
              return (
                <div key={item.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-[13px] font-semibold text-[var(--text)] truncate">
                        {item.label}
                      </span>
                      <span
                        className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold tabular-nums shrink-0"
                        style={{
                          backgroundColor: 'var(--warn-soft)',
                          color: 'var(--warn-text)',
                        }}
                      >
                        {item.count}x
                      </span>
                    </div>
                    <div className="text-right tabular-nums shrink-0">
                      <span className="text-[13px] font-bold text-[var(--text)]">
                        {formatCurrency(item.totalMonth, locale, currency)}/{t.perMonth}
                      </span>
                      <span className="text-[11px] text-[var(--text-secondary)] ml-1.5">
                        ({formatCurrency(item.annualImpact, locale, currency)}/{t.perYear})
                      </span>
                    </div>
                  </div>
                  <div
                    className="h-2 rounded-full overflow-hidden"
                    style={{ backgroundColor: 'var(--bg)' }}
                  >
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${barPct}%`,
                        backgroundColor: 'var(--warn-chart)',
                      }}
                    />
                  </div>
                  {cat && (
                    <div className="flex items-center gap-1 text-[10px] text-[var(--text-secondary)]">
                      <CategoryIcon name={cat.icon} size={11} />
                      <span>{getCategoryName(cat, locale)}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
