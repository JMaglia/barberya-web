/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// En Cloudflare Pages (CF_PAGES=1) /api/* lo reenvía al back la Function functions/api/[[path]].js, así que
// VITE_API_URL va vacía (mismo origen). Si se carga una URL, tiene que ser https: si no, cortamos el build.
if (process.env.CF_PAGES) {
  const { VITE_API_URL = '' } = loadEnv('production', process.cwd(), 'VITE_')
  if (VITE_API_URL !== '' && !VITE_API_URL.startsWith('https://')) {
    throw new Error(
      `VITE_API_URL tiene que estar vacía (proxy de Pages en /api) o ser una URL https, y vino "${VITE_API_URL}". ` +
        'Revisala en Cloudflare Pages > Settings > Variables and Secrets (Production y Preview).',
    )
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'BarberYA',
        short_name: 'BarberYA',
        description: 'Turnos online para barberías',
        lang: 'es-AR',
        // La raíz es la landing: la app instalada abre en /entrar, que manda a cada uno a su pantalla si ya hay sesión.
        id: '/',
        start_url: '/entrar',
        display: 'standalone',
        theme_color: '#0c0b0a',
        background_color: '#0c0b0a',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // woff2: las fuentes (@fontsource) quedan disponibles sin conexión.
        // Solo se precachean los assets de la app. Nada de /api: sin runtimeCaching para la API,
        // y las navegaciones a /api nunca reciben el index.html.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        // La landing (/ y /landing/) la sirve siempre la red: sin esto, quien ya entró a la app vería la app en /.
        // assets/404.html es solo para Pages (404 en vez de index.html si falta un asset): la app no lo usa.
        globIgnores: ['landing/**', 'assets/404.html'],
        directoryIndex: null,
        // Pages redirige /index.html a /, que ahora es la landing: el service worker guardaría la landing como si fuera
        // la app. Por eso el HTML de la app se guarda desde /app (slug reservado, _redirects devuelve index.html).
        manifestTransforms: [
          (entradas) => ({
            manifest: entradas.map((e) => (e.url === 'index.html' ? { ...e, url: '/app' } : e)),
            warnings: [],
          }),
        ],
        navigateFallback: '/app',
        navigateFallbackDenylist: [/^\/api\//, /^\/(\?|$)/, /^\/landing(\/|\?|$)/],
      },
    }),
  ],
  server: {
    proxy: {
      // Mismo origen en desarrollo: la cookie del refresh viaja sin CORS.
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    restoreMocks: true,
  },
})
