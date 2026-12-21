import type { Expense, RecurringRule } from '../types/finance';
import { getDaysInMonth } from './i18n';

/**
 * Ensures every active recurring rule has an entry for the target month (YYYY-MM).
 * Idempotent: will never duplicate a rule already materialized in that month.
 */
export function materializeRecurringForMonth(
  monthKey: string,
  expenses: Expense[],
  rules: RecurringRule[]
): Expense[] {
  const days = getDaysInMonth(monthKey);
  const additions: Expense[] = [];

  for (const rule of rules) {
    if (!rule.active) continue;
    const exists = expenses.some(
      (e) => e.recurringRuleId === rule.id && e.date.startsWith(`${monthKey}-`)
    );
    if (!exists) {
      const clampedDay = Math.min(Math.max(1, rule.dayOfMonth), days);
      const dateStr = `${monthKey}-${String(clampedDay).padStart(2, '0')}`;
      additions.push({
        id: `rec-${rule.id}-${monthKey}`,
        amount: rule.amount,
        categoryId: rule.categoryId,
        date: dateStr,
        note: rule.note,
        avoidable: rule.avoidable,
        kind: rule.kind ?? 'expense',
        recurringRuleId: rule.id,
        createdAt: `${dateStr}T08:00:00Z`,
      });
    }
  }

  return additions;
}
