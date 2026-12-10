/** Webapp-Manifest: startet die installierte App direkt im Konfigurator */
export function webappManifest(start: string, scope: string): Response {
  const manifest = {
    id: start,
    name: "POLO-BOX Konfigurator",
    short_name: "POLO-BOX Konfigurator",
    description: "POLO-BOX Konfigurator von POLOPLAST",
    lang: "de",
    start_url: start,
    scope,
    display: "standalone",
    background_color: "#f6f7f8",
    theme_color: "#015693",
    icons: [
      { src: "/icons/polobox/polobox.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/polobox/192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/polobox/512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/polobox/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
  return new Response(JSON.stringify(manifest), {
    headers: { "content-type": "application/manifest+json; charset=utf-8", "cache-control": "public, max-age=3600" },
  });
}
