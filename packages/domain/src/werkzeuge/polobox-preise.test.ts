import { describe, expect, it } from "vitest";
import { preisFuer } from "./polobox-preise";

describe("POLO-BOX Preise (nur PDF)", () => {
  it("Preis je Dimensionsbereich, Zubehör über Artikelnummer, unabhängige Boxen", () => {
    expect(preisFuer({ matchcode: "AS12GRMEKEW_VR16" })).toBe(177.6);   // 15–17 mm
    expect(preisFuer({ matchcode: "AS12GRMEKEW_RR17" })).toBe(177.6);   // 17 mm → 15–17
    expect(preisFuer({ matchcode: "AS12GRMEKEW_FF20" })).toBe(183.7);   // 18–20 mm
    expect(preisFuer({ matchcode: "FWMPKB32OU_KE25KE20" })).toBe(285.1); // 25–26 mm
    expect(preisFuer({ matchcode: "ASWZ12GRISTATEKEW_" })).toBe(209.6);  // ohne Rohr-Zusatz
    expect(preisFuer({ artikelnummer: "211116", matchcode: null })).toBe(71.8);
    expect(preisFuer({ matchcode: "GIBTESNICHT_VR16" })).toBeNull();
  });
});
