import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.newsbanao.proclone',
  appName: 'News Banao Pro',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#090d16',
  },
  server: {
    androidScheme: 'https',
  },
};

export default config;
