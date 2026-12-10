/**
 * Angebot der PC-Anwendung: Kopfdaten, Zeilen, Konditionen und die Rechnung.
 * Preise: Listenpreis = Bruttopreis ohne MwSt. laut Preisliste; Ergebnis = Nettopreis.
 *
 * Konditionen (Entscheidung 30.11.2026, überarbeitet):
 * - Positionskondition je Zeile: keine (Bruttopreis laut Liste), Fixpreis brutto oder Fixpreis netto
 * - Rabatt 1: regulärer Rabatt, gilt für Bruttopreis und Fixpreis brutto – nie für Fixpreis netto
 * - Rabatt 2: Sonderrabatt bei Nachverhandlung, nach Rabatt 1, gilt immer für Bruttopreis und Fixpreis brutto;
 *   für Fixpreis netto nur mit „Fixpreis netto rabattieren“
 */

export type Kondition = "keine" | "fixBrutto" | "fixNetto";

export interface ArtikelZeile {
  id: string; typ: "artikel";
  element: string; matchcode: string | null; artikelnummer: string; bezeichnung: string;
  /** Positionsnummer im Leistungsverzeichnis des Kunden (frei, optional) */
  lvNr?: string;
  rohrsystem: string | null; baukoerper: string | null;
  menge: number;
  /** Listenpreis brutto je Stück; null = auf Anfrage */
  listenpreis: number | null;
  kondition: Kondition;
  /** Fixpreis (brutto bzw. netto) je Stück, als Eingabetext */
  wert: string;
  /** Sonderanfertigung (eigene SA-Nummer statt Matchcode) */
  sonder?: boolean;
}
export interface TextZeile { id: string; typ: "titel" | "hinweis" | "frei"; text: string }
export type Zeile = ArtikelZeile | TextZeile;

export interface Kunde {
  firma: string; kundennummer: string; uid: string; strasse: string; plz: string; ort: string;
  /** Ansprechpartner: Anrede (Herr/Frau/leer), Titel (z. B. Ing., DI, Mag.), Vor- und Nachname */
  anrede: "" | "Herr" | "Frau"; titel: string; ansprechpartner: string;
  telefon: string; email: string;
}
export interface Projekt { bezeichnung: string; adresse: string; lieferadresse: string; lieferWieProjekt: boolean; datum: string; gueltigBis: string; vorlage: "Verarbeiter" | "Großhandel" }
export interface Intern { status: "offen" | "versendet" | "beauftragt" | "abgelehnt"; /** Datum von „Als versendet markieren“ */ versendetAm?: string; wiedervorlage: string; grosshaendler: string; chance: string; planer: string; mitbewerber: string; innendienst: string; notizen: string }

/** Ausgabe des Angebotsblatts: Netto (mit Nettogesamtpreis) oder nur Brutto (Rabatt wird mündlich genannt) */
export type Ausgabeart = "netto" | "brutto";

export interface Angebot {
  /** Kennung in der Arbeitsdatei (Angebote speichern/öffnen) */
  id: string;
  /** Angebotsnummer, vergeben beim ersten Speichern (Kürzel-Jahr-laufende Nummer) */
  nummer?: string;
  ausgabe: Ausgabeart;
  kunde: Kunde; projekt: Projekt; intern: Intern;
  zeilen: Zeile[];
  rabatt1: string; rabatt2: string;
  /** Rabatt 2 auch auf Positionen mit Fixpreis netto */
  fixNettoRabattieren: boolean;
  /** Texte nur für dieses Angebot (Betreff, Anfangs-, Schlusstext); sonst gilt die Vorlage */
  eigeneTexte: Record<string, string>;
  saZaehler: number;
}

