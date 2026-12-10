# POLO-BOX Daten

**Vertraulich, fachlich noch nicht von POLOPLAST freigegeben.**

## Sortiment 2027 (aktuell) – `preisliste-2027.json`

Quelle: POLO-BOX Preisliste Österreich, gültig ab 01.01.2027. 340 Grundboxen (21 neu: Absperrventile mit Wasserzähler,
Waschtisch UP nur Abwasser) und 7 Zubehörteile mit Artikelnummer. Preise sind enthalten; das Online-Tool zeigt sie nicht und liefert sie nicht
an den Browser aus, nur der Sales-Desk verwendet sie.

- **Schlüssel ist der Matchcode**: `<Grund-Matchcode>_<Kürzel Rohrsystem><Außendurchmesser>`, z. B. `WTHEKEWPKSBUA8_VR16`
- Merkmale (Anwendung, Armatur, Baukörper, Ausführung …) liest die App aus dem Matchcode:
  `packages/domain/src/werkzeuge/polobox-matchcode.ts`
- 17 Rohrsysteme mit 16 bzw. 17 und 20 mm (Tabelle `ROHRSYSTEME`), Fernwärmespeicher 25/26 + 20 mm
- Artikelnummern bleiben erhalten (aus `artikel.json`), fehlende werden später zugeordnet

Neu einlesen:

```
pdftotext -layout preisliste.pdf /tmp/pl.txt
python3 -I tools/polobox-import/preisliste2027.py /tmp/pl.txt > data/polobox/preisliste-2027.json
python3 -I tools/polobox-import/preise_ts.py > packages/domain/src/werkzeuge/polobox-preise.generated.ts
```

## Testdaten 2026 – `artikel.json`

Online-Produktkatalog (Abruf 10.11.2026): 1.256 Boxen Viega Raxofix und Geberit FlowFit. Dient als Quelle der
bestehenden Artikelnummern und als Prüfstand für den Matchcode-Decoder (alle 1.256 Boxen werden gleich gelesen).
