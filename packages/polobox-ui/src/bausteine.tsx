import type { ReactNode } from "react";

/** Ergebnisbereich: wird bei Änderungen vorgelesen (aria-live), Hauptwert groß. Gleiches Markup wie die übrigen Werkzeuge. */
export function Ergebnis({ titel, children }: { titel: string; children: ReactNode }) {
  return (
    <section className="wz-ergebnis ui-card" aria-labelledby="wz-erg-t" aria-live="polite">
      <h2 id="wz-erg-t" className="wz-ergebnis-titel">{titel}</h2>
      {children}
    </section>
  );
}

export function Kennwert({ wert, label, sub }: { wert: string; label: string; sub?: string }) {
  return (
    <div className="wz-kennwert">
      <span className="wz-kennwert-wert">{wert}</span>
      <span className="wz-kennwert-label">{label}{sub ? <span className="ui-muted"> · {sub}</span> : null}</span>
    </div>
  );
}
