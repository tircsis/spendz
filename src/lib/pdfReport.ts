import {
  computeBurnRate,
  computeFinancialHealthScore,
  getEntryKind,
  getExpenseChartGroupKey,
  getOtherSpecPaletteColor,
} from './analytics';
import { printHtmlReport } from './fileBackup';
import {
  formatCurrencyFull,
  formatMonthLabel,
  getCategoryName,
  getDaysInMonth,
  isRtlLocale,
  shiftMonth,
  STRINGS,
} from './i18n';
import { getReportStrings } from './reportStrings';
import { getV11Strings } from './v11Strings';
import type {
  Category,
  Currency,
  Expense,
  Locale,
  PaymentMethod,
  Profile,
} from '../types/finance';

export type ReportPeriodMode = 'month' | '3m' | 'year' | 'custom';
export type ReportDetailLevel = 'simplified' | 'complete';

export interface ReportOptions {
  profile: Profile;
  locale: Locale;
  currency: Currency;
  periodMode: ReportPeriodMode;
  monthKey: string; // YYYY-MM (anchor month for 'month', '3m', and 'year')
  startDate?: string; // YYYY-MM-DD (used when periodMode === 'custom')
  endDate?: string; // YYYY-MM-DD (used when periodMode === 'custom')
  detailLevel: ReportDetailLevel;
  includeCharts: boolean;
  monthlyLimit: number;
  categories: Category[];
  expenses: Expense[];
}

export interface ResolvedReportRange {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  label: string;
  fileSlug: string;
  monthKeys: string[];
  monthsCount: number;
  spanDays: number;
}

const SLICE_PALETTE = [
  '#FF6B57',
  '#057A55',
  '#2563EB',
  '#F59E0B',
  '#8B5CF6',
  '#0EA5E9',
  '#94A3B8',
];

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatDateBrOrLocal(isoDate: string, locale: Locale): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString(locale);
}

function daysBetweenInclusive(startDate: string, endDate: string): number {
  const s = new Date(`${startDate}T00:00:00`).getTime();
  const e = new Date(`${endDate}T00:00:00`).getTime();
  if (!Number.isFinite(s) || !Number.isFinite(e) || e < s) return 1;
  return Math.max(1, Math.round((e - s) / 86_400_000) + 1);
}

function listMonthKeysBetween(startDate: string, endDate: string): string[] {
  const startKey = startDate.slice(0, 7);
  const endKey = endDate.slice(0, 7);
  const keys: string[] = [];
  let cur = startKey;
  let guard = 0;
  while (cur <= endKey && guard < 120) {
    keys.push(cur);
    cur = shiftMonth(cur, 1);
    guard += 1;
  }
  return keys.length > 0 ? keys : [startKey];
}

export function resolveReportRange(opts: {
  periodMode: ReportPeriodMode;
  monthKey: string;
  startDate?: string;
  endDate?: string;
  locale: Locale;
}): ResolvedReportRange {
  const { periodMode, monthKey, locale } = opts;

  if (periodMode === '3m') {
    const startKey = shiftMonth(monthKey, -2);
    const startDate = `${startKey}-01`;
    const endDate = `${monthKey}-${String(getDaysInMonth(monthKey)).padStart(2, '0')}`;
    const label = `${formatMonthLabel(startKey, locale)} – ${formatMonthLabel(monthKey, locale)}`;
    return {
      startDate,
      endDate,
      label,
      fileSlug: `${startKey}_to_${monthKey}`,
      monthKeys: [startKey, shiftMonth(monthKey, -1), monthKey],
      monthsCount: 3,
      spanDays: daysBetweenInclusive(startDate, endDate),
    };
  }

  if (periodMode === 'year') {
    const year = monthKey.slice(0, 4);
    const startDate = `${year}-01-01`;
    const endDate = `${year}-12-31`;
    const monthKeys = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
    return {
      startDate,
      endDate,
      label: year,
      fileSlug: year,
      monthKeys,
      monthsCount: 12,
      spanDays: daysBetweenInclusive(startDate, endDate),
    };
  }

  if (periodMode === 'custom') {
    const fallbackStart = `${monthKey}-01`;
    const fallbackEnd = `${monthKey}-${String(getDaysInMonth(monthKey)).padStart(2, '0')}`;
    let startDate = opts.startDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.startDate) ? opts.startDate : fallbackStart;
    let endDate = opts.endDate && /^\d{4}-\d{2}-\d{2}$/.test(opts.endDate) ? opts.endDate : fallbackEnd;
    if (endDate < startDate) {
      const tmp = startDate;
      startDate = endDate;
      endDate = tmp;
    }
    const monthKeys = listMonthKeysBetween(startDate, endDate);
    const spanDays = daysBetweenInclusive(startDate, endDate);
    const label = `${formatDateBrOrLocal(startDate, locale)} – ${formatDateBrOrLocal(endDate, locale)}`;
    return {
      startDate,
      endDate,
      label,
      fileSlug: `${startDate}_to_${endDate}`,
      monthKeys,
      monthsCount: Math.max(1, Math.round((spanDays / 30.4) * 10) / 10),
      spanDays,
    };
  }

  const startDate = `${monthKey}-01`;
  const endDate = `${monthKey}-${String(getDaysInMonth(monthKey)).padStart(2, '0')}`;
  return {
    startDate,
    endDate,
    label: formatMonthLabel(monthKey, locale),
    fileSlug: monthKey,
    monthKeys: [monthKey],
    monthsCount: 1,
    spanDays: getDaysInMonth(monthKey),
  };
}

