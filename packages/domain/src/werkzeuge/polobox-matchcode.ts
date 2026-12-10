/**
 * POLO-BOX Matchcode (Preisliste 2027): Die Merkmale jeder Box werden aus dem Matchcode gelesen.
 *
 *   <Grund-Matchcode>_<Kürzel><DA>[<Kürzel><DA>]     z. B. WTHEKEWPKSBUA8_VR16
 *
 * Grund-Matchcode: Anwendung · [UP + Fabrikat] · Baukörper (M/T/H) · Kaltwasser (EK/DK) · Warmwasser (EW/DW)
 *   · [PK…] · Anbindung (O/U) · Ausführung (A8, LI, U15 …) · [K = Kopfbrause]
 * Boxen ohne Rohr-Zusatz (Matchcode endet auf „_“) sind rohrsystem-unabhängig.
 * Schlüssel: docs/phase-4/polobox-matchcode-2027.md
 */

export interface BoxRohrsystem { kuerzel: string; name: string; da: number[] }

/** Rohrsysteme mit lieferbaren Außendurchmessern (Vorgabe Auftraggeber 25.11.2026) */
export const ROHRSYSTEME: readonly BoxRohrsystem[] = [
  { kuerzel: "CO", name: "CONEL CONNECT", da: [16, 20] },
  { kuerzel: "FA", name: "FRÄNKISCHE alpex", da: [16, 20] },
  { kuerzel: "FF", name: "Geberit FlowFit", da: [16, 20] },
  { kuerzel: "FT", name: "Geberit FlowFit Therm", da: [16, 20] },
  { kuerzel: "ME", name: "Geberit Mepla", da: [16, 20] },
  { kuerzel: "MT", name: "Geberit Mepla Therm", da: [16, 20] },
  { kuerzel: "SP", name: "GF JRG Sanipex MT", da: [16, 20] },
  { kuerzel: "ML", name: "GF Uponor S-Press PLUS", da: [16, 20] },
  { kuerzel: "HE", name: "HENCO", da: [16, 20] },
  { kuerzel: "KE", name: "KE KELIT KELOX", da: [16, 20] },
  { kuerzel: "MP", name: "MAINCOR MAINPEX", da: [16, 20] },
  { kuerzel: "RP", name: "Pipelife Radopress", da: [16, 20] },
  { kuerzel: "RA", name: "REHAU RAUTITAN stabil", da: [16, 20] },
  { kuerzel: "RR", name: "Roth Alu-Laser plus", da: [17, 20] },
  { kuerzel: "TC", name: "TECEflex", da: [17, 20] },
  { kuerzel: "VR", name: "Viega Raxofix", da: [16, 20] },
  { kuerzel: "WV", name: "Wavin Tigris", da: [16, 20] },
];

/** In der Preisliste genannt, aber ohne lieferbare Dimension (Metallsysteme) */
export const ROHRSYSTEME_OHNE_DA: Record<string, string> = {
  CS: "C-Stahl", ES: "Geberit Mapress Edelstahl", CU: "SANCO Kupfer", SX: "Viega Sanpress Inox",
};

const SYSTEM = new Map(ROHRSYSTEME.map((r) => [r.kuerzel, r]));
export const rohrsystemName = (kuerzel: string) => SYSTEM.get(kuerzel)?.name ?? ROHRSYSTEME_OHNE_DA[kuerzel] ?? kuerzel;
export const rohrsystemKuerzel = (name: string) => ROHRSYSTEME.find((r) => r.name === name)?.kuerzel ?? null;

/** Aus dem Matchcode gelesene Merkmale (gleiche Felder wie im Konfigurator) */
export interface BoxMerkmale {
  anwendung: string | null;
  armatur: string | null;
  fabrikat: string | null;
  zaehler: string | null;
  baukoerper: string | null;
  ausfuehrung: string | null;
  zusatz: string | null;
  rohrfuehrung: string | null;
  /** Kürzel und Name des Rohrsystems (null = rohrsystem-unabhängig) */
  rohrsystemKuerzel: string | null;
  rohrsystem: string | null;
  /** Außendurchmesser, z. B. „16 mm“ (bei zwei Anschlüssen der erste) */
  durchmesser: string | null;
  /** zweiter Anschluss bei doppeltem Rohr-Zusatz, z. B. „20 mm“ */
  durchmesser2: string | null;
}

