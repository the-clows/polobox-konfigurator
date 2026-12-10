import "server-only";
import { boxAusZeile, type Box } from "@poloplast/domain/werkzeuge";
import { sortimentArtikel } from "@poloplast/domain/polobox-sortiment";

/** Sortiment 2027 ohne Preise, einmal je Server-Instanz aufbereitet */
let alle: ReturnType<typeof sortimentArtikel> | null = null;

/**
 * Boxen eines Rohrsystems (Kürzel, z. B. „VR“) plus rohrsystem-unabhängige Artikel. Die Daten liegen im Repo
 * (data/polobox) und verlassen den Server nur gefiltert; Merkmale liest die App aus dem Matchcode.
 */
export function ladeBoxen(rohrsystem: string): Box[] {
  alle ??= sortimentArtikel();
  return alle
    .filter((a) => a.rohrsystem === null || a.rohrsystem === rohrsystem)
    .map((a) => boxAusZeile({ variantId: null, artikelnummer: a.artikelnummer, bezeichnung: a.bezeichnung, produktSlug: a.produktSlug, produktName: a.produktName, matchcode: a.matchcode }));
}
