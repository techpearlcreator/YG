import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Proxies /api/* to the local PHP backend so the frontend can talk to it
    // as same-origin during `npm run dev` (avoids CORS/cookie issues, and
    // works with `npm run backend`, which serves backend/ on this port).
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
      },
    },
  },
})

