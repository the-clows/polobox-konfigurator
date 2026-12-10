# Prüfleitfaden POLO-BOX Konfigurator

Stand 10.12.2026 · Ansprechpartner: Klaus Schipflinger (Product Owner)

Dieser Leitfaden führt durch den Code, damit die Prüfung selbstständig möglich ist. Geprüft wird ein funktionsfähiger
Prototyp, kein freigegebenes Produkt. Das Repository enthält ausschließlich den POLO-BOX Konfigurator.

## Prüfumfang und Zugang

| Teil | Wo | Zugang für die Prüfung |
| --- | --- | --- |
| Online-Tool und Webapp | `apps/web` | https://polobox-konfigurator-neu.vercel.app/pruefung, mit Kennwort |
| Sales-Desk (Windows) | `apps/desktop` | Download über den Prüfzugang |
| Gemeinsamer Konfigurator und Fachlogik | `packages/polobox-ui`, `packages/domain` | im Code |
| Sortiment und Preisliste 2027 | `data/polobox` | im Code (vertraulich) |

Der Zugang zum Repository (GitHub-Einladung) und der Prüfzugang gelten bis einschließlich **10.01.2027**, eine Verlängerung ist auf Anfrage
möglich. Das Kennwort wird getrennt von diesem Leitfaden übermittelt.

## Architektur

```
            privates GitHub-Repository (Code, Tests, CI)
              │                         │
        Deploy (Vercel)          Installer (GitHub Actions)
              │                         │
  Online-Tool / Webapp            Sales-Desk, Windows-PC
  Vercel, Region Frankfurt        Electron, ohne Netzwerk
  Sortiment aus data/polobox      SQLCipher AES-256, Schlüssel per DPAPI
              │                   Kunden- und Angebotsdaten bleiben am PC
     Browser / Handy
     Stückliste nur lokal
```

Beide Anwendungen nutzen dasselbe Paket `@poloplast/polobox-ui`. Was je Umgebung anders ist (Datenquelle, Ablage, Preise),
gibt die Anwendung über den „Host“ vor (`packages/polobox-ui/README.md`). Es gibt keine Datenbank, keine Benutzerkonten und
keine Nutzungszählung.

## Starten, bauen, testen

Node.js 22, pnpm 10. Der Sales-Desk-Installer lässt sich nur unter Windows bauen.

```
pnpm install --frozen-lockfile
pnpm typecheck                              # Typprüfung aller Pakete
pnpm test                                   # Unit-Tests aller Pakete
pnpm build                                  # Online-Tool bauen
pnpm dev                                    # Online-Tool lokal: http://localhost:3000/pruefung
pnpm --filter @poloplast/desktop test       # Sales-Desk: verschlüsselte Datenbank, Sortiment
pnpm --filter @poloplast/desktop paket      # Windows-Installer (nur Windows)
```

Lokal braucht der Prüfzugang die Umgebungsvariable `PRUEFER_SITZUNG_SCHLUESSEL` (beliebig, mind. 32 Zeichen), siehe
`apps/web/.env.example`. Dieselben Schritte laufen bei jeder Änderung in GitHub Actions (`.github/workflows/ci.yml`); der
Windows-Installer entsteht in `pc-anwendung.yml` mit Bau, Selbsttest, stiller Installation ohne Adminrechte und Selbsttest
der installierten Anwendung.

## Ordnerstruktur

| Ordner / Datei | Inhalt |
| --- | --- |
| `apps/web/app/[code]/` | Konfigurator für Kolleginnen und Kollegen über geheimen Link, Webapp-Manifest |
| `apps/web/app/sales-desk/[code]/` | Download-Seite des Sales-Desk über geheimen Link |
| `apps/web/app/pruefung/` | Prüfzugang: Anmeldung, Konfigurator, Download |
| `apps/web/lib/zugang.ts` | Prüfung der Links und des Kennworts, Sitzung, Ablaufdatum |
| `apps/web/lib/polobox-daten.ts` | Sortiment je Rohrsystem aus `data/polobox` (nur auf dem Server) |
| `apps/web/lib/sales-desk-download.ts` | Weiterleitung auf den neuesten geprüften Installer aus GitHub Actions |
| `apps/web/next.config.ts`, `vercel.json` | Sicherheits-Header, Preismodul im Browser ausgeschlossen, Region Frankfurt |
| `apps/web/components/konfigurator.tsx` | Anbindung des Konfigurators an Next.js |
| `apps/desktop/src/main/` | Hauptprozess: Fenster, Datenbank, Schlüssel, Sortiment |
| `apps/desktop/src/preload/` | schmale Brücke zwischen Hauptprozess und Oberfläche |
| `apps/desktop/src/renderer/` | Oberfläche des Sales-Desk: Kunde, Konfigurator, Positionen, Angebot |
| `packages/polobox-ui/` | Konfigurator-Oberfläche: Wand, Liste, Stückliste, PDF- und Excel-Export |
| `packages/domain/src/werkzeuge/` | Fachlogik: Matchcode, Wandansicht, Sortiment, Preise; mit Tests |
| `data/polobox/` | Preisliste 2027 und bestehende Artikelnummern (vertraulich, noch nicht freigegeben) |
| `.github/workflows/` | CI und Windows-Installer |

## Sicherheitsrelevante Stellen

