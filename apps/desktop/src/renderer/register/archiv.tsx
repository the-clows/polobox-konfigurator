import { useEffect, useMemo, useRef, useState } from "react";
import { euro, rechne, type ArchivEintrag } from "../angebot";

/** Arbeitsdatei: gespeicherte Angebote suchen, öffnen, löschen */
export function ArchivDialog({ archiv, aktuell, oeffnen, loeschen, schliessen }: {
  archiv: ArchivEintrag[]; aktuell: string; oeffnen: (id: string) => void; loeschen: (id: string) => void; schliessen: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [suche, setSuche] = useState("");
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  const liste = useMemo(() => {
    const s = suche.trim().toLowerCase();
    return archiv.filter((e) => !s || [e.angebot.kunde.firma, e.angebot.projekt.bezeichnung, e.angebot.kunde.ort, e.angebot.intern.status].join(" ").toLowerCase().includes(s));
  }, [archiv, suche]);
  return (
    <dialog ref={ref} className="pc-dialog ui-card" aria-label="Angebot öffnen" onClose={schliessen} onCancel={schliessen}>
      <div className="pc-titelzeile">
        <h2>Angebot öffnen</h2>
        <span className="ui-small ui-muted">{archiv.length} gespeicherte Angebote</span>
        <span className="pc-aktionen"><button type="button" className="ui-button" data-variant="secondary" onClick={() => ref.current?.close()}>Schließen</button></span>
      </div>
      <input className="ui-input" type="search" placeholder="Suchen nach Kunde, Projekt, Ort, Status" value={suche} autoFocus onChange={(e) => setSuche(e.target.value)} aria-label="Angebote suchen" />
      <div className="pc-archiv">
        <div className="pc-archiv-zeile pc-archiv-kopf"><span>Kunde · Projekt</span><span>Angebotsdatum</span><span>Status</span><span className="re">Summe netto</span><span>Gespeichert</span><span /></div>
        <div className="pc-archiv-rumpf">
          {liste.length === 0 ? <p className="ui-muted pc-leer">{archiv.length ? "Keine Treffer." : "Noch keine Angebote gespeichert – „Angebot speichern“ legt das aktuelle Angebot hier ab."}</p> : null}
          {liste.map(({ angebot: a, gespeichertAm }) => (
            <div key={a.id} className="pc-archiv-zeile" data-aktuell={a.id === aktuell || undefined}>
              <span className="pc-archiv-name"><strong>{a.kunde.firma || "(ohne Kunde)"}</strong><span className="ui-small ui-muted">{a.projekt.bezeichnung || "(ohne Projektbezeichnung)"}{a.id === aktuell ? " · geöffnet" : ""}</span></span>
              <span>{a.projekt.datum}</span>
              <span>{a.intern.status === "versendet" && a.intern.versendetAm ? `versendet am ${a.intern.versendetAm}` : a.intern.status}</span>
              <span className="re">{euro(rechne(a).netto)}</span>
              <span className="ui-small">{gespeichertAm}</span>
              <span className="pc-archiv-knoepfe">
                <button type="button" className="ui-button" onClick={() => { oeffnen(a.id); ref.current?.close(); }}>Öffnen</button>
                <button type="button" className="wz-link ui-small" onClick={() => { if (window.confirm(`Angebot „${a.kunde.firma || a.projekt.bezeichnung || "ohne Namen"}“ aus der Arbeitsdatei löschen?`)) loeschen(a.id); }}>Löschen</button>
              </span>
            </div>
          ))}
        </div>
      </div>
    </dialog>
  );
}
