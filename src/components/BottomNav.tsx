import { BarChart3, LayoutGrid, Plus, ReceiptText, Settings } from 'lucide-react';
import { STRINGS } from '../lib/i18n';
import type { Locale, TabId } from '../types/finance';

interface BottomNavProps {
  activeTab: TabId;
  locale: Locale;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
  onOpenSettings: () => void;
}

export function BottomNav({
  activeTab,
  locale,
  onSelectTab,
  onOpenQuickAdd,
  onOpenSettings,
}: BottomNavProps) {
  const t = STRINGS[locale];

  const tabClass = (id: TabId) =>
    activeTab === id
      ? 'text-[var(--primary)] font-semibold'
      : 'text-[var(--text-secondary)] font-medium';

  return (
    <nav
      aria-label="Primary navigation"
      className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[480px] z-30 border-t pb-safe"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--outline)',
      }}
    >
      <div className="grid grid-cols-5 items-center h-[64px] px-1">
        {/* Tab 1: Overview */}
        <button
          type="button"
          id="nav-tab-overview"
          onClick={() => onSelectTab('overview')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${tabClass(
            'overview'
          )}`}
        >
          <LayoutGrid size={21} strokeWidth={activeTab === 'overview' ? 2.4 : 1.9} />
          <span className="text-[11px] leading-[14px]">{t.tabOverview}</span>
        </button>

        {/* Tab 2: Analytics */}
        <button
          type="button"
          id="nav-tab-analytics"
          onClick={() => onSelectTab('analytics')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${tabClass(
            'analytics'
          )}`}
        >
          <BarChart3 size={21} strokeWidth={activeTab === 'analytics' ? 2.4 : 1.9} />
          <span className="text-[11px] leading-[14px]">{t.tabAnalytics}</span>
        </button>

        {/* Center Floating + Button */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            id="nav-quick-add"
            onClick={onOpenQuickAdd}
            aria-label={t.addExpense}
            className="-mt-7 w-[58px] h-[58px] rounded-full flex items-center justify-center shadow-lg active:scale-95 transition-transform cursor-pointer border-4"
            style={{
              backgroundColor: 'var(--primary)',
              color: 'var(--on-primary)',
              borderColor: 'var(--bg)',
            }}
          >
            <Plus size={28} strokeWidth={2.7} />
          </button>
        </div>

        {/* Tab 3: History */}
        <button
          type="button"
          id="nav-tab-history"
          onClick={() => onSelectTab('history')}
          className={`flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer ${tabClass(
            'history'
          )}`}
        >
          <ReceiptText size={21} strokeWidth={activeTab === 'history' ? 2.4 : 1.9} />
          <span className="text-[11px] leading-[14px]">{t.tabHistory}</span>
        </button>

        {/* Quick Settings shortcut to keep the central + perfectly symmetrical */}
        <button
          type="button"
          id="nav-open-settings"
          onClick={onOpenSettings}
          aria-label={t.settingsTitle}
          className="flex flex-col items-center justify-center gap-1 py-1.5 rounded-xl transition-colors cursor-pointer text-[var(--text-secondary)] font-medium hover:text-[var(--text)]"
        >
          <Settings size={20} strokeWidth={1.9} />
          <span className="text-[11px] leading-[14px]">{t.settingsTitle}</span>
        </button>
      </div>
    </nav>
  );
}
