import { useEffect, useRef, useState } from "react";
import { boxAusZeile } from "@poloplast/domain/werkzeuge";
import type { SortimentZeile } from "../../shared/api";
import { euro, neueId, type ArtikelZeile } from "../angebot";
import { sucheArtikel } from "../daten";

/** „+ Artikel“: Artikel aus dem ganzen Sortiment suchen und als Position einfügen (z. B. eine vergessene Traverse) */
export function ArtikelSuche({ einfuegen, schliessen }: { einfuegen: (z: ArtikelZeile) => void; schliessen: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [text, setText] = useState("");
  const [treffer, setTreffer] = useState<SortimentZeile[] | null>(null);
  const [aktiv, setAktiv] = useState(0);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  useEffect(() => {
    const t = text.trim();
    if (t.length < 2) { setTreffer(null); return; }
    let ab = false;
    const h = setTimeout(() => { void sucheArtikel(t).then((r) => { if (!ab) { setTreffer(r); setAktiv(0); } }); }, 180);
    return () => { ab = true; clearTimeout(h); };
  }, [text]);
  const nimm = (z: SortimentZeile) => {
    const b = boxAusZeile({ variantId: z.matchcode ?? z.artikelnummer, artikelnummer: z.artikelnummer, bezeichnung: z.bezeichnung, produktSlug: z.produktSlug, produktName: z.produktName, matchcode: z.matchcode });
    einfuegen({ id: neueId(), typ: "artikel", element: "Zusatzartikel", matchcode: z.matchcode, artikelnummer: z.artikelnummer ?? "", bezeichnung: z.bezeichnung,
      rohrsystem: b.rohrsystem ?? null, baukoerper: b.baukoerper ?? null, menge: 1, listenpreis: z.preis, kondition: "keine", wert: "" });
    ref.current?.close();
  };
  return (
    <dialog ref={ref} className="pc-dialog ui-card pc-suche" aria-label="Artikel hinzufügen" onClose={schliessen} onCancel={schliessen}>
      <div className="pc-titelzeile">
        <h2>Artikel hinzufügen</h2>
        <span className="pc-aktionen"><button type="button" className="ui-button" data-variant="secondary" onClick={() => ref.current?.close()}>Schließen</button></span>
      </div>
      <input className="ui-input" type="search" autoFocus value={text} aria-label="Artikel suchen" aria-controls="pc-suche-treffer"
        placeholder="Artikelnummer, Matchcode oder Begriffe, z. B. „211114“ oder „Traverse Waschtisch“"
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (!treffer?.length) return;
          if (e.key === "ArrowDown") { e.preventDefault(); setAktiv((i) => Math.min(treffer.length - 1, i + 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setAktiv((i) => Math.max(0, i - 1)); }
          else if (e.key === "Enter") { e.preventDefault(); nimm(treffer[aktiv]!); }
        }} />
      <div className="pc-archiv" id="pc-suche-treffer" role="listbox" aria-label="Treffer">
        <div className="pc-archiv-rumpf">
          {treffer === null ? <p className="ui-muted pc-leer">Mindestens 2 Zeichen eingeben. Mehrere Begriffe grenzen die Suche ein.</p> : null}
          {treffer?.length === 0 ? <p className="ui-muted pc-leer">Keine Treffer.</p> : null}
          {treffer?.map((z, i) => (
            <button key={`${z.matchcode ?? ""}|${z.artikelnummer ?? ""}`} type="button" role="option" aria-selected={i === aktiv} className="pc-suche-zeile"
              onMouseEnter={() => setAktiv(i)} onClick={() => nimm(z)}>
              <span className="pc-suche-kennung">{z.artikelnummer ?? "—"}{z.matchcode ? <strong>{z.matchcode}</strong> : null}</span>
              <span className="pc-suche-bez">{z.bezeichnung}</span>
              <span className="re">{euro(z.preis)}</span>
            </button>
          ))}
          {treffer?.length === 60 ? <p className="ui-small ui-muted pc-leer">Die ersten 60 Treffer – weitere Begriffe grenzen die Suche ein.</p> : null}
        </div>
      </div>
    </dialog>
  );
}
