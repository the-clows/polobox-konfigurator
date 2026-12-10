/**
 * Lokale Datenbank der PC-Anwendung: SQLite, verschlüsselt mit SQLCipher (AES-256).
 * Bewusst ohne Electron, damit sie unter Node getestet werden kann; den Schlüssel liefert schluessel.ts.
 */
import Database from "better-sqlite3-multiple-ciphers";
import type { Datenstand, SortimentZeile } from "../shared/api";

type DB = Database.Database;

const MIGRATIONEN: string[] = [
  `create table datenstand (
     id integer primary key, version text not null, quelle text not null, preishinweis text not null,
     importiert_am text not null, aktiv integer not null default 0);
   create table artikel (
     datenstand_id integer not null references datenstand(id) on delete cascade,
     matchcode text, artikelnummer text, bezeichnung text not null, produkt_slug text not null, produkt_name text not null,
     rohrsystem text, preis real, sort integer not null);
   create index artikel_stand_rohr on artikel (datenstand_id, rohrsystem);
   create table einstellungen (schluessel text primary key, wert text not null);`,
];

export interface Lokal {
  db: DB;
  /** Sortiment einspielen, falls diese Version noch nicht aktiv ist; liefert true bei neuem Import */
  einspielen(version: string, quelle: string, preishinweis: string, zeilen: SortimentZeile[]): boolean;
  boxen(rohrsystem: string): SortimentZeile[];
  /** Artikelsuche über das ganze Sortiment: jedes Wort muss in Artikelnummer, Matchcode oder Bezeichnung vorkommen */
  suche(text: string, grenze?: number): SortimentZeile[];
  preise(): Record<string, number>;
  datenstand(): Datenstand | null;
  lesen(schluessel: string): string | null;
  schreiben(schluessel: string, wert: string): void;
  schliessen(): void;
}

/** Datenbank öffnen (bzw. anlegen) und auf den neuesten Stand bringen. Falscher Schlüssel → Fehler. */
export function oeffneDatenbank(pfad: string, schluessel: Buffer): Lokal {
  if (schluessel.length < 32) throw new Error("Datenbankschlüssel zu kurz");
  const db = new Database(pfad);
  db.pragma("cipher = 'sqlcipher'");
  db.pragma("legacy = 4");
  db.pragma(`key = "x'${schluessel.toString("hex")}'"`);
  try {
    db.prepare("select count(*) from sqlite_master").get(); // prüft den Schlüssel
  } catch (e) {
    db.close();
    throw new Error(`Datenbank lässt sich nicht öffnen (Schlüssel passt nicht oder Datei beschädigt): ${(e as Error).message}`);
  }
  db.pragma("journal_mode = WAL");
  db.pragma("foreign_keys = ON");
  const stand = db.pragma("user_version", { simple: true }) as number;
  for (let i = stand; i < MIGRATIONEN.length; i++) {
    db.transaction(() => { db.exec(MIGRATIONEN[i]!); db.pragma(`user_version = ${i + 1}`); })();
  }

  const aktiv = () => db.prepare("select id from datenstand where aktiv = 1").pluck().get() as number | undefined;
  const zeile = (r: Record<string, unknown>): SortimentZeile => ({
    matchcode: r.matchcode as string | null, artikelnummer: r.artikelnummer as string | null, bezeichnung: r.bezeichnung as string,
    produktSlug: r.produkt_slug as string, produktName: r.produkt_name as string, rohrsystem: r.rohrsystem as string | null,
    preis: r.preis as number | null, sort: r.sort as number,
  });

  return {
    db,
    einspielen(version, quelle, preishinweis, zeilen) {
      const vorhanden = db.prepare("select version from datenstand where aktiv = 1").pluck().get();
      if (vorhanden === version) return false;
      db.transaction(() => {
        const id = Number(db.prepare("insert into datenstand (version, quelle, preishinweis, importiert_am) values (?, ?, ?, ?)")
          .run(version, quelle, preishinweis, new Date().toISOString()).lastInsertRowid);
        const ins = db.prepare(`insert into artikel (datenstand_id, matchcode, artikelnummer, bezeichnung, produkt_slug, produkt_name, rohrsystem, preis, sort)
          values (?, ?, ?, ?, ?, ?, ?, ?, ?)`);
        for (const z of zeilen) ins.run(id, z.matchcode, z.artikelnummer, z.bezeichnung, z.produktSlug, z.produktName, z.rohrsystem, z.preis, z.sort);
        // neuer Stand wird aktiv; frühere bleiben zum Zurücknehmen erhalten (höchstens die letzten drei)
        db.prepare("update datenstand set aktiv = (id = ?)").run(id);
        db.prepare("delete from datenstand where id not in (select id from datenstand order by id desc limit 3)").run();
      })();
      return true;
    },
    boxen(rohrsystem) {
      const id = aktiv();
      if (id === undefined) return [];
      return (db.prepare("select * from artikel where datenstand_id = ? and (rohrsystem is null or rohrsystem = ?) order by sort")
        .all(id, rohrsystem.toUpperCase()) as Record<string, unknown>[]).map(zeile);
    },
    suche(text, grenze = 60) {
      const id = aktiv();
      const woerter = text.trim().split(/\s+/).filter(Boolean).slice(0, 6);
      if (id === undefined || !woerter.length) return [];
      const bedingung = woerter.map(() => "(coalesce(artikelnummer, '') || ' ' || coalesce(matchcode, '') || ' ' || bezeichnung) like ? escape '\\'").join(" and ");
      const werte = woerter.map((w) => `%${w.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
      // exakte Artikelnummer bzw. Matchcode zuerst, dann Preislisten-Reihenfolge
      return (db.prepare(`select * from artikel where datenstand_id = ? and ${bedingung}
        order by (artikelnummer = ? or upper(matchcode) = upper(?)) desc, sort limit ?`)
        .all(id, ...werte, text.trim(), text.trim(), Math.min(200, Math.max(1, grenze))) as Record<string, unknown>[]).map(zeile);
    },
    preise() {
      const id = aktiv();
      const out: Record<string, number> = {};
      if (id === undefined) return out;
      for (const r of db.prepare("select matchcode, artikelnummer, preis from artikel where datenstand_id = ? and preis is not null").all(id) as { matchcode: string | null; artikelnummer: string | null; preis: number }[]) {
        out[r.matchcode ?? r.artikelnummer!] = r.preis;
      }
      return out;
    },
    datenstand() {
      const r = db.prepare(`select d.version, d.quelle, d.preishinweis, d.importiert_am, count(a.sort) artikel, count(a.preis) mit_preis
        from datenstand d left join artikel a on a.datenstand_id = d.id where d.aktiv = 1 group by d.id`).get() as Record<string, unknown> | undefined;
      return r ? { version: r.version as string, quelle: r.quelle as string, preishinweis: r.preishinweis as string, importiertAm: r.importiert_am as string, artikel: r.artikel as number, mitPreis: r.mit_preis as number } : null;
    },
    lesen(k) { return (db.prepare("select wert from einstellungen where schluessel = ?").pluck().get(k) as string | undefined) ?? null; },
    schreiben(k, v) { db.prepare("insert into einstellungen (schluessel, wert) values (?, ?) on conflict (schluessel) do update set wert = excluded.wert").run(k, v); },
    schliessen() { db.close(); },
  };
}
