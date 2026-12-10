import { useEffect, useMemo, useState } from "react";
import { PoloBoxHostProvider } from "@poloplast/polobox-ui";
import type { AppInfo } from "../shared/api";
import { euro, gleich, heute, imArchiv, naechsteNummer, neuesAngebot, rechne, type Angebot, type ArchivEintrag } from "./angebot";
import { api, speicher, useGespeichert } from "./daten";
import { Ausgabe } from "./register/ausgabe";
import { Einstellungen } from "./register/einstellungen";
import { KundeProjekt } from "./register/kunde";
import { Konfigurator } from "./register/konfigurator";
import { Positionen } from "./register/positionen";
import { aktualisiereTexte, LEERES_PROFIL, STANDARD_TEXTE, type Profil, type Texte } from "./texte";

export type Reiter = "kunde" | "konfigurator" | "positionen" | "ausgabe" | "einstellungen";

/** Register-Leiste: kurze Namen, einzeilig, Symbole gleicher Größe (24er-Raster, Zeichnung von 3 bis 21) */
const REGISTER: { id: Reiter; name: string; icon: string }[] = [
  { id: "kunde", name: "Kunde", icon: "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" },
  { id: "konfigurator", name: "Konfigurator", icon: "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM3 15h18M9 15v6" },
  { id: "positionen", name: "Positionen", icon: "M9 6h12M9 12h12M9 18h12M3.5 6h.01M3.5 12h.01M3.5 18h.01" },
  { id: "ausgabe", name: "Ausgabe", icon: "M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5M9 14.5l2 2 4-4" },
];
const EINSTELLUNGEN = { id: "einstellungen" as const, name: "Einstellungen", icon: "M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M2 14h4M10 8h4M18 16h4" };

/** Gemeinsamer Zustand aller Register */
export interface Arbeitsstand {
  angebot: Angebot; setAngebot: (f: (a: Angebot) => Angebot) => void;
  profil: Profil; setProfil: (f: (p: Profil) => Profil) => void;
  texte: Texte; setTexte: (f: (t: Texte) => Texte) => void;
  info: AppInfo | null; gehe: (r: Reiter) => void;
  /** Arbeitsdatei: gespeicherte Angebote */
  archiv: ArchivEintrag[];
  /** speichert (vergibt beim ersten Mal die Angebotsnummer) und gibt das gespeicherte Angebot zurück */
  speichern: () => Angebot;
  oeffnen: (id: string) => void;
  ausArchivLoeschen: (id: string) => void;
  /** aktueller Stand weicht vom gespeicherten ab (oder ist noch nie gespeichert) */
  ungespeichert: boolean;
  /** Versand markieren bzw. zurücknehmen; speichert das Angebot */
  versendet: (ja: boolean) => void;
}

