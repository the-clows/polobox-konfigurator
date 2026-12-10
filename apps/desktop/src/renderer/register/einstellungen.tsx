import { useId, useRef, useState } from "react";
import type { Arbeitsstand } from "../app";
import { PLATZHALTER, STANDARD_TEXTE, TEXTBAUSTEINE, type Profil, type Vorlage } from "../texte";

type Bereich = "profil" | "texte" | "nummern" | "vorgaben" | "konditionen" | "ausgabe" | "daten" | "info";
const BEREICHE: { id: Bereich; name: string; gesperrt?: boolean; folgt?: string }[] = [
  { id: "profil", name: "Mein Profil" },
  { id: "texte", name: "Vorlagen und Texte" },
  { id: "nummern", name: "Kopfdaten und Nummern", folgt: "Zusätzliche Kopffelder für Kunde und Projekt. Nummernkreise je Mitarbeiter: Angebot AN-Jahr-Kürzel-Zähler, Sonderanfertigung SA-Jahr-Kürzel-Zähler; der Zähler beginnt jedes Jahr bei 1." },
  { id: "vorgaben", name: "Vorgaben", folgt: "Standard-Rohrsystem, Bauweise und Außendurchmesser für neue Angebote." },
  { id: "konditionen", name: "Konditionen und Rabattgrenzen", gesperrt: true, folgt: "Rabattgrenzen je Rolle und Freigabecodes der Verkaufsleitung (offline prüfbar). Gesperrt mit Kennwort." },
  { id: "ausgabe", name: "Ausgabe", folgt: "Firmendaten, Logo, PDF-Layout, Dateinamen und Spalten des Excel-Exports." },
  { id: "daten", name: "Preise und Daten", gesperrt: true, folgt: "Preisliste und Datenstand, Import aus Excel/CSV mit Spaltenzuordnung, Sicherung und Wiederherstellung. Gesperrt mit Kennwort." },
  { id: "info", name: "Info" },
];

/** Register 5: Einstellungen – gelten für alle Angebote */
export function Einstellungen(stand: Arbeitsstand) {
  const [bereich, setBereich] = useState<Bereich>("texte");
  const b = BEREICHE.find((x) => x.id === bereich)!;
  return (
    <div className="pc-seite pc-einst">
      <div className="pc-titelzeile"><h1>Einstellungen</h1><span className="ui-muted ui-small">gelten für alle Angebote</span></div>
      <div className="pc-einst-rumpf">
        <nav className="ui-card pc-einst-nav" aria-label="Bereiche">
          {BEREICHE.map((x) => (
            <button key={x.id} type="button" aria-current={x.id === bereich ? "true" : undefined} onClick={() => setBereich(x.id)}>
              <span>{x.name}</span>{x.gesperrt ? <span className="ui-small">gesperrt</span> : null}
            </button>
          ))}
        </nav>
        {bereich === "profil" ? <ProfilBereich {...stand} /> : bereich === "texte" ? <TexteBereich {...stand} /> : bereich === "info" ? <Info {...stand} /> : (
          <section className="ui-card pc-kasten"><h2>{b.name}</h2><p>{b.folgt}</p><p className="ui-small ui-muted">Folgt in der nächsten Ausbaustufe.</p></section>
        )}
      </div>
    </div>
  );
}

function ProfilBereich({ profil, setProfil }: Arbeitsstand) {
  const feld = (k: keyof Profil, label: string, hinweis?: string) => <Feld key={k} label={label} hinweis={hinweis} wert={profil[k]} setze={(v) => setProfil((p) => ({ ...p, [k]: k === "kuerzel" ? v.toUpperCase().slice(0, 4) : v }))} />;
  return (
    <section className="ui-card pc-kasten pc-profil">
      <h2>Mein Profil <span className="ui-small ui-muted">erscheint im Angebot (Ansprechpartner, Grußformel)</span></h2>
      {feld("name", "Name")}
      {feld("kuerzel", "Kürzel", "für Angebots- und Sonderanfertigungsnummern, z. B. MK")}
      {feld("funktion", "Funktion")}
      {feld("telefon", "Telefon")}
      {feld("email", "E-Mail")}
      <p className="ui-small ui-muted">Später automatisch aus dem Windows-Firmenkonto.</p>
    </section>
  );
}

