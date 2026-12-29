import type {
  AntEffectItem,
  BurnRatePoint,
  CalendarDaySummary,
  Category,
  CategoryBudgetProgress,
  CategoryComparison,
  Currency,
  DonutSlice,
  Expense,
  FinancialHealthScore,
  Locale,
  MonthlyCashflow,
  SafeToSpendSummary,
  SavingsAlert,
  Theme,
  TopExpenseSummary,
  TransactionKind,
} from '../types/finance';
import {
  formatCurrency,
  getCategoryName,
  getDaysInMonth,
  getMonthKey,
  shiftMonth,
  STRINGS,
  toDateStr,
} from './i18n';
import { getV11Strings } from './v11Strings';

export function getEntryKind(e: Expense): TransactionKind {
  return e.kind ?? 'expense';
}

export function isExpense(e: Expense): boolean {
  return getEntryKind(e) === 'expense';
}

export function filterExpensesByMonth(expenses: Expense[], monthKey: string): Expense[] {
  return expenses.filter((e) => e.date.startsWith(`${monthKey}-`));
}

export function filterOnlyExpensesByMonth(expenses: Expense[], monthKey: string): Expense[] {
  return expenses.filter((e) => e.date.startsWith(`${monthKey}-`) && isExpense(e));
}

export function getMonthTotal(expenses: Expense[], monthKey: string): number {
  return filterOnlyExpensesByMonth(expenses, monthKey).reduce((sum, e) => sum + e.amount, 0);
}

export function computeMonthlyCashflow(expenses: Expense[], monthKey: string): MonthlyCashflow {
  const entries = filterExpensesByMonth(expenses, monthKey);
  let income = 0;
  let expenseTotal = 0;
  let investments = 0;

  for (const e of entries) {
    const k = getEntryKind(e);
    if (k === 'income') income += e.amount;
    else if (k === 'investment') investments += e.amount;
    else expenseTotal += e.amount;
  }

  return {
    income,
    expenses: expenseTotal,
    investments,
    balance: income - expenseTotal - investments,
  };
}

export function computeTopExpense(
  expenses: Expense[],
  categories: Category[],
  monthKey: string
): TopExpenseSummary | null {
  const current = filterOnlyExpensesByMonth(expenses, monthKey);
  if (current.length === 0) return null;

  const total = current.reduce((s, e) => s + e.amount, 0);
  const byCat = new Map<string, { amount: number; count: number }>();
  for (const e of current) {
    const prev = byCat.get(e.categoryId) ?? { amount: 0, count: 0 };
    byCat.set(e.categoryId, { amount: prev.amount + e.amount, count: prev.count + 1 });
  }

  let bestCatId = '';
  let best = { amount: -1, count: 0 };
  for (const [catId, data] of byCat.entries()) {
    if (data.amount > best.amount) {
      best = data;
      bestCatId = catId;
    }
  }

  const category = categories.find((c) => c.id === bestCatId);
  if (!category) return null;

  const prevMonthKey = shiftMonth(monthKey, -1);
  const previousMonthAmount = filterOnlyExpensesByMonth(expenses, prevMonthKey)
    .filter((e) => e.categoryId === bestCatId)
    .reduce((s, e) => s + e.amount, 0);

  const deltaPercent =
    previousMonthAmount > 0
      ? ((best.amount - previousMonthAmount) / previousMonthAmount) * 100
      : null;

  let otherBreakdown: TopExpenseSummary['otherBreakdown'] = undefined;
  if (bestCatId === 'other') {
    const groups = new Map<
      string,
      { label: string; noteKey?: string; amount: number; count: number }
    >();
    for (const e of current) {
      if (e.categoryId !== 'other') continue;
      const sliceKey = getExpenseChartGroupKey(e);
      const isSpec = sliceKey.startsWith('other:');
      const prev = groups.get(sliceKey) ?? {
        label: isSpec ? e.note.trim() : '',
        noteKey: isSpec ? sliceKey.slice(6) : undefined,
        amount: 0,
        count: 0,
      };
      groups.set(sliceKey, {
        ...prev,
        amount: prev.amount + e.amount,
        count: prev.count + 1,
      });
    }
    const sorted = Array.from(groups.entries()).sort((a, b) => b[1].amount - a[1].amount);
    const usedOtherColors = new Set<string>();
    otherBreakdown = sorted.map(([sliceKey, data]) => {
      const pal = data.noteKey
        ? getOtherSpecPaletteColor(data.noteKey, usedOtherColors)
        : { light: category.colorLight, dark: category.colorDark };
      return {
        sliceKey,
        label: data.label,
        amount: data.amount,
        percent: best.amount > 0 ? (data.amount / best.amount) * 100 : 0,
        colorLight: pal.light,
        colorDark: pal.dark,
        count: data.count,
      };
    });
  }

  return {
    category,
    amount: best.amount,
    sharePercent: total > 0 ? (best.amount / total) * 100 : 0,
    previousMonthAmount,
    deltaPercent,
    count: best.count,
    otherBreakdown,
  };
}