const LEER: BoxMerkmale = {
  anwendung: null, armatur: null, fabrikat: null, zaehler: null, baukoerper: null, ausfuehrung: null, zusatz: null,
  rohrfuehrung: null, rohrsystemKuerzel: null, rohrsystem: null, durchmesser: null, durchmesser2: null,
};

const BAUKOERPER: Record<string, string> = { M: "Mauerwerk", T: "Trockenbau", H: "Hybrid" };
const ANBINDUNG: Record<string, string> = { O: "Anbindung oben", U: "Anbindung unten" };
const ARMATUR_FABRIKAT: Record<string, string> = { GR: "Grohe", KL: "Kludi" };
const ZAEHLER: Record<string, string> = { ISTA: "Ista", TECH: "Techem", ALLM: "Allmess" };
const ZOLL: Record<string, string> = { "12": '1/2"', "34": '3/4"' };
const UP_FABRIKAT: Record<string, string> = {
  "0150018": "Hansgrohe iBox universal 2", "1800": "Hansgrohe iBox universal", "35604": "Grohe Rapido", "574037": "Laufen Simibox",
  "8000": "Hansa Bluebox", "88022": "Kludi slim.boxx", EASY: "Ideal Standard / V&B Easy-Box", VIG88011: "GC Vigourbox",
  HG13622180: "Hansgrohe (13622180)",
};
const HANDBRAUSE: Record<string, string> = {
  LI: "Handbrause links", RE: "Handbrause rechts", U: "Handbrause unten", U15: "Handbrause unten 15 cm", U20: "Handbrause unten 20 cm", U3: "3 Rohre nach unten",
};
/** Kalt-/Warmwasseranschluss: E = einfach, D = Doppelwandscheibe */
const DOPPELWAND: Record<string, string | null> = {
  DKDW: "Doppelwandscheibe für Kalt- und Warmwasser", DKEW: "Doppelwandscheibe für Kaltwasser", EKDW: "Doppelwandscheibe für Warmwasser", EKEW: null,
};
const HEIZKOERPER: Record<string, string> = {
  "": "Standard", DB: "Sockelanschluss durchgehend", VS: "versetzt, Anschluss von unten", WL: "Sockelanschluss von links", WR: "Sockelanschluss von rechts",
};
const WASCHMASCHINE: Record<string, string> = { "400": "HL400", "4000-0": "HL4000.0", "404-1": "HL404.1", "405": "HL405" };

type Regel = [RegExp, (m: string[]) => Partial<BoxMerkmale>];

