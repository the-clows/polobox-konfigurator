/**
 * POLO-BOX Sortiment 2027 aus data/polobox/preisliste-2027.json: Varianten je Rohrsystem und Außendurchmesser,
 * Schlüssel ist der Matchcode, bestehende Artikelnummern aus artikel.json. Gemeinsame Quelle für Online-Tool
 * (Server) und Sales-Desk. Ohne Preise – die liegen getrennt in polobox-preise.ts.
 * Nur auf dem Server bzw. im Hauptprozess verwenden: die Datendateien gehören nicht in den Browser.
 */
import alt from "../../../../data/polobox/artikel.json";
import liste from "../../../../data/polobox/preisliste-2027.json";

export const SORTIMENT_VERSION = "2027-01";
export const SORTIMENT_QUELLE = "POLO-BOX Preisliste Österreich, gültig ab 01.01.2027";

export interface SortimentArtikel {
  matchcode: string | null;
  artikelnummer: string | null;
  bezeichnung: string;
  produktSlug: string;
  produktName: string;
  /** Kürzel des Rohrsystems; null = rohrsystemunabhängig (z. B. Zubehör) */
  rohrsystem: string | null;
  sort: number;
}

type Grundbox = { basis: string; kategorie: string; rohrzusatz: "ohne" | "einfach" | "doppelt"; titel: string; anhang?: string };
type Zubehoer = { artikelnummer: string; titel: string };


/** Rohrsysteme und kleiner Außendurchmesser (wie ROHRSYSTEME in polobox-matchcode.ts) */
export const SYSTEME: [string, string, number][] = [
  ["CO", "CONEL CONNECT", 16], ["FA", "FRÄNKISCHE alpex", 16], ["FF", "Geberit FlowFit", 16], ["FT", "Geberit FlowFit Therm", 16],
  ["ME", "Geberit Mepla", 16], ["MT", "Geberit Mepla Therm", 16], ["SP", "GF JRG Sanipex MT", 16], ["ML", "GF Uponor S-Press PLUS", 16],
  ["HE", "HENCO", 16], ["KE", "KE KELIT KELOX", 16], ["MP", "MAINCOR MAINPEX", 16], ["RP", "Pipelife Radopress", 16],
  ["RA", "REHAU RAUTITAN stabil", 16], ["RR", "Roth Alu-Laser plus", 17], ["TC", "TECEflex", 17], ["VR", "Viega Raxofix", 16], ["WV", "Wavin Tigris", 16],
];
/** Fernwärmespeicher: nur diese Systeme, Sanitär 25 bzw. 26 mm + Heizung 20 mm */
const FW_DA: Record<string, number> = { KE: 25, FF: 25, ML: 25, RR: 25, MP: 25, RA: 25, FA: 26, CO: 26, HE: 26, TC: 26 };

const PRODUKT: Record<string, string> = {
  Dusche: "pbx-dusche", Badewanne: "pbx-badewanne", Waschtisch: "pbx-waschtisch", Spültisch: "pbx-spueltisch",
  Waschmaschine: "pbx-waschmaschine", Absperrung: "pbx-absperrung", Außenarmatur: "pbx-aussenarmatur",
  Heizkörper: "pbx-heizkoerper", Speicher: "pbx-speicher", Zubehör: "pbx-zubehoer",
};
const PRODUKTNAME: Record<string, string> = {
  "pbx-dusche": "POLO-BOX Dusche", "pbx-badewanne": "POLO-BOX Badewanne", "pbx-waschtisch": "POLO-BOX Waschtisch", "pbx-spueltisch": "POLO-BOX Spültisch",
  "pbx-waschmaschine": "POLO-BOX Waschmaschine", "pbx-wc": "POLO-BOX WC", "pbx-absperrung": "POLO-BOX Absperrung",
  "pbx-aussenarmatur": "POLO-BOX Außenarmatur", "pbx-heizkoerper": "POLO-BOX Heizkörper", "pbx-speicher": "POLO-BOX Speicher", "pbx-zubehoer": "POLO-BOX Zubehör",
};

const produkt = (g: Grundbox) => (g.kategorie === "Einzelanschlüsse" ? (g.basis.startsWith("KB") ? "pbx-dusche" : "pbx-wc") : PRODUKT[g.kategorie]!);
const bez = (g: Grundbox, rohr: string | null) => `${g.titel}${rohr ? ` ${rohr}` : ""}${g.anhang ? `, ${g.anhang}` : ""}`;

/** Alle Artikel des Sortiments 2027 in Preislisten-Reihenfolge */
export function sortimentArtikel(): SortimentArtikel[] {
  const artnr = new Map((alt.artikel as { matchcode: string; artikelnummer: string }[]).map((a) => [a.matchcode, a.artikelnummer]));
  const zeilen: SortimentArtikel[] = [];
  const neu = (slug: string, matchcode: string | null, artikelnummer: string | null, label: string, rohrsystem: string | null) => {
    zeilen.push({ matchcode, artikelnummer, bezeichnung: `POLO-BOX ${label}`, produktSlug: slug, produktName: PRODUKTNAME[slug]!, rohrsystem, sort: zeilen.length });
  };
  for (const g of liste.grundboxen as Grundbox[]) {
    const p = produkt(g), b = g.basis;
    if (g.rohrzusatz === "ohne") { neu(p, `${b}_`, artnr.get(`${b}_`) ?? null, bez(g, null), null); continue; }
    for (const [k, name, klein] of SYSTEME) {
      if (g.rohrzusatz === "einfach") {
        for (const da of [klein, 20]) { const mc = `${b}_${k}${da}`; neu(p, mc, artnr.get(mc) ?? null, bez(g, `${name} DA ${da}`), k); }
      } else if (b.startsWith("FW")) {
        if (FW_DA[k]) { const mc = `${b}_${k}${FW_DA[k]}${k}20`; neu(p, mc, artnr.get(mc) ?? null, bez(g, `${name} DA ${FW_DA[k]}/20`), k); }
      } else {
        for (const da of [klein, 20]) { const mc = `${b}_${k}${da}${k}${klein}`; neu(p, mc, artnr.get(mc) ?? null, bez(g, `${name} DA ${da}/${klein}`), k); }
      }
    }
  }
  for (const z of liste.zubehoer as Zubehoer[]) neu("pbx-zubehoer", null, z.artikelnummer, z.titel, null);
  return zeilen;
}
