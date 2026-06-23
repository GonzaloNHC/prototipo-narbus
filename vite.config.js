import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': {
        //target: 'http://127.0.0.1:8000',
        target: 'https://backendnarbus-100590754321.southamerica-west1.run.app',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
