import {
  computeFinancialHealthScore,
  computeMonthlyCashflow,
  filterExpensesByMonth,
  getEntryKind,
} from './analytics';
import { printHtmlReport } from './fileBackup';
import { formatCurrencyFull, formatMonthLabel, getCategoryName, STRINGS } from './i18n';
import { getV11Strings } from './v11Strings';
import type { Category, Currency, Expense, Locale, PaymentMethod, Profile } from '../types/finance';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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

export function buildMonthlyReportHtml(opts: {
  profile: Profile;
  locale: Locale;
  currency: Currency;
  monthKey: string;
  monthlyLimit: number;
  categories: Category[];
  expenses: Expense[];
}): string {
  const { profile, locale, currency, monthKey, monthlyLimit, categories, expenses } = opts;
  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const monthLabel = formatMonthLabel(monthKey, locale);
  const cashflow = computeMonthlyCashflow(expenses, monthKey);
  const score = computeFinancialHealthScore(expenses, categories, monthKey, monthlyLimit);
  const monthEntries = filterExpensesByMonth(expenses, monthKey).sort(
    (a, b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)
  );
  const catMap = new Map(categories.map((c) => [c.id, c]));

  // Expense totals by category
  const byCat = new Map<string, number>();
  for (const e of monthEntries) {
    if (getEntryKind(e) !== 'expense') continue;
    byCat.set(e.categoryId, (byCat.get(e.categoryId) ?? 0) + e.amount);
  }
  const catRows = [...byCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([catId, total]) => {
      const cat = catMap.get(catId);
      const name = cat ? getCategoryName(cat, locale) : catId;
      const pct = cashflow.expenses > 0 ? Math.round((total / cashflow.expenses) * 100) : 0;
      const budgetCell =
        cat?.monthlyBudget && cat.monthlyBudget > 0
          ? formatCurrencyFull(cat.monthlyBudget, locale, currency, true)
          : '—';
      return `<tr>
        <td>${escapeHtml(name)}</td>
        <td style="text-align:right">${formatCurrencyFull(total, locale, currency, true)}</td>
        <td style="text-align:right">${pct}%</td>
        <td style="text-align:right">${budgetCell}</td>
      </tr>`;
    })
    .join('');

  const entryRows = monthEntries
    .map((e) => {
      const kind = getEntryKind(e);
      const cat = catMap.get(e.categoryId);
      const catName = cat ? getCategoryName(cat, locale) : e.categoryId;
      const inst =
        e.installmentTotal && e.installmentTotal > 1
          ? ` (${e.installmentIndex ?? 1}/${e.installmentTotal})`
          : '';
      const sign = kind === 'income' ? '+' : '';
      const color = kind === 'income' ? '#057A55' : kind === 'investment' ? '#2563EB' : '#111815';
      const paidBadge =
        kind === 'expense' ? ((e.paid ?? true) ? t.paidTag : t.unpaidTag) : '—';
      return `<tr>
        <td>${escapeHtml(e.date.split('-').reverse().join('/'))}</td>
        <td>${escapeHtml((e.note || catName) + inst)}</td>
        <td>${escapeHtml(catName)}</td>
        <td>${escapeHtml(methodLabel(e.paymentMethod, locale))}</td>
        <td>${escapeHtml(paidBadge)}</td>
        <td style="text-align:right;font-weight:600;color:${color}">${sign}${formatCurrencyFull(e.amount, locale, currency, true)}</td>
      </tr>`;
    })
    .join('');

  const gradeText =
    score.grade === 'excellent'
      ? v.scoreExcellent
      : score.grade === 'good'
      ? v.scoreGood
      : score.grade === 'fair'
      ? v.scoreFair
      : v.scoreAttention;

  return `<!doctype html>
<html lang="${locale}">
<head>
<meta charset="UTF-8" />
<title>SpendZ — ${escapeHtml(monthLabel)}</title>
<style>
  @page { margin: 16mm; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #111815; font-size: 12px; line-height: 1.45; margin: 0; }
  .header { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2px solid #057A55; padding-bottom: 12px; margin-bottom: 18px; }
  .brand { font-size: 22px; font-weight: 800; color: #057A55; letter-spacing: -0.02em; }
  .meta { text-align: right; color: #52605A; font-size: 11px; }
  .kpis { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-bottom: 18px; }
  .kpi { border: 1px solid #E2E8E5; border-radius: 10px; padding: 10px 12px; background: #F8FAF9; }
  .kpi .lbl { font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: #52605A; }
  .kpi .val { font-size: 16px; font-weight: 700; margin-top: 3px; font-variant-numeric: tabular-nums; }
  .score { border: 1px solid #C6F0DF; background: #ECFDF5; border-radius: 10px; padding: 10px 14px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; }
  h2 { font-size: 13px; text-transform: uppercase; letter-spacing: 0.05em; color: #057A55; margin: 18px 0 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 11px; font-variant-numeric: tabular-nums; }
  th, td { border-bottom: 1px solid #E2E8E5; padding: 6px 8px; text-align: left; }
  th { background: #F1F5F3; font-weight: 700; color: #33413B; }
  .footer { margin-top: 22px; font-size: 10px; color: #6B7280; text-align: center; }
</style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand">SpendZ</div>
      <div style="font-size:13px;font-weight:600;margin-top:2px">${escapeHtml(profile.name)} · ${profile.type === 'business' ? escapeHtml(t.profileBusiness) : escapeHtml(t.profilePersonal)}</div>
    </div>
    <div class="meta">
      <div style="font-size:14px;font-weight:700;color:#111815">${escapeHtml(monthLabel)}</div>
      <div>${new Date().toLocaleDateString(locale)}</div>
    </div>
  </div>

  <div class="kpis">
    <div class="kpi"><div class="lbl">${escapeHtml(t.incomeLabel)}</div><div class="val" style="color:#057A55">${formatCurrencyFull(cashflow.income, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.expensesLabel)}</div><div class="val" style="color:#D93829">${formatCurrencyFull(cashflow.expenses, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.investedLabel)}</div><div class="val" style="color:#2563EB">${formatCurrencyFull(cashflow.investments, locale, currency, true)}</div></div>
    <div class="kpi"><div class="lbl">${escapeHtml(t.balanceLabel)}</div><div class="val">${formatCurrencyFull(cashflow.balance, locale, currency, true)}</div></div>
  </div>

  <div class="score">
    <div><strong>${escapeHtml(v.healthScoreTitle)}:</strong> ${score.total}/100 (${escapeHtml(gradeText)})</div>
    <div><strong>${escapeHtml(t.settingsLimit)}:</strong> ${monthlyLimit > 0 ? formatCurrencyFull(monthlyLimit, locale, currency, true) : '—'}</div>
  </div>

  <h2>${escapeHtml(v.categoryBudgetTitle)}</h2>
  <table>
    <thead><tr><th>${escapeHtml(t.settingsCategories)}</th><th style="text-align:right">${escapeHtml(t.expensesLabel)}</th><th style="text-align:right">%</th><th style="text-align:right">${escapeHtml(v.categoryBudget)}</th></tr></thead>
    <tbody>${catRows || '<tr><td colspan="4" style="text-align:center;color:#6B7280">—</td></tr>'}</tbody>
  </table>

  <h2>${escapeHtml(t.tabHistory)} (${monthEntries.length})</h2>
  <table>
    <thead><tr><th>${escapeHtml(t.sortByDate)}</th><th>${escapeHtml(t.notePlaceholder)}</th><th>${escapeHtml(t.settingsCategories)}</th><th>${escapeHtml(v.paymentMethodLabel)}</th><th>Status</th><th style="text-align:right">${escapeHtml(t.sortByAmount)}</th></tr></thead>
    <tbody>${entryRows || '<tr><td colspan="6" style="text-align:center;color:#6B7280">—</td></tr>'}</tbody>
  </table>

  <div class="footer">SpendZ — ${escapeHtml(t.slogan)}</div>
</body>
</html>`;
}

export async function exportMonthlyPdfReport(opts: {
  profile: Profile;
  locale: Locale;
  currency: Currency;
  monthKey: string;
  monthlyLimit: number;
  categories: Category[];
  expenses: Expense[];
}): Promise<boolean> {
  const html = buildMonthlyReportHtml(opts);
  const title = `SpendZ-${opts.monthKey}`;
  return printHtmlReport(html, title);
}
