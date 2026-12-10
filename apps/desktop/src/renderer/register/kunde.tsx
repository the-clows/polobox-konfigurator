import { useId, type ReactNode } from "react";
import type { Arbeitsstand } from "../app";
import { briefanrede, type Intern, type Kunde, type Projekt } from "../angebot";

/** Register 1: Kunde, Projekt und interne Angaben (intern = nicht im Angebot) */
export function KundeProjekt({ angebot, setAngebot, gehe }: Arbeitsstand) {
  const k = angebot.kunde, p = angebot.projekt, i = angebot.intern;
  const setK = (neu: Partial<Kunde>) => setAngebot((a) => ({ ...a, kunde: { ...a.kunde, ...neu } }));
  const setP = (neu: Partial<Projekt>) => setAngebot((a) => ({ ...a, projekt: { ...a.projekt, ...neu } }));
  const setI = (neu: Partial<Intern>) => setAngebot((a) => ({ ...a, intern: { ...a.intern, ...neu } }));
  return (
    <div className="pc-seite pc-kunde">
      <div className="pc-titelzeile">
        <h1>Kunde und Projekt</h1>
        <span className="ui-muted ui-small">Für das Angebot nötig: Firma, Adresse, Projektbezeichnung</span>
        <span className="pc-aktionen"><button type="button" className="ui-button" onClick={() => gehe("konfigurator")}>Weiter zum Konfigurator</button></span>
      </div>
      <div className="pc-drei">
        <Karte titel="Kunde" sub="erscheint im Angebot · später aus dem CRM">
          <Feld label="Firma" wert={k.firma} setze={(v) => setK({ firma: v })} />
          <Zwei><Feld label="Kundennummer" wert={k.kundennummer} setze={(v) => setK({ kundennummer: v })} /><Feld label="UID-Nummer" wert={k.uid} setze={(v) => setK({ uid: v })} /></Zwei>
          <Feld label="Straße" wert={k.strasse} setze={(v) => setK({ strasse: v })} />
          <div className="pc-plz"><Feld label="PLZ" wert={k.plz} setze={(v) => setK({ plz: v })} /><Feld label="Ort" wert={k.ort} setze={(v) => setK({ ort: v })} /></div>
          <div className="pc-person">
            <Auswahl label="Anrede" wert={k.anrede ?? ""} setze={(v) => setK({ anrede: v as Kunde["anrede"] })} optionen={[["", "–"], ["Herr", "Herr"], ["Frau", "Frau"]]} />
            <Feld label="Titel" wert={k.titel ?? ""} setze={(v) => setK({ titel: v })} />
            <Feld label="Ansprechpartner (Vor- und Nachname)" wert={k.ansprechpartner} setze={(v) => setK({ ansprechpartner: v })} />
          </div>
          <Feld label="Telefon" wert={k.telefon} setze={(v) => setK({ telefon: v })} />
          <Feld label="E-Mail" typ="email" wert={k.email} setze={(v) => setK({ email: v })} />
          <p className="ui-small ui-muted">Briefanrede: {briefanrede(k)}</p>
        </Karte>
        <Karte titel="Projekt" sub="Bauvorhaben und Lieferung">
          <Feld label="Projektbezeichnung / Bauvorhaben" wert={p.bezeichnung} setze={(v) => setP({ bezeichnung: v })} />
          <Feld label="Projektadresse" wert={p.adresse} setze={(v) => setP({ adresse: v })} />
          <label className="pc-haken"><input type="checkbox" checked={p.lieferWieProjekt} onChange={(e) => setP({ lieferWieProjekt: e.target.checked })} /> Lieferadresse wie Projektadresse</label>
          {p.lieferWieProjekt ? null : <Feld label="Lieferadresse" wert={p.lieferadresse} setze={(v) => setP({ lieferadresse: v })} />}
          <Zwei><Feld label="Angebotsdatum" wert={p.datum} setze={(v) => setP({ datum: v })} /><Feld label="Gültig bis" wert={p.gueltigBis} setze={(v) => setP({ gueltigBis: v })} /></Zwei>
          <Auswahl label="Empfänger / Vorlage" wert={p.vorlage} setze={(v) => setP({ vorlage: v as Projekt["vorlage"] })}
            optionen={[["Verarbeiter", "Verarbeiter (Installateur)"], ["Großhandel", "Großhandel"]]} />
          <p className="ui-small ui-muted">Anfangs- und Schlusstext, AGB und Bedingungen kommen aus der Vorlage (Einstellungen).</p>
        </Karte>
        <Karte titel="Intern" sub="nicht im Angebot – nur in der Anwendung" intern>
          <Zwei>
            <Auswahl label="Status" wert={i.status} setze={(v) => setI({ status: v as Intern["status"] })} optionen={[["offen", "offen"], ["versendet", "versendet"], ["beauftragt", "beauftragt"], ["abgelehnt", "abgelehnt"]]} />
            <Feld label="Wiedervorlage" wert={i.wiedervorlage} setze={(v) => setI({ wiedervorlage: v })} />
          </Zwei>
          <Zwei>
            <Feld label="Großhändler (Bestellweg)" wert={i.grosshaendler} setze={(v) => setI({ grosshaendler: v })} />
            <Auswahl label="Auftragschance" wert={i.chance} setze={(v) => setI({ chance: v })} optionen={[["hoch", "hoch (ab 70 %)"], ["mittel", "mittel (40–70 %)"], ["gering", "gering (unter 40 %)"]]} />
          </Zwei>
          <Zwei><Feld label="Planer / Architekt" wert={i.planer} setze={(v) => setI({ planer: v })} /><Feld label="Mitbewerber" wert={i.mitbewerber} setze={(v) => setI({ mitbewerber: v })} /></Zwei>
          <Feld label="Innendienst" wert={i.innendienst} setze={(v) => setI({ innendienst: v })} />
          <Notiz wert={i.notizen} setze={(v) => setI({ notizen: v })} />
        </Karte>
      </div>
    </div>
  );
}

function Karte({ titel, sub, intern, children }: { titel: string; sub: string; intern?: boolean; children: ReactNode }) {
  return (
    <section className="ui-card pc-karte" data-intern={intern || undefined}>
      <div><h2>{titel}</h2><p className="ui-small ui-muted">{sub}</p></div>
      {children}
    </section>
  );
}
const Zwei = ({ children }: { children: ReactNode }) => <div className="pc-zwei">{children}</div>;

function Feld({ label, wert, setze, typ = "text" }: { label: string; wert: string; setze: (v: string) => void; typ?: string }) {
  const id = useId();
  return <div className="ui-field"><label className="ui-label" htmlFor={id}>{label}</label><input id={id} className="ui-input" type={typ} value={wert} onChange={(e) => setze(e.target.value)} /></div>;
}
function Auswahl({ label, wert, setze, optionen }: { label: string; wert: string; setze: (v: string) => void; optionen: [string, string][] }) {
  const id = useId();
  return <div className="ui-field"><label className="ui-label" htmlFor={id}>{label}</label><select id={id} className="ui-select" value={wert} onChange={(e) => setze(e.target.value)}>{optionen.map(([w, t]) => <option key={w} value={w}>{t}</option>)}</select></div>;
}
function Notiz({ wert, setze }: { wert: string; setze: (v: string) => void }) {
  const id = useId();
  return <div className="ui-field pc-notiz"><label className="ui-label" htmlFor={id}>Notizen</label><textarea id={id} className="ui-input" value={wert} onChange={(e) => setze(e.target.value)} /></div>;
}
