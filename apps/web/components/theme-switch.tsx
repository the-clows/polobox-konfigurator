"use client";

import { useEffect, useState } from "react";
import { THEME_COOKIE, type ThemeChoice } from "@/lib/theme";

/**
 * Schalter „Dunkelmodus“. Ohne eigene Wahl folgt die Darstellung dem Gerät;
 * der Schalter zeigt dann den aktuell wirksamen Zustand. Die Wahl wird als
 * Cookie gespeichert, damit der Server die Seite gleich richtig ausliefert
 * (kein Aufblitzen der falschen Farben).
 */
export function ThemeSwitch({ initial }: { initial: ThemeChoice }) {
  const [dark, setDark] = useState(initial === "dark");

  useEffect(() => {
    if (initial === "system") setDark(window.matchMedia("(prefers-color-scheme: dark)").matches);
  }, [initial]);

  function toggle(next: boolean) {
    setDark(next);
    const value: ThemeChoice = next ? "dark" : "light";
    document.documentElement.dataset.theme = value;
    document.cookie = `${THEME_COOKIE}=${value}; path=/; max-age=31536000; samesite=lax`;
  }

  return (
    <label className="ui-switch">
      <span>Dunkelmodus</span>
      <input type="checkbox" role="switch" checked={dark} onChange={(e) => toggle(e.currentTarget.checked)} />
    </label>
  );
}
