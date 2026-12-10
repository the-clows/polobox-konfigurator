import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Posten, PreisQuelle } from "../src";

// PDF- und Excel-Bibliotheken ersetzen: geprüft wird, was das Paket ihnen übergibt
const tabelle = vi.hoisted(() => ({ args: null as null | { head: string[][]; body: string[][]; foot: string[][] }, texte: [] as string[], datei: "" }));
vi.mock("jspdf", () => {
  class jsPDF {
    lastAutoTable = { finalY: 80 };
    setFont() { return this; } setFontSize() { return this; } setTextColor() { return this; } setDrawColor() { return this; } setLineWidth() { return this; }
    line() { return this; } addPage() { return this; } setPage() { return this; } getNumberOfPages() { return 1; }
    text(t: string) { tabelle.texte.push(t); return this; }
    save(name: string) { tabelle.datei = name; }
  }
  return { jsPDF };
});
vi.mock("jspdf-autotable", () => ({ autoTable: (_doc: unknown, args: typeof tabelle.args) => { tabelle.args = args; } }));
const excel = vi.hoisted(() => ({ zeilen: [] as unknown[][], datei: "" }));
vi.mock("write-excel-file/browser", () => ({
  default: (zeilen: unknown[][]) => { excel.zeilen = zeilen; return { toFile: async (n: string) => { excel.datei = n; } }; },
}));

const { excelExport, pdfExport, standardPreise } = await import("../src/export");

const posten: Posten[] = [
  { artikelnummer: "200016", matchcode: "AS12GRMEK_FF16", bezeichnung: "Box A", element: "Wasserzähler", rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk", menge: 2 },
  { artikelnummer: "200016", matchcode: "AS12GRMEK_FF16", bezeichnung: "Box A", element: "Spültisch", rohrsystem: "Geberit FlowFit", baukoerper: "Mauerwerk", menge: 1 },
  { artikelnummer: "211116", matchcode: null, bezeichnung: "POLO-BOX Montagelehre", element: "Sonstige", rohrsystem: null, baukoerper: null, menge: 1 },
];

beforeEach(() => { tabelle.args = null; tabelle.texte = []; excel.zeilen = []; });

describe("Export der Stückliste", () => {
  it("PDF mit Preisen aus einer austauschbaren Preisquelle (z. B. Preisliste in SQLite)", async () => {
    const quelle: PreisQuelle = { preisFuer: (b) => (b.matchcode ? 100 : null), PREISLISTE_HINWEIS: "Preise laut Testliste" };
    await pdfExport(posten, "EFH Muster", { preise: async () => quelle, kopfLabel: "Bauvorhaben" });
    expect(tabelle.args!.head[0]).toEqual(["Pos.", "Element", "Matchcode", "Artikelnr.", "Bezeichnung", "Menge", "Einzelpreis", "Gesamtpreis"]);
    expect(tabelle.args!.body[0]!.slice(-2)).toEqual([expect.stringMatching(/100,00/), expect.stringMatching(/200,00/)]);
    expect(tabelle.args!.body[2]!.slice(-2)).toEqual(["a. A.", "a. A."]);
    expect(tabelle.args!.foot[0]!.at(-1)).toMatch(/300,00/);
    expect(tabelle.texte).toContain("Preise laut Testliste");
    expect(tabelle.texte).toContain("EFH Muster");
  });

  it("PDF ohne Preise (eigenständige Seite)", async () => {
    await pdfExport(posten, "", { preise: null, kopfLabel: "Projekt" });
    expect(tabelle.args!.head[0]).toHaveLength(6);
    expect(tabelle.args!.foot[0]).toEqual(["", "", "", "", "Summe", "4 Stk."]);
  });

  it("Standard-Preisquelle ist die Preisliste aus @poloplast/domain", async () => {
    const p = await standardPreise();
    expect(p!.PREISLISTE_HINWEIS).toMatch(/Preisliste/);
    expect(typeof p!.preisFuer({ matchcode: "AS12GRMEK_FF16" })).toBe("number");
  });

  it("Excel fasst gleiche Boxen zusammen (Menge, Matchcode, Bezeichnung)", async () => {
    const n = await excelExport(posten, "EFH Müller / Bad");
    expect(n).toBe(2);
    expect(excel.zeilen.slice(1).map((z) => (z as { value: unknown }[]).map((c) => c.value))).toEqual([
      [3, "AS12GRMEK_FF16", "Box A"],
      [1, "211116", "POLO-BOX Montagelehre"],
    ]);
    expect(excel.datei).toMatch(/^POLO-BOX_Stueckliste_EFH_Muller_Bad_\d{4}-\d{2}-\d{2}\.xlsx$/);
  });
});
