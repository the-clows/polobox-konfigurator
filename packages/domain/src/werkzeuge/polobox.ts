/**
 * POLO-BOX Konfigurator: Schritt für Schritt von der Anwendung zur passenden Box.
 * Die Schritte entsprechen den Filtern des Online-Produktkatalogs.
 */
export interface Box {
  artikelnummer: string;
  bezeichnung: string;
  variantId?: string | null;
  produktSlug: string;
  anwendung: string;
  /** nur Zubehör: Kategorie im „Sonstigen Zubehör“ (Konsolen, Werkzeug, Abflussführung) */
  kategorie?: string | null;
  armatur?: string | null;
  fabrikat?: string | null;
  /** Wasserzähler-Fabrikat (Absperrventil mit Wasserzähler) */
  zaehler?: string | null;
  baukoerper?: string | null;
  rohrsystem?: string | null;
  /** Rohrdimension mit Wandstärke, z. B. „16 x 2,2“ – im Konfigurator zählt nur der Durchmesser */
  rohrdimension?: string | null;
  durchmesser?: string | null;
  ausfuehrung?: string | null;
  zusatz?: string | null;
  rohrfuehrung?: string | null;
  matchcode?: string | null;
}

/** Reihenfolge der Auswahl. `ohne`: Bezeichnung für Boxen ohne Angabe in diesem Schritt. */
export const BOX_SCHRITTE = [
  { key: "anwendung", label: "Anwendung", ohne: "–" },
  // nur Zubehör hat eine Kategorie; bei allen anderen Boxen entfällt der Schritt
  { key: "kategorie", label: "Kategorie", ohne: "–" },
  { key: "armatur", label: "Armatur", ohne: "ohne Armatur" },
  // Wasserzähler vor dem Fabrikat des Ventils, damit die Zählerwahl sofort sichtbar ist
  { key: "zaehler", label: "Wasserzähler", ohne: "ohne Wasserzähler" },
  { key: "fabrikat", label: "Fabrikat", ohne: "ohne Fabrikat" },
  { key: "baukoerper", label: "Bauweise", ohne: "–" },
  { key: "rohrsystem", label: "Rohrsystem", ohne: "–" },
  { key: "durchmesser", label: "Rohrdurchmesser", ohne: "–" },
  { key: "ausfuehrung", label: "Ausführung", ohne: "Standard" },
  { key: "zusatz", label: "Zusatz", ohne: "ohne Zusatz" },
  { key: "rohrfuehrung", label: "Rohrführung", ohne: "ohne Angabe" },
] as const;

/** Wert für „ohne Angabe“ in der Auswahl */
export const OHNE = "__ohne__";

/** „16 x 2,2“ → „16 mm“ */
export function durchmesserAus(rohrdimension: string | null | undefined): string | null {
  const m = /^(\d+)\s*x/.exec(rohrdimension ?? "");
  return m ? `${m[1]} mm` : null;
}

/** Feste Reihenfolge der Ausführungen (Vorgabe Auftraggeber), übrige alphabetisch dahinter */
const AUSFUEHRUNG_REIHENFOLGE = ["Standard", "Mittelabstand 8 cm", "Mittelabstand 15 cm", "Mittelabstand 22 cm", "Handbrause unten", "Handbrause unten 15 cm",
  "Handbrause unten 20 cm", "Handbrause links", "Handbrause rechts", "3 Rohre nach unten", "Abfluss links", "Abfluss rechts"];

export type BoxSchritt = (typeof BOX_SCHRITTE)[number]["key"];
export type BoxAuswahl = Partial<Record<BoxSchritt, string>>;

export interface Schrittstand {
  key: BoxSchritt;
  label: string;
  optionen: { wert: string; label: string; anzahl: number }[];
  /** gewählter Wert – bei nur einer Möglichkeit automatisch gesetzt */
  gewaehlt: string | null;
  automatisch: boolean;
}

