"use client";

import { useMemo, useRef, useState } from "react";
import { rohrsystemName, type Box } from "@poloplast/domain/werkzeuge";
import { PoloBoxAnsichten, type Ansicht, type PoloBoxNavigation } from "./ansichten";

/**
 * Woher das Sortiment kommt. Das Online-Tool lädt es auf dem Server und reicht es über die Adresse durch;
 * Umgebungen ohne Server (PC-Anwendung mit SQLite, Tests) liefern es über diese Schnittstelle.
 */
export interface PoloBoxDatenquelle {
  /** Boxen eines Rohrsystems (Kürzel, z. B. „VR“) plus rohrsystem-unabhängige Artikel */
  boxen(rohrsystem: string): Promise<Box[]>;
}

/** Boxen aus einer festen Liste – für Tests und Vorführungen */
export function datenquelleAusListe(alle: Box[]): PoloBoxDatenquelle {
  return {
    async boxen(rohrsystem) {
      const name = rohrsystemName(rohrsystem);
      return alle.filter((b) => !b.rohrsystem || b.rohrsystem === name);
    },
  };
}

/**
 * Konfigurator mit eigener Datenquelle statt Adresse und Server: Rohrsystem und Ansicht stehen im Zustand,
 * das Sortiment wird bei jeder Rohrsystem-Wahl aus der Quelle geladen. Host-Funktionen (Speicher, Preise,
 * Stückliste …) kommen wie gewohnt über den PoloBoxHostProvider.
 */
export function PoloBoxMitDatenquelle({ quelle, onFehler }: { quelle: PoloBoxDatenquelle; onFehler?: (fehler: unknown) => void }) {
  const [stand, setStand] = useState<{ rohrsystem: string | null; boxen: Box[] }>({ rohrsystem: null, boxen: [] });
  const ansicht = useRef<Ansicht | null>(null);
  const fehler = useRef(onFehler);
  fehler.current = onFehler;

  const navigation = useMemo<PoloBoxNavigation>(() => ({
    async rohrsystem(kuerzel, a, anlass) {
      if (anlass === "auswahl") ansicht.current = a;
      if (!kuerzel) { setStand({ rohrsystem: null, boxen: [] }); return; }
      let boxen: Box[] = [];
      try { boxen = await quelle.boxen(kuerzel); } catch (e) { fehler.current?.(e); }
      setStand({ rohrsystem: kuerzel, boxen });
    },
    ansicht(a) { ansicht.current = a; },
    startAnsicht: () => ansicht.current,
  }), [quelle]);

  // Neues Rohrsystem: Ansichten neu aufbauen (wie die Web-App beim Seitenwechsel)
  return <PoloBoxAnsichten key={stand.rohrsystem ?? "-"} rohrsystem={stand.rohrsystem} boxen={stand.boxen} navigation={navigation} />;
}