export function filterEntriesByRange(
  expenses: Expense[],
  startDate: string,
  endDate: string
): Expense[] {
  return expenses
    .filter((e) => e.date >= startDate && e.date <= endDate)
    .sort((a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt));
}

export function computeRangeTotals(entries: Expense[]): {
  income: number;
  expenses: number;
  investments: number;
  balance: number;
  savingsRate: number;
  paidCount: number;
  paidTotal: number;
  unpaidCount: number;
  unpaidTotal: number;
} {
  let income = 0;
  let expenseTotal = 0;
  let investments = 0;
  let paidCount = 0;
  let paidTotal = 0;
  let unpaidCount = 0;
  let unpaidTotal = 0;

  for (const e of entries) {
    const kind = getEntryKind(e);
    if (kind === 'income') {
      income += e.amount;
    } else if (kind === 'investment') {
      investments += e.amount;
    } else {
      expenseTotal += e.amount;
      if (e.paid ?? true) {
        paidCount += 1;
        paidTotal += e.amount;
      } else {
        unpaidCount += 1;
        unpaidTotal += e.amount;
      }
    }
  }

  const balance = income - expenseTotal - investments;
  const savingsRate = income > 0 ? Math.round(((income - expenseTotal) / income) * 100) : 0;

  return {
    income,
    expenses: expenseTotal,
    investments,
    balance,
    savingsRate,
    paidCount,
    paidTotal,
    unpaidCount,
    unpaidTotal,
  };
}

function methodLabel(pm: PaymentMethod | undefined, locale: Locale): string {
  if (!pm) return '—';
  const v = getV11Strings(locale);
  const map: Record<PaymentMethod, string> = {
    pix: v.pmPix,
    debit: v.pmDebit,
    credit: v.pmCredit,
    cash: v.pmCash,
    transfer: v.pmTransfer,
  };
  return map[pm] ?? pm;
}

function shortMonthTick(monthKey: string, locale: Locale): string {
  const [y, m] = monthKey.split('-').map(Number);
  const d = new Date(y, (m || 1) - 1, 1);
  return d.toLocaleDateString(locale, { month: 'short' }).replace('.', '');
}

interface CatSummary {
  id: string;
  name: string;
  color: string;
  isOtherSpec?: boolean;
  total: number;
  budget: number;
  pct: number;
  count: number;
}

