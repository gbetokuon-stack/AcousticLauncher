import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  assetsInclude: ['**/*.glb', '**/*.gltf'],
  base: './',
  server: {
    port: 5173,
    open: false,
    strictPort: true,
  },
  build: {
    outDir: 'dist',
    // Running file:// windows may still request lazy chunks from an earlier build.
    // The packaging script builds a clean renderer in a separate directory.
    emptyOutDir: false,
  },
})
