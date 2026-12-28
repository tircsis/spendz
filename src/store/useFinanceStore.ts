import { useCallback, useEffect, useState } from 'react';
import {
  ALL_DEFAULT_CATEGORIES,
  buildSeedExpenses,
  DEFAULT_RECURRING_RULES,
  DEFAULT_SETTINGS,
} from '../data/defaults';
import { detectInitialLocale, getMonthKey, isRtlLocale, STRINGS } from '../lib/i18n';
import { cancelBillReminder, scheduleBillReminder } from '../lib/notifications';
import { materializeRecurringForMonth } from '../lib/recurringEngine';
import type {
  AppSettings,
  Category,
  Expense,
  Profile,
  ProfileType,
  RecurringRule,
} from '../types/finance';

const PROFILES_KEY = 'econiq_profiles_v1';
const LEGACY_STATE_KEY = 'econiq_state_v1';

interface ProfilesRegistry {
  profiles: Profile[];
  activeProfileId: string | null;
}

interface PersistedState {
  settings: AppSettings;
  categories: Category[];
  expenses: Expense[];
  recurringRules: RecurringRule[];
}

function profileDataKey(profileId: string): string {
  return `econiq_profile_data_${profileId}`;
}

function mergeWithDefaultCategories(existing: Category[] | undefined): Category[] {
  const base = Array.isArray(existing) && existing.length > 0 ? [...existing] : [];
  const seen = new Set(base.map((c) => c.id));
  for (const def of ALL_DEFAULT_CATEGORIES) {
    if (!seen.has(def.id)) {
      base.push(def);
    }
  }
  return base;
}

function createFreshState(): PersistedState {
  const detected = detectInitialLocale();
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-color-scheme: dark)').matches;
  return {
    settings: {
      ...DEFAULT_SETTINGS,
      locale: detected.locale,
      currency: detected.currency,
      theme: prefersDark ? 'dark' : 'light',
      onboarded: false,
    },
    categories: ALL_DEFAULT_CATEGORIES,
    expenses: [],
    recurringRules: [],
  };
}

function loadRegistry(): ProfilesRegistry {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ProfilesRegistry>;
      if (Array.isArray(parsed.profiles)) {
        const activeValid =
          parsed.activeProfileId &&
          parsed.profiles.some((p) => p.id === parsed.activeProfileId);
        return {
          profiles: parsed.profiles,
          activeProfileId: activeValid
            ? parsed.activeProfileId ?? null
            : parsed.profiles[0]?.id ?? null,
        };
      }
    }
  } catch {
    // ignore storage errors
  }

  return { profiles: [], activeProfileId: null };
}

function loadProfileData(profileId: string | null): PersistedState {
  if (!profileId) return createFreshState();
  try {
    const raw = localStorage.getItem(profileDataKey(profileId));
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.settings && Array.isArray(parsed.expenses)) {
        return {
          settings: { ...DEFAULT_SETTINGS, ...parsed.settings, onboarded: true },
          categories: mergeWithDefaultCategories(parsed.categories),
          expenses: parsed.expenses,
          recurringRules: Array.isArray(parsed.recurringRules)
            ? parsed.recurringRules
            : [],
        };
      }
    }
  } catch {
    // ignore storage errors
  }
  return createFreshState();
}

function saveProfileData(profileId: string, data: PersistedState): void {
  try {
    localStorage.setItem(profileDataKey(profileId), JSON.stringify(data));
  } catch {
    // ignore quota errors
  }
}

