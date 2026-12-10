/** Leere Preisquelle für das Online-Tool (ersetzt @poloplast/domain/polobox-preise im Web-Build, siehe next.config.ts) */
export const PREISLISTE_HINWEIS = "";
export function preisFuer(_box: { matchcode?: string | null; artikelnummer?: string | null }): number | null {
  return null;
}
