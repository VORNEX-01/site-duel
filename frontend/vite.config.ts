import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    // R3F/drei is an intentionally lazy desktop-only chunk (~932 kB minified, ~246 kB gzip).
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'drei-vendor', test: /node_modules[\\/]@react-three[\\/]drei[\\/]/ },
            { name: 'fiber-vendor', test: /node_modules[\\/]@react-three[\\/]fiber[\\/]/ },
            { name: 'three-core', test: /node_modules[\\/]three[\\/]/ },
            { name: 'three-support', test: /node_modules[\\/](troika-three-text|camera-controls|maath|meshline)[\\/]/ },
          ],
        },
      },
    },
  },
})
