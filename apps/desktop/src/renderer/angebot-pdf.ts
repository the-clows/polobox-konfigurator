/**
 * Angebot als PDF:
 * Seite 1 Anschreiben (A4 hoch, angelehnt an DIN 5008 Form B: Anschriftfeld links, Infoblock rechts, Falz- und Lochmarken),
 * danach das Angebotsblatt (A4 quer; Text IBM Plex Sans, Codes und Zahlen IBM Plex Mono) mit Pos.-Nr., Menge,
 * Artikelnummer, Matchcode, Bezeichnung, Listenpreis und Gesamtpreis (netto bzw. brutto), zuletzt die Bedingungen (A4 hoch).
 */
import type { jsPDF as JsPdf } from "jspdf";
import { briefanrede, euro, formatiere, fuelle, konditionVon, rechne, zahl, zuHanden, type Angebot, type Rechnung, type Stueck } from "./angebot";
import logo from "./assets/poloplast-logo-pdf.jpg?inline";
import monoRegular from "./assets/fonts/IBMPlexMono-Regular.ttf?inline";
import monoHalbfett from "./assets/fonts/IBMPlexMono-SemiBold.ttf?inline";
import sansRegular from "./assets/fonts/IBMPlexSans-Regular.ttf?inline";
import sansHalbfett from "./assets/fonts/IBMPlexSans-SemiBold.ttf?inline";
import sansKursiv from "./assets/fonts/IBMPlexSans-Italic.ttf?inline";

/** IBM Plex (SIL Open Font License, unverändert, Lizenz in assets/fonts) in das PDF einbetten – jsPDF übernimmt nur die verwendeten Zeichen */
function plexEinbetten(doc: JsPdf) {
  const b64 = (u: string) => u.slice(u.indexOf(",") + 1);
  for (const [datei, daten, familie, stil] of [
    ["PlexMono-Regular.ttf", monoRegular, "PlexMono", "normal"], ["PlexMono-SemiBold.ttf", monoHalbfett, "PlexMono", "bold"],
    ["PlexSans-Regular.ttf", sansRegular, "PlexSans", "normal"], ["PlexSans-SemiBold.ttf", sansHalbfett, "PlexSans", "bold"],
    ["PlexSans-Italic.ttf", sansKursiv, "PlexSans", "italic"],
  ] as const) { doc.addFileToVFS(datei, b64(daten)); doc.addFont(datei, familie, stil); }
}
import { TEXTBAUSTEINE, type Profil, type Texte } from "./texte";

/** Texte dieses Angebots: Vorlage, überschrieben durch eigene Texte, Platzhalter gefüllt */
export function angebotsTexte(a: Angebot, texte: Texte, profil: Profil) {
  const vorlage = { ...texte.Verarbeiter, ...texte[a.projekt.vorlage] };
  const roh = (id: string) => a.eigeneTexte?.[id] ?? vorlage[id] ?? "";
  const f = (id: string) => fuelle(roh(id), a, profil);
  return {
    roh, betreff: f("betreff"), anrede: briefanrede(a.kunde), anfang: f("anfang"), unternehmen: f("unternehmen"),
    gueltigkeit: f("gueltigkeit"), schluss: f("schluss"), gruss: f("gruss"),
    // leere Bausteine entfallen (z. B. Zahlungsbedingungen beim Verarbeiter)
    bedingungen: TEXTBAUSTEINE.filter((b) => b.seite === "Bedingungen").map((b) => [b.name, f(b.id)] as [string, string]).filter(([, t]) => t.trim()),
  };
}

