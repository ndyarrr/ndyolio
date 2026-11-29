import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  assetsInclude: ['**/*.glb'],
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8787',
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@cover': path.resolve(__dirname, './src/assets/covermusic'),
      '@mp3': path.resolve(__dirname, './src/assets/music'),
    },
  },
})
