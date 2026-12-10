import { cookies } from "next/headers";
import { Logo } from "@/components/brand";
import { ThemeSwitch } from "@/components/theme-switch";
import { neuesterInstaller } from "@/lib/sales-desk-download";
import { THEME_COOKIE } from "@/lib/theme";

const datum = (iso: string) =>
  new Intl.DateTimeFormat("de-AT", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Vienna" }).format(new Date(iso));

/** Download-Seite der internen PC-Anwendung; `setup` = Adresse, die auf den Installer weiterleitet */
export async function SalesDeskSeite({ setup, kopfZusatz }: { setup: string; kopfZusatz?: React.ReactNode }) {
  const dunkel = (await cookies()).get(THEME_COOKIE)?.value === "dark";
  const installer = await neuesterInstaller();
  return (
    <div className="pbs">
      <header className="pbs-kopf">
        <Logo height={30} />
        <div className="ui-row" style={{ gap: 16, alignItems: "center" }}>
          {kopfZusatz}
          <ThemeSwitch initial={dunkel ? "dark" : "light"} />
        </div>
      </header>
      <main className="pbs-inhalt ui-stack" style={{ maxWidth: 760 }}>
        <h1 style={{ margin: 0 }}>POLO-BOX Sales-Desk</h1>
        <p style={{ margin: 0 }}>Interne PC-Anwendung für Angebote – nur für POLOPLAST-Mitarbeiter. Windows 10 und 11, Installation ohne Adminrechte.</p>
        <section className="ui-card ui-stack">
          {installer ? (
            <>
              <p className="ui-small ui-muted" style={{ margin: 0 }}>Stand: {datum(installer.erstellt)} · ZIP, {Math.round(installer.groesse / 1024 / 1024)} MB</p>
              <div>
                <a className="ui-button" data-variant="primary" href={setup} rel="nofollow noreferrer" download>Installer herunterladen</a>
              </div>
              <ol className="ui-small" style={{ margin: 0, paddingLeft: "1.25em" }}>
                <li>ZIP-Datei entpacken.</li>
                <li>„POLO-BOX-Sales-Desk-Setup“ starten – die Anwendung wird im Benutzerprofil installiert und erscheint im Startmenü.</li>
                <li>Erscheint die Windows-Warnung „Der Computer wurde durch Windows geschützt“: „Weitere Informationen“ → „Trotzdem ausführen“. Die digitale Signatur folgt.</li>
              </ol>
            </>
          ) : (
            <p style={{ margin: 0 }}>Der Installer ist derzeit nicht verfügbar. Bitte später erneut versuchen.</p>
          )}
        </section>
      </main>
    </div>
  );
}