/** Angebotsblatt als Tabelle – gleich für PDF, Excel und Vorschau */
export interface Blatt {
  netto: boolean;
  /** Spalten Excel (einzeln, zum Weiterverarbeiten) */
  kopf: string[];
  /** Spalten Angebotsblatt PDF/Vorschau: Artikel zweizeilig (Artikelnummer + Matchcode, darunter Bezeichnung) */
  kopfBlatt: string[];
  /** Angebotsnummer, Erfassungsdatum, Gültigkeit */
  kenndaten: [string, string][];
  zeilen: ({ art: "titel" | "hinweis" | "frei"; pos: string; text: string } | { art: "artikel"; pos: string; lvNr: string; menge: number; bezeichnung: string; matchcode: string; artikelnummer: string; listen: number | null; gesamt: number | null })[];
  /** Spalte LV-Nr. nach „Pos.“ – nur, wenn mindestens eine Position eine LV-Nr. hat */
  lv: boolean;
  summeText: string; summe: number;
}
export function angebotsblatt(a: Angebot, r: Rechnung = rechne(a)): Blatt {
  const netto = (a.ausgabe ?? "netto") === "netto";
  const lv = a.zeilen.some((z) => z.typ === "artikel" && !!z.lvNr?.trim());
  // Bruttoangebot: bei „Fixpreis brutto“ steht der Fixpreis statt des Listenpreises (Entscheidung 01.12.2026)
  const preis = (z: Rechnung["zeilen"][number]) => (z.zeile.typ === "artikel" && !netto && konditionVon(z.zeile) === "fixBrutto" ? zahl(z.zeile.wert) : z.listen ?? null);
  const bruttoSumme = Math.round(r.zeilen.reduce((s, z) => (z.zeile.typ === "artikel" ? s + (preis(z) ?? 0) * z.zeile.menge : s), 0) * 100) / 100;
  return {
    netto,
    lv,
    kopf: ["Pos.", ...(lv ? ["LV-Nr."] : []), "Menge", "Bezeichnung", "Matchcode", "Artikelnummer", "Listenpreis", netto ? "Nettogesamtpreis" : "Gesamtpreis"],
    kopfBlatt: ["Pos.", ...(lv ? ["LV-Nr."] : []), "Menge", "Artikelnummer  Matchcode / Bezeichnung", "Listenpreis", netto ? "Nettogesamtpreis" : "Gesamtpreis"],
    kenndaten: [["Angebot Nr.", a.nummer || "wird beim Speichern vergeben"], ["Erfasst am", a.projekt.datum], ["Gültig bis", a.projekt.gueltigBis]],
    zeilen: r.zeilen.map((rz) => {
      const { zeile: z, pos, gesamt } = rz;
      return z.typ !== "artikel"
        ? { art: z.typ, pos, text: z.text }
        : { art: "artikel" as const, pos, lvNr: z.lvNr?.trim() ?? "", menge: z.menge, bezeichnung: z.bezeichnung, matchcode: z.sonder ? "" : z.matchcode ?? "", artikelnummer: z.artikelnummer, listen: preis(rz),
          // Netto: Nettogesamtpreis; Brutto: Preis je Stück × Menge
          gesamt: netto ? gesamt ?? null : preis(rz) === null ? null : Math.round(preis(rz)! * z.menge * 100) / 100 };
    }),
    summeText: netto ? "Angebotssumme netto, ohne MwSt." : "Summe brutto, ohne MwSt.",
    summe: netto ? r.netto : bruttoSumme,
  };
}

