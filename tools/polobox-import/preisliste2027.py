"""Liest die POLO-BOX Preisliste 2027 (Text aus pdftotext -layout) und erzeugt
data/polobox/preisliste-2027.json: Grundboxen (Grund-Matchcode, Bezeichnung, Kategorie, Preise je
Dimensionsbereich, Art des Rohr-Zusatzes) und Zubehör mit Artikelnummer.

Aufruf:
  pdftotext -layout preisliste.pdf /tmp/pl.txt
  python3 -I tools/polobox-import/preisliste2027.py /tmp/pl.txt > data/polobox/preisliste-2027.json

Bezeichnungen bekannter Grundboxen kommen aus data/polobox/artikel.json (ohne Rohrsystem und
Dimension), neue werden aus dem Matchcode gebildet. Preise werden nur gespeichert, nicht angezeigt.
"""
import json, re, sys

TXT = open(sys.argv[1], encoding="utf8").read().split("\n")
ALT = json.load(open("data/polobox/artikel.json", encoding="utf8"))["artikel"]

KATEGORIEN = ["Absperrung", "Außenarmatur", "Badewanne", "Dusche", "Einzelanschlüsse", "Heizkörper", "Speicher", "Spültisch", "Waschmaschine", "Waschtisch", "Zubehör"]
MC = re.compile(r"\b([A-Z][A-Za-z0-9-]{3,})_(x*)\s*(\d{1,3}(?:\.\d{3})*,\d{2})")
ANR = re.compile(r"(?:^|\s{2,})(\d{6})\s+(\d{1,3}(?:\.\d{3})*,\d{2})\s+\d{3}\s+\d+\s*$")
DIM = re.compile(r"(\d{2}-\d{2})mm")


def preis(s):
    return float(s.replace(".", "").replace(",", "."))


def titel_links(i):
    """Titel aus der linken Spalte ab Zeile i (über mehrere Zeilen umbrochen)."""
    teile = []
    for j in range(i, min(i + 4, len(TXT))):
        l = TXT[j]
        if j > i and (l.startswith("POLO-BOX") or not l[:1].strip() or l.strip() in KATEGORIEN):
            break
        teile.append(re.split(r"\s{2,}", l.strip())[0])
    t = " ".join(x for x in teile if not x.startswith(("Im Set enthalten", "•")))
    return re.sub(r"(\w)- (?=[a-zäöü])", r"\1", t).strip()


# Bezeichnungen der bekannten Grundboxen (ohne „POLO-BOX“, Rohrsystem, Dimension)
SYS = r"(?:Viega Raxofix|Geberit FlowFit)\s+\d+ x [\d,]+(?:\s*/\s*\d+ x [\d,]+)?"
bekannt = {}
for a in ALT:
    b = a["matchcode"].split("_")[0]
    if b in bekannt:
        continue
    t = re.sub(r"^POLO-BOX ", "", a["bezeichnung"])
    kopf, _, rest = re.split(f"({SYS})", t, maxsplit=1) if re.search(SYS, t) else (t, "", "")
    bekannt[b] = {"titel": kopf.strip().rstrip(","), "anhang": rest.strip()}


def neuer_titel(b):
    m = re.match(r"^ASWZ(12|34)(GR|KL)(ISTA|TECH|ALLM)([MT])EK(EW)?$", b)
    if m:
        bau = {"M": "Mauerwerk", "T": "Trockenbau"}[m[4]]
        zoll = {"12": '1/2"', "34": '3/4"'}[m[1]]
        wasser = "Kalt- und Warmwasser" if m[5] else "Kaltwasser"
        arm = {"GR": "GROHE", "KL": "Kludi"}[m[2]]
        z = {"ISTA": "Ista", "TECH": "Techem", "ALLM": "Allmess"}[m[3]]
        return f"{bau} Absperrventil mit Wasserzähler {zoll}, {wasser} {arm} {z}"
    if b == "WTUPABWTPKSB":
        return "Trockenbau Waschtisch UP-Armatur, nur Abwasser"
    raise SystemExit(f"Kein Titel für neuen Grund-Matchcode {b}")


grund, zubehoer = {}, []
kat, letzter_titel = None, None
for i, l in enumerate(TXT):
    s = l.strip()
    if s in KATEGORIEN:
        kat = s
        continue
    if l.startswith("POLO-BOX "):
        letzter_titel = titel_links(i)
    for m in MC.finditer(l):
        b, ph, p = m.group(1), len(m.group(2)), preis(m.group(3))
        d = DIM.search(l)
        if not d:  # Dimension steht eine Zeile darüber oder darunter
            for k in (1, -1, 2, -2):
                if 0 <= i + k < len(TXT) and DIM.search(TXT[i + k]) and not MC.search(TXT[i + k]):
                    d = DIM.search(TXT[i + k])
                    break
        g = grund.setdefault(b, {"basis": b, "kategorie": kat, "rohrzusatz": {0: "ohne", 4: "einfach", 8: "doppelt"}[ph], "preise": {}})
        g["preise"][d.group(1) if d else "-"] = p
    m = ANR.search(l)
    if m:
        zubehoer.append({"artikelnummer": m.group(1), "titel": re.sub(r"^POLO-BOX ", "", letzter_titel or ""), "kategorie": kat, "preis": preis(m.group(2))})

for b, g in grund.items():
    if b in bekannt:
        g["titel"], g["anhang"] = bekannt[b]["titel"], bekannt[b]["anhang"]
    else:
        g["titel"], g["anhang"], g["neu"] = neuer_titel(b), "", True

out = {
    "quelle": "POLO-BOX Preisliste Österreich, gültig ab 01.01.2027 (unverbindliche Preisempfehlung, Preise nicht anzeigen)",
    "grundboxen": sorted(grund.values(), key=lambda g: (KATEGORIEN.index(g["kategorie"]), g["basis"])),
    "zubehoer": zubehoer,
}
json.dump(out, sys.stdout, ensure_ascii=False, indent=1)
print(f"{len(grund)} Grundboxen ({sum(1 for g in grund.values() if g.get('neu'))} neu), {len(zubehoer)} Zubehör", file=sys.stderr)
