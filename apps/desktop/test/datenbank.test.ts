import { randomBytes } from "node:crypto";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { dekodiereMatchcode } from "@poloplast/domain/werkzeuge";
import { describe, expect, it } from "vitest";
import { oeffneDatenbank } from "../src/main/datenbank";
import { PREISLISTE_HINWEIS, SORTIMENT_QUELLE, SORTIMENT_VERSION, sortiment2027 } from "../src/main/sortiment";

const ordner = () => mkdtempSync(join(tmpdir(), "polobox-"));

describe("Sortiment 2027 (gemeinsame Quelle mit dem Online-Tool)", () => {
  const s = sortiment2027();
  it("gleiche Anzahl Artikel und Artikelnummern wie tools/polobox-import/migration2027.py", () => {
    expect(s).toHaveLength(10826);
    expect(s.filter((z) => z.artikelnummer)).toHaveLength(1261);
    expect(new Set(s.map((z) => z.matchcode ?? z.artikelnummer)).size).toBe(s.length);
  });
  it("jeder Matchcode ist lesbar und passt zum Rohrsystem; Preise aus der Preisliste", () => {
    for (const z of s.filter((x) => x.matchcode)) {
      const m = dekodiereMatchcode(z.matchcode);
      expect(m.anwendung, z.matchcode!).toBeTruthy();
      if (z.rohrsystem) expect(z.matchcode!.split("_")[1]!.slice(0, 2)).toBe(z.rohrsystem);
    }
    expect(s.find((z) => z.matchcode === "AS12GRMEK_FF16")!.preis).toBe(161.5);
    expect(s.find((z) => z.matchcode === "AS12GRMEK_FF20")!.preis).toBe(167.1);
    expect(s.filter((z) => z.preis !== null).length / s.length).toBeGreaterThan(0.99);
  });
});

describe("lokale Datenbank", () => {
  it("ist verschlüsselt: ohne bzw. mit falschem Schlüssel nicht lesbar, kein Klartext in der Datei", () => {
    const pfad = join(ordner(), "polobox.db");
    const k = randomBytes(32);
    const db = oeffneDatenbank(pfad, k);
    expect(db.einspielen(SORTIMENT_VERSION, SORTIMENT_QUELLE, PREISLISTE_HINWEIS, sortiment2027())).toBe(true);
    db.schreiben("pc-liste", JSON.stringify([{ bezeichnung: "Geheimprojekt Müller" }]));
    db.db.pragma("wal_checkpoint(TRUNCATE)");
    db.schliessen();
    const roh = readFileSync(pfad);
    expect(roh.subarray(0, 15).toString()).not.toBe("SQLite format 3");
    expect(roh.includes("Geheimprojekt")).toBe(false);
    expect(roh.includes("AS12GRMEK_FF16")).toBe(false);
    expect(() => oeffneDatenbank(pfad, randomBytes(32))).toThrow(/lässt sich nicht öffnen/);
    const wieder = oeffneDatenbank(pfad, k);
    expect(wieder.lesen("pc-liste")).toMatch(/Geheimprojekt/);
    wieder.schliessen();
  });

  it("liefert Boxen je Rohrsystem plus rohrsystem-unabhängige Artikel, Preise und Datenstand", () => {
    const db = oeffneDatenbank(join(ordner(), "p.db"), randomBytes(32));
    expect(db.boxen("VR")).toEqual([]);
    db.einspielen(SORTIMENT_VERSION, SORTIMENT_QUELLE, PREISLISTE_HINWEIS, sortiment2027());
    const vr = db.boxen("vr");
    expect(vr.length).toBeGreaterThan(500);
    expect(vr.every((b) => b.rohrsystem === null || b.rohrsystem === "VR")).toBe(true);
    expect(vr.some((b) => b.produktSlug === "pbx-zubehoer")).toBe(true);
    expect(vr.map((b) => b.sort)).toEqual([...vr.map((b) => b.sort)].sort((a, b) => a - b));
    expect(db.preise()["AS12GRMEK_VR16"]).toBe(161.5);
    expect(db.preise()["211111"]).toBe(81.8);
    expect(db.datenstand()).toMatchObject({ version: "2027-01", artikel: 10826 });
    db.schliessen();
  });

  it("Artikelsuche: Artikelnummer, Matchcode, Wörter der Bezeichnung; exakter Treffer zuerst", () => {
    const db = oeffneDatenbank(join(ordner(), "s.db"), randomBytes(32));
    db.einspielen(SORTIMENT_VERSION, SORTIMENT_QUELLE, PREISLISTE_HINWEIS, sortiment2027());
    expect(db.suche("211114")[0]).toMatchObject({ artikelnummer: "211114", bezeichnung: "POLO-BOX Waschtisch-Befestigungstraverse" });
    expect(db.suche("traverse").map((z) => z.artikelnummer).sort()).toEqual(["211111", "211114"]);
    expect(db.suche("wcmek_vr16")[0]!.matchcode).toBe("WCMEK_VR16");
    const wc = db.suche("WC Raxofix Trockenbau");
    expect(wc.length).toBeGreaterThan(0);
    expect(wc.every((z) => /WC/.test(z.bezeichnung) && /Raxofix/.test(z.bezeichnung) && /Trockenbau/.test(z.bezeichnung))).toBe(true);
    expect(db.suche("%")).toEqual([]);
    expect(db.suche("  ")).toEqual([]);
    expect(db.suche("Box").length).toBe(60);
    db.schliessen();
  });

  it("spielt dieselbe Version nur einmal ein, eine neue Version wird aktiv (ältere bleiben zum Zurücknehmen)", () => {
    const db = oeffneDatenbank(join(ordner(), "v.db"), randomBytes(32));
    const s = sortiment2027();
    expect(db.einspielen("2027-01", "A", "h", s)).toBe(true);
    expect(db.einspielen("2027-01", "A", "h", s)).toBe(false);
    expect(db.einspielen("2027-02", "B", "h", s.slice(0, 100))).toBe(true);
    expect(db.datenstand()).toMatchObject({ version: "2027-02", artikel: 100 });
    expect(db.db.prepare("select count(*) from datenstand").pluck().get()).toBe(2);
    db.schliessen();
  });
});
