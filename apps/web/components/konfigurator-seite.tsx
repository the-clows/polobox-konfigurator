import { cookies } from "next/headers";
import { ROHRSYSTEME } from "@poloplast/domain/werkzeuge";
import { Logo } from "@/components/brand";
import { Konfigurator } from "@/components/konfigurator";
import { ThemeSwitch } from "@/components/theme-switch";
import { ladeBoxen } from "@/lib/polobox-daten";
import { THEME_COOKIE } from "@/lib/theme";

/** Seite mit Logo und Konfigurator – gemeinsam für den Link der Kollegen und den Prüfzugang */
export async function KonfiguratorSeite({ rohrsystemWunsch, kopfZusatz }: { rohrsystemWunsch: string | undefined; kopfZusatz?: React.ReactNode }) {
  const wunsch = rohrsystemWunsch?.toUpperCase();
  const rohrsystem = ROHRSYSTEME.find((r) => r.kuerzel === wunsch) ?? null;
  const dunkel = (await cookies()).get(THEME_COOKIE)?.value === "dark";
  const boxen = rohrsystem ? ladeBoxen(rohrsystem.kuerzel) : [];
  return (
    <div className="pbs">
      <header className="pbs-kopf">
        <Logo height={30} />
        <div className="ui-row" style={{ gap: 16, alignItems: "center" }}>
          {kopfZusatz}
          <ThemeSwitch initial={dunkel ? "dark" : "light"} />
        </div>
      </header>
      <main className="pbs-inhalt ui-stack">
        <h1 style={{ margin: 0 }}>POLO-BOX Konfigurator</h1>
        <Konfigurator key={rohrsystem?.kuerzel ?? "-"} rohrsystem={rohrsystem?.kuerzel ?? null} boxen={boxen} />
      </main>
    </div>
  );
}
