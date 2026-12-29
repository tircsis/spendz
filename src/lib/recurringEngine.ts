import type { Expense, RecurringRule } from '../types/finance';
import { getDaysInMonth, toDateStr } from './i18n';

function monthIndex(mk: string): number {
  const [y, m] = mk.split('-').map(Number);
  return (y || 0) * 12 + ((m || 1) - 1);
}

/**
 * Ensures every active recurring rule has an entry for the target month (YYYY-MM),
 * strictly forward-only from `startMonthKey` and respecting `repeatCount` when set.
 * Idempotent: will never duplicate a rule already materialized in that month.
 */
export function materializeRecurringForMonth(
  monthKey: string,
  expenses: Expense[],
  rules: RecurringRule[]
): Expense[] {
  const days = getDaysInMonth(monthKey);
  const todayStr = toDateStr(new Date());
  const targetIdx = monthIndex(monthKey);
  const additions: Expense[] = [];

  for (const rule of rules) {
    if (!rule.active) continue;

    // Resolve earliest starting month for this rule (handles legacy rules without startMonthKey)
    let startMk = rule.startMonthKey;
    if (!startMk) {
      for (const e of expenses) {
        if (e.recurringRuleId === rule.id && e.date.length >= 7) {
          const emk = e.date.slice(0, 7);
          if (!startMk || emk < startMk) startMk = emk;
        }
      }
      if (!startMk && rule.createdAt && rule.createdAt.length >= 7) {
        startMk = rule.createdAt.slice(0, 7);
      }
    }

    if (startMk) {
      const diff = targetIdx - monthIndex(startMk);
      // Forward-only: never generate recurring entries for months prior to startMonthKey
      if (diff < 0) continue;
      // Respect finite repeatCount (total occurrences including startMonthKey)
      if (rule.repeatCount && rule.repeatCount > 0 && diff >= rule.repeatCount) continue;
    }

    const exists = expenses.some(
      (e) => e.recurringRuleId === rule.id && e.date.startsWith(`${monthKey}-`)
    );
    if (!exists) {
      const clampedDay = Math.min(Math.max(1, rule.dayOfMonth), days);
      const dateStr = `${monthKey}-${String(clampedDay).padStart(2, '0')}`;
      const kind = rule.kind ?? 'expense';
      additions.push({
        id: `rec-${rule.id}-${monthKey}`,
        amount: rule.amount,
        categoryId: rule.categoryId,
        date: dateStr,
        note: rule.note,
        avoidable: rule.avoidable,
        kind,
        paymentMethod: rule.paymentMethod,
        paid: kind === 'expense' ? dateStr <= todayStr : true,
        recurringRuleId: rule.id,
        createdAt: `${dateStr}T08:00:00Z`,
      });
    }
  }

  return additions;
}
