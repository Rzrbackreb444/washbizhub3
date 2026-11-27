import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

export default defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer(),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets"),
    },
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
    chunkSizeWarningLimit: 800,
    cssCodeSplit: true,
    sourcemap: false,
    // NOTE: manualChunks intentionally removed — the previous custom split
    // (commit d623cb2d) created a circular chunk dependency
    // (vendor-react ↔ vendor ↔ vendor-ui) that produced TDZ-undefined named
    // imports at runtime. Symptom: "Cannot read properties of undefined
    // (reading 'forwardRef')" in vendor-ui, blank homepage on every fresh
    // production page load. Rollup's default chunking handles this safely.
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
  },
  optimizeDeps: {
    // lucide-react's barrel + sideEffects:false causes esbuild's splitter to
    // produce a 0-byte entry during vite optimize-deps. Excluding it lets vite
    // serve the package's ESM source directly so named icons resolve correctly.
    exclude: ["lucide-react"],
  },
});
