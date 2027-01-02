import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

function freeCityDevApi(): Plugin {
  return {
    name: 'freecity-dev-api',
    apply: 'serve',
    async configureServer(server) {
      // Unit tests must not open the player's database or create a session secret.
      if (process.env.VITEST) return;
      const [{ createOpenCityApp }, { OpenCityDatabase }, { loadOrCreateSessionSecret, resolveRuntimeDataDir }] =
        await Promise.all([
          import('./server/app.ts'),
          import('./server/db.ts'),
          import('./server/security.ts'),
        ]);
      const runtimeDataDir = resolveRuntimeDataDir();
      const dbPath = process.env.OPENCITY_DB_PATH?.trim() || resolve(runtimeDataDir, 'opencity.sqlite');
      const secretPath = process.env.OPENCITY_SESSION_SECRET_FILE?.trim() || resolve(runtimeDataDir, '.session-secret');
      const db = new OpenCityDatabase(dbPath);
      const sessionSecret = loadOrCreateSessionSecret(secretPath);
      const apiServer = createOpenCityApp({ db, sessionSecret });

      server.httpServer?.once('close', () => {
        apiServer.close();
        db.close();
      });

      server.middlewares.use((req, res, next) => {
        if (req.url && (req.url === '/api' || req.url.startsWith('/api/'))) {
          apiServer.emit('request', req, res);
          return;
        }
        next();
      });
    },
  };
}

function injectBuildCsp(): Plugin {
  const csp = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data: https:",
    "connect-src 'self' blob: data: https:",
    "worker-src 'self' blob:",
    "media-src 'self' blob: data:",
    "frame-src 'self' https://www.youtube.com https://www.youtube-nocookie.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self' mailto:",
  ].join('; ');
  return {
    name: 'freecity-build-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const metaTag = `    <meta http-equiv="Content-Security-Policy" content="${csp}" />`;
      return html.replace('</head>', `${metaTag}\n  </head>`);
    },
  };
}

export default defineConfig({
  plugins: [react(), tailwindcss(), freeCityDevApi(), injectBuildCsp()],
  server: {
    port: 3000,
    host: '0.0.0.0',
    allowedHosts: true,
    proxy: {
      '/api': {
        target: `http://127.0.0.1:${process.env.API_PORT || '3001'}`,
        changeOrigin: false,
      },
    },
  },
  build: {
    sourcemap: false,
    chunkSizeWarningLimit: 1800,
    rollupOptions: {
      output: {
        manualChunks(id: string) {
          const normId = id.replace(/\\/g, '/');
          if (normId.includes('/src/config/buildingGuide2060Data')) return 'city-data';
          if (normId.includes('/src/config/cityPlacesData')) return 'city-data';
          if (normId.includes('/src/interiors/realWorldDimensions')) return 'city-data';
          if (normId.includes('/src/interiors/')) return 'interiors';
          if (normId.includes('node_modules/three')) return 'three';
          if (normId.includes('node_modules/@react-three') || normId.includes('node_modules/postprocessing')) return 'r3f';
          if (normId.includes('node_modules')) return 'vendor';
          return undefined;
        },
      },
    },
  },
});

