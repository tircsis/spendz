import { useState } from 'react';
import { CheckCircle2, Plus, Target, Trash2, X } from 'lucide-react';
import { formatCurrency, getCurrencySymbol, STRINGS } from '../lib/i18n';
import { getV11Strings } from '../lib/v11Strings';
import type { Currency, Locale, SavingsGoal } from '../types/finance';
import { CategoryIcon } from './CategoryIcon';

const GOAL_COLORS = ['#057A55', '#2563EB', '#7C3AED', '#D97706', '#DC2626', '#0891B2'];
const GOAL_ICONS = ['Target', 'PiggyBank', 'Plane', 'Home', 'Car', 'GraduationCap', 'ShieldCheck', 'Gift'];

interface GoalsModalProps {
  open: boolean;
  locale: Locale;
  currency: Currency;
  goals: SavingsGoal[];
  onClose: () => void;
  onAddGoal: (goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => void;
  onContributeGoal: (id: string, delta: number) => void;
  onDeleteGoal: (id: string) => void;
}

function monthsUntil(deadline: string | undefined): number | null {
  if (!deadline) return null;
  const now = new Date();
  const [y, m] = deadline.split('-').map(Number);
  if (!y || !m) return null;
  const diff = (y - now.getFullYear()) * 12 + (m - (now.getMonth() + 1));
  return Math.max(1, diff);
}

export function GoalsModal({
  open,
  locale,
  currency,
  goals,
  onClose,
  onAddGoal,
  onContributeGoal,
  onDeleteGoal,
}: GoalsModalProps) {
  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const symbol = getCurrencySymbol(currency);

  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [targetStr, setTargetStr] = useState('');
  const [savedStr, setSavedStr] = useState('');
  const [deadline, setDeadline] = useState('');
  const [icon, setIcon] = useState('Target');
  const [color, setColor] = useState(GOAL_COLORS[0]);
  const [customDeposits, setCustomDeposits] = useState<Record<string, string>>({});

  if (!open) return null;

  const handleCreate = () => {
    const cleanTitle = title.trim();
    const target = Number(targetStr.replace(',', '.')) || 0;
    const saved = Math.max(0, Number(savedStr.replace(',', '.')) || 0);
    if (!cleanTitle || target <= 0) return;
    onAddGoal({
      title: cleanTitle,
      targetAmount: target,
      currentAmount: saved,
      deadline: deadline || undefined,
      icon,
      color,
    });
    setTitle('');
    setTargetStr('');
    setSavedStr('');
    setDeadline('');
    setIcon('Target');
    setColor(GOAL_COLORS[0]);
    setAdding(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={v.goalsTitle}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        className="relative w-full max-w-[480px] rounded-t-[28px] sm:rounded-[28px] px-5 pt-4 pb-6 pb-safe animate-slide-up max-h-[90dvh] overflow-y-auto space-y-4"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Target size={20} className="text-[var(--primary)]" />
            <h2 className="font-display text-[20px] font-semibold text-[var(--text)]">
              {v.goalsTitle}
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            {!adding && (
              <button
                type="button"
                id="goals-new-btn"
                onClick={() => setAdding(true)}
                className="px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                <Plus size={14} />
                {v.newGoal}
              </button>
            )}
            <button
              type="button"
              id="goals-close-btn"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg)] cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Create new goal form */}
        {adding && (
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <input
              id="goal-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={v.goalNamePlaceholder}
              className="w-full px-3.5 py-2.5 rounded-xl border text-[14px] font-medium outline-none focus:border-[var(--primary)]"
              style={{
                backgroundColor: 'var(--surface)',
                borderColor: 'var(--outline)',
                color: 'var(--text)',
              }}
            />
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {v.goalTarget} ({symbol})
                </label>
                <input
                  id="goal-target-input"
                  type="number"
                  inputMode="decimal"
                  min="1"
                  value={targetStr}
                  onChange={(e) => setTargetStr(e.target.value)}
                  placeholder="5000"
                  className="w-full px-3 py-2 rounded-xl border text-[14px] font-semibold outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--outline)',
                    color: 'var(--text)',
                  }}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                  {v.goalSaved} ({symbol})
                </label>
                <input
                  id="goal-saved-input"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  value={savedStr}
                  onChange={(e) => setSavedStr(e.target.value)}
                  placeholder="0"
                  className="w-full px-3 py-2 rounded-xl border text-[14px] font-semibold outline-none tabular-nums"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--outline)',
                    color: 'var(--text)',
                  }}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {v.goalDeadline}
              </label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border text-[13px] outline-none"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text)',
                }}
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {v.chooseIcon}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {GOAL_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className="w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: icon === ic ? 'var(--primary-soft)' : 'var(--surface)',
                      borderColor: icon === ic ? 'var(--primary)' : 'var(--outline)',
                      color: icon === ic ? 'var(--primary)' : 'var(--text-secondary)',
                    }}
                  >
                    <CategoryIcon name={ic} size={17} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {GOAL_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-7 h-7 rounded-full cursor-pointer border-2"
                  style={{
                    backgroundColor: c,
                    borderColor: color === c ? 'var(--text)' : 'transparent',
                  }}
                />
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="py-2.5 rounded-xl border text-[13px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text-secondary)',
                }}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                id="goal-save-btn"
                onClick={handleCreate}
                className="py-2.5 rounded-xl text-[13px] font-semibold cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                {v.saveLabel}
              </button>
            </div>
          </div>
        )}

        {/* Goals List */}
        {goals.length === 0 && !adding ? (
          <div
            className="p-6 rounded-2xl border text-center space-y-2"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <p className="text-[13px] text-[var(--text-secondary)]">{v.noGoals}</p>
          </div>
        ) : (
          <div className="space-y-3">
            {goals.map((g) => {
              const pct = g.targetAmount > 0 ? Math.min(100, Math.round((g.currentAmount / g.targetAmount) * 100)) : 0;
              const remaining = Math.max(0, g.targetAmount - g.currentAmount);
              const done = remaining <= 0;
              const mo = monthsUntil(g.deadline);
              const perMonth = !done && mo ? remaining / mo : null;
              const depositVal = customDeposits[g.id] ?? '';

              return (
                <div
                  key={g.id}
                  className="p-4 rounded-2xl border space-y-3"
                  style={{
                    backgroundColor: 'var(--bg)',
                    borderColor: 'var(--outline)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div
                        className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                        style={{
                          backgroundColor: `${g.color}20`,
                          color: g.color,
                        }}
                      >
                        <CategoryIcon name={g.icon} size={19} />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[14px] font-semibold text-[var(--text)] truncate">
                          {g.title}
                        </div>
                        <div className="text-[12px] text-[var(--text-secondary)] tabular-nums">
                          {formatCurrency(g.currentAmount, locale, currency)} /{' '}
                          {formatCurrency(g.targetAmount, locale, currency)}
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteGoal(g.id)}
                      aria-label={t.delete}
                      className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--alert)] cursor-pointer shrink-0"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>

                  {/* Progress bar */}
                  <div className="space-y-1">
                    <div className="h-2.5 rounded-full bg-[var(--surface)] overflow-hidden border border-[var(--outline)]">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: done ? 'var(--primary)' : g.color,
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11.5px] tabular-nums">
                      <span className="font-semibold" style={{ color: done ? 'var(--primary)' : g.color }}>
                        {done ? (
                          <span className="inline-flex items-center gap-1">
                            <CheckCircle2 size={12} /> {v.goalCompleted}
                          </span>
                        ) : (
                          `${pct}%`
                        )}
                      </span>
                      {perMonth !== null && (
                        <span className="text-[var(--text-secondary)]">
                          ~{formatCurrency(perMonth, locale, currency)}
                          {v.goalPerMonth}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Quick deposit buttons */}
                  {!done && (
                    <div className="flex items-center gap-1.5 pt-0.5">
                      {[50, 100, 500].map((amt) => (
                        <button
                          key={amt}
                          type="button"
                          id={`goal-deposit-${amt}`}
                          onClick={() => onContributeGoal(g.id, amt)}
                          className="px-2.5 py-1.5 rounded-lg border text-[11.5px] font-semibold cursor-pointer tabular-nums"
                          style={{
                            backgroundColor: 'var(--surface)',
                            borderColor: 'var(--outline)',
                            color: 'var(--primary)',
                          }}
                        >
                          +{amt}
                        </button>
                      ))}
                      <input
                        type="number"
                        inputMode="decimal"
                        min="1"
                        placeholder={symbol}
                        value={depositVal}
                        onChange={(e) =>
                          setCustomDeposits((prev) => ({ ...prev, [g.id]: e.target.value }))
                        }
                        className="w-16 px-2 py-1.5 rounded-lg border text-[11.5px] font-semibold outline-none tabular-nums"
                        style={{
                          backgroundColor: 'var(--surface)',
                          borderColor: 'var(--outline)',
                          color: 'var(--text)',
                        }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const num = Number(depositVal.replace(',', '.')) || 0;
                          if (num > 0) {
                            onContributeGoal(g.id, num);
                            setCustomDeposits((prev) => ({ ...prev, [g.id]: '' }));
                          }
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-semibold cursor-pointer shrink-0"
                        style={{
                          backgroundColor: 'var(--primary)',
                          color: 'var(--on-primary)',
                        }}
                      >
                        {v.goalAddDeposit}
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
