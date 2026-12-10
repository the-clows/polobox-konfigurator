/**
 * Sortiment 2027 für den Sales-Desk: Artikel aus @poloplast/domain (gleiche Quelle wie das Online-Tool)
 * plus Bruttopreise (gleiche Logik wie das PDF).
 */
import { PREISLISTE_HINWEIS, preisFuer } from "@poloplast/domain/polobox-preise";
import { SORTIMENT_QUELLE, SORTIMENT_VERSION, sortimentArtikel } from "@poloplast/domain/polobox-sortiment";
import type { SortimentZeile } from "../shared/api";

export { PREISLISTE_HINWEIS, SORTIMENT_QUELLE, SORTIMENT_VERSION };

/** Alle Artikel des Sortiments 2027 in Preislisten-Reihenfolge, mit Bruttopreis */
export function sortiment2027(): SortimentZeile[] {
  return sortimentArtikel().map((a) => ({ ...a, preis: preisFuer({ matchcode: a.matchcode, artikelnummer: a.artikelnummer }) }));
}
