/** Darstellung: „system“ folgt der Geräteeinstellung; hell/dunkel per Schalter im Profil. */
export const THEME_COOKIE = "pp-theme";
export type ThemeChoice = "light" | "dark" | "system";

export function parseTheme(value: string | undefined): ThemeChoice {
  return value === "light" || value === "dark" ? value : "system";
}
