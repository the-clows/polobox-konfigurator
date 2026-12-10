import { boxAusZeile, type Box } from "@poloplast/domain/werkzeuge";
import artikel from "../../../data/polobox/artikel.json";
import type { PoloBoxDatenquelle } from "../src";

type Roh = { artikelnummer: string; matchcode: string | null; bezeichnung: string; anwendung: string };

/** Sortiment wie in der App: Merkmale aus dem Matchcode (gleicher Weg wie im Online-Tool) */
export const ALLE_BOXEN: Box[] = (artikel.artikel as unknown as Roh[]).map((a, i) => boxAusZeile({
  variantId: `v-${i}`, artikelnummer: a.artikelnummer, bezeichnung: a.bezeichnung,
  produktSlug: "pbx-test", produktName: `POLO-BOX ${a.anwendung}`, matchcode: a.matchcode,
}));

/** Datenquelle im Arbeitsspeicher, zählt die Abrufe je Rohrsystem */
export function testquelle(boxen: Box[] = ALLE_BOXEN): PoloBoxDatenquelle & { abrufe: string[] } {
  const abrufe: string[] = [];
  return {
    abrufe,
    async boxen(rohrsystem) {
      abrufe.push(rohrsystem);
      const { rohrsystemName } = await import("@poloplast/domain/werkzeuge");
      const name = rohrsystemName(rohrsystem);
      return boxen.filter((b) => !b.rohrsystem || b.rohrsystem === name);
    },
  };
}
