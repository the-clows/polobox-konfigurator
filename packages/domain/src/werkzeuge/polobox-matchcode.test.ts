import { describe, expect, it } from "vitest";
import artikel from "../../../../data/polobox/artikel.json";
import { durchmesserAus } from "./polobox";
import { ROHRSYSTEME, boxAusZeile, dekodiereMatchcode } from "./polobox-matchcode";

type Alt = { artikelnummer: string; matchcode: string; bezeichnung: string; anwendung: string; armatur: string | null; fabrikat: string | null; baukoerper: string | null;
  rohrsystem: string | null; rohrdimension: string | null; ausfuehrung: string | null; zusatz: string | null; rohrfuehrung: string | null };
const alt = artikel.artikel as unknown as Alt[];

describe("POLO-BOX Matchcode", () => {
  it("liest alle 1.256 Testboxen genauso wie die bisherige Auswertung der Bezeichnung", () => {
    const abweichend = alt.filter((a) => {
      const m = dekodiereMatchcode(a.matchcode);
      const soll = [a.anwendung, a.armatur, a.fabrikat, a.baukoerper, a.rohrsystem, durchmesserAus(a.rohrdimension), a.ausfuehrung, a.zusatz, a.rohrfuehrung];
      const ist = [m.anwendung, m.armatur, m.fabrikat, m.baukoerper, m.rohrsystem, m.durchmesser, m.ausfuehrung, m.zusatz, m.rohrfuehrung];
      return !m.erkannt || JSON.stringify(soll) !== JSON.stringify(ist);
    });
    expect(abweichend.map((a) => a.matchcode)).toEqual([]);
  });
  it("Rohr-Zusatz: System, Durchmesser, doppelter Anschluss, rohrsystem-unabhängig", () => {
    expect(dekodiereMatchcode("WTHEKEWPKSBUA8_RR17")).toMatchObject({ rohrsystem: "Roth Alu-Laser plus", rohrsystemKuerzel: "RR", durchmesser: "17 mm", baukoerper: "Hybrid", ausfuehrung: "Mittelabstand 8 cm" });
    expect(dekodiereMatchcode("FWMPKB32OU_KE25KE20")).toMatchObject({ durchmesser: "25 mm", durchmesser2: "20 mm", ausfuehrung: "Fernwärmespeicher" });
    expect(dekodiereMatchcode("ASWZ34GRALLMTEKEW_")).toMatchObject({ rohrsystem: null, zaehler: "Allmess", ausfuehrung: '3/4"', zusatz: "Kalt- und Warmwasser", baukoerper: "Trockenbau" });
    expect(dekodiereMatchcode("WTUPABWTPKSB_")).toMatchObject({ anwendung: "Waschtisch", armatur: "Unterputz", zusatz: "nur Abwasser", erkannt: true });
  });
  it("17 Rohrsysteme, Roth und TECEflex mit 17 mm", () => {
    expect(ROHRSYSTEME).toHaveLength(17);
    expect(ROHRSYSTEME.filter((r) => r.da.includes(17)).map((r) => r.kuerzel)).toEqual(["RR", "TC"]);
    expect(ROHRSYSTEME.every((r) => r.da.includes(20))).toBe(true);
  });
  it("Zubehör ohne Matchcode: Anwendung vom Produkt, Bezeichnung als Ausführung", () => {
    const b = boxAusZeile({ artikelnummer: "211116", bezeichnung: "POLO-BOX Montagelehre", produktSlug: "pbx-zubehoer", produktName: "POLO-BOX Zubehör", matchcode: null });
    expect(b).toMatchObject({ anwendung: "Zubehör", ausfuehrung: "Montagelehre", rohrsystem: null, baukoerper: null });
  });
});