const OTHER_SPEC_PALETTE: ReadonlyArray<{ light: string; dark: string }> = [
  { light: '#4F46E5', dark: '#818CF8' }, // Indigo
  { light: '#0D9488', dark: '#2DD4BF' }, // Teal
  { light: '#D97706', dark: '#FBBF24' }, // Amber
  { light: '#C026D3', dark: '#E879F9' }, // Fuchsia
  { light: '#0284C7', dark: '#38BDF8' }, // Sky
  { light: '#E11D48', dark: '#FB7185' }, // Rose
  { light: '#65A30D', dark: '#A3E635' }, // Lime
  { light: '#7C3AED', dark: '#A78BFA' }, // Violet
  { light: '#0891B2', dark: '#22D3EE' }, // Cyan
  { light: '#EA580C', dark: '#FB923C' }, // Orange
  { light: '#059669', dark: '#34D399' }, // Emerald
  { light: '#DB2777', dark: '#F472B6' }, // Pink
  { light: '#2563EB', dark: '#60A5FA' }, // Blue
  { light: '#B45309', dark: '#FCD34D' }, // Gold
];

/** Normalizes a note inside category "other" so accents/case/spaces merge consistently. */
export function normalizeOtherSpecKey(note: string): string {
  return note
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ');
}

/** Returns the chart grouping key for an expense (`other:<normNote>` when specified, else `categoryId`). */
export function getExpenseChartGroupKey(expense: Expense): string {
  if (expense.categoryId === 'other') {
    const norm = normalizeOtherSpecKey(expense.note);
    if (norm) return `other:${norm}`;
  }
  return expense.categoryId;
}

/**
 * Generates a deterministic, distinct high-contrast color pair for a specified "other"
 * expense label. Probes forward in the curated palette if `usedLightColors` already
 * contains the hashed color so distinct specs never collide in the same chart.
 */
export function getOtherSpecPaletteColor(
  normKey: string,
  usedLightColors?: Set<string>
): { light: string; dark: string } {
  let hash = 0;
  for (let i = 0; i < normKey.length; i += 1) {
    hash = (hash * 31 + normKey.charCodeAt(i)) >>> 0;
  }
  let idx = hash % OTHER_SPEC_PALETTE.length;
  if (usedLightColors) {
    for (let step = 0; step < OTHER_SPEC_PALETTE.length; step += 1) {
      const candidateIdx = (idx + step) % OTHER_SPEC_PALETTE.length;
      if (!usedLightColors.has(OTHER_SPEC_PALETTE[candidateIdx].light)) {
        idx = candidateIdx;
        break;
      }
    }
    usedLightColors.add(OTHER_SPEC_PALETTE[idx].light);
  }
  return OTHER_SPEC_PALETTE[idx];
}