/** Anwendungen in der Reihenfolge der Wandansicht (links → rechts) */
const ANWENDUNG_REIHENFOLGE = ["Badewanne", "Dusche", "Waschtisch", "WC", "Heizkörper", "Waschmaschine", "Speicher", "Absperrung", "Spültisch", "Außenarmatur", "Zubehör"];

/** Kategorien des Zubehörs in fester Reihenfolge (Vorgabe Auftraggeber 01.12.2026) */
export const ZUBEHOER_KATEGORIEN = ["Konsolen", "Werkzeug", "Abflussführung"] as const;

const sortierung = (key: BoxSchritt) => (a: string, b: string) => {
  if (key === "kategorie") {
    const r = (x: string) => { const i = (ZUBEHOER_KATEGORIEN as readonly string[]).indexOf(x); return i < 0 ? 99 : i; };
    if (r(a) !== r(b)) return r(a) - r(b);
  }
  if (key === "anwendung") {
    const r = (x: string) => { const i = ANWENDUNG_REIHENFOLGE.indexOf(x); return i < 0 ? 99 : i; };
    if (r(a) !== r(b)) return r(a) - r(b);
  }
  if (key === "ausfuehrung") {
    const ia = AUSFUEHRUNG_REIHENFOLGE.indexOf(a), ib = AUSFUEHRUNG_REIHENFOLGE.indexOf(b);
    if (ia >= 0 || ib >= 0) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
  }
  if (key === "armatur") {
    const r = (x: string) => { const i = ["Unterputz", "Aufputz"].indexOf(x); return i < 0 ? 9 : i; };
    return r(a) - r(b);
  }
  if (a === OHNE) return -1;
  if (b === OHNE) return 1;
  return a.localeCompare(b, "de", { numeric: true });
};

/**
 * Wertet die Auswahl Schritt für Schritt aus. Ein Schritt bietet nur Werte an, die zu den
 * vorherigen Schritten passen; ungültige Auswahlen werden verworfen. Schritte, für die keine
 * Box einen Wert hat (z. B. Rohrführung bei der Dusche), entfallen.
 */
export function konfiguriereBox(
  boxen: Box[],
  auswahl: BoxAuswahl,
  reihenfolge: readonly { key: BoxSchritt; label: string; ohne: string }[] = BOX_SCHRITTE,
): { schritte: Schrittstand[]; treffer: Box[] } {
  let rest = boxen;
  const schritte: Schrittstand[] = [];
  for (const s of reihenfolge) {
    const zaehler = new Map<string, number>();
    let ohneWert = 0;
    for (const b of rest) {
      const v = b[s.key];
      if (v) zaehler.set(v, (zaehler.get(v) ?? 0) + 1);
      else ohneWert++;
    }
    if (zaehler.size === 0) continue;                 // Schritt betrifft diese Boxen nicht
    if (ohneWert) zaehler.set(OHNE, ohneWert);        // gemischt: „ohne …“ anbieten
    const optionen = [...zaehler].map(([wert, anzahl]) => ({ wert, label: wert === OHNE ? s.ohne : wert, anzahl })).sort((a, b) => sortierung(s.key)(a.wert, b.wert));
    const wunsch = auswahl[s.key];
    let gewaehlt: string | null = wunsch && zaehler.has(wunsch) ? wunsch : null;
    let automatisch = false;
    if (!gewaehlt && optionen.length === 1) {
      gewaehlt = optionen[0]?.wert ?? null;
      automatisch = true;
    }
    schritte.push({ key: s.key, label: s.label, optionen, gewaehlt, automatisch });
    if (gewaehlt) rest = rest.filter((b) => (gewaehlt === OHNE ? !b[s.key] : b[s.key] === gewaehlt));
  }
  return { schritte, treffer: rest };
}

/** Nächster offener Schritt (für die Führung durch den Konfigurator) */
export function naechsterSchritt(schritte: Schrittstand[]): Schrittstand | null {
  return schritte.find((s) => !s.gewaehlt) ?? null;
}
