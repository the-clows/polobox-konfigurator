/**
 * POLO-BOX Wandansicht: Der Verarbeiter wählt Rohrsystem und Baukörper einmal für die ganze Wand
 * (gilt im Projekt für jede Box), klickt dann ein Element an der Wand an und wird Schritt für
 * Schritt zur passenden Box geführt.
 */
import { BOX_SCHRITTE, konfiguriereBox, type Box, type BoxAuswahl } from "./polobox";

export type WandElementId =
  | "badewanne" | "dusche" | "kopfbrause" | "waschtisch" | "handwaschbecken" | "wc" | "heizkoerper"
  | "waschmaschine" | "speicher" | "wasserzaehler" | "spueltisch" | "aussenarmatur" | "sonstige";

export interface WandElement {
  id: WandElementId;
  label: string;
  /** Kurzer Hinweis im Popup, z. B. welche Boxen dahinterstehen */
  hinweis?: string;
}

/** Elemente an der Wand, von links nach rechts */
export const WAND_ELEMENTE: readonly WandElement[] = [
  { id: "badewanne", label: "Badewanne" },
  { id: "dusche", label: "Dusche" },
  { id: "kopfbrause", label: "Kopfbrause" },
  { id: "waschtisch", label: "Waschtisch" },
  { id: "handwaschbecken", label: "Handwaschbecken" },
  { id: "wc", label: "WC" },
  { id: "heizkoerper", label: "Heizkörper mit Mittenanschluss", hinweis: "Ventilheizkörper-Boxen" },
  { id: "waschmaschine", label: "Waschmaschine" },
  { id: "speicher", label: "Hängespeicher", hinweis: "Elektro- und Fernwärmespeicher" },
  { id: "wasserzaehler", label: "Wasserzähler / Absperrung", hinweis: "Absperrventile, im Trockenbau auch mit Wasserzähler (Ista, Techem, Allmess)" },
  { id: "spueltisch", label: "Spültisch" },
  { id: "aussenarmatur", label: "Außenarmatur", hinweis: "frostsichere Absperrventile" },
  { id: "sonstige", label: "Sonstiges Zubehör", hinweis: "Konsolen (Befestigungsplatten und Traversen), Werkzeug, Abflussführung" },
];

const istHandwaschbecken = (b: Box) => /handwaschbecken/i.test(b.bezeichnung);
const istKopfbrause = (b: Box) => b.armatur === "Kopfbrause (separat)";

/** Welche Boxen zu einem Element gehören (ohne „Sonstige“) */
const ZUORDNUNG: Record<Exclude<WandElementId, "sonstige">, (b: Box) => boolean> = {
  badewanne: (b) => b.anwendung === "Badewanne",
  dusche: (b) => b.anwendung === "Dusche" && !istKopfbrause(b),
  kopfbrause: (b) => b.anwendung === "Dusche" && istKopfbrause(b),
  waschtisch: (b) => b.anwendung === "Waschtisch" && !istHandwaschbecken(b),
  handwaschbecken: (b) => b.anwendung === "Waschtisch" && istHandwaschbecken(b),
  heizkoerper: (b) => b.anwendung === "Heizkörper",
  waschmaschine: (b) => b.anwendung === "Waschmaschine",
  speicher: (b) => b.anwendung === "Speicher",
  wasserzaehler: (b) => b.anwendung === "Absperrung",
  spueltisch: (b) => b.anwendung === "Spültisch",
  wc: (b) => b.anwendung === "WC",
  aussenarmatur: (b) => b.anwendung === "Außenarmatur",
};

export function boxenFuerElement(boxen: Box[], id: WandElementId): Box[] {
  if (id === "sonstige") {
    // alles Zubehör, auch das zur Box vorgeschlagene (zum Nacherfassen, z. B. eine vergessene Traverse)
    const regeln = Object.values(ZUORDNUNG);
    return boxen.filter((b) => !regeln.some((r) => r(b)));
  }
  return boxen.filter(ZUORDNUNG[id]);
}

/** Baukörper, die für die ganze Wand gewählt werden. „Hybrid“-Boxen passen zu beiden. */
export const WAND_BAUKOERPER = ["Trockenbau", "Mauerwerk"] as const;
export type WandBaukoerper = (typeof WAND_BAUKOERPER)[number];
export const HYBRID = "Hybrid";

export interface WandVorgabe { rohrsystem: string | null; baukoerper: WandBaukoerper | null }

/** Rohrsysteme im Sortiment mit Anzahl Boxen, alphabetisch */
export function rohrsystemeAus(boxen: Box[]): { wert: string; anzahl: number }[] {
  const z = new Map<string, number>();
  for (const b of boxen) if (b.rohrsystem) z.set(b.rohrsystem, (z.get(b.rohrsystem) ?? 0) + 1);
  return [...z].map(([wert, anzahl]) => ({ wert, anzahl })).sort((a, b) => a.wert.localeCompare(b.wert, "de"));
}

