import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname),
      // "server-only" bricht außerhalb von Next.js ab; in den Tests ist es ein leeres Modul
      "server-only": path.resolve(__dirname, "test/leer.ts"),
    },
  },
  test: { environment: "node", include: ["test/**/*.test.ts"] },
});
