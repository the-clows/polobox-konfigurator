import { useEffect, useMemo, useRef, useState } from "react";
import type { Arbeitsstand } from "../app";
import { dupliziere, euro, konditionVon, neueId, rechne, verschiebe, zahl, type ArtikelZeile, type Kondition, type Zeile } from "../angebot";
import { ArtikelSuche } from "./artikelsuche";
import { MengeFeld } from "./menge";

/** Vorläufige Rabattgrenzen (Rolle Außendienst) – endgültige Werte und Freigabe folgen mit den Einstellungen */
export const GRENZE_R1 = 45, GRENZE_R2 = 5;

const mitVorzeichen = (n: number) => { const g = Math.round(n * 100) / 100; return g === 0 ? euro(0) : `${g < 0 ? "−" : "+"} ${euro(Math.abs(g))}`; };

/** Register 3: Positionen mit Reihenfolge, Gliederung, Positionskondition; darunter Rabatt 1, Rabatt 2 und Summen */
export function Positionen({ angebot, setAngebot, profil }: Arbeitsstand) {
  const [wahl, setWahl] = useState<string | null>(null);
  const r = useMemo(() => rechne(angebot), [angebot]);
  const zeilen = angebot.zeilen;
  const setZeilen = (f: (z: Zeile[]) => Zeile[]) => setAngebot((a) => ({ ...a, zeilen: f(a.zeilen) }));
  const aendere = (id: string, neu: Partial<ArtikelZeile> & Partial<{ text: string }>) => setZeilen((l) => l.map((z) => (z.id === id ? ({ ...z, ...neu } as Zeile) : z)));
  const [menue, setMenue] = useState<string | null>(null);
  const [suche, setSuche] = useState(false);
  // Drag and Drop: nur über den Griff (Eingabefelder bleiben normal bedienbar)
  const [griff, setGriff] = useState<string | null>(null);
  const [ziehe, setZiehe] = useState<string | null>(null);
  const [ziel, setZiel] = useState<{ id: string; danach: boolean } | null>(null);
  const ablegen = () => {
    if (ziehe && ziel) setZeilen((l) => verschiebe(l, ziehe, ziel.id, ziel.danach));
    setZiehe(null); setZiel(null); setGriff(null);
  };
  const einfuegen = (z: Zeile) => {
    setZeilen((l) => { const i = wahl ? l.findIndex((x) => x.id === wahl) : -1; const n = l.slice(); n.splice(i < 0 ? n.length : i + 1, 0, z); return n; });
    setWahl(z.id);
  };
  const sonder = () => {
    const nr = `SA-${new Date().getFullYear()}-${profil.kuerzel || "XX"}-${String(angebot.saZaehler).padStart(4, "0")}`;
    setAngebot((a) => ({ ...a, saZaehler: a.saZaehler + 1 }));
    einfuegen({ id: neueId(), typ: "artikel", sonder: true, element: "Sonderanfertigung", matchcode: null, artikelnummer: nr, bezeichnung: "Sonderanfertigung: ", rohrsystem: null, baukoerper: null, menge: 1, listenpreis: null, kondition: "keine", wert: "" });
  };
  const ueber = zahl(angebot.rabatt1) > GRENZE_R1 || zahl(angebot.rabatt2) > GRENZE_R2;

  return (
    <div className="pc-seite pc-pos">
      {suche ? <ArtikelSuche einfuegen={einfuegen} schliessen={() => setSuche(false)} /> : null}
      <div className="pc-titelzeile">
        <h1>Positionen</h1>
        <span className="pc-aktionen">
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => setSuche(true)}>+ Artikel</button>
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => einfuegen({ id: neueId(), typ: "titel", text: "Neue Überschrift" })}>+ Überschrift</button>
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => einfuegen({ id: neueId(), typ: "hinweis", text: "" })}>+ Hinweis zur Position</button>
          <button type="button" className="ui-button" data-variant="secondary" onClick={() => einfuegen({ id: neueId(), typ: "frei", text: "" })}>+ Freitext</button>
          <button type="button" className="ui-button" data-variant="secondary" onClick={sonder}>+ Sonderanfertigung</button>
        </span>
      </div>
      <section className="pc-tabelle ui-card" aria-label="Positionen">
        <div className="pc-pos-zeile pc-pos-kopf"><span aria-hidden="true" /><span>Pos.</span><span>LV-Nr.</span><span>Artikel</span><span className="re">Menge</span><span className="re">Listenpreis brutto</span><span>Positionskondition</span><span className="re">Einzel netto</span><span className="re">Gesamt netto</span><span /></div>
        <div className="pc-tabelle-rumpf">
          {zeilen.length === 0 ? <p className="ui-muted pc-leer">Noch keine Positionen – Boxen im Konfigurator übernehmen oder hier Zeilen einfügen.</p> : null}
          {r.zeilen.map(({ zeile: z, pos, einzel, gesamt, weg }) => (
            <div key={z.id} className="pc-pos-zeile" data-typ={z.typ} data-wahl={wahl === z.id || undefined} onClick={() => setWahl(z.id)}
              draggable={griff === z.id} data-zieht={ziehe === z.id || undefined}
              data-ziel={ziel?.id === z.id && ziehe !== z.id ? (ziel.danach ? "unten" : "oben") : undefined}
              onDragStart={(e) => { setZiehe(z.id); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", z.id); }}
              onDragOver={(e) => {
                if (!ziehe) return;
                e.preventDefault();
                const b = e.currentTarget.getBoundingClientRect();
                const danach = e.clientY > b.top + b.height / 2;
                if (ziel?.id !== z.id || ziel.danach !== danach) setZiel({ id: z.id, danach });
              }}
              onDrop={(e) => { e.preventDefault(); ablegen(); }}
              onDragEnd={() => { setZiehe(null); setZiel(null); setGriff(null); }}>
              <span className="pc-griff" title="Zum Verschieben ziehen" aria-hidden="true"
                onMouseDown={() => setGriff(z.id)} onMouseUp={() => { if (!ziehe) setGriff(null); }}>⠿</span>
              <span className="fett">{pos}</span>
              {z.typ === "artikel" ? (
                <>
                  <input className="ui-input pc-klein pc-lv" value={z.lvNr ?? ""} placeholder="–" maxLength={30} aria-label={`LV-Nr. Position ${pos}`}
                    onChange={(e) => aendere(z.id, { lvNr: e.target.value })} />
                  <span className="pc-artikel">
                    <span className="pc-kennung">{z.sonder ? z.artikelnummer : `${z.matchcode ?? z.artikelnummer}${z.matchcode && z.artikelnummer ? ` · ${z.artikelnummer}` : ""}`}</span>
                    {z.sonder
                      ? <input className="ui-input pc-klein" value={z.bezeichnung} onChange={(e) => aendere(z.id, { bezeichnung: e.target.value })} aria-label="Bezeichnung der Sonderanfertigung" />
                      : <span className="pc-text" title={z.bezeichnung}>{z.bezeichnung.replace(/^POLO-BOX /, "")}</span>}
                  </span>
                  <span className="re"><MengeFeld wert={z.menge} bezeichnung={z.matchcode ?? z.artikelnummer} aendern={(n) => aendere(z.id, { menge: n })} /></span>
                  <span className="re">{z.sonder
                    ? <input className="ui-input pc-klein pc-zahl" inputMode="decimal" placeholder="–" value={z.listenpreis ?? ""} aria-label="Listenpreis brutto"
                      onChange={(e) => aendere(z.id, { listenpreis: e.target.value.trim() ? zahl(e.target.value) : null })} />
                    : euro(z.listenpreis)}</span>
                  <span className="pc-kond">
                    <select className="ui-select pc-klein" value={konditionVon(z)} aria-label="Positionskondition"
                      onChange={(e) => aendere(z.id, { kondition: e.target.value as Kondition, wert: e.target.value === "keine" ? "" : z.wert })}>
                      <option value="keine">–</option><option value="fixNetto">Fixpreis netto</option><option value="fixBrutto">Fixpreis brutto</option>
                    </select>
                    {konditionVon(z) !== "keine"
                      ? <input className="ui-input pc-klein pc-zahl" inputMode="decimal" value={z.wert} placeholder="€" aria-label="Fixpreis je Stück" onChange={(e) => aendere(z.id, { wert: e.target.value })} />
                      : null}
                  </span>
                  <span className="re"><span>{euro(einzel)}</span><span className="ui-small ui-muted pc-weg">{weg}</span></span>
                  <span className="re fett">{euro(gesamt)}</span>
                </>
              ) : (
                <input className="ui-input pc-klein pc-textzeile" value={z.text} placeholder={z.typ === "hinweis" ? "Hinweis zur Position darüber, z. B. Lieferzeit" : z.typ === "frei" ? "Freitext" : "Überschrift"}
                  aria-label={z.typ === "titel" ? "Überschrift" : z.typ === "hinweis" ? "Hinweis" : "Freitext"} onChange={(e) => aendere(z.id, { text: e.target.value })} />
              )}
              <ZeilenMenue offen={menue === z.id} umschalten={(o) => setMenue(o ? z.id : null)} name={z.typ === "artikel" ? (z.matchcode ?? z.artikelnummer) : z.text || "Zeile"}
                duplizieren={() => { setZeilen((l) => dupliziere(l, z.id)); setMenue(null); }}
                loeschen={() => { setZeilen((l) => l.filter((x) => x.id !== z.id)); setMenue(null); }} />
            </div>
          ))}
        </div>
      </section>
      <section className="pc-konditionen" aria-label="Rabatte und Summen">
        <div className="ui-card pc-kasten pc-rabatt" aria-label="Rabatt 1">
          <label className="pc-prozent">Rabatt 1 <input className="ui-input pc-zahl" inputMode="decimal" value={angebot.rabatt1} placeholder="0" aria-label="Rabatt 1 in Prozent" onChange={(e) => setAngebot((a) => ({ ...a, rabatt1: e.target.value }))} /> %</label>
        </div>
        <div className="ui-card pc-kasten pc-rabatt" aria-label="Rabatt 2">
          <label className="pc-prozent">Rabatt 2 <input className="ui-input pc-zahl" inputMode="decimal" value={angebot.rabatt2} placeholder="0" aria-label="Rabatt 2 in Prozent" onChange={(e) => setAngebot((a) => ({ ...a, rabatt2: e.target.value }))} /> %</label>
          <label className="pc-haken"><input type="checkbox" checked={!!angebot.fixNettoRabattieren} onChange={(e) => setAngebot((a) => ({ ...a, fixNettoRabattieren: e.target.checked }))} /> Fixpreis netto rabattieren</label>
        </div>
        <div className="pc-summen">
          {ueber ? <p className="pc-warnung">Über der vorläufigen Rabattgrenze (Rabatt 1 {GRENZE_R1} %, Rabatt 2 {GRENZE_R2} %) – Freigabe der Verkaufsleitung nötig.</p> : null}
          <div><span>Listenwert brutto</span><strong>{euro(r.listenwert)}</strong></div>
          <div><span>Fixpreise</span><strong>{mitVorzeichen(r.nachPositionen - r.listenwert)}</strong></div>
          <div><span>Rabatt 1</span><strong>{mitVorzeichen(r.nachRabatt1 - r.nachPositionen)}</strong></div>
          <div><span>Rabatt 2</span><strong>{mitVorzeichen(r.netto - r.nachRabatt1)}</strong></div>
          <div className="pc-summe-gesamt"><span>Angebotssumme netto, ohne MwSt.{r.aufAnfrage ? ` · ${r.aufAnfrage} Pos. auf Anfrage nicht enthalten` : ""}</span><strong>{euro(r.netto)}</strong></div>
        </div>
      </section>
    </div>
  );
}

