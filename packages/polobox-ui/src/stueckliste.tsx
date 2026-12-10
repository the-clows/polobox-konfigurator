"use client";

import { useEffect, useId, useState } from "react";
import { boxKennung, type Box } from "@poloplast/domain/werkzeuge";
import { excelExport, pdfExport, standardPreise } from "./export";
import { usePoloBoxHost, useSpeicher, type PreisQuelle } from "./host";

/** Eine Zeile der Stückliste: Box + Element an der Wand + Menge */
export interface Posten {
  /** leer, solange noch keine Artikelnummer zugeordnet ist */
  artikelnummer: string;
  matchcode?: string | null;
  bezeichnung: string;
  element: string;
  rohrsystem: string | null;
  baukoerper: string | null;
  menge: number;
}

const MAX = 9999;
const schluessel = (p: Pick<Posten, "artikelnummer" | "matchcode" | "bezeichnung" | "element">) => `${boxKennung(p)}|${p.element}`;

/**
 * Stückliste in der Ablage des Hosts (Standard: Browser-Speicher), damit sie ein Neuladen übersteht
 * (eigener Schlüssel je Betriebsart). Der Speicher muss über die Lebensdauer stabil sein.
 */
export function useStueckliste(name = "polobox-wand") {
  const speicher = useSpeicher();
  const LISTE_KEY = `${name}-liste`, BV_KEY = `${name}-bauvorhaben`;
  const [posten, setPosten] = useState<Posten[]>([]);
  const [bauvorhaben, setBauvorhaben] = useState("");
  const [geladen, setGeladen] = useState(false);
  useEffect(() => {
    let aktiv = true;
    const uebernimm = (liste: string | null, bv: string | null) => {
      if (!aktiv) return;
      try {
        const l = JSON.parse(liste ?? "[]") as Posten[];
        if (Array.isArray(l)) setPosten(l.filter((p) => p && (p.artikelnummer || p.matchcode) && p.menge > 0));
        setBauvorhaben(bv ?? "");
      } catch { /* Ablage unlesbar */ }
      setGeladen(true);
    };
    let l: ReturnType<typeof speicher.lesen> = null, bv: ReturnType<typeof speicher.lesen> = null;
    try { l = speicher.lesen(LISTE_KEY); bv = speicher.lesen(BV_KEY); } catch { /* kein Speicher verfügbar */ }
    if (l instanceof Promise || bv instanceof Promise) Promise.all([l, bv]).then(([a, b]) => uebernimm(a, b), () => uebernimm(null, null));
    else uebernimm(l, bv);
    return () => { aktiv = false; };
  }, [LISTE_KEY, BV_KEY, speicher]);
  useEffect(() => {
    if (!geladen) return;
    try {
      void Promise.resolve(speicher.schreiben(LISTE_KEY, JSON.stringify(posten))).catch(() => undefined);
      void Promise.resolve(speicher.schreiben(BV_KEY, bauvorhaben)).catch(() => undefined);
    } catch { /* egal */ }
  }, [posten, bauvorhaben, geladen, LISTE_KEY, BV_KEY, speicher]);

  return {
    posten, bauvorhaben, setBauvorhaben,
    /** Gleiche Box am gleichen Element erhöht die Menge, sonst neue Zeile */
    hinzu(box: Box, element: string) {
      setPosten((l) => {
        const k = schluessel({ artikelnummer: box.artikelnummer, matchcode: box.matchcode, bezeichnung: box.bezeichnung, element });
        if (l.some((p) => schluessel(p) === k)) return l.map((p) => (schluessel(p) === k ? { ...p, menge: Math.min(MAX, p.menge + 1) } : p));
        return [...l, { artikelnummer: box.artikelnummer, matchcode: box.matchcode ?? null, bezeichnung: box.bezeichnung, element, rohrsystem: box.rohrsystem ?? null, baukoerper: box.baukoerper ?? null, menge: 1 }];
      });
    },
    menge(k: string, menge: number) { setPosten((l) => l.map((p) => (schluessel(p) === k ? { ...p, menge } : p))); },
    entferne(k: string) { setPosten((l) => l.filter((p) => schluessel(p) !== k)); },
    leeren() { setPosten([]); },
  };
}

