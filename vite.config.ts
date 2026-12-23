/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

// En Cloudflare Pages (CF_PAGES=1) la API está en otro dominio: sin VITE_API_URL los pedidos irían a /api del
// mismo sitio, _redirects devolvería el index.html y la app fallaría sin decir por qué. Mejor cortar el build.
if (process.env.CF_PAGES) {
  const { VITE_API_URL = '' } = loadEnv('production', process.cwd(), 'VITE_')
  if (!VITE_API_URL.startsWith('https://')) {
    throw new Error(
      `VITE_API_URL tiene que ser la URL https de la API (ej. https://api.barberya.com.ar) y vino "${VITE_API_URL}". ` +
        'Configurala en Cloudflare Pages > Settings > Variables and Secrets (Production y Preview).',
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
        start_url: '/',
        display: 'standalone',
        theme_color: '#0c0b0a',
        background_color: '#0c0b0a',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // woff2: las fuentes (@fontsource) quedan disponibles sin conexión.
        // Solo se precachean los assets de la app. Nada de /api: sin runtimeCaching para la API,
        // y las navegaciones a /api nunca reciben el index.html.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest,woff2}'],
        navigateFallbackDenylist: [/^\/api\//],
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
