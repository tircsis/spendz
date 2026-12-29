import { useCallback, useEffect, useState } from 'react';
import {
  ALL_DEFAULT_CATEGORIES,
  buildSeedExpenses,
  DEFAULT_RECURRING_RULES,
  DEFAULT_SETTINGS,
} from '../data/defaults';
import { exportTextFile, type FileExportResult } from '../lib/fileBackup';
import {
  detectInitialLocale,
  getCategoryName,
  getDaysInMonth,
  getMonthKey,
  isRtlLocale,
  setCurrencyPrivacyMask,
  shiftMonth,
  STRINGS,
  toDateStr,
} from '../lib/i18n';
import {
  cancelBillReminder,
  cancelDailyReminder,
  scheduleBillReminder,
  scheduleDailyReminder,
} from '../lib/notifications';
import { materializeRecurringForMonth } from '../lib/recurringEngine';
import type { ImportedTransaction } from '../lib/statementImporter';
import { getV11Strings } from '../lib/v11Strings';
import type {
  AppSettings,
  Category,
  Expense,
  Profile,
  ProfileType,
  RecurringRule,
  SavingsGoal,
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
  goals: SavingsGoal[];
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
    goals: [],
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
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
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

  // Apply privacy mask synchronously during render so every formatCurrency reflects current toggle immediately
  setCurrencyPrivacyMask(Boolean(state.settings.privacyMode));

  const activeProfile =
    registry.profiles.find((p) => p.id === registry.activeProfileId) ?? null;

  // Sync theme, language, RTL direction & title to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', state.settings.theme);
    document.documentElement.lang = state.settings.locale;
    document.documentElement.dir = isRtlLocale(state.settings.locale) ? 'rtl' : 'ltr';
    document.title = STRINGS[state.settings.locale].appTitle;
  }, [state.settings.theme, state.settings.locale]);

  // Sync daily local reminder alarm
  useEffect(() => {
    if (!activeProfile) return;
    if (state.settings.dailyReminderEnabled) {
      const [hStr, mStr] = (state.settings.dailyReminderTime || '20:00').split(':');
      const hour = Math.max(0, Math.min(23, Number(hStr) || 20));
      const minute = Math.max(0, Math.min(59, Number(mStr) || 0));
      const v11 = getV11Strings(state.settings.locale);
      void scheduleDailyReminder(hour, minute, v11.dailyNotifTitle, v11.dailyNotifBody);
    } else {
      void cancelDailyReminder();
    }
  }, [
    activeProfile,
    state.settings.dailyReminderEnabled,
    state.settings.dailyReminderTime,
    state.settings.locale,
  ]);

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
        goals: [],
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
    (
      input: Omit<Expense, 'id' | 'createdAt'>,
      repeatMonthly: boolean,
      installmentsCount = 1,
      repeatCount?: number
    ) => {
      const nowIso = new Date().toISOString();
      const baseTs = Date.now();
      const todayStr = toDateStr(new Date());
      const kind = input.kind ?? 'expense';
      const count =
        kind === 'expense' && installmentsCount > 1
          ? Math.min(48, Math.floor(installmentsCount))
          : 1;

      setState((prev) => {
        if (count > 1) {
          const groupId = `inst-${baseTs}-${Math.random().toString(36).slice(2, 6)}`;
          const [yStr, mStr, dStr] = input.date.split('-');
          const baseMonth = `${yStr}-${mStr}`;
          const baseDay = Number(dStr) || 1;
          const baseAmount = Math.floor((input.amount / count) * 100) / 100;
          const remainder = Math.round((input.amount - baseAmount * count) * 100) / 100;
          const created: Expense[] = [];

          for (let i = 0; i < count; i += 1) {
            const targetMonth = shiftMonth(baseMonth, i);
            const clampedDay = Math.min(baseDay, getDaysInMonth(targetMonth));
            const date = `${targetMonth}-${String(clampedDay).padStart(2, '0')}`;
            const amt =
              i === count - 1
                ? Math.round((baseAmount + remainder) * 100) / 100
                : baseAmount;
            const entry: Expense = {
              ...input,
              id: `exp-${baseTs}-${i}-${Math.random().toString(36).slice(2, 5)}`,
              amount: amt,
              date,
              kind: 'expense',
              paid: i === 0 ? (input.paid ?? true) : false,
              installmentGroupId: groupId,
              installmentIndex: i + 1,
              installmentTotal: count,
              createdAt: nowIso,
            };
            created.push(entry);
            if (entry.paid === false) {
              void scheduleBillReminder(
                entry,
                prev.settings.locale,
                prev.settings.currency
              );
            }
          }

          return {
            ...prev,
            expenses: [...created, ...prev.expenses],
          };
        }

        const id = `exp-${baseTs}-${Math.random().toString(36).slice(2, 6)}`;
        const [yStr, mStr, dStr] = input.date.split('-');
        const startMonthKey = `${yStr}-${mStr}`;
        const dayOfMonth = Number(dStr) || 1;
        const normalizedRepeatCount =
          repeatMonthly && repeatCount && Number.isFinite(repeatCount) && repeatCount >= 2
            ? Math.min(120, Math.floor(repeatCount))
            : undefined;

        let ruleId: string | undefined = input.recurringRuleId;
        let nextRules = prev.recurringRules;
        const createdEntries: Expense[] = [];

        if (repeatMonthly && !ruleId) {
          ruleId = `rec-${baseTs}`;
          const newRule: RecurringRule = {
            id: ruleId,
            amount: input.amount,
            categoryId: input.categoryId,
            dayOfMonth,
            note: input.note,
            avoidable: input.avoidable,
            kind,
            paymentMethod: input.paymentMethod,
            active: true,
            startMonthKey,
            repeatCount: normalizedRepeatCount,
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
        createdEntries.push(newExpense);
        if (kind === 'expense' && newExpense.paid === false) {
          void scheduleBillReminder(
            newExpense,
            prev.settings.locale,
            prev.settings.currency
          );
        }

        // If finite repeatCount >= 2, immediately materialize subsequent months (1 .. N-1)
        if (repeatMonthly && ruleId && normalizedRepeatCount && normalizedRepeatCount >= 2) {
          for (let i = 1; i < normalizedRepeatCount; i += 1) {
            const targetMonth = shiftMonth(startMonthKey, i);
            const clampedDay = Math.min(dayOfMonth, getDaysInMonth(targetMonth));
            const date = `${targetMonth}-${String(clampedDay).padStart(2, '0')}`;
            const futureEntry: Expense = {
              ...input,
              id: `rec-${ruleId}-${targetMonth}`,
              date,
              kind,
              paid: kind === 'expense' ? date <= todayStr : true,
              recurringRuleId: ruleId,
              createdAt: nowIso,
            };
            createdEntries.push(futureEntry);
            if (kind === 'expense' && futureEntry.paid === false) {
              void scheduleBillReminder(
                futureEntry,
                prev.settings.locale,
                prev.settings.currency
              );
            }
          }
        }

        return {
          ...prev,
          expenses: [...createdEntries, ...prev.expenses],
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

  const addCategory = useCallback((cat: Omit<Category, 'id'>) => {
    const id = `cat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      categories: [...prev.categories, { ...cat, id, custom: true }],
    }));
  }, []);

  const updateCategory = useCallback((id: string, patch: Partial<Category>) => {
    setState((prev) => ({
      ...prev,
      categories: prev.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  }, []);

  const deleteCategory = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.categories.find((c) => c.id === id);
      if (!target?.custom) return prev;
      return {
        ...prev,
        categories: prev.categories.filter((c) => c.id !== id),
      };
    });
  }, []);

  const addGoal = useCallback((goal: Omit<SavingsGoal, 'id' | 'createdAt'>) => {
    const id = `goal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setState((prev) => ({
      ...prev,
      goals: [
        ...prev.goals,
        { ...goal, id, createdAt: new Date().toISOString() },
      ],
    }));
  }, []);

  const updateGoal = useCallback((id: string, patch: Partial<SavingsGoal>) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  }, []);

  const contributeToGoal = useCallback((id: string, delta: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === id
          ? { ...g, currentAmount: Math.max(0, Math.round((g.currentAmount + delta) * 100) / 100) }
          : g
      ),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
    }));
  }, []);

  const importBankTransactions = useCallback(
    (items: ImportedTransaction[]): { imported: number; skipped: number } => {
      const existingKeys = new Set(
        state.expenses.map(
          (e) => `${e.date}|${e.amount.toFixed(2)}|${(e.note || '').trim().toLowerCase()}`
        )
      );
      const nowIso = new Date().toISOString();
      const baseTs = Date.now();
      const additions: Expense[] = [];
      let imported = 0;
      let skipped = 0;

      items.forEach((item, idx) => {
        const key = `${item.date}|${item.amount.toFixed(2)}|${(item.note || '').trim().toLowerCase()}`;
        if (existingKeys.has(key)) {
          skipped += 1;
          return;
        }
        existingKeys.add(key);
        imported += 1;
        additions.push({
          id: `imp-${baseTs}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
          amount: item.amount,
          categoryId: item.categoryId,
          date: item.date,
          note: item.note,
          avoidable: false,
          paid: true,
          kind: item.kind,
          paymentMethod: item.paymentMethod,
          createdAt: nowIso,
        });
      });

      if (additions.length > 0) {
        setState((prev) => ({
          ...prev,
          expenses: [...additions, ...prev.expenses],
        }));
      }
      return { imported, skipped };
    },
    [state.expenses]
  );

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

  const slugifyProfileName = (name: string | undefined): string => {
    const cleaned = (name || 'spendz')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
    return cleaned || 'spendz';
  };

  const exportCsv = useCallback(async (): Promise<FileExportResult> => {
    const header = [
      'date',
      'type',
      'category',
      'note',
      'amount',
      'paid',
      'avoidable',
      'recurring',
    ];
    const catMap = new Map(state.categories.map((c) => [c.id, c]));
    const rows = [...state.expenses]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((e) => {
        const cat = catMap.get(e.categoryId);
        const catName = cat
          ? getCategoryName(cat, state.settings.locale)
          : e.categoryId;
        const safeCat = `"${catName.replace(/"/g, '""')}"`;
        const safeNote = `"${(e.note || '').replace(/"/g, '""')}"`;
        const paidLabel =
          (e.kind ?? 'expense') === 'expense'
            ? (e.paid ?? true)
              ? 'yes'
              : 'no'
            : 'n/a';
        return [
          e.date,
          e.kind ?? 'expense',
          safeCat,
          safeNote,
          e.amount.toFixed(2),
          paidLabel,
          e.avoidable ? 'yes' : 'no',
          e.recurringRuleId ? 'yes' : 'no',
        ].join(',');
      });
    // Prepend UTF-8 BOM so Excel / Google Sheets preserve accents cleanly
    const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const slug = slugifyProfileName(activeProfile?.name);
    return exportTextFile({
      filename: `spendz-${slug}-${selectedMonth}.csv`,
      mimeType: 'text/csv;charset=utf-8',
      content: csv,
    });
  }, [
    state.categories,
    state.expenses,
    state.settings.locale,
    selectedMonth,
    activeProfile?.name,
  ]);

  const exportJsonBackup = useCallback(async (): Promise<FileExportResult> => {
    const profilesData: Record<string, PersistedState> = {};
    for (const profile of registry.profiles) {
      if (profile.id === registry.activeProfileId) {
        profilesData[profile.id] = state;
      } else {
        profilesData[profile.id] = loadProfileData(profile.id);
      }
    }

    const payload = JSON.stringify(
      {
        backupVersion: 2,
        exportedAt: new Date().toISOString(),
        // Top-level active profile fields kept for backward compatibility
        profile: activeProfile,
        ...state,
        // Full multi-profile snapshot
        allProfiles: registry.profiles,
        activeProfileId: registry.activeProfileId,
        profilesData,
      },
      null,
      2
    );

    const slug = slugifyProfileName(activeProfile?.name);
    return exportTextFile({
      filename: `spendz-backup-${slug}-${new Date().toISOString().slice(0, 10)}.json`,
      mimeType: 'application/json',
      content: payload,
    });
  }, [state, activeProfile, registry.profiles, registry.activeProfileId]);

  const importJsonBackup = useCallback(
    (jsonText: string): boolean => {
      try {
        const cleaned = jsonText.replace(/^\uFEFF/, '').trim();
        const parsed = JSON.parse(cleaned) as Partial<PersistedState> & {
          backupVersion?: number;
          allProfiles?: Profile[];
          activeProfileId?: string | null;
          profilesData?: Record<string, Partial<PersistedState>>;
        };
        if (!parsed || typeof parsed !== 'object') {
          return false;
        }

        const normalizeExpenses = (list: unknown[]): Expense[] =>
          list
            .filter(
              (item): item is Expense =>
                Boolean(item) &&
                typeof item === 'object' &&
                typeof (item as Expense).amount === 'number' &&
                typeof (item as Expense).date === 'string'
            )
            .map((e) => ({
              ...e,
              paid: e.paid ?? true,
              avoidable: Boolean(e.avoidable),
              note: typeof e.note === 'string' ? e.note : '',
            }));

        // Multi-profile v2 backup
        if (
          Array.isArray(parsed.allProfiles) &&
          parsed.allProfiles.length > 0 &&
          parsed.profilesData &&
          typeof parsed.profilesData === 'object'
        ) {
          const validProfiles = parsed.allProfiles.filter(
            (p): p is Profile =>
              Boolean(p) && typeof p.id === 'string' && typeof p.name === 'string'
          );
          if (validProfiles.length > 0) {
            const nextDataMap: Record<string, PersistedState> = {};
            for (const p of validProfiles) {
              const rawData = parsed.profilesData[p.id];
              const normalized: PersistedState = {
                settings: {
                  ...DEFAULT_SETTINGS,
                  ...(rawData?.settings ?? parsed.settings ?? state.settings),
                  onboarded: true,
                },
                categories: mergeWithDefaultCategories(
                  rawData?.categories ?? parsed.categories
                ),
                expenses: Array.isArray(rawData?.expenses)
                  ? normalizeExpenses(rawData.expenses)
                  : [],
                recurringRules: Array.isArray(rawData?.recurringRules)
                  ? rawData.recurringRules
                  : [],
                goals: Array.isArray(rawData?.goals) ? rawData.goals : [],
              };
              nextDataMap[p.id] = normalized;
              saveProfileData(p.id, normalized);
            }
            const nextActiveId =
              parsed.activeProfileId &&
              validProfiles.some((p) => p.id === parsed.activeProfileId)
                ? parsed.activeProfileId
                : validProfiles[0].id;
            setRegistry({
              profiles: validProfiles,
              activeProfileId: nextActiveId,
            });
            setState(nextDataMap[nextActiveId]);
            return true;
          }
        }

        // Legacy / single-profile backup
        if (!Array.isArray(parsed.expenses)) {
          return false;
        }
        const nextState: PersistedState = {
          settings: {
            ...DEFAULT_SETTINGS,
            ...(parsed.settings ?? state.settings),
            onboarded: true,
          },
          categories: mergeWithDefaultCategories(parsed.categories),
          expenses: normalizeExpenses(parsed.expenses),
          recurringRules: Array.isArray(parsed.recurringRules)
            ? parsed.recurringRules
            : [],
          goals: Array.isArray(parsed.goals) ? parsed.goals : [],
        };
        setState(nextState);
        if (registry.activeProfileId) {
          saveProfileData(registry.activeProfileId, nextState);
        }
        return true;
      } catch {
        return false;
      }
    },
    [state.settings, registry.activeProfileId]
  );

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
    goals: state.goals,
    selectedMonth,
    setSelectedMonth,
    updateSettings,
    addExpense,
    updateExpense,
    toggleExpensePaid,
    deleteExpense,
    toggleRecurringRule,
    deleteRecurringRule,
    addCategory,
    updateCategory,
    deleteCategory,
    addGoal,
    updateGoal,
    contributeToGoal,
    deleteGoal,
    importBankTransactions,
    getRecentNotesForCategory,
    exportCsv,
    exportJsonBackup,
    importJsonBackup,
    resetDemoData,
    clearAllData,
  };
}
