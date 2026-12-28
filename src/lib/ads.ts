import { Capacitor, registerPlugin } from '@capacitor/core';

interface SpendZAdsPlugin {
  initialize(opts: {
    bannerAdUnitId: string;
    interstitialAdUnitId: string;
  }): Promise<{ initialized: boolean; liveSdk: boolean }>;
  showBanner(opts: { position: 'bottom' }): Promise<{ shown: boolean; liveSdk: boolean }>;
  hideBanner(): Promise<void>;
  showInterstitial(): Promise<{ shown: boolean; liveSdk: boolean }>;
}

const SpendZAds = registerPlugin<SpendZAdsPlugin>('SpendZAds');

/**
 * Google AdMob configuration.
 * Uses official Google test Ad Unit IDs by default.
 * Override via Vite env vars (.env) before building production releases:
 *   VITE_ADS_ENABLED=true
 *   VITE_ADMOB_BANNER_ID=ca-app-pub-XXXX/YYYY
 *   VITE_ADMOB_INTERSTITIAL_ID=ca-app-pub-XXXX/ZZZZ
 */
export const AD_CONFIG = {
  enabled: import.meta.env.VITE_ADS_ENABLED === 'true',
  bannerAdUnitId:
    import.meta.env.VITE_ADMOB_BANNER_ID ||
    'ca-app-pub-3940256099942544/6300978111', // Official Google Test Banner ID
  interstitialAdUnitId:
    import.meta.env.VITE_ADMOB_INTERSTITIAL_ID ||
    'ca-app-pub-3940256099942544/1033173712', // Official Google Test Interstitial ID
  interstitialFrequency: 5, // Show at most once every 5 saved entries
};

const SAVE_COUNT_KEY = 'spendz_ad_save_count';
let initialized = false;

export async function initAds(): Promise<void> {
  if (initialized || !AD_CONFIG.enabled) return;
  initialized = true;
  if (!Capacitor.isNativePlatform()) return;
  try {
    await SpendZAds.initialize({
      bannerAdUnitId: AD_CONFIG.bannerAdUnitId,
      interstitialAdUnitId: AD_CONFIG.interstitialAdUnitId,
    });
    await SpendZAds.showBanner({ position: 'bottom' });
  } catch {
    // Never interrupt app usage if ads fail to load
  }
}

export async function trackExpenseSavedForAd(): Promise<void> {
  if (!AD_CONFIG.enabled) return;
  try {
    const prev = Number(localStorage.getItem(SAVE_COUNT_KEY) || '0');
    const next = prev + 1;
    localStorage.setItem(SAVE_COUNT_KEY, String(next));
    if (next % AD_CONFIG.interstitialFrequency === 0 && Capacitor.isNativePlatform()) {
      await SpendZAds.showInterstitial();
    }
  } catch {
    // Ignore storage/ad errors
  }
}
