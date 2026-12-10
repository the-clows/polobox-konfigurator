/** Schnittstelle zwischen Hauptprozess (Datenbank) und Oberfläche – über das Preload-Skript als window.polobox */

/** Ein Artikel im lokalen Sortiment */
export interface SortimentZeile {
  /** Schlüssel der Box (Grund-Matchcode + Rohrsystem + DA); Zubehör ohne Matchcode */
  matchcode: string | null;
  artikelnummer: string | null;
  bezeichnung: string;
  produktSlug: string;
  produktName: string;
  /** Kürzel des Rohrsystems (z. B. „VR“); null = rohrsystem-unabhängig */
  rohrsystem: string | null;
  /** Bruttopreis in Euro ohne MwSt.; null = auf Anfrage */
  preis: number | null;
  sort: number;
}

export interface Datenstand {
  version: string;
  quelle: string;
  preishinweis: string;
  importiertAm: string;
  artikel: number;
  mitPreis: number;
}

export interface AppInfo {
  version: string;
  datenstand: Datenstand;
  /** Schutz des Datenbankschlüssels: „windows“ (DPAPI über das Windows-Konto) oder „ungeschuetzt“ (nur Entwicklung) */
  schluesselschutz: "windows" | "ungeschuetzt";
  datenbank: string;
}

export interface PoloBoxBridge {
  boxen(rohrsystem: string): Promise<SortimentZeile[]>;
  /** Artikelsuche über das ganze Sortiment (mind. 2 Zeichen, höchstens 60 Treffer) */
  suche(text: string): Promise<SortimentZeile[]>;
  /** Bruttopreise je Matchcode bzw. Artikelnummer (Zubehör) */
  preise(): Promise<Record<string, number>>;
  info(): Promise<AppInfo>;
  speicherLesen(schluessel: string): Promise<string | null>;
  speicherSchreiben(schluessel: string, wert: string): Promise<void>;
}

declare global {
  interface Window { polobox: PoloBoxBridge }
}
