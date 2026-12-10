"""Liest POLO-BOX-Artikel aus einer gespeicherten Seite des Online-Produktkatalogs
(produktkatalog.poloplast.com, Kategorie POLO-BOX, Listenansicht) und zerlegt die
Bezeichnung in Merkmale.

Aufruf: python3 -I tools/polobox-import/parse.py <gespeicherte.html> [...] > data/polobox/artikel.json

Merkmale (wie die Filter im Katalog): Anwendung, Baukörper, Rohrsystem, Rohrdimension,
Ausführung, Rohrführung; dazu Armatur/Fabrikat und Spritzwasserhülse.
Die Bautiefe (5/7 cm) steht nicht in der Bezeichnung und bleibt leer.
"""
import html, json, re, sys, collections

BAUKOERPER = ("Mauerwerk", "Trockenbau", "Hybrid")
ROHRSYSTEME = ["FRÄNKISCHE alpex", "CONEL CONNECT", "Geberit FlowFit Therm", "Geberit FlowFit", "Geberit Mepla Therm", "Geberit Mepla",
               "GF JRG Sanipex MT", "GF Uponor Unipipe PLUS", "Ke Kelit Kelox", "MAINCOR MAINPEX", "Pipelife Radopress", "HENCO",
               "Rehau Rautitan stabil", "Roth Alu Laser plus", "TECEflex", "Viega Raxofix", "Wavin Tigris"]
FABRIKATE = ["GC VIGOUR-Box", "GROHE Universal Rapido Smart Box", "HANSA BLUEBOX", "Ideal Standard / V&B Easy-Box", "KLUDI-SLIM.BOXX",
             "LAUFEN Simibox Light", "hansGROHE iBox universal 2", "hansGROHE iBox universal", "Kemper Frosti XL", "Kemper Frosti",
             "Hans GROHE (13622180)", "GROHE", "Kludi"]
ROHRFUEHRUNG = [("Anbindung Sanitär unten/Heizung oben und unten", "Sanitär unten, Heizung oben und unten"),
                ("Anbindung oben", "Anbindung oben"), ("Anbindung unten", "Anbindung unten")]


# Anzeigenamen der UP-Fabrikate (Vorgabe Auftraggeber 11.11.2026)
FABRIKAT_NAME = {
    "hansGROHE iBox universal": "Hansgrohe iBox universal", "hansGROHE iBox universal 2": "Hansgrohe iBox universal 2",
    "GROHE Universal Rapido Smart Box": "Grohe Rapido", "KLUDI-SLIM.BOXX": "Kludi slim.boxx", "HANSA BLUEBOX": "Hansa Bluebox",
    "LAUFEN Simibox Light": "Laufen Simibox", "GC VIGOUR-Box": "GC Vigourbox", "Ideal Standard / V&B Easy-Box": "Ideal Standard / V&B Easy-Box",
    "Hans GROHE (13622180)": "Hansgrohe (13622180)", "GROHE": "Grohe", "Kludi": "Kludi",
}
ARMATUR_ANWENDUNGEN = ("Badewanne", "Dusche", "Waschtisch")


def normiere(typ, gegenstand, variante):
    """→ (Armatur, Ausführung, Zusatz). Ausführung nach der Liste des Auftraggebers, Rest als Zusatz."""
    v = variante
    armatur = None
    if typ in ARMATUR_ANWENDUNGEN:
        if gegenstand == "Kopfbrause":
            armatur = "Kopfbrause (separat)"
        else:
            armatur = "Unterputz" if "UP-Armatur" in v else "Aufputz"
    ausf = None
    m = re.search(r"(\d+) cm Mittelabstand", v)
    if m: ausf = f"Mittelabstand {m.group(1)} cm"
    m = re.search(r"Handbrause unten ?(\d+) ?cm", v)
    if m: ausf = f"Handbrause unten {m.group(1)} cm"
    elif "Handbrause unten" in v: ausf = "Handbrause unten"
    for t in ("Handbrause links", "Handbrause rechts", "Abfluss links", "Abfluss rechts", "3 Rohre nach unten"):
        if t in v: ausf = t
    if typ in ("Waschmaschine",):
        ausf = re.match(r"(HL[\d.]+)", v).group(1)
    if typ in ("Absperrung", "Außenarmatur"):
        ausf = re.sub(r",.*", "", v).replace("frostsicher ", "")       # 1/2" bzw. 3/4"
    if typ == "Heizkörper":
        ausf = ("versetzt, Anschluss von unten" if "versetzt" in v else "Sockelanschluss durchgehend" if "beidseitig" in v
                else "Sockelanschluss von links" if "linksseitig" in v else "Sockelanschluss von rechts" if "rechtsseitig" in v else "Standard")
    if typ == "Speicher":
        ausf = gegenstand
    if typ == "WC":
        ausf = "Standard"
    if ausf is None:
        ausf = "Standard"
    zus = []
    if "mit Kopfbrause" in v: zus.append("mit Kopfbrause")
    m = re.search(r"Doppelwandscheibe( für [\w\- ]+?)?(?=,|$)", v)
    if m: zus.append(m.group(0).strip())
    for t in ("behindertengerecht", "nur Kaltwasser", "für Obertischarmatur", "für drucklose Armatur", "Durchschleifsystem"):
        if t in v: zus.append(t)
    if gegenstand == "Handwaschbecken": zus.insert(0, "Handwaschbecken")
    if typ == "Absperrung":
        zus.append("Kalt- und Warmwasser" if "Kalt- und Warmwasser" in v else "Kaltwasser")
    return armatur, ausf, ", ".join(zus) or None


