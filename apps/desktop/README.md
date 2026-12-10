# PC-Anwendung „POLO-BOX Sales-Desk“ (Electron, Windows)

Interne Anwendung für POLOPLAST-Mitarbeiter mit Angebotsberechtigung.
Stand **Phase 2 (Grundgerüst)**: Konfigurator (Wand, Liste, Stückliste mit Bruttopreisen, PDF/Excel) vollständig offline.

```
src/main/        Hauptprozess: Fenster, Schnittstelle, Selbsttest
  datenbank.ts   SQLite verschlüsselt (SQLCipher/AES-256), ohne Electron testbar
  schluessel.ts  Datenbankschlüssel, geschützt per Windows-DPAPI (Electron safeStorage)
  sortiment.ts   Sortiment 2027 aus @poloplast/domain (gleiche Quelle wie das Online-Tool) plus Bruttopreise
src/preload/     schmale Brücke window.polobox (kein Node.js in der Oberfläche)
src/renderer/    Oberfläche: @poloplast/polobox-ui mit Host der PC-Anwendung
```

- `pnpm --filter @poloplast/desktop test` – Datenbank (Verschlüsselung, Abfragen, Datenstände) und Sortiment
- `pnpm --filter @poloplast/desktop bauen` – Hauptprozess, Preload und Oberfläche nach `dist/`
- `pnpm --filter @poloplast/desktop paket` – zusätzlich Windows-Installer (`release/out/`), nur unter Windows

Der Installer entsteht in GitHub Actions (Workflow „PC-Anwendung – Windows-Installer“): Bau, Selbsttest der App, stille
Installation ins Benutzerprofil (ohne Adminrechte), Selbsttest der installierten App; Download als Artefakt.
Selbsttest von Hand: `"POLO-BOX Sales-Desk.exe" --selbsttest=bericht.json`.

Daten liegen unter `%APPDATA%\POLO-BOX Sales-Desk` (`polobox.db`, `schluessel.bin`). Der Installer ist nicht signiert –
Windows SmartScreen fragt beim ersten Start nach („Weitere Informationen“ → „Trotzdem ausführen“).
