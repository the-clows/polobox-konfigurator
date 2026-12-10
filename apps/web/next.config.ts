import path from "node:path";
import type { NextConfig } from "next";

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "no-referrer" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: ["@poloplast/ui", "@poloplast/domain", "@poloplast/polobox-ui"],
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  /**
   * Das Online-Tool zeigt keine Preise. Damit die Preisliste auch nicht als nachladbare Datei im Browser-Paket
   * landet, wird das Preismodul im Web-Build durch eine leere Preisquelle ersetzt (nur der Sales-Desk hat Preise).
   */
  webpack(cfg) {
    cfg.resolve ??= {};
    cfg.resolve.alias = { ...(cfg.resolve.alias as Record<string, string>), "@poloplast/domain/polobox-preise": path.join(process.cwd(), "lib/keine-preise.ts") };
    return cfg;
  },
};

export default config;
