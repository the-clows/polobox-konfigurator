/**
 * Hauptprozess der PC-Anwendung „POLO-BOX Sales-Desk“: Fenster, lokale Datenbank, Schnittstelle zur Oberfläche.
 * Läuft vollständig offline. Selbsttest: `--selbsttest=<datei.json>` prüft Datenbank und Oberfläche und beendet sich.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { BrowserWindow, Menu, app, dialog, ipcMain, shell } from "electron";
import type { AppInfo } from "../shared/api";
import { oeffneDatenbank, type Lokal } from "./datenbank";
import { datenbankSchluessel, type Schutz } from "./schluessel";
import { PREISLISTE_HINWEIS, SORTIMENT_QUELLE, SORTIMENT_VERSION, sortiment2027 } from "./sortiment";

app.setName("POLO-BOX Sales-Desk");
const selbsttest = process.argv.find((a) => a.startsWith("--selbsttest="))?.slice("--selbsttest=".length);
if (!selbsttest && !app.requestSingleInstanceLock()) app.quit();

let lokal: Lokal | null = null;
let schutz: Schutz = "windows";
let fenster: BrowserWindow | null = null;
const hinweise: string[] = [];

function datenbank(): Lokal {
  if (lokal) return lokal;
  const ordner = app.getPath("userData");
  mkdirSync(ordner, { recursive: true });
  const pfad = join(ordner, "polobox.db");
  const k = datenbankSchluessel(join(ordner, "schluessel.bin"));
  schutz = k.schutz;
  try {
    lokal = oeffneDatenbank(pfad, k.schluessel);
  } catch (e) {
    // Schlüssel passt nicht (z. B. Datei von einem anderen Konto kopiert): beiseitelegen und neu anlegen.
    // In Phase 2 liegen hier nur Sortiment und Ansichtseinstellungen – beides wird neu erzeugt.
    const ablage = join(ordner, `polobox-${new Date().toISOString().replace(/[:.]/g, "-")}.nicht-lesbar.db`);
    if (existsSync(pfad)) renameSync(pfad, ablage);
    for (const x of ["-wal", "-shm"]) if (existsSync(pfad + x)) renameSync(pfad + x, ablage + x);
    hinweise.push(`Die bisherige Datenbank war nicht lesbar und wurde neu angelegt (${(e as Error).message}).`);
    lokal = oeffneDatenbank(pfad, k.schluessel);
  }
  lokal.einspielen(SORTIMENT_VERSION, SORTIMENT_QUELLE, PREISLISTE_HINWEIS, sortiment2027());
  return lokal;
}

function info(): AppInfo {
  const d = datenbank();
  return { version: app.getVersion(), datenstand: d.datenstand()!, schluesselschutz: schutz, datenbank: join(app.getPath("userData"), "polobox.db") };
}

function schnittstelle() {
  ipcMain.handle("polobox:suche", (_e, text: unknown) => (typeof text === "string" && text.trim().length >= 2 && text.length <= 100 ? datenbank().suche(text) : []));
  ipcMain.handle("polobox:boxen", (_e, rohrsystem: unknown) => (typeof rohrsystem === "string" && /^[A-Z]{2}$/i.test(rohrsystem) ? datenbank().boxen(rohrsystem) : []));
  ipcMain.handle("polobox:preise", () => datenbank().preise());
  ipcMain.handle("polobox:info", () => info());
  const gueltig = (k: unknown): k is string => typeof k === "string" && k.length > 0 && k.length <= 100;
  ipcMain.handle("polobox:lesen", (_e, k: unknown) => (gueltig(k) ? datenbank().lesen(k) : null));
  ipcMain.handle("polobox:schreiben", (_e, k: unknown, v: unknown) => {
    if (gueltig(k) && typeof v === "string" && v.length <= 1_000_000) datenbank().schreiben(k, v);
  });
}

function oeffneFenster(sichtbar = true) {
  const icon = join(__dirname, "icon.png");
  fenster = new BrowserWindow({
    width: 1360, height: 900, minWidth: 960, minHeight: 640, show: false, title: "POLO-BOX Sales-Desk", backgroundColor: "#f4f6f8",
    icon: existsSync(icon) ? icon : undefined,
    webPreferences: { preload: join(__dirname, "preload.cjs"), contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: sichtbar },
  });
  // Nur die eigene Oberfläche; Links nach außen im Standardbrowser, nichts nachladen
  fenster.webContents.setWindowOpenHandler(({ url }) => { if (/^https:\/\//.test(url)) void shell.openExternal(url); return { action: "deny" }; });
  fenster.webContents.on("will-navigate", (e, url) => { if (!url.startsWith("file://")) e.preventDefault(); });
  fenster.webContents.session.on("will-download", (_e, item) => {
    item.setSaveDialogOptions({ title: "Speichern unter", defaultPath: join(app.getPath("downloads"), item.getFilename()) });
  });
  fenster.webContents.session.setPermissionRequestHandler((_wc, _p, cb) => cb(false));
  if (sichtbar) fenster.once("ready-to-show", () => fenster?.show());
  void fenster.loadFile(join(__dirname, "renderer", "index.html"));
  return fenster;
}

async function fuehreSelbsttestAus(ausgabe: string) {
  const bericht: Record<string, unknown> = { ok: false };
  try {
    const d = datenbank();
    const vr = d.boxen("VR"), ff = d.boxen("FF");
    bericht.datenstand = d.datenstand();
    bericht.schluesselschutz = schutz;
    bericht.boxenVR = vr.length;
    bericht.boxenFF = ff.length;
    bericht.beispielpreis = d.preise()["AS12GRMEK_FF16"] ?? null;
    bericht.sucheTraverse = d.suche("Traverse").map((z) => z.artikelnummer);
    d.schreiben("selbsttest", "1");
    const w = oeffneFenster(false);
    await new Promise<void>((ok, fehler) => {
      w.webContents.once("did-finish-load", () => ok());
      w.webContents.once("did-fail-load", (_e, code, text) => fehler(new Error(`Oberfläche lädt nicht: ${code} ${text}`)));
    });
    // Oberfläche: Rohrsystem wählen und prüfen, dass die Wand aus der lokalen Datenbank bereit ist
    bericht.oberflaeche = await w.webContents.executeJavaScript(`(async () => {
      const warte = async (f, ms = 15000) => { const t = Date.now(); while (Date.now() - t < ms) { const r = f(); if (r) return r; await new Promise((x) => setTimeout(x, 100)); } return null; };
      const sel = await warte(() => document.querySelector("select.ui-select"));
      if (!sel) return { fehler: "kein Rohrsystem-Feld" };
      Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value").set.call(sel, "VR");
      sel.dispatchEvent(new Event("change", { bubbles: true }));
      const tab = [...document.querySelectorAll("button.pbw-tab")].find((b) => b.textContent === "Mauerwerk"); tab && tab.click();
      const bereit = await warte(() => document.querySelector(".pbw-buehne[data-bereit]"));
      const wc = document.querySelector('.pbw-el[data-id="wc"]');
      return { wand: !!bereit, wcAktiv: !!wc && !wc.hasAttribute("aria-disabled"), titel: document.title };
    })()`);
    const o = bericht.oberflaeche as { wand?: boolean; wcAktiv?: boolean };
    bericht.ok = vr.length > 500 && ff.length > 500 && bericht.beispielpreis !== null && (bericht.sucheTraverse as string[]).includes("211114") && !!o.wand && !!o.wcAktiv && (process.platform !== "win32" || schutz === "windows");
  } catch (e) {
    bericht.fehler = (e as Error).stack ?? String(e);
  }
  writeFileSync(ausgabe, JSON.stringify(bericht, null, 2));
  app.exit(bericht.ok ? 0 : 1);
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  schnittstelle();
  if (selbsttest) { void fuehreSelbsttestAus(selbsttest); return; }
  try { datenbank(); } catch (e) {
    dialog.showErrorBox("POLO-BOX Sales-Desk", `Die lokale Datenbank lässt sich nicht öffnen.\n\n${(e as Error).message}`);
    app.exit(1);
    return;
  }
  oeffneFenster();
  if (hinweise.length) void dialog.showMessageBox({ type: "info", title: "POLO-BOX Sales-Desk", message: hinweise.join("\n\n") });
});

app.on("second-instance", () => { if (fenster) { if (fenster.isMinimized()) fenster.restore(); fenster.focus(); } });
app.on("window-all-closed", () => { lokal?.schliessen(); app.quit(); });