export const heute = () => new Date().toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });
const inTagen = (t: number) => { const d = new Date(); d.setDate(d.getDate() + t); return d.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" }); };

export function neuesAngebot(): Angebot {
  return {
    id: neueId(), ausgabe: "netto",
    kunde: { firma: "", kundennummer: "", uid: "", strasse: "", plz: "", ort: "", anrede: "", titel: "", ansprechpartner: "", telefon: "", email: "" },
    projekt: { bezeichnung: "", adresse: "", lieferadresse: "", lieferWieProjekt: true, datum: heute(), gueltigBis: inTagen(60), vorlage: "Verarbeiter" },
    intern: { status: "offen", wiedervorlage: "", grosshaendler: "", chance: "mittel", planer: "", mitbewerber: "", innendienst: "", notizen: "" },
    zeilen: [], rabatt1: "", rabatt2: "", fixNettoRabattieren: false,
    eigeneTexte: {}, saZaehler: 1,
  };
}

export const zahl = (s: string | number | null | undefined) => {
  const n = Number(String(s ?? "").trim().replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
export const neueId = () => Math.random().toString(36).slice(2, 10);
const rund = (n: number) => Math.round(n * 100) / 100;

export interface GerechneteZeile {
  zeile: Zeile;
  /** gegliederte Nummer (1, 1.1 …); leer bei Hinweisen */
  pos: string;
  /** nur Artikel: Nettopreis je Stück (gerundet), Gesamt, Weg der Rabatte */
  einzel?: number | null; gesamt?: number | null; weg?: string;
  /** nur Artikel: Listenpreis brutto je Stück (Sonderanfertigung ohne Listenpreis: Fixpreis); null = auf Anfrage */
  listen?: number | null;
}
export interface Rechnung {
  zeilen: GerechneteZeile[];
  listenwert: number; nachPositionen: number; nachRabatt1: number; netto: number;
  aufAnfrage: number; artikel: number; stueck: number;
}

/** Nummern und Preise. Ohne Überschrift beginnt die Gliederung bei 1. Preise je Stück auf Cent gerundet. */
/** Kondition einer Zeile; ältere Entwürfe („fix“, „rabatt“) werden übernommen als Fixpreis netto bzw. keine */
export const konditionVon = (z: ArtikelZeile): Kondition => {
  const k = z.kondition as string;
  return k === "fixBrutto" || k === "fixNetto" ? k : k === "fix" ? "fixNetto" : "keine";
};

export function rechne(a: Pick<Angebot, "zeilen" | "rabatt1" | "rabatt2" | "fixNettoRabattieren">): Rechnung {
  const r1 = zahl(a.rabatt1) / 100, r2 = zahl(a.rabatt2) / 100;
  // Nummerierung (Vorgabe 01.12.2026): ohne Überschriften 1, 2, 3 …; mit Überschriften diese 1, 2, 3 … und die Positionen
  // darunter 1.1, 1.2, 2.1 … – Positionen vor der ersten Überschrift bekommen dann 0.1, 0.2 …
  const mitTiteln = a.zeilen.some((z) => z.typ === "titel");
  let g = 0, n = 0;
  const nr = () => { n += 1; return mitTiteln ? `${g}.${n}` : String(n); };
  const r: Rechnung = { zeilen: [], listenwert: 0, nachPositionen: 0, nachRabatt1: 0, netto: 0, aufAnfrage: 0, artikel: 0, stueck: 0 };
  for (const z of a.zeilen) {
    if (z.typ !== "artikel") {
      if (z.typ === "titel") { g += 1; n = 0; r.zeilen.push({ zeile: z, pos: String(g) }); }
      else if (z.typ === "hinweis") r.zeilen.push({ zeile: z, pos: "" });
      else r.zeilen.push({ zeile: z, pos: nr() });
      continue;
    }
    const pos = nr();
    r.artikel += 1; r.stueck += z.menge;
    const kond = konditionVon(z);
    if (z.listenpreis === null && kond === "keine") { r.aufAnfrage += 1; r.zeilen.push({ zeile: z, pos, einzel: null, gesamt: null, weg: "auf Anfrage", listen: null }); continue; }
    const L = z.listenpreis ?? zahl(z.wert); // ohne Listenpreis (Sonderanfertigung): Fixpreis zählt als Listenwert
    const e0 = kond === "keine" ? L : zahl(z.wert);
    const mitR1 = kond !== "fixNetto";
    const mitR2 = kond !== "fixNetto" || a.fixNettoRabattieren;
    const e1 = mitR1 ? e0 * (1 - r1) : e0;
    const einzel = rund(mitR2 ? e1 * (1 - r2) : e1);
    const gesamt = rund(einzel * z.menge);
    r.listenwert += L * z.menge; r.nachPositionen += e0 * z.menge; r.nachRabatt1 += e1 * z.menge; r.netto += gesamt;
    const weg = [kond === "fixNetto" ? "Fixpreis netto" : kond === "fixBrutto" ? "Fixpreis brutto" : "", mitR1 && r1 ? `R1\u00a0−${a.rabatt1}\u00a0%` : "", mitR2 && r2 ? `R2\u00a0−${a.rabatt2}\u00a0%` : ""].filter(Boolean).join(" · ");
    r.zeilen.push({ zeile: z, pos, einzel, gesamt, weg, listen: L });
  }
  r.listenwert = rund(r.listenwert); r.nachPositionen = rund(r.nachPositionen); r.nachRabatt1 = rund(r.nachRabatt1); r.netto = rund(r.netto);
  return r;
}

export const euro = (n: number | null | undefined) => (n === null || n === undefined ? "a. A." : n.toLocaleString("de-AT", { style: "currency", currency: "EUR" }));

/** Zeile duplizieren: Kopie (neue Kennung) direkt darunter */
export function dupliziere(zeilen: Zeile[], id: string, neu = neueId): Zeile[] {
  const i = zeilen.findIndex((z) => z.id === id);
  if (i < 0) return zeilen;
  const n = zeilen.slice();
  n.splice(i + 1, 0, { ...zeilen[i]!, id: neu() });
  return n;
}

/** Zeile verschieben (Drag and Drop): vor oder nach die Zielzeile */
export function verschiebe(zeilen: Zeile[], id: string, zielId: string, danach: boolean): Zeile[] {
  if (id === zielId) return zeilen;
  const z = zeilen.find((x) => x.id === id);
  if (!z) return zeilen;
  const rest = zeilen.filter((x) => x.id !== id);
  const j = rest.findIndex((x) => x.id === zielId);
  if (j < 0) return zeilen;
  rest.splice(danach ? j + 1 : j, 0, z);
  return rest;
}

/** Eintrag der Arbeitsdatei: das ganze Angebot und der Zeitpunkt des Speicherns */
export interface ArchivEintrag { angebot: Angebot; gespeichertAm: string }

/** Inhaltlich gleich (Reihenfolge der Felder egal) – für „ungespeicherte Änderungen“ */
export function gleich(a: unknown, b: unknown): boolean {
  const norm = (v: unknown): unknown => (Array.isArray(v) ? v.map(norm) : v && typeof v === "object"
    ? Object.fromEntries(Object.entries(v as Record<string, unknown>).filter(([, w]) => w !== undefined).sort(([x], [y]) => (x < y ? -1 : 1)).map(([k, w]) => [k, norm(w)])) : v);
  return JSON.stringify(norm(a)) === JSON.stringify(norm(b));
}

/** Nächste Angebotsnummer je Mitarbeiter und Jahr, z. B. MK-2026-001 (höchste vergebene oder gespeicherte + 1) */
export function naechsteNummer(kuerzel: string, jahr: number, zaehler: Record<string, number>, archiv: ArchivEintrag[]): { nummer: string; schluessel: string; n: number } {
  const k = (kuerzel.trim() || "PP").toUpperCase().replace(/[^A-Z0-9]/g, "") || "PP";
  const schluessel = `${k}-${jahr}`;
  const muster = new RegExp(`^${schluessel}-(\\d+)$`);
  const imArchiv = archiv.reduce((m, e) => Math.max(m, Number(muster.exec(e.angebot.nummer ?? "")?.[1] ?? 0)), 0);
  const n = Math.max(zaehler[schluessel] ?? 0, imArchiv) + 1;
  return { nummer: `${schluessel}-${String(n).padStart(3, "0")}`, schluessel, n };
}

/** Angebot in der Arbeitsdatei speichern (gleiche Kennung wird ersetzt), neueste zuerst */
export function imArchiv(archiv: ArchivEintrag[], a: Angebot, jetzt: string): ArchivEintrag[] {
  return [{ angebot: a, gespeichertAm: jetzt }, ...archiv.filter((e) => e.angebot.id !== a.id)];
}

/** Briefanrede aus Register 1: „Sehr geehrter Herr Ing. Huber“, ohne Anrede „Sehr geehrte Damen und Herren“ */
export function briefanrede(k: Pick<Kunde, "anrede" | "titel" | "ansprechpartner">) {
  const nachname = (k.ansprechpartner ?? "").trim().split(/\s+/).filter(Boolean).pop();
  if (!k.anrede || !nachname) return "Sehr geehrte Damen und Herren,";
  return `${k.anrede === "Herr" ? "Sehr geehrter Herr" : "Sehr geehrte Frau"} ${[k.titel?.trim(), nachname].filter(Boolean).join(" ")},`;
}

/** Empfänger-Zeile „z. H.“: Anrede Titel Vor- und Nachname */
export const zuHanden = (k: Kunde) => (k.ansprechpartner?.trim() ? `z. H. ${[k.anrede, k.titel, k.ansprechpartner].filter(Boolean).join(" ")}` : "");

export interface Bearbeiter { name: string; funktion: string; telefon: string; email: string }

/** Platzhalter {{…}} ersetzen; ältere Schreibweise {Kunde} usw. wird mit übernommen. Unbekannte bleiben stehen. */
export function fuelle(text: string, a: Angebot, b: Bearbeiter) {
  const werte: Record<string, string> = {
    "kunde.firma": a.kunde.firma, "kunde.ansprechpartner": [a.kunde.titel, a.kunde.ansprechpartner].filter(Boolean).join(" "),
    "projekt.bauvorhaben": a.projekt.bezeichnung, "angebot.nummer": a.nummer || "(Entwurf)", "angebot.datum": a.projekt.datum, "angebot.gueltigBis": a.projekt.gueltigBis,
    "bearbeiter.name": b.name, "bearbeiter.funktion": b.funktion, "bearbeiter.telefon": b.telefon, "bearbeiter.email": b.email,
  };
  const alt: Record<string, string> = { Kunde: "kunde.firma", Ansprechpartner: "kunde.ansprechpartner", Projekt: "projekt.bauvorhaben", Angebotsnummer: "angebot.nummer",
    "Gültig bis": "angebot.gueltigBis", Datum: "angebot.datum", Bearbeiter: "bearbeiter.name", Funktion: "bearbeiter.funktion", Telefon: "bearbeiter.telefon", "E-Mail": "bearbeiter.email" };
  return text
    .replace(/\{\{\s*([\w.]+)\s*\}\}/g, (m, k: string) => werte[k] ?? m)
    .replace(/\{([^{}]+)\}/g, (m, k: string) => (alt[k] ? werte[alt[k]!] ?? m : m));
}

/** Unbekannte Platzhalter (z. B. Tippfehler) im Text */
export const unbekanntePlatzhalter = (text: string) =>
  [...text.matchAll(/\{\{\s*([\w.]+)\s*\}\}/g)].map((m) => m[1]!).filter((k) => !/^(kunde\.(firma|ansprechpartner)|projekt\.bauvorhaben|angebot\.(nummer|datum|gueltigBis)|bearbeiter\.(name|funktion|telefon|email))$/.test(k));

/** Textformat: Leerzeile = Absatz, „- “ = Aufzählungspunkt, **fett**; einzelne Zeilenumbrüche bleiben erhalten */
export type Stueck = { text: string; fett: boolean };
export type Textblock = { art: "absatz"; zeilen: Stueck[][] } | { art: "liste"; punkte: Stueck[][] };
const stuecke = (zeile: string): Stueck[] => zeile.split(/(\*\*[^*]+\*\*)/).filter(Boolean).map((t) => (t.startsWith("**") && t.endsWith("**") && t.length > 4 ? { text: t.slice(2, -2), fett: true } : { text: t, fett: false }));
export function formatiere(text: string): Textblock[] {
  const bloecke: Textblock[] = [];
  for (const absatz of text.replace(/\r/g, "").split(/\n\s*\n/)) {
    let aktuell: Textblock | null = null;
    for (const zeile of absatz.split("\n")) {
      const punkt = /^\s*[-•]\s+(.*)$/.exec(zeile);
      if (punkt) {
        if (aktuell?.art !== "liste") { aktuell = { art: "liste", punkte: [] }; bloecke.push(aktuell); }
        aktuell.punkte.push(stuecke(punkt[1]!));
      } else {
        if (aktuell?.art !== "absatz") { aktuell = { art: "absatz", zeilen: [] }; bloecke.push(aktuell); }
        aktuell.zeilen.push(stuecke(zeile));
      }
    }
  }
  return bloecke.filter((b) => (b.art === "liste" ? b.punkte.length : b.zeilen.some((z) => z.some((s) => s.text.trim()))));
}
