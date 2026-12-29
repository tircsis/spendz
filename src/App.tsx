import { useEffect, useState } from 'react';
import { AdBannerSlot } from './components/AdBannerSlot';
import { AnalyticsTab } from './components/AnalyticsTab';
import { AppLockScreen } from './components/AppLockScreen';
import { BottomNav } from './components/BottomNav';
import { CategoryManagerModal } from './components/CategoryManagerModal';
import { GoalsModal } from './components/GoalsModal';
import { HistoryTab } from './components/HistoryTab';
import { OnboardingScreen } from './components/OnboardingScreen';
import { OverviewTab } from './components/OverviewTab';
import { ProfileSwitcherModal } from './components/ProfileSwitcherModal';
import { QuickEntrySheet } from './components/QuickEntrySheet';
import { ReportBuilderModal } from './components/ReportBuilderModal';
import { SettingsModal } from './components/SettingsModal';
import { initAds, trackExpenseSavedForAd } from './lib/ads';
import { useFinanceStore } from './store/useFinanceStore';
import type { Expense, TabId } from './types/finance';

export function App() {
  const store = useFinanceStore();
  const [activeTab, setActiveTab] = useState<TabId>('overview');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profilesOpen, setProfilesOpen] = useState(false);
  const [goalsOpen, setGoalsOpen] = useState(false);
  const [catManagerOpen, setCatManagerOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [creatingProfile, setCreatingProfile] = useState(false);
  const [inspectCatId, setInspectCatId] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    void initAds();
  }, []);

  const isLocked =
    !unlocked &&
    Boolean(store.activeProfile) &&
    Boolean(store.settings.appLockEnabled) &&
    Boolean(store.settings.appLockPin && store.settings.appLockPin.length === 4);

  if (isLocked) {
    return (
      <AppLockScreen
        locale={store.settings.locale}
        expectedPin={store.settings.appLockPin!}
        allowBiometric={Boolean(store.settings.appLockUseDeviceBiometric)}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  if (!store.activeProfile || creatingProfile) {
    return (
      <OnboardingScreen
        initialLocale={store.settings.locale}
        initialCurrency={store.settings.currency}
        onComplete={(opts) => {
          store.createProfile(opts);
          setCreatingProfile(false);
          setActiveTab('overview');
          window.scrollTo({ top: 0 });
        }}
        onCancel={
          store.activeProfile ? () => setCreatingProfile(false) : undefined
        }
      />
    );
  }

  const openQuickAdd = () => {
    setEditingExpense(null);
    setSheetOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setSheetOpen(true);
  };

  const handleSaveEntry = (
    data: Omit<Expense, 'id' | 'createdAt'>,
    repeatMonthly: boolean,
    editId?: string,
    installmentsCount = 1,
    repeatCount?: number
  ) => {
    if (editId) {
      store.updateExpense(editId, data);
    } else {
      store.addExpense(data, repeatMonthly, installmentsCount, repeatCount);
      void trackExpenseSavedForAd();
    }
  };

  const handleInspectCategory = (categoryId: string) => {
    setInspectCatId(categoryId);
    setActiveTab('analytics');
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="econiq-shell">
      <main className="flex-1">
        {activeTab === 'overview' && (
          <OverviewTab
            locale={store.settings.locale}
            currency={store.settings.currency}
            theme={store.settings.theme}
            monthlyLimit={store.settings.monthlyLimit}
            privacyMode={Boolean(store.settings.privacyMode)}
            selectedMonth={store.selectedMonth}
            activeProfile={store.activeProfile}
            categories={store.categories}
            expenses={store.expenses}
            goals={store.goals}
            onChangeMonth={store.setSelectedMonth}
            onToggleTheme={() =>
              store.updateSettings({
                theme: store.settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            onTogglePrivacy={() =>
              store.updateSettings({
                privacyMode: !store.settings.privacyMode,
              })
            }
            onOpenGoals={() => setGoalsOpen(true)}
            onSeeAll={() => {
              setActiveTab('history');
              window.scrollTo({ top: 0 });
            }}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenProfiles={() => setProfilesOpen(true)}
            onEditExpense={openEditExpense}
            onTogglePaid={store.toggleExpensePaid}
            onInspectCategory={handleInspectCategory}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab
            locale={store.settings.locale}
            currency={store.settings.currency}
            theme={store.settings.theme}
            monthlyLimit={store.settings.monthlyLimit}
            selectedMonth={store.selectedMonth}
            activeProfile={store.activeProfile}
            categories={store.categories}
            expenses={store.expenses}
            goals={store.goals}
            initialCategoryId={inspectCatId}
            onChangeMonth={store.setSelectedMonth}
            onEditExpense={openEditExpense}
            onOpenCategoryManager={() => setCatManagerOpen(true)}
            onOpenReport={() => setReportOpen(true)}
          />
        )}

        {activeTab === 'history' && (
          <HistoryTab
            locale={store.settings.locale}
            currency={store.settings.currency}
            theme={store.settings.theme}
            selectedMonth={store.selectedMonth}
            categories={store.categories}
            expenses={store.expenses}
            onChangeMonth={store.setSelectedMonth}
            onEditExpense={openEditExpense}
            onTogglePaid={store.toggleExpensePaid}
            onDeleteExpense={store.deleteExpense}
            onOpenSettings={() => setSettingsOpen(true)}
            onOpenReport={() => setReportOpen(true)}
          />
        )}
      </main>

      <AdBannerSlot />

      <BottomNav
        activeTab={activeTab}
        locale={store.settings.locale}
        onSelectTab={(tab) => {
          if (tab !== 'analytics') setInspectCatId(null);
          setActiveTab(tab);
          window.scrollTo({ top: 0 });
        }}
        onOpenQuickAdd={openQuickAdd}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <QuickEntrySheet
        open={sheetOpen}
        locale={store.settings.locale}
        currency={store.settings.currency}
        theme={store.settings.theme}
        selectedMonth={store.selectedMonth}
        categories={store.categories}
        editingExpense={editingExpense}
        getRecentNotes={store.getRecentNotesForCategory}
        onClose={() => setSheetOpen(false)}
        onSave={handleSaveEntry}
        onDelete={store.deleteExpense}
      />

      <ProfileSwitcherModal
        open={profilesOpen}
        locale={store.settings.locale}
        profiles={store.profiles}
        activeProfileId={store.activeProfile.id}
        onClose={() => setProfilesOpen(false)}
        onSelectProfile={(id) => {
          store.switchProfile(id);
          setActiveTab('overview');
          window.scrollTo({ top: 0 });
        }}
        onCreateNew={() => setCreatingProfile(true)}
        onDeleteProfile={store.deleteProfile}
      />

      <GoalsModal
        open={goalsOpen}
        locale={store.settings.locale}
        currency={store.settings.currency}
        goals={store.goals}
        onClose={() => setGoalsOpen(false)}
        onAddGoal={store.addGoal}
        onContributeGoal={store.contributeToGoal}
        onDeleteGoal={store.deleteGoal}
      />

      <CategoryManagerModal
        open={catManagerOpen}
        locale={store.settings.locale}
        currency={store.settings.currency}
        categories={store.categories}
        onClose={() => setCatManagerOpen(false)}
        onAddCategory={store.addCategory}
        onUpdateCategory={store.updateCategory}
        onDeleteCategory={store.deleteCategory}
      />

      <ReportBuilderModal
        open={reportOpen}
        profile={store.activeProfile}
        locale={store.settings.locale}
        currency={store.settings.currency}
        monthlyLimit={store.settings.monthlyLimit}
        initialMonthKey={store.selectedMonth}
        categories={store.categories}
        expenses={store.expenses}
        onClose={() => setReportOpen(false)}
      />

      <SettingsModal
        open={settingsOpen}
        activeProfile={store.activeProfile}
        settings={store.settings}
        categories={store.categories}
        expenses={store.expenses}
        recurringRules={store.recurringRules}
        onClose={() => setSettingsOpen(false)}
        onOpenProfiles={() => {
          setSettingsOpen(false);
          setProfilesOpen(true);
        }}
        onOpenCategoryManager={() => {
          setSettingsOpen(false);
          setCatManagerOpen(true);
        }}
        onOpenReport={() => {
          setSettingsOpen(false);
          setReportOpen(true);
        }}
        onUpdateSettings={(patch) => {
          if (patch.appLockEnabled !== undefined || patch.appLockPin !== undefined) {
            setUnlocked(true);
          }
          store.updateSettings(patch);
        }}
        onUpdateCategory={store.updateCategory}
        onToggleRecurringRule={store.toggleRecurringRule}
        onDeleteRecurringRule={store.deleteRecurringRule}
        onExportCsv={store.exportCsv}
        onExportJson={store.exportJsonBackup}
        onImportJson={store.importJsonBackup}
        onImportStatement={store.importBankTransactions}
        onResetDemo={store.resetDemoData}
        onClearAll={store.clearAllData}
      />
    </div>
  );
}

export default App;