export function useFinanceStore() {
  const [registry, setRegistry] = useState<ProfilesRegistry>(() => loadRegistry());
  const [state, setState] = useState<PersistedState>(() =>
    loadProfileData(loadRegistry().activeProfileId)
  );
  const [selectedMonth, setSelectedMonth] = useState<string>(() =>
    getMonthKey(new Date())
  );

  const activeProfile =
    registry.profiles.find((p) => p.id === registry.activeProfileId) ?? null;

  // Sync theme, language, RTL direction & title to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.lang = state.settings.locale;
    document.documentElement.dir = isRtlLocale(state.settings.locale) ? 'rtl' : 'ltr';
    document.title = STRINGS[state.settings.locale].appTitle;
  }, [state.settings.theme, state.settings.locale]);

  // Persist profiles registry
  useEffect(() => {
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(registry));
    } catch {
      // ignore quota errors
    }
  }, [registry]);

  // Persist active profile data
  useEffect(() => {
    if (!registry.activeProfileId) return;
    saveProfileData(registry.activeProfileId, state);
  }, [registry.activeProfileId, state]);

  // Clean up legacy single-profile key silently if unused? Better leave harmless or ignore.
  useEffect(() => {
    try {
      if (localStorage.getItem(LEGACY_STATE_KEY) && registry.profiles.length > 0) {
        localStorage.removeItem(LEGACY_STATE_KEY);
      }
    } catch {
      // ignore
    }
  }, [registry.profiles.length]);

  // Automatically materialize active recurring rules for the selected month
  useEffect(() => {
    if (!activeProfile || state.recurringRules.length === 0) return;
    setState((prev) => {
      const additions = materializeRecurringForMonth(
        selectedMonth,
        prev.expenses,
        prev.recurringRules
      );
      if (additions.length === 0) return prev;
      return {
        ...prev,
        expenses: [...additions, ...prev.expenses],
      };
    });
  }, [selectedMonth, activeProfile, state.recurringRules.length]);

  const createProfile = useCallback(
    (opts: {
      name: string;
      type: ProfileType;
      locale: AppSettings['locale'];
      currency: AppSettings['currency'];
      monthlyLimit: number;
      withDemoData: boolean;
    }) => {
      const id = `prof-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const newProfile: Profile = {
        id,
        name: opts.name.trim(),
        type: opts.type,
        createdAt: new Date().toISOString(),
      };
      const prefersDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const newData: PersistedState = {
        settings: {
          ...DEFAULT_SETTINGS,
          locale: opts.locale,
          currency: opts.currency,
          theme: registry.activeProfileId ? state.settings.theme : prefersDark ? 'dark' : 'light',
          monthlyLimit: opts.monthlyLimit,
          onboarded: true,
        },
        categories: ALL_DEFAULT_CATEGORIES,
        expenses: opts.withDemoData ? buildSeedExpenses() : [],
        recurringRules: opts.withDemoData ? DEFAULT_RECURRING_RULES : [],
      };
      saveProfileData(id, newData);
      setRegistry((prev) => ({
        profiles: [...prev.profiles, newProfile],
        activeProfileId: id,
      }));
      setState(newData);
      setSelectedMonth(getMonthKey(new Date()));
    },
    [registry.activeProfileId, state.settings.theme]
  );

  const switchProfile = useCallback((profileId: string) => {
    setRegistry((prev) => {
      if (!prev.profiles.some((p) => p.id === profileId)) return prev;
      // Save current state explicitly before swapping
      if (prev.activeProfileId) {
        saveProfileData(prev.activeProfileId, state);
      }
      return { ...prev, activeProfileId: profileId };
    });
    setState(loadProfileData(profileId));
    setSelectedMonth(getMonthKey(new Date()));
  }, [state]);

  const deleteProfile = useCallback((profileId: string) => {
    try {
      localStorage.removeItem(profileDataKey(profileId));
    } catch {
      // ignore
    }
    setRegistry((prev) => {
      const nextProfiles = prev.profiles.filter((p) => p.id !== profileId);
      const nextActive =
        prev.activeProfileId === profileId
          ? nextProfiles[0]?.id ?? null
          : prev.activeProfileId;
      setState(loadProfileData(nextActive));
      return {
        profiles: nextProfiles,
        activeProfileId: nextActive,
      };
    });
    setSelectedMonth(getMonthKey(new Date()));
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const addExpense = useCallback(
    (input: Omit<Expense, 'id' | 'createdAt'>, repeatMonthly: boolean) => {
      const nowIso = new Date().toISOString();
      const id = `exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const kind = input.kind ?? 'expense';
      setState((prev) => {
        let ruleId: string | undefined = input.recurringRuleId;
        let nextRules = prev.recurringRules;
        if (repeatMonthly && !ruleId) {
          ruleId = `rec-${Date.now()}`;
          const dayOfMonth = Number(input.date.split('-')[2]) || 1;
          const newRule: RecurringRule = {
            id: ruleId,
            amount: input.amount,
            categoryId: input.categoryId,
            dayOfMonth,
            note: input.note,
            avoidable: input.avoidable,
            kind,
            active: true,
            createdAt: nowIso,
          };
          nextRules = [...prev.recurringRules, newRule];
        }
        const newExpense: Expense = {
          ...input,
          kind,
          paid: kind === 'expense' ? input.paid ?? true : true,
          id,
          recurringRuleId: ruleId,
          createdAt: nowIso,
        };
        if (kind === 'expense' && newExpense.paid === false) {
          void scheduleBillReminder(
            newExpense,
            prev.settings.locale,
            prev.settings.currency
          );
        }
        return {
          ...prev,
          expenses: [newExpense, ...prev.expenses],
          recurringRules: nextRules,
        };
      });
    },
    []
  );

  const updateExpense = useCallback((id: string, patch: Partial<Expense>) => {
    setState((prev) => {
      const nextExpenses = prev.expenses.map((e) => {
        if (e.id !== id) return e;
        const updated: Expense = { ...e, ...patch };
        if ((updated.kind ?? 'expense') === 'expense' && updated.paid === false) {
          void scheduleBillReminder(
            updated,
            prev.settings.locale,
            prev.settings.currency
          );
        } else {
          void cancelBillReminder(id);
        }
        return updated;
      });
      return { ...prev, expenses: nextExpenses };
    });
  }, []);

  const toggleExpensePaid = useCallback((id: string) => {
    setState((prev) => {
      const nextExpenses = prev.expenses.map((e) => {
        if (e.id !== id) return e;
        const nextPaid = !(e.paid ?? true);
        const updated: Expense = { ...e, paid: nextPaid };
        if (nextPaid) {
          void cancelBillReminder(id);
        } else {
          void scheduleBillReminder(
            updated,
            prev.settings.locale,
            prev.settings.currency
          );
        }
        return updated;
      });
      return { ...prev, expenses: nextExpenses };
    });
  }, []);

  const deleteExpense = useCallback((id: string) => {
    void cancelBillReminder(id);
    setState((prev) => ({
      ...prev,
      expenses: prev.expenses.filter((e) => e.id !== id),
    }));
  }, []);

  const toggleRecurringRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.map((r) =>
        r.id === id ? { ...r, active: !r.active } : r
      ),
    }));
  }, []);

  const deleteRecurringRule = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      recurringRules: prev.recurringRules.filter((r) => r.id !== id),
    }));
  }, []);

  const updateCategory = useCallback((id: string, patch: Partial<Category>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const getRecentNotesForCategory = useCallback(
    (categoryId: string): string[] => {
      const cat = state.categories.find((c) => c.id === categoryId);
      const seen = new Set<string>();
      const notes: string[] = [];

      const sorted = [...state.expenses]
        .filter((e) => e.categoryId === categoryId && e.note.trim().length > 0)
        .sort((a, b) => b.date.localeCompare(a.date));

      for (const e of sorted) {
        const clean = e.note.trim();
        const key = clean.toLowerCase();
        if (!seen.has(key)) {
          seen.add(key);
          notes.push(clean);
        }
        if (notes.length >= 4) break;
      }

      if (notes.length < 4 && cat) {
        const defaults =
          state.settings.locale === 'pt-BR'
            ? cat.defaultNotesPt
            : cat.defaultNotesEn;
        for (const d of defaults) {
          if (!seen.has(d.toLowerCase())) {
            seen.add(d.toLowerCase());
            notes.push(d);
          }
          if (notes.length >= 4) break;
        }
      }
      return notes;
    },
    [state.categories, state.expenses, state.settings.locale]
  );

  const exportCsv = useCallback(() => {
    const header = ['date', 'type', 'category', 'note', 'amount', 'avoidable', 'recurring'];
    const catMap = new Map(state.categories.map((c) => [c.id, c]));
    const rows = [...state.expenses]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => {
        const cat = catMap.get(e.categoryId);
        const catName = cat
          ? state.settings.locale === 'pt-BR'
            ? cat.namePt
            : cat.nameEn
          : e.categoryId;
        const safeNote = `"${(e.note || '').replace(/"/g, '""')}"`;
        return [
          e.date,
          e.kind ?? 'expense',
          `"${catName}"`,
          safeNote,
          e.amount.toFixed(2),
          e.avoidable ? 'yes' : 'no',
          e.recurringRuleId ? 'yes' : 'no',
        ].join(',');
      });
    const csv = [header.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (activeProfile?.name || 'econiq').toLowerCase().replace(/\s+/g, '-');
    a.download = `econiq-${slug}-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state.categories, state.expenses, state.settings.locale, selectedMonth, activeProfile?.name]);

  const exportJsonBackup = useCallback(() => {
    const payload = JSON.stringify({ profile: activeProfile, ...state }, null, 2);
    const blob = new Blob([payload], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = (activeProfile?.name || 'econiq').toLowerCase().replace(/\s+/g, '-');
    a.download = `econiq-backup-${slug}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, [state, activeProfile]);

  const importJsonBackup = useCallback((jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
      if (!parsed || !Array.isArray(parsed.expenses) || !parsed.settings) {
        return false;
      }
      setState({
        settings: { ...DEFAULT_SETTINGS, ...parsed.settings, onboarded: true },
        categories: mergeWithDefaultCategories(parsed.categories),
        expenses: parsed.expenses,
        recurringRules: Array.isArray(parsed.recurringRules)
          ? parsed.recurringRules
          : [],
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetDemoData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      categories: mergeWithDefaultCategories(ALL_DEFAULT_CATEGORIES),
      expenses: buildSeedExpenses(),
      recurringRules: DEFAULT_RECURRING_RULES,
      settings: {
        ...prev.settings,
        monthlyLimit: 4500,
        onboarded: true,
      },
    }));
    setSelectedMonth(getMonthKey(new Date()));
  }, []);

  const clearAllData = useCallback(() => {
    setState((prev) => ({
      ...prev,
      expenses: [],
      recurringRules: [],
    }));
  }, []);

  return {
    profiles: registry.profiles,
    activeProfile,
    createProfile,
    switchProfile,
    deleteProfile,
    settings: state.settings,
    categories: state.categories,
    expenses: state.expenses,
    recurringRules: state.recurringRules,
    selectedMonth,
    setSelectedMonth,
    updateSettings,
    addExpense,
    updateExpense,
    toggleExpensePaid,
    deleteExpense,
    toggleRecurringRule,
    deleteRecurringRule,
    updateCategory,
    getRecentNotesForCategory,
    exportCsv,
    exportJsonBackup,
    importJsonBackup,
    resetDemoData,
    clearAllData,
  };
}
