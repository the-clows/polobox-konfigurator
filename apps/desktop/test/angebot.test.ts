import { describe, expect, it } from "vitest";
import { rechne, type ArtikelZeile, type Zeile } from "../src/renderer/angebot";

const art = (id: string, listenpreis: number | null, menge = 1, kondition: ArtikelZeile["kondition"] = "keine", wert = ""): ArtikelZeile => ({
  id, typ: "artikel", element: "WC", matchcode: id, artikelnummer: "", bezeichnung: id, rohrsystem: null, baukoerper: null, menge, listenpreis, kondition, wert,
});

describe("Angebot rechnen", () => {
  it("Rabatt 1 nur auf Bruttopreis und Fixpreis brutto, nie auf Fixpreis netto; Rabatt 2 ohne Häkchen nicht auf Fixpreis netto", () => {
    const zeilen: Zeile[] = [art("A", 405.10), art("B", 76.10, 2, "fixNetto", "55"), art("C", 139, 1, "fixBrutto", "120")];
    const r = rechne({ zeilen, rabatt1: "40", rabatt2: "5", fixNettoRabattieren: false });
    // A: 405,10 × 0,60 × 0,95 · B: 55 bleibt · C: 120 × 0,60 × 0,95
    expect(r.zeilen.map((z) => z.einzel)).toEqual([230.91, 55, 68.4]);
    expect(r.zeilen[1]!.gesamt).toBe(110);
    expect(r.netto).toBe(409.31);
    expect(r.zeilen.map((z) => z.weg)).toEqual(["R1\u00a0−40\u00a0% · R2\u00a0−5\u00a0%", "Fixpreis netto", "Fixpreis brutto · R1\u00a0−40\u00a0% · R2\u00a0−5\u00a0%"]);
  });
  it("„Fixpreis netto rabattieren“: Rabatt 2 auch auf Fixpreis netto (Beispiel 55,00 → 52,25), Rabatt 1 weiterhin nicht", () => {
    const r = rechne({ zeilen: [art("B", 76.10, 2, "fixNetto", "55")], rabatt1: "40", rabatt2: "5", fixNettoRabattieren: true });
    expect(r.zeilen[0]!.einzel).toBe(52.25);
    expect(r.zeilen[0]!.weg).toBe("Fixpreis netto · R2\u00a0−5\u00a0%");
  });
  it("ältere Entwürfe: „fix“ gilt als Fixpreis netto, „rabatt“ als keine Kondition", () => {
    const r = rechne({ zeilen: [art("B", 76.10, 1, "fix" as never, "55"), art("C", 100, 1, "rabatt" as never, "45")], rabatt1: "10", rabatt2: "", fixNettoRabattieren: false });
    expect(r.zeilen.map((z) => z.einzel)).toEqual([55, 90]);
  });
  it("gegliederte Nummern unter Überschriften, Hinweise ohne Nummer, Freitext nummeriert", () => {
    const zeilen: Zeile[] = [{ id: "t1", typ: "titel", text: "Bad" }, art("A", 10), { id: "h", typ: "hinweis", text: "Lieferzeit" }, art("B", 10),
      { id: "t2", typ: "titel", text: "Küche" }, { id: "f", typ: "frei", text: "Montage" }, art("C", 10)];
    expect(rechne({ zeilen, rabatt1: "", rabatt2: "", fixNettoRabattieren: false }).zeilen.map((z) => z.pos)).toEqual(["1", "1.1", "", "1.2", "2", "2.1", "2.2"]);
    expect(rechne({ zeilen: [art("A", 1), art("B", 1)], rabatt1: "", rabatt2: "", fixNettoRabattieren: false }).zeilen.map((z) => z.pos)).toEqual(["1", "2"]);
    // ohne Überschriften fortlaufend; Positionen vor der ersten Überschrift: 0.1, 0.2 …
    expect(rechne({ zeilen: [art("A", 1), { id: "t", typ: "titel", text: "Küche" }, art("B", 1)], rabatt1: "", rabatt2: "", fixNettoRabattieren: false }).zeilen.map((z) => z.pos)).toEqual(["0.1", "1", "1.1"]);
  });
  it("ohne Listenpreis: auf Anfrage, nicht in der Summe; mit Fixpreis trotzdem gerechnet; Komma als Dezimalzeichen", () => {
    const r = rechne({ zeilen: [art("X", null), art("S", null, 1, "fixNetto", "120,50")], rabatt1: "10", rabatt2: "", fixNettoRabattieren: false });
    expect(r.aufAnfrage).toBe(1);
    expect(r.zeilen[0]!.einzel).toBeNull();
    expect(r.zeilen[1]!.einzel).toBe(120.5);
    expect(r.netto).toBe(120.5);
  });
});

import { briefanrede, formatiere, fuelle, neuesAngebot, unbekanntePlatzhalter } from "../src/renderer/angebot";
import { STANDARD_TEXTE } from "../src/renderer/texte";

describe("Anschreiben", () => {
  it("Briefanrede aus Anrede, Titel und Nachname; ohne Anrede allgemein", () => {
    expect(briefanrede({ anrede: "Herr", titel: "Ing.", ansprechpartner: "Thomas Huber" })).toBe("Sehr geehrter Herr Ing. Huber,");
    expect(briefanrede({ anrede: "Frau", titel: "", ansprechpartner: "Anna Maier" })).toBe("Sehr geehrte Frau Maier,");
    expect(briefanrede({ anrede: "", titel: "", ansprechpartner: "Anna Maier" })).toBe("Sehr geehrte Damen und Herren,");
  });
  it("Platzhalter füllen (neue und ältere Schreibweise), unbekannte erkennen", () => {
    const a = neuesAngebot(); a.projekt.bezeichnung = "EFH Muster"; a.projekt.gueltigBis = "31.01.2027";
    const b = { name: "Martin K.", funktion: "Außendienst / Gebietsleitung", telefon: "", email: "" };
    expect(fuelle(STANDARD_TEXTE.Verarbeiter.betreff!, a, b)).toBe("Projekt EFH Muster – Ihr POLO-BOX Angebot");
    expect(fuelle(STANDARD_TEXTE.Verarbeiter.gueltigkeit!, a, b)).toContain("bis 31.01.2027 unverändert gültig");
    expect(fuelle("{Projekt} · {{bearbeiter.name}}", a, b)).toBe("EFH Muster · Martin K.");
    expect(unbekanntePlatzhalter("{{projekt.bauvorhaben}} {{kunde.name}}")).toEqual(["kunde.name"]);
  });
  it("Textformat: Absätze, Aufzählung mit fettem Titel", () => {
    const b = formatiere(STANDARD_TEXTE.Verarbeiter.unternehmen!);
    expect(b.map((x) => x.art)).toEqual(["absatz", "absatz", "liste"]);
    const liste = b[2]!;
    expect(liste.art === "liste" && liste.punkte.length).toBe(5);
    expect(liste.art === "liste" && liste.punkte[0]![0]).toEqual({ text: "Qualität ohne Kompromisse:", fett: true });
  });
});