export function computeDonutSlices(
  expenses: Expense[],
  categories: Category[],
  theme: Theme
): DonutSlice[] {
  const onlyExp = expenses.filter(isExpense);
  const total = onlyExp.reduce((s, e) => s + e.amount, 0);
  if (total <= 0) return [];

  const groups = new Map<
    string,
    { categoryId: string; amount: number; count: number; label?: string; noteKey?: string }
  >();
  for (const e of onlyExp) {
    const key = getExpenseChartGroupKey(e);
    const isOtherSpec = key.startsWith('other:');
    const prev = groups.get(key) ?? {
      categoryId: e.categoryId,
      amount: 0,
      count: 0,
      label: isOtherSpec ? e.note.trim() : undefined,
      noteKey: isOtherSpec ? key.slice(6) : undefined,
    };
    groups.set(key, {
      ...prev,
      amount: prev.amount + e.amount,
      count: prev.count + 1,
    });
  }

  const sorted = Array.from(groups.entries())
    .map(([sliceKey, data]) => {
      const category = categories.find((c) => c.id === data.categoryId);
      return category ? { sliceKey, category, ...data } : null;
    })
    .filter(
      (
        x
      ): x is {
        sliceKey: string;
        category: Category;
        categoryId: string;
        amount: number;
        count: number;
        label?: string;
        noteKey?: string;
      } => x !== null
    )
    .sort((a, b) => b.amount - a.amount);

  const coralColor = theme === 'dark' ? '#FF7A66' : '#C03E2D';
  const usedOtherColors = new Set<string>();

  return sorted.map((item, idx) => {
    const isTop = idx === 0;
    const isOtherSpec = Boolean(item.noteKey);
    let color: string;
    if (isOtherSpec && item.noteKey) {
      const pal = getOtherSpecPaletteColor(item.noteKey, usedOtherColors);
      color = theme === 'dark' ? pal.dark : pal.light;
    } else if (isTop) {
      color = coralColor;
    } else {
      color = theme === 'dark' ? item.category.colorDark : item.category.colorLight;
    }

    return {
      sliceKey: item.sliceKey,
      category: item.category,
      label: item.label,
      noteKey: item.noteKey,
      amount: item.amount,
      percent: (item.amount / total) * 100,
      color,
      isTop,
      count: item.count,
    };
  });
}

export function computeCategoryComparisons(
  allExpenses: Expense[],
  categories: Category[],
  monthKey: string,
  allowedCatIds?: Set<string>
): CategoryComparison[] {
  const prevKeys = [shiftMonth(monthKey, -1), shiftMonth(monthKey, -2), shiftMonth(monthKey, -3)];

  const metaMap = new Map<
    string,
    { categoryId: string; label?: string; noteKey?: string }
  >();
  const currentMap = new Map<string, number>();
  for (const e of filterOnlyExpensesByMonth(allExpenses, monthKey)) {
    if (allowedCatIds && !allowedCatIds.has(e.categoryId)) continue;
    const key = getExpenseChartGroupKey(e);
    if (!metaMap.has(key)) {
      const isOtherSpec = key.startsWith('other:');
      metaMap.set(key, {
        categoryId: e.categoryId,
        label: isOtherSpec ? e.note.trim() : undefined,
        noteKey: isOtherSpec ? key.slice(6) : undefined,
      });
    }
    currentMap.set(key, (currentMap.get(key) ?? 0) + e.amount);
  }

  const avgMap = new Map<string, number>();
  for (const pk of prevKeys) {
    const monthEntries = filterOnlyExpensesByMonth(allExpenses, pk);
    for (const e of monthEntries) {
      if (allowedCatIds && !allowedCatIds.has(e.categoryId)) continue;
      const key = getExpenseChartGroupKey(e);
      if (!metaMap.has(key)) {
        const isOtherSpec = key.startsWith('other:');
        metaMap.set(key, {
          categoryId: e.categoryId,
          label: isOtherSpec ? e.note.trim() : undefined,
          noteKey: isOtherSpec ? key.slice(6) : undefined,
        });
      }
      avgMap.set(key, (avgMap.get(key) ?? 0) + e.amount);
    }
  }

  const activeKeys = new Set<string>([...currentMap.keys(), ...avgMap.keys()]);
  const rows: CategoryComparison[] = [];
  const usedOtherColors = new Set<string>();

  for (const key of activeKeys) {
    const meta = metaMap.get(key);
    if (!meta) continue;
    const category = categories.find((c) => c.id === meta.categoryId);
    if (!category || (category.kind ?? 'expense') !== 'expense') continue;
    const current = currentMap.get(key) ?? 0;
    const avg3Months = (avgMap.get(key) ?? 0) / 3;
    const diffPercent = avg3Months > 0 ? ((current - avg3Months) / avg3Months) * 100 : null;
    rows.push({
      key,
      category,
      label: meta.label,
      current,
      avg3Months,
      diffPercent,
      overAverage: avg3Months > 0 && current > avg3Months,
    });
  }

  const sorted = rows.sort((a, b) => b.current - a.current || b.avg3Months - a.avg3Months);
  for (const row of sorted) {
    if (row.key.startsWith('other:')) {
      const pal = getOtherSpecPaletteColor(row.key.slice(6), usedOtherColors);
      row.colorLight = pal.light;
      row.colorDark = pal.dark;
    }
  }
  return sorted;
}