/** Reihenfolge wichtig: spezielle Muster vor allgemeinen */
const REGELN: Regel[] = [
  [/^ASWZ(12|34)(GR|KL)(ISTA|TECH|ALLM)([MT])EK(EW)?$/, (m) => ({
    anwendung: "Absperrung", fabrikat: ARMATUR_FABRIKAT[m[2]!], zaehler: ZAEHLER[m[3]!], baukoerper: BAUKOERPER[m[4]!],
    ausfuehrung: ZOLL[m[1]!], zusatz: m[5] ? "Kalt- und Warmwasser" : "Kaltwasser" })],
  [/^ASF(12|34)(Kemper|KemperXL)([MT])DK$/, (m) => ({
    anwendung: "Außenarmatur", fabrikat: m[2] === "KemperXL" ? "Kemper Frosti XL" : "Kemper Frosti", baukoerper: BAUKOERPER[m[3]!],
    ausfuehrung: ZOLL[m[1]!], zusatz: "Durchschleifsystem" })],
  [/^AS(12|34)(GR|KL)([MT])EK(EW)?$/, (m) => ({
    anwendung: "Absperrung", fabrikat: ARMATUR_FABRIKAT[m[2]!], baukoerper: BAUKOERPER[m[3]!],
    ausfuehrung: ZOLL[m[1]!], zusatz: m[4] ? "Kalt- und Warmwasser" : "Kaltwasser" })],
  [/^(DU|BW)UP(0150018|1800|35604|574037|8000|88022|EASY|VIG88011)([MT])EKEW(LI|RE|U15|U20|U3|U)(K?)$/, (m) => ({
    anwendung: m[1] === "DU" ? "Dusche" : "Badewanne", armatur: "Unterputz", fabrikat: UP_FABRIKAT[m[2]!], baukoerper: BAUKOERPER[m[3]!],
    ausfuehrung: HANDBRAUSE[m[4]!], zusatz: m[5] ? "mit Kopfbrause" : null })],
  [/^(DU|BW)([MTH])([ED]K[ED]W)$/, (m) => ({
    anwendung: m[1] === "DU" ? "Dusche" : "Badewanne", armatur: "Aufputz", baukoerper: BAUKOERPER[m[2]!], ausfuehrung: "Standard", zusatz: DOPPELWAND[m[3]!] })],
  [/^KB([MT])EK$/, (m) => ({ anwendung: "Dusche", armatur: "Kopfbrause (separat)", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard" })],
  [/^WC([MT])EK$/, (m) => ({ anwendung: "WC", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard" })],
  [/^WTUPABW([MT])PKSB$/, (m) => ({ anwendung: "Waschtisch", armatur: "Unterputz", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard", zusatz: "nur Abwasser" })],
  [/^WTUP(HG13622180)([MT])EKEW([OU])$/, (m) => ({
    anwendung: "Waschtisch", armatur: "Unterputz", fabrikat: UP_FABRIKAT[m[1]!], baukoerper: BAUKOERPER[m[2]!], ausfuehrung: "Standard", rohrfuehrung: ANBINDUNG[m[3]!] })],
  [/^WTB([MT])EKEW([OU])A(\d+)$/, (m) => ({
    anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: `Mittelabstand ${m[3]} cm`, zusatz: "behindertengerecht", rohrfuehrung: ANBINDUNG[m[2]!] })],
  [/^WT([MTH])([ED]K[ED]W)PKSB([OU])A(\d+)$/, (m) => ({
    anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: `Mittelabstand ${m[4]} cm`, zusatz: DOPPELWAND[m[2]!], rohrfuehrung: ANBINDUNG[m[3]!] })],
  [/^HWB([MTH])([ED])KPKSB([OU])$/, (m) => ({
    anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard",
    zusatz: m[2] === "D" ? "Handwaschbecken, Doppelwandscheibe für Kaltwasser" : "Handwaschbecken, nur Kaltwasser", rohrfuehrung: ANBINDUNG[m[3]!] })],
  [/^OT([MT])EKEWPKB50([OU])$/, (m) => ({
    anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard", zusatz: "für Obertischarmatur", rohrfuehrung: ANBINDUNG[m[2]!] })],
  [/^STD([MTH])EKPKB50([OU])$/, (m) => ({
    anwendung: "Spültisch", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Standard", zusatz: "für drucklose Armatur", rohrfuehrung: ANBINDUNG[m[2]!] })],
  [/^ST([MTH])([ED]K[ED]W)PKB50([OU])(ALI|ARE)?$/, (m) => ({
    anwendung: "Spültisch", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: m[4] === "ALI" ? "Abfluss links" : m[4] === "ARE" ? "Abfluss rechts" : "Standard",
    zusatz: DOPPELWAND[m[2]!], rohrfuehrung: ANBINDUNG[m[3]!] })],
  [/^WMHL(4000-0|404-1|400|405)([MTH])([ED])K([OU])$/, (m) => ({
    anwendung: "Waschmaschine", baukoerper: BAUKOERPER[m[2]!], ausfuehrung: WASCHMASCHINE[m[1]!], zusatz: m[3] === "D" ? "Doppelwandscheibe" : null, rohrfuehrung: ANBINDUNG[m[4]!] })],
  [/^ESP([MT])EKEWPKB32([OU])$/, (m) => ({ anwendung: "Speicher", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Elektrospeicher", rohrfuehrung: ANBINDUNG[m[2]!] })],
  [/^FW([MT])PKB32OU$/, (m) => ({ anwendung: "Speicher", baukoerper: BAUKOERPER[m[1]!], ausfuehrung: "Fernwärmespeicher", rohrfuehrung: "Sanitär unten, Heizung oben und unten" })],
  [/^VHK(DB|VS|WL|WR)?([MT])$/, (m) => ({ anwendung: "Heizkörper", baukoerper: BAUKOERPER[m[2]!], ausfuehrung: HEIZKOERPER[m[1] ?? ""] })],
];

/** Grund-Matchcode und Rohr-Zusatz trennen: „VHKWLM_VR20VR16“ → ["VHKWLM", "VR20VR16"] */
export function teileMatchcode(matchcode: string): { basis: string; zusatz: string } {
  const i = matchcode.indexOf("_");
  return i < 0 ? { basis: matchcode, zusatz: "" } : { basis: matchcode.slice(0, i), zusatz: matchcode.slice(i + 1) };
}

/** Merkmale aus dem Matchcode. Unbekannte Grund-Matchcodes liefern nur Rohrsystem/Durchmesser. */
export function dekodiereMatchcode(matchcode: string | null | undefined): BoxMerkmale & { erkannt: boolean } {
  if (!matchcode) return { ...LEER, erkannt: false };
  const { basis, zusatz } = teileMatchcode(matchcode.trim());
  let erkannt = false;
  let m: Partial<BoxMerkmale> = {};
  for (const [re, f] of REGELN) {
    const t = re.exec(basis);
    if (t) { m = f(t as unknown as string[]); erkannt = true; break; }
  }
  const rohr = /^([A-Z]{2})(\d{2})(?:([A-Z]{2})(\d{2}))?$/.exec(zusatz);
  return {
    ...LEER, ...m, erkannt,
    rohrsystemKuerzel: rohr ? rohr[1]! : null,
    rohrsystem: rohr ? rohrsystemName(rohr[1]!) : null,
    durchmesser: rohr ? `${Number(rohr[2])} mm` : null,
    durchmesser2: rohr?.[4] ? `${Number(rohr[4])} mm` : null,
  };
}

/** Zeile aus der Datenbank (Funktion polobox_boxen) */
export interface BoxZeile { variantId?: string | null; artikelnummer: string | null; bezeichnung: string; produktSlug: string; produktName: string; matchcode: string | null }

/**
 * Kategorie des Zubehörs im „Sonstigen Zubehör“ (Vorgabe Auftraggeber 01.12.2026):
 * Befestigungsplatten und Traversen für Waschtisch, Hängespeicher und Gastherme → Konsolen,
 * Montagelehre und Befestigungszange → Werkzeug, Abflussführung direkt wählbar.
 * Neues Zubehör ohne Eintrag landet unter „Sonstiges“.
 */
export const ZUBEHOER_KATEGORIE: Record<string, string> = {
  "211111": "Konsolen", "211112": "Konsolen", "211113": "Konsolen", "211114": "Konsolen",
  "211115": "Werkzeug", "211116": "Werkzeug",
  "211110": "Abflussführung",
};

/**
 * Box für den Konfigurator: Merkmale aus dem Matchcode. Ohne Matchcode (Zubehör) gilt die
 * Anwendung des Produkts, die Kategorie laut ZUBEHOER_KATEGORIE und die Bezeichnung als Ausführung.
 */
export function boxAusZeile(z: BoxZeile): import("./polobox").Box {
  const m = dekodiereMatchcode(z.matchcode);
  const anwendung = m.anwendung ?? z.produktName.replace(/^POLO-BOX /, "");
  const kategorie = !m.erkannt && z.produktSlug === "pbx-zubehoer" ? ZUBEHOER_KATEGORIE[z.artikelnummer ?? ""] ?? "Sonstiges" : null;
  return {
    artikelnummer: z.artikelnummer ?? "", bezeichnung: z.bezeichnung, variantId: z.variantId ?? null, produktSlug: z.produktSlug,
    anwendung, kategorie, armatur: m.armatur, fabrikat: m.fabrikat, zaehler: m.zaehler, baukoerper: m.baukoerper, rohrsystem: m.rohrsystem,
    rohrdimension: null, durchmesser: m.durchmesser, ausfuehrung: m.erkannt ? m.ausfuehrung : z.bezeichnung.replace(/^POLO-BOX /, ""),
    zusatz: m.zusatz, rohrfuehrung: m.rohrfuehrung, matchcode: z.matchcode,
  };
}

/** Eindeutige Kennung einer Box: Artikelnummer, sonst Matchcode (Artikelnummern werden später zugeordnet) */
export const boxKennung = (b: { artikelnummer?: string | null; matchcode?: string | null; bezeichnung: string }) =>
  b.artikelnummer || b.matchcode || b.bezeichnung;
