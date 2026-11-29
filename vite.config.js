import { fileURLToPath } from "node:url"
import path from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "sidebar-icon-cache",
      configureServer(server) {
        server.middlewares.use((req, res, next) => {
          if (req.url && req.url.startsWith("/sidebar-icons/")) {
            res.setHeader("Cache-Control", "public, max-age=31536000, immutable")
          }
          next()
        })
      },
    },
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'es2022',
    // Skip gzip reporting — saves RAM on small servers (avoids "Killed" at end of build)
    reportCompressedSize: false,
    rollupOptions: {
      output: {
        /**
         * Only pin the framework packages the entry chunk needs anyway; everything
         * else returns undefined so Rollup keeps splitting per lazy route (an earlier
         * manualChunks config was dropped for breaking that — don't name xlsx,
         * recharts or crypto-es here, they are dynamically imported and must stay in
         * their own lazy chunks).
         *
         * This does not shrink first load: react-dom/router/axios are all needed at
         * entry either way. It splits ~250 KB of rarely-changing vendor code out of
         * the ~535 KB entry so a normal deploy only busts the ~110 KB app chunk
         * instead of all of it.
         */
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/.test(id)) return 'react-vendor';
          if (/[\\/]node_modules[\\/](react-router|react-router-dom)[\\/]/.test(id)) return 'router-vendor';
          if (/[\\/]node_modules[\\/](@reduxjs[\\/]toolkit|react-redux|redux|redux-thunk|reselect)[\\/]/.test(id)) return 'redux-vendor';
          if (/[\\/]node_modules[\\/]axios[\\/]/.test(id)) return 'axios-vendor';
          if (/[\\/]node_modules[\\/]lucide-react[\\/]/.test(id)) return 'lucide-vendor';
        }
      }
    },
    chunkSizeWarningLimit: 1200,
  }
})