/** Menü „…“ je Zeile: Duplizieren (Kopie darunter) und Löschen */
function ZeilenMenue({ offen, umschalten, name, duplizieren, loeschen }: { offen: boolean; umschalten: (o: boolean) => void; name: string; duplizieren: () => void; loeschen: () => void }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!offen) return;
    const zu = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) umschalten(false); };
    const taste = (e: KeyboardEvent) => { if (e.key === "Escape") umschalten(false); };
    document.addEventListener("mousedown", zu); document.addEventListener("keydown", taste);
    return () => { document.removeEventListener("mousedown", zu); document.removeEventListener("keydown", taste); };
  }, [offen, umschalten]);
  return (
    <span className="pc-menue" ref={ref} onClick={(e) => e.stopPropagation()}>
      <button type="button" className="ui-icon-button pc-menue-knopf" aria-label={`Aktionen für ${name}`} aria-haspopup="menu" aria-expanded={offen} onClick={() => umschalten(!offen)}>…</button>
      {offen ? (
        <span className="pc-menue-liste" role="menu">
          <button type="button" role="menuitem" autoFocus onClick={duplizieren}>Duplizieren</button>
          <button type="button" role="menuitem" data-gefahr onClick={loeschen}>Löschen</button>
        </span>
      ) : null}
    </span>
  );
}
