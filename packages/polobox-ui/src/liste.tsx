"use client";

import { Fragment, useId, useMemo, useState } from "react";
import { boxKennung, konfiguriereListe, naechsterSchritt, wandHinweis, type Box, type BoxAuswahl, type BoxSchritt, type Schrittstand, type WandBaukoerper } from "@poloplast/domain/werkzeuge";
import { Ergebnis, Kennwert } from "./bausteine";
import { useNutzung, usePoloBoxHost } from "./host";
import { MatchcodeKopieren } from "./kopieren";

/** Listenansicht: Rohrsystem und Bauweise kommen aus der Vorauswahl oben, Schritte wie im Popup der Wand */
export function PoloBoxKonfigurator({ rohrsystem, bauweise, boxen }: {
  rohrsystem: string; bauweise: WandBaukoerper; boxen: Box[];
}) {
  const { solo, liste, plattform } = usePoloBoxHost();
  const [uebernommen, setUebernommen] = useState<string | null>(null);
  const [auswahl, setAuswahl] = useState<BoxAuswahl>({});
  const vorgabe = useMemo(() => ({ rohrsystem, baukoerper: bauweise }), [rohrsystem, bauweise]);
  const { schritte, treffer } = useMemo(() => konfiguriereListe(boxen, vorgabe, auswahl), [boxen, vorgabe, auswahl]);
  const hinweis = auswahl.anwendung === "Absperrung" ? wandHinweis("wasserzaehler", vorgabe) : null;
  const offen = naechsterSchritt(schritte);
  // Schritte nacheinander zeigen: alle gewählten und den ersten offenen
  const sichtbar = offen ? schritte.slice(0, schritte.indexOf(offen) + 1) : schritte;

  const waehle = (key: BoxSchritt, wert: string) => {
    const idx = schritte.findIndex((s) => s.key === key);
    const neu: BoxAuswahl = {};
    schritte.slice(0, idx).forEach((s) => { if (auswahl[s.key]) neu[s.key] = auswahl[s.key]; });
    if (wert) neu[key] = wert;
    setAuswahl(neu);
    setUebernommen(null);
  };
  useNutzung({ ansicht: "liste", rohrsystem, baukoerper: bauweise, ...Object.fromEntries(Object.entries(auswahl).filter(([, v]) => v)), treffer: treffer.length });

  if (!boxen.length) return <p className="ui-muted">Für POLO-BOX sind noch keine Boxen erfasst.</p>;
  const box = treffer.length === 1 ? treffer[0] : undefined;

  return (
    <div className="wz pbx-liste">
      <form className="wz-eingabe ui-card" onSubmit={(e) => e.preventDefault()} aria-label="Auswahl">
        {sichtbar.map((s, i) => <Auswahlfeld key={s.key} nr={i + 1} schritt={s} onChange={(w) => waehle(s.key, w)} />)}
        {hinweis ? <p className="ui-small pbw-popup-achtung" style={{ margin: 0 }}>{hinweis}</p> : null}
        {Object.keys(auswahl).length ? (
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => setAuswahl({})} style={{ alignSelf: "flex-start" }}>Neu beginnen</button>
        ) : null}
      </form>

      <Ergebnis titel={box ? "Ihre POLO-BOX" : `${treffer.length} passende Boxen`}>
        {box ? (
          <>
            <div className="wz-kennwerte">
              {box.matchcode ? (
                <div className="wz-kennwert" style={{ gridColumn: "1 / -1" }}>
                  <MatchcodeKopieren wert={box.matchcode} />
                </div>
              ) : null}
              {box.artikelnummer ? <Kennwert wert={box.artikelnummer} label="Artikelnummer" /> : null}
            </div>
            {solo ? null : (plattform?.merken?.(box) ?? null)}
            {!box.artikelnummer ? <p className="ui-small ui-muted" style={{ margin: 0 }}>Artikelnummer wird noch zugeordnet – bestellbar über den Matchcode.</p> : null}
            <p style={{ margin: 0 }}>{box.bezeichnung}</p>
            {solo && liste ? (
              <button type="button" className="ui-button" style={{ alignSelf: "flex-start" }}
                onClick={() => { liste.hinzu(box, box.anwendung); setUebernommen(box.matchcode ?? box.artikelnummer); setAuswahl({}); }}>
                In Stückliste übernehmen
              </button>
            ) : (
              <>
              {plattform?.produktLink ? <p style={{ margin: 0 }}>{plattform.produktLink(box)}</p> : null}
              {plattform?.projekt ? <Fragment key={boxKennung(box)}>{plattform.projekt(box, { rohrsystem, baukoerper: bauweise, ...Object.fromEntries(Object.entries(auswahl).filter(([, v]) => v)) })}</Fragment> : null}
              </>
            )}
          </>
        ) : (
          <>
            {uebernommen ? <p className="ui-small" role="status" style={{ margin: 0 }}>{uebernommen} in die Stückliste übernommen.</p> : null}
            {offen ? <p style={{ margin: 0 }}>Nächster Schritt: <strong>{offen.label}</strong> wählen.</p> : null}
            <ul className="wz-treffer">
              {treffer.slice(0, 10).map((b) => (
                <li key={boxKennung(b)}><span className="wz-treffer-nr">{b.matchcode ?? b.artikelnummer}</span> <span title={b.bezeichnung}>{b.bezeichnung}</span></li>
              ))}
            </ul>
            {treffer.length > 10 ? <p className="ui-small ui-muted" style={{ margin: 0 }}>… und {treffer.length - 10} weitere</p> : null}
          </>
        )}
        <div className="wz-grundlage ui-small ui-muted" hidden={solo}>
          <p><strong>Testbetrieb:</strong> Sortiment laut POLO-BOX Preisliste 2027, nicht von POLOPLAST freigegeben. Merkmale aus dem Matchcode.</p>
        </div>
      </Ergebnis>
    </div>
  );
}

/** Hybrid-Boxen erklären (die Bauweise ist oben schon gewählt) – wie im Popup der Wand */
const optionsText = (key: BoxSchritt, label: string) => (key === "baukoerper" && label === "Hybrid" ? "Hybrid (Aufputz, für Mauerwerk und Trockenbau)" : label);

function Auswahlfeld({ nr, schritt: s, onChange }: { nr: number; schritt: Schrittstand; onChange: (wert: string) => void }) {
  const id = useId();
  return (
    <div className="ui-field wz-feld" data-offen={!s.gewaehlt || undefined}>
      <label className="ui-label" htmlFor={id}><span className="wz-schritt" aria-hidden="true">{nr}</span> {s.label}</label>
      <select id={id} className="ui-select" value={s.gewaehlt ?? ""} onChange={(e) => onChange(e.target.value)} disabled={s.automatisch}
        aria-describedby={s.automatisch ? `${id}-h` : undefined}>
        {!s.gewaehlt ? <option value="">Bitte wählen</option> : null}
        {s.optionen.map((o) => <option key={o.wert} value={o.wert}>{optionsText(s.key, o.label)}{s.automatisch ? "" : ` (${o.anzahl})`}</option>)}
      </select>
      {s.automatisch ? <span id={`${id}-h`} className="ui-hint">einzige Möglichkeit</span> : null}
    </div>
  );
}
