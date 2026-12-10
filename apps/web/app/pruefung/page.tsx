import type { Metadata } from "next";
import Link from "next/link";
import { Logo } from "@/components/brand";
import { hatPruefSitzung } from "@/lib/pruef-sitzung";
import { PRUEFZUGANG_BIS, pruefzugangEingerichtet, pruefzugangOffen } from "@/lib/zugang";
import { AbmeldenKnopf } from "./abmelden-knopf";
import { anmelden } from "./aktionen";

export const metadata: Metadata = { title: "POLO-BOX Konfigurator – Prüfzugang", manifest: "/pruefung/manifest.webmanifest" };
export const dynamic = "force-dynamic";

const bis = new Intl.DateTimeFormat("de-AT", { dateStyle: "long", timeZone: "Europe/Vienna" }).format(PRUEFZUGANG_BIS);

/** Prüfzugang: Anmeldung mit Kennwort, danach Übersicht über Online-Tool, Webapp und Sales-Desk */
export default async function Page({ searchParams }: { searchParams: Promise<{ fehler?: string }> }) {
  const offen = pruefzugangOffen();
  const angemeldet = offen && (await hatPruefSitzung());
  const fehler = (await searchParams).fehler;
  return (
    <div className="pbs">
      <header className="pbs-kopf">
        <Logo height={30} />
        {angemeldet ? <AbmeldenKnopf /> : null}
      </header>
      <main className="pbs-inhalt ui-stack" style={{ maxWidth: 640 }}>
        <h1 style={{ margin: 0 }}>POLO-BOX Konfigurator – Prüfzugang</h1>
        {offen && !pruefzugangEingerichtet() ? (
          <p className="ui-alert" data-tone="info" style={{ margin: 0 }}>Der Prüfzugang ist auf dem Server noch nicht eingerichtet (Sitzungsschlüssel fehlt).</p>
        ) : !offen ? (
          <p className="ui-alert" data-tone="info" style={{ margin: 0 }}>Der Prüfzugang ist am {bis} abgelaufen. Eine Verlängerung ist auf Anfrage möglich.</p>
        ) : angemeldet ? (
          <>
            <p style={{ margin: 0 }}>Zugang gültig bis {bis}.</p>
            <ul className="ui-stack" style={{ margin: 0, paddingLeft: "1.25em" }}>
              <li><Link href="/pruefung/konfigurator">Online-Tool öffnen</Link> – der Konfigurator im Browser</li>
              <li><strong>Webapp:</strong> das Online-Tool am Handy öffnen und „Zum Home-Bildschirm“ wählen; die App startet dann direkt im Konfigurator</li>
              <li><Link href="/pruefung/sales-desk">Sales-Desk herunterladen</Link> – Windows-Installer der PC-Anwendung</li>
              <li><a href="https://github.com/the-clows/polobox-konfigurator/blob/main/PRUEFUNG.md" rel="noreferrer">Prüfleitfaden</a> – im GitHub-Repository (Zugang über die GitHub-Einladung)</li>
            </ul>
          </>
        ) : (
          <form action={anmelden} className="ui-card ui-stack">
            <p style={{ margin: 0 }}>Zugang für die externe Prüfung, gültig bis {bis}.</p>
            <div className="ui-field">
              <label className="ui-label" htmlFor="kennwort">Kennwort</label>
              <input className="ui-input" id="kennwort" name="kennwort" type="password" autoComplete="current-password" required minLength={8} maxLength={128} />
              {fehler === "1" ? <p className="ui-field-error" role="alert" style={{ margin: 0 }}>Kennwort nicht korrekt.</p> : null}
            </div>
            <div><button type="submit" className="ui-button" data-variant="primary">Anmelden</button></div>
          </form>
        )}
      </main>
    </div>
  );
}