| Thema | Umsetzung | Datei |
| --- | --- | --- |
| Links für Kollegen | Im Code steht nur der SHA-256-Hash des Codes, Vergleich in konstanter Zeit; neuer Link = neuer Hash | `apps/web/lib/zugang.ts` |
| Prüfzugang | Kennwort als scrypt-Hash mit Salz; Sitzung als HMAC-signiertes, HttpOnly-Cookie, höchstens 12 Stunden und nie über den 10.01.2027 hinaus; ohne Sitzungsschlüssel keine Anmeldung; Fehlversuche verzögert | `apps/web/lib/zugang.ts`, `app/pruefung/aktionen.ts` |
| Preise | Das Online-Tool zeigt keine Preise; das Preismodul wird im Web-Build durch eine leere Quelle ersetzt, die CI prüft, dass keine Preise im Browser-Paket stehen | `apps/web/next.config.ts`, `lib/keine-preise.ts`, `ci.yml` |
| Daten an den Browser | Nur die Boxen des gewählten Rohrsystems, ohne Preise | `apps/web/lib/polobox-daten.ts` |
| HTTP-Sicherheits-Header | HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy no-referrer, Permissions-Policy, noindex | `apps/web/next.config.ts` |
| Schrift | Lokal ausgeliefert, kein Abruf bei Google Fonts | `apps/web/app/layout.tsx` |
| Installer-Download | Lese-Token nur auf dem Server; Weiterleitung auf die kurzlebige, signierte GitHub-Adresse | `apps/web/lib/sales-desk-download.ts` |
| Sales-Desk: Datenbank | SQLite verschlüsselt mit SQLCipher (AES-256) | `apps/desktop/src/main/datenbank.ts` |
| Sales-Desk: Schlüssel | 32 Zufallsbytes, geschützt über Windows-DPAPI und an das Windows-Konto gebunden; ohne DPAPI startet die Anwendung unter Windows nicht | `apps/desktop/src/main/schluessel.ts` |
| Sales-Desk: Härtung | contextIsolation, sandbox, kein Node.js in der Oberfläche, Navigation und Berechtigungsanfragen gesperrt, externe Links nur https | `apps/desktop/src/main/main.ts`, `src/preload/preload.ts` |
| Sales-Desk: Netzwerk | keine Netzwerkzugriffe; das Sortiment wird mit der Anwendung ausgeliefert | `apps/desktop/src/main/sortiment.ts` |
| Abhängigkeiten | feste Versionen über `pnpm-lock.yaml`, Installation in CI nur mit `--frozen-lockfile` | `pnpm-lock.yaml` |

## Datenhaltung

| Daten | Ort | Schutz |
| --- | --- | --- |
| Sortiment und Matchcodes 2027 | Repository, auf dem Server gelesen | nur gefiltert an den Browser, ohne Preise |
| Stückliste im Online-Tool | Browser des Nutzers (localStorage) | verlässt das Gerät nicht |
| Kunden, Angebote, Konditionen im Sales-Desk | Windows-Benutzerprofil (`%APPDATA%\POLO-BOX Sales-Desk`) | SQLCipher AES-256, Schlüssel per DPAPI |
| Preisliste 2027 | Repository und Sales-Desk | privates Repository |

Personenbezogene Daten verarbeitet nur der Sales-Desk, und zwar ausschließlich lokal und verschlüsselt.

## Bekannte offene Punkte

1. **Private Konten:** GitHub und Vercel laufen über private Konten. Für den Firmeneinsatz braucht es POLOPLAST-Konten mit
   Auftragsverarbeitungsverträgen.
2. **Zugang über geheimen Link:** Wer den Link kennt, kann das Online-Tool nutzen. Für ein öffentliches Angebot ist eine
   Entscheidung nötig: offen, mit Anmeldung oder eingebunden in die Website.
3. **Unsignierter Installer:** Der Sales-Desk-Installer hat keine Code-Signatur; Windows SmartScreen warnt beim ersten Start.
4. **Sortiment im Sales-Desk:** Eine neue Preisliste bedeutet eine neue Version; eine Anbindung an das PIM fehlt.
5. **Daten nicht freigegeben:** Sortiment und Preise stammen aus der Preisliste 2027 und sind fachlich noch nicht freigegeben.
6. **Kein Pentest:** Ein unabhängiger Sicherheitstest der Online-Version steht aus.
7. **Kein Branch-Schutz:** Im Gratis-Tarif von GitHub ist kein geschützter Hauptzweig möglich; Änderungen laufen dennoch
   über die automatische Prüfung.
8. **Keine Mengenbegrenzung bei der Anmeldung:** Das Kennwort ist zufällig und lang (rund 110 Bit), Fehlversuche werden
   verzögert; eine Sperre nach Fehlversuchen gibt es nicht.

## Entstehung

Der Prototyp wurde KI-gestützt entwickelt: Konzept, fachliche Anforderungen und Entscheidungen stammen von
Klaus Schipflinger, den Programmcode hat ein KI-Assistent (Claude, Anthropic) nach diesen Vorgaben geschrieben und mit
Tests abgesichert. Das Repository beginnt am 10.12.2026 mit einer neuen Git-Historie.

## Rückmeldung

Erbeten sind:

- eine Bewertung der Architektur und der Sicherheitsstellen oben
- gefundene Risiken mit Einstufung (kritisch, hoch, mittel, gering)
- Empfehlungen für den Weg in den Echtbetrieb

Rückfragen gern gesammelt per Mail an Klaus Schipflinger; Antworten in der Regel innerhalb eines Arbeitstags.