export function computeBurnRate(
  allExpenses: Expense[],
  monthKey: string,
  monthlyLimit: number,
  referenceDate: Date = new Date()
): { points: BurnRatePoint[]; projectedTotal: number; currentDay: number; daysInMonth: number } {
  const daysInMonth = getDaysInMonth(monthKey);
  const currentMonthKey = `${referenceDate.getFullYear()}-${String(
    referenceDate.getMonth() + 1
  ).padStart(2, '0')}`;

  const isCurrentMonth = monthKey === currentMonthKey;
  const isPastMonth = monthKey < currentMonthKey;
  const currentDay = isCurrentMonth
    ? Math.min(referenceDate.getDate(), daysInMonth)
    : isPastMonth
    ? daysInMonth
    : 0;

  const dailyTotals = new Array<number>(daysInMonth + 1).fill(0);
  for (const e of filterOnlyExpensesByMonth(allExpenses, monthKey)) {
    const day = Number(e.date.split('-')[2]);
    if (day >= 1 && day <= daysInMonth) {
      dailyTotals[day] += e.amount;
    }
  }

  const points: BurnRatePoint[] = [];
  let running = 0;
  for (let d = 1; d <= daysInMonth; d++) {
    running += dailyTotals[d];
    points.push({
      day: d,
      cumulative: d <= currentDay ? running : null,
      ideal: monthlyLimit > 0 ? (monthlyLimit / daysInMonth) * d : 0,
    });
  }

  const totalSoFar = currentDay > 0 ? points[currentDay - 1]?.cumulative ?? 0 : 0;
  const projectedTotal =
    currentDay > 0 ? (totalSoFar / currentDay) * daysInMonth : 0;

  return { points, projectedTotal, currentDay, daysInMonth };
}

export function computeAntEffect(
  expenses: Expense[],
  categories: Category[],
  monthsSpan: number = 1
): AntEffectItem[] {
  const catMap = new Map(categories.map((c) => [c.id, c]));
  const groups = new Map<
    string,
    { label: string; categoryId: string; count: number; total: number }
  >();

  for (const e of expenses) {
    if (!isExpense(e)) continue;
    const cat = catMap.get(e.categoryId);
    const isEligible = e.avoidable || cat?.type === 'flexible' || e.amount <= 120;
    if (!isEligible) continue;
    if (e.recurringRuleId && cat?.type === 'essential') continue;

    const cleanNote = e.note.trim();
    const label = cleanNote || (cat ? cat.namePt : 'Outros');
    const key = `${e.categoryId}::${label.toLowerCase()}`;

    const prev = groups.get(key) ?? {
      label,
      categoryId: e.categoryId,
      count: 0,
      total: 0,
    };
    prev.count += 1;
    prev.total += e.amount;
    groups.set(key, prev);
  }

  const items: AntEffectItem[] = [];
  for (const [key, g] of groups.entries()) {
    if (g.count < 2) continue;
    const totalMonth = g.total / Math.max(1, monthsSpan);
    const annualImpact = totalMonth * 12;
    items.push({
      key,
      label: g.label,
      categoryId: g.categoryId,
      count: g.count,
      totalMonth,
      avgTicket: g.total / g.count,
      annualImpact,
      saveHalfAnnual: annualImpact / 2,
    });
  }

  return items.sort((a, b) => b.totalMonth - a.totalMonth || b.count - a.count).slice(0, 5);
}

/**
 * 4 deterministic rules to surface actionable savings tips without paid AI.
 */
