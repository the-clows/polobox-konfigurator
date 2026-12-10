# @poloplast/polobox-ui

POLO-BOX Konfigurator als gemeinsames Paket für das Online-Tool (`apps/web`) und den Sales-Desk (`apps/desktop`, Electron):
Wandansicht mit Popup, Listenansicht, Stückliste, PDF- und Excel-Export. Kein Next.js, keine Datenbank – alles
Umgebungsabhängige kommt über den **Host**.

## Einbau

```tsx
import "@poloplast/ui/tokens.css";
import "@poloplast/ui/components.css";
import "@poloplast/ui/werkzeuge.css";
import "@poloplast/polobox-ui/polobox.css";
import { PoloBoxHostProvider, PoloBoxMitDatenquelle, type PoloBoxDatenquelle } from "@poloplast/polobox-ui";

const quelle: PoloBoxDatenquelle = { boxen: (rohrsystem) => ladeAusSqlite(rohrsystem) };

<PoloBoxHostProvider value={{ solo: false, speicher, preise }}>
  <PoloBoxMitDatenquelle quelle={quelle} />
</PoloBoxHostProvider>
```

Die Web-App lädt das Sortiment auf dem Server und führt Rohrsystem und Ansicht in der Adresse; sie verwendet
`PoloBoxAnsichten` direkt mit einer eigenen `navigation` (siehe `apps/web/components/konfigurator.tsx`).

## Host (`PoloBoxHost`)

| Eintrag | Zweck | ohne Angabe |
|---|---|---|
| `solo` | eigenständige Betriebsart: eine Stückliste für Wand und Liste, PDF ohne Preise | – (Pflicht) |
| `liste` | gemeinsame Stückliste (solo), aus `useStueckliste(name)` | – |
| `melde` | anonyme Zählung PDF/Excel (solo) | keine Zählung |
| `plattform.produktLink` / `.merken` / `.projekt` | Link zur Produktseite, Merken, „Zu Projekt hinzufügen“ | entfällt |
| `verfolge` | Nutzungsauswertung (Auswahl 3 s unverändert) | keine Auswertung |
| `speicher` | Ablage für Stückliste, Bauweise, letztes Rohrsystem; synchron oder asynchron | Browser-Speicher |
| `preise` | Preisquelle für das PDF | Preisliste 2027 aus `@poloplast/domain` |

Der `speicher` muss über die Lebensdauer derselbe bleiben (z. B. Konstante oder `useMemo`).

## Tests

`pnpm --filter @poloplast/polobox-ui test` – Komponententests mit dem Sortiment aus `data/polobox/artikel.json`
im Arbeitsspeicher: Wand → Popup → Stückliste, Wiederherstellen aus asynchroner Ablage,
Listenansicht, Plattform-Bausteine, Nutzungsauswertung, PDF-/Excel-Inhalt mit austauschbarer Preisquelle.
