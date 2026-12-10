"use client";

import { Fragment, useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import {
  WAND_ELEMENTE, anzahlJeElement, boxKennung, konfiguriereWandElement, wandHinweis, naechsterSchritt, zubehoerFuer,
  type Box, type BoxAuswahl, type BoxSchritt, type WandBaukoerper, type WandElementId, type WandVorgabe,
} from "@poloplast/domain/werkzeuge";
import { useNutzung, usePoloBoxHost } from "./host";
import { MatchcodeKopieren } from "./kopieren";
import { Stueckliste, useStueckliste } from "./stueckliste";

/** Klickfläche je Element in Koordinaten der Wandgrafik (viewBox 1750 × 650) */
const FLAECHE: Record<WandElementId, { x: number; y: number; w: number; h: number; kurz: string[]; oben?: string }> = {
  badewanne: { x: 30, y: 360, w: 300, h: 232, kurz: ["Badewanne"] },
  dusche: { x: 360, y: 274, w: 180, h: 318, kurz: ["Dusche"] },
  kopfbrause: { x: 400, y: 166, w: 120, h: 102, kurz: [], oben: "Kopfbrause" },
  waschtisch: { x: 570, y: 190, w: 160, h: 340, kurz: ["Waschtisch"] },
  handwaschbecken: { x: 760, y: 340, w: 92, h: 150, kurz: ["Hand-", "waschbecken"] },
  wc: { x: 874, y: 390, w: 124, h: 202, kurz: ["WC"] },
  heizkoerper: { x: 1010, y: 430, w: 132, h: 162, kurz: ["Heizkörper"] },
  speicher: { x: 1166, y: 136, w: 120, h: 248, kurz: [], oben: "Hängespeicher" },
  waschmaschine: { x: 1170, y: 400, w: 112, h: 192, kurz: ["Wasch-", "maschine"] },
  wasserzaehler: { x: 1300, y: 336, w: 70, h: 120, kurz: ["Wasser-", "zähler"] },
  spueltisch: { x: 1382, y: 296, w: 172, h: 296, kurz: ["Spültisch"] },
  aussenarmatur: { x: 1574, y: 404, w: 90, h: 156, kurz: ["Außen-", "armatur"] },
  sonstige: { x: 1680, y: 230, w: 60, h: 220, kurz: ["Sonstige"] },
};
const VB_W = 1750, VB_Y = 124, VB_H = 650 - VB_Y, BODEN = 592;

/** Wand: Rohrsystem und Bauweise werden oben gewählt (PoloBoxAnsichten) und gelten für jede Box */
export function PoloBoxWand({ rohrsystem, baukoerper, boxen }: {
  rohrsystem: string | null; baukoerper: WandBaukoerper | null; boxen: Box[];
}) {
  const vorgabe: WandVorgabe = useMemo(() => ({ rohrsystem, baukoerper }), [rohrsystem, baukoerper]);
  const [aktiv, setAktiv] = useState<WandElementId | null>(null);
  const [auswahl, setAuswahl] = useState<BoxAuswahl>({});
  const modus = usePoloBoxHost();
  const seite = modus.popupLage === "seite";
  const eigeneListe = useStueckliste();
  const liste = modus.liste ?? eigeneListe; // solo: gemeinsame Stückliste für Wand und Liste
  const rueckfokus = useRef<SVGGElement | null>(null);
  // Neue Bauweise: offenes Popup schließen (die Stückliste bleibt erhalten)
  useEffect(() => { setAktiv(null); setAuswahl({}); }, [baukoerper]);

  const bereit = Boolean(vorgabe.rohrsystem && vorgabe.baukoerper);
  const anzahl = useMemo(() => anzahlJeElement(boxen, vorgabe), [boxen, vorgabe]);
  const stand = useMemo(() => (aktiv ? konfiguriereWandElement(boxen, vorgabe, aktiv, auswahl) : null), [boxen, vorgabe, aktiv, auswahl]);

  useNutzung({
    ansicht: "wand", ...(aktiv ? { element: aktiv } : {}), ...(vorgabe.rohrsystem ? { rohrsystem: vorgabe.rohrsystem } : {}),
    ...(vorgabe.baukoerper ? { baukoerper: vorgabe.baukoerper } : {}),
    ...Object.fromEntries(Object.entries(auswahl).filter(([, v]) => v)), ...(stand ? { treffer: stand.treffer.length } : {}),
  });

  const oeffne = (id: WandElementId, el: SVGGElement) => {
    if (!bereit) return;
    rueckfokus.current = el;
    setAktiv(id);
    setAuswahl({});
  };
  const schliesse = () => {
    setAktiv(null); setAuswahl({});
    rueckfokus.current?.focus();
  };


  return (
    <div className="pbw">
      <p className="ui-small ui-muted pbw-vorgabe-hinweis">
        {bereit ? "Element an der Wand anklicken – Rohrsystem und Bauweise gelten für jede Box." : "Bitte zuerst Rohrsystem und Bauweise wählen – das gilt dann für jede Box an der Wand."}
      </p>

      <div className="pbw-buehne" data-bereit={bereit || undefined} data-seite={seite || undefined}>
        <div className="pbw-scroller">
          <svg className="pbw-svg" viewBox={`0 ${VB_Y} ${VB_W} ${VB_H}`} role="group" aria-label="Wandansicht – Element anklicken, um die passende POLO-BOX zu wählen">
            <Hintergrund />
            {WAND_ELEMENTE.map((e) => {
              const f = FLAECHE[e.id];
              const leer = bereit && anzahl[e.id] === 0;
              const aus = !bereit || leer;
              const tasten = (ev: KeyboardEvent<SVGGElement>) => {
                if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); if (!aus) oeffne(e.id, ev.currentTarget); }
              };
              // Beschriftung außerhalb des Knopfs (Vorlesename = aria-label; Trennstriche würden sonst nicht passen), aber anklickbar
              const beschriftungKlick = (ev: MouseEvent<SVGTextElement>) => {
                const knopf = ev.currentTarget.parentElement?.querySelector<SVGGElement>(`[data-id="${e.id}"]`);
                if (!aus && knopf) oeffne(e.id, knopf);
              };
              return (
                <g key={e.id} className="pbw-el-gruppe" data-aktiv={aktiv === e.id || undefined} data-leer={leer || undefined}>
                <g className="pbw-el" data-id={e.id} data-aktiv={aktiv === e.id || undefined}
                  data-leer={leer || undefined} role="button" tabIndex={bereit ? 0 : -1} aria-disabled={aus || undefined}
                  aria-label={`${e.label}${leer ? " – keine passende Box" : ""}`}
                  aria-expanded={aktiv === e.id} onClick={(ev) => { if (!aus) oeffne(e.id, ev.currentTarget); }} onKeyDown={tasten}>
                  <title>{e.label}</title>
                  <rect className="pbw-hit" x={f.x} y={f.y} width={f.w} height={f.h} rx={10} />
                  <Zeichnung id={e.id} />
                </g>
                {f.kurz.length ? (
                  <text className="pbw-label" x={f.x + f.w / 2} y={BODEN + 26} textAnchor="middle" aria-hidden="true" onClick={beschriftungKlick}>
                    {f.kurz.map((z, i) => <tspan key={z} x={f.x + f.w / 2} dy={i ? 20 : 0}>{z}</tspan>)}
                  </text>
                ) : null}
                {f.oben ? <text className="pbw-label pbw-label-klein" x={f.x + f.w / 2} y={f.y + 16} textAnchor="middle" aria-hidden="true" onClick={beschriftungKlick}>{f.oben}</text> : null}
                </g>
              );
            })}
          </svg>
        </div>
        <div className="pbw-element-chips" role="group" aria-label="Element wählen">
          {WAND_ELEMENTE.map((e) => (
            <button key={e.id} type="button" className="pbw-element-chip" disabled={!bereit || anzahl[e.id] === 0}
              aria-pressed={aktiv === e.id}
              onClick={() => { if (bereit) { rueckfokus.current = null; setAktiv(e.id); setAuswahl({}); } }}>
              {e.label}
            </button>
          ))}
        </div>
        {aktiv && stand ? (
          <Popup key={aktiv} id={aktiv} stand={stand} vorgabe={vorgabe} seite={seite}
            auswahl={auswahl} setAuswahl={setAuswahl} onClose={schliesse}
            boxen={boxen} onUebernehmen={(b, extra) => {
              const el = WAND_ELEMENTE.find((e) => e.id === aktiv)!.label;
              [b, ...extra].forEach((x) => liste.hinzu(x, el));
              schliesse();
            }} />
        ) : seite ? (
          <aside className="pbw-popup pbw-popup-seite pbw-popup-leer ui-card" aria-label="Auswahl">
            <p style={{ margin: 0 }}>{bereit ? "Element an der Wand anklicken – die Auswahl erscheint hier." : "Bitte zuerst Rohrsystem und Bauweise wählen."}</p>
          </aside>
        ) : null}
      </div>

      {/* solo: Stückliste und Hinweis stehen unter beiden Ansichten (PoloBoxAnsichten) */}
      {modus.solo ? null : (
        <>
          <Stueckliste liste={liste} />
          <p className="wz-grundlage ui-small ui-muted">
            <strong>Testbetrieb:</strong> Sortiment laut POLO-BOX Preisliste 2027, nicht von POLOPLAST freigegeben. Hybrid-Boxen (Aufputz mit Spritzwasserhülse) werden bei Mauerwerk und Trockenbau angeboten.
          </p>
        </>
      )}
    </div>
  );
}