export function computeSavingsAlerts(params: {
  allExpenses: Expense[];
  categories: Category[];
  monthKey: string;
  monthlyLimit: number;
  locale: Locale;
  currency: Currency;
  referenceDate?: Date;
}): SavingsAlert[] {
  const { allExpenses, categories, monthKey, monthlyLimit, locale, currency } = params;
  const refDate = params.referenceDate ?? new Date();
  const t = STRINGS[locale];
  const monthExpenses = filterOnlyExpensesByMonth(allExpenses, monthKey);
  if (monthExpenses.length === 0) return [];

  const fmt = (tpl: string, vars: Record<string, string | number>) =>
    tpl.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''));

  const totalMonth = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const alerts: SavingsAlert[] = [];

  // Rule 1: Desvio de Média (> 20% above 3-month avg and excess >= 50)
  const comparisons = computeCategoryComparisons(allExpenses, categories, monthKey);
  for (const row of comparisons) {
    if (row.avg3Months > 0 && row.current > row.avg3Months * 1.2) {
      const excess = row.current - row.avg3Months;
      if (excess >= 50) {
        const catName = row.label ?? getCategoryName(row.category, locale);
        const amt = formatCurrency(excess, locale, currency);
        alerts.push({
          id: `dev-${row.key}`,
          kind: 'deviation',
          severity: 'alert',
          categoryId: row.key,
          title: fmt(t.alertDevTitle, { cat: catName }),
          body: fmt(t.alertDevBody, { cat: catName, amt }),
          potentialAnnualSaving: excess * 12,
        });
        break;
      }
    }
  }

  // Rule 2: Efeito Formiga (>= 6 entries in same non-essential category or note)
  const noteGroups = new Map<string, { label: string; count: number; total: number; catId: string }>();
  for (const e of monthExpenses) {
    const cat = categories.find((c) => c.id === e.categoryId);
    if (!e.avoidable && cat?.type !== 'flexible') continue;
    const noteKey = e.note.trim().toLowerCase();
    if (!noteKey) continue;
    const prev = noteGroups.get(noteKey) ?? {
      label: e.note.trim(),
      count: 0,
      total: 0,
      catId: e.categoryId,
    };
    prev.count += 1;
    prev.total += e.amount;
    noteGroups.set(noteKey, prev);
  }

  const topNoteAnt = Array.from(noteGroups.values())
    .filter((g) => g.count >= 6)
    .sort((a, b) => b.total - a.total)[0];

  if (topNoteAnt) {
    const saveYear = (topNoteAnt.total / 2) * 12;
    alerts.push({
      id: `ant-note-${topNoteAnt.label}`,
      kind: 'ant_effect',
      severity: 'warn',
      categoryId: topNoteAnt.catId,
      title: fmt(t.alertAntTitle, { cat: topNoteAnt.label }),
      body: fmt(t.alertAntBody, {
        cat: topNoteAnt.label,
        n: topNoteAnt.count,
        amt: formatCurrency(topNoteAnt.total, locale, currency),
        save: formatCurrency(saveYear, locale, currency),
      }),
      potentialAnnualSaving: saveYear,
    });
  } else {
    const catCounts = new Map<string, { cat: Category; count: number; total: number }>();
    for (const e of monthExpenses) {
      const cat = categories.find((c) => c.id === e.categoryId);
      if (!cat || cat.type !== 'flexible') continue;
      const prev = catCounts.get(cat.id) ?? { cat, count: 0, total: 0 };
      prev.count += 1;
      prev.total += e.amount;
      catCounts.set(cat.id, prev);
    }
    const topCatAnt = Array.from(catCounts.values())
      .filter((g) => g.count >= 6)
      .sort((a, b) => b.total - a.total)[0];
    if (topCatAnt) {
      const catName = getCategoryName(topCatAnt.cat, locale);
      const saveYear = (topCatAnt.total / 2) * 12;
      alerts.push({
        id: `ant-cat-${topCatAnt.cat.id}`,
        kind: 'ant_effect',
        severity: 'warn',
        categoryId: topCatAnt.cat.id,
        title: fmt(t.alertAntTitle, { cat: catName }),
        body: fmt(t.alertAntBody, {
          cat: catName,
          n: topCatAnt.count,
          amt: formatCurrency(topCatAnt.total, locale, currency),
          save: formatCurrency(saveYear, locale, currency),
        }),
        potentialAnnualSaving: saveYear,
      });
    }
  }

  // Rule 3: Concentração (flexible category > 25% of monthly total)
  for (const row of comparisons) {
    if (row.category.type !== 'flexible' || totalMonth <= 0) continue;
    const share = (row.current / totalMonth) * 100;
    if (share > 25) {
      const catName = getCategoryName(row.category, locale);
      const pct = Math.round(share);
      alerts.push({
        id: `conc-${row.category.id}`,
        kind: 'concentration',
        severity: 'warn',
        categoryId: row.category.id,
        title: fmt(t.alertConcTitle, { cat: catName, pct }),
        body: fmt(t.alertConcBody, {
          cat: catName,
          pct,
          amt: formatCurrency(row.current, locale, currency),
        }),
      });
      break;
    }
  }

  // Rule 4: Projeção de Estouro de Teto
  if (monthlyLimit > 0) {
    const { projectedTotal, currentDay } = computeBurnRate(
      allExpenses,
      monthKey,
      monthlyLimit,
      refDate
    );
    if (currentDay >= 3 && projectedTotal > monthlyLimit) {
      const over = projectedTotal - monthlyLimit;
      alerts.push({
        id: 'overpace',
        kind: 'overpace',
        severity: 'alert',
        title: t.alertOverTitle,
        body: fmt(t.alertOverBody, { amt: formatCurrency(over, locale, currency) }),
      });
    }
  }

  // Rule 5: Orçamento por Categoria excedido
  const catBudgets = computeCategoryBudgets(allExpenses, categories, monthKey);
  const v11 = getV11Strings(locale);
  for (const b of catBudgets) {
    if (b.isOver) {
      const catName = getCategoryName(b.category, locale);
      const over = b.spent - b.budget;
      alerts.unshift({
        id: `cat-budget-${b.category.id}`,
        kind: 'category_budget',
        severity: 'alert',
        categoryId: b.category.id,
        title: `${catName}: ${v11.overBudget}`,
        body: `+${formatCurrency(over, locale, currency)} (${formatCurrency(b.spent, locale, currency)} / ${formatCurrency(b.budget, locale, currency)})`,
      });
      break;
    }
  }

  return alerts;
}

