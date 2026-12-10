import { useEffect, useState } from "react";

const grenzen = (n: number) => Math.max(1, Math.min(9999, Math.round(n)));

/**
 * Menge direkt eintippen (1 bis 9999), optional mit − und +.
 * Während der Eingabe darf das Feld leer sein; gültige Zahlen gelten sofort, beim Verlassen wird auf den letzten Wert zurückgesetzt.
 */
export function MengeFeld({ wert, aendern, bezeichnung, knoepfe }: { wert: number; aendern: (n: number) => void; bezeichnung: string; knoepfe?: boolean }) {
  const [text, setText] = useState(String(wert));
  useEffect(() => { setText((t) => (Number(t) === wert ? t : String(wert))); }, [wert]);
  const feld = (
    <input className="ui-input pc-klein pc-zahl pc-menge-feld" inputMode="numeric" value={text} aria-label={`Menge ${bezeichnung}`}
      onFocus={(e) => e.currentTarget.select()}
      onChange={(e) => {
        const t = e.target.value.replace(/[^0-9]/g, "").slice(0, 4);
        setText(t);
        if (t && Number(t) >= 1) aendern(grenzen(Number(t)));
      }}
      onBlur={() => setText(String(wert))}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        else if (e.key === "ArrowUp") { e.preventDefault(); aendern(grenzen(wert + 1)); }
        else if (e.key === "ArrowDown") { e.preventDefault(); aendern(grenzen(wert - 1)); }
      }} />
  );
  if (!knoepfe) return feld;
  return (
    <span className="pc-menge">
      <button type="button" className="ui-icon-button" aria-label={`Menge ${bezeichnung}: eins weniger`} onClick={() => aendern(grenzen(wert - 1))} disabled={wert <= 1}>−</button>
      {feld}
      <button type="button" className="ui-icon-button" aria-label={`Menge ${bezeichnung}: eins mehr`} onClick={() => aendern(grenzen(wert + 1))} disabled={wert >= 9999}>+</button>
    </span>
  );
}
