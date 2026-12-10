import { useEffect, useMemo, useRef, useState } from "react";
import type { Box } from "@poloplast/domain/werkzeuge";
import { PoloBoxHostProvider, PoloBoxMitDatenquelle, type PoloBoxHost, type Posten, type PreisQuelle, type StuecklisteApi } from "@poloplast/polobox-ui";
import type { Arbeitsstand } from "../app";
import { euro, neueId, rechne, type ArtikelZeile } from "../angebot";
import { preise, quelle, speicher } from "../daten";
import { MengeFeld } from "./menge";

/**
 * Register 2: Konfigurator oben fest (Wand oder Liste, Auswahl rechts), darunter die einzeilige Stückliste – nur sie scrollt.
 * Übernommene Boxen werden direkt Positionen des Angebots (Register 3).
 */
export function Konfigurator({ angebot, setAngebot, gehe }: Arbeitsstand) {
  const [preisQuelle, setPreisQuelle] = useState<PreisQuelle | null>(null);
  const [zuletzt, setZuletzt] = useState<string | null>(null);
  const preisRef = useRef<PreisQuelle | null>(null);
  useEffect(() => { void preise().then((q) => { preisRef.current = q; setPreisQuelle(q); }); }, []);

  const artikel = angebot.zeilen.filter((z): z is ArtikelZeile => z.typ === "artikel");
  const rechnung = useMemo(() => rechne(angebot), [angebot]);
  const posNr = new Map(rechnung.zeilen.map((r) => [r.zeile.id, r.pos]));

  // Stückliste des gemeinsamen Pakets = Artikelzeilen des Angebots
  const liste: StuecklisteApi = {
    posten: artikel.map((z): Posten => ({ artikelnummer: z.artikelnummer, matchcode: z.matchcode, bezeichnung: z.bezeichnung, element: z.element, rohrsystem: z.rohrsystem, baukoerper: z.baukoerper, menge: z.menge })),
    bauvorhaben: angebot.projekt.bezeichnung,
    setBauvorhaben: (v) => setAngebot((a) => ({ ...a, projekt: { ...a.projekt, bezeichnung: typeof v === "function" ? v(a.projekt.bezeichnung) : v } })),
    hinzu(box: Box, element: string) {
      // Immer neue Position in der letzten Zeile – auch bei gleicher Box (z. B. getrennte Bauabschnitte)
      const id = neueId();
      setAngebot((a) => {
        const neu: ArtikelZeile = { id, typ: "artikel", element, matchcode: box.matchcode ?? null, artikelnummer: box.artikelnummer, bezeichnung: box.bezeichnung,
          rohrsystem: box.rohrsystem ?? null, baukoerper: box.baukoerper ?? null, menge: 1, listenpreis: preisRef.current?.preisFuer(box) ?? null, kondition: "keine", wert: "" };
        return { ...a, zeilen: [...a.zeilen, neu] };
      });
      setTimeout(() => setZuletzt(id), 0);
    },
    menge: () => undefined, entferne: () => undefined,
    leeren: () => setAngebot((a) => ({ ...a, zeilen: a.zeilen.filter((z) => z.typ !== "artikel") })),
  };
  const host: PoloBoxHost = { solo: true, liste, speicher, preise, preisanzeige: "pdf", hinweis: null, popupLage: "seite", ohneStueckliste: true };

  const aendere = (id: string, menge: number) => setAngebot((a) => ({ ...a, zeilen: a.zeilen.map((z) => (z.id === id && z.typ === "artikel" ? { ...z, menge: Math.max(1, Math.min(9999, menge)) } : z)) }));
  const entferne = (id: string) => setAngebot((a) => ({ ...a, zeilen: a.zeilen.filter((z) => z.id !== id) }));
  const ende = useRef<HTMLDivElement>(null);
  useEffect(() => { if (zuletzt) document.getElementById(`kz-${zuletzt}`)?.scrollIntoView({ block: "nearest" }); }, [zuletzt, artikel.length]);

  return (
    <div className="pc-konf">
      <div className="pc-konf-oben">
        <PoloBoxHostProvider value={host}>
          <PoloBoxMitDatenquelle quelle={quelle} onFehler={(e) => console.error("Sortiment laden", e)} />
        </PoloBoxHostProvider>
      </div>
      <section className="pc-kurzliste ui-card" aria-label="Stückliste">
        <div className="pc-kurz-kopf"><span>Pos.</span><span>Element</span><span>Matchcode / Art.-Nr.</span><span>Bezeichnung</span><span>Menge</span><span className="re">Listenpreis</span><span /></div>
        <div className="pc-kurz-rumpf" ref={ende}>
          {artikel.length === 0 ? <p className="ui-muted pc-leer">Noch keine Boxen. Element an der Wand anklicken, Box wählen und übernehmen.</p> : null}
          {artikel.map((z) => (
            <div key={z.id} id={`kz-${z.id}`} className="pc-kurz-zeile" data-neu={z.id === zuletzt || undefined}>
              <span>{posNr.get(z.id)}</span>
              <span className="fett">{z.element}</span>
              <span className="pc-kennung" title={z.matchcode ?? z.artikelnummer}>{z.matchcode ?? z.artikelnummer}</span>
              <span className="pc-text" title={z.bezeichnung}>{z.bezeichnung.replace(/^POLO-BOX /, "")}</span>
              <MengeFeld knoepfe wert={z.menge} bezeichnung={z.matchcode ?? z.artikelnummer} aendern={(n) => aendere(z.id, n)} />
              <span className="re">{z.listenpreis === null ? "a. A." : euro(z.listenpreis * z.menge)}</span>
              <button type="button" className="wz-link ui-small" onClick={() => entferne(z.id)} aria-label={`${z.matchcode ?? z.artikelnummer} entfernen`}>Entfernen</button>
            </div>
          ))}
        </div>
        <div className="pc-kurz-fuss">
          <span><strong>{rechnung.artikel} Artikel, {rechnung.stueck} Stück</strong></span>
          <span className="ui-muted">Listenwert brutto <strong>{preisQuelle ? euro(rechnung.listenwert) : "…"}</strong></span>
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => gehe("positionen")}>Weiter zu Positionen</button>
        </div>
      </section>
    </div>
  );
}
