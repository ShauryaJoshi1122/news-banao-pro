import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.newsbanao.proclone',
  appName: 'Samachar Banao',
  webDir: 'dist',
  android: {
    allowMixedContent: true,
    backgroundColor: '#040a14',
  },
  server: {
    androidScheme: 'https',
    allowNavigation: ['shauryajoshi1122.github.io'],
  },
};

export default config;
