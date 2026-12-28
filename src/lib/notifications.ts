import { Capacitor, registerPlugin } from '@capacitor/core';
import type { Currency, Expense, Locale } from '../types/finance';
import { formatCurrency, STRINGS, toDateStr } from './i18n';

interface BillReminderPlugin {
  scheduleReminder(opts: {
    id: number;
    title: string;
    body: string;
    triggerAtMillis: number;
  }): Promise<void>;
  cancelReminder(opts: { id: number }): Promise<void>;
  scheduleDailyReminder(opts: {
    hour: number;
    minute: number;
    title: string;
    body: string;
  }): Promise<void>;
  cancelDailyReminder(): Promise<void>;
}

const BillReminder = registerPlugin<BillReminderPlugin>('BillReminder');

function hashExpenseId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) % 2_000_000_000;
}

export async function scheduleBillReminder(
  expense: Expense,
  locale: Locale,
  currency: Currency
): Promise<void> {
  if ((expense.kind ?? 'expense') !== 'expense' || expense.paid !== false) {
    return;
  }

  const t = STRINGS[locale];
  const label = expense.note.trim() || t.kindExpense;
  const title = t.reminderNotifTitle;
  const body = t.reminderNotifBody
    .replace('{label}', label)
    .replace('{amt}', formatCurrency(expense.amount, locale, currency));

  const [y, m, d] = expense.date.split('-').map(Number);
  if (!y || !m || !d) return;

  // Schedule for 09:00 local time on due date
  const due = new Date(y, m - 1, d, 9, 0, 0, 0);
  const now = Date.now();
  const todayStr = toDateStr(new Date());

  let triggerAtMillis = due.getTime();
  if (expense.date === todayStr && triggerAtMillis <= now) {
    // If due today and already past 09:00, alert shortly (5s)
    triggerAtMillis = now + 5000;
  } else if (triggerAtMillis <= now) {
    // Overdue date in the past: do not spam historical alarms unless edited to today/future
    return;
  }

  const notifId = hashExpenseId(expense.id);

  if (Capacitor.isNativePlatform()) {
    try {
      await BillReminder.scheduleReminder({
        id: notifId,
        title,
        body,
        triggerAtMillis,
      });
    } catch {
      // ignore permission denial gracefully
    }
    return;
  }

  // Web Notification API fallback for due-today unpaid bills
  if (typeof window !== 'undefined' && 'Notification' in window && expense.date === todayStr) {
    try {
      if (Notification.permission === 'granted') {
        new Notification(title, { body, icon: '/icon.svg' });
      }
    } catch {
      // ignore browser notification restrictions
    }
  }
}

export async function cancelBillReminder(expenseId: string): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await BillReminder.cancelReminder({ id: hashExpenseId(expenseId) });
  } catch {
    // ignore errors
  }
}

export async function scheduleDailyReminder(
  hour: number,
  minute: number,
  title: string,
  body: string
): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await BillReminder.scheduleDailyReminder({ hour, minute, title, body });
  } catch {
    // ignore permission denial gracefully
  }
}

export async function cancelDailyReminder(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return;
  try {
    await BillReminder.cancelDailyReminder();
  } catch {
    // ignore errors
  }
}
