import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import lessons from './scripts/vite-lessons.js'
import offline from './scripts/vite-offline.js'

export default defineConfig({
  // Relative paths work at any address, including a GitHub Pages repository subpath.
  base: './',
  plugins: [lessons(), react(), offline()],
})
