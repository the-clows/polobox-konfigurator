import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";

/** Oberfläche der PC-Anwendung: relativ (file://), alles lokal gebündelt (offline) */
export default defineConfig({
  root: fileURLToPath(new URL("./src/renderer", import.meta.url)),
  base: "./",
  esbuild: { jsx: "automatic" },
  build: {
    outDir: fileURLToPath(new URL("./dist/renderer", import.meta.url)),
    emptyOutDir: true,
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 2000,
    target: "chrome130",
    rollupOptions: {
      // „use client“ im gemeinsamen Paket ist nur für Next.js gedacht
      onwarn(w, weiter) { if (w.code === "MODULE_LEVEL_DIRECTIVE" || w.code === "SOURCEMAP_ERROR" || /use client/.test(w.message)) return; weiter(w); },
    },
  },
});