/** Hybrid-Boxen erklären, weil die Bauweise schon für die Wand gewählt ist */
const optionsText = (key: BoxSchritt, label: string) => (key === "baukoerper" && label === "Hybrid" ? "Hybrid (Aufputz, für Mauerwerk und Trockenbau)" : label);

type Stand = ReturnType<typeof konfiguriereWandElement>;

function Popup({ id, stand, vorgabe, auswahl, setAuswahl, onClose, onUebernehmen, boxen, seite = false }: {
  id: WandElementId; stand: Stand; vorgabe: WandVorgabe; auswahl: BoxAuswahl; setAuswahl: (a: BoxAuswahl) => void; seite?: boolean;
  onClose: () => void; onUebernehmen: (b: Box, zubehoer: Box[]) => void; boxen: Box[];
}) {
  const el = WAND_ELEMENTE.find((e) => e.id === id)!;
  const f = FLAECHE[id];
  const ref = useRef<HTMLDivElement>(null);
  const { schritte, treffer } = stand;
  const offen = naechsterSchritt(schritte);
  const box = !offen && treffer.length === 1 ? treffer[0] : undefined;

  useEffect(() => { ref.current?.focus(); }, []);
  useEffect(() => {
    const esc = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  const waehle = (key: BoxSchritt, wert: string | null) => {
    const idx = schritte.findIndex((s) => s.key === key);
    const neu: BoxAuswahl = {};
    schritte.slice(0, idx).forEach((s) => { if (auswahl[s.key]) neu[s.key] = auswahl[s.key]; });
    if (wert) neu[key] = wert;
    setAuswahl(neu);
  };

  // Desktop: neben dem Element; links stehende Elemente öffnen nach rechts und umgekehrt
  const mitte = (f.x + f.w / 2) / VB_W;
  const lage = mitte < 0.5 ? { left: `${((f.x + f.w) / VB_W) * 100}%` } : { right: `${(1 - f.x / VB_W) * 100}%` };
  // Box-Bauart nur zeigen, wenn es neben der gewählten Bauweise auch Hybrid gibt
  const gewaehlt = schritte.filter((s) => s.gewaehlt && s !== offen && !(s.key === "baukoerper" && s.automatisch && s.gewaehlt === vorgabe.baukoerper));

  return (
    <div ref={ref} className={seite ? "pbw-popup pbw-popup-seite ui-card" : "pbw-popup ui-card"} style={seite ? undefined : lage} role="dialog" aria-modal="false" aria-labelledby="pbw-popup-t" tabIndex={-1}>
      <div className="pbw-popup-kopf">
        <div>
          <h2 id="pbw-popup-t">{el.label}</h2>
          <p className="ui-small ui-muted">{vorgabe.rohrsystem} · {vorgabe.baukoerper} · {stand.anzahl} {stand.anzahl === 1 ? "Box" : "Boxen"}</p>
        </div>
        <button type="button" className="ui-icon-button pbw-zu" aria-label="Schließen" onClick={onClose}>×</button>
      </div>
      {el.hinweis ? <p className="ui-small ui-muted pbw-popup-hinweis">{el.hinweis}</p> : null}
      {wandHinweis(id, vorgabe) ? <p className="ui-small pbw-popup-hinweis pbw-popup-achtung">{wandHinweis(id, vorgabe)}</p> : null}

      {stand.anzahl === 0 ? (
        <p>Für {vorgabe.rohrsystem} im {vorgabe.baukoerper} gibt es dafür in den Testdaten keine Box.</p>
      ) : (
        <>
          {gewaehlt.length ? (
            <ol className="pbw-pfad">
              {gewaehlt.map((s) => (
                <li key={s.key}>
                  <span className="ui-muted">{s.label}</span>
                  <span><strong>{optionsText(s.key, s.optionen.find((o) => o.wert === s.gewaehlt)?.label ?? "")}</strong>
                    {s.automatisch ? <span className="ui-small ui-muted"> · einzige Möglichkeit</span> : null}</span>
                  {s.automatisch ? <span /> : <button type="button" className="wz-link ui-small" onClick={() => waehle(s.key, null)} aria-label={`${s.label} ändern`}>ändern</button>}
                </li>
              ))}
            </ol>
          ) : null}

          {offen ? (
            <fieldset className="pbw-schritt" key={offen.key}>
              <legend>{offen.label}</legend>
              <div className="pbw-optionen">
                {offen.optionen.map((o) => (
                  <button key={o.wert} type="button" className="pbw-option" onClick={() => waehle(offen.key, o.wert)}>
                    <span>{optionsText(offen.key, o.label)}</span><span className="ui-small ui-muted">{o.anzahl}</span>
                  </button>
                ))}
              </div>
            </fieldset>
          ) : box ? (
            <Ergebnis box={box} zubehoer={zubehoerFuer(boxen, id, box, vorgabe)} onUebernehmen={(z) => onUebernehmen(box, z)}
              details={{ element: el.label, rohrsystem: vorgabe.rohrsystem, baukoerper: vorgabe.baukoerper, ...auswahl }} />
          ) : (
            <TrefferListe treffer={treffer} />
          )}
        </>
      )}
    </div>
  );
}

function Ergebnis({ box, details, zubehoer, onUebernehmen }: {
  box: Box; details: Record<string, unknown>; zubehoer: Box[]; onUebernehmen: (zubehoer: Box[]) => void;
}) {
  const [mit, setMit] = useState<Set<string>>(new Set());
  const { solo, plattform } = usePoloBoxHost();
  return (
    <div className="pbw-ergebnis" aria-live="polite">
      <p className="ui-small ui-muted" style={{ margin: 0 }}>Ihre POLO-BOX</p>
      <MatchcodeKopieren wert={box.matchcode ?? box.artikelnummer} art={box.matchcode ? "Matchcode" : "Artikelnummer"} />
      <p className="ui-small" style={{ margin: 0 }}>Artikelnummer: {box.artikelnummer || <span className="ui-muted">wird noch zugeordnet</span>}</p>
      <p style={{ margin: 0 }}>{box.bezeichnung}</p>
      {solo || !plattform?.produktLink ? null : <p className="ui-small" style={{ margin: 0 }}>{plattform.produktLink(box)}</p>}
      {zubehoer.length ? (
        <fieldset className="pbw-zubehoer">
          <legend>Passendes Zubehör</legend>
          {zubehoer.map((z) => (
            <label key={boxKennung(z)} className="pbw-zubehoer-zeile">
              <input type="checkbox" checked={mit.has(boxKennung(z))}
                onChange={(e) => setMit((m) => { const n = new Set(m); if (e.target.checked) n.add(boxKennung(z)); else n.delete(boxKennung(z)); return n; })} />
              <span>{z.bezeichnung.replace(/^POLO-BOX /, "")} <span className="ui-small ui-muted">· {boxKennung(z)}</span></span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <button type="button" className="ui-button" onClick={() => onUebernehmen(zubehoer.filter((z) => mit.has(boxKennung(z))))}>
        {mit.size ? `In Liste übernehmen (+ ${mit.size} Zubehör)` : "In Liste übernehmen"}
      </button>
      {solo || !plattform?.projekt ? null : (
        <details className="pbw-projekt">
          <summary>Zu Projekt hinzufügen</summary>
          <Fragment key={boxKennung(box)}>{plattform.projekt(box, details)}</Fragment>
        </details>
      )}
    </div>
  );
}

function TrefferListe({ treffer }: { treffer: Box[] }) {
  return (
    <ul className="wz-treffer">
      {treffer.slice(0, 8).map((b) => <li key={boxKennung(b)}><span className="wz-treffer-nr">{b.matchcode ?? b.artikelnummer}</span> <span title={b.bezeichnung}>{b.bezeichnung}</span></li>)}
    </ul>
  );
}


/* ------------------------------------------------------------------ Zeichnung (2D-Frontansicht) */

function Hintergrund() {
  return (
    <g aria-hidden="true">
      <defs>
        <pattern id="pbw-fliesen-diagonal" width="30" height="30" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <path d="M30 0H0V30" className="pbw-fuge-kraeftig" />
        </pattern>
      </defs>
      <rect className="pbw-wand" x={0} y={20} width={1562} height={BODEN - 20} />
      {/* Fliesenspiegel Bad und Spültisch */}
      <rect fill="url(#pbw-fliesen-diagonal)" x={1386} y={318} width={164} height={112} />
      {/* Außenwand */}
      <rect className="pbw-fassade" x={1562} y={20} width={110} height={BODEN - 20} />
      <text className="pbw-label pbw-label-klein" x={1617} y={VB_Y + 30} textAnchor="middle">Außenwand</text>
      <line className="pbw-boden" x1={0} y1={BODEN} x2={VB_W} y2={BODEN} />
    </g>
  );
}

/** Elemente etwas kleiner zeichnen (mehr Luft dazwischen); stehende Elemente bleiben am Boden */
const MASSSTAB = 0.88;
const AM_BODEN: WandElementId[] = ["badewanne", "dusche", "wc", "waschmaschine", "spueltisch"];
function verkleinert(id: WandElementId) {
  const f = FLAECHE[id];
  const ax = f.x + f.w / 2, ay = AM_BODEN.includes(id) ? BODEN : f.y + f.h / 2;
  return `translate(${ax} ${ay}) scale(${MASSSTAB}) translate(${-ax} ${-ay})`;
}

/** Vereinfachte 2D-Frontansicht (Stil „B“): wenige Grundformen je Element, Anschluss als blauer Punkt */
function Zeichnung({ id }: { id: WandElementId }): ReactNode {
  return <g transform={verkleinert(id)}>{form(id)}</g>;
}

function form(id: WandElementId): ReactNode {
  switch (id) {
    case "badewanne":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={36} y={462} width={288} height={12} rx={6} />
          <path className="pbw-obj" d="M42 474 h276 q0 108 -40 116 h-196 q-40 -8 -40 -116 z" />
          <path className="pbw-akzent" d="M160 400 h40 M180 400 v26" />
          <circle className="pbw-box" cx={180} cy={400} r={6} />
        </g>
      );
    case "dusche":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={362} y={574} width={176} height={16} rx={6} />
          <rect className="pbw-glas" x={366} y={262} width={4} height={312} />
          <rect className="pbw-obj" x={436} y={354} width={48} height={32} rx={10} />
          <circle className="pbw-box" cx={460} cy={370} r={7} />
        </g>
      );
    case "kopfbrause":
      return (
        <g aria-hidden="true">
          <path className="pbw-akzent" d="M460 206 v40" />
          <rect className="pbw-obj" x={420} y={246} width={80} height={12} rx={6} />
          <circle className="pbw-box" cx={460} cy={206} r={6} />
        </g>
      );
    case "waschtisch":
      return (
        <g aria-hidden="true">
          <rect className="pbw-spiegel" x={600} y={222} width={120} height={114} rx={8} />
          <path className="pbw-obj" d="M586 386 h148 q0 40 -30 44 h-88 q-30 -4 -30 -44 z" />
          <rect className="pbw-obj" x={600} y={430} width={120} height={90} rx={8} />
          <path className="pbw-akzent" d="M660 386 v-22 h14" />
          <circle className="pbw-box" cx={660} cy={455} r={6} />
        </g>
      );
    case "handwaschbecken":
      return (
        <g aria-hidden="true">
          <path className="pbw-obj" d="M768 386 h76 q0 30 -24 32 h-28 q-24 -2 -24 -32 z" />
          <path className="pbw-akzent" d="M806 386 v-16 h10" />
          <circle className="pbw-box" cx={806} cy={355} r={6} />
        </g>
      );
    case "wc":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={902} y={400} width={76} height={54} rx={10} />
          <rect className="pbw-obj" x={892} y={460} width={96} height={10} rx={5} />
          <path className="pbw-obj" d="M897 470 h86 q0 72 -26 122 h-34 q-26 -50 -26 -122 z" />
          <path className="pbw-akzent" d="M884 428 h18" />
          <circle className="pbw-box" cx={884} cy={428} r={6} />
        </g>
      );
    case "heizkoerper":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={1016} y={440} width={120} height={108} rx={8} />
          {[0, 1, 2, 3].map((i) => <line key={i} className="pbw-linie" x1={1040 + i * 24} y1={454} x2={1040 + i * 24} y2={534} />)}
          <path className="pbw-akzent" d="M1070 548 v30 M1082 548 v30" />
          <circle className="pbw-box" cx={1076} cy={576} r={6} />
        </g>
      );
    case "speicher":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={1182} y={176} width={88} height={168} rx={30} />
          <path className="pbw-akzent" d="M1210 344 v26 M1242 344 v26" />
          <circle className="pbw-box" cx={1226} cy={372} r={6} />
        </g>
      );
    case "waschmaschine":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={1176} y={440} width={100} height={150} rx={10} />
          <circle className="pbw-obj" cx={1226} cy={520} r={30} />
          <path className="pbw-akzent" d="M1196 418 h30 v22" />
          <circle className="pbw-box" cx={1196} cy={418} r={6} />
        </g>
      );
    case "wasserzaehler":
      return (
        <g aria-hidden="true">
          <path className="pbw-akzent" d="M1335 340 v24 M1335 424 v26" />
          <circle className="pbw-obj" cx={1335} cy={394} r={30} />
          <rect className="pbw-display" x={1312} y={383} width={46} height={22} rx={3} />
          <Digitalanzeige x={1315} y={387} ziffern="1234" />
          <circle className="pbw-box" cx={1335} cy={446} r={6} />
        </g>
      );
    case "spueltisch":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={1384} y={428} width={168} height={14} rx={6} />
          <rect className="pbw-obj" x={1392} y={442} width={152} height={148} rx={8} />
          <path className="pbw-akzent" d="M1440 428 v-38 h22 v8" />
          <circle className="pbw-box" cx={1446} cy={470} r={6} />
        </g>
      );
    case "aussenarmatur":
      return (
        <g aria-hidden="true">
          <rect className="pbw-obj" x={1600} y={448} width={36} height={36} rx={8} />
          <path className="pbw-akzent" d="M1618 466 h26 v18" />
          <circle className="pbw-box" cx={1618} cy={466} r={6} />
          <g className="pbw-schnee" transform="translate(1618 528)">
            {[0, 60, 120].map((w) => (
              <g key={w} transform={`rotate(${w})`}><path d="M0 -18 V18 M-5 -13 L0 -8 L5 -13 M-5 13 L0 8 L5 13" /></g>
            ))}
          </g>
        </g>
      );
    case "sonstige":
      return (
        <g aria-hidden="true">
          <rect className="pbw-sonstige" x={1686} y={238} width={48} height={204} rx={12} />
          <text className="pbw-fragezeichen" x={1710} y={356} textAnchor="middle">?</text>
        </g>
      );
  }
}

