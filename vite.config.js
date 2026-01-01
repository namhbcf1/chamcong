import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { copyFileSync } from 'fs'
import { join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = fileURLToPath(new URL('.', import.meta.url))

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'copy-redirects',
      closeBundle() {
        // Copy _redirects file to dist for Cloudflare Pages
        try {
          const redirectsPath = join(__dirname, 'public', '_redirects')
          const distPath = join(__dirname, 'dist', '_redirects')
          copyFileSync(redirectsPath, distPath)
          console.log('✓ Copied _redirects to dist')
        } catch (e) {
          console.warn('Could not copy _redirects file:', e.message)
        }
      }
    }
  ],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
  base: './',
  publicDir: 'public',
})

