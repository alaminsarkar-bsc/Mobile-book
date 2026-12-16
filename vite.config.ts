import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(() => {
  return {
    base: './',
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
        ],
        manifest: {
          name: 'Al Amin Hardware Academy',
          short_name: 'Al Amin Academy',
          description:
            'Mobile Repair Hardware & Software Store, Software Licenses, Online Courses & Remote Servicing by MD Al Amin Sarkar.',
          theme_color: '#0B1F4D',
          background_color: '#F8FAFC',
          display: 'standalone',
          orientation: 'portrait-primary',
          scope: './',
          start_url: './',
          categories: ['education', 'shopping', 'utilities'],
          icons: [
            {
              src: './pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
            },
            {
              src: './pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
            },
            {
              src: './pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              urlPattern: ({url}) => url.origin.includes('fonts.googleapis.com') || url.origin.includes('fonts.gstatic.com'),
              handler: 'StaleWhileRevalidate',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 30},
              },
            },
            {
              urlPattern: ({request}) => request.destination === 'image',
              handler: 'CacheFirst',
              options: {
                cacheName: 'academy-images-cache',
                expiration: {maxEntries: 60, maxAgeSeconds: 60 * 60 * 24 * 30},
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
        },
      }),
      // Copies src/assets and pdfjs-dist cmaps/standard_fonts/wasm into dist/
      // so root-relative and ./ base URLs resolve in dev and GitHub Pages builds.
      {
        name: 'copy-unbundled-src-assets',
        configureServer(server) {
          const pdfjsRoot = path.resolve(__dirname, 'node_modules/pdfjs-dist');
          const allowedDirs = new Set(['cmaps', 'standard_fonts', 'wasm']);
          const mimeTypes: Record<string, string> = {
            '.bcmap': 'application/octet-stream',
            '.pfb': 'application/octet-stream',
            '.ttf': 'font/ttf',
            '.otf': 'font/otf',
            '.wasm': 'application/wasm',
            '.mjs': 'application/javascript',
            '.js': 'application/javascript',
            '.json': 'application/json',
          };
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            const idx = urlPath.indexOf('/pdfjs/');
            if (idx === -1) {
              next();
              return;
            }
            const rel = urlPath.slice(idx + '/pdfjs/'.length);
            const topDir = rel.split('/')[0];
            if (!allowedDirs.has(topDir) || rel.includes('..')) {
              next();
              return;
            }
            const target = path.resolve(pdfjsRoot, rel);
            if (
              target.startsWith(pdfjsRoot + path.sep) &&
              fs.existsSync(target) &&
              fs.statSync(target).isFile()
            ) {
              const ext = path.extname(target).toLowerCase();
              res.setHeader(
                'Content-Type',
                mimeTypes[ext] || 'application/octet-stream'
              );
              fs.createReadStream(target).pipe(res);
              return;
            }
            next();
          });
        },
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const pdfjsRoot = path.resolve(__dirname, 'node_modules/pdfjs-dist');
          for (const folder of ['cmaps', 'standard_fonts', 'wasm']) {
            const srcFolder = path.resolve(pdfjsRoot, folder);
            const destFolder = path.resolve(distDir, 'pdfjs', folder);
            if (fs.existsSync(distDir) && fs.existsSync(srcFolder)) {
              fs.cpSync(srcFolder, destFolder, {recursive: true, force: true});
            }
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
