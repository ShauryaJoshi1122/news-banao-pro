import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.newsbanao.proclone',
  appName: 'News Banao Pro',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#fdf8f9',
  },
  server: {
    androidScheme: 'https',
    allowNavigation: ['shauryajoshi1122.github.io'],
  },
};

export default config;
