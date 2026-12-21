import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.econiq.app',
  appName: 'Econiq',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
};

export default config;
