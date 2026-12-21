import { Building2, Check, Plus, Trash2, User, X } from 'lucide-react';
import { STRINGS } from '../lib/i18n';
import type { Locale, Profile } from '../types/finance';

interface ProfileSwitcherModalProps {
  open: boolean;
  locale: Locale;
  profiles: Profile[];
  activeProfileId: string | null;
  onClose: () => void;
  onSelectProfile: (id: string) => void;
  onCreateNew: () => void;
  onDeleteProfile: (id: string) => void;
}

export function ProfileSwitcherModal({
  open,
  locale,
  profiles,
  activeProfileId,
  onClose,
  onSelectProfile,
  onCreateNew,
  onDeleteProfile,
}: ProfileSwitcherModalProps) {
  if (!open) return null;
  const t = STRINGS[locale];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-label={t.profilesTitle}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t.close}
        className="absolute inset-0 bg-black/50 backdrop-blur-[2px] cursor-pointer"
      />

      <div
        className="relative w-full max-w-[480px] rounded-t-[28px] px-5 pt-4 pb-6 pb-safe animate-slide-up space-y-4"
        style={{
          backgroundColor: 'var(--surface-elevated)',
          boxShadow: 'var(--shadow-sheet)',
        }}
      >
        <div className="w-10 h-1 rounded-full mx-auto opacity-30 bg-[var(--text-secondary)]" />

        <div className="flex items-center justify-between">
          <h2 className="font-display text-[19px] font-semibold text-[var(--text)]">
            {t.profilesTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="p-2 rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg)] cursor-pointer"
          >
            <X size={20} />
          </button>
        </div>

        <div className="space-y-2 max-h-[50dvh] overflow-y-auto">
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfileId;
            const isBusiness = profile.type === 'business';
            return (
              <div
                key={profile.id}
                className="p-3 rounded-2xl border flex items-center justify-between gap-2 transition-all"
                style={{
                  backgroundColor: isActive
                    ? 'var(--primary-soft)'
                    : 'var(--bg)',
                  borderColor: isActive ? 'var(--primary)' : 'var(--outline)',
                }}
              >
                <button
                  type="button"
                  id={`profile-item-${profile.id}`}
                  onClick={() => {
                    onSelectProfile(profile.id);
                    onClose();
                  }}
                  className="flex-1 flex items-center gap-3 text-left min-w-0 cursor-pointer"
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isActive
                        ? 'var(--primary)'
                        : 'var(--surface)',
                      color: isActive
                        ? 'var(--on-primary)'
                        : 'var(--text-secondary)',
                    }}
                  >
                    {isBusiness ? <Building2 size={19} /> : <User size={19} />}
                  </div>
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-[var(--text)] truncate flex items-center gap-1.5">
                      <span className="truncate">{profile.name}</span>
                      {isActive && (
                        <Check size={14} className="text-[var(--primary)] shrink-0" />
                      )}
                    </div>
                    <div className="text-[11.5px] text-[var(--text-secondary)]">
                      {isBusiness ? t.profileBusiness : t.profilePersonal}
                      {isActive ? ` • ${t.activeTag}` : ''}
                    </div>
                  </div>
                </button>

                {profiles.length > 1 && (
                  <button
                    type="button"
                    aria-label={t.delete}
                    onClick={() => {
                      if (window.confirm(t.confirmDeleteProfile)) {
                        onDeleteProfile(profile.id);
                      }
                    }}
                    className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--alert)] hover:bg-[var(--alert-soft)] cursor-pointer shrink-0"
                  >
                    <Trash2 size={15} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="button"
          id="profile-add-new"
          onClick={() => {
            onClose();
            onCreateNew();
          }}
          className="w-full py-3.5 px-4 rounded-2xl font-semibold text-[14px] flex items-center justify-center gap-2 cursor-pointer shadow-sm"
          style={{
            backgroundColor: 'var(--primary)',
            color: 'var(--on-primary)',
          }}
        >
          <Plus size={18} />
          <span>{t.newProfile}</span>
        </button>
      </div>
    </div>
  );
}
