import { boxKennung } from "@poloplast/domain/werkzeuge";
import type { PreisQuelle } from "./host";
import type { Posten } from "./stueckliste";

/** Standard-Preisquelle: POLO-BOX Preisliste aus @poloplast/domain (erst beim Export geladen) */
export const standardPreise = (): Promise<PreisQuelle | null> => import("@poloplast/domain/polobox-preise");

/** PDF (A4 hoch) mit Kopf, Tabelle und Fußzeile – jsPDF wird erst beim Export geladen */
export async function pdfExport(posten: Posten[], bauvorhaben: string, opt: { preise: (() => Promise<PreisQuelle | null>) | null; kopfLabel: string } = { preise: standardPreise, kopfLabel: "Bauvorhaben" }) {
  // Preise werden erst hier nachgeladen – in der Oberfläche erscheinen sie nicht
  const [{ jsPDF }, { autoTable }, preisModul] = await Promise.all([import("jspdf"), import("jspdf-autotable"), opt.preise ? opt.preise() : Promise.resolve(null)]);
  const euro = (n: number) => n.toLocaleString("de-AT", { style: "currency", currency: "EUR" });
  const doc = new jsPDF({ unit: "mm", format: "a4", orientation: "landscape" }); // quer: Matchcode passt einzeilig
  const rechts = 282, unten = 200;
  const blau: [number, number, number] = [1, 86, 147];
  const heute = new Date();
  const datum = heute.toLocaleDateString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric" });
  const eindeutig = (f: (p: Posten) => string | null) => [...new Set(posten.map(f).filter(Boolean))].join(", ") || "–";

  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...blau).text("POLOPLAST", 15, 16);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(90).text("POLO-BOX Konfigurator", rechts, 16, { align: "right" });
  doc.setDrawColor(...blau).setLineWidth(0.6).line(15, 19, rechts, 19);
  doc.setFont("helvetica", "bold").setFontSize(18).setTextColor(20).text("POLO-BOX Stückliste", 15, 30);

  const kopf: [string, string][] = [
    ...(bauvorhaben.trim() ? [[opt.kopfLabel, bauvorhaben.trim()] as [string, string]] : []),
    ["Datum", datum], ["Rohrsystem", eindeutig((p) => p.rohrsystem)], ["Bauweise", eindeutig((p) => p.baukoerper)],
  ];
  doc.setFontSize(10);
  kopf.forEach(([k, v], i) => {
    doc.setFont("helvetica", "normal").setTextColor(90).text(k, 15, 39 + i * 5.5);
    doc.setFont("helvetica", "bold").setTextColor(20).text(v, 45, 39 + i * 5.5);
  });

  const summe = posten.reduce((n, p) => n + p.menge, 0);
  const preise = posten.map((p) => (preisModul ? preisModul.preisFuer(p) : null));
  const gesamt = posten.reduce((n, p, i) => n + (preise[i] ?? 0) * p.menge, 0);
  const ohnePreis = preise.some((x) => x === null);
  autoTable(doc, {
    startY: 39 + kopf.length * 5.5 + 4,
    margin: { left: 15, right: 15, bottom: 20 },
    head: [["Pos.", "Element", "Matchcode", "Artikelnr.", "Bezeichnung", "Menge", ...(preisModul ? ["Einzelpreis", "Gesamtpreis"] : [])]],
    body: posten.map((p, i) => {
      const ep = preise[i] ?? null;
      const zeile = [String(i + 1), p.element, p.matchcode ?? "–", p.artikelnummer || "folgt", p.bezeichnung, `${p.menge} Stk.`];
      return preisModul ? [...zeile, ep === null ? "a. A." : euro(ep), ep === null ? "a. A." : euro(ep * p.menge)] : zeile;
    }),
    foot: [preisModul ? ["", "", "", "", "Summe", `${summe} Stk.`, "", euro(gesamt)] : ["", "", "", "", "Summe", `${summe} Stk.`]],
    showFoot: "lastPage", // Summe nur auf der letzten Seite
    showHead: "everyPage",
    styles: { font: "helvetica", fontSize: 9, cellPadding: 2, valign: "top", lineColor: [220, 224, 228], lineWidth: 0.1 },
    headStyles: { fillColor: blau, textColor: 255, fontStyle: "bold" },
    footStyles: { fillColor: [240, 244, 248], textColor: 20, fontStyle: "bold" },
    alternateRowStyles: { fillColor: [248, 250, 252] },
    columnStyles: { 0: { cellWidth: 11 }, 1: { cellWidth: 28 }, 2: { cellWidth: 60, fontStyle: "bold" }, 3: { cellWidth: 20 },
      5: { cellWidth: 18, halign: "right" }, 6: { cellWidth: 24, halign: "right" }, 7: { cellWidth: 26, halign: "right" } },
    didParseCell: (d) => { if (d.section !== "body" && d.column.index >= 5) d.cell.styles.halign = "right"; },
  });

  // Hinweis unter der Tabelle (Preisgrundlage) – nur mit Preisen
  if (preisModul) {
    let y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 60) + 6;
    if (y > unten - 12) { doc.addPage(); y = 20; }
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(70);
    doc.text(preisModul.PREISLISTE_HINWEIS, 15, y);
    if (ohnePreis) doc.text("a. A. = auf Anfrage (nicht in der Preisliste), in der Summe nicht enthalten.", 15, y + 4.5);
  }

  const seiten = doc.getNumberOfPages();
  for (let i = 1; i <= seiten; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(120);
    doc.text("Testbetrieb: Sortiment laut POLO-BOX Preisliste 2027, nicht von POLOPLAST freigegeben.", 15, unten);
    doc.text(`Seite ${i} von ${seiten}`, rechts, unten, { align: "right" });
  }
  const stamm = `POLO-BOX_Stueckliste_${heute.toISOString().slice(0, 10)}`;
  doc.save(`${stamm}.pdf`);
}

