import { AD_CONFIG } from '../lib/ads';

/**
 * Non-intrusive bottom ad slot rendered above BottomNav only when
 * VITE_ADS_ENABLED=true. Keeps the MVP UI completely clean by default.
 */
export function AdBannerSlot() {
  if (!AD_CONFIG.enabled) return null;

  return (
    <div
      id="spendz-ad-banner"
      aria-label="Advertisement"
      className="fixed bottom-[64px] left-1/2 -translate-x-1/2 w-full max-w-[480px] h-[50px] z-20 border-t flex items-center justify-center text-[11px] font-medium"
      style={{
        backgroundColor: 'var(--surface)',
        borderColor: 'var(--outline)',
        color: 'var(--text-secondary)',
      }}
    >
      <span>Ad space • {AD_CONFIG.bannerAdUnitId.slice(-10)}</span>
    </div>
  );
}
