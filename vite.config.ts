import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const configDir = path.dirname(fileURLToPath(import.meta.url));

const pwaManifest = {
  id: './',
  name: 'Al Amin Hardware Academy',
  short_name: 'Al Amin App',
  description:
    'Mobile Repair Hardware & Software Store, Software Licenses, Online Courses & Remote Servicing by MD Al Amin Sarkar.',
  theme_color: '#0B1F4D',
  background_color: '#F8FAFC',
  display: 'standalone' as const,
  display_override: ['standalone', 'minimal-ui'] as ('standalone' | 'minimal-ui')[],
  orientation: 'any' as const,
  scope: './',
  start_url: './',
  categories: ['education', 'shopping', 'utilities'],
  icons: [
    {
      src: './pwa-192x192.png',
      sizes: '192x192',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: './pwa-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'any',
    },
    {
      src: './pwa-maskable-512x512.png',
      sizes: '512x512',
      type: 'image/png',
      purpose: 'maskable',
    },
  ],
  shortcuts: [
    {
      name: 'Software & Tools Shop',
      short_name: 'Shop',
      url: './?view=shop',
      icons: [{ src: './pwa-192x192.png', sizes: '192x192' }],
    },
    {
      name: 'Live Training',
      short_name: 'Training',
      url: './?view=training',
      icons: [{ src: './pwa-192x192.png', sizes: '192x192' }],
    },
    {
      name: 'Video Courses',
      short_name: 'Courses',
      url: './?view=courses',
      icons: [{ src: './pwa-192x192.png', sizes: '192x192' }],
    },
    {
      name: 'My Orders & Tokens',
      short_name: 'Orders',
      url: './?view=orders',
      icons: [{ src: './pwa-192x192.png', sizes: '192x192' }],
    },
  ],
};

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
        manifest: pwaManifest,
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
      // Also exposes manifest.webmanifest and a pass-through dev-pwa-sw.js in dev.
      {
        name: 'copy-unbundled-src-assets',
        transformIndexHtml: {
          order: 'post',
          handler(html, ctx) {
            if (ctx.server && !html.includes('rel="manifest"')) {
              return html.replace(
                '</head>',
                '    <link rel="manifest" href="./manifest.webmanifest" />\n  </head>'
              );
            }
            return html;
          },
        },
        configureServer(server) {
          const pdfjsRoot = path.resolve(configDir, 'node_modules/pdfjs-dist');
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
            if (urlPath.endsWith('/manifest.webmanifest')) {
              res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
              res.end(JSON.stringify(pwaManifest));
              return;
            }
            if (urlPath.endsWith('/dev-pwa-sw.js')) {
              res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
              res.setHeader('Cache-Control', 'no-store');
              res.end(
                "self.addEventListener('install',()=>self.skipWaiting());self.addEventListener('activate',(e)=>e.waitUntil(self.clients.claim()));self.addEventListener('fetch',()=>{});self.addEventListener('notificationclick',(e)=>{e.notification.close();const u=(e.notification.data&&e.notification.data.url)||'./';e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then((cs)=>{if(cs.length>0){cs[0].postMessage({type:'OPEN_APP_URL',url:u});return cs[0].focus();}return self.clients.openWindow(u);}));});"
              );
              return;
            }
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
          const distDir = path.resolve(configDir, 'dist');
          const srcAssets = path.resolve(configDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const pdfjsRoot = path.resolve(configDir, 'node_modules/pdfjs-dist');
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
        '@': path.resolve(configDir, '.'),
      },
    },
    server: {
      allowedHosts: true,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
