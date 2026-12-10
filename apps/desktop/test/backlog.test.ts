import { describe, expect, it } from "vitest";
import { dupliziere, gleich, imArchiv, naechsteNummer, neuesAngebot, verschiebe, type ArtikelZeile, type Zeile } from "../src/renderer/angebot";
import { angebotsblatt } from "../src/renderer/angebot-pdf";
import { aktualisiereTexte, STANDARD_TEXTE, type Texte } from "../src/renderer/texte";

const art = (id: string, listenpreis: number | null, menge = 1, kondition: ArtikelZeile["kondition"] = "keine", wert = ""): ArtikelZeile => ({
  id, typ: "artikel", element: "WC", matchcode: `MC-${id}`, artikelnummer: `AN-${id}`, bezeichnung: `POLO-BOX ${id}`, rohrsystem: null, baukoerper: null, menge, listenpreis, kondition, wert,
});
const ids = (l: Zeile[]) => l.map((z) => z.id);

describe("Positionen", () => {
  it("Duplizieren setzt die Kopie direkt darunter, mit neuer Kennung und gleichen Werten", () => {
    const l: Zeile[] = [art("A", 10), art("B", 20, 3, "fixNetto", "15"), art("C", 30)];
    const n = dupliziere(l, "B", () => "B2");
    expect(ids(n)).toEqual(["A", "B", "B2", "C"]);
    expect({ ...n[2], id: "B" }).toEqual(l[1]);
  });
  it("Verschieben vor oder nach die Zielzeile", () => {
    const l: Zeile[] = [art("A", 1), art("B", 1), art("C", 1), art("D", 1)];
    expect(ids(verschiebe(l, "D", "A", false))).toEqual(["D", "A", "B", "C"]);
    expect(ids(verschiebe(l, "A", "C", true))).toEqual(["B", "C", "A", "D"]);
    expect(ids(verschiebe(l, "B", "B", true))).toEqual(["A", "B", "C", "D"]);
  });
});

describe("Arbeitsdatei", () => {
  it("Speichern ersetzt dasselbe Angebot und stellt es an den Anfang", () => {
    const a = { ...neuesAngebot(), id: "a1" }, b = { ...neuesAngebot(), id: "b1" };
    let archiv = imArchiv([], a, "01.12.2026, 08:00");
    archiv = imArchiv(archiv, b, "01.12.2026, 08:05");
    archiv = imArchiv(archiv, { ...a, rabatt1: "30" }, "01.12.2026, 08:10");
    expect(archiv.map((e) => [e.angebot.id, e.gespeichertAm])).toEqual([["a1", "01.12.2026, 08:10"], ["b1", "01.12.2026, 08:05"]]);
    expect(archiv[0]!.angebot.rabatt1).toBe("30");
  });
  it("Vergleich unabhängig von der Reihenfolge der Felder", () => {
    expect(gleich({ a: 1, b: { c: [1, 2] } }, { b: { c: [1, 2] }, a: 1 })).toBe(true);
    expect(gleich({ a: 1 }, { a: 2 })).toBe(false);
  });
});

describe("Angebotsblatt", () => {
  const a = { ...neuesAngebot(), rabatt1: "40", zeilen: [{ id: "t", typ: "titel", text: "Bad" }, art("A", 100, 2), art("B", null)] as Zeile[] };
  it("Netto: Spalten mit Nettogesamtpreis, Summe netto", () => {
    const b = angebotsblatt({ ...a, ausgabe: "netto" });
    expect(b.kopf).toEqual(["Pos.", "Menge", "Bezeichnung", "Matchcode", "Artikelnummer", "Listenpreis", "Nettogesamtpreis"]);
    expect(b.zeilen[1]).toMatchObject({ art: "artikel", pos: "1.1", menge: 2, matchcode: "MC-A", artikelnummer: "AN-A", listen: 100, gesamt: 120 });
    expect(b.zeilen[2]).toMatchObject({ listen: null, gesamt: null });
    expect([b.summeText, b.summe]).toEqual(["Angebotssumme netto, ohne MwSt.", 120]);
  });
  it("Brutto: ohne Nettogesamtpreis, Summe der Listenpreise", () => {
    const b = angebotsblatt({ ...a, ausgabe: "brutto" });
    expect(b.kopf).not.toContain("Nettogesamtpreis");
    expect(b.kopfBlatt).toEqual(["Pos.", "Menge", "Artikelnummer  Matchcode / Bezeichnung", "Listenpreis", "Gesamtpreis"]);
    expect(b.zeilen[1]).toMatchObject({ listen: 100, gesamt: 200 });
    expect(b.zeilen[2]).toMatchObject({ listen: null, gesamt: null });
    expect([b.summeText, b.summe]).toEqual(["Summe brutto, ohne MwSt.", 200]);
  });
  it("Brutto: bei Fixpreis brutto steht der Fixpreis, Summe damit; Netto zeigt weiter den Listenpreis", () => {
    const zeilen = [art("A", 100, 2, "fixBrutto", "80"), art("B", 50, 1, "fixNetto", "30"), art("C", 10, 3)] as Zeile[];
    const b = angebotsblatt({ ...neuesAngebot(), zeilen, ausgabe: "brutto" });
    expect(b.zeilen.map((z) => (z.art === "artikel" ? z.listen : null))).toEqual([80, 50, 10]);
    expect(b.zeilen.map((z) => (z.art === "artikel" ? z.gesamt : null))).toEqual([160, 50, 30]);
    expect(b.summe).toBe(240);
    const n = angebotsblatt({ ...neuesAngebot(), zeilen, ausgabe: "netto" });
    expect(n.zeilen.map((z) => (z.art === "artikel" ? z.listen : null))).toEqual([100, 50, 10]);
  });
});

