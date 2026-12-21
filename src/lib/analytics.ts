import type {
  AntEffectItem,
  BurnRatePoint,
  Category,
  CategoryComparison,
  Currency,
  DonutSlice,
  Expense,
  Locale,
  MonthlyCashflow,
  SavingsAlert,
  Theme,
  TopExpenseSummary,
  TransactionKind,
} from '../types/finance';
import { formatCurrency, getCategoryName, getDaysInMonth, shiftMonth } from './i18n';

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

  return {
    category,
    amount: best.amount,
    sharePercent: total > 0 ? (best.amount / total) * 100 : 0,
    previousMonthAmount,
    deltaPercent,
    count: best.count,
  };
}

export function computeDonutSlices(
  expenses: Expense[],
  categories: Category[],
  theme: Theme
): DonutSlice[] {
  const onlyExp = expenses.filter(isExpense);
  const total = onlyExp.reduce((s, e) => s + e.amount, 0);
  if (total <= 0) return [];

  const byCat = new Map<string, { amount: number; count: number }>();
  for (const e of onlyExp) {
    const prev = byCat.get(e.categoryId) ?? { amount: 0, count: 0 };
    byCat.set(e.categoryId, { amount: prev.amount + e.amount, count: prev.count + 1 });
  }

  const sorted = Array.from(byCat.entries())
    .map(([categoryId, data]) => {
      const category = categories.find((c) => c.id === categoryId);
      return category ? { category, ...data } : null;
    })
    .filter((x): x is { category: Category; amount: number; count: number } => x !== null)
    .sort((a, b) => b.amount - a.amount);

  const coralColor = theme === 'dark' ? '#FF7A66' : '#C03E2D';

  return sorted.map((item, idx) => {
    const isTop = idx === 0;
    return {
      category: item.category,
      amount: item.amount,
      percent: (item.amount / total) * 100,
      color: isTop
        ? coralColor
        : theme === 'dark'
        ? item.category.colorDark
        : item.category.colorLight,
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

  const currentMap = new Map<string, number>();
  for (const e of filterOnlyExpensesByMonth(allExpenses, monthKey)) {
    if (allowedCatIds && !allowedCatIds.has(e.categoryId)) continue;
    currentMap.set(e.categoryId, (currentMap.get(e.categoryId) ?? 0) + e.amount);
  }

  const avgMap = new Map<string, number>();
  for (const pk of prevKeys) {
    const monthEntries = filterOnlyExpensesByMonth(allExpenses, pk);
    for (const e of monthEntries) {
      if (allowedCatIds && !allowedCatIds.has(e.categoryId)) continue;
      avgMap.set(e.categoryId, (avgMap.get(e.categoryId) ?? 0) + e.amount);
    }
  }

  const activeCatIds = new Set<string>([...currentMap.keys(), ...avgMap.keys()]);
  const rows: CategoryComparison[] = [];

  for (const catId of activeCatIds) {
    const category = categories.find((c) => c.id === catId);
    if (!category || (category.kind ?? 'expense') !== 'expense') continue;
    const current = currentMap.get(catId) ?? 0;
    const avg3Months = (avgMap.get(catId) ?? 0) / 3;
    const diffPercent = avg3Months > 0 ? ((current - avg3Months) / avg3Months) * 100 : null;
    rows.push({
      category,
      current,
      avg3Months,
      diffPercent,
      overAverage: avg3Months > 0 && current > avg3Months,
    });
  }

  return rows.sort((a, b) => b.current - a.current || b.avg3Months - a.avg3Months);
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
  const isPt = locale === 'pt-BR';
  const monthExpenses = filterOnlyExpensesByMonth(allExpenses, monthKey);
  if (monthExpenses.length === 0) return [];

  const totalMonth = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const alerts: SavingsAlert[] = [];

  // Rule 1: Desvio de Média (> 20% above 3-month avg and excess >= 50)
  const comparisons = computeCategoryComparisons(allExpenses, categories, monthKey);
  for (const row of comparisons) {
    if (row.avg3Months > 0 && row.current > row.avg3Months * 1.2) {
      const excess = row.current - row.avg3Months;
      if (excess >= 50) {
        const catName = getCategoryName(row.category, locale);
        alerts.push({
          id: `dev-${row.category.id}`,
          kind: 'deviation',
          severity: 'alert',
          categoryId: row.category.id,
          title: isPt ? `${catName} acima da média` : `${catName} above average`,
          body: isPt
            ? `Você já gastou ${formatCurrency(excess, locale, currency)} a mais em ${catName} comparado à sua média de 3 meses.`
            : `You've spent ${formatCurrency(excess, locale, currency)} more on ${catName} compared to your 3-month average.`,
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
      title: isPt ? `Efeito formiga: ${topNoteAnt.label}` : `Small leak: ${topNoteAnt.label}`,
      body: isPt
        ? `Seus ${topNoteAnt.count} gastos com ${topNoteAnt.label} somam ${formatCurrency(
            topNoteAnt.total,
            locale,
            currency
          )}. Reduzir pela metade economiza ${formatCurrency(saveYear, locale, currency)}/ano.`
        : `Your ${topNoteAnt.count} ${topNoteAnt.label} purchases total ${formatCurrency(
            topNoteAnt.total,
            locale,
            currency
          )}. Cutting them in half saves ${formatCurrency(saveYear, locale, currency)}/yr.`,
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
        title: isPt ? `Recorrência em ${catName}` : `Frequent ${catName}`,
        body: isPt
          ? `Seus ${topCatAnt.count} gastos em ${catName} somam ${formatCurrency(
              topCatAnt.total,
              locale,
              currency
            )}. Reduzir pela metade economiza ${formatCurrency(saveYear, locale, currency)}/ano.`
          : `Your ${topCatAnt.count} ${catName} entries total ${formatCurrency(
              topCatAnt.total,
              locale,
              currency
            )}. Halving them saves ${formatCurrency(saveYear, locale, currency)}/yr.`,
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
      alerts.push({
        id: `conc-${row.category.id}`,
        kind: 'concentration',
        severity: 'warn',
        categoryId: row.category.id,
        title: isPt ? `${catName} concentra ${Math.round(share)}%` : `${catName} is ${Math.round(share)}% of spend`,
        body: isPt
          ? `${catName} concentra ${Math.round(share)}% de tudo o que você gastou este mês (${formatCurrency(
              row.current,
              locale,
              currency
            )}).`
          : `${catName} accounts for ${Math.round(share)}% of everything you spent this month (${formatCurrency(
              row.current,
              locale,
              currency
            )}).`,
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
        title: isPt ? 'Ritmo acima do teto' : 'Pace exceeds limit',
        body: isPt
          ? `Nesse ritmo, você vai fechar o mês ${formatCurrency(over, locale, currency)} acima do seu limite.`
          : `At this pace, you will finish the month ${formatCurrency(over, locale, currency)} above your limit.`,
      });
    }
  }

  return alerts;
}
