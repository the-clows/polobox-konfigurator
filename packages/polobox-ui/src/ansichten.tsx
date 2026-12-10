"use client";

import { useEffect, useId, useState, useTransition } from "react";
import { ROHRSYSTEME, WAND_BAUKOERPER, rohrsystemName, type Box, type WandBaukoerper } from "@poloplast/domain/werkzeuge";
import { usePoloBoxHost, useSpeicher } from "./host";
import { PoloBoxKonfigurator } from "./liste";
import { Stueckliste } from "./stueckliste";
import { PoloBoxWand } from "./wand";

export type Ansicht = "wand" | "liste";
const SPEICHER_KEY = "polobox-rohrsystem";
const BAUWEISE_KEY = "polobox-wand-baukoerper";

/**
 * Wohin eine Auswahl führt – die Web-App schreibt sie in die Adresse und lädt das Sortiment auf dem Server,
 * die PC-Anwendung lädt es aus der lokalen Datenbank.
 */
export interface PoloBoxNavigation {
  /**
   * Rohrsystem gewählt (Auswahlfeld) bzw. zuletzt gewähltes wiederhergestellt („gemerkt“). Danach liefert der Host
   * die Boxen dieses Rohrsystems. Solange ein zurückgegebenes Promise läuft, zeigt das Feld „Sortiment wird geladen …“.
   */
  rohrsystem(kuerzel: string | null, ansicht: Ansicht, anlass: "auswahl" | "gemerkt"): void | Promise<void>;
  /** Ansicht gewechselt (z. B. Adresse nachführen) */
  ansicht?(ansicht: Ansicht, rohrsystem: string | null): void;
  /** Ansicht beim Start (z. B. aus der Adresse); null = Wandansicht */
  startAnsicht?(): Ansicht | null;
}

const lies = (wert: string | null | Promise<string | null>, weiter: (v: string | null) => void) => {
  if (wert instanceof Promise) wert.then(weiter, () => undefined); else weiter(wert);
};

/**
 * Rohrsystem zuerst (gilt für Wand und Liste), dann Umschalter Wandansicht / Liste.
 * Das Sortiment wird je Rohrsystem geladen (über die Navigation des Hosts). Zuletzt gewähltes Rohrsystem
 * und die Bauweise werden in der Ablage des Hosts gemerkt.
 */
export function PoloBoxAnsichten(props: { rohrsystem: string | null; boxen: Box[]; navigation: PoloBoxNavigation }) {
  const modus = usePoloBoxHost();
  const speicher = useSpeicher();
  const { navigation } = props;
  const id = useId();
  const bwId = useId();
  const [bauweise, setBauweise] = useState<WandBaukoerper | null>(null);
  useEffect(() => {
    try {
      lies(speicher.lesen(BAUWEISE_KEY), (v) => {
        if (v && (WAND_BAUKOERPER as readonly string[]).includes(v)) setBauweise(v as WandBaukoerper);
      });
    } catch { /* kein Speicher */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const waehleBauweise = (v: string) => {
    if (!(WAND_BAUKOERPER as readonly string[]).includes(v)) return;
    setBauweise(v as WandBaukoerper);
    try { void Promise.resolve(speicher.schreiben(BAUWEISE_KEY, v)).catch(() => undefined); } catch { /* egal */ }
  };
  const [laedt, starte] = useTransition();
  const [ansicht, setAnsicht] = useState<Ansicht>("wand");

  useEffect(() => {
    const start = navigation.startAnsicht?.();
    if (start) setAnsicht(start);
    if (props.rohrsystem) {
      try { void Promise.resolve(speicher.schreiben(SPEICHER_KEY, props.rohrsystem)).catch(() => undefined); } catch { /* egal */ }
      return;
    }
    try {
      lies(speicher.lesen(SPEICHER_KEY), (gemerkt) => {
        if (gemerkt && ROHRSYSTEME.some((r) => r.kuerzel === gemerkt)) starte(() => navigation.rohrsystem(gemerkt, ansicht, "gemerkt"));
      });
    } catch { /* kein Speicher */ }
  }, [props.rohrsystem]); // eslint-disable-line react-hooks/exhaustive-deps

  const wechsle = (a: Ansicht) => {
    setAnsicht(a);
    navigation.ansicht?.(a, props.rohrsystem);
  };
  const name = props.rohrsystem ? rohrsystemName(props.rohrsystem) : null;

  return (
    <div className="pbw-ansichten">
      <div className="pbw-kopf ui-card">
        <div className="pbw-vorgaben">
        <div className="ui-field pbw-dropdown">
          <label className="ui-label" htmlFor={id}>Rohrsystem</label>
          <select id={id} className="ui-select" data-pflicht={!props.rohrsystem || undefined} aria-invalid={!props.rohrsystem || undefined} value={props.rohrsystem ?? ""} disabled={laedt}
            onChange={(e) => starte(() => navigation.rohrsystem(e.target.value || null, ansicht, "auswahl"))}>
            {!props.rohrsystem ? <option value="">Bitte wählen</option> : null}
            {ROHRSYSTEME.map((r) => <option key={r.kuerzel} value={r.kuerzel}>{r.name}</option>)}
          </select>
          <span className="ui-hint">{laedt ? "Sortiment wird geladen …" : "Es wird nur das Sortiment dieses Rohrsystems geladen."}</span>
        </div>
        {/* Bauweise gilt für Wand und Liste */}
        {(
          <div className="ui-field">
            <span className="ui-label" id={bwId}>Bauweise</span>
            <div className="pbw-umschalter pbw-bauweise" role="group" aria-labelledby={bwId} aria-describedby={`${bwId}-h`} data-pflicht={!bauweise || undefined}>
              {WAND_BAUKOERPER.map((b) => (
                <button key={b} type="button" aria-pressed={bauweise === b} className="pbw-tab" onClick={() => waehleBauweise(b)}>{b}</button>
              ))}
            </div>
            <span className="ui-hint" id={`${bwId}-h`}>{bauweise ? "Hybrid-Boxen werden bei beiden angeboten." : "Bitte wählen – Hybrid-Boxen werden bei beiden angeboten."}</span>
          </div>
        )}
        </div>
      </div>
      <div className="pbw-umschalter" role="group" aria-label="Ansicht">
        {(["wand", "liste"] as const).map((a) => (
          <button key={a} type="button" aria-pressed={ansicht === a} className="pbw-tab" onClick={() => wechsle(a)}>
            {a === "wand" ? "Wandansicht" : "Liste"}
          </button>
        ))}
      </div>
      {ansicht === "wand"
        ? <PoloBoxWand rohrsystem={name} baukoerper={bauweise} boxen={props.boxen} />
        : name && bauweise
          ? <PoloBoxKonfigurator key={bauweise} rohrsystem={name} bauweise={bauweise} boxen={props.boxen} />
          : <p className="ui-muted">Bitte zuerst Rohrsystem und Bauweise wählen – das gilt dann für jede Box.</p>}
      {/* Eigenständige Seite: eine Stückliste unter beiden Ansichten, dezenter Testhinweis am Ende */}
      {modus.solo && modus.liste ? (
        <>
          {modus.ohneStueckliste ? null : <Stueckliste liste={modus.liste} />}
          {modus.hinweis === undefined
            ? <p className="wz-grundlage ui-small ui-muted">Testbetrieb – Sortiment laut POLO-BOX Preisliste 2027, nicht von POLOPLAST freigegeben.</p>
            : modus.hinweis === null ? null : <p className="wz-grundlage ui-small ui-muted">{modus.hinweis}</p>}
        </>
      ) : null}
    </div>
  );
}
