import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import { getCategoryName, getCurrencySymbol, STRINGS } from '../lib/i18n';
import { getV11Strings } from '../lib/v11Strings';
import type {
  Category,
  CategoryType,
  Currency,
  Locale,
  TransactionKind,
} from '../types/finance';
import { AVAILABLE_CATEGORY_ICONS, CategoryIcon } from './CategoryIcon';

const CAT_COLORS = [
  '#057A55',
  '#2563EB',
  '#7C3AED',
  '#D97706',
  '#DC2626',
  '#0891B2',
  '#DB2777',
  '#4B5563',
];

interface CategoryManagerModalProps {
  open: boolean;
  locale: Locale;
  currency: Currency;
  categories: Category[];
  onClose: () => void;
  onAddCategory: (cat: Omit<Category, 'id'>) => void;
  onUpdateCategory: (id: string, patch: Partial<Category>) => void;
  onDeleteCategory: (id: string) => void;
}

export function CategoryManagerModal({
  open,
  locale,
  currency,
  categories,
  onClose,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
}: CategoryManagerModalProps) {
  const t = STRINGS[locale];
  const v = getV11Strings(locale);
  const symbol = getCurrencySymbol(currency);

  const [kindFilter, setKindFilter] = useState<TransactionKind>('expense');
  const [editingId, setEditingId] = useState<string | 'new' | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('Package');
  const [color, setColor] = useState(CAT_COLORS[0]);
  const [catType, setCatType] = useState<CategoryType>('flexible');
  const [budgetStr, setBudgetStr] = useState('');

  if (!open) return null;

  const filtered = categories.filter((c) => (c.kind ?? 'expense') === kindFilter);

  const startNew = () => {
    setEditingId('new');
    setName('');
    setIcon('PawPrint');
    setColor(CAT_COLORS[0]);
    setCatType('flexible');
    setBudgetStr('');
  };

  const startEdit = (cat: Category) => {
    setEditingId(cat.id);
    setName(getCategoryName(cat, locale));
    setIcon(cat.icon);
    setColor(cat.colorLight);
    setCatType(cat.type);
    setBudgetStr(cat.monthlyBudget && cat.monthlyBudget > 0 ? String(cat.monthlyBudget) : '');
  };

  const handleSave = () => {
    const cleanName = name.trim();
    const parsedBudget = Math.max(0, Number(budgetStr.replace(',', '.')) || 0);
    if (editingId === 'new') {
      if (!cleanName) return;
      onAddCategory({
        namePt: cleanName,
        nameEn: cleanName,
        icon,
        colorLight: color,
        colorDark: color,
        type: kindFilter === 'expense' ? catType : 'essential',
        kind: kindFilter,
        monthlyBudget: kindFilter === 'expense' && parsedBudget > 0 ? parsedBudget : undefined,
        custom: true,
        defaultNotesPt: [cleanName],
        defaultNotesEn: [cleanName],
      });
    } else if (editingId) {
      const existing = categories.find((c) => c.id === editingId);
      const patch: Partial<Category> = {
        icon,
        colorLight: color,
        colorDark: color,
        type: catType,
        monthlyBudget: kindFilter === 'expense' && parsedBudget > 0 ? parsedBudget : undefined,
      };
      if (existing?.custom && cleanName) {
        patch.namePt = cleanName;
        patch.nameEn = cleanName;
      }
      onUpdateCategory(editingId, patch);
    }
    setEditingId(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={v.manageCategories}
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
          <h2 className="font-display text-[19px] font-semibold text-[var(--text)]">
            {v.manageCategories}
          </h2>
          <div className="flex items-center gap-1.5">
            {editingId === null && (
              <button
                type="button"
                id="cat-new-btn"
                onClick={startNew}
                className="px-3 py-1.5 rounded-full text-[12px] font-semibold flex items-center gap-1 cursor-pointer"
                style={{
                  backgroundColor: 'var(--primary)',
                  color: 'var(--on-primary)',
                }}
              >
                <Plus size={14} />
                {v.newCategory}
              </button>
            )}
            <button
              type="button"
              id="cat-close-btn"
              onClick={onClose}
              aria-label={t.close}
              className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg)] cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Kind Filter */}
        <div
          className="grid grid-cols-3 gap-1 p-1 rounded-2xl border"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}
        >
          {(['expense', 'income', 'investment'] as TransactionKind[]).map((k) => {
            const label =
              k === 'expense'
                ? t.kindExpense
                : k === 'income'
                ? t.kindIncome
                : t.kindInvestment;
            const active = kindFilter === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => {
                  setKindFilter(k);
                  setEditingId(null);
                }}
                className="py-1.5 rounded-xl text-[12px] font-semibold cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? 'var(--surface)' : 'transparent',
                  color: active ? 'var(--primary)' : 'var(--text-secondary)',
                }}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Add / Edit form */}
        {editingId !== null && (
          <div
            className="p-4 rounded-2xl border space-y-3"
            style={{
              backgroundColor: 'var(--bg)',
              borderColor: 'var(--outline)',
            }}
          >
            <div className="text-[13px] font-semibold text-[var(--text)]">
              {editingId === 'new' ? v.newCategory : v.editCategory}
            </div>

            {(editingId === 'new' ||
              categories.find((c) => c.id === editingId)?.custom) && (
              <input
                id="cat-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={v.categoryName}
                className="w-full px-3.5 py-2.5 rounded-xl border text-[14px] font-medium outline-none focus:border-[var(--primary)]"
                style={{
                  backgroundColor: 'var(--surface)',
                  borderColor: 'var(--outline)',
                  color: 'var(--text)',
                }}
              />
            )}

            {kindFilter === 'expense' && (
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {v.categoryBudget} ({symbol})
                  </label>
                  <input
                    id="cat-budget-input"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    value={budgetStr}
                    onChange={(e) => setBudgetStr(e.target.value)}
                    placeholder={v.categoryBudgetPlaceholder}
                    className="w-full px-3 py-2 rounded-xl border text-[13.5px] font-semibold outline-none tabular-nums"
                    style={{
                      backgroundColor: 'var(--surface)',
                      borderColor: 'var(--outline)',
                      color: 'var(--text)',
                    }}
                  />
                </div>
                <div className="space-y-1">
                  <span className="block text-[11px] font-semibold text-[var(--text-secondary)]">
                    {t.filterAll}
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {(['essential', 'flexible'] as CategoryType[]).map((tp) => (
                      <button
                        key={tp}
                        type="button"
                        onClick={() => setCatType(tp)}
                        className="py-2 rounded-xl border text-[11px] font-semibold cursor-pointer"
                        style={{
                          backgroundColor:
                            catType === tp ? 'var(--primary-soft)' : 'var(--surface)',
                          borderColor:
                            catType === tp ? 'var(--primary)' : 'var(--outline)',
                          color:
                            catType === tp ? 'var(--primary)' : 'var(--text-secondary)',
                        }}
                      >
                        {tp === 'essential' ? t.essentialTag : t.flexibleTag}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Icon picker */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                {v.chooseIcon}
              </span>
              <div className="flex flex-wrap gap-1.5 max-h-[120px] overflow-y-auto">
                {AVAILABLE_CATEGORY_ICONS.map((ic) => (
                  <button
                    key={ic}
                    type="button"
                    onClick={() => setIcon(ic)}
                    className="w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer"
                    style={{
                      backgroundColor: icon === ic ? 'var(--primary-soft)' : 'var(--surface)',
                      borderColor: icon === ic ? 'var(--primary)' : 'var(--outline)',
                      color: icon === ic ? 'var(--primary)' : 'var(--text-secondary)',
                    }}
                  >
                    <CategoryIcon name={ic} size={15} />
                  </button>
                ))}
              </div>
            </div>

            {/* Color picker */}
            <div className="flex items-center gap-2">
              {CAT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className="w-6 h-6 rounded-full cursor-pointer border-2"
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
                onClick={() => setEditingId(null)}
                className="py-2 rounded-xl border text-[13px] font-semibold cursor-pointer"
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
                id="cat-save-btn"
                onClick={handleSave}
                className="py-2 rounded-xl text-[13px] font-semibold cursor-pointer"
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

        {/* Categories List */}
        <div
          className="rounded-2xl border divide-y divide-[var(--outline)] overflow-hidden"
          style={{ backgroundColor: 'var(--bg)', borderColor: 'var(--outline)' }}
        >
          {filtered.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div
                  className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: `${cat.colorLight}20`,
                    color: cat.colorLight,
                  }}
                >
                  <CategoryIcon name={cat.icon} size={16} />
                </div>
                <div className="min-w-0">
                  <div className="text-[13px] font-semibold text-[var(--text)] truncate">
                    {getCategoryName(cat, locale)}
                  </div>
                  {kindFilter === 'expense' && (
                    <div className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                      {cat.type === 'essential' ? t.essentialTag : t.flexibleTag}
                      {cat.monthlyBudget && cat.monthlyBudget > 0
                        ? ` • ${symbol} ${cat.monthlyBudget}`
                        : ''}
                    </div>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => startEdit(cat)}
                  aria-label={v.editCategory}
                  className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--primary)] cursor-pointer"
                >
                  <Pencil size={14} />
                </button>
                {cat.custom && (
                  <button
                    type="button"
                    onClick={() => onDeleteCategory(cat.id)}
                    aria-label={t.delete}
                    className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--alert)] cursor-pointer"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
