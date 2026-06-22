import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { ViteAliases } from 'vite-aliases'

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxyTarget = env.VITE_PROXY_TARGET || 'http://localhost:5000'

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
              'Start local backend (cd backend && npm run dev) or set VITE_PROXY_TARGET=http://backend.guzekustomz.com in .env.development and restart Vite.',
          })
        )
      })
    },
  }

  return {
    plugins: [react(), ViteAliases()],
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
      },
    },
  }
})