export function computeSafeToSpend(
  expenses: Expense[],
  monthKey: string,
  monthlyLimit: number,
  refDate: Date = new Date()
): SafeToSpendSummary | null {
  if (!monthlyLimit || monthlyLimit <= 0) return null;
  const daysInMonth = getDaysInMonth(monthKey);
  const currentMonthKey = getMonthKey(refDate);
  const todayStr = toDateStr(refDate);
  let daysRemaining = 1;
  if (monthKey === currentMonthKey) {
    daysRemaining = Math.max(1, daysInMonth - refDate.getDate() + 1);
  } else if (monthKey > currentMonthKey) {
    daysRemaining = daysInMonth;
  }

  const monthExp = filterOnlyExpensesByMonth(expenses, monthKey);
  const spentPaid = monthExp
    .filter((e) => (e.paid ?? true) || e.date <= todayStr)
    .reduce((s, e) => s + e.amount, 0);
  const unpaidBillsRemaining = monthExp
    .filter((e) => e.paid === false && e.date > todayStr)
    .reduce((s, e) => s + e.amount, 0);

  const remainingBudget = monthlyLimit - spentPaid;
  const availableAfterBills = monthlyLimit - spentPaid - unpaidBillsRemaining;
  const perDay = availableAfterBills / daysRemaining;

  return {
    remainingBudget,
    unpaidBillsRemaining,
    availableAfterBills,
    daysRemaining,
    perDay,
    isOver: availableAfterBills < 0,
  };
}

export function computeCategoryBudgets(
  expenses: Expense[],
  categories: Category[],
  monthKey: string
): CategoryBudgetProgress[] {
  const monthExp = filterOnlyExpensesByMonth(expenses, monthKey);
  const spentMap = new Map<string, number>();
  for (const e of monthExp) {
    spentMap.set(e.categoryId, (spentMap.get(e.categoryId) ?? 0) + e.amount);
  }

  return categories
    .filter((c) => (c.kind ?? 'expense') === 'expense' && (c.monthlyBudget ?? 0) > 0)
    .map((category) => {
      const budget = category.monthlyBudget ?? 0;
      const spent = spentMap.get(category.id) ?? 0;
      const percent = budget > 0 ? Math.round((spent / budget) * 100) : 0;
      return {
        category,
        spent,
        budget,
        percent,
        isOver: spent > budget,
        isWarn: spent <= budget && percent >= 80,
      };
    })
    .sort((a, b) => b.percent - a.percent);
}

