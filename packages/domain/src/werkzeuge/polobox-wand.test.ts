import { describe, expect, it } from "vitest";
import artikel from "../../../../data/polobox/artikel.json";
import { durchmesserAus, naechsterSchritt, type Box } from "./polobox";
import { boxAusZeile } from "./polobox-matchcode";
import { WAND_BAUKOERPER, WAND_ELEMENTE, anzahlJeElement, konfiguriereListe, boxenFuerElement, boxenFuerWand, konfiguriereWandElement, rohrsystemeAus, wandHinweis, zubehoerFuer } from "./polobox-wand";

type Roh = Omit<Box, "produktSlug" | "durchmesser"> & { rohrdimension: string | null };
const boxen: Box[] = (artikel.artikel as unknown as Roh[]).map((a) => ({ ...a, produktSlug: "pbx", durchmesser: durchmesserAus(a.rohrdimension) }));

const zubehoer = (nr: string, titel: string): Box => ({ artikelnummer: nr, bezeichnung: `POLO-BOX ${titel}`, produktSlug: "pbx-zubehoer", anwendung: "Zubehör", ausfuehrung: titel });

describe("POLO-BOX Wandansicht", () => {
  it("Zubehör: Traverse beim Elektrospeicher, Waschtisch-Platte immer, Traverse nur im Trockenbau; alles Zubehör auch unter Sonstige", () => {
    const zb = [zubehoer("211111", "Elektrospeicher-Befestigungstraverse (2 Stück)"), zubehoer("211112", "Waschtisch-Befestigungsplatte"),
      zubehoer("211114", "Waschtisch-Befestigungstraverse"), zubehoer("211116", "Montagelehre")];
    const alle = [...boxen, ...zb];
    const esp = boxen.find((b) => b.ausfuehrung === "Elektrospeicher")!;
    const fw = boxen.find((b) => b.ausfuehrung === "Fernwärmespeicher")!;
    const wt = boxenFuerElement(boxen, "waschtisch")[0]!;
    expect(zubehoerFuer(alle, "speicher", esp, { rohrsystem: null, baukoerper: "Mauerwerk" }).map((b) => b.artikelnummer)).toEqual(["211111"]);
    expect(zubehoerFuer(alle, "speicher", fw, { rohrsystem: null, baukoerper: "Mauerwerk" })).toEqual([]);
    expect(zubehoerFuer(alle, "waschtisch", wt, { rohrsystem: null, baukoerper: "Mauerwerk" }).map((b) => b.artikelnummer)).toEqual(["211112"]);
    expect(zubehoerFuer(alle, "waschtisch", wt, { rohrsystem: null, baukoerper: "Trockenbau" }).map((b) => b.artikelnummer)).toEqual(["211112", "211114"]);
    expect(boxenFuerElement(alle, "sonstige").filter((b) => b.anwendung === "Zubehör").map((b) => b.artikelnummer)).toEqual(["211111", "211112", "211114", "211116"]);
  });

  it("Sonstiges Zubehör nach Kategorien: Konsolen, Werkzeug, Abflussführung direkt wählbar", () => {
    const zeile = (nr: string, titel: string) => boxAusZeile({ artikelnummer: nr, bezeichnung: `POLO-BOX ${titel}`, produktSlug: "pbx-zubehoer", produktName: "POLO-BOX Zubehör", matchcode: null });
    const zb = [zeile("211111", "Elektrospeicher-Befestigungstraverse (2 Stück)"), zeile("211112", "Waschtisch-Befestigungsplatte"), zeile("211114", "Waschtisch-Befestigungstraverse"),
      zeile("211110", "Abflussführung, L=48cm"), zeile("211113", "Befestigungsplatte Gastherme"), zeile("211115", "Befestigungszange"), zeile("211116", "Montagelehre")];
    const v = { rohrsystem: "Viega Raxofix", baukoerper: "Mauerwerk" as const };
    const erster = konfiguriereWandElement([...boxen, ...zb], v, "sonstige", {});
    const kat = erster.schritte.find((s) => s.key === "kategorie")!;
    expect(kat.optionen.map((o) => [o.label, o.anzahl])).toEqual([["Konsolen", 4], ["Werkzeug", 2], ["Abflussführung", 1]]);
    const konsolen = konfiguriereWandElement([...boxen, ...zb], v, "sonstige", { kategorie: "Konsolen" });
    expect(konsolen.schritte.find((s) => s.key === "ausfuehrung")!.optionen.map((o) => o.label))
      .toEqual(["Befestigungsplatte Gastherme", "Elektrospeicher-Befestigungstraverse (2 Stück)", "Waschtisch-Befestigungsplatte", "Waschtisch-Befestigungstraverse"]);
    const abfluss = konfiguriereWandElement([...boxen, ...zb], v, "sonstige", { kategorie: "Abflussführung" });
    expect(abfluss.treffer.map((b) => b.artikelnummer)).toEqual(["211110"]);
    // Boxen mit Matchcode haben keine Kategorie – der Schritt entfällt dort
    expect(konfiguriereWandElement(boxen, v, "wc", {}).schritte.some((s) => s.key === "kategorie")).toBe(false);
  });

  it("jede Box gehört zu genau einem Element (inkl. Sonstige)", () => {
    const summe = WAND_ELEMENTE.reduce((n, e) => n + boxenFuerElement(boxen, e.id).length, 0);
    expect(summe).toBe(boxen.length);
    expect(boxenFuerElement(boxen, "wc").length).toBe(8);
    expect(boxenFuerElement(boxen, "sonstige")).toEqual([]); // nur noch Zubehör
  });

  it("Kopfbrause und Handwaschbecken sind eigene Elemente", () => {
    expect(boxenFuerElement(boxen, "kopfbrause").length).toBe(8);
    expect(boxenFuerElement(boxen, "dusche").some((b) => b.armatur === "Kopfbrause (separat)")).toBe(false);
    expect(boxenFuerElement(boxen, "handwaschbecken").every((b) => /Handwaschbecken/.test(b.bezeichnung))).toBe(true);
    expect(boxenFuerElement(boxen, "waschtisch").some((b) => /Handwaschbecken/.test(b.bezeichnung))).toBe(false);
  });

  it("Rohrsystem und Baukörper gelten für die ganze Wand, Hybrid passt zu beiden", () => {
    expect(rohrsystemeAus(boxen).map((r) => r.wert)).toEqual(["Geberit FlowFit", "Viega Raxofix"]);
    const wand = boxenFuerWand(boxen, { rohrsystem: "Viega Raxofix", baukoerper: "Trockenbau" });
    expect(wand.every((b) => b.rohrsystem === "Viega Raxofix")).toBe(true);
    expect(new Set(wand.map((b) => b.baukoerper))).toEqual(new Set(["Trockenbau", "Hybrid"]));
  });

  it("Außenarmatur gibt es nur im Mauerwerk", () => {
    expect(anzahlJeElement(boxen, { rohrsystem: "Geberit FlowFit", baukoerper: "Trockenbau" }).aussenarmatur).toBe(0);
    expect(anzahlJeElement(boxen, { rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk" }).aussenarmatur).toBe(8);
  });

  it("Popup startet ohne Anwendung und Rohrsystem, bei Sonstige mit Anwendung", () => {
    const v = { rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk" as const };
    const dusche = konfiguriereWandElement(boxen, v, "dusche", {});
    expect(naechsterSchritt(dusche.schritte)?.key).toBe("armatur");
    expect(dusche.schritte.map((s) => s.key)).not.toContain("rohrsystem");
    const wc = konfiguriereWandElement(boxen, v, "wc", {});
    expect(wc.treffer.every((b) => b.anwendung === "WC")).toBe(true);
  });

  it("führt bis zu genau einer Box", () => {
    const v = { rohrsystem: "Viega Raxofix", baukoerper: "Trockenbau" as const };
    const r = konfiguriereWandElement(boxen, v, "waschtisch", { armatur: "Aufputz", baukoerper: "Trockenbau", durchmesser: "16 mm", ausfuehrung: "Mittelabstand 22 cm", rohrfuehrung: "Anbindung unten" });
    expect(r.treffer.map((b) => b.artikelnummer)).toEqual(["211538"]);
    expect(naechsterSchritt(r.schritte)).toBeNull();
  });
});

describe("POLO-BOX Wasserzähler", () => {
  const zaehler = (bk: "Mauerwerk" | "Trockenbau", zusatz: Partial<Box> = {}): Box => ({ artikelnummer: "", bezeichnung: "x", produktSlug: "pbx-absperrung", anwendung: "Absperrung", fabrikat: "Grohe", baukoerper: bk, ausfuehrung: '1/2"', zusatz: "Kaltwasser", ...zusatz });
  it("Zählerwahl kommt vor dem Fabrikat; im Mauerwerk Hinweis statt Zählerwahl", () => {
    const boxen = [zaehler("Trockenbau"), zaehler("Trockenbau", { zaehler: "Techem" }), zaehler("Trockenbau", { zaehler: "Ista", fabrikat: "Kludi" }), zaehler("Mauerwerk")];
    const tb = konfiguriereWandElement(boxen, { rohrsystem: null, baukoerper: "Trockenbau" }, "wasserzaehler", {});
    expect(tb.schritte[0]?.key).toBe("zaehler");
    expect(tb.schritte[0]?.optionen.map((o) => o.label)).toContain("Techem");
    expect(wandHinweis("wasserzaehler", { rohrsystem: null, baukoerper: "Mauerwerk" })).toMatch(/nur für Trockenbau/);
    expect(wandHinweis("wasserzaehler", { rohrsystem: null, baukoerper: "Trockenbau" })).toBeNull();
  });
});

describe("POLO-BOX Listenansicht", () => {
  it("übernimmt Rohrsystem und Bauweise, Schritte wie an der Wand, Anwendungen in Wand-Reihenfolge", () => {
    const v = { rohrsystem: "Viega Raxofix", baukoerper: "Trockenbau" as const };
    const r = konfiguriereListe(boxen, v, {});
    const reihenfolge = ["anwendung", "armatur", "zaehler", "fabrikat", "baukoerper", "durchmesser", "ausfuehrung", "zusatz", "rohrfuehrung"];
    const keys = r.schritte.map((s) => s.key as string);
    expect(keys).toEqual(reihenfolge.filter((k) => keys.includes(k))); // Testdaten 2026 ohne Wasserzähler
    expect(keys).not.toContain("rohrsystem");
    expect(r.schritte[0]!.optionen.map((o) => o.wert).slice(0, 4)).toEqual(["Badewanne", "Dusche", "Waschtisch", "WC"]);
    expect(r.treffer.every((b) => b.rohrsystem === "Viega Raxofix" && b.baukoerper !== "Mauerwerk")).toBe(true);
    const wt = konfiguriereListe(boxen, v, { anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: "Trockenbau", durchmesser: "16 mm", ausfuehrung: "Mittelabstand 22 cm", rohrfuehrung: "Anbindung unten" });
    expect(wt.treffer.map((b) => b.artikelnummer)).toEqual(["211538"]);
  });
  it("Bauweise: Trockenbau zuerst", () => { expect(WAND_BAUKOERPER).toEqual(["Trockenbau", "Mauerwerk"]); });
});
