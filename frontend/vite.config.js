import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'SITGNAL_')
  const target = env.SITGNAL_API_PROXY_TARGET || 'http://127.0.0.1:8000'

  return {
    devtools: false,
    plugins: [react()],
    server: {
      proxy: {
        '/api': target,
        '/ws': { target, ws: true },
      },
    },
  }
})