export function computeFinancialHealthScore(
  expenses: Expense[],
  categories: Category[],
  monthKey: string,
  monthlyLimit: number,
  refDate: Date = new Date()
): FinancialHealthScore {
  const cashflow = computeMonthlyCashflow(expenses, monthKey);
  const monthExp = filterOnlyExpensesByMonth(expenses, monthKey);
  const todayStr = toDateStr(refDate);

  // Pillar 1: Budget Limit (0..35)
  let limitScore = 26;
  if (monthlyLimit > 0) {
    const ratio = cashflow.expenses / monthlyLimit;
    if (ratio <= 0.75) limitScore = 35;
    else if (ratio <= 0.9) limitScore = 29;
    else if (ratio <= 1.0) limitScore = 22;
    else if (ratio <= 1.15) limitScore = 12;
    else limitScore = 4;
  }

  // Pillar 2: Savings / Investment Rate (0..25)
  let savingsScore = 12;
  if (cashflow.income > 0) {
    const savedRatio = (cashflow.investments + Math.max(0, cashflow.balance)) / cashflow.income;
    if (savedRatio >= 0.2) savingsScore = 25;
    else if (savedRatio >= 0.12) savingsScore = 19;
    else if (savedRatio >= 0.05) savingsScore = 13;
    else if (cashflow.balance >= 0) savingsScore = 8;
    else savingsScore = 2;
  } else if (cashflow.investments > 0) {
    savingsScore = 18;
  }

  // Pillar 3: Bills paid on time (0..20)
  const overdueCount = monthExp.filter((e) => e.paid === false && e.date < todayStr).length;
  const billsScore = Math.max(0, 20 - overdueCount * 6);

  // Pillar 4: Avoidable expenses ratio (0..20)
  const flexSet = new Set(categories.filter((c) => c.type === 'flexible').map((c) => c.id));
  const avoidableSum = monthExp
    .filter((e) => e.avoidable || flexSet.has(e.categoryId))
    .reduce((s, e) => s + e.amount, 0);
  let avoidableScore = 20;
  if (cashflow.expenses > 0) {
    const avRatio = avoidableSum / cashflow.expenses;
    if (avRatio <= 0.2) avoidableScore = 20;
    else if (avRatio <= 0.35) avoidableScore = 15;
    else if (avRatio <= 0.5) avoidableScore = 10;
    else avoidableScore = 4;
  }

  const total = Math.max(0, Math.min(100, limitScore + savingsScore + billsScore + avoidableScore));
  const grade: FinancialHealthScore['grade'] =
    total >= 80 ? 'excellent' : total >= 65 ? 'good' : total >= 45 ? 'fair' : 'attention';

  let tipKey: FinancialHealthScore['tipKey'] = 'keep_going';
  if (limitScore <= 15) tipKey = 'lower_spending';
  else if (billsScore <= 14) tipKey = 'pay_bills';
  else if (savingsScore <= 13) tipKey = 'invest_more';
  else if (avoidableScore <= 10) tipKey = 'cut_avoidable';

  return {
    total,
    grade,
    limitScore,
    savingsScore,
    billsScore,
    avoidableScore,
    tipKey,
  };
}

export function computeMonthCalendar(
  expenses: Expense[],
  monthKey: string,
  refDate: Date = new Date()
): { days: CalendarDaySummary[]; zeroSpendCount: number; leadingEmpty: number } {
  const [y, m] = monthKey.split('-').map(Number);
  const daysInMonth = getDaysInMonth(monthKey);
  const leadingEmpty = new Date(y, m - 1, 1).getDay(); // 0 = Sunday
  const todayStr = toDateStr(refDate);

  const monthEntries = filterExpensesByMonth(expenses, monthKey);
  const byDay = new Map<number, Expense[]>();
  for (const e of monthEntries) {
    const d = Number(e.date.slice(8, 10));
    const list = byDay.get(d) ?? [];
    list.push(e);
    byDay.set(d, list);
  }

  const days: CalendarDaySummary[] = [];
  let zeroSpendCount = 0;

  for (let d = 1; d <= daysInMonth; d += 1) {
    const dateStr = `${monthKey}-${String(d).padStart(2, '0')}`;
    const list = byDay.get(d) ?? [];
    let expenseTotal = 0;
    let incomeTotal = 0;
    let unpaidCount = 0;
    for (const e of list) {
      const k = getEntryKind(e);
      if (k === 'income') incomeTotal += e.amount;
      else if (k === 'expense') {
        expenseTotal += e.amount;
        if (e.paid === false) unpaidCount += 1;
      }
    }
    const isPastOrToday = dateStr <= todayStr;
    const isZeroSpend = isPastOrToday && expenseTotal === 0;
    if (isZeroSpend) zeroSpendCount += 1;
    days.push({
      day: d,
      dateStr,
      expenseTotal,
      incomeTotal,
      unpaidCount,
      entryCount: list.length,
      isZeroSpend,
      isPastOrToday,
    });
  }

  return { days, zeroSpendCount, leadingEmpty };
}

