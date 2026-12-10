"use client";

import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import type { Box } from "@poloplast/domain/werkzeuge";
import type { StuecklisteApi } from "./stueckliste";

/**
 * Schnittstelle zwischen dem POLO-BOX-Konfigurator und seiner Umgebung (Web-App, PC-Anwendung, Tests).
 * Das Paket kennt weder Next.js noch eine Datenbank: alles, was davon abhängt, kommt über diesen Host.
 * Fehlt ein Eintrag, entfällt die jeweilige Funktion – der Konfigurator selbst läuft immer.
 */
export interface PoloBoxHost {
  /**
   * Betriebsart. Plattform (false): Produktseiten, Merken, Projekte, Stückliste je Ansicht.
   * Eigenständig (true): nichts davon – eine gemeinsame Stückliste für Wand und Liste,
   * Freitext-Projektbezeichnung, PDF ohne Preise.
   */
  solo: boolean;
  /** solo: gemeinsame Stückliste (Wand und Liste) */
  liste?: StuecklisteApi;
  /** solo: anonyme Zählung (PDF bzw. Excel erstellt) */
  melde?: (ereignis: "polobox_solo_rohrsystem" | "polobox_solo_pdf" | "polobox_solo_excel", props?: { rohrsystem?: string | null; bauweise?: string | null; positionen?: number; stueck?: number }) => void;
  /** Plattform-Funktionen rund um eine gewählte Box (nur ohne solo) */
  plattform?: PoloBoxPlattform;
  /** Nutzungsauswertung: Auswahl, sobald sie 3 s unverändert ist */
  verfolge?: (props: Record<string, string | number | boolean>) => void;
  /** Ablage für Stückliste, Bauweise und zuletzt gewähltes Rohrsystem; Standard: Browser-Speicher */
  speicher?: Speicher;
  /** Preisquelle; Standard: Preisliste aus @poloplast/domain */
  preise?: () => Promise<PreisQuelle | null>;
  /**
   * Wo Bruttopreise erscheinen: „aus“, nur im „pdf“ oder in der Stückliste und im PDF („liste“).
   * Standard: solo → „aus“, sonst „pdf“.
   */
  preisanzeige?: "aus" | "pdf" | "liste";
  /** solo: Hinweis unter dem Konfigurator; Standard: Testbetrieb-Hinweis, null = keiner */
  hinweis?: ReactNode;
  /** Auswahl an der Wand: „schwebend“ neben dem Element (Standard) oder als fester Bereich rechts der Wand („seite“) */
  popupLage?: "schwebend" | "seite";
  /** Stückliste nicht unter dem Konfigurator zeigen (der Host stellt eine eigene dar) */
  ohneStueckliste?: boolean;
}

/** Plattform-Bausteine; jeder Eintrag liefert fertiges Markup (z. B. einen Link der jeweiligen App) */
export interface PoloBoxPlattform {
  /** Inhalt des Absatzes „Zur Produktseite“ */
  produktLink?: (box: Box) => ReactNode;
  /** Merken-Stern samt Text (Listenansicht) */
  merken?: (box: Box) => ReactNode;
  /** „Zu Projekt hinzufügen“ samt Formular */
  projekt?: (box: Box, details: Record<string, unknown>) => ReactNode;
}

/** Schlüssel-Wert-Ablage; darf synchron oder asynchron antworten (Browser-Speicher, SQLite, Tests) */
export interface Speicher {
  lesen(schluessel: string): string | null | Promise<string | null>;
  schreiben(schluessel: string, wert: string): void | Promise<void>;
}

/** Preise für das PDF: Bruttopreis je Box (null = auf Anfrage) und Hinweis zur Preisgrundlage */
export interface PreisQuelle {
  preisFuer(box: { matchcode?: string | null; artikelnummer?: string | null }): number | null;
  PREISLISTE_HINWEIS: string;
}

/** Browser-Speicher (localStorage); ohne Speicher (z. B. privater Modus) wird nichts gemerkt */
export const browserSpeicher: Speicher = {
  lesen(k) { try { return localStorage.getItem(k); } catch { return null; } },
  schreiben(k, v) { try { localStorage.setItem(k, v); } catch { /* egal */ } },
};

/** Speicher im Arbeitsspeicher – für Tests und Umgebungen ohne Ablage */
export function speicherImArbeitsspeicher(start: Record<string, string> = {}): Speicher & { inhalt: Map<string, string> } {
  const inhalt = new Map(Object.entries(start));
  return { inhalt, lesen: (k) => inhalt.get(k) ?? null, schreiben: (k, v) => { inhalt.set(k, v); } };
}

const Kontext = createContext<PoloBoxHost>({ solo: false });
export const PoloBoxHostProvider = Kontext.Provider;
export const usePoloBoxHost = () => useContext(Kontext);
export const useSpeicher = () => useContext(Kontext).speicher ?? browserSpeicher;

/** Erfasst eine Auswahl (Nutzungsauswertung), sobald sie 3 s unverändert ist; Startwerte zählen nicht. */
export function useNutzung(props: Record<string, string | number | boolean>) {
  const { verfolge } = usePoloBoxHost();
  const key = JSON.stringify(props);
  const last = useRef<string | null>(null);
  const first = useRef(true);
  const ziel = useRef(verfolge);
  ziel.current = verfolge;
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => {
      if (last.current === key) return;
      last.current = key;
      ziel.current?.(JSON.parse(key));
    }, 3000);
    return () => clearTimeout(t);
  }, [key]);
}