/**
 * Excel-Export (.xlsx) der Stückliste: Spalten Menge, Matchcode, Bezeichnung – zum Übernehmen in eigene Kalkulationen.
 * Gleiche Boxen (z. B. dieselbe Box an mehreren Elementen) werden zu einer Zeile zusammengefasst.
 * Zubehör ohne Matchcode steht mit seiner Artikelnummer in der Matchcode-Spalte. Erst beim Klick geladen.
 * Gibt die Anzahl der Zeilen zurück.
 */
export async function excelExport(posten: Posten[], projekt: string): Promise<number> {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const zeilen = new Map<string, { menge: number; matchcode: string; bezeichnung: string }>();
  for (const p of posten) {
    const k = boxKennung(p);
    const z = zeilen.get(k);
    if (z) z.menge += p.menge;
    else zeilen.set(k, { menge: p.menge, matchcode: p.matchcode ?? p.artikelnummer, bezeichnung: p.bezeichnung });
  }
  const kopf = ["Menge", "Matchcode", "Bezeichnung"].map((value) => ({ value, fontWeight: "bold" as const }));
  const daten = [...zeilen.values()].map((z) => [{ value: z.menge, type: Number }, { value: z.matchcode, type: String }, { value: z.bezeichnung, type: String }]);
  const datum = new Date().toISOString().slice(0, 10);
  // Projektbezeichnung im Dateinamen (nur unbedenkliche Zeichen)
  const name = projekt.trim().normalize("NFKD").replace(/[\u0300-\u036f]/g, "").replace(/ß/g, "ss").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);
  await writeExcelFile([kopf, ...daten], { sheet: "Stückliste", columns: [{ width: 9 }, { width: 30 }, { width: 90 }], stickyRowsCount: 1 })
    .toFile(`POLO-BOX_Stueckliste_${name ? name + "_" : ""}${datum}.xlsx`);
  return zeilen.size;
}