function buildDonutSvg(
  catSummaries: CatSummary[],
  totalExpenses: number,
  locale: Locale,
  currency: Currency,
  otherLabel: string
): string {
  if (catSummaries.length === 0 || totalExpenses <= 0) {
    return `<div class="chart-empty">—</div>`;
  }

  const top = catSummaries.slice(0, 8);
  const rest = catSummaries.slice(8);
  const slices = top.map((c, idx) => ({
    name: c.name,
    value: c.total,
    pct: c.pct,
    color: c.isOtherSpec
      ? c.color
      : idx === 0
      ? '#FF6B57'
      : c.color || SLICE_PALETTE[idx % SLICE_PALETTE.length],
  }));
  if (rest.length > 0) {
    const restVal = rest.reduce((s, r) => s + r.total, 0);
    slices.push({
      name: otherLabel,
      value: restVal,
      pct: Math.round((restVal / totalExpenses) * 100),
      color: '#94A3B8',
    });
  }

  const r = 52;
  const cx = 74;
  const cy = 74;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  const rings = slices
    .map((s, idx) => {
      const frac = s.value / totalExpenses;
      const dash = Math.max(2, frac * circ);
      const strokeWidth = idx === 0 ? 22 : 18;
      const el = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="${strokeWidth}" stroke-dasharray="${dash.toFixed(2)} ${circ.toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 ${cx} ${cy})" />`;
      offset += frac * circ;
      return el;
    })
    .join('');

  const legend = slices
    .map(
      (s) => `<div class="leg-row">
        <span class="leg-dot" style="background:${s.color}"></span>
        <span class="leg-name">${escapeHtml(s.name)}</span>
        <span class="leg-val">${s.pct}%</span>
      </div>`
    )
    .join('');

  const totalText = escapeHtml(formatCurrencyFull(totalExpenses, locale, currency, true));

  return `<div class="donut-wrap">
    <svg width="148" height="148" viewBox="0 0 148 148" aria-label="Donut chart">
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="#EDF2EF" stroke-width="18" />
      ${rings}
      <text x="${cx}" y="${cy + 3}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#111815">${totalText}</text>
    </svg>
    <div class="leg-col">${legend}</div>
  </div>`;
}

function buildCategoryBarsSvg(
  catSummaries: CatSummary[],
  monthsCount: number,
  locale: Locale,
  currency: Currency
): string {
  const rows = catSummaries.slice(0, 8);
  if (rows.length === 0) return `<div class="chart-empty">—</div>`;

  const maxVal = Math.max(
    ...rows.map((r) => Math.max(r.total, r.budget > 0 ? r.budget * monthsCount : 0)),
    1
  );

  const rowH = 26;
  const labelW = 104;
  const barW = 150;
  const valW = 78;
  const totalW = labelW + barW + valW;
  const totalH = rows.length * rowH + 6;

  const svgRows = rows
    .map((r, i) => {
      const y = i * rowH + 4;
      const w = Math.max(2, (r.total / maxVal) * barW);
      const scaledBudget = r.budget > 0 ? r.budget * monthsCount : 0;
      const over = scaledBudget > 0 && r.total > scaledBudget;
      const fill = over ? '#D93829' : r.isOtherSpec ? r.color : i === 0 ? '#FF6B57' : '#057A55';
      const marker =
        scaledBudget > 0
          ? `<line x1="${(labelW + Math.min(barW, (scaledBudget / maxVal) * barW)).toFixed(1)}" y1="${y}" x2="${(labelW + Math.min(barW, (scaledBudget / maxVal) * barW)).toFixed(1)}" y2="${y + 14}" stroke="#111815" stroke-width="1.5" stroke-dasharray="2,2" />`
          : '';
      const shortName = r.name.length > 14 ? `${r.name.slice(0, 13)}…` : r.name;
      const valStr = escapeHtml(formatCurrencyFull(r.total, locale, currency, true));
      return `
        <text x="0" y="${y + 11}" font-size="10" fill="#33413B">${escapeHtml(shortName)}</text>
        <rect x="${labelW}" y="${y + 1}" width="${barW}" height="12" rx="4" fill="#EDF2EF" />
        <rect x="${labelW}" y="${y + 1}" width="${w.toFixed(1)}" height="12" rx="4" fill="${fill}" />
        ${marker}
        <text x="${totalW}" y="${y + 11}" text-anchor="end" font-size="9.5" font-weight="600" fill="#111815">${valStr}</text>`;
    })
    .join('');

  return `<svg width="100%" viewBox="0 0 ${totalW} ${totalH}" style="display:block;max-height:200px">${svgRows}</svg>`;
}

function buildTrendSvg(opts: {
  range: ResolvedReportRange;
  periodMode: ReportPeriodMode;
  entries: Expense[];
  monthlyLimit: number;
  locale: Locale;
  currency: Currency;
  idealLabel: string;
  actualLabel: string;
  incomeLabel: string;
  expenseLabel: string;
}): string {
  const {
    range,
    periodMode,
    entries,
    monthlyLimit,
    locale,
    currency,
    idealLabel,
    actualLabel,
    incomeLabel,
    expenseLabel,
  } = opts;

  const isMonthlyBurn = periodMode === 'month' && range.monthKeys.length === 1;
  const W = 680;
  const H = 162;
  const padL = 56;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  if (isMonthlyBurn) {
    const burn = computeBurnRate(entries, range.monthKeys[0], monthlyLimit);
    const activePts = burn.points.filter(
      (p): p is { day: number; cumulative: number; ideal: number } => p.cumulative !== null
    );
    if (burn.points.length === 0) return `<div class="chart-empty">—</div>`;
    const maxY = Math.max(
      monthlyLimit || 0,
      ...burn.points.map((p) => Math.max(p.cumulative ?? 0, p.ideal)),
      1
    );
    const toX = (day: number) =>
      padL + ((day - 1) / Math.max(1, range.spanDays - 1)) * plotW;
    const toY = (val: number) => padT + plotH - (val / maxY) * plotH;

    const actualPoly = activePts
      .map((p) => `${toX(p.day).toFixed(1)},${toY(p.cumulative).toFixed(1)}`)
      .join(' ');
    const lastActive = activePts[activePts.length - 1];
    const areaPoly = lastActive
      ? `${padL},${padT + plotH} ${actualPoly} ${toX(lastActive.day).toFixed(1)},${padT + plotH}`
      : '';
    const idealLine =
      monthlyLimit > 0
        ? `<line x1="${padL}" y1="${toY(0).toFixed(1)}" x2="${padL + plotW}" y2="${toY(monthlyLimit).toFixed(1)}" stroke="#6B7280" stroke-width="1.5" stroke-dasharray="5,4" />`
        : '';

    const yTicks = [0, 0.5, 1]
      .map((t) => {
        const y = toY(maxY * t).toFixed(1);
        const label = escapeHtml(formatCurrencyFull(maxY * t, locale, currency, true).replace(/[.,]00\b/, ''));
        return `<line x1="${padL}" y1="${y}" x2="${padL + plotW}" y2="${y}" stroke="#EDF2EF" stroke-width="1" />
          <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="9" fill="#6B7280">${label}</text>`;
      })
      .join('');

    const dayTicks = [1, Math.round(range.spanDays / 3), Math.round((range.spanDays * 2) / 3), range.spanDays]
      .map(
        (d) =>
          `<text x="${toX(d).toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="9" fill="#6B7280">${d}</text>`
      )
      .join('');

    return `<svg width="100%" viewBox="0 0 ${W} ${H}" style="display:block">
      ${yTicks}
      <polygon points="${areaPoly}" fill="#057A55" opacity="0.10" />
      ${idealLine}
      <polyline fill="none" stroke="#057A55" stroke-width="2.4" stroke-linejoin="round" points="${actualPoly}" />
      ${dayTicks}
      <g font-size="9.5" fill="#33413B">
        <rect x="${padL}" y="2" width="10" height="3" rx="1.5" fill="#057A55" />
        <text x="${padL + 14}" y="7">${escapeHtml(actualLabel)}</text>
        ${monthlyLimit > 0 ? `<line x1="${padL + 100}" y1="4" x2="${padL + 114}" y2="4" stroke="#6B7280" stroke-width="1.5" stroke-dasharray="3,2" /><text x="${padL + 118}" y="7">${escapeHtml(idealLabel)}</text>` : ''}
      </g>
    </svg>`;
  }

  // Multi-month grouped bars: Income vs Expenses
  const byMonth = new Map<string, { inc: number; exp: number }>();
  for (const mk of range.monthKeys) byMonth.set(mk, { inc: 0, exp: 0 });
  for (const e of entries) {
    const mk = e.date.slice(0, 7);
    const bucket = byMonth.get(mk) ?? { inc: 0, exp: 0 };
    const k = getEntryKind(e);
    if (k === 'income') bucket.inc += e.amount;
    else if (k === 'expense') bucket.exp += e.amount;
    byMonth.set(mk, bucket);
  }

  const keys = range.monthKeys.slice(-12);
  const maxY = Math.max(
    ...keys.map((k) => {
      const b = byMonth.get(k);
      return Math.max(b?.inc ?? 0, b?.exp ?? 0);
    }),
    1
  );

  const slotW = plotW / Math.max(1, keys.length);
  const barWidth = Math.min(20, Math.max(6, slotW * 0.30));

  const yTicks = [0, 0.5, 1]
    .map((t) => {
      const y = (padT + plotH - t * plotH).toFixed(1);
      const label = escapeHtml(formatCurrencyFull(maxY * t, locale, currency, true).replace(/[.,]00\b/, ''));
      return `<line x1="${padL}" y1="${y}" x2="${padL + plotW}" y2="${y}" stroke="#EDF2EF" stroke-width="1" />
        <text x="${padL - 6}" y="${Number(y) + 3}" text-anchor="end" font-size="9" fill="#6B7280">${label}</text>`;
    })
    .join('');

  const bars = keys
    .map((k, idx) => {
      const b = byMonth.get(k) ?? { inc: 0, exp: 0 };
      const cx = padL + idx * slotW + slotW / 2;
      const ih = Math.max(b.inc > 0 ? 2 : 0, (b.inc / maxY) * plotH);
      const eh = Math.max(b.exp > 0 ? 2 : 0, (b.exp / maxY) * plotH);
      return `
        <rect x="${(cx - barWidth - 1).toFixed(1)}" y="${(padT + plotH - ih).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${ih.toFixed(1)}" rx="2" fill="#057A55" />
        <rect x="${(cx + 1).toFixed(1)}" y="${(padT + plotH - eh).toFixed(1)}" width="${barWidth.toFixed(1)}" height="${eh.toFixed(1)}" rx="2" fill="#E04F3E" />
        <text x="${cx.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="9" fill="#52605A">${escapeHtml(shortMonthTick(k, locale))}</text>`;
    })
    .join('');

  return `<svg width="100%" viewBox="0 0 ${W} ${H}" style="display:block">
    ${yTicks}
    ${bars}
    <g font-size="9.5" fill="#33413B">
      <rect x="${padL}" y="1" width="9" height="7" rx="2" fill="#057A55" />
      <text x="${padL + 13}" y="8">${escapeHtml(incomeLabel)}</text>
      <rect x="${padL + 100}" y="1" width="9" height="7" rx="2" fill="#E04F3E" />
      <text x="${padL + 113}" y="8">${escapeHtml(expenseLabel)}</text>
    </g>
  </svg>`;
}