def anwendung(rest):
    r = rest.lower()
    if r.startswith("absperrventil frostsicher"): return "Außenarmatur"
    if r.startswith("absperrventil"): return "Absperrung"
    if r.startswith("badewanne"): return "Badewanne"
    if r.startswith("dusche") or r.startswith("kopfbrause"): return "Dusche"
    if r.startswith(("elektrospeicher", "fernwärmespeicher")): return "Speicher"
    if r.startswith("ventilheizkörper"): return "Heizkörper"
    if r.startswith("spültisch"): return "Spültisch"
    if r.startswith("waschmaschine"): return "Waschmaschine"
    if r.startswith(("waschtisch", "handwaschbecken")): return "Waschtisch"
    if r.startswith("wc"): return "WC"
    return "Zubehör"


def parse(path):
    s = open(path, encoding="utf8").read()
    t = re.sub(r"<(script|style)[^>]*>.*?</\1>", "", s, flags=re.S)
    L = [l.strip() for l in html.unescape(re.sub(r"<[^>]+>", "\n", t)).split("\n") if l.strip()]
    rows = [(L[i - 1], L[i + 1], L[i + 3]) for i, l in enumerate(L) if l == "A.-Nr." and i + 3 < len(L) and L[i + 2].startswith("Matchcode")]
    out = []
    for name, art, match in rows:
        m = re.match(r"POLO-BOX (\w+) (.*)$", name)
        bk, rest = m.group(1), m.group(2)
        assert bk in BAUKOERPER, name
        system = next((r for r in ROHRSYSTEME if r in rest), None)
        dm = re.search(re.escape(system) + r" (\d+ x \d+,\d)", rest) if system else None
        dim = dm.group(1) if dm else None
        spritz = "Spritzwasserhülse" in rest
        fuehrung = next((lbl for txt, lbl in ROHRFUEHRUNG if txt in rest), None)
        fab = next((f for f in FABRIKATE if re.search(r"(^|[ ,])" + re.escape(f) + r"(,| |$)", rest)), None)
        # Ausführung = Bezeichnung ohne Rohrsystem, Rohrführung, Fabrikat, Spritzwasserhülse
        a = rest
        if system: a = a.replace(f"{system} {dim}", "")
        for txt, _ in ROHRFUEHRUNG: a = a.replace(txt, "")
        if fab: a = re.sub(r"(^|[ ,])" + re.escape(fab) + r"(?=,| |$)", r"\1", a)
        a = re.sub(r",?\s*Spritzwasserhülse", "", a)
        a = re.sub(r"\s+,", ",", re.sub(r"\s{2,}", " ", a)).strip(" ,")
        typ = anwendung(rest)
        gegenstand = a.split(",")[0].strip()
        # Ausführungsvariante ohne den Gegenstand (z. B. „Dusche UP-Armatur, Handbrause links“ → „UP-Armatur, Handbrause links“)
        variante = re.sub(r"^(Badewanne|Dusche|Spültisch|Waschtisch|Waschmaschine|Elektrospeicher|Fernwärmespeicher|Ventilheizkörper|Absperrventil)\s*,?\s*", "", a).strip(" ,")
        if not variante:
            variante = gegenstand if typ == "Speicher" else "Standard"
        armatur, ausf, zusatz = normiere(typ, gegenstand, variante)
        out.append({
            "artikelnummer": art, "matchcode": match, "bezeichnung": name, "anwendung": typ, "gegenstand": gegenstand,
            "baukoerper": bk, "rohrsystem": system, "rohrdimension": dim, "durchmesser_mm": int(dim.split(" x ")[0]) if dim else None,
            "armatur": armatur, "ausfuehrung": ausf, "zusatz": zusatz, "ausfuehrung_original": variante, "rohrfuehrung": fuehrung,
            "fabrikat": FABRIKAT_NAME.get(fab, fab), "spritzwasserhuelse": spritz, "bautiefe_cm": None,
            "mittelabstand_cm": int(re.search(r"(\d+) cm Mittelabstand", rest).group(1)) if "Mittelabstand" in rest else None,
            "quelle": "Online-Produktkatalog POLOPLAST (produktkatalog.poloplast.com), Abruf 10.11.2026",
        })
    return out


if __name__ == "__main__":
    alle = {}
    for p in sys.argv[1:]:
        for a in parse(p):
            alle[a["artikelnummer"]] = a
    rows = sorted(alle.values(), key=lambda a: a["artikelnummer"])
    stats = {k: dict(collections.Counter(str(a[k]) for a in rows)) for k in ("anwendung", "baukoerper", "rohrsystem", "rohrdimension", "rohrfuehrung")}
    json.dump({"quelle": rows[0]["quelle"] if rows else None, "anzahl": len(rows), "statistik": stats, "artikel": rows}, sys.stdout, ensure_ascii=False, indent=1)