describe("Texte", () => {
  const alt = {
    gueltigkeit: "Die im Angebot angeführten Preise bleiben bei Einhaltung der vereinbarten Rahmenbedingungen bis {{angebot.gueltigBis}} unverändert gültig.",
    schluss: "Auf Basis Ihrer Projektanforderungen bieten wir Ihnen gerne unsere Produkte zu den nachfolgenden Konditionen an.\n\nWir freuen uns auf die gemeinsame Umsetzung Ihres Projekts.\nBei Fragen oder für weitere Abstimmungen stehen wir Ihnen jederzeit gerne persönlich zur Verfügung.",
  };
  it("Neue Gültigkeit für Verarbeiter, der Satz „Auf Basis …“ steht nur noch dort", () => {
    const v = STANDARD_TEXTE.Verarbeiter;
    expect(v.gueltigkeit).toMatch(/^Auf Basis Ihrer Projektanforderungen .* Großhandelspartner Ihrer Wahl\.$/);
    expect(v.schluss).not.toContain("Auf Basis");
    expect(STANDARD_TEXTE.Großhandel.gueltigkeit).not.toContain("Großhandelspartner");
  });
  it("Unverändert gespeicherte alte Standardtexte werden ersetzt, eigene bleiben", () => {
    const t: Texte = { ...STANDARD_TEXTE, Verarbeiter: { ...STANDARD_TEXTE.Verarbeiter, ...alt } };
    expect(aktualisiereTexte(t).Verarbeiter).toEqual(STANDARD_TEXTE.Verarbeiter);
    const eigen: Texte = { ...STANDARD_TEXTE, Verarbeiter: { ...STANDARD_TEXTE.Verarbeiter, gueltigkeit: "Eigener Text", schluss: alt.schluss } };
    const n = aktualisiereTexte(eigen).Verarbeiter;
    expect(n.gueltigkeit).toBe("Eigener Text");
    expect(n.schluss).toBe(STANDARD_TEXTE.Verarbeiter.schluss);
    expect(aktualisiereTexte(STANDARD_TEXTE)).toBe(STANDARD_TEXTE);
  });
});

describe("Angebotsnummer", () => {
  it("je Kürzel und Jahr fortlaufend, höchste aus Zähler oder Arbeitsdatei + 1", () => {
    expect(naechsteNummer("mk", 2026, {}, []).nummer).toBe("MK-2026-001");
    expect(naechsteNummer("mk", 2026, { "MK-2026": 4 }, []).nummer).toBe("MK-2026-005");
    const archiv = [{ angebot: { ...neuesAngebot(), nummer: "MK-2026-012" }, gespeichertAm: "" }];
    expect(naechsteNummer("MK", 2026, { "MK-2026": 4 }, archiv)).toEqual({ nummer: "MK-2026-013", schluessel: "MK-2026", n: 13 });
    expect(naechsteNummer("ab", 2026, {}, archiv).nummer).toBe("AB-2026-001");
    expect(naechsteNummer("", 2027, {}, []).nummer).toBe("PP-2027-001");
  });
  it("Angebotsblatt mit Nummer, Erfassungs- und Gültigkeitsdatum; Artikel zweizeilig", () => {
    const b = angebotsblatt({ ...neuesAngebot(), nummer: "MK-2026-007", projekt: { ...neuesAngebot().projekt, datum: "01.12.2026", gueltigBis: "30.01.2027" } });
    expect(b.kenndaten).toEqual([["Angebot Nr.", "MK-2026-007"], ["Erfasst am", "01.12.2026"], ["Gültig bis", "30.01.2027"]]);
    expect(b.kopfBlatt).toEqual(["Pos.", "Menge", "Artikelnummer  Matchcode / Bezeichnung", "Listenpreis", "Nettogesamtpreis"]);
  });
});

