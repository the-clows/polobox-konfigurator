import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "@poloplast/ui/tokens.css";
import "@poloplast/ui/components.css";
import "@poloplast/ui/werkzeuge.css";
import "@poloplast/polobox-ui/polobox.css";
import "./globals.css";
import { THEME_COOKIE } from "@/lib/theme";

/** Root-Layout des POLO-BOX Konfigurators (Online-Tool, Webapp, Download-Seite des Sales-Desk) */
export const metadata: Metadata = {
  title: "POLO-BOX Konfigurator",
  icons: {
    icon: [{ url: "/icons/polobox/favicon-32.png", sizes: "32x32", type: "image/png" }, { url: "/icons/polobox/polobox.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icons/polobox/apple-touch-icon.png", sizes: "180x180" }],
  },
  appleWebApp: { capable: true, title: "POLO-BOX Konfigurator", statusBarStyle: "default" },
  robots: { index: false, follow: false, nocache: true },
  referrer: "no-referrer", // Zugangscode nicht als Referrer weitergeben
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#015693" };

/** Schrift Outfit lokal ausgeliefert (kein Abruf bei Google Fonts) */
const outfit = localFont({
  src: [
    { path: "../node_modules/@fontsource-variable/outfit/files/outfit-latin-wght-normal.woff2", weight: "100 900", style: "normal" },
    { path: "../node_modules/@fontsource-variable/outfit/files/outfit-latin-ext-wght-normal.woff2", weight: "100 900", style: "normal" },
  ],
  display: "swap",
  variable: "--font-outfit",
});

/** Hell ist Standard (auch bei dunkel eingestelltem Gerät); dunkel nur nach Wahl über den Schalter oben rechts. */
export default async function RootLayout({ children }: { children: ReactNode }) {
  const theme = (await cookies()).get(THEME_COOKIE)?.value === "dark" ? "dark" : "light";
  return (
    <html lang="de" className={outfit.variable} data-theme={theme}>
      <body>{children}</body>
    </html>
  );
}
