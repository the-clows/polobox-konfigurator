import { webappManifest } from "@/lib/manifest";

/** Webapp des Prüfzugangs: startet im Konfigurator (ohne Sitzung leitet die Seite zur Anmeldung) */
export function GET() {
  return webappManifest("/pruefung/konfigurator", "/pruefung");
}
