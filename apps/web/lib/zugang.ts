import "server-only";
import { createHash, createHmac, scryptSync, timingSafeEqual } from "node:crypto";

/*
 * Zugänge zum POLO-BOX Konfigurator. Im Code stehen nur Hashes – Links und Kennwort werden getrennt weitergegeben.
 *
 * 1. Link für Kolleginnen und Kollegen:   /<code>             (Konfigurator, Webapp)
 * 2. Download-Link des Sales-Desk:        /sales-desk/<code>
 * 3. Prüfzugang mit Kennwort, befristet:  /pruefung           (Konfigurator, Webapp, Sales-Desk-Download)
 *
 * Neuer Link oder neues Kennwort: neuen Zufallswert erzeugen, hier dessen Hash eintragen – der alte ist dann ungültig.
 */

const SOLO_HASH = "531248a74d4ce9ccdd1ba7db179f009927a272599db65ff28c90b9d33b69b575";
const SALESDESK_HASH = "1cc5db32fabafc2899786bf9faaeab2425b4cd99ab3d4a7b6027d9a3129edf9d";

function passtCode(code: unknown, hash: string): code is string {
  if (typeof code !== "string" || code.length < 16 || code.length > 64) return false;
  const a = createHash("sha256").update(code).digest();
  return timingSafeEqual(a, Buffer.from(hash, "hex"));
}

export const istSoloCode = (code: unknown): code is string => passtCode(code, SOLO_HASH);
export const istSalesDeskCode = (code: unknown): code is string => passtCode(code, SALESDESK_HASH);

// ---------------------------------------------------------------------------------------------------------
// Prüfzugang: Kennwort (scrypt), gültig bis einschließlich 10.01.2027. Verlängern = Datum ändern und neu veröffentlichen.
// ---------------------------------------------------------------------------------------------------------

/** Ende des Prüfzugangs (Europe/Vienna) */
export const PRUEFZUGANG_BIS = new Date("2027-01-10T23:59:59+01:00");
const PRUEFER_SALZ = "c34648b347a1304a1c334fdf2cd65832";
const PRUEFER_HASH = "8fdf6c9947aa5731615af5a0ccdef88a767a28fe75d6cacbf9fa01ad9ce825bd";
/** Sitzung nach der Anmeldung: höchstens 12 Stunden, nie über das Ende des Prüfzugangs hinaus */
const SITZUNG_MS = 12 * 60 * 60 * 1000;
export const PRUEFER_COOKIE = "polobox-pruefung";

export const pruefzugangOffen = (jetzt = new Date()) => jetzt.getTime() <= PRUEFZUGANG_BIS.getTime();

export function pruefKennwortPasst(kennwort: unknown): boolean {
  if (typeof kennwort !== "string" || kennwort.length < 8 || kennwort.length > 128) return false;
  const a = scryptSync(kennwort.trim(), Buffer.from(PRUEFER_SALZ, "hex"), 32, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(a, Buffer.from(PRUEFER_HASH, "hex"));
}

/** Schlüssel zum Signieren der Sitzung (Umgebungsvariable, mind. 32 Zeichen). Fehlt er, ist keine Anmeldung möglich. */
function schluessel(): string | null {
  const s = process.env.PRUEFER_SITZUNG_SCHLUESSEL;
  return s && s.length >= 32 ? s : null;
}

/** Ist der Prüfzugang auf dem Server eingerichtet (Sitzungsschlüssel vorhanden)? */
export const pruefzugangEingerichtet = () => schluessel() !== null;

const signatur = (s: string, bis: number) => createHmac("sha256", s).update(`pruefer:${bis}`).digest("base64url");

/** Wert des Sitzungs-Cookies nach erfolgreicher Anmeldung, oder null */
export function neueSitzung(jetzt = Date.now()): { wert: string; bis: Date } | null {
  const s = schluessel();
  if (!s || !pruefzugangOffen(new Date(jetzt))) return null;
  const bis = Math.min(jetzt + SITZUNG_MS, PRUEFZUGANG_BIS.getTime());
  return { wert: `${bis}.${signatur(s, bis)}`, bis: new Date(bis) };
}

/** Prüft das Sitzungs-Cookie: Signatur gültig, nicht abgelaufen, Prüfzugang noch offen */
export function sitzungGueltig(wert: string | undefined, jetzt = Date.now()): boolean {
  const s = schluessel();
  if (!s || !wert) return false;
  const [teil, sig] = wert.split(".");
  const bis = Number(teil);
  if (!Number.isSafeInteger(bis) || !sig || bis < jetzt || !pruefzugangOffen(new Date(jetzt))) return false;
  const soll = Buffer.from(signatur(s, bis));
  const ist = Buffer.from(sig);
  return soll.length === ist.length && timingSafeEqual(soll, ist);
}
