import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'

const API_ROUTES: Record<string, string> = {
  '/api/aqi': '/api/aqi.ts',
  '/api/chat': '/api/chat.ts',
  '/api/health': '/api/health.ts',
  '/api/plan': '/api/plan.ts',
}

function localApiDevPlugin(mode: string): Plugin {
  return {
    name: 'local-api-dev',
    configureServer(server) {
      const env = loadEnv(mode, process.cwd(), '')
      for (const [key, value] of Object.entries(env)) {
        if (process.env[key] === undefined) process.env[key] = value
      }
      server.middlewares.use(async (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0]
        const target = API_ROUTES[pathname]
        if (!target) return next()
        try {
          const mod = (await server.ssrLoadModule(target)) as {
            default: (request: typeof req, response: typeof res) => Promise<void>
          }
          await mod.default(req, res)
        } catch {
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: 'Local API handler failed' }))
        }
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), localApiDevPlugin(mode)],
}))
