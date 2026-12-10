import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PRUEFZUGANG_BIS, istSalesDeskCode, istSoloCode, neueSitzung, pruefKennwortPasst, pruefzugangOffen, sitzungGueltig } from "../lib/zugang";

const vorher = process.env.PRUEFER_SITZUNG_SCHLUESSEL;
beforeEach(() => { process.env.PRUEFER_SITZUNG_SCHLUESSEL = "test-schluessel-mit-mindestens-32-zeichen"; });
afterEach(() => { process.env.PRUEFER_SITZUNG_SCHLUESSEL = vorher; });

const jetzt = new Date("2026-12-15T10:00:00+01:00").getTime();

describe("Zugangslinks", () => {
  it("weist falsche, zu kurze und fremde Codes ab", () => {
    expect(istSoloCode("x".repeat(24))).toBe(false);
    expect(istSoloCode("kurz")).toBe(false);
    expect(istSoloCode(undefined)).toBe(false);
    expect(istSalesDeskCode("y".repeat(24))).toBe(false);
  });
});

describe("Prüfzugang", () => {
  it("ist bis einschließlich 10.01.2027 offen, danach geschlossen", () => {
    expect(PRUEFZUGANG_BIS.toISOString()).toBe("2027-01-10T22:59:59.000Z");
    expect(pruefzugangOffen(new Date("2027-01-10T23:00:00+01:00"))).toBe(true);
    expect(pruefzugangOffen(new Date("2027-01-11T00:00:00+01:00"))).toBe(false);
  });

  it("weist falsche Kennwörter ab", () => {
    expect(pruefKennwortPasst("falsches-kennwort")).toBe(false);
    expect(pruefKennwortPasst("")).toBe(false);
    expect(pruefKennwortPasst(42)).toBe(false);
  });

  it("stellt eine signierte Sitzung aus, die höchstens 12 Stunden gilt", () => {
    const s = neueSitzung(jetzt)!;
    expect(s.bis.getTime() - jetzt).toBe(12 * 60 * 60 * 1000);
    expect(sitzungGueltig(s.wert, jetzt + 1000)).toBe(true);
    expect(sitzungGueltig(s.wert, jetzt + 13 * 60 * 60 * 1000)).toBe(false);
  });

  it("lässt die Sitzung nie über das Ende des Prüfzugangs hinaus laufen", () => {
    const kurzVorEnde = PRUEFZUGANG_BIS.getTime() - 60 * 60 * 1000;
    expect(neueSitzung(kurzVorEnde)!.bis.getTime()).toBe(PRUEFZUGANG_BIS.getTime());
    expect(neueSitzung(PRUEFZUGANG_BIS.getTime() + 1)).toBeNull();
  });

  it("erkennt veränderte oder fremd signierte Sitzungen", () => {
    const s = neueSitzung(jetzt)!;
    const [bis, sig] = s.wert.split(".");
    expect(sitzungGueltig(`${Number(bis) + 1}.${sig}`, jetzt)).toBe(false);
    expect(sitzungGueltig(`${bis}.${sig}x`, jetzt)).toBe(false);
    process.env.PRUEFER_SITZUNG_SCHLUESSEL = "ein-anderer-schluessel-mit-32-zeichen!";
    expect(sitzungGueltig(s.wert, jetzt)).toBe(false);
  });

  it("erlaubt ohne Sitzungsschlüssel keine Anmeldung", () => {
    delete process.env.PRUEFER_SITZUNG_SCHLUESSEL;
    expect(neueSitzung(jetzt)).toBeNull();
    expect(sitzungGueltig("1.abc", jetzt)).toBe(false);
  });
});
