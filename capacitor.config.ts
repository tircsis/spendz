import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tircsis.spendz',
  appName: 'SpendZ',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
