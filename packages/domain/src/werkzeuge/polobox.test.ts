import { describe, expect, it } from "vitest";
import artikel from "../../../../data/polobox/artikel.json";
import { OHNE, durchmesserAus, konfiguriereBox, naechsterSchritt, type Box } from "./polobox";

type Roh = Omit<Box, "produktSlug" | "durchmesser"> & { rohrdimension: string | null };
const boxen: Box[] = (artikel.artikel as unknown as Roh[]).map((a) => ({ ...a, produktSlug: "pbx", durchmesser: durchmesserAus(a.rohrdimension) }));

describe("POLO-BOX Konfigurator", () => {
  it("startet mit allen Anwendungen, WC ist eigene Anwendung", () => {
    const r = konfiguriereBox(boxen, {});
    expect(r.treffer).toHaveLength(1256);
    expect(r.schritte[0]?.optionen.map((o) => o.wert)).toContain("WC");
    expect(naechsterSchritt(r.schritte)?.key).toBe("anwendung");
  });
  it("Durchmesser ohne Wandstärke", () => {
    expect(durchmesserAus("16 x 2,2")).toBe("16 mm");
    expect(durchmesserAus("20 x 2,0")).toBe("20 mm");
  });
  it("Dusche: zuerst Unterputz/Aufputz, bei Unterputz das Fabrikat", () => {
    const r = konfiguriereBox(boxen, { anwendung: "Dusche" });
    expect(r.schritte[1]?.key).toBe("armatur");
    expect(r.schritte[1]?.optionen.map((o) => o.wert).slice(0, 2)).toEqual(["Unterputz", "Aufputz"]);
    const up = konfiguriereBox(boxen, { anwendung: "Dusche", armatur: "Unterputz" });
    expect(up.schritte[2]?.key).toBe("fabrikat");
    expect(up.schritte[2]?.optionen.map((o) => o.wert)).toContain("Hansgrohe iBox universal 2");
    const ap = konfiguriereBox(boxen, { anwendung: "Dusche", armatur: "Aufputz" });
    expect(ap.schritte.map((s) => s.key)).not.toContain("fabrikat");
  });
  it("Ausführungen in der vorgegebenen Reihenfolge", () => {
    const r = konfiguriereBox(boxen, { anwendung: "Dusche", armatur: "Unterputz", fabrikat: "Grohe Rapido", baukoerper: "Mauerwerk", rohrsystem: "Geberit FlowFit", durchmesser: "16 mm" });
    expect(r.schritte.find((s) => s.key === "ausfuehrung")?.optionen.map((o) => o.wert))
      .toEqual(["Handbrause unten 15 cm", "Handbrause unten 20 cm", "Handbrause links", "Handbrause rechts", "3 Rohre nach unten"]);
  });
  it("führt zu genau einer Box (Waschtisch behindertengerecht, Raxofix 16)", () => {
    const r = konfiguriereBox(boxen, { anwendung: "Waschtisch", armatur: "Aufputz", baukoerper: "Trockenbau", rohrsystem: "Viega Raxofix", durchmesser: "16 mm", ausfuehrung: "Mittelabstand 22 cm", rohrfuehrung: "Anbindung unten" });
    expect(r.treffer.map((b) => b.artikelnummer)).toEqual(["211538"]);
    expect(r.schritte.find((s) => s.key === "zusatz")?.automatisch).toBe(true);
    expect(naechsterSchritt(r.schritte)).toBeNull();
  });
  it("„ohne Zusatz“ ist wählbar, wenn es gemischt ist", () => {
    const r = konfiguriereBox(boxen, { anwendung: "Dusche", armatur: "Unterputz", fabrikat: "Grohe Rapido", baukoerper: "Mauerwerk", rohrsystem: "Geberit FlowFit", durchmesser: "16 mm", ausfuehrung: "Handbrause links" });
    const z = r.schritte.find((s) => s.key === "zusatz");
    expect(z?.optionen.map((o) => o.label)).toEqual(["ohne Zusatz", "mit Kopfbrause"]);
    const f = konfiguriereBox(boxen, { anwendung: "Dusche", armatur: "Unterputz", fabrikat: "Grohe Rapido", baukoerper: "Mauerwerk", rohrsystem: "Geberit FlowFit", durchmesser: "16 mm", ausfuehrung: "Handbrause links", zusatz: OHNE });
    expect(f.treffer).toHaveLength(1);
  });
  it("jede vollständige Auswahl ergibt genau eine Box", () => {
    const keys = ["anwendung", "armatur", "fabrikat", "baukoerper", "rohrsystem", "durchmesser", "ausfuehrung", "zusatz", "rohrfuehrung"] as const;
    const sig = (b: Box) => keys.map((k) => b[k] ?? "").join("|");
    expect(new Set(boxen.map(sig)).size).toBe(boxen.length);
  });
});