describe("Liefer- und Zahlungsbedingungen", () => {
  it("Lieferung in beiden Vorlagen, Zahlung nur Großhandel; alte Platzhalter werden ersetzt, eigene Texte bleiben", () => {
    expect(STANDARD_TEXTE.Verarbeiter.zahlung).toBe("");
    expect(STANDARD_TEXTE.Großhandel.zahlung).toMatch(/^Die Verrechnung der POLO-BOX erfolgt über den beauftragten Großhandelspartner\./);
    for (const v of ["Verarbeiter", "Großhandel"] as const) {
      expect(STANDARD_TEXTE[v].lieferung).toContain("**Streckenlieferung**");
      expect(STANDARD_TEXTE[v].lieferung).toContain("ausschließlich über den beauftragten Großhandelspartner.");
    }
    const alt: Texte = {
      Verarbeiter: { ...STANDARD_TEXTE.Verarbeiter, zahlung: "[Zahlungsbedingungen – Text folgt vom Auftraggeber]", lieferung: "Eigene Lieferbedingungen" },
      Großhandel: { ...STANDARD_TEXTE.Großhandel, zahlung: "[Zahlungsbedingungen Großhandel – Text folgt vom Auftraggeber]", lieferung: "[Lieferbedingungen Großhandel – Text folgt vom Auftraggeber]" },
    };
    const n = aktualisiereTexte(alt);
    expect(n.Verarbeiter.zahlung).toBe("");
    expect(n.Verarbeiter.lieferung).toBe("Eigene Lieferbedingungen");
    expect(n.Großhandel.zahlung).toBe(STANDARD_TEXTE.Großhandel.zahlung);
    expect(n.Großhandel.lieferung).toBe(STANDARD_TEXTE.Großhandel.lieferung);
  });
});

describe("Rechtliche Hinweise", () => {
  it("Verweis auf AGB und Datenschutzerklärung statt Volltext; alte Bausteine werden umgestellt", () => {
    expect(STANDARD_TEXTE.Verarbeiter.rechtliches).toContain("www.poloplast.com/agb.html");
    expect(STANDARD_TEXTE.Verarbeiter.rechtliches).toContain("www.poloplast.com/datenschutz.html");
    expect(STANDARD_TEXTE.Großhandel.rechtliches).toMatch(/^Es gelten die im Rahmenvertrag mit POLOPLAST vereinbarten Bedingungen\.\n/);
    const { rechtliches: _r, ...ohne } = STANDARD_TEXTE.Verarbeiter;
    const alt: Texte = { ...STANDARD_TEXTE, Verarbeiter: { ...ohne, agb: "[Allgemeine Geschäftsbedingungen – Text folgt vom Auftraggeber]", datenschutz: "x" } };
    const n = aktualisiereTexte(alt).Verarbeiter;
    expect(n.rechtliches).toBe(STANDARD_TEXTE.Verarbeiter.rechtliches);
    expect("agb" in n || "datenschutz" in n).toBe(false);
  });
});

describe("LV-Nr. und Nummerierung", () => {
  it("Spalte LV-Nr. nach Pos., nur wenn eine Position eine LV-Nr. hat; fortlaufende Nummern ohne Überschriften", () => {
    const ohne = angebotsblatt({ ...neuesAngebot(), zeilen: [art("A", 10), art("B", 20)] });
    expect(ohne.lv).toBe(false);
    expect(ohne.kopfBlatt[1]).toBe("Menge");
    expect(ohne.zeilen.map((z) => z.pos)).toEqual(["1", "2"]);
    const mit = angebotsblatt({ ...neuesAngebot(), zeilen: [{ id: "t", typ: "titel", text: "Bad" }, { ...art("A", 10), lvNr: " 01.02.0010 " }, art("B", 20)] });
    expect(mit.lv).toBe(true);
    expect(mit.kopfBlatt.slice(0, 3)).toEqual(["Pos.", "LV-Nr.", "Menge"]);
    expect(mit.kopf.slice(0, 3)).toEqual(["Pos.", "LV-Nr.", "Menge"]);
    expect(mit.zeilen.map((z) => [z.pos, z.art === "artikel" ? z.lvNr : null])).toEqual([["1", null], ["1.1", "01.02.0010"], ["1.2", ""]]);
  });
});