export type StuecklisteApi = ReturnType<typeof useStueckliste>;

export function Stueckliste({ liste }: { liste: StuecklisteApi }) {
  const { solo, melde, preise, preisanzeige } = usePoloBoxHost();
  const anzeige = preisanzeige ?? (solo ? "aus" : "pdf");
  const preisQuelle = usePreisQuelle(anzeige === "liste" ? (preise ?? standardPreise) : null);
  const bvId = useId();
  const prId = useId();
  const [laeuft, setLaeuft] = useState(false);
  const [xlsLaeuft, setXlsLaeuft] = useState(false);
  const { posten } = liste;
  const summe = posten.reduce((n, p) => n + p.menge, 0);

  if (!posten.length) {
    return (
      <section className="pbw-liste ui-card" aria-labelledby="pbw-liste-t">
        <h2 id="pbw-liste-t" className="wz-ergebnis-titel">Stückliste</h2>
        <p className="ui-small ui-muted" style={{ margin: 0 }}>{solo ? "Noch keine Boxen übernommen. Element an der Wand anklicken oder in der Liste wählen und übernehmen." : "Noch keine Boxen übernommen. Element an der Wand anklicken, Box wählen und „In Liste übernehmen“."}</p>
      </section>
    );
  }

  const exportiere = async () => {
    setLaeuft(true);
    try {
      // Eigenständige Seite: Preise derzeit nicht ausweisbar
      await pdfExport(posten, liste.bauvorhaben, { preise: anzeige === "aus" ? null : (preise ?? standardPreise), kopfLabel: solo ? "Projekt" : "Bauvorhaben" });
      melde?.("polobox_solo_pdf", { positionen: posten.length, stueck: summe });
    } finally { setLaeuft(false); }
  };

  const exportiereExcel = async () => {
    setXlsLaeuft(true);
    try {
      const zeilen = await excelExport(posten, liste.bauvorhaben);
      melde?.("polobox_solo_excel", { positionen: zeilen, stueck: summe });
    } finally { setXlsLaeuft(false); }
  };

  return (
    <section className="pbw-liste ui-card" aria-labelledby="pbw-liste-t">
      <div className="pbw-liste-kopf">
        <h2 id="pbw-liste-t" className="wz-ergebnis-titel">Stückliste · {posten.length} Artikel, {summe} Stück</h2>
        <button type="button" className="wz-link ui-small" onClick={() => { if (window.confirm("Stückliste leeren?")) liste.leeren(); }}>Liste leeren</button>
      </div>
      <div className="ui-field pbw-bauvorhaben">
        <label className="ui-label" htmlFor={bvId}>{solo ? "Projektbezeichnung" : "Bauvorhaben"}</label>
        <input id={bvId} className="ui-input" maxLength={120} placeholder="z. B. EFH Muster, Bad OG" value={liste.bauvorhaben}
          onChange={(e) => liste.setBauvorhaben(e.target.value)} aria-describedby={`${bvId}-h`} />
        <span id={`${bvId}-h`} className="ui-hint">optional, erscheint im PDF und im Dateinamen der Excel</span>
      </div>
      {preisQuelle ? <Preissumme posten={posten} quelle={preisQuelle} /> : null}
      <ul className="pbw-posten" data-preise={preisQuelle ? true : undefined}>
        {posten.map((p) => {
          const k = schluessel(p);
          return (
            <li key={k}>
              <div className="pbw-posten-text">
                <span className="pbw-liste-el">{p.element}</span>
                <span><span className="wz-treffer-nr">{p.matchcode ?? p.artikelnummer}</span>{p.matchcode && p.artikelnummer ? <span className="ui-muted"> · {p.artikelnummer}</span> : null} {p.bezeichnung}</span>
              </div>
              {preisQuelle ? <Preis einzel={preisQuelle.preisFuer(p)} menge={p.menge} /> : null}
              <Menge label={`Menge ${boxKennung(p)}`} wert={p.menge} onChange={(m) => liste.menge(k, m)} />
              <button type="button" className="wz-link ui-small" onClick={() => liste.entferne(k)} aria-label={`${boxKennung(p)} entfernen`}>Entfernen</button>
            </li>
          );
        })}
      </ul>
      <div className="pbw-liste-aktionen">
        <button type="button" className="ui-button" onClick={exportiere} disabled={laeuft}>{laeuft ? "PDF wird erstellt …" : "Als PDF exportieren"}</button>
        <button type="button" className="ui-button" data-variant="secondary" onClick={exportiereExcel} disabled={xlsLaeuft}>{xlsLaeuft ? "Excel wird erstellt …" : "Als Excel exportieren"}</button>
        {solo && anzeige === "aus" ? (
          <label className="pbw-preise-option" htmlFor={prId}>
            <input id={prId} type="checkbox" disabled aria-describedby={`${prId}-h`} />
            <span>Bruttopreise anführen</span>
            <span id={`${prId}-h`} className="ui-small ui-muted">(derzeit nicht verfügbar)</span>
          </label>
        ) : null}
      </div>
    </section>
  );
}