const jetzt = () => new Date().toLocaleString("de-AT", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function App() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [reiter, setReiter] = useState<Reiter>("konfigurator");
  const [angebot, setAngebot, geladen] = useGespeichert<Angebot>("angebot-entwurf", neuesAngebot);
  const [profil, setProfil] = useGespeichert<Profil>("profil", () => LEERES_PROFIL);
  const [texte, setTexte, texteGeladen] = useGespeichert<Texte>("texte-v2", () => STANDARD_TEXTE);
  const [archiv, setArchiv] = useGespeichert<ArchivEintrag[]>("angebote", () => []);
  const [zaehler, setZaehler] = useGespeichert<Record<string, number>>("nummernkreis", () => ({}));
  const [dunkel, setDunkel] = useState(false);
  useEffect(() => {
    void api.info().then(setInfo);
    void speicher.lesen("darstellung").then((v) => { if (v === "dunkel") setDunkel(true); });
  }, []);
  // Unverändert gespeicherte Standardtexte auf den aktuellen Stand bringen
  useEffect(() => { if (texteGeladen) setTexte(aktualisiereTexte); }, [texteGeladen]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { document.documentElement.dataset.theme = dunkel ? "dark" : "light"; }, [dunkel]);
  const schalteDunkel = (d: boolean) => { setDunkel(d); void speicher.schreiben("darstellung", d ? "dunkel" : "hell"); };

  const summe = useMemo(() => rechne(angebot).netto, [angebot]);
  const eintrag = archiv.find((e) => e.angebot.id === angebot.id);
  const ungespeichert = !eintrag || !gleich(eintrag.angebot, angebot);
  const leer = angebot.zeilen.length === 0 && !angebot.kunde.firma && !angebot.projekt.bezeichnung;
  const verwerfenOk = (was: string) => !ungespeichert || leer || window.confirm(`${was}? Das aktuelle Angebot hat ungespeicherte Änderungen, die dabei verloren gehen.`);

  const speichern = (a: Angebot = angebot): Angebot => {
    let s = a;
    if (!s.nummer) {
      const { nummer, schluessel, n } = naechsteNummer(profil.kuerzel, new Date().getFullYear(), zaehler, archiv);
      s = { ...s, nummer };
      setZaehler((z) => ({ ...z, [schluessel]: Math.max(z[schluessel] ?? 0, n) }));
    }
    if (s !== angebot) setAngebot(() => s);
    setArchiv((l) => imArchiv(l, s, jetzt()));
    return s;
  };
  const stand: Arbeitsstand = {
    angebot, setAngebot, profil, setProfil, texte, setTexte, info, gehe: setReiter,
    archiv, ungespeichert, speichern: () => speichern(),
    oeffnen: (id) => {
      const e = archiv.find((x) => x.angebot.id === id);
      if (!e || (id !== angebot.id && !verwerfenOk("Anderes Angebot öffnen"))) return;
      setAngebot(() => ({ ...neuesAngebot(), ...e.angebot }));
    },
    ausArchivLoeschen: (id) => setArchiv((l) => l.filter((e) => e.angebot.id !== id)),
    versendet: (ja) => {
      const a: Angebot = { ...angebot, intern: { ...angebot.intern, status: ja ? "versendet" : "offen", versendetAm: ja ? heute() : "" } };
      speichern(a);
    },
  };
  const neu = () => { if (verwerfenOk("Neues Angebot beginnen")) { setAngebot(() => neuesAngebot()); setReiter("kunde"); } };
  const titel = [angebot.kunde.firma, angebot.projekt.bezeichnung].filter(Boolean).join(" · ") || "Kunde und Projekt noch offen";
  const versendetAm = angebot.intern.status === "versendet" ? angebot.intern.versendetAm : "";

  return (
    <PoloBoxHostProvider value={{ solo: true, speicher }}>
      <div className="pc">
        <header className="pc-kopf">
          <span className="pc-logo" role="img" aria-label="POLOPLAST" />
          <span className="pc-produkt">POLO-BOX Sales-Desk</span>
          <div className="pc-angebot">
            <strong>Angebot {angebot.nummer ? `${angebot.nummer} ` : ""}{eintrag ? (ungespeichert ? "· ungespeicherte Änderungen" : `· gespeichert ${eintrag.gespeichertAm}`) : "(Entwurf, nicht gespeichert)"}</strong>
            <span>{titel}</span>
          </div>
          {versendetAm
            ? <span className="pc-pille" data-status="versendet">Versendet am {versendetAm}</span>
            : <span className="pc-pille" data-status={angebot.intern.status}>{angebot.intern.status}</span>}
          <span className="pc-pille">Vorlage {angebot.projekt.vorlage}</span>
          <div className="pc-summe"><span>Angebotssumme netto, ohne MwSt.</span><strong>{euro(summe)}</strong></div>
          <button type="button" className="ui-button" data-variant="secondary" onClick={neu}>Neues Angebot</button>
        </header>
        <div className="pc-rumpf">
          <nav className="pc-register" aria-label="Register">
            {REGISTER.map((r) => <RegisterKnopf key={r.id} {...r} aktiv={reiter === r.id} onClick={() => setReiter(r.id)} />)}
            <div className="pc-register-unten">
              <RegisterKnopf {...EINSTELLUNGEN} aktiv={reiter === "einstellungen"} onClick={() => setReiter("einstellungen")} />
              <label className="pc-dunkel"><input type="checkbox" role="switch" checked={dunkel} onChange={(e) => schalteDunkel(e.currentTarget.checked)} /> Dunkelmodus</label>
              <span className="pc-offline">Offline · {info ? info.datenstand.quelle.replace("POLO-BOX ", "") : "…"}</span>
            </div>
          </nav>
          <main className="pc-inhalt">
            {!geladen ? <p className="ui-muted">Wird geladen …</p> : (
              <>
                {/* Konfigurator bleibt erhalten (Auswahl, offene Schritte), die übrigen Register werden neu aufgebaut */}
                <div className="pc-seite" hidden={reiter !== "konfigurator"}><Konfigurator {...stand} /></div>
                {reiter === "kunde" ? <KundeProjekt {...stand} /> : null}
                {reiter === "positionen" ? <Positionen {...stand} /> : null}
                {reiter === "ausgabe" ? <Ausgabe {...stand} /> : null}
                {reiter === "einstellungen" ? <Einstellungen {...stand} /> : null}
              </>
            )}
          </main>
        </div>
      </div>
    </PoloBoxHostProvider>
  );
}

function RegisterKnopf({ name, icon, aktiv, onClick }: { id: Reiter; name: string; icon: string; aktiv: boolean; onClick: () => void }) {
  return (
    <button type="button" className="pc-reg" aria-current={aktiv ? "page" : undefined} onClick={onClick}>
      <svg className="pc-reg-symbol" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={icon} /></svg>
      <span className="pc-reg-name">{name}</span>
    </button>
  );
}
