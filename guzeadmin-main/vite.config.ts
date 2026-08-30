import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

const PRODUCTION_BACKEND = 'https://backend.guzekustomz.com'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_PROXY_TARGET || PRODUCTION_BACKEND
  const proxyTimeoutMs = Number(env.VITE_PROXY_TIMEOUT_MS) || 120000

  const proxyCommon = {
    target: proxyTarget,
    changeOrigin: true,
    secure: proxyTarget.startsWith('https://'),
    timeout: proxyTimeoutMs,
    proxyTimeout: proxyTimeoutMs,
    configure(proxy) {
      proxy.on('error', (_err, _req, res) => {
        const response = res as { headersSent?: boolean; writeHead?: Function; end?: Function }
        if (!response || response.headersSent) return
        response.writeHead?.(502, { 'Content-Type': 'application/json' })
        response.end?.(
          JSON.stringify({
            success: false,
            message: 'Cannot reach backend API through dev proxy',
            proxyTarget,
            hint: `Ensure ${proxyTarget} is online, or set VITE_PROXY_TARGET=http://127.0.0.1:5001 in .env.development and run the local backend (PORT=5001 npm run dev).`,
          })
        )
      })
    },
  }

  return {
    plugins: [react()],
    base: env.VITE_BASE_PATH || '/',
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return;

            // Do not split recharts/chart.js — forced chunks cause TDZ errors in production
            if (id.includes('@reduxjs') || id.includes('redux')) return 'redux';
            if (id.includes('react-icons')) return 'icons';
            if (id.includes('react-router')) return 'router';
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
      port: 5174,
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
