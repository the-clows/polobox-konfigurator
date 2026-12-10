# POLO-BOX Konfigurator

Prototyp des POLO-BOX Konfigurators von POLOPLAST. Ein gemeinsamer Konfigurator läuft in zwei Anwendungen:

- **Online-Tool und Webapp** (`apps/web`, Next.js auf Vercel, Region Frankfurt): der Konfigurator im Browser und als App
  am Handy. Keine Anmeldung für Kunden, die Stückliste bleibt im Browser, keine Preise.
- **Sales-Desk** (`apps/desktop`, Electron, Windows): interne PC-Anwendung für Angebote mit Kunden, Konditionen und
  Bruttopreisen, vollständig offline, Daten lokal verschlüsselt.

> **Externe Prüfung:** Der Prüfleitfaden steht in [PRUEFUNG.md](PRUEFUNG.md).

## Aufbau

```
apps/web/              Online-Tool, Webapp, Download-Seite des Sales-Desk, Prüfzugang
apps/desktop/          Sales-Desk (Electron)
packages/polobox-ui/   Konfigurator-Oberfläche: Wand, Liste, Stückliste, PDF/Excel (für beide Anwendungen)
packages/domain/       Fachlogik: Matchcode, Wandansicht, Sortiment, Preise
packages/ui/           Gestaltung (Farben, Schrift, Bedienelemente)
data/polobox/          Sortiment und Preisliste 2027 (vertraulich)
tools/polobox-import/  Einlesen der Preisliste
```

## Entwickeln

Node.js 22 und pnpm 10.

```
pnpm install
pnpm dev          # Online-Tool unter http://localhost:3000
pnpm typecheck
pnpm test
pnpm build
```

Sales-Desk: siehe [apps/desktop/README.md](apps/desktop/README.md).

Umgebungsvariablen des Online-Tools: [apps/web/.env.example](apps/web/.env.example).
