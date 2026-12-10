/**
 * Datenbankschlüssel: 32 Zufallsbytes, beim ersten Start erzeugt. Gespeichert nur verschlüsselt über
 * Electron safeStorage – unter Windows DPAPI, gebunden an das angemeldete Windows-Konto. Kopiert jemand
 * Datenbank und Schlüsseldatei auf ein anderes Konto oder Gerät, lassen sie sich nicht öffnen.
 */
import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { safeStorage } from "electron";

export type Schutz = "windows" | "ungeschuetzt";

export function datenbankSchluessel(datei: string): { schluessel: Buffer; schutz: Schutz } {
  const geschuetzt = safeStorage.isEncryptionAvailable();
  if (process.platform === "win32" && !geschuetzt) throw new Error("Windows-Datenschutz (DPAPI) nicht verfügbar");
  if (existsSync(datei)) {
    const inhalt = readFileSync(datei);
    if (inhalt.subarray(0, 5).toString() === "roh1:") return { schluessel: Buffer.from(inhalt.subarray(5).toString(), "hex"), schutz: "ungeschuetzt" };
    return { schluessel: Buffer.from(safeStorage.decryptString(inhalt), "hex"), schutz: "windows" };
  }
  const neu = randomBytes(32);
  // Ohne Schlüsselbund (nur Entwicklung unter Linux) ungeschützt ablegen – unter Windows nie
  const daten = geschuetzt ? safeStorage.encryptString(neu.toString("hex")) : Buffer.from(`roh1:${neu.toString("hex")}`);
  writeFileSync(`${datei}.neu`, daten, { mode: 0o600 });
  renameSync(`${datei}.neu`, datei);
  return { schluessel: neu, schutz: geschuetzt ? "windows" : "ungeschuetzt" };
}