export function buildFinancialReportHtml(opts: ReportOptions): string {
  const {
    profile,
    locale,
    currency,
    periodMode,
    monthKey,
    detailLevel,
    includeCharts,
    monthlyLimit,
    categories,
    expenses,
  } = opts;

  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const r = getReportStrings(locale);
  const dir = isRtlLocale(locale) ? 'rtl' : 'ltr';
  const range = resolveReportRange(opts);
  const entries = filterEntriesByRange(expenses, range.startDate, range.endDate);
  const totals = computeRangeTotals(entries);
  const periodLimit = monthlyLimit > 0 ? Math.round(monthlyLimit * range.monthsCount * 100) / 100 : 0;
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // Single-month health score matches the app's exact scoring formula
  const score =
    periodMode === 'month'
      ? computeFinancialHealthScore(expenses, categories, monthKey, monthlyLimit)
      : null;

  const gradeText = score
    ? score.grade === 'excellent'
      ? v.scoreExcellent
      : score.grade === 'good'
      ? v.scoreGood
      : score.grade === 'fair'
      ? v.scoreFair
      : v.scoreAttention
    : '';

  // Category aggregation for expenses (splits specified "other" notes with distinct colors)
  const catAgg = new Map<
    string,
    { categoryId: string; total: number; count: number; label?: string; noteKey?: string }
  >();
  for (const e of entries) {
    if (getEntryKind(e) !== 'expense') continue;
    const key = getExpenseChartGroupKey(e);
    const isOtherSpec = key.startsWith('other:');
    const prev = catAgg.get(key) ?? {
      categoryId: e.categoryId,
      total: 0,
      count: 0,
      label: isOtherSpec ? e.note.trim() : undefined,
      noteKey: isOtherSpec ? key.slice(6) : undefined,
    };
    catAgg.set(key, {
      ...prev,
      total: prev.total + e.amount,
      count: prev.count + 1,
    });
  }
  const sortedCatEntries = [...catAgg.entries()].sort((a, b) => b[1].total - a[1].total);
  const usedOtherColors = new Set<string>();
  const catSummaries: CatSummary[] = sortedCatEntries.map(([key, data]) => {
    const cat = catMap.get(data.categoryId);
    const isOtherSpec = Boolean(data.noteKey);
    const color =
      isOtherSpec && data.noteKey
        ? getOtherSpecPaletteColor(data.noteKey, usedOtherColors).light
        : cat?.colorLight ?? '#057A55';
    return {
      id: key,
      name: data.label ?? (cat ? getCategoryName(cat, locale) : data.categoryId),
      color,
      isOtherSpec,
      total: data.total,
      budget: isOtherSpec ? 0 : cat?.monthlyBudget ?? 0,
      pct: totals.expenses > 0 ? Math.round((data.total / totals.expenses) * 100) : 0,
      count: data.count,
    };
  });

  const catRowsHtml = catSummaries
    .map((c) => {
      const scaledBudget = c.budget > 0 ? c.budget * range.monthsCount : 0;
      const budgetCell =
        scaledBudget > 0 ? formatCurrencyFull(scaledBudget, locale, currency, true) : '—';
      const overStyle =
        scaledBudget > 0 && c.total > scaledBudget ? 'color:#D93829;font-weight:700' : '';
      return `<tr>
        <td><span class="dot" style="background:${c.color}"></span>${escapeHtml(c.name)}</td>
        <td class="num">${c.count}</td>
        <td class="num" style="${overStyle}">${formatCurrencyFull(c.total, locale, currency, true)}</td>
        <td class="num">${c.pct}%</td>
        <td class="num">${budgetCell}</td>
      </tr>`;
    })
    .join('');

  // Charts block (only emitted when includeCharts === true)
  const chartsSectionHtml = includeCharts
    ? `<section data-section="charts" class="charts-section">
        <div class="charts-grid">
          <div class="chart-card">
            <div class="chart-title">${escapeHtml(r.chartDonutTitle)}</div>
            ${buildDonutSvg(catSummaries, totals.expenses, locale, currency, r.otherLabel)}
          </div>
          <div class="chart-card">
            <div class="chart-title">${escapeHtml(r.chartBarsTitle)}</div>
            ${buildCategoryBarsSvg(catSummaries, range.monthsCount, locale, currency)}
          </div>
        </div>
        <div class="chart-card" style="margin-top:10px">
          <div class="chart-title">${escapeHtml(periodMode === 'month' ? r.chartBurnTitle : r.chartMonthlyTitle)}</div>
          ${buildTrendSvg({
            range,
            periodMode,
            entries,
            monthlyLimit,
            locale,
            currency,
            idealLabel: r.idealPaceLabel,
            actualLabel: r.actualPaceLabel,
            incomeLabel: t.incomeLabel,
            expenseLabel: t.expensesLabel,
          })}
        </div>
      </section>`
    : '';

  // Complete-only sections: Payment methods, bills paid/unpaid, top repeated small expenses, and full ledger
  let paymentsSectionHtml = '';
  let ledgerSectionHtml = '';

  if (detailLevel === 'complete') {
    const pmAgg = new Map<string, { total: number; count: number }>();
    for (const e of entries) {
      if (getEntryKind(e) !== 'expense') continue;
      const key = e.paymentMethod ?? 'none';
      const prev = pmAgg.get(key) ?? { total: 0, count: 0 };
      pmAgg.set(key, { total: prev.total + e.amount, count: prev.count + 1 });
    }
    const pmRows = [...pmAgg.entries()]
      .sort((a, b) => b[1].total - a[1].total)
      .map(([pm, data]) => {
        const label = pm === 'none' ? '—' : methodLabel(pm as PaymentMethod, locale);
        const pct = totals.expenses > 0 ? Math.round((data.total / totals.expenses) * 100) : 0;
        return `<tr>
          <td>${escapeHtml(label)}</td>
          <td class="num">${data.count}</td>
          <td class="num">${formatCurrencyFull(data.total, locale, currency, true)}</td>
          <td class="num">${pct}%</td>
        </tr>`;
      })
      .join('');

    // Top repeated small expenses (Ant Effect style across chosen period)
    const antMap = new Map<string, { label: string; count: number; total: number }>();
    for (const e of entries) {
      if (getEntryKind(e) !== 'expense') continue;
      const cat = catMap.get(e.categoryId);
      const rawLabel = (e.note || (cat ? getCategoryName(cat, locale) : e.categoryId)).trim();
      const key = rawLabel.toLowerCase();
      const prev = antMap.get(key) ?? { label: rawLabel, count: 0, total: 0 };
      antMap.set(key, { label: prev.label, count: prev.count + 1, total: prev.total + e.amount });
    }
    const antTop = [...antMap.values()]
      .filter((item) => item.count >= 2)
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    const antBlockHtml =
      antTop.length > 0
        ? `<div class="sub-card" style="margin-top:10px">
            <div class="sub-title">${escapeHtml(r.antEffectTitle)}</div>
            <table>
              <tbody>
                ${antTop
                  .map(
                    (item) => `<tr>
                      <td>${escapeHtml(item.label)}</td>
                      <td class="num">${item.count}x</td>
                      <td class="num" style="font-weight:600">${formatCurrencyFull(item.total, locale, currency, true)}</td>
                    </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>`
        : '';

    paymentsSectionHtml = `<section data-section="payments" class="avoid-break">
      <h2>${escapeHtml(r.paymentSummaryTitle)} &amp; ${escapeHtml(r.billsSummaryTitle)}</h2>
      <div class="two-col">
        <div class="sub-card">
          <table>
            <thead><tr><th>${escapeHtml(v.paymentMethodLabel)}</th><th class="num">#</th><th class="num">${escapeHtml(t.expensesLabel)}</th><th class="num">%</th></tr></thead>
            <tbody>${pmRows || '<tr><td colspan="4" class="empty">—</td></tr>'}</tbody>
          </table>
        </div>
        <div class="sub-card bills-box">
          <div class="bill-stat paid">
            <span class="lbl">${escapeHtml(r.paidLabel)} (${totals.paidCount})</span>
            <span class="val">${formatCurrencyFull(totals.paidTotal, locale, currency, true)}</span>
          </div>
          <div class="bill-stat unpaid">
            <span class="lbl">${escapeHtml(r.unpaidLabel)} (${totals.unpaidCount})</span>
            <span class="val">${formatCurrencyFull(totals.unpaidTotal, locale, currency, true)}</span>
          </div>
        </div>
      </div>
      ${antBlockHtml}
    </section>`;

    const entryRowsHtml = entries
      .map((e) => {
        const kind = getEntryKind(e);
        const cat = catMap.get(e.categoryId);
        const catName = cat ? getCategoryName(cat, locale) : e.categoryId;
        const inst =
          e.installmentTotal && e.installmentTotal > 1
            ? ` (${e.installmentIndex ?? 1}/${e.installmentTotal})`
            : '';
        const sign = kind === 'income' ? '+' : kind === 'expense' ? '-' : '';
        const color =
          kind === 'income' ? '#057A55' : kind === 'investment' ? '#2563EB' : '#111815';
        const statusText =
          kind === 'expense' ? ((e.paid ?? true) ? t.paidTag : t.unpaidTag) : '—';
        return `<tr>
          <td style="white-space:nowrap">${escapeHtml(formatDateBrOrLocal(e.date, locale))}</td>
          <td>${escapeHtml((e.note || catName) + inst)}</td>
          <td>${escapeHtml(catName)}</td>
          <td>${escapeHtml(methodLabel(e.paymentMethod, locale))}</td>
          <td>${escapeHtml(statusText)}</td>
          <td class="num" style="font-weight:600;color:${color}">${sign}${formatCurrencyFull(e.amount, locale, currency, true)}</td>
        </tr>`;
      })
      .join('');

    ledgerSectionHtml = `<section data-section="ledger">
      <h2>${escapeHtml(r.ledgerTitle)} (${entries.length})</h2>
      <table>
        <thead>
          <tr>
            <th>${escapeHtml(t.sortByDate)}</th>
            <th>${escapeHtml(t.notePlaceholder)}</th>
            <th>${escapeHtml(t.settingsCategories)}</th>
            <th>${escapeHtml(v.paymentMethodLabel)}</th>
            <th>Status</th>
            <th class="num">${escapeHtml(t.sortByAmount)}</th>
          </tr>
        </thead>
        <tbody>${entryRowsHtml || `<tr><td colspan="6" class="empty">${escapeHtml(r.noEntriesPeriod)}</td></tr>`}</tbody>
        <tfoot>
          <tr class="totals-row">
            <td colspan="5">${escapeHtml(r.totalLabel)} (${escapeHtml(t.balanceLabel)})</td>
            <td class="num" style="color:${totals.balance >= 0 ? '#057A55' : '#D93829'}">${formatCurrencyFull(totals.balance, locale, currency, true)}</td>
          </tr>
        </tfoot>
      </table>
    </section>`;
  }

  const modeBadge = `${detailLevel === 'complete' ? r.detailComplete : r.detailSimplified} • ${
    includeCharts ? r.withCharts : r.withoutCharts
  }`;

  return `<!doctype html>
<html lang="${locale}" dir="${dir}">
<head>
<meta charset="UTF-8" />
<title>SpendZ — ${escapeHtml(range.label)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif; color: #111815; font-size: 11.5px; line-height: 1.42; margin: 0; background: #fff; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2.5px solid #057A55; padding-bottom: 10px; margin-bottom: 14px; gap: 12px; }
  .brand-row { display: flex; align-items: center; gap: 8px; }
  .brand-mark { display: inline-flex; width: 22px; height: 22px; border-radius: 6px; background: #0C2920; color: #FFD43B; align-items: center; justify-content: center; font-weight: 800; font-size: 14px; }
  .brand { font-size: 20px; font-weight: 800; color: #057A55; letter-spacing: -0.02em; }
  .profile-meta { font-size: 11.5px; font-weight: 600; color: #33413B; margin-top: 2px; }
  .meta { text-align: ${dir === 'rtl' ? 'left' : 'right'}; color: #52605A; font-size: 10.5px; }
  .period-title { font-size: 13.5px; font-weight: 700; color: #111815; }
  .badge { display: inline-block; margin-top: 3px; padding: 2px 8px; border-radius: 999px; background: #ECFDF5; color: #057A55; font-weight: 600; font-size: 9.5px; border: 1px solid #C6F0DF; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; margin-bottom: 12px; }
  .kpi { border: 1px solid #E2E8E5; border-radius: 9px; padding: 9px 10px; background: #F8FAF9; }
  .kpi .lbl { font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; color: #52605A; }
  .kpi .val { font-size: 14.5px; font-weight: 700; margin-top: 3px; font-variant-numeric: tabular-nums; }
  .info-strip { border: 1px solid #C6F0DF; background: #ECFDF5; border-radius: 9px; padding: 8px 12px; margin-bottom: 12px; display: flex; flex-wrap: wrap; justify-content: space-between; gap: 8px; font-size: 11px; }
  .charts-section { margin-bottom: 14px; break-inside: avoid; }
  .charts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .chart-card { border: 1px solid #E2E8E5; border-radius: 10px; padding: 10px 12px; background: #FCFDFC; break-inside: avoid; }
  .chart-title { font-size: 10.5px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: #057A55; margin-bottom: 8px; }
  .chart-empty { text-align: center; color: #94A3B8; padding: 24px 0; }
  .donut-wrap { display: flex; align-items: center; gap: 10px; }
  .leg-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; }
  .leg-row { display: flex; align-items: center; gap: 5px; font-size: 10px; }
  .leg-dot { width: 8px; height: 8px; border-radius: 99px; flex-shrink: 0; }
  .leg-name { flex: 1; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; color: #33413B; }
  .leg-val { font-weight: 700; font-variant-numeric: tabular-nums; color: #111815; }
  h2 { font-size: 11.5px; text-transform: uppercase; letter-spacing: 0.05em; color: #057A55; margin: 14px 0 6px; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; font-variant-numeric: tabular-nums; }
  thead { display: table-header-group; }
  th, td { border-bottom: 1px solid #E2E8E5; padding: 5px 7px; text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
  th { background: #F1F5F3; font-weight: 700; color: #33413B; }
  td.num, th.num { text-align: ${dir === 'rtl' ? 'left' : 'right'}; white-space: nowrap; }
  .dot { display: inline-block; width: 7px; height: 7px; border-radius: 99px; margin-${dir === 'rtl' ? 'left' : 'right'}: 6px; vertical-align: middle; }
  .empty { text-align: center; color: #6B7280; padding: 12px; }
  .two-col { display: grid; grid-template-columns: 1.4fr 1fr; gap: 10px; }
  .sub-card { border: 1px solid #E2E8E5; border-radius: 9px; padding: 8px 10px; background: #FCFDFC; }
  .sub-title { font-size: 10px; font-weight: 700; text-transform: uppercase; color: #52605A; margin-bottom: 5px; }
  .bills-box { display: flex; flex-direction: column; justify-content: center; gap: 8px; }
  .bill-stat { display: flex; justify-content: space-between; align-items: center; padding: 8px 10px; border-radius: 7px; font-variant-numeric: tabular-nums; }
  .bill-stat.paid { background: #ECFDF5; color: #057A55; }
  .bill-stat.unpaid { background: #FEF2F2; color: #D93829; }
  .bill-stat .val { font-weight: 700; font-size: 12.5px; }
  .totals-row td { background: #F1F5F3; font-weight: 700; border-top: 2px solid #C6D2CC; border-bottom: none; }
  .avoid-break { break-inside: avoid; }
  .footer { margin-top: 18px; padding-top: 8px; border-top: 1px solid #E2E8E5; font-size: 9.5px; color: #6B7280; text-align: center; }
  @media screen and (max-width: 520px) {
    body { font-size: 10px; padding: 8px; }
    .kpis { grid-template-columns: repeat(2, 1fr); }
    .charts-grid, .two-col { grid-template-columns: 1fr; }
    .header { flex-direction: column; align-items: flex-start; }
    .meta { text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
  }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand-row">
        <span class="brand-mark">$</span>
        <span class="brand">SpendZ</span>
      </div>
      <div class="profile-meta">${escapeHtml(profile.name)} · ${profile.type === 'business' ? escapeHtml(t.profileBusiness) : escapeHtml(t.profilePersonal)}</div>
    </div>
    <div class="meta">
      <div class="period-title">${escapeHtml(range.label)}</div>
      <div class="badge">${escapeHtml(modeBadge)}</div>
      <div style="margin-top:3px">${new Date().toLocaleDateString(locale)}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">${escapeHtml(t.incomeLabel)}</div><div class="val" style="color:#057A55">${formatCurrencyFull(totals.income, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.expensesLabel)}</div><div class="val" style="color:#D93829">${formatCurrencyFull(totals.expenses, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.investedLabel)}</div><div class="val" style="color:#2563EB">${formatCurrencyFull(totals.investments, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.balanceLabel)}</div><div class="val" style="color:${totals.balance >= 0 ? '#111815' : '#D93829'}">${formatCurrencyFull(totals.balance, locale, currency, true)}</div></div>
  </div>

  <div class="info-strip">
    <div><strong>${escapeHtml(r.savingsRateLabel)}:</strong> ${totals.savingsRate}%</div>
    ${score ? `<div><strong>${escapeHtml(v.healthScoreTitle)}:</strong> ${score.total}/100 (${escapeHtml(gradeText)})</div>` : ''}
    <div><strong>${escapeHtml(r.periodLimitLabel)}:</strong> ${periodLimit > 0 ? formatCurrencyFull(periodLimit, locale, currency, true) : '—'}</div>
    <div><strong>${escapeHtml(r.entriesFound.replace('{n}', String(entries.length)))}</strong></div>
  </div>

  ${chartsSectionHtml}

  <section data-section="categories" class="avoid-break">
    <h2>${escapeHtml(r.categorySummaryTitle)}</h2>
    <table>
      <thead>
        <tr>
          <th>${escapeHtml(t.settingsCategories)}</th>
          <th class="num">#</th>
          <th class="num">${escapeHtml(t.expensesLabel)}</th>
          <th class="num">%</th>
          <th class="num">${escapeHtml(v.categoryBudget)}</th>
        </tr>
      </thead>
      <tbody>${catRowsHtml || `<tr><td colspan="5" class="empty">${escapeHtml(r.noEntriesPeriod)}</td></tr>`}</tbody>
    </table>
  </section>

  ${paymentsSectionHtml}
  ${ledgerSectionHtml}

  <div class="footer">SpendZ — ${escapeHtml(t.slogan)}</div>
</body>
</html>`;
}

export async function exportFinancialReport(opts: ReportOptions): Promise<boolean> {
  const range = resolveReportRange(opts);
  const html = buildFinancialReportHtml(opts);
  const title = `SpendZ-${range.fileSlug}-${opts.detailLevel}${opts.includeCharts ? '-charts' : ''}`;
  return printHtmlReport(html, title);
}

/** Backwards-compatible wrapper for direct single-month PDF export. */
export async function exportMonthlyPdfReport(opts: {
  profile: Profile;
  locale: Locale;
  currency: Currency;
  monthKey: string;
  monthlyLimit: number;
  categories: Category[];
  expenses: Expense[];
}): Promise<boolean> {
  return exportFinancialReport({
    ...opts,
    periodMode: 'month',
    detailLevel: 'complete',
    includeCharts: true,
  });
}