/** Siebensegment-Ziffern (Digitalanzeige des Wasserzählers); unbeleuchtete Segmente schwach sichtbar */
const SEGMENTE: Record<string, string> = { "0": "abcdef", "1": "bc", "2": "abged", "3": "abgcd", "4": "fgbc", "5": "afgcd", "6": "afgedc", "7": "abc", "8": "abcdefg", "9": "abcdfg" };
function Digitalanzeige({ x, y, ziffern, w = 8, h = 14, abstand = 2.5, t = 1.8 }: { x: number; y: number; ziffern: string; w?: number; h?: number; abstand?: number; t?: number }) {
  const lage = (sx: number): Record<string, [number, number, number, number]> => ({
    a: [sx + t, y, w - 2 * t, t], b: [sx + w - t, y + t, t, h / 2 - 1.5 * t], c: [sx + w - t, y + h / 2 + t / 2, t, h / 2 - 1.5 * t],
    d: [sx + t, y + h - t, w - 2 * t, t], e: [sx, y + h / 2 + t / 2, t, h / 2 - 1.5 * t], f: [sx, y + t, t, h / 2 - 1.5 * t], g: [sx + t, y + h / 2 - t / 2, w - 2 * t, t],
  });
  return (
    <g>
      {[...ziffern].map((z, i) => {
        const seg = lage(x + i * (w + abstand));
        return Object.entries(seg).map(([k, [rx, ry, rw, rh]]) => (
          <rect key={`${i}${k}`} className={SEGMENTE[z]?.includes(k) ? "pbw-seg" : "pbw-seg-aus"} x={rx} y={ry} width={rw} height={rh} rx={0.6} />
        ));
      })}
    </g>
  );
}
