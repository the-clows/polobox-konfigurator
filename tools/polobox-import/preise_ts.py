"""Erzeugt packages/domain/src/werkzeuge/polobox-preise.generated.ts aus data/polobox/preisliste-2027.json.
Preise nur für den PDF-Export der Stückliste (wird erst beim Export geladen, nicht in der Oberfläche angezeigt).

Aufruf: python3 -I tools/polobox-import/preise_ts.py > packages/domain/src/werkzeuge/polobox-preise.generated.ts
"""
import json
D = json.load(open("data/polobox/preisliste-2027.json", encoding="utf8"))
grund = {g["basis"]: g["preise"] for g in D["grundboxen"]}
zub = {z["artikelnummer"]: z["preis"] for z in D["zubehoer"]}
print("// Erzeugt mit tools/polobox-import/preise_ts.py aus der Preisliste 2027 – nicht von Hand bearbeiten.")
print("// Bruttopreise in Euro ohne MwSt. (unverbindliche Preisempfehlung, AT), gültig ab 01.01.2027.")
print(f"export const PREISE_GRUNDBOX: Record<string, Record<string, number>> = {json.dumps(grund, ensure_ascii=False, separators=(',', ':'))};")
print(f"export const PREISE_ZUBEHOER: Record<string, number> = {json.dumps(zub, ensure_ascii=False)};")
