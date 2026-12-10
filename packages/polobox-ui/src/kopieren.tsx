import { useEffect, useRef, useState } from "react";

/** Text in die Zwischenablage – mit Rückfall für Umgebungen ohne Clipboard-API */
async function inZwischenablage(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* Rückfall unten */ }
  try {
    const feld = document.createElement("textarea");
    feld.value = text; feld.setAttribute("readonly", ""); feld.style.position = "fixed"; feld.style.opacity = "0";
    document.body.append(feld); feld.select();
    const ok = document.execCommand("copy"); feld.remove(); return ok;
  } catch { return false; }
}

/** Matchcode (oder Artikelnummer) mit Zwischenablage-Knopf rechts daneben */
export function MatchcodeKopieren({ wert, art = "Matchcode", className = "" }: { wert: string; art?: string; className?: string }) {
  const [status, setStatus] = useState<"" | "ok" | "fehler">("");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  useEffect(() => setStatus(""), [wert]);
  const kopieren = async () => {
    setStatus((await inZwischenablage(wert)) ? "ok" : "fehler");
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setStatus(""), 2000);
  };
  return (
    <span className="pbw-kopieren">
      <span className={`wz-kennwert-wert pbw-matchcode ${className}`}>{wert}</span>
      <button type="button" className="pbw-kopieren-knopf" onClick={kopieren} data-status={status || undefined}
        aria-label={`${art} ${wert} in die Zwischenablage kopieren`} title={`${art} kopieren`}>
        {status === "ok" ? (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        ) : (
          <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2" /><path d="M16 8V5a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h2" /></svg>
        )}
      </button>
      <span className={status === "fehler" ? "pbw-kopieren-status" : "pbw-kopieren-status sr-only"} role="status">{status === "ok" ? "Kopiert" : status === "fehler" ? "Kopieren nicht möglich" : ""}</span>
    </span>
  );
}