/**
 * Boxen, die zur Wand-Vorgabe passen. Rohrsystem-unabhängige Boxen (ohne Rohrsystem, z. B.
 * künftige Traversen) und Hybrid-Boxen (Mauerwerk und Trockenbau) bleiben immer dabei.
 */
export function boxenFuerWand(boxen: Box[], v: WandVorgabe): Box[] {
  return boxen.filter((b) =>
    (!v.rohrsystem || !b.rohrsystem || b.rohrsystem === v.rohrsystem) &&
    (!v.baukoerper || !b.baukoerper || b.baukoerper === v.baukoerper || b.baukoerper === HYBRID));
}

/**
 * Schritte im Popup. Rohrsystem ist bereits für die Wand gewählt; der Baukörper erscheint nur
 * noch, wenn neben der gewählten Bauart auch eine Hybrid-Box passt. Bei „Sonstige“ kommt die
 * Anwendung als erster Schritt.
 */
const ohneRohrsystem = BOX_SCHRITTE.filter((s) => s.key !== "rohrsystem")
  .map((s) => (s.key === "baukoerper" ? { ...s, label: "Box-Bauart" } : s));
export const WAND_SCHRITTE = ohneRohrsystem.filter((s) => s.key !== "anwendung");
const SONSTIGE_SCHRITTE = ohneRohrsystem;

/**
 * Listenansicht: gleiche Vorauswahl (Rohrsystem, Bauweise) und gleiche Schrittfolge wie die Wand,
 * nur mit der Anwendung als erstem Schritt (Reihenfolge wie an der Wand).
 */
export const LISTE_SCHRITTE = SONSTIGE_SCHRITTE;
export function konfiguriereListe(boxen: Box[], vorgabe: WandVorgabe, auswahl: BoxAuswahl) {
  return konfiguriereBox(boxenFuerWand(boxen, vorgabe), auswahl, LISTE_SCHRITTE);
}

export function konfiguriereWandElement(boxen: Box[], vorgabe: WandVorgabe, id: WandElementId, auswahl: BoxAuswahl) {
  const kandidaten = boxenFuerElement(boxenFuerWand(boxen, vorgabe), id);
  return { anzahl: kandidaten.length, ...konfiguriereBox(kandidaten, auswahl, id === "sonstige" ? SONSTIGE_SCHRITTE : WAND_SCHRITTE) };
}

/** Hinweis im Popup, abhängig von der Bauweise (z. B. Wasserzähler-Boxen gibt es nur im Trockenbau) */
export function wandHinweis(id: WandElementId, v: WandVorgabe): string | null {
  if (id === "wasserzaehler" && v.baukoerper === "Mauerwerk") return "Absperrventile mit Wasserzähler gibt es nur für Trockenbau – im Mauerwerk nur Absperrventile ohne Zähler.";
  return null;
}

/** Anzahl passender Boxen je Element (für die Wand: Elemente ohne Box werden gedimmt) */
export function anzahlJeElement(boxen: Box[], vorgabe: WandVorgabe): Record<WandElementId, number> {
  const wand = boxenFuerWand(boxen, vorgabe);
  return Object.fromEntries(WAND_ELEMENTE.map((e) => [e.id, boxenFuerElement(wand, e.id).length])) as Record<WandElementId, number>;
}

/**
 * Rohrsystem-unabhängiges Zubehör, das nach der Box-Wahl vorgeschlagen wird (Entscheid Auftraggeber
 * 25.11.2026) – nicht als Auswahlschritt. Zusätzlich steht alles Zubehör nach Kategorien unter „Sonstige“.
 */
const ZUBEHOER_VORSCHLAG: { artikelnummer: string; elemente: WandElementId[]; passt?: (box: Box, v: WandVorgabe) => boolean }[] = [
  { artikelnummer: "211111", elemente: ["speicher"], passt: (b) => b.ausfuehrung === "Elektrospeicher" },          // Elektrospeicher-Befestigungstraverse
  { artikelnummer: "211112", elemente: ["waschtisch", "handwaschbecken"] },                                         // Waschtisch-Befestigungsplatte
  { artikelnummer: "211114", elemente: ["waschtisch", "handwaschbecken"], passt: (_, v) => v.baukoerper === "Trockenbau" }, // Traverse für CW-Profile
];

/** Passendes Zubehör zur gewählten Box */
export function zubehoerFuer(boxen: Box[], id: WandElementId, box: Box, v: WandVorgabe): Box[] {
  const nr = ZUBEHOER_VORSCHLAG.filter((z) => z.elemente.includes(id) && (!z.passt || z.passt(box, v))).map((z) => z.artikelnummer);
  return nr.map((n) => boxen.find((b) => b.artikelnummer === n)).filter((b): b is Box => Boolean(b));
}
