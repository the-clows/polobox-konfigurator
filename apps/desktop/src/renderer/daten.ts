import { useEffect, useRef, useState } from "react";
import { boxAusZeile, type Box } from "@poloplast/domain/werkzeuge";
import type { PoloBoxDatenquelle, PreisQuelle, Speicher } from "@poloplast/polobox-ui";

export const api = window.polobox;

/** Ablage in der verschlüsselten Datenbank */
export const speicher = { lesen: (k: string) => api.speicherLesen(k), schreiben: (k: string, v: string) => api.speicherSchreiben(k, v) } satisfies Speicher;

/** Sortiment je Rohrsystem aus der lokalen Datenbank – Merkmale wie in der Web-App aus dem Matchcode */
export const quelle: PoloBoxDatenquelle = {
  async boxen(rohrsystem): Promise<Box[]> {
    return (await api.boxen(rohrsystem)).map((z) => boxAusZeile({
      variantId: z.matchcode ?? z.artikelnummer, artikelnummer: z.artikelnummer, bezeichnung: z.bezeichnung,
      produktSlug: z.produktSlug, produktName: z.produktName, matchcode: z.matchcode,
    }));
  },
};

/** Artikelsuche über das ganze Sortiment (Artikelnummer, Matchcode, Wörter der Bezeichnung) */
export const sucheArtikel = (text: string) => api.suche(text);

/** Bruttopreise aus der lokalen Datenbank (einmal geladen) */
let preisCache: Promise<PreisQuelle> | null = null;
export const preise = () => (preisCache ??= Promise.all([api.preise(), api.info()]).then(([p, i]) => ({
  preisFuer: (b: { matchcode?: string | null; artikelnummer?: string | null }) => (b.matchcode ? p[b.matchcode] : b.artikelnummer ? p[b.artikelnummer] : undefined) ?? null,
  PREISLISTE_HINWEIS: i.datenstand.preishinweis,
})));

/** Zustand, der in der Datenbank gespeichert wird (gelesen beim Start, geschrieben 400 ms nach der letzten Änderung) */
export function useGespeichert<T>(schluessel: string, start: () => T): [T, (f: (alt: T) => T) => void, boolean] {
  const [wert, setWert] = useState<T>(start);
  const [geladen, setGeladen] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    let aktiv = true;
    speicher.lesen(schluessel).then((v) => {
      if (!aktiv) return;
      if (v) {
        try {
          const g = JSON.parse(v) as T;
          // Listen unverändert übernehmen, Objekte mit dem Standard ergänzen (neue Felder älterer Stände)
          setWert(Array.isArray(g) ? g : { ...start(), ...g });
        } catch { /* unlesbar: Standard */ }
      }
      setGeladen(true);
    }, () => setGeladen(true));
    return () => { aktiv = false; };
  }, [schluessel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!geladen) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => { void speicher.schreiben(schluessel, JSON.stringify(wert)); }, 400);
  }, [wert, geladen, schluessel]);
  return [wert, (f) => setWert((alt) => f(alt)), geladen];
}