const dateiteil = (s: string) => s.normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ß/g, "ss").replace(/[^A-Za-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
export const dateiname = (a: Angebot, endung = "pdf") =>
  ["Angebot", a.ausgabe === "brutto" ? "brutto" : "", dateiteil(a.kunde.firma), dateiteil(a.projekt.bezeichnung), new Date().toISOString().slice(0, 10)].filter(Boolean).join("_") + "." + endung;


const LINKS = 25, RECHTS = 190, UNTEN = 277, ZEILE = 4.7;
/** Ort für „Leonding, am …“ – später aus Einstellungen › Ausgabe */
export const ORT = "Leonding";

/** Formatierten Text schreiben (Absätze, Aufzählungen, fett), mit Zeilenumbruch und Seitenwechsel; liefert die neue y-Position */
function schreibe(doc: JsPdf, text: string, y: number, neueSeite: () => number): number {
  const breite = RECHTS - LINKS;
  for (const block of formatiere(text)) {
    const zeilen = block.art === "absatz" ? block.zeilen.map((z) => ({ z, punkt: false })) : block.punkte.map((z) => ({ z, punkt: true }));
    for (const { z, punkt } of zeilen) {
      const einzug = punkt ? 6 : 0;
      umbrechen(doc, z, breite - einzug).forEach((umbruch, i) => {
        if (y > UNTEN) y = neueSeite();
        if (punkt && i === 0) doc.setFont("helvetica", "normal").text("•", LINKS + 1.5, y);
        let x = LINKS + einzug;
        for (const s of umbruch) {
          doc.setFont("helvetica", s.fett ? "bold" : "normal").text(s.text, x, y);
          x += doc.getTextWidth(s.text);
        }
        y += ZEILE;
      });
      if (punkt) y += 0.8;
    }
    y += 2.6; // Abstand nach dem Absatz
  }
  return y;
}

/** Eine Zeile aus fetten und normalen Stücken auf die Breite umbrechen (leere Zeile bleibt als Leerzeile) */
function umbrechen(doc: JsPdf, stuecke: Stueck[], breite: number): Stueck[][] {
  const woerter = stuecke.flatMap((s) => s.text.split(/(\s+)/).filter((w) => w.length).map((w) => ({ text: w, fett: s.fett })));
  const zeilen: Stueck[][] = [[]];
  let w = 0;
  for (const wort of woerter) {
    doc.setFont("helvetica", wort.fett ? "bold" : "normal");
    const b = doc.getTextWidth(wort.text);
    if (w + b > breite && w > 0 && wort.text.trim()) { zeilen.push([]); w = 0; }
    if (w === 0 && !wort.text.trim()) continue;
    zeilen[zeilen.length - 1]!.push(wort);
    w += b;
  }
  return zeilen.map((z) => z.reduce<Stueck[]>((n, s) => { const l = n[n.length - 1]; if (l && l.fett === s.fett) l.text += s.text; else n.push({ ...s }); return n; }, []));
}

export async function angebotPdf(a: Angebot, texte: Texte, profil: Profil) {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import("jspdf"), import("jspdf-autotable")]);
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const blau: [number, number, number] = [1, 86, 147];
  const r = rechne(a);
  const tx = angebotsTexte(a, texte, profil);
  const k = a.kunde;
  const folgeseite = () => { doc.addPage("a4", "portrait"); doc.addImage(logo, "JPEG", RECHTS - 30, 10, 30, 6.03); doc.setFontSize(10).setTextColor(20); return 28; };

  // ---------- Seite 1: Anschreiben
  doc.addImage(logo, "JPEG", RECHTS - 50, 12, 50, 10.05);
  doc.setDrawColor(170).setLineWidth(0.2);
  for (const yy of [105, 210]) doc.line(4, yy, 9, yy); // Falzmarken
  doc.line(4, 148.5, 11, 148.5); // Lochmarke
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(110).text("POLOPLAST GmbH & Co KG · [Anschrift aus den Einstellungen]", LINKS, 58);
  const empf = [k.firma, zuHanden(k), k.strasse, [k.plz, k.ort].filter(Boolean).join(" ")].filter(Boolean);
  doc.setFontSize(10).setTextColor(20).text(empf.length ? empf : ["[Kunde und Anschrift fehlen]"], LINKS, 65);
  const info = ([
    ["Angebot", a.nummer || "Entwurf"], ["Kundennummer", k.kundennummer], ["Bearbeitung", profil.name],
    ["Telefon", profil.telefon], ["E-Mail", profil.email],
  ] as [string, string][]).filter(([, w]) => w);
  info.forEach(([l, w], i) => {
    doc.setFont("helvetica", "normal").setFontSize(8.5).setTextColor(100).text(l, 125, 60 + i * 4.6);
    doc.setTextColor(20).text(w, 152, 60 + i * 4.6);
  });
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(20).text(`${ORT}, am ${a.projekt.datum}`, RECHTS, 104, { align: "right" });

  let y = 118;
  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(20);
  const betreff = doc.splitTextToSize(tx.betreff, RECHTS - LINKS);
  doc.text(betreff, LINKS, y);
  y += betreff.length * 5 + 6;
  doc.setFont("helvetica", "normal").setFontSize(10).text(tx.anrede, LINKS, y);
  y += ZEILE + 2.6;
  for (const block of [tx.anfang, tx.unternehmen, tx.gueltigkeit, tx.schluss, tx.gruss]) {
    if (block.trim()) y = schreibe(doc, block, y, folgeseite);
  }

  // ---------- Angebotsblatt (A4 quer): Text in IBM Plex Sans, Codes und Zahlen (Pos., Menge, Artikelnummer, Matchcode, Preise) in IBM Plex Mono
  const blatt = angebotsblatt(a, r);
  const QR = 297 - 15; // rechter Rand quer
  plexEinbetten(doc);
  const TEXT = "PlexSans";
  const MONO = "PlexMono";
  const GROESSE = 9;
  const waehrung = "€";
  const betrag = (n: number | null | undefined) => (n === null || n === undefined ? "a. A." : n.toLocaleString("de-AT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).replace(/[\u202f\u00a0]/g, " "));
  // Spalten: Pos. | (LV-Nr.) | Menge | Artikel | Listenpreis | Gesamtpreis
  const S = blatt.lv ? { lv: 1, menge: 2, artikel: 3, liste: 4, gesamt: 5 } : { lv: -1, menge: 1, artikel: 2, liste: 3, gesamt: 4 };
  const kopfMitWaehrung = blatt.kopfBlatt.map((t, i) => (i >= S.liste ? `${t} ${waehrung}` : t));
  // Text mit wechselnden Schriften in einer Zeile
  const teile = (x: number, yy: number, t: [string, string, string][]) => { for (const [text, f, st] of t) { doc.setFont(f, st).text(text, x, yy); x += doc.getTextWidth(text); } };
  doc.addPage("a4", "landscape");
  doc.setFont(TEXT, "bold").setFontSize(12).setTextColor(20).text(`Angebot POLO-BOX${a.projekt.bezeichnung ? ` – ${a.projekt.bezeichnung}` : ""}`, 15, 17);
  doc.setFont(TEXT, "normal").setFontSize(9).setTextColor(60)
    .text([k.firma, a.projekt.adresse ? `Projektadresse: ${a.projekt.adresse}` : ""].filter(Boolean).join(" · ") || " ", 15, 22.5);
  teile(15, 27, blatt.kenndaten.flatMap(([l, w], i) => [[`${i ? "     " : ""}${l} `, TEXT, "normal"], [w, MONO, "normal"]] as [string, string, string][]));
  const spalten = blatt.kopfBlatt.length;
  const PAD = 1.8;
  // Spaltenbreiten: Menge für höchstens dreistellige Stückzahlen („999 Stk.“), Preisspalten so breit wie ihre Überschrift
  // (bzw. der längste Betrag), die Artikelspalte bekommt den Rest – fest, damit die Zeilen vorab umbrochen werden können
  doc.setFontSize(GROESSE);
  const breite = (t: string, f: string, st: string) => doc.setFont(f, st).getTextWidth(t) + 2 * PAD + 0.6;
  const preisspalte = (i: number, werte: (number | null)[]) =>
    Math.max(breite(kopfMitWaehrung[i]!, TEXT, "bold"), ...werte.map((w) => breite(betrag(w), MONO, "normal")), breite(betrag(blatt.summe), MONO, "bold"));
  const artikel = blatt.zeilen.filter((z) => z.art === "artikel");
  const breiten = [
    Math.max(...blatt.zeilen.map((z) => breite(z.pos, MONO, "normal")), breite("Pos.", TEXT, "bold")),
    ...(blatt.lv ? [Math.min(40, Math.max(breite("LV-Nr.", TEXT, "bold"), ...artikel.map((z) => breite(z.lvNr, MONO, "normal"))))] : []),
    breite("999 Stk.", MONO, "normal"),
    0,
    preisspalte(S.liste, artikel.map((z) => z.listen)),
    preisspalte(S.gesamt, artikel.map((z) => z.gesamt)),
  ];
  breiten[S.artikel] = 267 - breiten.reduce((s, b) => s + b, 0);
  const innen = breiten[S.artikel]! - 2 * PAD;
  const vorText = S.artikel; // leere Zellen vor dem Text bei Hinweis und Freitext
  doc.setFontSize(GROESSE);
  const artikelzeile = new Map<number, { kopf: string[]; nummer: string; matchcode: string; bez: string[] }>();
  const body = blatt.zeilen.map((z, i) => {
    if (z.art !== "artikel") {
      if (z.art === "titel") return [{ content: z.pos, styles: { font: MONO, fontStyle: "bold" as const, fillColor: [238, 243, 248] as [number, number, number] } },
        { content: z.text, colSpan: spalten - 1, styles: { font: TEXT, halign: "left" as const, fontStyle: "bold" as const, fillColor: [238, 243, 248] as [number, number, number] } }];
      if (z.art === "hinweis") return [...Array(vorText).fill(""), { content: z.text, colSpan: spalten - vorText, styles: { font: TEXT, halign: "left" as const, fontStyle: "italic" as const, textColor: 90 } }];
      return [{ content: z.pos, styles: { font: MONO } }, ...Array(vorText - 1).fill(""), { content: z.text, colSpan: spalten - vorText, styles: { font: TEXT, halign: "left" as const } }];
    }
    doc.setFont(MONO, "normal");
    const kopf = doc.splitTextToSize(`${z.artikelnummer}  ${z.matchcode}`.trim(), innen) as string[];
    doc.setFont(TEXT, "normal");
    const bez = doc.splitTextToSize(z.bezeichnung, innen) as string[];
    artikelzeile.set(i, { kopf, nummer: z.artikelnummer, matchcode: z.matchcode, bez });
    // Platzhalter mit der richtigen Zeilenzahl; gezeichnet wird die Zelle selbst
    return [z.pos, ...(blatt.lv ? [z.lvNr] : []), `${z.menge} Stk.`, Array(kopf.length + bez.length).fill(".").join("\n"), betrag(z.listen), betrag(z.gesamt)];
  });
  const fuss = [{ content: `${blatt.summeText} (€)`, colSpan: spalten - 1, styles: { halign: "right" as const, font: TEXT } }, { content: betrag(blatt.summe), styles: { font: MONO } }];
  autoTable(doc, {
    startY: 31, margin: { left: 15, right: 15, top: 20, bottom: 18 }, rowPageBreak: "avoid",
    head: [kopfMitWaehrung], body, foot: [fuss], showFoot: "lastPage",
    styles: { font: TEXT, fontSize: GROESSE, cellPadding: PAD, valign: "top", lineColor: [220, 224, 228], lineWidth: 0.1, overflow: "linebreak", textColor: 20 },
    headStyles: { fillColor: blau, textColor: 255, fontStyle: "bold" }, footStyles: { fillColor: [240, 244, 248], textColor: 20, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: breiten[0], font: MONO },
      ...(blatt.lv ? { [S.lv]: { cellWidth: breiten[S.lv], font: MONO } } : {}),
      [S.menge]: { cellWidth: breiten[S.menge], halign: "right", font: MONO }, [S.artikel]: { cellWidth: breiten[S.artikel] },
      [S.liste]: { cellWidth: breiten[S.liste], halign: "right", font: MONO }, [S.gesamt]: { cellWidth: breiten[S.gesamt], halign: "right", font: MONO },
    },
    didParseCell: (d) => {
      if (d.section === "head") { d.cell.styles.font = TEXT; if (d.column.index === S.menge || d.column.index >= S.liste) d.cell.styles.halign = "right"; }
    },
    willDrawCell: (d) => {
      if (d.section === "body" && d.column.index === S.artikel && artikelzeile.has(d.row.index)) d.cell.text = [];
    },
    didDrawCell: (d) => {
      if (d.section !== "body" || d.column.index !== S.artikel) return;
      const art = artikelzeile.get(d.row.index);
      if (!art) return;
      const fs = GROESSE / doc.internal.scaleFactor;
      const lh = fs * doc.getLineHeightFactor();
      const x = d.cell.x + PAD;
      let y = d.cell.y + PAD + fs * (2 - 1.15);
      doc.setTextColor(20).setFontSize(GROESSE);
      // Zeile 1: Artikelnummer, dann Matchcode halbfett – beides Festbreite
      if (art.kopf.length === 1) {
        doc.setFont(MONO, "normal").text(art.nummer, x, y);
        if (art.matchcode) doc.setFont(MONO, "bold").text(art.matchcode, x + doc.getTextWidth(`${art.nummer}  `), y);
      } else {
        doc.setFont(MONO, "normal").text(art.nummer, x, y);
        for (const t of (doc.splitTextToSize(art.matchcode, innen) as string[]).slice(0, art.kopf.length - 1)) { y += lh; doc.setFont(MONO, "bold").text(t, x, y); }
      }
      // darunter die Bezeichnung in der Textschrift
      doc.setFont(TEXT, "normal");
      for (const t of art.bez) { y += lh; doc.text(t, x, y); }
    },
    didDrawPage: () => { doc.addImage(logo, "JPEG", QR - 30, 10, 30, 6.03); },
  });
  y = ((doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 40) + 6;
  const fussnoten = [
    r.aufAnfrage ? "a. A. = auf Anfrage, nicht in der Summe enthalten." : "",
    blatt.netto ? "" : "Alle Preise sind Bruttopreise ohne MwSt. Ihre Konditionen erhalten Sie von Ihrer Ansprechperson.",
  ].filter(Boolean);
  if (fussnoten.length) doc.setFont(TEXT, "normal").setFontSize(8.5).setTextColor(90).text(fussnoten, 15, y);

  // ---------- Bedingungen
  y = folgeseite();
  doc.setFont("helvetica", "bold").setFontSize(13).text("Bedingungen", LINKS, y);
  y += 9;
  for (const [name, text] of tx.bedingungen) {
    if (y > UNTEN - 12) y = folgeseite();
    doc.setFont("helvetica", "bold").setFontSize(10).setTextColor(20).text(name, LINKS, y);
    doc.setFont("helvetica", "normal").setFontSize(9.5);
    y = schreibe(doc, text, y + 5, folgeseite) + 2;
  }

  const seiten = doc.getNumberOfPages();
  for (let i = 1; i <= seiten; i++) {
    doc.setPage(i);
    doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(120);
    const quer = doc.internal.pageSize.getWidth() > 250;
    const [fl, fr, fy] = quer ? [15, 282, 203] : [LINKS, RECHTS, 289];
    doc.text("Entwurf – POLO-BOX Sales-Desk (Demo), Preise laut POLO-BOX Preisliste 2027 (Testdaten, nicht freigegeben).", fl, fy);
    doc.text(`Seite ${i} von ${seiten}`, fr, fy, { align: "right" });
  }
  doc.save(dateiname(a));
}

/** Angebotsblatt als Excel (.xlsx): dieselben Spalten wie im PDF, Matchcode fett, Summe am Ende */
export async function angebotExcel(a: Angebot) {
  const { default: writeExcelFile } = await import("write-excel-file/browser");
  const blatt = angebotsblatt(a);
  type Zelle = { value: string | number | null; type?: StringConstructor | NumberConstructor; fontWeight?: "bold"; fontStyle?: "italic"; format?: string; align?: "right"; span?: number };
  const geld = (n: number | null): Zelle => (n === null ? { value: "a. A.", type: String, align: "right" } : { value: n, type: Number, format: "#,##0.00 €" });
  const leer = (n: number): Zelle[] => Array.from({ length: n }, () => ({ value: null }));
  const titel: Zelle[] = [{ value: `Angebot POLO-BOX${a.projekt.bezeichnung ? ` – ${a.projekt.bezeichnung}` : ""}`, type: String, fontWeight: "bold" }, ...leer(blatt.kopf.length - 1)];
  const info: Zelle[] = [{ value: [a.kunde.firma, ...blatt.kenndaten.map(([l, w]) => `${l} ${w}`), blatt.netto ? "Nettoangebot" : "Bruttoangebot"].filter(Boolean).join(" · "), type: String }, ...leer(blatt.kopf.length - 1)];
  const o = blatt.lv ? 1 : 0; // Versatz durch die Spalte LV-Nr.
  const kopf: Zelle[] = blatt.kopf.map((value, i) => ({ value, type: String, fontWeight: "bold", ...(i === 1 + o || i >= 5 + o ? { align: "right" as const } : {}) }));
  const zeilen: Zelle[][] = blatt.zeilen.map((z) => (z.art !== "artikel"
    ? [{ value: z.pos, type: String }, ...leer(1 + o), { value: z.text, type: String, ...(z.art === "titel" ? { fontWeight: "bold" as const } : z.art === "hinweis" ? { fontStyle: "italic" as const } : {}) }, ...leer(blatt.kopf.length - 3 - o)]
    : [{ value: z.pos, type: String }, ...(blatt.lv ? [{ value: z.lvNr, type: String } as Zelle] : []), { value: z.menge, type: Number }, { value: z.bezeichnung, type: String }, { value: z.matchcode, type: String, fontWeight: "bold" },
      { value: z.artikelnummer, type: String }, geld(z.listen), geld(z.gesamt)]));
  const summe: Zelle[] = [...leer(blatt.kopf.length - 2), { value: blatt.summeText, type: String, fontWeight: "bold", align: "right" }, { ...geld(blatt.summe), fontWeight: "bold" }];
  await writeExcelFile([titel, info, leer(blatt.kopf.length), kopf, ...zeilen, leer(blatt.kopf.length), summe] as never, {
    sheet: "Angebot", stickyRowsCount: 4,
    columns: [{ width: 7 }, ...(blatt.lv ? [{ width: 16 }] : []), { width: 8 }, { width: 70 }, { width: 34 }, { width: 16 }, { width: 14 }, { width: 18 }],
  }).toFile(dateiname(a, "xlsx"));
}
