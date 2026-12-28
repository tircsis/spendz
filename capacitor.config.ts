import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.spendz.app',
  appName: 'SpendZ',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
