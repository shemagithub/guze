import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { ViteAliases } from 'vite-aliases'

const PRODUCTION_BACKEND = 'https://b.guzekustomz.com'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_PROXY_TARGET || PRODUCTION_BACKEND

  const proxyTimeoutMs = Number(env.VITE_PROXY_TIMEOUT_MS) || 120000;

  const proxyCommon = {
    target: proxyTarget,
    changeOrigin: true,
    secure: proxyTarget.startsWith('https'),
    timeout: proxyTimeoutMs,
    proxyTimeout: proxyTimeoutMs,
    configure(proxy) {
      proxy.on('error', (_err, _req, res) => {
        if (!res || res.headersSent) return
        res.writeHead(502, { 'Content-Type': 'application/json' })
        res.end(
          JSON.stringify({
            error: 'API proxy failed',
            proxyTarget,
            hint:
              'Start local backend (cd backend && npm run dev) or set VITE_PROXY_TARGET=https://b.guzekustomz.com in .env.development and restart Vite.',
          })
        )
      })
    },
  }

  return {
    plugins: [react(), ViteAliases()],
    base: env.VITE_BASE_PATH || '/',
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;

            if (
              id.includes('jspdf') ||
              id.includes('html2canvas') ||
              id.includes('canvg') ||
              id.includes('dompurify') ||
              id.includes('fflate')
            ) {
              return 'pdf';
            }
            if (id.includes('react-icons')) return 'icons';
            if (id.includes('react-router')) return 'router';
            if (id.includes('flowbite')) return 'flowbite';
            if (id.includes('react-slick') || id.includes('slick-carousel')) return 'carousel';
            if (id.includes('lodash')) return 'lodash';
            if (id.includes('react-query')) return 'query';
            if (id.includes('react-hot-toast')) return 'toast';
            // react + react-dom + scheduler must stay in one chunk (splitting breaks __SECRET_INTERNALS__)
            if (
              id.includes('/node_modules/react-dom/') ||
              id.includes('/node_modules/react/') ||
              id.includes('/node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
          },
        },
      },
    },
    server: {
      port: 5173,
      proxy: {
        '/api': proxyCommon,
        '/productImage': proxyCommon,
        '/galleryImage': proxyCommon,
        '/heroImage': proxyCommon,
        '/profileImage': proxyCommon,
        '/logoImage': proxyCommon,
        '/memberImage': proxyCommon,
        '/customOrderImage': proxyCommon,
        '/reviewImage': proxyCommon,
      },
    },
  }
})
