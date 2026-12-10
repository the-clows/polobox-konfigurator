/**
 * POLO-BOX Preise (Preisliste 2027) – nur für den PDF-Export der Stückliste.
 * Bewusst nicht über "@poloplast/domain/werkzeuge" exportiert: wird erst beim Export nachgeladen.
 */
import { PREISE_GRUNDBOX, PREISE_ZUBEHOER } from "./polobox-preise.generated";
import { teileMatchcode } from "./polobox-matchcode";

export const PREISLISTE_HINWEIS = "Bruttopreise in Euro ohne MwSt. laut POLO-BOX Preisliste, gültig ab 01.01.2027 (unverbindliche Preisempfehlung).";

/** Dimensionsbereich der Preisliste aus dem (ersten) Außendurchmesser */
function bereich(zusatz: string): string {
  const m = /^[A-Z]{2}(\d{2})/.exec(zusatz);
  if (!m) return "-";
  const da = Number(m[1]);
  return da <= 17 ? "15-17" : da <= 20 ? "18-20" : "25-26";
}

/** Einzelpreis oder null, wenn die Box nicht in der Preisliste steht */
export function preisFuer(box: { matchcode?: string | null; artikelnummer?: string | null }): number | null {
  if (box.matchcode) {
    const { basis, zusatz } = teileMatchcode(box.matchcode);
    return PREISE_GRUNDBOX[basis]?.[bereich(zusatz)] ?? null;
  }
  return box.artikelnummer ? PREISE_ZUBEHOER[box.artikelnummer] ?? null : null;
}
