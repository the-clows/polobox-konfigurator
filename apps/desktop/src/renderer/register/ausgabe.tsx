import { useMemo, useState } from "react";
import type { Arbeitsstand, Reiter } from "../app";
import { euro, formatiere, rechne, unbekanntePlatzhalter, zahl, zuHanden, type ArtikelZeile } from "../angebot";
import { ORT, angebotExcel, angebotPdf, angebotsblatt, angebotsTexte } from "../angebot-pdf";
import { ArchivDialog } from "./archiv";
import { TEXTBAUSTEINE } from "../texte";
import { GRENZE_R1, GRENZE_R2 } from "./positionen";

type Pruefung = { ok: boolean; titel: string; text: string; ziel: Reiter };
const ANPASSBAR = TEXTBAUSTEINE.filter((t) => t.art === "anpassbar");

/** Register 4: Prüfliste, Texte dieses Angebots, Vorschau (Anschreiben, Positionen), Ausgabe */
const betragText = (n: number | null) => (n === null ? "a. A." : n.toLocaleString("de-AT", { minimumFractionDigits: 2, maximumFractionDigits: 2 }));

export function Ausgabe(stand: Arbeitsstand) {
  const { angebot, setAngebot, texte, profil, gehe } = stand;
  const [archivOffen, setArchivOffen] = useState(false);
  const r = useMemo(() => rechne(angebot), [angebot]);
  const tx = angebotsTexte(angebot, texte, profil);
  const vorlage = { ...texte.Verarbeiter, ...texte[angebot.projekt.vorlage] };
  const [laeuft, setLaeuft] = useState(false);
  const [baustein, setBaustein] = useState("anfang");
  const [seite, setSeite] = useState<1 | 2>(1);
  const artikel = angebot.zeilen.filter((z): z is ArtikelZeile => z.typ === "artikel");
  const k = angebot.kunde;
  const eigene = angebot.eigeneTexte ?? {};
  const unbekannt = [...new Set(TEXTBAUSTEINE.flatMap((t) => unbekanntePlatzhalter(tx.roh(t.id))))];
  const sonderOffen = artikel.some((z) => z.sonder && ((z.listenpreis === null && !z.wert) || z.bezeichnung.trim().length < 20));

  const pruefung: Pruefung[] = [
    { ok: !!(k.firma && k.strasse && k.plz && k.ort), titel: "Anschrift", text: k.firma && k.strasse && k.plz && k.ort ? "Firma und Adresse vollständig" : "Firma oder Adresse fehlt", ziel: "kunde" },
    { ok: !k.ansprechpartner || !!k.anrede, titel: "Briefanrede", text: tx.anrede.replace(/,$/, "") + (k.ansprechpartner && !k.anrede ? " – Anrede (Herr/Frau) fehlt" : ""), ziel: "kunde" },
    { ok: !!angebot.projekt.bezeichnung, titel: "Projektbezeichnung", text: angebot.projekt.bezeichnung || "fehlt – steht im Betreff", ziel: "kunde" },
    { ok: !!angebot.projekt.gueltigBis, titel: "Gültigkeit", text: angebot.projekt.gueltigBis ? `Preise gültig bis ${angebot.projekt.gueltigBis}` : "Datum fehlt", ziel: "kunde" },
    { ok: artikel.length > 0, titel: "Positionen", text: artikel.length ? `${r.artikel} Artikel, ${r.stueck} Stück` : "noch keine Artikel", ziel: "konfigurator" },
    { ok: !artikel.some((z) => !z.sonder && !z.artikelnummer), titel: "Artikelnummern", text: artikel.some((z) => !z.sonder && !z.artikelnummer) ? `${artikel.filter((z) => !z.sonder && !z.artikelnummer).length} Box(en) ohne Artikelnummer – bestellbar über den Matchcode` : "alle Boxen mit Artikelnummer", ziel: "positionen" },
    { ok: !sonderOffen, titel: "Sonderanfertigungen", text: artikel.some((z) => z.sonder) ? (sonderOffen ? "Bezeichnung oder Preis fehlt" : "Bezeichnung und Preis vorhanden") : "keine", ziel: "positionen" },
    { ok: r.aufAnfrage === 0, titel: "Preise", text: r.aufAnfrage ? `${r.aufAnfrage} Position(en) auf Anfrage` : "alle Positionen mit Preis", ziel: "positionen" },
    { ok: zahl(angebot.rabatt1) <= GRENZE_R1 && zahl(angebot.rabatt2) <= GRENZE_R2, titel: "Rabatte", text: `Rabatt 1 ${angebot.rabatt1 || 0} %, Rabatt 2 ${angebot.rabatt2 || 0} % – Grenzen vorläufig ${GRENZE_R1} % / ${GRENZE_R2} %`, ziel: "positionen" },
    { ok: unbekannt.length === 0, titel: "Platzhalter", text: unbekannt.length ? `unbekannt: ${unbekannt.map((u) => `{{${u}}}`).join(", ")}` : "alle Platzhalter bekannt", ziel: "einstellungen" },
    { ok: !!(profil.name && profil.kuerzel), titel: "Mein Profil", text: profil.name ? `${profil.name} (${profil.kuerzel || "Kürzel fehlt"})` : "Name und Kürzel fehlen – stehen in der Grußformel", ziel: "einstellungen" },
  ];
  const offen = pruefung.filter((p) => !p.ok).length;

  // Export speichert das Angebot vorher in der Arbeitsdatei (Angebotsnummer wird beim ersten Mal vergeben)
  const pdf = async () => { setLaeuft(true); try { await angebotPdf(stand.speichern(), texte, profil); } finally { setLaeuft(false); } };
  const excel = () => void angebotExcel(stand.speichern());
  const blatt = angebotsblatt(angebot, r);
  const versendetAm = angebot.intern.status === "versendet" ? angebot.intern.versendetAm : "";
  const setzeText = (id: string, v: string | null) => setAngebot((a) => {
    const n = { ...(a.eigeneTexte ?? {}) };
    if (v === null) delete n[id]; else n[id] = v;
    return { ...a, eigeneTexte: n };
  });
  const b = ANPASSBAR.find((t) => t.id === baustein) ?? ANPASSBAR[0]!;

  return (
    <div className="pc-seite pc-ausgabe">
      <div className="pc-ausgabe-links">
        <div className="pc-titelzeile"><h1>Prüfen und Ausgabe</h1><span className="ui-muted ui-small">vor dem Versand alles auf einen Blick</span></div>
        <section className="ui-card pc-kasten pc-pruef-kasten" aria-label="Prüfliste">
          <h2>Prüfliste <span className="ui-small ui-muted">{offen ? `${offen} offen` : "alles erledigt"}</span></h2>
          <ul className="pc-pruefung">
            {pruefung.map((p) => (
              <li key={p.titel}>
                <span className="pc-punkt" data-ok={p.ok || undefined} aria-label={p.ok ? "erledigt" : "offen"}>{p.ok ? "✓" : "!"}</span>
                <span><strong>{p.titel}</strong><span className="ui-small ui-muted">{p.text}</span></span>
                {p.ok ? <span /> : <button type="button" className="wz-link ui-small" onClick={() => gehe(p.ziel)}>beheben</button>}
              </li>
            ))}
          </ul>
        </section>
        <section className="ui-card pc-kasten pc-texte" aria-label="Texte dieses Angebots">
          <h2>Texte dieses Angebots <span className="ui-small ui-muted">Vorlage {angebot.projekt.vorlage} · nur für dieses Angebot ändern</span></h2>
          <div className="pbw-umschalter" role="group" aria-label="Textbaustein">
            {ANPASSBAR.map((t) => (
              <button key={t.id} type="button" className="pbw-tab" aria-pressed={t.id === b.id} onClick={() => { setBaustein(t.id); setSeite(1); }}>
                {t.name}{eigene[t.id] !== undefined ? " •" : ""}
              </button>
            ))}
          </div>
          <div className="pc-textfeld-kopf">
            <span className="ui-small ui-muted">{eigene[b.id] !== undefined ? "eigener Text für dieses Angebot" : "aus der Vorlage"}</span>
            {eigene[b.id] !== undefined ? <button type="button" className="wz-link ui-small" onClick={() => setzeText(b.id, null)}>Vorlage wiederherstellen</button> : null}
          </div>
          {b.einzeilig
            ? <input className="ui-input" aria-label={b.name} value={eigene[b.id] ?? vorlage[b.id] ?? ""} onChange={(e) => setzeText(b.id, e.target.value)} />
            : <textarea className="ui-input pc-textfeld-eingabe" aria-label={b.name} value={eigene[b.id] ?? vorlage[b.id] ?? ""} onChange={(e) => setzeText(b.id, e.target.value)} />}
        </section>
        <section className="ui-card pc-kasten pc-ausgabe-kasten" aria-label="Ausgabe">
          <div className="pc-ausgabe-reihe">
            <span className="pc-ausgabe-label">Angebotsblatt</span>
            <div className="pbw-umschalter" role="group" aria-label="Preise im Angebotsblatt">
              <button type="button" className="pbw-tab" aria-pressed={blatt.netto} onClick={() => setAngebot((a) => ({ ...a, ausgabe: "netto" }))}>Netto</button>
              <button type="button" className="pbw-tab" aria-pressed={!blatt.netto} onClick={() => setAngebot((a) => ({ ...a, ausgabe: "brutto" }))}>Brutto</button>
            </div>
          </div>
          <div className="pc-ausgabe-reihe">
            <button type="button" className="ui-button" onClick={pdf} disabled={laeuft}>{laeuft ? "PDF wird erstellt …" : "Export als PDF"}</button>
            <button type="button" className="ui-button" data-variant="secondary" onClick={excel}>Export als Excel</button>
            {versendetAm
              ? <button type="button" className="ui-button" data-variant="secondary" onClick={() => { if (window.confirm("Versandmarkierung zurücknehmen?")) stand.versendet(false); }}>Versendet am {versendetAm} ✓</button>
              : <button type="button" className="ui-button" data-variant="secondary" onClick={() => stand.versendet(true)}>Als versendet markieren</button>}
          </div>
          <div className="pc-ausgabe-reihe">
            <button type="button" className="ui-button" data-variant="secondary" onClick={stand.speichern} disabled={!stand.ungespeichert}>{stand.ungespeichert ? "Angebot speichern" : "Gespeichert ✓"}</button>
            <button type="button" className="ui-button" data-variant="secondary" onClick={() => setArchivOffen(true)}>Angebot öffnen</button>
            <span className="ui-small ui-muted">Arbeitsdatei: {stand.archiv.length} Angebote</span>
          </div>
        </section>
        {archivOffen ? <ArchivDialog archiv={stand.archiv} aktuell={angebot.id} oeffnen={stand.oeffnen} loeschen={stand.ausArchivLoeschen} schliessen={() => setArchivOffen(false)} /> : null}
      </div>
      <section className="pc-vorschau" aria-label="Vorschau">
        <div className="pbw-umschalter pc-seitenwahl" role="group" aria-label="Seite">
          <button type="button" className="pbw-tab" aria-pressed={seite === 1} onClick={() => setSeite(1)}>Seite 1 · Anschreiben</button>
          <button type="button" className="pbw-tab" aria-pressed={seite === 2} onClick={() => setSeite(2)}>Angebotsblatt</button>
        </div>
        <div className="pc-blatt" data-quer={seite === 2 || undefined}>
          <div className="pc-blatt-kopf"><span className="pc-blatt-logo" role="img" aria-label="POLOPLAST" /></div>
          {seite === 1 ? (
            <>
              <div className="pc-blatt-adresse">
                <span><span className="pc-blatt-absender">POLOPLAST GmbH &amp; Co KG · [Anschrift]</span>{"\n"}{[k.firma, zuHanden(k), k.strasse, [k.plz, k.ort].filter(Boolean).join(" ")].filter(Boolean).join("\n") || "[Kunde und Anschrift fehlen]"}</span>
                <span className="pc-blatt-info">{[["Angebot", angebot.nummer || "Entwurf"], ["Kundennummer", k.kundennummer], ["Bearbeitung", profil.name], ["Telefon", profil.telefon], ["E-Mail", profil.email]].filter(([, w]) => w).map(([l, w]) => <span key={l}><span>{l}</span><span>{w}</span></span>)}</span>
              </div>
              <span className="pc-blatt-ort">{ORT}, am {angebot.projekt.datum}</span>
              <strong className="pc-blatt-betreff" data-mark={b.id === "betreff" || undefined}>{tx.betreff}</strong>
              <p className="pc-vor">{tx.anrede}</p>
              <Formatiert text={tx.anfang} mark={b.id === "anfang"} />
              <Formatiert text={tx.unternehmen} />
              <Formatiert text={tx.gueltigkeit} />
              <Formatiert text={tx.schluss} mark={b.id === "schluss"} />
              <Formatiert text={tx.gruss} />
            </>
          ) : (
            <>
              <strong className="pc-blatt-titel">Angebot POLO-BOX{angebot.projekt.bezeichnung ? ` – ${angebot.projekt.bezeichnung}` : ""}</strong>
              <div className="pc-blatt-kenndaten">{blatt.kenndaten.map(([l, w]) => <span key={l}>{l} <strong>{w}</strong></span>)}</div>
              <div className="pc-blatt-tabelle" data-lv={blatt.lv || undefined}>
                <div className="pc-blatt-tkopf">{blatt.kopfBlatt.map((t, i) => <span key={t}>{i >= blatt.kopfBlatt.length - 2 ? `${t} €` : t}</span>)}</div>
                {blatt.zeilen.map((z, i) => (z.art !== "artikel"
                  ? <div key={i} data-typ={z.art}><span className="pc-mono">{z.pos}</span><span className="pc-blatt-voll">{z.text}</span></div>
                  : (
                    <div key={i}>
                      <span className="pc-mono">{z.pos}</span>{blatt.lv ? <span className="pc-mono pc-blatt-lv">{z.lvNr}</span> : null}<span className="pc-mono">{z.menge} Stk.</span>
                      <span className="pc-blatt-artikel"><span className="pc-mono"><span>{z.artikelnummer}</span>{z.matchcode ? <strong>{z.matchcode}</strong> : null}</span><span>{z.bezeichnung}</span></span>
                      <span className="pc-mono">{betragText(z.listen)}</span><span className="pc-mono">{betragText(z.gesamt)}</span>
                    </div>
                  )))}
              </div>
              <div className="pc-blatt-summe"><span>{blatt.summeText}</span><strong className="pc-mono">{euro(blatt.summe)}</strong></div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}

/** Text im Angebotsformat anzeigen: Absätze, Aufzählungen, fett */
function Formatiert({ text, mark }: { text: string; mark?: boolean }) {
  return (
    <div className="pc-formatiert" data-mark={mark || undefined}>
      {formatiere(text).map((blk, i) => (blk.art === "liste"
        ? <ul key={i}>{blk.punkte.map((p, j) => <li key={j}>{p.map((s, n) => (s.fett ? <strong key={n}>{s.text}</strong> : <span key={n}>{s.text}</span>))}</li>)}</ul>
        : <p key={i}>{blk.zeilen.map((z, j) => <span key={j} className="pc-zeile">{z.length ? z.map((s, n) => (s.fett ? <strong key={n}>{s.text}</strong> : <span key={n}>{s.text}</span>)) : " "}</span>)}</p>))}
    </div>
  );
}