function TexteBereich({ texte, setTexte }: Arbeitsstand) {
  const [vorlage, setVorlage] = useState<Vorlage>("Verarbeiter");
  const [id, setId] = useState("anfang");
  const feld = useRef<HTMLTextAreaElement>(null);
  const baustein = TEXTBAUSTEINE.find((t) => t.id === id)!;
  const wert = texte[vorlage]?.[id] ?? STANDARD_TEXTE[vorlage][id] ?? "";
  const setze = (v: string) => setTexte((t) => ({ ...t, [vorlage]: { ...STANDARD_TEXTE[vorlage], ...t[vorlage], [id]: v } }));
  const einsetzen = (p: string) => {
    const el = feld.current;
    const pos = el ? el.selectionStart : wert.length;
    setze(wert.slice(0, pos) + p + wert.slice(el ? el.selectionEnd : pos));
    requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(pos + p.length, pos + p.length); });
  };
  return (
    <div className="pc-texte-bereich">
      <section className="ui-card pc-kasten pc-bausteine" aria-label="Textbausteine">
        <div className="pbw-umschalter" role="group" aria-label="Vorlage">
          {(["Verarbeiter", "Großhandel"] as const).map((v) => <button key={v} type="button" className="pbw-tab" aria-pressed={v === vorlage} onClick={() => setVorlage(v)}>{v}</button>)}
        </div>
        {(["Anschreiben", "Bedingungen"] as const).map((seite) => (
          <div key={seite} className="pc-baustein-gruppe">
            <span className="ui-small ui-muted">{seite === "Anschreiben" ? "Seite 1 · Anschreiben" : "Bedingungen (letzte Seite)"}</span>
            {TEXTBAUSTEINE.filter((t) => t.seite === seite).map((t) => (
              <button key={t.id} type="button" className="pc-baustein" aria-current={t.id === id ? "true" : undefined} onClick={() => setId(t.id)}>
                <span>{t.name}</span><span className="ui-small ui-muted">{t.art === "anpassbar" ? "im Angebot anpassbar" : t.art === "profil" ? "mit Daten aus Mein Profil" : "fix im Angebot"}</span>
              </button>
            ))}
          </div>
        ))}
        <p className="ui-small ui-muted">Briefanrede automatisch aus „Kunde“ (Anrede, Titel, Nachname).</p>
      </section>
      <section className="ui-card pc-kasten pc-editor" aria-label="Text bearbeiten">
        <h2>{baustein.name} <span className="ui-small ui-muted">Vorlage {vorlage}</span></h2>
        <div className="pc-platzhalter"><span className="ui-small ui-muted">Platzhalter einfügen:</span>
          {PLATZHALTER.map((p) => <button key={p} type="button" className="ui-button" data-variant="secondary" onClick={() => einsetzen(p)}>{p}</button>)}</div>
        {baustein.einzeilig
          ? <input className="ui-input" aria-label={baustein.name} value={wert} onChange={(e) => setze(e.target.value)} />
          : <textarea ref={feld} className="ui-input" aria-label={baustein.name} value={wert} onChange={(e) => setze(e.target.value)} />}
        <p className="ui-small ui-muted">Format: Leerzeile = neuer Absatz · Zeile mit „- “ = Aufzählungspunkt · **fett**</p>
        <div className="pc-reihe">
          <button type="button" className="wz-link ui-small" onClick={() => setze(STANDARD_TEXTE[vorlage][id] ?? "")}>Standardtext wiederherstellen</button>
          <span className="ui-small ui-muted">wird automatisch gespeichert</span>
        </div>
      </section>
    </div>
  );
}

function Info({ info }: Arbeitsstand) {
  if (!info) return <p className="ui-muted">Wird geladen …</p>;
  const d = info.datenstand;
  const zeilen: [string, string][] = [
    ["Programmversion", info.version],
    ["Datenstand", `${d.quelle} (Version ${d.version})`],
    ["Artikel", `${d.artikel.toLocaleString("de-AT")}, davon ${d.mitPreis.toLocaleString("de-AT")} mit Preis`],
    ["Eingespielt am", new Date(d.importiertAm).toLocaleString("de-AT")],
    ["Preise", d.preishinweis],
    ["Datenbank", `${info.datenbank} – verschlüsselt (AES-256)${info.schluesselschutz === "windows" ? ", Schlüssel an Ihr Windows-Konto gebunden" : ", Schlüssel ungeschützt (Entwicklung)"}`],
    ["Verbindung", "keine – die Anwendung arbeitet vollständig offline"],
  ];
  return (
    <section className="ui-card pc-kasten pc-info">
      <h2>Info</h2>
      <dl>{zeilen.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
      <p className="ui-small ui-muted">Demo für Vertrieb und Innendienst – Sortiment und Preise sind Testdaten, nicht von POLOPLAST freigegeben.</p>
    </section>
  );
}

function Feld({ label, wert, setze, hinweis }: { label: string; wert: string; setze: (v: string) => void; hinweis?: string }) {
  const id = useId();
  return <div className="ui-field"><label className="ui-label" htmlFor={id}>{label}</label><input id={id} className="ui-input" value={wert} onChange={(e) => setze(e.target.value)} />{hinweis ? <span className="ui-hint">{hinweis}</span> : null}</div>;
}
