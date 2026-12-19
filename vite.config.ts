import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const BUILD_ID = new Date().toISOString();

function writeVersionManifest(): Plugin {
  return {
    name: 'write-version-manifest',
    writeBundle(options) {
      const outDir = options.dir || path.resolve(process.cwd(), 'dist');
      const versionPayload = {
        appName: 'Samachar Banao',
        buildId: BUILD_ID,
        liveUrl: 'https://shauryajoshi1122.github.io/news-banao-pro/',
        templatesFeedUrl:
          'https://raw.githubusercontent.com/ShauryaJoshi1122/news-banao-pro/main/public/templates-feed.json',
      };
      fs.writeFileSync(
        path.join(outDir, 'version.json'),
        JSON.stringify(versionPayload, null, 2)
      );
    },
  };
}

export default defineConfig({
  base: './',
  define: {
    __APP_BUILD_ID__: JSON.stringify(BUILD_ID),
  },
  plugins: [react(), writeVersionManifest()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('lucide-react')) return 'vendor-icons';
            return 'vendor-react';
          }
          if (id.includes('/src/templates/')) return 'studio-templates';
          return undefined;
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
});