const euro = (n: number) => n.toLocaleString("de-AT", { style: "currency", currency: "EUR" });

/** Preisquelle einmal laden (nur wenn Preise in der Stückliste erscheinen) */
function usePreisQuelle(laden: (() => Promise<PreisQuelle | null>) | null) {
  const [quelle, setQuelle] = useState<PreisQuelle | null>(null);
  useEffect(() => {
    if (!laden) { setQuelle(null); return; }
    let aktiv = true;
    laden().then((q) => { if (aktiv) setQuelle(q); }, () => undefined);
    return () => { aktiv = false; };
  }, [laden]);
  return quelle;
}

/** Bruttopreis einer Zeile: Gesamt groß, Einzelpreis klein; ohne Listenpreis „auf Anfrage“ */
function Preis({ einzel, menge }: { einzel: number | null; menge: number }) {
  if (einzel === null) return <span className="pbw-preis"><span>a. A.</span><span className="ui-small ui-muted">auf Anfrage</span></span>;
  return (
    <span className="pbw-preis">
      <strong>{euro(einzel * menge)}</strong>
      <span className="ui-small ui-muted">{menge > 1 ? `${menge} × ${euro(einzel)}` : "Einzelpreis"}</span>
    </span>
  );
}

/** Summe der Bruttopreise und Preisgrundlage */
function Preissumme({ posten, quelle }: { posten: Posten[]; quelle: PreisQuelle }) {
  const preise = posten.map((p) => quelle.preisFuer(p));
  const gesamt = posten.reduce((n, p, i) => n + (preise[i] ?? 0) * p.menge, 0);
  const offen = preise.filter((x) => x === null).length;
  return (
    <div className="pbw-summe" aria-live="polite">
      <span className="pbw-summe-wert">{euro(gesamt)}</span>
      <span className="ui-small ui-muted">
        Summe brutto ohne MwSt.{offen ? ` · ${offen} Artikel auf Anfrage, nicht enthalten` : ""}<br />{quelle.PREISLISTE_HINWEIS}
      </span>
    </div>
  );
}

/** Mengenfeld mit − / +; leeres Feld ist während der Eingabe erlaubt, beim Verlassen gilt mindestens 1 */
function Menge({ label, wert, onChange }: { label: string; wert: number; onChange: (m: number) => void }) {
  const [text, setText] = useState(String(wert));
  useEffect(() => { setText(String(wert)); }, [wert]);
  const setze = (m: number) => onChange(Math.max(1, Math.min(MAX, Math.round(m))));
  return (
    <div className="wz-zaehler-ctrl pbw-menge">
      <button type="button" className="ui-icon-button" aria-label={`${label}: eins weniger`} onClick={() => setze(wert - 1)} disabled={wert <= 1}>−</button>
      <input className="ui-input" type="number" inputMode="numeric" min={1} max={MAX} aria-label={label} value={text}
        onChange={(e) => { setText(e.target.value); const n = Number(e.target.value); if (e.target.value !== "" && Number.isFinite(n) && n >= 1) setze(n); }}
        onBlur={() => setText(String(wert))} />
      <button type="button" className="ui-icon-button" aria-label={`${label}: eins mehr`} onClick={() => setze(wert + 1)} disabled={wert >= MAX}>+</button>
    </div>
  );
}
